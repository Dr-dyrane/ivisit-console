import {guideStepDirection} from './conversationLanguage';

// Public lesson only. The cursor carries no record, scope, evidence or command.
const stages = [
  ['Organization', 'I can explain the checks, but I can’t verify a specific request here. Start with registration and verification. Check that the organization is approved and active. Hospitals and clinics also need a linked facility.',
    'Approval covers the organization. The facility has its own checks.'],
  ['Facility', 'Check that the facility is operational and eligible for emergency service and dispatch. Nearby matching also needs usable coordinates.',
    'A directory listing or ownership alone cannot confirm service eligibility.'],
  ['Who can help?', 'Check the exact request, role and organization or facility scope for each action. Even a platform admin needs a specific target.',
    'Seeing a request does not give someone permission to manage it.'],
  ['Service', 'Check the bed category and quantity or a compatible, staffed ambulance with fresh location. Unknown availability means we still need evidence. Say “bed” or “ambulance” for details.',
    'Missing, stale or conflicting evidence leaves readiness unknown. A bed count alone cannot confirm or rule out dispatch.'],
  ['Request and payment', 'Check the current request state, price, payment clearance, fee funding and any required hold or settlement.',
    'A suitable resource alone cannot confirm payment or a reservation.'],
  ['Acceptance and completion', 'A facility accepts a bed request separately from a hold. For a ride, the responder accepts an offer. Say “bed” or “ambulance” to follow that path.',
    'A hold protects inventory. An offer invites a response. Neither proves acceptance.'],
];

const paths = {
  bed: [
    ['Check the requested category and quantity against current inventory and existing holds. A bed count alone cannot tell us whether dispatch is possible.',
      'The last bed may already be held for this request. Unknown availability does not mean zero.'],
    ['Check the price, payment, fee funding and settlement state. A hold may reserve inventory before facility acceptance.',
      'Check for an existing reservation so the same bed is not counted twice.'],
    ['The facility accepts the request separately from reservation. Follow admission and care through completion, then verify inventory release.',
      'A reservation protects capacity. It does not prove admission or completion.'],
  ],
  ambulance: [
    ['Check an eligible, non-retired unit, matching capabilities, a linked eligible driver on duty, fresh location and no conflicting assignment.',
      'An empty picker may mean drivers are busy. Missing or stale location leaves readiness unknown.'],
    ['Check the exact request, current state, price, payment clearance and applicable funding or settlement before an offer.',
      'A staffed unit alone cannot establish that this request can proceed.'],
    ['Dispatch sends an offer. The assigned responder accepts and reports arrival. The patient acknowledges arrival, then the responder completes the ride.',
      'An offer can expire or be declined. The operator cannot accept or complete the ride for the responder.'],
  ],
};

export function readinessReply(question, previous) {
  if (typeof question !== 'string' || question.length > 160) return null;
  const q = question.toLowerCase().trim().replace(/[.!?]+$/, '').replace(/[-\s]+/g, ' ')
    .replace(/^(?:hey )?ivi[, ]+/, '').replace(/^please /, '');
  let index = 0, branch = null, why = false;
  if (!/^(?:(?:can you )?(?:explain|walk me through|show me)|what is|how does)? ?(?:the )?emergency readiness(?: work| guide| steps| step by step)?$/.test(q)
      && !/^(?:how (?:do we|does a hospital) (?:get ready for|accept and manage) an emergency|what are the emergency readiness checks)$/.test(q)) {
    if (previous?.id !== 'public-readiness') return null;
    ({index, branch} = previous);
    if (!Number.isInteger(index) || !stages[index] || ![null,'bed','ambulance'].includes(branch)) return null;
    const bedDispatch = /\b(?:zero|0|no) (?:free |available )?beds?\b/.test(q)
      && /\bdispatch\b/.test(q) && !/\b(?:request|ride|record|trip|call)\b/.test(q);
    if (bedDispatch || /^(?:are we ready|is dispatch blocked|does zero beds block dispatch|are all my drivers missing|do it|do it for me|can you do it for me)$/.test(q)) {
      return {id:'public-readiness', index, branch, title:'General guidance only',
        body:'I can’t verify readiness or take action here. Missing or stale information leaves availability unknown. A bed count alone cannot tell us whether dispatch is possible. Say “next” to continue.'};
    }
    const choice = q.match(/^(?:(?:what about|how about|explain) )?(?:(?:a|an|the) )?(bed|ambulance)s?(?: path| branch)?$/);
    if (choice) {
      branch = choice[1];
      index = Math.max(3, index);
    } else if (/^(why|why is that|why does that matter)$/.test(q)) {
      why = true;
    } else {
      const direction = guideStepDirection(q.replace(/['’]/g, ' '));
      if (direction === 'next') index = Math.min(5, index + 1);
      else if (direction === 'back' || q === 'go back' || q === 'previous') index = Math.max(0, index - 1);
      else return null;
    }
  }
  const [title, ...general] = stages[index];
  const copy = branch && index >= 3 ? paths[branch][index - 3] : general;
  const hint = index === 0 ? ' Say “next”, “back” or “why”.' : '';
  return {id:'public-readiness', index, branch, title:`Step ${index + 1} of 6 · ${title}`,
    body:(why ? copy[1] : copy[0]) + hint};
}
