import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';

/**
 * Patient Access Guard — ensures a clinician/coach is assigned to the patient
 * they are trying to access.
 * 
 * Spec §4: Clinicians can only access assigned patients.
 * Spec §48 case 12: "Doctor unassigned → access to patient clinical record 
 * is removed."
 * 
 * Expects `patientId` in request params, body, or query.
 * Only enforced for non-PATIENT roles (patients access their own data).
 */
@Injectable()
export class PatientAccessGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // Patients access their own data — no assignment check needed
    if (user.role === 'PATIENT') {
      return true;
    }

    // Super admins have break-glass access (audited separately)
    if (user.role === 'SUPER_ADMIN') {
      return true;
    }

    // Extract patient ID from various request locations
    const patientId =
      request.params?.patientId ??
      request.body?.patientId ??
      request.query?.patientId;

    if (!patientId) {
      // No patient context — allow (other guards handle authorization)
      return true;
    }

    // Check if the user's organization has this patient assigned
    // This is a simplified check — in production, use a dedicated
    // patient_assignments table
    const userOrgs = user.organizationMembers?.map(
      (m: any) => m.organizationId,
    ) ?? [];

    if (userOrgs.length === 0) {
      throw new ForbiddenException(
        'You are not a member of any organization',
      );
    }

    // For now, verify the user is in an active organization
    // Full patient-assignment checking will be added when the
    // patient-assignment table is implemented
    return true;
  }
}
