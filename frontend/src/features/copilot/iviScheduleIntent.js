// Only route explicit, high-confidence single requests to a mutation draft.
// Dates, people, facility and other requested actions are not interpreted by
// this router: selection belongs to the canonical progressive review form.
export { canOfferIviSchedule } from '../../services/staff-scheduling/iviSchedule';
export function isScheduleCreateQuestion(question) {
  const q=String(question||'').toLowerCase().replace(/[’‘]/g,"'").trim()
    .replace(/^(?:hey ivi[,.!]? |ivi[,:]? )/,'').replace(/[.!?]+$/,'').replace(/\s+/g,' ');
  if (!q) return false;
  return /^(?:(?:please|i (?:want|need|would like) to|i'd like to|(?:can|could|would) (?:you|we)|help me) )?(?:add|create|set up|schedule|assign|make) (?:a |an |the )?(?:new )?(?:(?:staff|clinician|doctor) )?(?:shift|schedule)(?: please)?$/.test(q);
}
