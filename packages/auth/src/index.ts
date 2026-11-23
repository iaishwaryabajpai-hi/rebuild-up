import { UserRole } from '@rebuild-up/types';

export enum Permission {
  // Patient Permissions
  READ_OWN_PROFILE = 'READ_OWN_PROFILE',
  UPDATE_OWN_PROFILE = 'UPDATE_OWN_PROFILE',
  READ_OWN_CARE_PLAN = 'READ_OWN_CARE_PLAN',
  LOG_OWN_ADHERENCE = 'LOG_OWN_ADHERENCE',
  LOG_OWN_VITALS = 'LOG_OWN_VITALS',
  LOG_OWN_MEALS = 'LOG_OWN_MEALS',
  SUBMIT_PRE_VISIT = 'SUBMIT_PRE_VISIT',
  GRANT_REVOKE_CONSENT = 'GRANT_REVOKE_CONSENT',

  // Clinical & Doctor Permissions
  PRESCRIBE_MEDICATION = 'PRESCRIBE_MEDICATION',
  EDIT_PRESCRIPTION = 'EDIT_PRESCRIPTION',
  CONDUCT_VISIT = 'CONDUCT_VISIT',
  APPROVE_FORM_TEMPLATE = 'APPROVE_FORM_TEMPLATE',
  CREATE_CARE_PLAN = 'CREATE_CARE_PLAN',
  UPDATE_CARE_PLAN_VERSION = 'UPDATE_CARE_PLAN_VERSION',
  VIEW_ASSIGNED_PATIENTS = 'VIEW_ASSIGNED_PATIENTS',
  ACKNOWLEDGE_ALERT = 'ACKNOWLEDGE_ALERT',
  RESOLVE_ALERT = 'RESOLVE_ALERT',

  // Coach & Allied Health
  VIEW_PATIENT_NUTRITION = 'VIEW_PATIENT_NUTRITION',
  UPDATE_PATIENT_NUTRITION = 'UPDATE_PATIENT_NUTRITION',
  VIEW_PATIENT_FITNESS = 'VIEW_PATIENT_FITNESS',
  UPDATE_PATIENT_FITNESS = 'UPDATE_PATIENT_FITNESS',

  // Administrative
  MANAGE_USERS = 'MANAGE_USERS',
  VIEW_AUDIT_LOGS = 'VIEW_AUDIT_LOGS',
  MANAGE_ORGANIZATION = 'MANAGE_ORGANIZATION',
  MANAGE_CLINICAL_RULES = 'MANAGE_CLINICAL_RULES',
}

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.PATIENT]: [
    Permission.READ_OWN_PROFILE,
    Permission.UPDATE_OWN_PROFILE,
    Permission.READ_OWN_CARE_PLAN,
    Permission.LOG_OWN_ADHERENCE,
    Permission.LOG_OWN_VITALS,
    Permission.LOG_OWN_MEALS,
    Permission.SUBMIT_PRE_VISIT,
    Permission.GRANT_REVOKE_CONSENT,
  ],
  [UserRole.CLINICIAN]: [
    Permission.VIEW_ASSIGNED_PATIENTS,
    Permission.PRESCRIBE_MEDICATION,
    Permission.EDIT_PRESCRIPTION,
    Permission.CONDUCT_VISIT,
    Permission.APPROVE_FORM_TEMPLATE,
    Permission.CREATE_CARE_PLAN,
    Permission.UPDATE_CARE_PLAN_VERSION,
    Permission.ACKNOWLEDGE_ALERT,
    Permission.RESOLVE_ALERT,
    Permission.VIEW_PATIENT_NUTRITION,
    Permission.VIEW_PATIENT_FITNESS,
  ],
  [UserRole.COACH]: [
    Permission.VIEW_ASSIGNED_PATIENTS,
    Permission.VIEW_PATIENT_NUTRITION,
    Permission.UPDATE_PATIENT_NUTRITION,
    Permission.VIEW_PATIENT_FITNESS,
    Permission.UPDATE_PATIENT_FITNESS,
    Permission.ACKNOWLEDGE_ALERT,
  ],
  [UserRole.COORDINATOR]: [
    Permission.VIEW_ASSIGNED_PATIENTS,
    Permission.ACKNOWLEDGE_ALERT,
  ],
  [UserRole.MEDICAL_ADMIN]: [
    Permission.APPROVE_FORM_TEMPLATE,
    Permission.MANAGE_CLINICAL_RULES,
    Permission.VIEW_ASSIGNED_PATIENTS,
    Permission.ACKNOWLEDGE_ALERT,
    Permission.RESOLVE_ALERT,
    Permission.VIEW_AUDIT_LOGS,
  ],
  [UserRole.ORG_ADMIN]: [
    Permission.MANAGE_USERS,
    Permission.MANAGE_ORGANIZATION,
    Permission.VIEW_AUDIT_LOGS,
    Permission.APPROVE_FORM_TEMPLATE,
  ],
  [UserRole.RESEARCH]: [],
  [UserRole.SUPER_ADMIN]: [
    Permission.MANAGE_USERS,
    Permission.VIEW_AUDIT_LOGS,
    Permission.MANAGE_ORGANIZATION,
    Permission.MANAGE_CLINICAL_RULES,
    Permission.APPROVE_FORM_TEMPLATE,
    Permission.VIEW_ASSIGNED_PATIENTS,
    Permission.ACKNOWLEDGE_ALERT,
    Permission.RESOLVE_ALERT,
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function isClinicalRole(role: UserRole): boolean {
  return [
    UserRole.CLINICIAN,
    UserRole.COACH,
  ].includes(role);
}

export function requiresMfa(role: UserRole): boolean {
  return [UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN, UserRole.SUPER_ADMIN].includes(role);
}
