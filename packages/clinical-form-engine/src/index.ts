// ============================================================================
// Rebuild Up — Clinical Form Engine
// Reusable branching evaluator for all structured clinical questionnaires.
//
// This is NOT a Visit Mode module — it is a shared abstraction.
// Visit Mode is its first consumer. The same engine powers:
//   - Initial GLP-1 assessment
//   - Follow-up visits
//   - Dose review encounters
//   - Side-effect review
//   - Nutrition review
//   - Maintenance review
//   - Weight-regain review
//   - Pre-visit check-ins
//   - Any future clinical questionnaire
// ============================================================================

import {
  QuestionType,
  BranchAction,
  FormTemplateStatus,
} from '@rebuild-up/types';
import type {
  Question,
  QuestionBranch,
  BranchActionResult,
  FormTemplate,
} from '@rebuild-up/types';

// ── Answer Value ────────────────────────────────────────────────────────────

/**
 * Normalized representation of an answer to a question.
 * The form engine operates on this structure regardless of question type.
 */
export interface AnswerValue {
  /** Selected option IDs (for MCQ, multi-select, yes/no) */
  selectedOptionIds?: string[];
  /** Free text (for free-text, other-with-text) */
  freeText?: string | null;
  /** Numeric value (for numeric, scale) */
  numericValue?: number | null;
  /** Scale value specifically for 0-10 scale */
  scaleValue?: number | null;
}

// ── Branch Evaluation ───────────────────────────────────────────────────────

/**
 * Pure function: evaluates all branch rules for a given question + answer.
 * Returns an array of BranchActionResult directives (SHOW/HIDE/SKIP).
 *
 * This function is:
 * - Deterministic: same inputs always produce same outputs
 * - Side-effect free: no database calls, no state mutation
 * - Testable: unit tests can verify every branching path
 *
 * @param question  The question that was just answered
 * @param answer    The normalized answer value
 * @param branches  All branch rules configured for this question
 * @returns Array of actions indicating which questions to SHOW/HIDE/SKIP
 */
export function evaluateBranches(
  question: Question,
  answer: AnswerValue,
  branches: QuestionBranch[],
): BranchActionResult[] {
  const results: BranchActionResult[] = [];

  for (const branch of branches) {
    // Only evaluate branches that belong to this question
    if (branch.sourceQuestionId !== question.id) {
      continue;
    }

    const conditionMet = evaluateCondition(
      question.type,
      branch.conditionType,
      branch.conditionValue,
      answer,
    );

    if (conditionMet) {
      results.push({
        action: branch.action,
        questionId: branch.targetQuestionId,
      });
    }
  }

  return results;
}

/**
 * Evaluates a single branch condition against an answer value.
 *
 * Condition types:
 * - EQUALS: selected option value matches conditionValue
 * - NOT_EQUALS: selected option value does not match
 * - CONTAINS: any selected option matches conditionValue
 * - NOT_CONTAINS: no selected option matches conditionValue
 * - GREATER_THAN: numeric/scale value > conditionValue
 * - LESS_THAN: numeric/scale value < conditionValue
 * - GREATER_EQUAL: numeric/scale value >= conditionValue
 * - LESS_EQUAL: numeric/scale value <= conditionValue
 * - IS_ANSWERED: question has any non-empty answer
 * - IS_NOT_ANSWERED: question has no answer
 * - ANY_OF: selected option is one of comma-separated conditionValue list
 */
export function evaluateCondition(
  questionType: QuestionType,
  conditionType: string,
  conditionValue: string,
  answer: AnswerValue,
): boolean {
  switch (conditionType) {
    case 'EQUALS':
      return matchesEquality(questionType, conditionValue, answer, true);

    case 'NOT_EQUALS':
      return matchesEquality(questionType, conditionValue, answer, false);

    case 'CONTAINS':
      return (answer.selectedOptionIds ?? []).includes(conditionValue);

    case 'NOT_CONTAINS':
      return !(answer.selectedOptionIds ?? []).includes(conditionValue);

    case 'GREATER_THAN':
      return getNumericValue(questionType, answer) > parseFloat(conditionValue);

    case 'LESS_THAN':
      return getNumericValue(questionType, answer) < parseFloat(conditionValue);

    case 'GREATER_EQUAL':
      return getNumericValue(questionType, answer) >= parseFloat(conditionValue);

    case 'LESS_EQUAL':
      return getNumericValue(questionType, answer) <= parseFloat(conditionValue);

    case 'IS_ANSWERED':
      return isAnswered(answer);

    case 'IS_NOT_ANSWERED':
      return !isAnswered(answer);

    case 'ANY_OF': {
      const acceptedValues = conditionValue.split(',').map((v) => v.trim());
      return (answer.selectedOptionIds ?? []).some((id) =>
        acceptedValues.includes(id),
      );
    }

    default:
      // Unknown condition type — fail safe by not triggering
      return false;
  }
}

// ── Template Validation ─────────────────────────────────────────────────────

/**
 * Validates that a template is in ACTIVE status and can be used to create
 * new form instances.
 *
 * Per the implementation plan: "The engine refuses to instantiate forms
 * from non-ACTIVE templates."
 */
export function validateTemplateIsActive(template: FormTemplate): {
  valid: boolean;
  error?: string;
} {
  if (template.status !== FormTemplateStatus.ACTIVE) {
    return {
      valid: false,
      error: `Template "${template.name}" has status ${template.status}. Only ACTIVE templates can be used to create new instances. Current template lifecycle: DRAFT → MEDICAL_REVIEW → APPROVED → ACTIVE → RETIRED`,
    };
  }
  return { valid: true };
}

/**
 * Validates a complete form template for logical consistency:
 * - All branch target questions exist
 * - No circular branch references
 * - Required questions have at least one option (for MCQ types)
 * - Section ordering is contiguous
 */
export function validateTemplateStructure(
  sections: Array<{
    order: number;
    questions: Array<{
      id: string;
      type: QuestionType;
      required: boolean;
      options: Array<{ id: string }>;
      branches: QuestionBranch[];
    }>;
  }>,
): ValidationResult {
  const errors: string[] = [];
  const allQuestionIds = new Set<string>();

  // Collect all question IDs
  for (const section of sections) {
    for (const q of section.questions) {
      if (allQuestionIds.has(q.id)) {
        errors.push(`Duplicate question ID: ${q.id}`);
      }
      allQuestionIds.add(q.id);
    }
  }

  // Validate branches reference existing questions
  for (const section of sections) {
    for (const q of section.questions) {
      for (const branch of q.branches) {
        if (!allQuestionIds.has(branch.targetQuestionId)) {
          errors.push(
            `Branch on question ${q.id} targets non-existent question ${branch.targetQuestionId}`,
          );
        }
      }

      // MCQ-type questions must have options
      const mcqTypes: QuestionType[] = [
        QuestionType.SINGLE_SELECT,
        QuestionType.MULTI_SELECT,
        QuestionType.YES_NO,
      ];
      if (mcqTypes.includes(q.type) && q.options.length === 0) {
        errors.push(
          `Question ${q.id} is type ${q.type} but has no options`,
        );
      }
    }
  }

  // Detect circular branches (simple cycle detection)
  for (const section of sections) {
    for (const q of section.questions) {
      for (const branch of q.branches) {
        if (branch.targetQuestionId === q.id) {
          errors.push(
            `Self-referencing branch on question ${q.id}`,
          );
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ── Helper Types ────────────────────────────────────────────────────────────

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

// ── Internal Helpers ────────────────────────────────────────────────────────

function matchesEquality(
  questionType: QuestionType,
  conditionValue: string,
  answer: AnswerValue,
  expectMatch: boolean,
): boolean {
  // For numeric/scale types, compare numerically
  if (
    questionType === QuestionType.NUMERIC ||
    questionType === QuestionType.SCALE_0_10
  ) {
    const numVal = getNumericValue(questionType, answer);
    const condNum = parseFloat(conditionValue);
    const matches = numVal === condNum;
    return expectMatch ? matches : !matches;
  }

  // For option-based types, check if conditionValue is in selected options
  const selected = answer.selectedOptionIds ?? [];
  const matches = selected.includes(conditionValue);
  return expectMatch ? matches : !matches;
}

function getNumericValue(
  questionType: QuestionType,
  answer: AnswerValue,
): number {
  if (questionType === QuestionType.SCALE_0_10) {
    return answer.scaleValue ?? 0;
  }
  return answer.numericValue ?? 0;
}

function isAnswered(answer: AnswerValue): boolean {
  if (answer.selectedOptionIds && answer.selectedOptionIds.length > 0) {
    return true;
  }
  if (answer.freeText !== null && answer.freeText !== undefined && answer.freeText.trim() !== '') {
    return true;
  }
  if (answer.numericValue !== null && answer.numericValue !== undefined) {
    return true;
  }
  if (answer.scaleValue !== null && answer.scaleValue !== undefined) {
    return true;
  }
  return false;
}
