import { BadRequestException, NotFoundException } from '@nestjs/common';
import { MedicationService } from '../../src/modules/medication/medication.service';
import { CarePlanService } from '../../src/modules/care-plan/care-plan.service';
import { VisitService } from '../../src/modules/visit/visit.service';
import { AlertService } from '../../src/modules/alert/alert.service';
import { PrismaService } from '../../src/common/prisma/prisma.service';
import { AuditService } from '../../src/modules/audit/audit.service';
import { MedicationStatus, CarePlanStatus, VisitAnswerSource, AlertSeverity, AlertStatus } from '@prisma/client';

describe('Rebuild Up — Clinical Invariants Verification', () => {
  let mockPrisma: any;
  let mockAudit: any;

  beforeEach(() => {
    mockAudit = {
      log: jest.fn().mockResolvedValue({ id: 'aud-1' }),
      logEvent: jest.fn().mockResolvedValue({ id: 'aud-1' }),
      computeHash: jest.fn().mockReturnValue('mock-hash'),
    };
  });

  describe('Prescription Immutability (Spec §14)', () => {
    it('updating a prescription increments version and creates a new row instead of mutating existing', async () => {
      mockPrisma = {
        medication: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'med-101',
            patientId: 'patient-01',
            genericName: 'Metformin',
            prescriptions: [
              {
                id: 'rx-v1',
                version: 1,
                sigText: 'Take 500mg daily',
                doseValue: 500,
                doseUnit: 'mg',
              },
            ],
          }),
        },
        prescription: {
          create: jest.fn().mockImplementation((args) => Promise.resolve({
            id: 'rx-v2',
            ...args.data,
          })),
        },
      };

      const medService = new MedicationService(mockPrisma as PrismaService, mockAudit as AuditService);

      const newRx = await medService.updatePrescription('med-101', 'doctor-01', {
        sigText: 'Take 1000mg daily with food',
        doseValue: 1000,
        doseUnit: 'mg',
        frequency: 'ONCE_DAILY',
        startDate: '2026-09-20',
        instructionsSource: 'Doctor titration',
      });

      expect(newRx.version).toBe(2);
      expect(mockPrisma.prescription.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            medicationId: 'med-101',
            version: 2,
            doseValue: 1000,
          }),
        }),
      );
      expect(mockAudit.logEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'PRESCRIPTION_UPDATED',
          metadata: expect.objectContaining({ previousVersion: 1, newVersion: 2 }),
        }),
      );
    });
  });

  describe('Care Plan Immutability & Version Progression (Spec §13)', () => {
    it('creating a new care plan version supersedes previous active version and increments version counter', async () => {
      mockPrisma = {
        carePlan: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'cp-01',
            patientId: 'patient-01',
            versions: [
              {
                id: 'cpv-1',
                versionNumber: 1,
                status: CarePlanStatus.ACTIVE,
              },
            ],
          }),
        },
        carePlanVersion: {
          update: jest.fn().mockResolvedValue({ id: 'cpv-1', status: CarePlanStatus.SUPERSEDED }),
          create: jest.fn().mockImplementation((args) => Promise.resolve({
            id: 'cpv-2',
            ...args.data,
          })),
        },
      };

      const carePlanService = new CarePlanService(mockPrisma as PrismaService, mockAudit as AuditService);

      const newVersion = await carePlanService.createNewVersion('cp-01', 'doctor-01', {
        goals: [
          {
            metric: 'Fasting Glucose',
            targetValue: 90,
            targetUnit: 'mg/dL',
            frequency: 'DAILY',
            source: 'CLINICIAN_ENTERED',
          },
        ],
        tasks: [
          {
            type: 'MEDICATION',
            description: 'Take titrated dose',
            ownerId: 'patient-01',
          },
        ],
      });

      // Previous version must be superseded
      expect(mockPrisma.carePlanVersion.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'cpv-1' },
          data: { status: CarePlanStatus.SUPERSEDED },
        }),
      );

      // New version number must be 2
      expect(newVersion.versionNumber).toBe(2);
      expect(newVersion.status).toBe(CarePlanStatus.ACTIVE);
    });
  });

  describe('Visit Answer Provenance (Spec §11 & §12)', () => {
    it('editing a visit answer preserves the original row and creates a new row with CLINICIAN_EDITED source', async () => {
      mockPrisma = {
        visitAnswer: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'ans-previsit-1',
            questionId: 'q-energy',
            scaleValue: 5,
            source: VisitAnswerSource.PATIENT_PREVISIT,
            answeredBy: 'patient-01',
            selectedOptionIds: [],
            freeText: null,
            numericValue: null,
          }),
          create: jest.fn().mockImplementation((args) => Promise.resolve({
            id: 'ans-clinician-2',
            ...args.data,
          })),
        },
      };

      const visitService = new VisitService(mockPrisma as PrismaService, mockAudit as AuditService);

      const editedAnswer = await visitService.editAnswer('visit-01', 'doctor-01', {
        originalAnswerId: 'ans-previsit-1',
        scaleValue: 7,
      });

      expect(editedAnswer.source).toBe(VisitAnswerSource.CLINICIAN_EDITED);
      expect(editedAnswer.originalAnswerId).toBe('ans-previsit-1');
      expect(editedAnswer.answeredBy).toBe('doctor-01');
      expect(editedAnswer.scaleValue).toBe(7);

      expect(mockAudit.logEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'VISIT_ANSWER_EDITED',
          metadata: expect.objectContaining({
            originalAnswerId: 'ans-previsit-1',
            originalSource: VisitAnswerSource.PATIENT_PREVISIT,
          }),
        }),
      );
    });
  });

  describe('Doctor Isolation & New Medication Validation', () => {
    it('blocks a clinician from prescribing to an unassigned patient and rejects non-positive doses', async () => {
      mockPrisma = {
        careRequest: { findMany: jest.fn().mockResolvedValue([]) },
        carePlan: { findMany: jest.fn().mockResolvedValue([]) },
        user: { findMany: jest.fn().mockResolvedValue([]) },
        medication: { create: jest.fn() },
      };

      const medService = new MedicationService(mockPrisma as PrismaService, mockAudit as AuditService);

      await expect(
        medService.prescribeMedication(
          'doctor-01',
          {
            patientId: 'unassigned-patient',
            genericName: 'Semaglutide',
            formulation: 'Pen',
            route: 'Subcutaneous',
            strength: '0.25 mg',
            sigText: 'Inject once weekly',
            doseValue: 0.25,
            doseUnit: 'mg',
            frequency: 'ONCE_WEEKLY',
            startDate: '2026-11-26',
            instructionsSource: 'CLINICIAN',
          },
          'CLINICIAN',
        ),
      ).rejects.toThrow(NotFoundException);

      await expect(
        medService.prescribeMedication(
          'doctor-01',
          {
            patientId: 'patient-01',
            genericName: 'Semaglutide',
            formulation: 'Pen',
            route: 'Subcutaneous',
            strength: '0.25 mg',
            sigText: 'Inject once weekly',
            doseValue: 0,
            doseUnit: 'mg',
            frequency: 'ONCE_WEEKLY',
            startDate: '2026-11-26',
            instructionsSource: 'CLINICIAN',
          },
          'MEDICAL_ADMIN',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('Alert Escalation & Care Plan Constraint Validation', () => {
    it('escalates an attention alert to URGENT, logs audit, and blocks resolved or empty reasons', async () => {
      mockPrisma = {
        alert: {
          findUnique: jest.fn()
            .mockResolvedValueOnce({
              id: 'al-1',
              patientId: 'patient-01',
              severity: AlertSeverity.ATTENTION,
              status: AlertStatus.OPEN,
              acknowledgedBy: null,
              acknowledgedAt: null,
            })
            .mockResolvedValueOnce({
              id: 'al-2',
              patientId: 'patient-01',
              severity: AlertSeverity.CLINICAL_REVIEW,
              status: AlertStatus.RESOLVED,
            }),
          update: jest.fn().mockImplementation((args) =>
            Promise.resolve({ id: 'al-1', ...args.data }),
          ),
        },
        careRequest: { findMany: jest.fn().mockResolvedValue([{ patientId: 'patient-01' }]) },
        carePlan: { findMany: jest.fn().mockResolvedValue([]) },
        user: { findMany: jest.fn().mockResolvedValue([]) },
      };

      const alertService = new AlertService(mockPrisma as PrismaService, mockAudit as AuditService);

      const escalated = await alertService.escalateAlert(
        'al-1',
        'doctor-01',
        'Persistent resting tachycardia',
        'CLINICIAN',
      );

      expect(escalated.severity).toBe(AlertSeverity.URGENT);
      expect(escalated.status).toBe(AlertStatus.ACKNOWLEDGED);
      expect(mockAudit.logEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'ALERT_ESCALATED',
          resourceId: 'al-1',
          metadata: expect.objectContaining({
            previousSeverity: AlertSeverity.ATTENTION,
            newSeverity: AlertSeverity.URGENT,
            reason: 'Persistent resting tachycardia',
          }),
        }),
      );

      await expect(
        alertService.escalateAlert('al-2', 'doctor-01', 'Need urgent review', 'CLINICIAN'),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects blank care plan constraints and isolates unassigned clinicians', async () => {
      mockPrisma = {
        carePlanVersion: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'cpv-1',
            carePlanId: 'cp-1',
            carePlan: { patientId: 'patient-99' },
          }),
        },
        careRequest: { findMany: jest.fn().mockResolvedValue([]) },
        carePlan: { findMany: jest.fn().mockResolvedValue([]) },
        user: { findMany: jest.fn().mockResolvedValue([]) },
      };

      const carePlanService = new CarePlanService(mockPrisma as PrismaService, mockAudit as AuditService);

      await expect(
        carePlanService.addConstraint(
          'cp-1',
          { type: 'DIETARY', description: '   ', source: 'Dr. Priya' },
          'doctor-01',
          'CLINICIAN',
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        carePlanService.addConstraint(
          'cp-1',
          { type: 'DIETARY', description: 'Avoid grapefruit', source: 'Dr. Priya' },
          'doctor-01',
          'CLINICIAN',
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
