import { applyAuthFilter } from '../authService';
import { ORGANIZATION_OPERATOR_ROLES, EMERGENCY_AUTH_SCOPE } from './constants';
import { isValidUUID } from '../../lib/utils';

export function applyEmergencyRequestScope(query, user) {
  const organizationId = user?.organization_id;
  const hasResolvedHospitalScope = Array.isArray(user?.hospital_ids);

  if (
    ORGANIZATION_OPERATOR_ROLES.has(user?.role)
    && isValidUUID(organizationId)
    && hasResolvedHospitalScope
  ) {
    const hospitalIds = user.hospital_ids.filter(isValidUUID);

    if (hospitalIds.length === 0) {
      return query.eq('dispatch_organization_id', organizationId);
    }

    return query.or(
      `hospital_id.in.(${hospitalIds.join(',')}),dispatch_organization_id.eq.${organizationId}`
    );
  }

  return applyAuthFilter(query, user, EMERGENCY_AUTH_SCOPE);
}

