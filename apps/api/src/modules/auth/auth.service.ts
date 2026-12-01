import { createHmac, randomBytes } from 'node:crypto';
import { authenticatorStep, hashRecoveryCode, seal, setupKey, unseal, type AuthenticatorState } from './authenticator';
import { Injectable, UnauthorizedException, ConflictException, BadRequestException, NotFoundException, Logger, Optional } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SyncEngineService } from '../sync/sync-engine.service';
import { UserRole, VitalType, SourceType } from '@prisma/client';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly otpStore = new Map<string, { code: string; expiresAt: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @Optional() private readonly syncEngine?: SyncEngineService,
  ) {}

  async register(dto: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    organizationId?: string;
  }) {
    // Check for existing user
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    // MFA required for clinical/admin roles (Spec §24)
    const mfaRequired = ['CLINICIAN', 'MEDICAL_ADMIN', 'ORG_ADMIN', 'SUPER_ADMIN'].includes(dto.role);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        role: dto.role,
        mfaEnabled: mfaRequired,
        profile: {
          create: {
            firstName: dto.firstName,
            lastName: dto.lastName,
            timezone: 'Asia/Kolkata',
            locale: 'en',
            onboardingStage: 'IDENTITY',
          },
        },
      },
      include: { profile: true },
    });

    // If organization provided, add membership
    if (dto.organizationId) {
      await this.prisma.organizationMember.create({
        data: {
          organizationId: dto.organizationId,
          userId: user.id,
          role: dto.role,
        },
      });
    }

    // Trigger dual sync to Twenty CRM (Person + Lead) and Medplum (FHIR Patient)
    if (user.role === 'PATIENT' && this.syncEngine) {
      this.syncEngine
        .onPatientCreated(user.id)
        .catch((err) => this.logger.error(`Patient registration sync failed: ${err.message}`));
    }

    const tokens = await this.createSession(user.id, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile: user.profile,
      },
      ...tokens,
    };
  }

  async login(dto: { email?: string; username?: string; password: string; authenticatorCode?: string }) {
    if (Boolean(dto.email) === Boolean(dto.username)) {
      throw new UnauthorizedException('Enter your username or email and password.');
    }
    const user = await this.prisma.user.findUnique({
      where: dto.username ? { username: dto.username.trim().toLowerCase() } : { email: dto.email!.trim().toLowerCase() },
      include: { profile: true },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const validPassword = await bcrypt.compare(dto.password, user.passwordHash);
    if (!validPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.mfaEnabled && user.mfaSecret) {
      if (!dto.authenticatorCode) return { authenticatorRequired: true };
      await this.verifyAuthenticator(user.id, dto.authenticatorCode);
    }

    const tokens = await this.createSession(user.id, user.role);
    if (!user.mfaSecret && (await this.authenticatorStatus(user.id)).enabled) {
      await this.prisma.session.updateMany({
        where: {userId: user.id, refreshToken: tokens.refreshToken, status: 'ACTIVE'},
        data: {status: 'REVOKED', revokedAt: new Date()},
      });
      return {authenticatorRequired: true};
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile: user.profile,
      },
      ...tokens,
    };
  }

  private authenticatorKey() {
    const secret = this.config.getOrThrow<string>('JWT_SECRET');
    return createHmac('sha256', secret).update('rebuild-up/staff-authenticator/v1').digest();
  }

  async authenticatorStatus(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({where: {id: userId}, select: {mfaEnabled: true, mfaSecret: true}});
    return { enabled: Boolean(user.mfaEnabled && user.mfaSecret) };
  }

  async startAuthenticator(userId: string, password: string) {
    const user = await this.prisma.user.findUniqueOrThrow({where: {id: userId}});
    if (!await bcrypt.compare(password, user.passwordHash)) throw new BadRequestException('Check your password.');
    if (user.mfaSecret) throw new ConflictException('An authenticator is already configured.');
    const secret = randomBytes(20);
    return {
      setupKey: setupKey(secret),
      ticket: seal({secret: secret.toString('hex'), expires: Date.now() + 300_000},
        this.authenticatorKey(), 'enrollment:' + userId),
    };
  }

  async confirmAuthenticator(userId: string, sessionId: string, ticket: string, code: string) {
    const key = this.authenticatorKey();
    let enrollment: {secret: string; expires: number};
    try { enrollment = unseal(ticket, key, 'enrollment:' + userId); }
    catch { throw new BadRequestException('Start authenticator setup again.'); }
    if (enrollment.expires < Date.now()) throw new BadRequestException('Start authenticator setup again.');
    const step = authenticatorStep(enrollment.secret, code);
    if (step === undefined) throw new BadRequestException('Check the code in your authenticator app.');
    const recoveryCodes = Array.from({length: 8}, () => randomBytes(10).toString('hex'));
    await this.prisma.$transaction(async tx => {
      const changed = await tx.user.updateMany({
        where: {id: userId, isActive: true, mfaSecret: null},
        data: {mfaEnabled: true, mfaSecret: seal({
          secret: enrollment.secret, lastStep: step, recovery: recoveryCodes.map(hashRecoveryCode), failures: 0, lockedUntil: 0,
        }, key, 'account:' + userId)},
      });
      if (!changed.count) throw new ConflictException('Authenticator setup already changed.');
      await tx.session.updateMany({
        where: {userId, id: {not: sessionId}, status: 'ACTIVE'},
        data: {status: 'REVOKED', revokedAt: new Date()},
      });
    });
    return {recoveryCodes};
  }

  private async verifyAuthenticator(userId: string, code: string) {
    const key = this.authenticatorKey();
    const result = await this.prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
      const user = await tx.user.findUnique({where: {id: userId, isActive: true}});
      if (!user?.mfaSecret) return false;
      let state: AuthenticatorState;
      try { state = unseal(user.mfaSecret, key, 'account:' + userId); }
      catch { return false; }
      const now = Date.now();
      if (state.lockedUntil > now) return false;
      if (state.lockedUntil) { state.failures = 0; state.lockedUntil = 0; }
      const step = authenticatorStep(state.secret, code, now);
      const recovery = state.recovery.indexOf(hashRecoveryCode(code));
      const valid = step !== undefined && step > state.lastStep || recovery >= 0;
      if (valid) {
        if (recovery >= 0) state.recovery.splice(recovery, 1);
        else state.lastStep = step!;
        state.failures = 0;
      } else if (++state.failures >= 5) {
        state.lockedUntil = now + 300_000;
      }
      await tx.user.update({where: {id: userId}, data: {mfaSecret: seal(state, key, 'account:' + userId)}});
      return valid;
    });
    if (!result) throw new UnauthorizedException('Code invalid or already used. If you’ve tried several times, wait five minutes.');
  }

  private googleCerts?: { keys: Record<string, string>; expiresAt: number };

  private async verifyGoogleCredential(token?: string) {
    if (!token || token.length > 8192) throw new UnauthorizedException('A Google credential is required.');
    const audience = this.config.get<string>('GOOGLE_CLIENT_ID') ||
      this.config.get<string>('NEXT_PUBLIC_GOOGLE_CLIENT_ID') ||
      '397236612778-c0b5tnjv98frbo1tfuuha5vkme3cmq4s.apps.googleusercontent.com';

    try {
      const [header, payload, signature] = token.split('.');
      if (!header || !payload || !signature) throw new Error('Invalid credential format.');
      const { alg, kid } = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
      if (alg !== 'RS256' || typeof kid !== 'string') throw new Error('Invalid header.');
      if (!this.googleCerts || Date.now() >= this.googleCerts.expiresAt) {
        const response = await fetch('https://www.googleapis.com/oauth2/v1/certs', { signal: AbortSignal.timeout(5000) });
        if (!response.ok) throw new Error('Google signing keys unavailable.');
        const keys = await response.json() as Record<string, string>;
        const maxAge = Number(response.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1] || 0);
        this.googleCerts = { keys, expiresAt: Date.now() + maxAge * 1000 };
      }
      const keys = this.googleCerts.keys;
      const signingKey = Object.prototype.hasOwnProperty.call(keys, kid) ? keys[kid] : undefined;
      if (typeof signingKey !== 'string') throw new Error('Unknown Google signing key.');
      const claims = await this.jwtService.verifyAsync<{
        sub?: string; email?: string; email_verified?: boolean; exp?: number;
        hd?: string; given_name?: string; family_name?: string;
      }>(token, {
        secret: signingKey,
        algorithms: ['RS256'],
        audience,
        issuer: ['accounts.google.com', 'https://accounts.google.com'],
      });
      if (!claims.sub || !claims.exp || claims.email_verified !== true || typeof claims.email !== 'string') {
        throw new Error('Missing verified identity.');
      }
      const email = claims.email.trim().toLowerCase();
      if (!email.endsWith('@gmail.com') && !(typeof claims.hd === 'string' && claims.hd)) {
        throw new Error('Google does not manage this email address.');
      }
      return { email, googleSubject: claims.sub, firstName: claims.given_name?.trim() || 'Patient', lastName: claims.family_name?.trim() || '' };
    } catch {
      throw new UnauthorizedException('Google sign-in could not be verified. Try again or sign in with your password.');
    }
  }

  async loginWithGoogle(dto: { idToken?: string }) {
    const { email, googleSubject, firstName, lastName } = await this.verifyGoogleCredential(dto.idToken);
    let user = await this.prisma.user.findUnique({ where: { googleSubject }, include: { profile: true } });
    if (!user) {
      user = await this.prisma.user.findUnique({ where: { email }, include: { profile: true } });
      if (user) {
        if (!user.isActive || user.role !== UserRole.PATIENT || user.googleSubject) {
          throw new UnauthorizedException('Use your existing account sign-in.');
        }
        const linked = await this.prisma.user.updateMany({
          where: { id: user.id, googleSubject: null },
          data: { googleSubject },
        });
        if (!linked.count) throw new ConflictException('Account setup changed. Sign in with Google again.');
      } else {
        try {
          user = await this.prisma.user.create({
            data: {
              email, googleSubject, passwordHash: await bcrypt.hash(uuidv4(), 12), role: UserRole.PATIENT,
              profile: { create: { firstName, lastName } },
            },
            include: { profile: true },
          });
        } catch (error) {
          if ((error as { code?: string }).code !== 'P2002') throw error;
          throw new ConflictException('Account setup changed. Sign in with Google again.');
        }
      }
    }
    if (!user.isActive || user.role !== UserRole.PATIENT) {
      throw new UnauthorizedException('Google sign-in is available for active patient accounts.');
    }
    if (!user.username) {
      return {
        setupRequired: true,
        email: user.email,
        setupToken: await this.jwtService.signAsync({ purpose: 'google-account-setup', setupUserId: user.id, googleSubject }, { expiresIn: '10m' }),
      };
    }
    const tokens = await this.createSession(user.id, user.role);
    return { user: { id: user.id, email: user.email, role: user.role, username: user.username, profile: user.profile }, ...tokens };
  }

  async finishGoogleSetup(dto: { setupToken: string; username: string; password: string }) {
    let setup: { purpose?: string; setupUserId?: string; googleSubject?: string };
    try {
      setup = await this.jwtService.verifyAsync(dto.setupToken);
    } catch {
      throw new UnauthorizedException('Account setup expired. Continue with Google again.');
    }
    if (setup.purpose !== 'google-account-setup' || !setup.setupUserId || !setup.googleSubject) {
      throw new UnauthorizedException('Account setup expired. Continue with Google again.');
    }
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new BadRequestException('Use a password shorter than 73 bytes.');
    }
    const username = dto.username.toLowerCase();
    const passwordHash = await bcrypt.hash(dto.password, 12);
    try {
      const updated = await this.prisma.user.updateMany({
        where: { id: setup.setupUserId, googleSubject: setup.googleSubject, role: UserRole.PATIENT, isActive: true, username: null },
        data: { username, passwordHash },
      });
      if (!updated.count) throw new ConflictException('This account has already been set up. Sign in again.');
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('That username is taken. Choose another.');
      }
      throw error;
    }
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: setup.setupUserId }, include: { profile: true } });
    const tokens = await this.createSession(user.id, user.role);
    return { user: { id: user.id, email: user.email, role: user.role, username: user.username, profile: user.profile }, ...tokens };
  }

  // ── OTP Authentication (SMS & Email) ──────────────────────────────────────

  async sendOtp(dto: { phone?: string; email?: string }) {
    if (this.config.get('ALLOW_DEMO_AUTH') !== 'true' || this.config.get('NODE_ENV') === 'production') {
      throw new UnauthorizedException('Sign in with your account password.');
    }

    const rawTarget = (dto.phone || dto.email || '').trim();
    if (!rawTarget) {
      throw new UnauthorizedException('Please provide a mobile phone number or email address');
    }

    const cleanTarget = rawTarget.replace(/[\s\-\(\)]/g, '').toLowerCase();
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();

    this.otpStore.set(cleanTarget, {
      code: generatedOtp,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    this.logger.log(`[AuthService] Generated 6-digit real OTP for ${cleanTarget}: ${generatedOtp}`);

    return {
      success: true,
      message: `Verification code sent to ${rawTarget}`,
      target: rawTarget,
      expiresInSeconds: 300,
    };
  }

  async verifyOtp(dto: {
    phone?: string;
    email?: string;
    otp?: string;
    firebaseUid?: string;
    firstName?: string;
    lastName?: string;
  }) {
    if (this.config.get('ALLOW_DEMO_AUTH') !== 'true' || this.config.get('NODE_ENV') === 'production') {
      throw new UnauthorizedException('Sign in with your account password.');
    }

    const rawTarget = (dto.phone || dto.email || '').trim();
    if (!rawTarget) {
      throw new UnauthorizedException('Please provide phone number or email');
    }

    const cleanTarget = rawTarget.replace(/[\s\-\(\)]/g, '').toLowerCase();
    const providedOtp = (dto.otp || '').trim();

    const record = this.otpStore.get(cleanTarget);
    const isMatchingStored = Boolean(record && record.code === providedOtp && Date.now() < record.expiresAt);
    const isFirebaseVerified = Boolean(dto.firebaseUid);

    if (!isFirebaseVerified && !isMatchingStored) {
      throw new UnauthorizedException('Invalid or expired verification code. Please check your phone SMS and try again.');
    }

    // Clean up consumed OTP
    if (record) {
      this.otpStore.delete(cleanTarget);
    }

    // Locate or create User
    let user = null;
    if (dto.phone) {
      const cleanPhoneDigits = cleanTarget.replace('+91', '').replace('+', '');
      const profile = await this.prisma.userProfile.findFirst({
        where: { phone: { contains: cleanPhoneDigits } },
        include: { user: { include: { profile: true } } },
      });
      if (profile?.user) {
        user = profile.user;
      } else {
        const phoneEmail = `${cleanPhoneDigits}@phone.rebuildup.com`;
        user = await this.prisma.user.findUnique({
          where: { email: phoneEmail },
          include: { profile: true },
        });
      }
    } else {
      user = await this.prisma.user.findUnique({
        where: { email: cleanTarget },
        include: { profile: true },
      });
    }

    if (!user) {
      const generatedPassword = uuidv4() + '!Aa1';
      const passwordHash = await bcrypt.hash(generatedPassword, 10);
      const isPhone = !!dto.phone;
      const cleanPhoneDigits = cleanTarget.replace('+91', '').replace('+', '');
      const email = isPhone ? `${cleanPhoneDigits}@phone.rebuildup.com` : cleanTarget;
      const rawFirstName = dto.firstName || (isPhone ? 'Patient' : cleanTarget.split('@')[0]) || 'Patient';
      const firstName = String(rawFirstName);
      const lastName = dto.lastName || '';

      user = await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          role: UserRole.PATIENT,
          isActive: true,
          profile: {
            create: {
              firstName: firstName.charAt(0).toUpperCase() + firstName.slice(1),
              lastName: lastName ? lastName.charAt(0).toUpperCase() + lastName.slice(1) : '',
              phone: dto.phone || null,
              timezone: 'Asia/Kolkata',
              locale: 'en',
              onboardingStage: 'IDENTITY',
              heightCm: 175,
              dietType: 'VEGETARIAN',
              activityLevel: 'MODERATE',
            },
          },
        },
        include: { profile: true },
      });
      this.logger.log(`Created new patient via OTP: ${user.id} (${cleanTarget})`);
    }

    if (!user.isActive || user.role !== UserRole.PATIENT) {
      throw new UnauthorizedException('Use your staff sign-in.');
    }

    const tokens = await this.createSession(user.id, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile: user.profile,
      },
      ...tokens,
    };
  }

  // ── Personalized Patient Portal Data ──────────────────────────────────────

  async getPortalData(userId?: string) {
    if (!userId) {
      const fallbackPatient = await this.prisma.user.findFirst({
        where: { role: UserRole.PATIENT },
        include: { profile: true },
      });
      if (!fallbackPatient) {
        throw new NotFoundException('No patient record found');
      }
      userId = fallbackPatient.id;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user) {
      throw new NotFoundException(`User ${userId} not found`);
    }

    // Care team
    const doctor = await this.prisma.doctor.findFirst({
      include: { user: { include: { profile: true } } },
    });
    const nurse = await this.prisma.nurse.findFirst({
      include: { user: { include: { profile: true } } },
    });

    // Orders placed by this patient
    const orders = await this.prisma.order.findMany({
      where: { patientId: user.id },
      include: {
        items: true,
        payments: true,
        consultation: true,
        nurseVisits: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Appointments scheduled
    const appointments = await this.prisma.appointment.findMany({
      where: { patientId: user.id },
      orderBy: { scheduledAt: 'desc' },
    });

    // Vitals recorded
    const vitals = await this.prisma.vital.findMany({
      where: { patientId: user.id },
      orderBy: { measuredAt: 'desc' },
      take: 20,
    });

    // Weight & BMI calculation
    const latestWeightVital = vitals.find((v) => v.type === VitalType.WEIGHT);
    const heightCm = user.profile?.heightCm || 175;
    const heightM = heightCm / 100;
    const currentWeightKg = latestWeightVital?.value || 82.4;
    const startingWeightKg = 89.0;
    const targetWeightKg = 70.0;
    const bmi = parseFloat((currentWeightKg / (heightM * heightM)).toFixed(1));

    let bmiCategory = 'Healthy Range';
    if (bmi >= 30) bmiCategory = 'Obesity (Class I) - GLP-1 Indicated';
    else if (bmi >= 25) bmiCategory = 'Overweight - Titration Active';

    const doctorName = doctor
      ? `Dr. ${doctor.user?.profile?.firstName || 'Priya'} ${doctor.user?.profile?.lastName || 'Sharma'}, MD`
      : 'Dr. Priya Sharma, MD';
    const nurseName = nurse
      ? `Nurse ${nurse.user?.profile?.firstName || 'Priya'} ${nurse.user?.profile?.lastName || 'Nair'}, RN`
      : 'Nurse Priya Nair, RN';

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile: user.profile,
        emrNumber: `RBU-EMR-${user.id.substring(0, 8).toUpperCase()}`,
      },
      biometrics: {
        heightCm,
        startingWeightKg,
        currentWeightKg,
        targetWeightKg,
        totalLostKg: parseFloat((startingWeightKg - currentWeightKg).toFixed(1)),
        bmi,
        bmiCategory,
        lastLoggedAt: latestWeightVital?.measuredAt || new Date().toISOString(),
      },
      careTeam: {
        doctor: {
          id: doctor?.id,
          name: doctorName,
          license: doctor?.registrationNumber || 'NMC-MCI-2015-84921',
          qualifications: doctor?.qualifications || 'MBBS, MD, DM (Endocrinology)',
          specialties: doctor?.specialties || ['Metabolic Health', 'GLP-1 Titration'],
          status: 'Online · Care Lead',
        },
        nurse: {
          id: nurse?.id,
          name: nurseName,
          license: nurse?.registrationNumber || 'KNC-RN-2018-49210',
          role: 'Home Biometric & Cold-Chain Support',
          status: 'Assigned',
        },
      },
      titrationPlan: {
        activeDrug: 'Semaglutide Peptide GLP-1',
        currentDose: '0.25 mg weekly',
        currentWeek: 2,
        totalWeeks: 12,
        phase: 'Initial Metabolic Conditioning (Week 1–4)',
        nextDoseTitration: '0.50 mg weekly (Week 5)',
        schedule: [
          { phase: 'Weeks 1–4', dose: '0.25 mg weekly', status: 'ACTIVE', notes: 'Receptor sensitization' },
          { phase: 'Weeks 5–8', dose: '0.50 mg weekly', status: 'UPCOMING', notes: 'Therapeutic appetite suppression' },
          { phase: 'Weeks 9–12', dose: '1.00 mg weekly', status: 'PLANNED', notes: 'Target metabolic maintenance' },
        ],
      },
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        amount: o.total,
        planTitle: o.items[0]?.title || 'Rebuild Up Starter Kit',
        createdAt: o.createdAt,
        shippingPincode: o.shippingPincode,
        paymentMethod: o.paymentMethod,
        paymentId: o.payments[0]?.razorpayPaymentId || 'pay_demo_verified',
      })),
      appointments: appointments.map((a) => ({
        id: a.id,
        mode: a.mode,
        status: a.status,
        scheduledAt: a.scheduledAt,
        durationMinutes: a.durationMinutes,
        videoRoomId: a.videoRoomId,
        videoUrl: `https://meet.rebuildup.com/room/${a.videoRoomId || 'rbu-clinical-room'}`,
      })),
      vitalsHistory: vitals.slice(0, 5).map((v) => ({
        id: v.id,
        type: v.type,
        value: v.value,
        unit: v.unit,
        measuredAt: v.measuredAt,
      })),
    };
  }

  async updateProfileBiometrics(
    userId: string,
    dto: {
      currentWeightKg?: number;
      targetWeightKg?: number;
      heightCm?: number;
      firstName?: string;
      lastName?: string;
      phone?: string;
    },
  ) {
    if (!userId) {
      throw new UnauthorizedException('User ID required');
    }

    if (dto.firstName || dto.lastName || dto.phone || dto.heightCm) {
      await this.prisma.userProfile.update({
        where: { userId },
        data: {
          firstName: dto.firstName,
          lastName: dto.lastName,
          phone: dto.phone,
          heightCm: dto.heightCm ? parseFloat(String(dto.heightCm)) : undefined,
        },
      });
    }

    if (dto.currentWeightKg) {
      await this.prisma.vital.create({
        data: {
          patientId: userId,
          type: VitalType.WEIGHT,
          value: parseFloat(String(dto.currentWeightKg)),
          unit: 'kg',
          source: SourceType.SELF_REPORTED,
          measuredAt: new Date(),
        },
      });
    }

    return this.getPortalData(userId);
  }

  async refreshTokens(refreshToken: string) {
    const session = await this.prisma.session.findFirst({
      where: {
        refreshToken,
        status: 'ACTIVE',
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });

    if (!session?.user.isActive) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Rotate refresh token
    const newRefreshToken = uuidv4();
    const rotated = await this.prisma.session.updateMany({
      where: { id: session.id, refreshToken, status: 'ACTIVE', expiresAt: { gt: new Date() } },
      data: {
        refreshToken: newRefreshToken,
        expiresAt: this.getRefreshExpiry(),
      },
    });

    if (!rotated.count) throw new UnauthorizedException('Session expired or already refreshed');

    const accessToken = this.generateAccessToken(
      session.user.id,
      session.user.email,
      session.user.role,
      session.id,
    );

    return {
      accessToken,
      refreshToken: newRefreshToken,
      expiresIn: 604800, // 7 days
    };
  }

  listSessions(userId: string) {
    return this.prisma.session.findMany({
      where: { userId, status: 'ACTIVE', expiresAt: { gt: new Date() } },
      select: { id: true, deviceInfo: true, createdAt: true, expiresAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async logout(userId: string, sessionId: string) {
    await this.prisma.session.updateMany({
      where: { id: sessionId, userId, status: 'ACTIVE' },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });
  }

  async validateUser(userId: string, sessionId: string) {
    return this.prisma.user.findUnique({
      where: {
        id: userId, isActive: true,
        sessions: { some: { id: sessionId, status: 'ACTIVE', expiresAt: { gt: new Date() } } },
      },
      include: {
        profile: true,
        organizationMembers: {
          where: { isActive: true },
          include: { organization: true },
        },
      },
    });
  }

  // ── Private Helpers ────────────────────────────────────────────────────

  private async createSession(userId: string, role: UserRole) {
    const sessionId = uuidv4();
    const refreshToken = uuidv4();

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });

    const orgMember = await this.prisma.organizationMember.findFirst({
      where: { userId, isActive: true },
    });

    await this.prisma.session.create({
      data: {
        id: sessionId,
        userId,
        refreshToken,
        status: 'ACTIVE',
        expiresAt: this.getRefreshExpiry(),
      },
    });

    const accessToken = this.generateAccessToken(
      userId,
      user.email,
      role,
      sessionId,
      orgMember?.organizationId ?? null,
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: 604800, // 7 days
    };
  }

  private generateAccessToken(
    userId: string,
    email: string,
    role: UserRole,
    sessionId: string,
    orgId: string | null = null,
  ): string {
    return this.jwtService.sign({
      sub: userId,
      email,
      role,
      orgId,
      sessionId,
    });
  }

  private getRefreshExpiry(): Date {
    const days = parseInt(this.config.get('JWT_REFRESH_EXPIRY', '7d').replace('d', ''), 10);
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + days);
    return expiry;
  }
}
