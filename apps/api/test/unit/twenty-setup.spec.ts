import { TwentySetupService } from '../../src/modules/twenty/twenty.setup.service';
import { TwentyService } from '../../src/modules/twenty/twenty.service';
import { PrismaService } from '../../src/common/prisma/prisma.service';

describe('Rebuild Up — Twenty CRM Custom Setup & Schema Test Suite (Phase 6)', () => {
  let setupService: TwentySetupService;
  let mockTwentyService: jest.Mocked<Partial<TwentyService>>;
  let mockPrisma: any;

  beforeEach(() => {
    mockTwentyService = {
      healthCheck: jest.fn().mockResolvedValue(true),
    };

    mockPrisma = {};

    setupService = new TwentySetupService(
      mockTwentyService as any,
      mockPrisma as any,
    );
  });

  describe('1. Patient Care Journey Pipeline Verification', () => {
    it('defines exactly 7 ordered stages matching the Rebuild Up clinical spec', () => {
      const stages = setupService.pipelineStages;
      expect(stages).toHaveLength(7);

      const expectedStageIds = [
        'LEAD',
        'ASSESSMENT',
        'ONBOARDED',
        'TITRATING',
        'MAINTENANCE',
        'GRADUATED',
        'CHURNED',
      ];

      expect(stages.map((s) => s.id)).toEqual(expectedStageIds);
      stages.forEach((stage, idx) => {
        expect(stage.order).toBe(idx + 1);
        expect(stage.color).toBeDefined();
        expect(stage.description).toBeTruthy();
      });
    });

    it('assigns Rebuild Up brand colors to active clinical stages', () => {
      const titratingStage = setupService.pipelineStages.find((s) => s.id === 'TITRATING');
      expect(titratingStage?.color).toBe('#00C9A7'); // Rebuild Up Teal

      const graduatedStage = setupService.pipelineStages.find((s) => s.id === 'GRADUATED');
      expect(graduatedStage?.color).toBe('#845EF7'); // Rebuild Up Accent Purple
    });
  });

  describe('2. PatientProfile Custom Fields Schema Verification', () => {
    it('defines all required metabolic, medication, and titration custom fields', () => {
      const fields = setupService.customFields;
      expect(fields.length).toBeGreaterThanOrEqual(10);

      const fieldNames = fields.map((f) => f.name);

      expect(fieldNames).toContain('cohort');
      expect(fieldNames).toContain('currentMedication');
      expect(fieldNames).toContain('currentDoseMg');
      expect(fieldNames).toContain('targetDoseMg');
      expect(fieldNames).toContain('titrationWeek');
      expect(fieldNames).toContain('nextInjectionDate');
      expect(fieldNames).toContain('bmi');
      expect(fieldNames).toContain('lastWeightKg');
      expect(fieldNames).toContain('dietType');
      expect(fieldNames).toContain('activityLevel');
    });

    it('defines valid options for categorical cohort and activity fields', () => {
      const cohortField = setupService.customFields.find((f) => f.name === 'cohort');
      expect(cohortField?.type).toBe('SELECT');
      expect(cohortField?.options).toContain('PCOS Care');
      expect(cohortField?.options).toContain('Metabolic Syndrome');

      const activityField = setupService.customFields.find((f) => f.name === 'activityLevel');
      expect(activityField?.options).toEqual(['SEDENTARY', 'LIGHT', 'MODERATE', 'ACTIVE']);
    });
  });

  describe('3. Care Team Workspace Views Verification', () => {
    it('configures specialized views for Active Titrations, Overdue Tasks, and New Leads', () => {
      const views = setupService.workspaceViews;
      expect(views).toHaveLength(3);

      const viewNames = views.map((v) => v.name);
      expect(viewNames).toContain('Active Titrations');
      expect(viewNames).toContain('Overdue Follow-ups');
      expect(viewNames).toContain('New Leads / Onboarding');

      const titrationsView = views.find((v) => v.name === 'Active Titrations');
      expect(titrationsView?.targetObject).toBe('Opportunity');
      expect(titrationsView?.filter).toEqual({ stage: 'TITRATING' });
    });
  });

  describe('4. Healthcare Touchpoint Activity Types Verification', () => {
    it('defines touchpoint types for medication, symptoms, and care coordination', () => {
      const touchpoints = setupService.healthcareTouchpoints;
      expect(touchpoints.length).toBeGreaterThanOrEqual(6);

      const types = touchpoints.map((t) => t.type);
      expect(types).toContain('DOSE_CONFIRMED');
      expect(types).toContain('DOSE_MISSED');
      expect(types).toContain('SYMPTOM_REPORT');
      expect(types).toContain('CLINICAL_ALERT');
      expect(types).toContain('NURSE_CHECKIN');
    });
  });

  describe('5. Metadata Provisioning Execution', () => {
    it('returns ONLINE_PROVISIONED when Twenty CRM is connected', async () => {
      const result = await setupService.provisionSetup();

      expect(result.status).toBe('ONLINE_PROVISIONED');
      expect(result.connected).toBe(true);
      expect(result.pipeline.stagesCount).toBe(7);
      expect(result.customFields.count).toBe(setupService.customFields.length);
    });

    it('returns OFFLINE_READY with full schema when Twenty CRM is not reachable', async () => {
      mockTwentyService.healthCheck = jest.fn().mockResolvedValue(false);

      const result = await setupService.provisionSetup();

      expect(result.status).toBe('OFFLINE_READY');
      expect(result.connected).toBe(false);
      expect(result.pipeline.stagesCount).toBe(7);
    });
  });
});
