import { localReviewEnabled, supabase } from '../../lib/supabase';
import { getCurrentUser } from '../authService';

const staffRoles = new Set(['provider', 'dispatcher', 'viewer']);
export const canReviewStaffDeparture = ({ actorId, actorRole, organizationId, record, enabled = localReviewEnabled }) =>
  Boolean(enabled && actorId && record?.id && actorId !== record.id &&
    staffRoles.has(record.role) && record.organization_id && record.updated_at &&
    !record.staff_departed_at && (actorRole === 'admin' ||
      (actorRole === 'org_admin' && organizationId === record.organization_id)));

export async function departStaffForReview(record) {
  if (!localReviewEnabled) throw new Error('Staff departure is not released.');
  const actor = await getCurrentUser({ force: true });
  if (!canReviewStaffDeparture({ actorId: actor?.id, actorRole: actor?.role,
    organizationId: actor?.organization_id, record })) throw new Error('Staff departure is unavailable.');
  const { data, error } = await supabase.rpc('depart_organization_staff', {
    p_target_profile_id: record.id,
    p_expected_organization_id: record.organization_id,
    p_expected_updated_at: record.updated_at,
  });
  if (error) throw error;
  if (data?.success !== true || data.profile_id !== record.id || !Number.isFinite(Date.parse(data.staff_departed_at))) {
    throw new Error('Departure could not be confirmed.');
  }
  return data;
}

export const departureErrorMessage = error => {
  const message = String(error?.message || '');
  if (message.includes('RESOLVE_ACTIVE_OBLIGATIONS')) return 'Resolve active assignments, visits or shifts before removing access.';
  if (message.includes('REFRESH_REQUIRED')) return 'This record changed. Reopen it and review again.';
  return 'Departure could not be confirmed. No success has been recorded.';
};

export const departedRecord = (record, receipt) => ({...record, role:'patient',provider_type:null,organization_id:null,organization_name:null,assigned_ambulance_id:null,assigned_ambulance_label:null,staff_departed_at:receipt.staff_departed_at,updated_at:receipt.staff_departed_at});
