import { createHmac, randomBytes } from 'node:crypto';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { QuestionType } from '@prisma/client';
import { authenticatorStep, hashRecoveryCode, seal, setupKey, unseal } from '../../src/modules/auth/authenticator';
import { requireDoctorHours } from '../../src/modules/auth/doctor-hours';
import { VisitService } from '../../src/modules/visit/visit.service';

describe('Doctor Access Controls, Working Hours, and Private Library', () => {
  describe('TOTP Authenticator Helpers', () => {
    it('seals, unseals, and rejects tampered ciphertext or wrong context', () => {
      const key = randomBytes(32);
      const token = seal({ secret: 'abcd', expires: 123456 }, key, 'enrollment:doc-1');

      expect(unseal<{ secret: string; expires: number }>(token, key, 'enrollment:doc-1')).toEqual({
        secret: 'abcd',
        expires: 123456,
      });
      expect(() => unseal(token, key, 'enrollment:doc-2')).toThrow();
      expect(() => unseal(token.slice(0, -2) + 'xx', key, 'enrollment:doc-1')).toThrow();
    });

    it('verifies a valid 6-digit TOTP step and rejects invalid codes', () => {
      const secretBuf = randomBytes(20);
      const secretHex = secretBuf.toString('hex');
      const now = 1_760_000_000_000;
      const step = Math.floor(now / 30_000);
      const counter = Buffer.alloc(8);
      counter.writeBigUInt64BE(BigInt(step));
      const digest = createHmac('sha1', secretBuf).update(counter).digest();
      const offset = digest[digest.length - 1]! & 15;
      const code = String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');

      expect(setupKey(secretBuf)).toMatch(/^[A-Z2-7]{32}$/);
      expect(authenticatorStep(secretHex, code, now)).toBe(step);
      expect(authenticatorStep(secretHex, '00000a', now)).toBeUndefined();
      expect(hashRecoveryCode('AbCd')).toBe(hashRecoveryCode('abcd'));
    });
  });

  describe('Doctor Working Hours (IST)', () => {
    it('allows booking when no working hours exist, and enforces IST windows when set', async () => {
      const noHoursDb = { doctorAvailability: { findMany: jest.fn().mockResolvedValue([]) } };
      await expect(requireDoctorHours(noHoursDb as any, 'doc-1', new Date('2026-12-07T04:00:00Z'))).resolves.toBeUndefined();

      // Monday 10:00 IST = 04:30 UTC (2026-12-07 is a Monday)
      const mondayHoursDb = {
        doctorAvailability: {
          findMany: jest.fn().mockResolvedValue([{ dayOfWeek: 1, startTime: '09:00', endTime: '17:00' }]),
        },
      };
      await expect(requireDoctorHours(mondayHoursDb as any, 'doc-1', new Date('2026-12-07T04:30:00Z'))).resolves.toBeUndefined();

      // Monday 19:00 IST = 13:30 UTC (outside 09:00-17:00 IST)
      await expect(requireDoctorHours(mondayHoursDb as any, 'doc-1', new Date('2026-12-07T13:30:00Z'))).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('Private Library & Consultation Signature', () => {
    it('blocks reading another author’s private ORDER_SET template and rejects invalid order-set categories', async () => {
      const findUnique = jest.fn().mockResolvedValue({
        id: 'tpl-1',
        formType: 'ORDER_SET',
        authorId: 'doctor-owner',
        versions: [],
      });
      const visitService = new VisitService({ formTemplate: { findUnique } } as any, {} as any);

      await expect(visitService.getTemplate('tpl-1', undefined, 'other-doctor')).rejects.toThrow(NotFoundException);

      await expect(
        visitService.createTemplate('doctor-owner', {
          name: 'Invalid set',
          description: 'Bad section category',
          formType: 'ORDER_SET',
          sections: [
            {
              title: 'Unsupported category',
              order: 0,
              questions: [{ text: 'CBC', type: QuestionType.FREE_TEXT, required: false, order: 0 }],
            },
          ],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('appends saved physician consultationSignature when signing a consultation', async () => {
      const visitNoteCreate = jest.fn().mockResolvedValue({ id: 'vn-1' });
      const tx = {
        visit: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
        visitDraft: { findUnique: jest.fn().mockResolvedValue({ revision: 3 }), deleteMany: jest.fn() },
        userProfile: { findUnique: jest.fn().mockResolvedValue({ consultationSignature: 'Dr. Priya Sharma, MD (Endocrinology)' }) },
        visitNote: { create: visitNoteCreate },
        messageThread: { findFirst: jest.fn().mockResolvedValue({ id: 'thr-1' }) },
        message: { create: jest.fn().mockResolvedValue({ id: 'msg-1' }) },
        auditEvent: { create: jest.fn().mockResolvedValue({ id: 'aud-1' }) },
      };
      const visitService = new VisitService(
        { $transaction: (fn: (client: typeof tx) => Promise<unknown>) => fn(tx) } as any,
        {} as any,
      );

      const signed = await visitService.sign('visit-1', 'doctor-1', {
        revision: 3,
        patientId: 'patient-1',
        notes: 'Subjective: tolerating 0.5mg well.',
        summary: 'Continue current dose and repeat HbA1c in 6 weeks.',
      });

      expect(signed).toEqual({ id: 'visit-1', status: 'COMPLETED' });
      expect(visitNoteCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            noteType: 'SIGNED_CONSULTATION',
            content: 'Subjective: tolerating 0.5mg well.\n\nDr. Priya Sharma, MD (Endocrinology)',
          }),
        }),
      );
    });
  });
});
