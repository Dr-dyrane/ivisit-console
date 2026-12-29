// A launch is navigation only. Never accept record IDs, names or form values from chat.
export function canLaunchDoctorCreate(expected, current){
  if(!expected?.id || !current?.id || expected.id!==current.id || expected.role!==current.role || expected.is_active===false) return false;
  if(expected.role==='admin') return true;
  return expected.role==='org_admin' && Boolean(expected.organization_id) && expected.organization_id===current.organization_id && Array.isArray(current.hospital_ids) && current.hospital_ids.length>0;
}

export function isDoctorCreateQuestion(question){
  const q=String(question||'').toLowerCase().trim().replace(/[.!?]+$/,'').replace(/\s+/g,' ');
  return /^(?:(?:please|i (?:want|need) to|(?:can|could) you|help me) )?(?:add|create) (?:a |the )?(?:new )?doctor(?: please)?$/.test(q);
}
