import { Injectable, NotFoundException } from '@nestjs/common';
import { ConsentPurpose } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ConsentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Grant consent for a specific purpose.
   * Creates or updates the consent record and logs an event.
   */
  async grant(params: {
    userId: string;
    purpose: ConsentPurpose;
    version: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const consent = await this.prisma.consent.upsert({
      where: {
        userId_purpose: {
          userId: params.userId,
          purpose: params.purpose,
        },
      },
      create: {
        userId: params.userId,
        purpose: params.purpose,
        granted: true,
        version: params.version,
      },
      update: {
        granted: true,
        version: params.version,
      },
    });

    // Log consent event
    await this.prisma.consentEvent.create({
      data: {
        consentId: consent.id,
        action: 'GRANTED',
        version: params.version,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
    });

    // Audit trail
    await this.audit.log({
      actorId: params.userId,
      actorRole: 'PATIENT',
      action: 'CREATE',
      resourceType: 'consent',
      resourceId: consent.id,
      after: { purpose: params.purpose, granted: true },
      source: 'PATIENT',
    });

    return consent;
  }

  /**
   * Revoke consent. Creates revocation event but preserves the grant record.
   * Spec §54: Consent revocation does not delete the grant history.
   */
  async revoke(params: {
    userId: string;
    consentId: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const consent = await this.prisma.consent.findFirst({
      where: { id: params.consentId, userId: params.userId },
    });

    if (!consent) {
      throw new NotFoundException('Consent record not found');
    }

    const updated = await this.prisma.consent.update({
      where: { id: params.consentId },
      data: { granted: false },
    });

    await this.prisma.consentEvent.create({
      data: {
        consentId: consent.id,
        action: 'REVOKED',
        version: consent.version,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
    });

    await this.audit.log({
      actorId: params.userId,
      actorRole: 'PATIENT',
      action: 'UPDATE',
      resourceType: 'consent',
      resourceId: consent.id,
      before: { purpose: consent.purpose, granted: true },
      after: { purpose: consent.purpose, granted: false },
      source: 'PATIENT',
    });

    return updated;
  }

  /**
   * Get all consent states for a user.
   */
  async getConsentStates(userId: string) {
    return this.prisma.consent.findMany({
      where: { userId },
      include: { events: { orderBy: { createdAt: 'desc' }, take: 5 } },
    });
  }

  /**
   * Check if a specific consent is granted.
   * Used by data-access endpoints to enforce consent-based access control.
   */
  async isGranted(userId: string, purpose: ConsentPurpose): Promise<boolean> {
    const consent = await this.prisma.consent.findUnique({
      where: { userId_purpose: { userId, purpose } },
    });
    return consent?.granted ?? false;
  }
}
