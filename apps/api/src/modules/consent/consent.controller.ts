import {
  Controller, Post, Get, Body, Param, Req, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { IsEnum, IsString, IsOptional } from 'class-validator';
import { ConsentPurpose } from '@prisma/client';
import { ConsentService } from './consent.service';

class GrantConsentDto {
  @IsEnum(ConsentPurpose)
  purpose!: ConsentPurpose;

  @IsString()
  @IsOptional()
  version?: string;
}

@Controller('consents')
@UseGuards(AuthGuard('jwt'))
export class ConsentController {
  constructor(private readonly consentService: ConsentService) {}

  @Post()
  async grant(@Req() req: any, @Body() dto: GrantConsentDto) {
    return this.consentService.grant({
      userId: req.user.id,
      purpose: dto.purpose,
      version: dto.version ?? '1.0',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post(':id/revoke')
  @HttpCode(HttpStatus.OK)
  async revoke(@Req() req: any, @Param('id') id: string) {
    return this.consentService.revoke({
      userId: req.user.id,
      consentId: id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get()
  async list(@Req() req: any) {
    return this.consentService.getConsentStates(req.user.id);
  }
}
