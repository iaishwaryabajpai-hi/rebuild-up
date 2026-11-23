import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../common/prisma/prisma.service';

/**
 * Audit Service — Records immutable audit events for clinical mutations.
 * Spec §30: Every sensitive change must be traceable.
 * 
 * INVARIANTS:
 * - Audit events are APPEND-ONLY — never update or delete
 * - before_hash and after_hash provide integrity markers
 * - reason is REQUIRED for BREAK_GLASS and certain clinical mutations
 */
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    actorId: string;
    actorRole: string;
    organizationId?: string;
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'VIEW' | 'EXPORT' | 'BREAK_GLASS';
    resourceType: string;
    resourceId: string;
    before?: unknown;
    after?: unknown;
    source: 'PATIENT' | 'CLINICIAN' | 'DEVICE' | 'AI' | 'API' | 'SYSTEM';
    requestId?: string;
    ipAddress?: string;
    deviceMetadata?: string;
    reason?: string;
  }) {
    const beforeHash = params.before
      ? this.computeHash(params.before)
      : null;
    const afterHash = params.after
      ? this.computeHash(params.after)
      : null;

    return this.prisma.auditEvent.create({
      data: {
        actorId: params.actorId,
        actorRole: params.actorRole,
        organizationId: params.organizationId,
        action: params.action,
        resourceType: params.resourceType,
        resourceId: params.resourceId,
        beforeHash,
        afterHash,
        source: params.source,
        requestId: params.requestId ?? uuidv4(),
        ipAddress: params.ipAddress,
        deviceMetadata: params.deviceMetadata,
        reason: params.reason,
      },
    });
  }

  /**
   * Convenience helper for clinical domain module audit event logging
   */
  async logEvent(params: {
    action: string;
    actorId: string;
    resourceType: string;
    resourceId: string;
    patientId?: string;
    metadata?: any;
  }) {
    return this.log({
      actorId: params.actorId,
      actorRole: 'CLINICIAN',
      action: 'CREATE',
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      after: params.metadata,
      source: 'CLINICIAN',
      reason: params.action,
    });
  }

  /**
   * Compute SHA-256 hash of a data object for integrity verification.
   */
  computeHash(data: unknown): string {
    const json = JSON.stringify(data, Object.keys(data as object || {}).sort());
    return createHash('sha256').update(json).digest('hex');
  }
}
