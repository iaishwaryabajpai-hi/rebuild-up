import { Controller, ForbiddenException, Post, Get, Header, Body, Query, UseGuards, Req, HttpCode, HttpStatus, Param, ParseUUIDPipe } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';
import { AuthService } from './auth.service';
import { IsEmail, IsString, MinLength, MaxLength, Matches, IsEnum, IsOptional } from 'class-validator';
import { UserRole } from '@prisma/client';

// ── DTOs ────────────────────────────────────────────────────────────────────

class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  firstName!: string;

  @IsString()
  lastName!: string;

  @IsEnum(UserRole)
  role!: UserRole;

  @IsOptional()
  @IsString()
  organizationId?: string;
}

class LoginDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[a-zA-Z0-9_.-]{3,32}$/)
  username?: string;

  @IsString()
  password!: string;
  @IsOptional()
  @Matches(/^(?:\d{6}|[a-fA-F0-9]{20})$/)
  authenticatorCode?: string;
}

class StartAuthenticatorDto {
  @IsString()
  @MaxLength(200)
  password!: string;
}

class ConfirmAuthenticatorDto {
  @IsString()
  @MaxLength(1024)
  ticket!: string;

  @Matches(/^\d{6}$/)
  code!: string;
}

class GoogleSetupDto {
  @IsString()
  @MaxLength(4096)
  setupToken!: string;

  @IsString()
  @Matches(/^[a-zA-Z0-9_.-]{3,32}$/)
  username!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}

class RefreshDto {
  @IsString()
  refreshToken!: string;
}

class GoogleLoginDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  idToken?: string;

  @IsOptional()
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsString()
  photoUrl?: string;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}

class SendOtpDto {
  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  email?: string;
}

class VerifyOtpDto {
  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsString()
  otp!: string;

  @IsOptional()
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsString()
  firebaseUid?: string;
}

class UpdateProfileDto {
  @IsOptional()
  currentWeightKg?: number;

  @IsOptional()
  targetWeightKg?: number;

  @IsOptional()
  heightCm?: number;

  @IsOptional()
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsString()
  phone?: string;
}

// ── Controller ──────────────────────────────────────────────────────────────

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    if (dto.role !== UserRole.PATIENT || dto.organizationId) {
      throw new ForbiddenException('Public registration is for patient accounts.');
    }
    return this.authService.register({ ...dto, email: dto.email.trim().toLowerCase() });
  }

  @Post('login')
  @Header('Cache-Control', 'no-store')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('google')
  @HttpCode(HttpStatus.OK)
  async loginWithGoogle(@Body() dto: GoogleLoginDto) {
    return this.authService.loginWithGoogle(dto);
  }

  @Post('google/setup')
  @HttpCode(HttpStatus.OK)
  async finishGoogleSetup(@Body() dto: GoogleSetupDto) {
    return this.authService.finishGoogleSetup(dto);
  }

  @Post('otp/send')
  @HttpCode(HttpStatus.OK)
  async sendOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendOtp(dto);
  }

  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto);
  }

  @Get('portal-data')
  @HttpCode(HttpStatus.OK)
  async getPortalData(@Query('userId') queryUserId?: string, @Req() req?: any) {
    const userId = queryUserId || req?.user?.id || req?.user?.sub;
    return this.authService.getPortalData(userId);
  }

  @Post('profile/update')
  @HttpCode(HttpStatus.OK)
  async updateProfile(@Body() dto: UpdateProfileDto, @Query('userId') queryUserId?: string, @Req() req?: any) {
    const userId = queryUserId || req?.user?.id || req?.user?.sub;
    return this.authService.updateProfileBiometrics(userId, dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() dto: RefreshDto) {
    return this.authService.refreshTokens(dto.refreshToken);
  }

  @Get('authenticator')
  @Header('Cache-Control', 'no-store')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN)
  authenticatorStatus(@Req() req: any) {
    return this.authService.authenticatorStatus(req.user.id);
  }

  @Post('authenticator/start')
  @Header('Cache-Control', 'no-store')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN)
  startAuthenticator(@Req() req: any, @Body() input: StartAuthenticatorDto) {
    return this.authService.startAuthenticator(req.user.id, input.password);
  }

  @Post('authenticator/confirm')
  @Header('Cache-Control', 'no-store')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN)
  confirmAuthenticator(@Req() req: any, @Body() input: ConfirmAuthenticatorDto) {
    return this.authService.confirmAuthenticator(req.user.id, req.user.sessionId, input.ticket, input.code);
  }

  @Get('sessions')
  @UseGuards(AuthGuard('jwt'))
  async sessions(@Req() req: any) {
    const sessions = await this.authService.listSessions(req.user.id);
    return sessions.map(session => ({ ...session, current: session.id === req.user.sessionId }));
  }

  @Post('sessions/:id/revoke')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard('jwt'))
  async revokeSession(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    await this.authService.logout(req.user.id, id);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard('jwt'))
  async logout(@Req() req: any) {
    await this.authService.logout(req.user.id, req.user.sessionId);
  }
}
