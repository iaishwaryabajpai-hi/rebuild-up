import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';

// ── Types ────────────────────────────────────────────────────────────────

export interface TwentyPerson {
  id: string;
  name?: { firstName?: string; lastName?: string };
  emails?: { primaryEmail?: string };
  phones?: { primaryPhoneNumber?: string };
  [key: string]: any;
}

export interface TwentyOpportunity {
  id: string;
  name?: string;
  stage?: string;
  amount?: number;
  closeDate?: string;
  [key: string]: any;
}

export interface TwentyTask {
  id: string;
  title?: string;
  status?: string;
  dueAt?: string;
  [key: string]: any;
}

export interface TwentyActivity {
  id: string;
  title?: string;
  body?: string;
  type?: string;
  [key: string]: any;
}

export interface CreatePersonInput {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  cohort?: string;
  currentMedication?: string;
  currentDoseMg?: number;
  titrationWeek?: number;
  onboardingStage?: string;
  dietType?: string;
  activityLevel?: string;
  rebuildUpId: string;
}

export interface CreateOpportunityInput {
  personId: string;
  name: string;
  stage: string;
  closeDate?: string;
  metadata?: Record<string, any>;
}

export interface CreateTaskInput {
  title: string;
  dueAt?: Date;
  assigneeId?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  personId?: string;
  description?: string;
}

export interface LogActivityInput {
  personId: string;
  type: 'NOTE' | 'CALL' | 'EMAIL' | 'MEETING';
  title: string;
  body: string;
}

// ── Pipeline Stages ──────────────────────────────────────────────────────

export const PIPELINE_STAGES = {
  LEAD: 'NEW',
  ASSESSMENT: 'SCREENING',
  ONBOARDED: 'MEETING',
  TITRATING: 'PROPOSAL',
  MAINTENANCE: 'CUSTOMER',
  GRADUATED: 'CUSTOMER',
  CHURNED: 'CUSTOMER',
} as const;

export type PipelineStage = keyof typeof PIPELINE_STAGES;

// ── Service ──────────────────────────────────────────────────────────────

@Injectable()
export class TwentyService implements OnModuleInit {
  private readonly logger = new Logger(TwentyService.name);
  private baseUrl: string;
  private apiToken: string;
  private isConnected = false;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.baseUrl = this.config.get<string>('TWENTY_API_URL', 'http://localhost:3030');
    this.apiToken = this.config.get<string>('TWENTY_API_TOKEN', '');
  }

  async onModuleInit() {
    try {
      const health = await this.healthCheck();
      if (health) {
        this.isConnected = true;
        this.logger.log('✓ Connected to Twenty CRM (Rebuild Up Ops)');
      } else {
        this.logger.warn('Twenty CRM is not reachable — running in offline mode');
      }
    } catch (err) {
      this.logger.warn(`Could not connect to Twenty CRM: ${(err as Error).message}`);
    }
  }

  // ── Health ──────────────────────────────────────────────────────────────

  async healthCheck(): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/healthz`, {
        signal: AbortSignal.timeout(5000),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ── GraphQL Helper ─────────────────────────────────────────────────────

  private async graphql<T = any>(
    query: string,
    variables?: Record<string, any>,
  ): Promise<T> {
    const res = await fetch(`${this.baseUrl}/graphql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.apiToken ? { Authorization: `Bearer ${this.apiToken}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Twenty GraphQL error (${res.status}): ${text}`);
    }

    const json = (await res.json()) as { data?: T; errors?: any[] };
    if (json.errors?.length) {
      throw new Error(`Twenty GraphQL: ${JSON.stringify(json.errors)}`);
    }

    return json.data as T;
  }

  // ── Person (Patient) Operations ────────────────────────────────────────

  /**
   * Create a Person in Twenty CRM from a Rebuild Up patient profile
   */
  async createPerson(input: CreatePersonInput): Promise<TwentyPerson> {
    const mutation = `
      mutation CreatePerson($input: PersonCreateInput!) {
        createPerson(data: $input) {
          id
          name { firstName lastName }
          emails { primaryEmail }
          phones { primaryPhoneNumber }
        }
      }
    `;

    try {
      const data = await this.graphql<{ createPerson: TwentyPerson }>(mutation, {
        input: {
          name: {
            firstName: input.firstName,
            lastName: input.lastName,
          },
          emails: {
            primaryEmail: input.email || '',
          },
          phones: {
            primaryPhoneNumber: input.phone || '',
          },
        },
      });

      const person = data.createPerson;

      // Record the mapping
      await this.recordMapping(
        input.rebuildUpId,
        'USER',
        person.id,
        'Person',
      );

      this.logger.log(`✓ Created Twenty Person: ${person.id} for patient ${input.rebuildUpId}`);
      return person;
    } catch (err) {
      this.logger.error(`Failed to create Twenty Person: ${(err as Error).message}`);
      return { id: `offline-${input.rebuildUpId}` };
    }
  }

  /**
   * Update an existing Person in Twenty CRM
   */
  async updatePerson(
    twentyPersonId: string,
    data: Partial<CreatePersonInput>,
  ): Promise<TwentyPerson> {
    const mutation = `
      mutation UpdatePerson($id: ID!, $input: PersonUpdateInput!) {
        updatePerson(id: $id, data: $input) {
          id
          name { firstName lastName }
          emails { primaryEmail }
        }
      }
    `;

    try {
      const result = await this.graphql<{ updatePerson: TwentyPerson }>(mutation, {
        id: twentyPersonId,
        input: {
          ...(data.firstName || data.lastName
            ? { name: { firstName: data.firstName, lastName: data.lastName } }
            : {}),
          ...(data.email ? { emails: { primaryEmail: data.email } } : {}),
          ...(data.phone ? { phones: { primaryPhoneNumber: data.phone } } : {}),
        },
      });

      return result.updatePerson;
    } catch (err) {
      this.logger.error(`Failed to update Twenty Person ${twentyPersonId}: ${(err as Error).message}`);
      return { id: twentyPersonId };
    }
  }

  /**
   * Find a Person by email in Twenty CRM
   */
  async findPersonByEmail(email: string): Promise<TwentyPerson | null> {
    const query = `
      query FindPerson($filter: PersonFilterInput) {
        people(filter: $filter) {
          edges {
            node {
              id
              name { firstName lastName }
              emails { primaryEmail }
            }
          }
        }
      }
    `;

    try {
      const data = await this.graphql<{ people: { edges: { node: TwentyPerson }[] } }>(
        query,
        {
          filter: {
            emails: {
              primaryEmail: { eq: email },
            },
          },
        },
      );

      return data.people.edges[0]?.node || null;
    } catch (err) {
      this.logger.warn(`Person search failed: ${(err as Error).message}`);
      return null;
    }
  }

  /**
   * Get all people from Twenty CRM
   */
  async getAllPeople(): Promise<TwentyPerson[]> {
    const query = `
      query GetAllPeople {
        people(first: 100) {
          edges {
            node {
              id
              name { firstName lastName }
              emails { primaryEmail }
              phones { primaryPhoneNumber }
            }
          }
        }
      }
    `;

    try {
      const data = await this.graphql<{ people: { edges: { node: TwentyPerson }[] } }>(query);
      return data?.people?.edges?.map((e) => e.node) || [];
    } catch (err) {
      this.logger.error(`Failed to fetch people from Twenty: ${(err as Error).message}`);
      return [];
    }
  }

  /**
   * Get all opportunities from Twenty CRM
   */
  async getAllOpportunities(): Promise<TwentyOpportunity[]> {
    const query = `
      query GetAllOpportunities {
        opportunities(first: 100) {
          edges {
            node {
              id
              name
              stage
              pointOfContactId
            }
          }
        }
      }
    `;

    try {
      const data = await this.graphql<{ opportunities: { edges: { node: TwentyOpportunity }[] } }>(query);
      return data?.opportunities?.edges?.map((e) => e.node) || [];
    } catch (err) {
      this.logger.error(`Failed to fetch opportunities from Twenty: ${(err as Error).message}`);
      return [];
    }
  }

  // ── Opportunity (Care Journey) Operations ──────────────────────────────

  /**
   * Create an Opportunity representing a patient's care journey
   */
  async createOpportunity(input: CreateOpportunityInput): Promise<TwentyOpportunity> {
    const mutation = `
      mutation CreateOpportunity($input: OpportunityCreateInput!) {
        createOpportunity(data: $input) {
          id
          name
          stage
          closeDate
        }
      }
    `;

    try {
      const data = await this.graphql<{ createOpportunity: TwentyOpportunity }>(mutation, {
        input: {
          name: input.name,
          stage: input.stage,
          closeDate: input.closeDate,
          pointOfContactId: input.personId,
        },
      });

      return data.createOpportunity;
    } catch (err) {
      this.logger.error(`Failed to create Opportunity: ${(err as Error).message}`);
      return { id: `offline-opp-${Date.now()}` };
    }
  }

  /**
   * Update pipeline stage for a care journey opportunity
   */
  async updatePipelineStage(
    opportunityId: string,
    stage: PipelineStage,
  ): Promise<void> {
    const mutation = `
      mutation UpdateOpportunity($id: ID!, $input: OpportunityUpdateInput!) {
        updateOpportunity(id: $id, data: $input) {
          id
          stage
        }
      }
    `;

    try {
      await this.graphql(mutation, {
        id: opportunityId,
        input: { stage },
      });
      this.logger.log(`✓ Updated pipeline stage → ${stage} for opportunity ${opportunityId}`);
    } catch (err) {
      this.logger.error(`Failed to update pipeline stage: ${(err as Error).message}`);
    }
  }

  // ── Task (Follow-Up) Operations ────────────────────────────────────────

  /**
   * Create a follow-up task (nurse callback, dose reminder, etc.)
   */
  async createFollowUpTask(input: CreateTaskInput): Promise<TwentyTask> {
    const mutation = `
      mutation CreateTask($input: TaskCreateInput!) {
        createTask(data: $input) {
          id
          title
          status
          dueAt
        }
      }
    `;

    try {
      const data = await this.graphql<{ createTask: TwentyTask }>(mutation, {
        input: {
          title: input.title,
          status: 'TODO',
          dueAt: input.dueAt?.toISOString(),
          body: input.description || '',
          ...(input.assigneeId ? { assigneeId: input.assigneeId } : {}),
        },
      });

      return data.createTask;
    } catch (err) {
      this.logger.error(`Failed to create task: ${(err as Error).message}`);
      return { id: `offline-task-${Date.now()}` };
    }
  }

  /**
   * Mark a task as completed
   */
  async completeTask(taskId: string): Promise<void> {
    const mutation = `
      mutation UpdateTask($id: ID!, $input: TaskUpdateInput!) {
        updateTask(id: $id, data: $input) {
          id
          status
        }
      }
    `;

    try {
      await this.graphql(mutation, {
        id: taskId,
        input: { status: 'DONE' },
      });
    } catch (err) {
      this.logger.error(`Failed to complete task ${taskId}: ${(err as Error).message}`);
    }
  }

  // ── Activity (Touchpoint) Logging ──────────────────────────────────────

  /**
   * Log a touchpoint activity (call, note, email, meeting)
   */
  async logActivity(input: LogActivityInput): Promise<TwentyActivity> {
    const mutation = `
      mutation CreateNote($input: NoteCreateInput!) {
        createNote(data: $input) {
          id
          title
          body
        }
      }
    `;

    try {
      const data = await this.graphql<{ createNote: TwentyActivity }>(mutation, {
        input: {
          title: `[${input.type}] ${input.title}`,
          body: input.body,
        },
      });

      return data.createNote;
    } catch (err) {
      this.logger.error(`Failed to log activity: ${(err as Error).message}`);
      return { id: `offline-activity-${Date.now()}` };
    }
  }

  // ── ID Mapping Helpers ─────────────────────────────────────────────────

  /**
   * Record a mapping between Rebuild Up internal ID and Twenty external ID
   */
  async recordMapping(
    internalId: string,
    internalType: string,
    externalId: string,
    externalType: string,
  ): Promise<void> {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(internalId);
    if (!isUuid) {
      return;
    }

    try {
      await this.prisma.externalIdMap.upsert({
        where: {
          internalId_externalSystem_externalType: {
            internalId,
            externalSystem: 'TWENTY',
            externalType,
          },
        },
        create: {
          internalId,
          internalType,
          externalSystem: 'TWENTY',
          externalId,
          externalType,
          syncStatus: 'SYNCED',
          syncedAt: new Date(),
        },
        update: {
          externalId,
          syncStatus: 'SYNCED',
          syncedAt: new Date(),
          errorMessage: null,
        },
      });
    } catch (err) {
      this.logger.warn(`Failed to record ID mapping: ${(err as Error).message}`);
    }
  }

  /**
   * Look up the Twenty ID for a given Rebuild Up internal ID
   */
  async getExternalId(
    internalId: string,
    externalType: string,
  ): Promise<string | null> {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(internalId);
    if (!isUuid) {
      return null;
    }

    const mapping = await this.prisma.externalIdMap.findUnique({
      where: {
        internalId_externalSystem_externalType: {
          internalId,
          externalSystem: 'TWENTY',
          externalType,
        },
      },
    });

    return mapping?.externalId || null;
  }

  /**
   * Look up the Rebuild Up ID for a given Twenty external ID
   */
  async getInternalId(
    externalId: string,
    externalType: string,
  ): Promise<string | null> {
    const mapping = await this.prisma.externalIdMap.findFirst({
      where: {
        externalSystem: 'TWENTY',
        externalId,
        externalType,
      },
    });

    return mapping?.internalId || null;
  }
}
