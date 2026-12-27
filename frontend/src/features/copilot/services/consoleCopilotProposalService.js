import {
  COPILOT_ACTION_IDS,
  validateCopilotProposal,
  validateCopilotRequest,
} from '../model/copilotContracts';
import { getCopilotAction } from '../registry/copilotActionRegistry';

const COPY = Object.freeze({
  [COPILOT_ACTION_IDS.MAP_STATISTICS_EXPLAIN]: {title:'Map area',empty:'Current evidence is unavailable.',guardrail:'Only the current visible map lens is represented. Reported availability is not a dispatch instruction.'},
  [COPILOT_ACTION_IDS.MAP_RECORD_EXPLAIN]: {title:'Map record',empty:'Current evidence is unavailable.',guardrail:'Map status is a read-only snapshot, not dispatch eligibility or confirmation.'},
  [COPILOT_ACTION_IDS.ANALYTICS_STATISTICS_EXPLAIN]: {title:'Statistics',empty:'Current evidence is unavailable.',guardrail:'Counts reflect only ready sources in the reported window; unavailable values are not zero.'},
  [COPILOT_ACTION_IDS.WALLET_STATISTICS_EXPLAIN]: {title:'Payment statistics',empty:'Current evidence is unavailable.',guardrail:'Loaded records are not network totals. Payment and transaction activity remain distinct.'},
  [COPILOT_ACTION_IDS.WALLET_RECORD_EXPLAIN]: {title:'Payment record',empty:'Current evidence is unavailable.',guardrail:'This is a read-only recorded status, not approval, settlement, payout or refund authority.'},
  [COPILOT_ACTION_IDS.INSURANCE_STATISTICS_EXPLAIN]: {title:'Policy statistics',empty:'Current evidence is unavailable.',guardrail:'Coverage and verification describe separate facts. No policy or billing changes are authorized here.'},
  [COPILOT_ACTION_IDS.INSURANCE_RECORD_EXPLAIN]: {title:'Policy record',empty:'Current evidence is unavailable.',guardrail:'A recorded active or verified policy does not guarantee payment or coverage for a request.'},
  [COPILOT_ACTION_IDS.SUBSCRIBER_STATISTICS_EXPLAIN]: {title:'Subscriber statistics',empty:'Current evidence is unavailable.',guardrail:'List type is not paid entitlement or marketing consent. Counts reflect the reported scope.'},
  [COPILOT_ACTION_IDS.SUBSCRIBER_RECORD_EXPLAIN]: {title:'Subscriber record',empty:'Current evidence is unavailable.',guardrail:'List type and welcome evidence do not prove paid entitlement or consent to send email.'},
  [COPILOT_ACTION_IDS.SUPPORT_STATISTICS_EXPLAIN]: {title:'Support statistics',empty:'Current evidence is unavailable.',guardrail:'Counts reflect the authorized support queue; private message text is not included.'},
  [COPILOT_ACTION_IDS.HEALTH_NEWS_STATISTICS_EXPLAIN]: {title:'News statistics',empty:'Current evidence is unavailable.',guardrail:'Publication counts do not validate medical content or editorial authority.'},
  [COPILOT_ACTION_IDS.DASHBOARD_EXPLAIN]: {
    title: 'Dashboard overview',
    empty: 'No dashboard details are available yet.',
    guardrail: 'Review the details before acting.',
  },
  [COPILOT_ACTION_IDS.ORGANIZATION_EXPLAIN_READINESS]: {
    title: 'Readiness overview',
    empty: 'No readiness details are available yet.',
    guardrail: 'Review the details before acting.',
  },
  [COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION]: {
    title: 'Next action',
    empty: 'No request details are available yet.',
    guardrail: 'Confirm the request status before acting.',
  },
  [COPILOT_ACTION_IDS.SUPPORT_TICKET_GUIDANCE]: {
    title: 'Support request review',
    empty: 'No request details are available yet.',
    guardrail: 'Any reply remains local until you send it through an approved support workflow.',
  },
  [COPILOT_ACTION_IDS.QUICK_SEARCH_ASK]: {
    title: 'Visible search results',
    empty: 'No visible search results are available yet.',
    guardrail: 'This guidance only reflects the results currently visible in search.',
  },
  [COPILOT_ACTION_IDS.HEALTH_NEWS_GUIDANCE]: {
    title: 'Article metadata review',
    empty: 'No article details are available yet.',
    guardrail: 'This guidance does not create, edit, publish, or validate editorial content.',
  },
  [COPILOT_ACTION_IDS.HOSPITAL_STATISTICS_EXPLAIN]: {
    title: 'Hospital statistics',
    empty: 'Hospital statistics are unavailable.',
    guardrail: 'Capacity reflects only the current page.',
  },
  [COPILOT_ACTION_IDS.PRICING_STATISTICS_EXPLAIN]: {title:'Pricing statistics',empty:'Pricing statistics are unavailable.',guardrail:'Counts reflect only the current authorized price scope and selected filter.'},
  [COPILOT_ACTION_IDS.PRICING_RULE_EXPLAIN]: {title:'Price rule',empty:'Price details are unavailable.',guardrail:'The rate is not a patient quote. Pricing changes require the existing authorized workflow.'},
  [COPILOT_ACTION_IDS.FLEET_STATISTICS_EXPLAIN]: {title:'Fleet statistics',empty:'Fleet statistics are unavailable.',guardrail:'Reported availability is not dispatch readiness. Check the selected vehicle separately.'},
  [COPILOT_ACTION_IDS.FLEET_UNIT_EXPLAIN]: {title:'Fleet unit',empty:'Unit details are unavailable.',guardrail:'Readiness is checked automatically; operational changes require the authorized fleet or request workflow.'},
  [COPILOT_ACTION_IDS.FLEET_READINESS_EXPLAIN]: {title:'Dispatch readiness',empty:'Current readiness could not be confirmed.',guardrail:'This snapshot is read-only. The dispatch workflow rechecks readiness for the actual request.'},
  [COPILOT_ACTION_IDS.VISIT_STATISTICS_EXPLAIN]: {title:'Visit statistics',empty:'Visit statistics are unavailable.',guardrail:'Counts reflect only the current authorized visit source, date range and filters.'},
  [COPILOT_ACTION_IDS.VISIT_RECORD_EXPLAIN]: {title:'Visit lifecycle',empty:'Visit details are unavailable.',guardrail:'Only the existing authorized workflow can change a visit. Historical emergency visits are read-only.'},
  [COPILOT_ACTION_IDS.STAFF_STATISTICS_EXPLAIN]: {title:'Staff statistics',empty:'Staff counts are unavailable.',guardrail:'Counts reflect only the current authorized staff scope. Missing counts are not zero.'},
  [COPILOT_ACTION_IDS.STAFF_RECORD_EXPLAIN]: {title:'Staff status',empty:'Staff status is unavailable.',guardrail:'Only existing authorized staff and scheduling workflows can change records.'},
  [COPILOT_ACTION_IDS.APPROVAL_STATISTICS_EXPLAIN]: {title:'Approval statistics',empty:'Approval counts are unavailable.',guardrail:'Counts reflect the selected review queue; provider and facility approval states are distinct.'},
  [COPILOT_ACTION_IDS.APPROVAL_RECORD_EXPLAIN]: {title:'Review status',empty:'Review status is unavailable.',guardrail:'Copilot cannot approve, reject, or review private evidence on your behalf.'},
  [COPILOT_ACTION_IDS.USERS_STATISTICS_EXPLAIN]: {title:'User statistics',empty:'Exact user counts are unavailable.',guardrail:'Counts reflect the authorized directory scope. Missing counts are not zero.'},
  [COPILOT_ACTION_IDS.USERS_RECORD_EXPLAIN]: {title:'User access',empty:'User status is unavailable.',guardrail:'Copilot cannot edit identities, grant roles, verify identities, or delete accounts.'},
});

const getEvidenceContext = (request, action) => request.context[action.contextKey];

const explainHospitalStatistics = evidence => {
  const lookup = label => evidence.find(item => item.label === label);
  const count = label => {
    const value=lookup(label)?.value;
    return /^\d+$/.test(String(value)) && Number.isSafeInteger(Number(value)) ? Number(value) : null;
  };
  const total=count('Matching hospitals'),available=count('Available');
  const availability=total===0?'No matching hospitals.':
    total!==null&&available!==null&&available<=total?(available===total?'All matching hospitals report availability.':available===0?'None of the matching hospitals report availability.':`${available} of ${total} matching hospitals report availability; check the others before routing patients.`):
    'Matching-hospital availability is not reported.';
  const beds=count('Available beds · current page'),fleet=count('Reported ambulances · current page');
  const bedGuidance=beds===null?'Bed counts are unreported; confirm capacity.':beds===0?'No beds reported available on this page; check other facilities.':'Confirm the required room type before routing.';
  const fleetGuidance=fleet===null?'Fleet counts are unreported.':fleet===0?'No ambulances reported on this page.':'Check vehicle readiness before dispatch.';
  return `${availability} ${bedGuidance} ${fleetGuidance}`;
};


const getDashboardGuidance = (evidence, actions, empty) => {
  if (!evidence.length) return empty;
  const requests = evidence.find(item => item.label === 'Requests');
  if (requests?.status === 'critical') return 'Review pending requests first. Confirm readiness before routing patients.';
  if (evidence.find(item => item.label === 'Data connection')?.status === 'attention') return 'Reconnect before relying on operational counts.';
  if (actions.some(action => action.id === 'manage.beds')) return 'Start with room availability and capacity, then review rates and vehicle readiness as needed.';
  if (evidence.find(item => item.label === 'Approvals')?.status === 'attention') return 'Review waiting approvals before opening new operational work.';
  return getSummary({evidence,empty});
};
const getEmergencyGuidance = (evidence, empty) => {
  if (!evidence.length) return empty;
  const next = evidence.find(item => item.label === 'Next available action');
  const status = evidence.find(item => item.label === 'Lifecycle status')?.value;
  const milestone=evidence.find(item=>item.label==='Next milestone');
  if(milestone?.description)return milestone.description;

  if (next?.status === 'blocked') return next.description || 'This request cannot be acted on yet. Review its current status.';
  if (next?.value === 'Accept bed') return 'Confirm payment, the requested room type, and available capacity before accepting the bed.';
  if (next?.value === 'Dispatch') return 'Check the pickup and destination, then confirm an eligible responder is available. Dispatch offers the request; it does not confirm acceptance.';
  if (['Review','Review payment'].includes(next?.value)) return 'Review payment and the requested service before approving or declining. Do not treat the request as accepted yet.';
  if (next?.value === 'Complete' || next?.value === 'Complete ride') return 'Confirm the service is finished before completing the request and releasing any assigned resources.';
  if (status === 'Awaiting responder') return 'Wait for the assigned responder to accept the offer; do not send another dispatch while it is pending.';
  if (status === 'Completed' || status === 'Cancelled') return 'This request is closed. Review its record if needed; no new operational action is required.';
  return 'Review the current request and follow the available actions for your role.';
};

const getSummary = ({ evidence, empty }) => {
  if (evidence.length === 0) return empty;
  return `${evidence.length} detail${evidence.length === 1 ? '' : 's'} to review.`;
};

/**
 * Creates a deterministic, read-only proposal from an already-authorized route
 * projection. This boundary intentionally does not import Supabase, a query
 * hook, an Edge Function client, or an LLM client.
 */
export const createLocalCopilotProposal = (request) => {
  const parsedRequest = validateCopilotRequest(request);
  const action = getCopilotAction(parsedRequest.actionId);
  const copy = COPY[parsedRequest.actionId];
  const context = getEvidenceContext(parsedRequest, action);
  const evidence = context.evidence;
  const suggestedActions = context.suggestedActions || [];

  return validateCopilotProposal({
    version: 2,
    proposalOnly: suggestedActions.length === 0,
    actionId: action.id,
    kind: suggestedActions.length > 0 ? 'guidance' : 'explanation',
    availability: evidence.length > 0 ? 'available' : 'unavailable',
    title: context.heading || copy.title,
    summary: evidence.length && action.id===COPILOT_ACTION_IDS.STAFF_STATISTICS_EXPLAIN
      ? 'Review the reported availability in scope. A status count is not proof of a staffed schedule.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.STAFF_RECORD_EXPLAIN
      ? 'Review the reported staff status and use only the active record or scheduling actions for your role.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.USERS_STATISTICS_EXPLAIN
      ? 'These are scoped directory counts. Role totals and identity verification describe different facets and do not indicate account activity.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.USERS_RECORD_EXPLAIN
      ? 'Review the recorded access role and verification state. Use only the existing authorized account workflow; verification is not an access grant.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.APPROVAL_STATISTICS_EXPLAIN
      ? 'Compare the status counts in the selected queue. Provider verification and facility approval are different processes.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.APPROVAL_RECORD_EXPLAIN
      ? 'Review the recorded status and required evidence. Only an authorized reviewer can make an approval decision.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.VISIT_STATISTICS_EXPLAIN
      ? 'Review the selected visit source and its status counts. Appointments and emergency history are distinct; unavailable counts are not zero.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.VISIT_RECORD_EXPLAIN
      ? evidence.find(item=>item.label==='Available actions')?.value==='Read only'
        ? 'This record has no currently authorized lifecycle action.'
        : 'Review the current status and use only the actions available in the visit workflow.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.PRICING_STATISTICS_EXPLAIN
      ? 'Platform fallback rates apply when no matching facility rate exists. Facility prices override matching fallback rules within their authorized scope.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.PRICING_RULE_EXPLAIN
      ? evidence.find(item=>item.label==='Price source')?.value==='Platform fallback'
        ? 'This is a platform fallback rule. A matching facility-specific rate takes precedence.'
        : 'This rule applies to the selected facility and care type. Review the recorded price before any authorized change.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.FLEET_STATISTICS_EXPLAIN
      ? 'Available vehicles report availability; active includes en route, which is a subset. These counts do not establish dispatch eligibility.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.FLEET_UNIT_EXPLAIN
      ? evidence.find(item=>item.label==='Dispatch readiness')?.value==='Ready' ? 'The current checks report this unit ready. Confirm the requested care tier and dispatch eligibility for the actual request.' : 'Reported vehicle status and staffing do not alone establish readiness. Review the current dispatch readiness check.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.FLEET_READINESS_EXPLAIN
      ? evidence.find(item=>item.label==='Dispatch readiness')?.value==='Ready'
        ? 'All current readiness checks passed. Dispatch still requires a matching request.'
        : 'One or more current dispatch checks did not pass. Review the highlighted conditions before routing a request.'
      : evidence.length && action.id===COPILOT_ACTION_IDS.HOSPITAL_STATISTICS_EXPLAIN
      ? explainHospitalStatistics(evidence) : action.id===COPILOT_ACTION_IDS.DASHBOARD_EXPLAIN ? getDashboardGuidance(evidence,suggestedActions,copy.empty) : action.id===COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION ? getEmergencyGuidance(evidence,copy.empty) : getSummary({ evidence, empty: copy.empty }),
    evidence,
    guardrail: copy.guardrail,
    suggestedActions,
    source: 'local-deterministic',
  });
};
