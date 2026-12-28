// Only route explicit, high-confidence requests to a mutation draft. Questions,
// roster lookups and appointment/driver dispatch stay in existing workflows.
export { canOfferIviSchedule } from '../../services/staff-scheduling/iviSchedule';
export function isScheduleCreateQuestion(question) {
  const q=String(question||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  if (!q || /\b(how|why|when|who|which|what|driver|ambulance|patient|appointment|appointments|visit|visits|delete|remove|cancel|edit|update|reschedule)\b/.test(q)) return false;
  return /^(?:(?:i (?:want|need) to|can you|could you|please|help me) )?(?:add|create|set up|schedule|assign) (?:a |an |the )?(?:new )?(?:(?:staff|clinician|doctor) )?(?:shift|schedule)(?:\b|$)/.test(q);
}
