// ============================================================================
// Rebuild Up — Clinical Safety Rules Engine
// Spec §20, §57: Deterministic safety rule evaluation
//
// KEY INVARIANTS:
// 1. Safety rules are DETERMINISTIC — zero AI involvement
// 2. Only ACTIVE rules are evaluated — DRAFT/RETIRED are never processed
// 3. Every evaluation is audit-logged with rule version + source + timestamp
// 4. Medical thresholds are NEVER invented by this code — they are supplied
//    by the appointed medical advisor and stored as versioned rule configs
// ============================================================================

import {
  ClinicalRuleStatus,
  AlertSeverity,
  SymptomSeverity,
} from '@rebuild-up/types';

// ── Rule Definition ─────────────────────────────────────────────────────────

/**
 * A versioned clinical safety rule.
 * Only rules with status === ACTIVE are eligible for evaluation.
 */
export interface ClinicalRuleDefinition {
  id: string;
  ruleIdHuman: string; // e.g., "GI-001"
  versionId: string;
  version: number;
  sourceDocument: string; // e.g., "MedicalAdvisorProtocol-v1.3"
  sourceVersion: string;
  status: ClinicalRuleStatus;
  condition: RuleCondition;
  actions: RuleAction[];
  severity: AlertSeverity;
  ownerId: string;
  reviewDate: string;
}

/**
 * Structured condition for rule evaluation.
 * Supports AND/OR combinators and basic comparison operators.
 */
export interface RuleCondition {
  /** Logical combinator for multiple conditions */
  operator: 'AND' | 'OR';
  /** Individual conditions to evaluate */
  conditions: SingleCondition[];
}

export interface SingleCondition {
  /** The field to evaluate (e.g., 'symptom.type', 'symptom.severity') */
  field: string;
  /** Comparison operator */
  comparator: 'EQUALS' | 'NOT_EQUALS' | 'GREATER_THAN' | 'LESS_THAN' | 'IN' | 'NOT_IN';
  /** The value(s) to compare against */
  value: string | string[] | number;
}

/**
 * Action to take when a rule fires.
 */
export interface RuleAction {
  type: 'CREATE_ALERT' | 'PATIENT_MESSAGE' | 'COACH_TASK' | 'CLINICIAN_TASK';
  severity?: AlertSeverity;
  messageTemplate?: string;
  taskDescription?: string;
}

// ── Evaluatable Events ──────────────────────────────────────────────────────

/**
 * A clinical event that can trigger rule evaluation.
 * Currently supports symptom events; extensible to medication events, vitals, etc.
 */
export interface EvaluatableEvent {
  type: 'SYMPTOM' | 'MEDICATION' | 'VITAL';
  data: Record<string, unknown>;
  patientId: string;
  timestamp: string;
}

/**
 * Structured symptom event for rule evaluation.
 */
export interface SymptomEventData {
  symptomType: string; // e.g., 'VOMITING', 'NAUSEA', 'CONSTIPATION'
  severity: SymptomSeverity;
  onsetAt?: string;
  duration?: string;
  frequency?: string;
  associatedSymptoms?: string[];
}

// ── Evaluation Result ───────────────────────────────────────────────────────

export interface RuleEvaluationResult {
  /** The rule that was evaluated */
  ruleId: string;
  ruleIdHuman: string;
  ruleVersionId: string;
  /** Whether the condition was met */
  triggered: boolean;
  /** Actions to execute if triggered */
  actions: RuleAction[];
  /** Severity of the triggered rule */
  severity: AlertSeverity;
  /** Evaluation metadata for audit */
  evaluationMeta: {
    sourceDocument: string;
    sourceVersion: string;
    evaluatedAt: string;
    eventTimestamp: string;
    patientId: string;
  };
}

// ── Rule Evaluator ──────────────────────────────────────────────────────────

/**
 * Evaluates a clinical event against all ACTIVE rules.
 *
 * CRITICAL: This function ONLY processes rules with status === ACTIVE.
 * The caller MUST filter rules from the database with `WHERE status = 'ACTIVE'`.
 * As a defense-in-depth measure, this function also rejects non-ACTIVE rules.
 *
 * This function is:
 * - Deterministic: same inputs always produce same outputs
 * - Side-effect free: no database calls, no AI calls
 * - Auditable: returns full evaluation metadata
 *
 * @param event The clinical event to evaluate
 * @param activeRules Rules to evaluate against (must be ACTIVE)
 * @returns Array of evaluation results (triggered and non-triggered)
 */
export function evaluateRules(
  event: EvaluatableEvent,
  activeRules: ClinicalRuleDefinition[],
): RuleEvaluationResult[] {
  const results: RuleEvaluationResult[] = [];
  const now = new Date().toISOString();

  for (const rule of activeRules) {
    // Defense-in-depth: reject non-ACTIVE rules even if caller passes them
    if (rule.status !== ClinicalRuleStatus.ACTIVE) {
      continue;
    }

    const triggered = evaluateCondition(rule.condition, event.data);

    results.push({
      ruleId: rule.id,
      ruleIdHuman: rule.ruleIdHuman,
      ruleVersionId: rule.versionId,
      triggered,
      actions: triggered ? rule.actions : [],
      severity: rule.severity,
      evaluationMeta: {
        sourceDocument: rule.sourceDocument,
        sourceVersion: rule.sourceVersion,
        evaluatedAt: now,
        eventTimestamp: event.timestamp,
        patientId: event.patientId,
      },
    });
  }

  return results;
}

/**
 * Returns only the triggered results for immediate action.
 */
export function getTriggeredAlerts(
  results: RuleEvaluationResult[],
): RuleEvaluationResult[] {
  return results.filter((r) => r.triggered);
}

/**
 * Returns triggered results filtered by minimum severity.
 */
export function getAlertsBySeverity(
  results: RuleEvaluationResult[],
  minSeverity: AlertSeverity,
): RuleEvaluationResult[] {
  const severityOrder: Record<AlertSeverity, number> = {
    [AlertSeverity.INFORMATIONAL]: 0,
    [AlertSeverity.ATTENTION]: 1,
    [AlertSeverity.CLINICAL_REVIEW]: 2,
    [AlertSeverity.URGENT]: 3,
  };

  const minLevel = severityOrder[minSeverity];

  return results.filter(
    (r) => r.triggered && severityOrder[r.severity] >= minLevel,
  );
}

// ── Internal Helpers ────────────────────────────────────────────────────────

function evaluateCondition(
  condition: RuleCondition,
  data: Record<string, unknown>,
): boolean {
  const results = condition.conditions.map((c) =>
    evaluateSingleCondition(c, data),
  );

  if (condition.operator === 'AND') {
    return results.every(Boolean);
  }
  return results.some(Boolean);
}

function evaluateSingleCondition(
  condition: SingleCondition,
  data: Record<string, unknown>,
): boolean {
  const fieldValue = getNestedValue(data, condition.field);

  switch (condition.comparator) {
    case 'EQUALS':
      return String(fieldValue) === String(condition.value);

    case 'NOT_EQUALS':
      return String(fieldValue) !== String(condition.value);

    case 'GREATER_THAN':
      return Number(fieldValue) > Number(condition.value);

    case 'LESS_THAN':
      return Number(fieldValue) < Number(condition.value);

    case 'IN':
      if (Array.isArray(condition.value)) {
        return condition.value.includes(String(fieldValue));
      }
      return false;

    case 'NOT_IN':
      if (Array.isArray(condition.value)) {
        return !condition.value.includes(String(fieldValue));
      }
      return true;

    default:
      return false;
  }
}

/**
 * Resolves dot-notation field paths (e.g., "symptom.severity").
 */
function getNestedValue(
  obj: Record<string, unknown>,
  path: string,
): unknown {
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }

  return current;
}
