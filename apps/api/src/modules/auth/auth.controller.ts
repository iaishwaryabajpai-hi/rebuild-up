import { Controller, ForbiddenException, Post, Get, Body, Query, UseGuards, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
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

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard('jwt'))
  async logout(@Req() req: any) {
    await this.authService.logout(req.user.sessionId);
  }
}
