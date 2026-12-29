import { isValidUUID } from '../../../lib/utils';

// A roster's available flag can also describe a driver already assigned to
// an idle unit. New registration must never take an existing unit's driver.
export const registrationRoster=rows=>Array.isArray(rows)?rows.filter(row=>
  isValidUUID(row?.responder_id)&&row.provider_type==='driver'&&row.is_available===true&&
  !row.linked_ambulance_id&&!row.active_request_id
):[];
// A filtered list alone cannot establish an empty Demo chooser.
export function demoRegistrationRoster(rows) {
  const available = registrationRoster(rows);
  if (!available.length && (!Array.isArray(rows) || !rows.every(row =>
    isValidUUID(row?.responder_id) && row.provider_type === 'driver' &&
    typeof row.is_available === 'boolean' &&
    (row.linked_ambulance_id === null || isValidUUID(row.linked_ambulance_id)) &&
    (row.active_request_id === null || isValidUUID(row.active_request_id))
  ))) throw Object.assign(new Error('Invalid demo responder list'), { code: 'INVALID_RESPONDER_LIST' });
  return available;
}

export const registrationStaffed=(record,staffing,expectedOrg,expectedDriver)=>{
  const now=Date.now();
  return Boolean(record&&staffing&&record.profile_id===expectedDriver&&
    staffing.ambulance_id===record.id&&staffing.organization_id===expectedOrg&&
    staffing.responder_id===expectedDriver&&staffing.status==='active'&&staffing.duty_role==='driver'&&
    isValidUUID(staffing.id)&&Number.isFinite(Date.parse(staffing.starts_at))&&Date.parse(staffing.starts_at)<=now&&
    (!staffing.ends_at||Date.parse(staffing.ends_at)>now));
};
