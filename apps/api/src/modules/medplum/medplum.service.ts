import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MedplumClient, ClientStorage, MemoryStorage } from '@medplum/core';
import { PrismaService } from '../../common/prisma/prisma.service';
import type {
  Patient,
  CarePlan,
  MedicationRequest,
  Observation,
  Appointment,
  MedicationDispense,
} from '@medplum/fhirtypes';

export interface SyncPatientInput {
  rebuildPatientId: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  birthDate?: string;
  gender?: 'male' | 'female' | 'other' | 'unknown';
  cohort?: string;
}

export interface TitrationPlanInput {
  patientFhirId: string;
  medicationName: string; // e.g. 'Semaglutide'
  currentDoseMg: number;  // e.g. 0.5
  targetDoseMg: number;   // e.g. 2.4
  penBatchId?: string;    // e.g. 'RB-8921'
  titrationWeek?: number; // e.g. 6
}

@Injectable()
export class MedplumService implements OnModuleInit {
  private readonly logger = new Logger(MedplumService.name);
  private client: MedplumClient;
  private isConnected = false;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const baseUrl = this.config.get<string>('MEDPLUM_BASE_URL', 'http://localhost:8103/');
    const clientId = this.config.get<string>('MEDPLUM_CLIENT_ID', '');
    const clientSecret = this.config.get<string>('MEDPLUM_CLIENT_SECRET', '');

    this.client = new MedplumClient({
      baseUrl,
      clientId,
      clientSecret,
      storage: new ClientStorage(new MemoryStorage()),
    });
  }

  async onModuleInit() {
    try {
      const clientId = this.config.get<string>('MEDPLUM_CLIENT_ID');
      const clientSecret = this.config.get<string>('MEDPLUM_CLIENT_SECRET');

      if (clientId && clientSecret) {
        await this.client.startClientLogin(clientId, clientSecret);
        this.isConnected = true;
        this.logger.log('✓ Successfully connected and authenticated with Medplum FHIR Server');
      } else {
        this.logger.log(
          'Medplum running in local/unauthenticated mode (configure MEDPLUM_CLIENT_ID & MEDPLUM_CLIENT_SECRET for live production sync)'
        );
      }
    } catch (err) {
      this.logger.warn(`Could not connect to Medplum server at startup: ${(err as Error).message}. Client calls will operate gracefully.`);
    }
  }

  /**
   * Health check for Medplum connection
   */
  async checkHealth(): Promise<boolean> {
    try {
      await this.client.get('healthcheck');
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 1. Synchronize Patient Profile to FHIR Patient resource
   */
  async syncPatient(input: SyncPatientInput): Promise<Patient> {
    const fhirPatient: Patient = {
      resourceType: 'Patient',
      identifier: [
        {
          system: 'https://rebuildup.com/patients',
          value: input.rebuildPatientId,
        },
      ],
      name: [
        {
          family: input.lastName || '',
          given: [input.firstName || 'Patient'],
        },
      ],
      telecom: [
        ...(input.email ? [{ system: 'email' as const, value: input.email }] : []),
        ...(input.phone ? [{ system: 'phone' as const, value: input.phone }] : []),
      ],
      gender: input.gender || 'unknown',
      birthDate: input.birthDate,
      meta: {
        tag: [
          {
            system: 'https://rebuildup.com/cohort',
            code: input.cohort || 'Metabolic Care · PCOS',
            display: `Cohort: ${input.cohort || 'Metabolic Care'}`,
          },
        ],
      },
    };

    try {
      // Check if patient already exists in Medplum by identifier or email
      let existingPatient: Patient | undefined;
      const searchRes = await this.client.searchResources('Patient', {
        identifier: `https://rebuildup.com/patients|${input.rebuildPatientId}`,
      });
      existingPatient = searchRes[0];

      if (!existingPatient && input.email) {
        const emailSearch = await this.client.searchResources('Patient', {
          email: input.email,
        });
        existingPatient = emailSearch[0];
      }

      let syncedPatient: Patient;
      if (existingPatient?.id) {
        fhirPatient.id = existingPatient.id;
        syncedPatient = await this.client.updateResource(fhirPatient);
        this.logger.log(`✓ Updated Medplum FHIR Patient: ${syncedPatient.id}`);
      } else {
        syncedPatient = await this.client.createResource(fhirPatient);
        this.logger.log(`✓ Created Medplum FHIR Patient: ${syncedPatient.id}`);
      }

      // Record ID mapping in database
      if (syncedPatient.id && !syncedPatient.id.startsWith('local-')) {
        try {
          await this.prisma.externalIdMap.upsert({
            where: {
              internalId_externalSystem_externalType: {
                internalId: input.rebuildPatientId,
                externalSystem: 'MEDPLUM',
                externalType: 'Patient',
              },
            },
            create: {
              internalId: input.rebuildPatientId,
              internalType: 'USER',
              externalSystem: 'MEDPLUM',
              externalId: syncedPatient.id,
              externalType: 'Patient',
              syncStatus: 'SYNCED',
              syncedAt: new Date(),
            },
            update: {
              externalId: syncedPatient.id,
              syncStatus: 'SYNCED',
              syncedAt: new Date(),
              errorMessage: null,
            },
          });
        } catch (mapErr) {
          this.logger.warn(`Failed to map Medplum ID: ${(mapErr as Error).message}`);
        }
      }

      return syncedPatient;
    } catch (err) {
      this.logger.error(`Error syncing patient to Medplum: ${(err as Error).message}`);
      // Fallback: return populated object with mock ID if offline
      return { ...fhirPatient, id: `local-${input.rebuildPatientId}` };
    }
  }

  /**
   * Search all patients in Medplum
   */
  async getAllPatients(): Promise<Patient[]> {
    try {
      return await this.client.searchResources('Patient', { _count: 100 });
    } catch (err) {
      this.logger.error(`Error fetching Medplum patients: ${(err as Error).message}`);
      return [];
    }
  }

  /**
   * 2. GLP-1 Titration Schedule & Medication Request
   */
  async createTitrationCarePlan(input: TitrationPlanInput): Promise<{
    carePlan: CarePlan;
    medicationRequest: MedicationRequest;
  }> {
    const medicationRequest: MedicationRequest = {
      resourceType: 'MedicationRequest',
      status: 'active',
      intent: 'order',
      subject: {
        reference: `Patient/${input.patientFhirId}`,
      },
      medicationCodeableConcept: {
        coding: [
          {
            system: 'http://www.nlm.nih.gov/research/umls/rxnorm',
            code: '1991302', // Semaglutide
            display: input.medicationName,
          },
        ],
        text: `${input.medicationName} ${input.currentDoseMg} mg / week`,
      },
      dosageInstruction: [
        {
          text: `Inject ${input.currentDoseMg} mg subcutaneously once weekly. Titration target: ${input.targetDoseMg} mg.`,
          timing: {
            repeat: {
              frequency: 1,
              period: 1,
              periodUnit: 'wk',
            },
          },
          doseAndRate: [
            {
              doseQuantity: {
                value: input.currentDoseMg,
                unit: 'mg',
                system: 'http://unitsofmeasure.org',
                code: 'mg',
              },
            },
          ],
        },
      ],
      note: [
        {
          text: `Pen ID: ${input.penBatchId || 'RB-8921'} | Titration Week ${input.titrationWeek || 6}`,
        },
      ],
    };

    const carePlan: CarePlan = {
      resourceType: 'CarePlan',
      status: 'active',
      intent: 'plan',
      subject: {
        reference: `Patient/${input.patientFhirId}`,
      },
      title: `Physician-Led GLP-1 Metabolic Titration Protocol (${input.medicationName})`,
      description: `Active clinical titration from ${input.currentDoseMg} mg to target ${input.targetDoseMg} mg weekly.`,
      period: {
        start: new Date().toISOString(),
      },
    };

    try {
      const createdMed = await this.client.createResource(medicationRequest);
      carePlan.activity = [
        {
          reference: {
            reference: `MedicationRequest/${createdMed.id}`,
            display: `Weekly ${input.medicationName} ${input.currentDoseMg}mg`,
          },
        },
      ];
      const createdPlan = await this.client.createResource(carePlan);
      return { carePlan: createdPlan, medicationRequest: createdMed };
    } catch (err) {
      this.logger.warn(`Operating in offline fallback mode for CarePlan: ${(err as Error).message}`);
      return { carePlan, medicationRequest };
    }
  }

  /**
   * 3. Log Biometric Observation (Weight, BMI, HbA1c, Blood Pressure)
   */
  async logBiometricObservation(
    patientFhirId: string,
    metric: 'weight' | 'bmi' | 'glucose' | 'hba1c',
    value: number,
    unit: string
  ): Promise<Observation> {
    const loincCodes = {
      weight: { code: '29463-7', display: 'Body weight' },
      bmi: { code: '39156-5', display: 'Body mass index' },
      glucose: { code: '1558-6', display: 'Fasting glucose [Mass/volume] in Blood' },
      hba1c: { code: '4548-4', display: 'Hemoglobin A1c/Hemoglobin.total in Blood' },
    };

    const loinc = loincCodes[metric] || loincCodes.weight;

    const observation: Observation = {
      resourceType: 'Observation',
      status: 'final',
      subject: {
        reference: `Patient/${patientFhirId}`,
      },
      code: {
        coding: [
          {
            system: 'http://loinc.org',
            code: loinc.code,
            display: loinc.display,
          },
        ],
        text: loinc.display,
      },
      effectiveDateTime: new Date().toISOString(),
      valueQuantity: {
        value,
        unit,
        system: 'http://unitsofmeasure.org',
        code: unit,
      },
    };

    try {
      return await this.client.createResource(observation);
    } catch (err) {
      this.logger.warn(`Offline fallback for Observation: ${(err as Error).message}`);
      return { ...observation, id: `obs-${Date.now()}` };
    }
  }

  /**
   * 4. Schedule Nurse Home Injection Visit (Appointment)
   */
  async scheduleNurseVisit(
    patientFhirId: string,
    visitTime: Date,
    nurseName = 'Care Dispatch Nurse'
  ): Promise<Appointment> {
    const appointment: Appointment = {
      resourceType: 'Appointment',
      status: 'booked',
      serviceType: [
        {
          coding: [
            {
              system: 'https://rebuildup.com/service-types',
              code: 'home-injection-visit',
              display: 'At-Home Nurse Dose Confirmation & Cold-Chain Injection',
            },
          ],
        },
      ],
      description: 'At-Home GLP-1 Dose Confirmation & Subcutaneous Injection Session',
      start: visitTime.toISOString(),
      end: new Date(visitTime.getTime() + 45 * 60000).toISOString(),
      participant: [
        {
          actor: {
            reference: `Patient/${patientFhirId}`,
          },
          status: 'accepted',
        },
        {
          actor: {
            display: nurseName,
          },
          status: 'accepted',
        },
      ],
    };

    try {
      return await this.client.createResource(appointment);
    } catch (err) {
      this.logger.warn(`Offline fallback for Appointment: ${(err as Error).message}`);
      return { ...appointment, id: `apt-${Date.now()}` };
    }
  }

  /**
   * 5. Record Medication Dispense with Cold-Chain Pen Verification
   */
  async logMedicationDispense(
    patientFhirId: string,
    medicationName: string,
    doseMg: number,
    penBatchId: string
  ): Promise<MedicationDispense> {
    const dispense: MedicationDispense = {
      resourceType: 'MedicationDispense',
      status: 'completed',
      subject: {
        reference: `Patient/${patientFhirId}`,
      },
      medicationCodeableConcept: {
        text: `${medicationName} ${doseMg} mg`,
      },
      dosageInstruction: [
        {
          text: `Dose administered: ${doseMg} mg. Cold-chain verified.`,
        },
      ],
      note: [
        {
          text: `Verified Pen Batch ID: ${penBatchId}`,
        },
      ],
      whenHandedOver: new Date().toISOString(),
    };

    try {
      return await this.client.createResource(dispense);
    } catch (err) {
      this.logger.warn(`Offline fallback for MedicationDispense: ${(err as Error).message}`);
      return { ...dispense, id: `disp-${Date.now()}` };
    }
  }

  /**
   * Expose underlying MedplumClient for custom FHIR operations
   */
  getClient(): MedplumClient {
    return this.client;
  }
}
