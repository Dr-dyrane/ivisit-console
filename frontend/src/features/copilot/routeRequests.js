import { SUPPORT_TICKET_CATEGORIES, SUPPORT_TICKET_PRIORITIES, SUPPORT_TICKET_STATUSES } from '../../services/support-tickets/constants';
import { isOrganizationUuid } from '../../app/organizationScopePolicy';
import { getHospitalOperatorScope } from './hospitalIntent';
import { COPILOT_ACTION_IDS, COPILOT_COMMAND_IDS } from './model/copilotContracts';

const toneToStatus = (tone) => ({
  success: 'ready',
  warning: 'attention',
  danger: 'critical',
  destructive: 'critical',
  muted: 'neutral',
  primary: 'neutral',
}[tone] || 'neutral');

const evidenceItem = (label, value, status = 'neutral', description) => ({
  label,
  ...(value !== null && value !== undefined && value !== '' ? { value: String(value).trim().slice(0, 280) } : {}),
  ...(description ? { description: String(description).trim().slice(0, 600) } : {}),
  status,
});

const copyableEvidenceItem = (label, value, copyText, status = 'neutral', description) => ({
  ...evidenceItem(label, value, status, description),
  copyText: String(copyText).trim().slice(0, 1200),
});

const titleCase = (value) => String(value || '')
  .trim()
  .replace(/[_-]+/g, ' ')
  .replace(/\b\w/g, (character) => character.toUpperCase()) || 'Unavailable';

const safeText = (value, fallback = 'Unavailable') => {
  const textValue = String(value || '').trim();
  return textValue || fallback;
};

const workflowAction = (id, label, description, commandId) => ({
  id,
  label,
  description,
  availability: 'available',
  stages: ['prepare', 'confirm', 'execute'],
  requiresConfirmation: true,
  command: { id: commandId },
});

const dashboardWorkflowActions = (roleKind, {profile, live, glanceItems}) => {
  const role = String(roleKind || '').toLowerCase();
  const actions = [];

  if (['admin', 'org_admin', 'provider', 'dispatcher'].includes(role)) {
    actions.push(workflowAction(
      'review.requests',
      'Review requests',
      'Open the active request workspace.',
      COPILOT_COMMAND_IDS.OPEN_REQUESTS,
    ));
  }
  if (['admin', 'org_admin'].includes(role)) {
    actions.push(
      workflowAction('review.approvals', 'Review approvals', 'Open the onboarding approval queue.', COPILOT_COMMAND_IDS.OPEN_APPROVALS),
      workflowAction('manage.facilities', 'Review facilities', 'Open facility readiness and capacity records.', COPILOT_COMMAND_IDS.OPEN_FACILITIES),
      workflowAction('manage.providers', 'Manage providers', 'Open the provider directory.', COPILOT_COMMAND_IDS.OPEN_PROVIDERS),
      workflowAction('prepare.schedules', 'Prepare schedules', 'Open staff scheduling.', COPILOT_COMMAND_IDS.OPEN_SCHEDULES),
    );
  }
  // A linked hospital operator's likely everyday tasks outrank generic links.
  // During a request-review alert, urgent work still stays first.
  if (role === 'org_admin' && live && getHospitalOperatorScope(profile)) {
    const urgent = glanceItems.some(item => item.label === 'Requests' && item.tone === 'danger');
    const hospitalActions = [
      workflowAction('manage.beds', 'Manage bed capacity', 'Review reported capacity and room availability.', COPILOT_COMMAND_IDS.OPEN_HOSPITAL_BEDS),
      workflowAction('manage.hospital_pricing', 'Review service pricing', 'Review facility and room rates.', COPILOT_COMMAND_IDS.OPEN_HOSPITAL_PRICING),
      workflowAction('manage.hospital_fleet', 'Manage ambulances', 'Review vehicle readiness and registration.', COPILOT_COMMAND_IDS.OPEN_HOSPITAL_FLEET),
    ];
    const approvalWaiting = glanceItems.some(item => item.label === 'Approvals' && item.tone === 'warning');
    return [
      ...(urgent ? actions.filter(action => action.id === 'review.requests') : []),
      ...hospitalActions,
      ...(approvalWaiting ? actions.filter(action => action.id === 'review.approvals') : []),
    ];
  }
  if (role === 'admin') {
    actions.splice(2, 0, workflowAction(
      'manage.organizations',
      'Review organizations',
      'Open organization onboarding and readiness.',
      COPILOT_COMMAND_IDS.OPEN_ORGANIZATIONS,
    ));
  }
  if (['provider', 'dispatcher'].includes(role)) {
    actions.push(workflowAction(
      'track.live',
      'Open live map',
      'Open live request and responder tracking.',
      COPILOT_COMMAND_IDS.OPEN_LIVE_MAP,
    ));
  }
  return actions.slice(0, 8);
};

const titleCaseToken = (value) => String(value)
  .toLowerCase()
  .replace(/_/g, ' ')
  .replace(/\b\w/g, (character) => character.toUpperCase());

export const formatPaymentEvidence = (value) => String(value)
  .split(/\s+\u00b7\s+/)
  .map((part) => {
    const token = part.trim();
    if (/^[A-Z][A-Z_]+$/.test(token)) return titleCaseToken(token);
    if (/^(completed|pending|failed|cancelled|canceled|refunded)$/i.test(token)) {
      return titleCaseToken(token);
    }
    return token;
  })
  .join(' \u00b7 ');

export const createDashboardExplainRequest = ({ today, live, glanceItems = [], roleKind, profile }) => ({
  actionId: COPILOT_ACTION_IDS.DASHBOARD_EXPLAIN,
  context: {
    dashboard: {
      heading: today?.sheetTitle || today?.headline || 'Today',
      evidence: [
        ...(!live ? [evidenceItem('Data connection', 'Retry needed', 'attention')] : []),
        ...glanceItems.slice(0, 6).map((item) => (
          evidenceItem(item.label, item.value, toneToStatus(item.tone))
        )),
      ],
      suggestedActions: dashboardWorkflowActions(roleKind, {profile, live, glanceItems}),
    },
  },
});

export const createOrganizationReadinessRequest = ({
  organization,
  verificationLabel,
  typeValue,
  walletValue,
  locationValue,
}) => {
  const scopedAction=(id,label,description,commandId)=>{
    const action=workflowAction(id,label,description,commandId);
    if(isOrganizationUuid(organization?.id))return {...action,command:{id:commandId,organizationId:organization.id}};
    const {command,...unavailable}=action;
    return {...unavailable,availability:'unavailable',reason:'Organization identity unavailable.'};
  };
  const verificationStatus = String(organization?.verification_status || '').toLowerCase();
  const status = verificationStatus === 'verified'
    ? 'ready'
    : verificationStatus === 'rejected'
      ? 'blocked'
      : verificationStatus ? 'attention' : 'neutral';

  return {
    actionId: COPILOT_ACTION_IDS.ORGANIZATION_EXPLAIN_READINESS,
    context: {
      organization: {
        heading: organization?.name || 'Organization readiness',
        evidence: [
          evidenceItem('Verification', verificationLabel || 'Unavailable', status),
          evidenceItem('Organization type', typeValue || 'Not set'),
          evidenceItem('Wallet', walletValue || 'Unavailable'),
          evidenceItem('Location', locationValue || 'Not set'),
          ...(organization?.rejection_reason
            ? [evidenceItem('Rejection reason', organization.rejection_reason, 'blocked')]
            : []),
        ],
        suggestedActions: [
          scopedAction('organization.approvals', 'Review verification', 'Open organization and facility approvals.', COPILOT_COMMAND_IDS.OPEN_APPROVALS),
          scopedAction('organization.facilities', 'Review facilities', 'Open facilities linked to onboarding operations.', COPILOT_COMMAND_IDS.OPEN_FACILITIES),
          scopedAction('organization.providers', 'Manage providers', 'Open provider onboarding and access.', COPILOT_COMMAND_IDS.OPEN_PROVIDERS),
          scopedAction('organization.schedules', 'Prepare schedules', 'Open staff scheduling and rosters.', COPILOT_COMMAND_IDS.OPEN_SCHEDULES),
        ],
      },
    },
  };
};

export const createEmergencyNextActionRequest = ({
  heading,
  requestId,
  serviceType,
  paymentStatus,
  statusLabel,
  primaryAction,
  nextMilestone,
  arrivalConfirmation,
  paymentValue,
  responderValue,
  destinationValue,
  canOpenFinance = false,
}) => {
  const nextActionStatus = !primaryAction?.available
    ? 'blocked'
    : primaryAction?.kind === 'details' ? 'neutral' : 'attention';

  const validRequestId = typeof requestId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId);
  const requestAction = validRequestId
    ? { ...workflowAction('emergency.request_detail', 'Review this request', 'Open the selected request to review its current actions.', COPILOT_COMMAND_IDS.OPEN_REQUEST_DETAIL), command: { id: COPILOT_COMMAND_IDS.OPEN_REQUEST_DETAIL, requestId } }
    : workflowAction('emergency.requests', 'Open request workspace', 'Review the request in its canonical workspace.', COPILOT_COMMAND_IDS.OPEN_REQUESTS);
  const needsFinance = canOpenFinance && ['pending', 'failed', 'declined', 'refunded'].includes(String(paymentStatus || '').toLowerCase()) && primaryAction?.kind !== 'review';

  return {
    actionId: COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION,
    context: {
      emergency: {
        heading: heading || 'Emergency request',
        evidence: [
          evidenceItem('Lifecycle status', statusLabel || 'Unavailable'),
          evidenceItem(
            'Next available action',
            primaryAction?.label || 'Unavailable',
            nextActionStatus,
            primaryAction?.available ? undefined : primaryAction?.reason,
          ),
          ...(nextMilestone?.label ? [evidenceItem('Next milestone',nextMilestone.label,'neutral',nextMilestone.detail)] : []),
          ...(arrivalConfirmation
            ? [evidenceItem('Patient arrival', arrivalConfirmation, arrivalConfirmation.startsWith('Confirmed') ? 'ready' : 'attention')]
            : []),
          ...(paymentValue ? [evidenceItem('Payment', formatPaymentEvidence(paymentValue))] : []),
          ...(responderValue ? [evidenceItem('Responder', responderValue)] : []),
          ...(destinationValue ? [evidenceItem('Destination', destinationValue)] : []),
        ],
        suggestedActions: [
          requestAction,
          ...(serviceType === 'ambulance' ? [{
            ...workflowAction('emergency.map', 'Open live map', 'Review responder and route tracking.', COPILOT_COMMAND_IDS.OPEN_LIVE_MAP),
            ...(validRequestId ? {command:{id:COPILOT_COMMAND_IDS.OPEN_LIVE_MAP,requestId}} : {}),
          }] : []),
          ...(needsFinance
            ? [workflowAction('emergency.finance', 'Open Finance', 'Review payment records and available finance actions.', COPILOT_COMMAND_IDS.OPEN_FINANCE)]
            : []),
        ],
      },
    },
  };
};

const knownSupportValue = (value, allowed) => allowed.includes(value) ? value : null;

export const createSupportTicketGuidanceRequest = ({ ticket, faqs = [] } = {}) => {
  if (!ticket) return null;
  const statusKey = knownSupportValue(ticket.status, SUPPORT_TICKET_STATUSES);
  const priorityKey = knownSupportValue(ticket.priority, SUPPORT_TICKET_PRIORITIES);
  const categoryKey = knownSupportValue(ticket.category, SUPPORT_TICKET_CATEGORIES);
  const status = statusKey ? titleCase(statusKey) : 'Unknown';
  const priority = priorityKey ? titleCase(priorityKey) : 'Unknown';
  const category = categoryKey ? titleCase(categoryKey) : 'Unknown';
  const matchingCount = categoryKey ? (Array.isArray(faqs) ? faqs : []).filter(
    faq => String(faq?.category || '').toLowerCase().replace(/ /g, '_') === categoryKey
  ).length : 0;
  const urgent = ['urgent', 'high'].includes(priorityKey);
  const nextStep = ['resolved', 'closed'].includes(statusKey)
    ? 'Confirm the resolution matches the request before replying.'
    : urgent ? 'Review the request promptly before preparing a response.'
      : 'Review the request details and any matching FAQ before responding.';
  const replyDraft = 'Hello, thank you for contacting iVisit. We are reviewing your request and will share an update through the approved support channel. — iVisit Support';

  return {
    actionId: COPILOT_ACTION_IDS.SUPPORT_TICKET_GUIDANCE,
    context: {
      supportTicket: {
        heading: 'Support request',
        evidence: [
          evidenceItem('Current status', status),
          evidenceItem('Priority', priority, urgent ? 'attention' : 'neutral'),
          evidenceItem('Category', category),
          evidenceItem('FAQ matches', matchingCount ? String(matchingCount) : 'No matching category in current references', 'neutral', 'Only the visible FAQ categories were compared.'),
          evidenceItem('Suggested next step', nextStep, urgent ? 'attention' : 'neutral'),
          copyableEvidenceItem('Local reply draft', replyDraft, replyDraft, 'neutral',
            'Copy this draft to an approved support channel after review. It is not sent or saved here.'),
        ],
      },
    },
  };
};

export const createQuickSearchAskRequest = ({ query, resultGroups = [] } = {}) => {
  const visibleGroups = (Array.isArray(resultGroups) ? resultGroups : [])
    .filter((group) => group?.category && Array.isArray(group.items) && group.items.length > 0)
    .slice(0, 8);
  const total = visibleGroups.reduce((sum, group) => sum + group.items.length, 0);

  return {
    actionId: COPILOT_ACTION_IDS.QUICK_SEARCH_ASK,
    context: {
      quickSearch: {
        heading: `Search: ${safeText(query, 'Current results')}`.slice(0, 160),
        evidence: [
          evidenceItem('Visible results', `${total} result${total === 1 ? '' : 's'} across ${visibleGroups.length} group${visibleGroups.length === 1 ? '' : 's'}`),
          ...visibleGroups.map((group) => evidenceItem(
            group.category,
            `${group.items.length} visible result${group.items.length === 1 ? '' : 's'}`,
            'neutral',
            group.items.slice(0, 3).map((item) => safeText(item?.title, 'Untitled')).join(' · '),
          )),
          evidenceItem('Suggested next step', 'Open a visible result to review its route-owned details.'),
        ],
      },
    },
  };
};

export const createHealthNewsGuidanceRequest = ({ article, relatedEntries = [] } = {}) => {
  const category = String(article?.category || '').trim().toLowerCase();
  const source = article?.source_host || article?.source;
  const validSourceUrl = Boolean(article?.source_url_valid && article?.url);
  const related = (Array.isArray(relatedEntries) ? relatedEntries : [])
    .filter((entry) => entry?.id && entry.id !== article?.id)
    .filter((entry) => category && String(entry?.category || '').trim().toLowerCase() === category)
    .slice(0, 3);

  return {
    actionId: COPILOT_ACTION_IDS.HEALTH_NEWS_GUIDANCE,
    context: {
      healthNews: {
        heading: 'Article metadata',
        evidence: [
          evidenceItem('Publication', article?.published === true ? 'Published' : article?.published === false ? 'Not published' : 'Unknown', article?.published === true ? 'ready' : article?.published === false ? 'attention' : 'neutral'),
          evidenceItem('Source', source ? 'Recorded' : 'Not recorded'),
          evidenceItem(
            'Source link check',
            validSourceUrl ? 'Valid http(s) link' : 'No valid source link',
            validSourceUrl ? 'ready' : 'blocked',
            validSourceUrl ? 'The URL format is valid; publisher authority still needs review.' : 'No source-quality conclusion can be made without a valid link.',
          ),
          evidenceItem('Category', category ? 'Recorded' : 'Not recorded'),
          evidenceItem(
            'Related entries in this list',
            `${related.length} matching entr${related.length===1?'y':'ies'}`,
            'neutral',
            'Related entries use only the currently visible list and matching category.',
          ),
          evidenceItem('Suggested next step', 'Review the source, link, and related entries before relying on this article.', 'attention'),
        ],
      },
    },
  };
};

// Read-only, bounded snapshot using the exact Statistics sheet projection.
// Unknown values remain unknown; current-page counts are never network totals.
const hospitalStatisticsActions = ({model,profile,unavailable}) => {
  if (unavailable || !model || !model.visibleCount || !getHospitalOperatorScope(profile)) return [];
  const actions = [
    workflowAction('manage.beds','Manage bed capacity', 'Open room availability and capacity.',COPILOT_COMMAND_IDS.OPEN_HOSPITAL_BEDS),
    workflowAction('manage.hospital_fleet','Manage ambulances','Review reported vehicles and readiness.',COPILOT_COMMAND_IDS.OPEN_HOSPITAL_FLEET),
  ];
  // Unknown or zero reported values are prompts to check, not proof of failure.
  if (model.beds.value > 0 && (model.fleet.value === 0 || model.fleet.value === null)) actions.reverse();
  return actions;
};
export const createHospitalStatisticsRequest = ({model,unavailable=false,profile}={}) => {
  const actions = hospitalStatisticsActions({model,profile,unavailable});
  return ({
  actionId: COPILOT_ACTION_IDS.HOSPITAL_STATISTICS_EXPLAIN,
  context: { hospitalStatistics: {heading:'Hospital statistics',evidence: unavailable||!model ? [] : [
    evidenceItem('Matching hospitals', model.total??'Not reported'),
    evidenceItem('Available', model.available??'Not reported', model.available===null?'neutral':'ready'),
    evidenceItem('Busy', model.busy??'Not reported', model.busy>0?'attention':'neutral'),
    evidenceItem('Full', model.full??'Not reported', model.full>0?'attention':'neutral'),
    ...(model.other>0?[evidenceItem('Other status', model.other)]:[]),
    evidenceItem('Available beds · current page',model.beds.value??'Not reported','neutral',model.beds.reported+' of '+model.visibleCount+' reporting'),
    evidenceItem('Reported ambulances · current page',model.fleet.value??'Not reported','neutral',model.fleet.reported+' of '+model.visibleCount+' reporting'),
    evidenceItem('Verified',model.verified??'Not reported'),
    evidenceItem('Not verified',model.notVerified??'Not reported'),
  ], ...(actions.length?{suggestedActions:actions}:{})} },
});
};

// Evidence-only adapters: consume exactly the authorized visible projection.
// No direct database access, driver identity, patient details, or write intent.
export const createPricingStatisticsRequest=({data,facetLabel,facet}={})=>({
 actionId:COPILOT_ACTION_IDS.PRICING_STATISTICS_EXPLAIN,
 context:{pricingStatistics:{heading:'Pricing statistics',evidence:!data||data.unavailable?[]:[
  evidenceItem('Selected filter',facetLabel||'All'),
  evidenceItem('Matching price rules',data.counts?.[facet]??'Not reported'),
  ...[...(data.familyRows||[]),...(data.scopeRows||[])].map(row=>evidenceItem(row.label,row.value??'Not reported')),
  ...(data.showRecent?[evidenceItem('Updated recently',data.recent??'Not reported')]:[]),
 ]}}
});
export const createPricingRuleRequest=({name,amount,family,type,scope,globalRule}={})=>({
 actionId:COPILOT_ACTION_IDS.PRICING_RULE_EXPLAIN,
 context:{pricingRule:{heading:String(name||'Price rule').slice(0,160),evidence:[
  evidenceItem('Recorded price',amount||'Not set'),
  evidenceItem('Price source',globalRule?'Platform fallback':'Facility price'),
  evidenceItem('Applies to',scope||'Not reported'),
  evidenceItem('Family',family||'Not reported'),evidenceItem('Type',type||'Not reported'),
 ]}}
});
export const createFleetStatisticsRequest=({values,unavailable}={})=>({
 actionId:COPILOT_ACTION_IDS.FLEET_STATISTICS_EXPLAIN,
 context:{fleetStatistics:{heading:'Fleet statistics',evidence:unavailable||!values?[]:[
  evidenceItem('Matching fleet',values.total??'Not reported'),
  ...[['Available','available'],['Active','busy'],['En route','onRoute'],['Returning','returning'],['Service','maintenance'],['Offline','offline'],['Pending','pendingApproval']].map(([label,key])=>evidenceItem(label,values[key]??'Not reported')),
 ]}}
});
export const createFleetReadinessRequest=({unitLabel,readiness}={})=>{
 const flags=[['Reported availability','status_ready'],['Active staffing','staffed'],['Responder eligibility','responder_eligible'],['Organization readiness','organization_ready'],['Facility readiness','facility_ready'],['Organization matches','organization_match'],['Location','located'],['Telemetry freshness','telemetry_fresh'],['Supported type','type_supported'],['No conflicting run','no_conflicting_call']];
 return {actionId:COPILOT_ACTION_IDS.FLEET_READINESS_EXPLAIN,context:{fleetReadiness:{heading:String(unitLabel||'Dispatch readiness').slice(0,160),evidence:!readiness||flags.some(([,key])=>typeof readiness[key]!=='boolean')||readiness.ready!==flags.every(([,key])=>readiness[key])?[]:[
  evidenceItem('Dispatch readiness',readiness.ready?'Ready':'Not ready',readiness.ready?'ready':'attention'),
  ...flags.map(([label,key])=>evidenceItem(label,readiness[key]?'Passed':'Not passed',readiness[key]?'ready':'attention')),
 ]}}};
};

export const createFleetUnitRequest=({name,capability,status,readiness,staffed,currentRun,station}={})=>({
 actionId:COPILOT_ACTION_IDS.FLEET_UNIT_EXPLAIN,
 context:{fleetUnit:{heading:String(name||'Fleet unit').slice(0,160),evidence:[
  evidenceItem('Care level',capability||'Not reported'),evidenceItem('Reported status',status||'Not reported'),
  evidenceItem('Dispatch readiness',readiness==='ready'?'Ready':readiness==='not-ready'?'Not ready':'Not confirmed',readiness==='ready'?'ready':readiness==='not-ready'?'attention':'neutral'),
  evidenceItem('Responder assignment',staffed?'Responder linked':'Not assigned'),
  evidenceItem('Current run',currentRun?'Linked request':'No active run'),evidenceItem('Station',station||'Not reported'),
 ]}}
});
