import { AuditService } from '../../src/modules/audit/audit.service';
import { PrismaService } from '../../src/common/prisma/prisma.service';

describe('AuditService — Clinical Immutability & Integrity', () => {
  let auditService: AuditService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      auditEvent: {
        create: jest.fn().mockImplementation((args) => Promise.resolve({ id: 'aud-1', ...args.data })),
      },
    };
    auditService = new AuditService(mockPrisma as PrismaService);
  });

  it('should compute deterministic SHA-256 hash for identical data structures regardless of key order', () => {
    const objA = { patientId: 'p-1', doseValue: 500, drug: 'Metformin' };
    const objB = { drug: 'Metformin', doseValue: 500, patientId: 'p-1' };

    const hashA = auditService.computeHash(objA);
    const hashB = auditService.computeHash(objB);

    expect(hashA).toBeDefined();
    expect(hashA).toHaveLength(64); // 64 hex chars for SHA-256
    expect(hashA).toEqual(hashB);
  });

  it('should produce distinct SHA-256 hashes when clinical data is altered', () => {
    const original = { patientId: 'p-1', doseValue: 500, drug: 'Metformin' };
    const altered = { patientId: 'p-1', doseValue: 1000, drug: 'Metformin' };

    const originalHash = auditService.computeHash(original);
    const alteredHash = auditService.computeHash(altered);

    expect(originalHash).not.toEqual(alteredHash);
  });

  it('should record an append-only audit event with afterHash', async () => {
    const result = await auditService.log({
      actorId: 'doc-1',
      actorRole: 'DOCTOR',
      action: 'CREATE',
      resourceType: 'PRESCRIPTION',
      resourceId: 'rx-101',
      after: { sigText: 'Take 500mg daily' },
      source: 'CLINICIAN',
    });

    expect(mockPrisma.auditEvent.create).toHaveBeenCalledTimes(1);
    expect(result.afterHash).toBeDefined();
    expect(result.actorId).toBe('doc-1');
  });
});
