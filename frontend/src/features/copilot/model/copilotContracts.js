import { z } from 'zod';

export const COPILOT_ACTION_IDS = Object.freeze({
  MAP_STATISTICS_EXPLAIN: 'map.statistics.explain',
  MAP_RECORD_EXPLAIN: 'map.record.explain',
  ANALYTICS_STATISTICS_EXPLAIN: 'analytics.statistics.explain',
  WALLET_STATISTICS_EXPLAIN: 'wallet.statistics.explain',
  WALLET_RECORD_EXPLAIN: 'wallet.record.explain',
  INSURANCE_STATISTICS_EXPLAIN: 'insurance.statistics.explain',
  INSURANCE_RECORD_EXPLAIN: 'insurance.record.explain',
  SUBSCRIBER_STATISTICS_EXPLAIN: 'subscribers.statistics.explain',
  SUBSCRIBER_RECORD_EXPLAIN: 'subscribers.record.explain',
  SUPPORT_STATISTICS_EXPLAIN: 'support.statistics.explain',
  HEALTH_NEWS_STATISTICS_EXPLAIN: 'health_news.statistics.explain',
  DASHBOARD_EXPLAIN: 'dashboard.explain',
  ORGANIZATION_EXPLAIN_READINESS: 'organization.explain_readiness',
  EMERGENCY_EXPLAIN_NEXT_ACTION: 'emergency.explain_next_action',
  SUPPORT_TICKET_GUIDANCE: 'support.explain_ticket',
  QUICK_SEARCH_ASK: 'search.ask_visible_results',
  HEALTH_NEWS_GUIDANCE: 'health_news.explain_entry',
  HOSPITAL_STATISTICS_EXPLAIN: 'hospital.explain_statistics',
  PRICING_STATISTICS_EXPLAIN: 'pricing.explain_statistics',
  PRICING_RULE_EXPLAIN: 'pricing.explain_rule',
  FLEET_STATISTICS_EXPLAIN: 'fleet.explain_statistics',
  FLEET_READINESS_EXPLAIN: 'fleet.explain_readiness',
  FLEET_UNIT_EXPLAIN: 'fleet.explain_unit',
  VISIT_STATISTICS_EXPLAIN: 'visit.statistics.explain',
  VISIT_RECORD_EXPLAIN: 'visit.record.explain',
  STAFF_STATISTICS_EXPLAIN: 'staff.statistics.explain',
  STAFF_RECORD_EXPLAIN: 'staff.record.explain',
  APPROVAL_STATISTICS_EXPLAIN: 'approval.statistics.explain',
  APPROVAL_RECORD_EXPLAIN: 'approval.record.explain',
  USERS_STATISTICS_EXPLAIN: 'users.statistics.explain',
  USERS_RECORD_EXPLAIN: 'users.record.explain',
});

export const COPILOT_COMMAND_IDS = Object.freeze({
  OPEN_REQUESTS: 'workflow.open_requests',
  OPEN_REQUEST_DETAIL: 'workflow.open_request_detail',
  OPEN_LIVE_MAP: 'workflow.open_live_map',
  OPEN_APPROVALS: 'workflow.open_approvals',
  OPEN_ORGANIZATIONS: 'workflow.open_organizations',
  OPEN_FACILITIES: 'workflow.open_facilities',
  OPEN_HOSPITAL_BEDS: 'workflow.open_hospital_beds',
  OPEN_HOSPITAL_PRICING: 'workflow.open_hospital_pricing',
  OPEN_HOSPITAL_FLEET: 'workflow.open_hospital_fleet',
  OPEN_PROVIDERS: 'workflow.open_providers',
  OPEN_STAFF_INVITE: 'workflow.open_staff_invite',
  OPEN_DRIVER_INVITE: 'workflow.open_driver_invite',
  OPEN_FLEET_REGISTRATION: 'workflow.open_fleet_registration',
  OPEN_STAFF: 'workflow.open_staff',
  OPEN_DOCTOR_CREATE: 'workflow.open_doctor_create',
  OPEN_SCHEDULES: 'workflow.open_schedules',
  OPEN_FINANCE: 'workflow.open_finance',
  OPEN_VISITS: 'workflow.open_visits',
  OPEN_SUPPORT: 'workflow.open_support',
  OPEN_SETTINGS: 'workflow.open_settings',
});

const text = z.string().trim().min(1).max(280);
const commandId = z.enum(Object.values(COPILOT_COMMAND_IDS).filter(id => id !== COPILOT_COMMAND_IDS.OPEN_REQUEST_DETAIL));

// Bounded, read-only record links. Receiving routes recheck scope;
// no arbitrary path, operation, or object payload is accepted.
export const copilotCommandSchema = z.union([
  z.object({ id: commandId }).strict(),
  z.object({ id: z.enum([COPILOT_COMMAND_IDS.OPEN_APPROVALS,COPILOT_COMMAND_IDS.OPEN_FACILITIES,COPILOT_COMMAND_IDS.OPEN_PROVIDERS,COPILOT_COMMAND_IDS.OPEN_SCHEDULES]), organizationId: z.string().uuid() }).strict(),
  z.object({ id: z.literal(COPILOT_COMMAND_IDS.OPEN_LIVE_MAP), requestId: z.string().uuid() }).strict(),
  z.object({ id: z.literal(COPILOT_COMMAND_IDS.OPEN_REQUEST_DETAIL), requestId: z.string().uuid() }).strict(),
]);

const availableSuggestedActionSchema = z.object({
  id: z.string().trim().min(1).max(80).regex(/^[a-z0-9._-]+$/),
  label: text,
  description: z.string().trim().max(360).optional(),
  availability: z.literal('available'),
  stages: z.tuple([
    z.literal('prepare'),
    z.literal('confirm'),
    z.literal('execute'),
  ]),
  requiresConfirmation: z.literal(true),
  command: copilotCommandSchema,
  reason: z.never().optional(),
}).strict();

const unavailableSuggestedActionSchema = z.object({
  id: z.string().trim().min(1).max(80).regex(/^[a-z0-9._-]+$/),
  label: text,
  description: z.string().trim().max(360).optional(),
  availability: z.literal('unavailable'),
  stages: z.tuple([
    z.literal('prepare'),
    z.literal('confirm'),
    z.literal('execute'),
  ]),
  requiresConfirmation: z.literal(true),
  command: z.never().optional(),
  reason: text,
}).strict();

export const copilotSuggestedActionSchema = z.discriminatedUnion('availability', [
  availableSuggestedActionSchema,
  unavailableSuggestedActionSchema,
]);


export const copilotEvidenceSchema = z.object({
  label: text,
  value: z.union([z.string().trim().max(280), z.number().finite()]).optional(),
  description: z.string().trim().max(600).optional(),
  // Local-only clipboard text. It never represents a send, save, or workflow
  // receiver and is intentionally bounded with the rest of the route evidence.
  copyText: z.string().trim().max(1200).optional(),
  status: z.enum(['neutral', 'ready', 'attention', 'blocked', 'critical']).optional(),
}).strict();

const evidenceContext = z.object({
  heading: z.string().trim().min(1).max(160).optional(),
  evidence: z.array(copilotEvidenceSchema).max(24),
  suggestedActions: z.array(copilotSuggestedActionSchema).max(8).optional(),
}).strict();

// Route adapters below are evidence-only. They deliberately cannot inherit the
// existing workflow-navigation allowlist used by the original capability pack.
const readOnlyEvidenceContext = evidenceContext.omit({ suggestedActions: true }).strict();

const dashboardRequestSchema = z.object({
  actionId: z.literal(COPILOT_ACTION_IDS.DASHBOARD_EXPLAIN),
  context: z.object({ dashboard: evidenceContext }).strict(),
}).strict();

const organizationRequestSchema = z.object({
  actionId: z.literal(COPILOT_ACTION_IDS.ORGANIZATION_EXPLAIN_READINESS),
  context: z.object({ organization: evidenceContext }).strict(),
}).strict();

const emergencyRequestSchema = z.object({
  actionId: z.literal(COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION),
  context: z.object({ emergency: evidenceContext }).strict(),
}).strict();

const supportTicketRequestSchema = z.object({
  actionId: z.literal(COPILOT_ACTION_IDS.SUPPORT_TICKET_GUIDANCE),
  context: z.object({ supportTicket: readOnlyEvidenceContext }).strict(),
}).strict();

const quickSearchRequestSchema = z.object({
  actionId: z.literal(COPILOT_ACTION_IDS.QUICK_SEARCH_ASK),
  context: z.object({ quickSearch: readOnlyEvidenceContext }).strict(),
}).strict();

const healthNewsRequestSchema = z.object({
  actionId: z.literal(COPILOT_ACTION_IDS.HEALTH_NEWS_GUIDANCE),
  context: z.object({ healthNews: readOnlyEvidenceContext }).strict(),
}).strict();

// Statistics remains evidence-only by default; a scoped operator can receive
// these two navigation intents. No arbitrary command or data mutation.
const hospitalStatisticsContext = readOnlyEvidenceContext.extend({
  suggestedActions: z.array(availableSuggestedActionSchema).min(1).max(2).refine(actions =>
    actions.every(action =>
      (action.id === 'manage.beds' && action.command.id === COPILOT_COMMAND_IDS.OPEN_HOSPITAL_BEDS) ||
      (action.id === 'manage.hospital_fleet' && action.command.id === COPILOT_COMMAND_IDS.OPEN_HOSPITAL_FLEET)
    ) && new Set(actions.map(action => action.id)).size === actions.length
  ).optional(),
}).strict();
const hospitalStatisticsRequestSchema = z.object({
  actionId: z.literal(COPILOT_ACTION_IDS.HOSPITAL_STATISTICS_EXPLAIN),
  context: z.object({ hospitalStatistics: hospitalStatisticsContext }).strict(),
}).strict();

const pricingStatisticsRequestSchema = z.object({ actionId:z.literal(COPILOT_ACTION_IDS.PRICING_STATISTICS_EXPLAIN), context:z.object({pricingStatistics:readOnlyEvidenceContext}).strict() }).strict();
const pricingRuleRequestSchema = z.object({ actionId:z.literal(COPILOT_ACTION_IDS.PRICING_RULE_EXPLAIN), context:z.object({pricingRule:readOnlyEvidenceContext}).strict() }).strict();
const fleetStatisticsRequestSchema = z.object({ actionId:z.literal(COPILOT_ACTION_IDS.FLEET_STATISTICS_EXPLAIN), context:z.object({fleetStatistics:readOnlyEvidenceContext}).strict() }).strict();
const fleetReadinessRequestSchema = z.object({ actionId:z.literal(COPILOT_ACTION_IDS.FLEET_READINESS_EXPLAIN), context:z.object({fleetReadiness:readOnlyEvidenceContext}).strict() }).strict();

const fleetUnitRequestSchema = z.object({ actionId:z.literal(COPILOT_ACTION_IDS.FLEET_UNIT_EXPLAIN), context:z.object({fleetUnit:readOnlyEvidenceContext}).strict() }).strict();

const visitStatisticsRequestSchema = z.object({actionId:z.literal(COPILOT_ACTION_IDS.VISIT_STATISTICS_EXPLAIN),context:z.object({visitStatistics:readOnlyEvidenceContext}).strict()}).strict();
const visitRecordRequestSchema = z.object({actionId:z.literal(COPILOT_ACTION_IDS.VISIT_RECORD_EXPLAIN),context:z.object({visitRecord:readOnlyEvidenceContext}).strict()}).strict();

const staffStatisticsRequestSchema = z.object({actionId:z.literal(COPILOT_ACTION_IDS.STAFF_STATISTICS_EXPLAIN),context:z.object({staffStatistics:readOnlyEvidenceContext}).strict()}).strict();
const staffRecordRequestSchema = z.object({actionId:z.literal(COPILOT_ACTION_IDS.STAFF_RECORD_EXPLAIN),context:z.object({staffRecord:readOnlyEvidenceContext}).strict()}).strict();
const approvalStatisticsRequestSchema = z.object({actionId:z.literal(COPILOT_ACTION_IDS.APPROVAL_STATISTICS_EXPLAIN),context:z.object({approvalStatistics:readOnlyEvidenceContext}).strict()}).strict();
const approvalRecordRequestSchema = z.object({actionId:z.literal(COPILOT_ACTION_IDS.APPROVAL_RECORD_EXPLAIN),context:z.object({approvalRecord:readOnlyEvidenceContext}).strict()}).strict();

const usersStatisticsRequestSchema=z.object({actionId:z.literal(COPILOT_ACTION_IDS.USERS_STATISTICS_EXPLAIN),context:z.object({usersStatistics:readOnlyEvidenceContext}).strict()}).strict();
const usersRecordRequestSchema=z.object({actionId:z.literal(COPILOT_ACTION_IDS.USERS_RECORD_EXPLAIN),context:z.object({usersRecord:readOnlyEvidenceContext}).strict()}).strict();

export const copilotRequestSchema = z.discriminatedUnion('actionId', [
  z.object({ actionId: z.literal(COPILOT_ACTION_IDS.MAP_STATISTICS_EXPLAIN), context: z.object({mapStatistics:readOnlyEvidenceContext}).strict() }).strict(),
  z.object({ actionId: z.literal(COPILOT_ACTION_IDS.MAP_RECORD_EXPLAIN), context: z.object({mapRecord:readOnlyEvidenceContext}).strict() }).strict(),
  z.object({ actionId: z.literal(COPILOT_ACTION_IDS.ANALYTICS_STATISTICS_EXPLAIN), context: z.object({analyticsStatistics:readOnlyEvidenceContext}).strict() }).strict(),
  z.object({ actionId: z.literal(COPILOT_ACTION_IDS.WALLET_STATISTICS_EXPLAIN), context: z.object({walletStatistics:readOnlyEvidenceContext}).strict() }).strict(),
  z.object({ actionId: z.literal(COPILOT_ACTION_IDS.WALLET_RECORD_EXPLAIN), context: z.object({walletRecord:readOnlyEvidenceContext}).strict() }).strict(),
  z.object({ actionId: z.literal(COPILOT_ACTION_IDS.INSURANCE_STATISTICS_EXPLAIN), context: z.object({insuranceStatistics:readOnlyEvidenceContext}).strict() }).strict(),
  z.object({ actionId: z.literal(COPILOT_ACTION_IDS.INSURANCE_RECORD_EXPLAIN), context: z.object({insuranceRecord:readOnlyEvidenceContext}).strict() }).strict(),
  z.object({ actionId: z.literal(COPILOT_ACTION_IDS.SUBSCRIBER_STATISTICS_EXPLAIN), context: z.object({subscriberStatistics:readOnlyEvidenceContext}).strict() }).strict(),
  z.object({ actionId: z.literal(COPILOT_ACTION_IDS.SUBSCRIBER_RECORD_EXPLAIN), context: z.object({subscriberRecord:readOnlyEvidenceContext}).strict() }).strict(),
  z.object({ actionId: z.literal(COPILOT_ACTION_IDS.SUPPORT_STATISTICS_EXPLAIN), context: z.object({supportStatistics:readOnlyEvidenceContext}).strict() }).strict(),
  z.object({ actionId: z.literal(COPILOT_ACTION_IDS.HEALTH_NEWS_STATISTICS_EXPLAIN), context: z.object({healthNewsStatistics:readOnlyEvidenceContext}).strict() }).strict(),
  dashboardRequestSchema,
  organizationRequestSchema,
  emergencyRequestSchema,
  supportTicketRequestSchema,
  quickSearchRequestSchema,
  healthNewsRequestSchema,
  hospitalStatisticsRequestSchema,
  pricingStatisticsRequestSchema,
  pricingRuleRequestSchema,
  fleetStatisticsRequestSchema,
  fleetReadinessRequestSchema,
  fleetUnitRequestSchema,
  visitStatisticsRequestSchema,
  visitRecordRequestSchema,
  staffStatisticsRequestSchema,
  staffRecordRequestSchema,
  approvalStatisticsRequestSchema,
  approvalRecordRequestSchema,
  usersStatisticsRequestSchema,
  usersRecordRequestSchema,
]);

export const copilotProposalSchema = z.object({
  version: z.literal(2),
  proposalOnly: z.boolean(),
  actionId: z.enum([
    COPILOT_ACTION_IDS.MAP_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.MAP_RECORD_EXPLAIN,
    COPILOT_ACTION_IDS.ANALYTICS_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.WALLET_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.WALLET_RECORD_EXPLAIN,
    COPILOT_ACTION_IDS.INSURANCE_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.INSURANCE_RECORD_EXPLAIN,
    COPILOT_ACTION_IDS.SUBSCRIBER_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.SUBSCRIBER_RECORD_EXPLAIN,
    COPILOT_ACTION_IDS.SUPPORT_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.HEALTH_NEWS_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.DASHBOARD_EXPLAIN,
    COPILOT_ACTION_IDS.ORGANIZATION_EXPLAIN_READINESS,
    COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION,
    COPILOT_ACTION_IDS.SUPPORT_TICKET_GUIDANCE,
    COPILOT_ACTION_IDS.QUICK_SEARCH_ASK,
    COPILOT_ACTION_IDS.HEALTH_NEWS_GUIDANCE,
    COPILOT_ACTION_IDS.HOSPITAL_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.PRICING_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.PRICING_RULE_EXPLAIN,
    COPILOT_ACTION_IDS.FLEET_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.FLEET_READINESS_EXPLAIN,
    COPILOT_ACTION_IDS.FLEET_UNIT_EXPLAIN,
    COPILOT_ACTION_IDS.VISIT_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.VISIT_RECORD_EXPLAIN,
    COPILOT_ACTION_IDS.STAFF_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.STAFF_RECORD_EXPLAIN,
    COPILOT_ACTION_IDS.APPROVAL_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.APPROVAL_RECORD_EXPLAIN,
    COPILOT_ACTION_IDS.USERS_STATISTICS_EXPLAIN,
    COPILOT_ACTION_IDS.USERS_RECORD_EXPLAIN,
  ]),
  kind: z.enum(['explanation', 'guidance']),
  availability: z.enum(['available', 'unavailable']),
  title: text,
  summary: text,
  evidence: z.array(copilotEvidenceSchema).max(24),
  guardrail: text,
  suggestedActions: z.array(copilotSuggestedActionSchema).max(8),
  execution: z.never().optional(),
  source: z.literal('local-deterministic'),
}).strict();

export class CopilotContractError extends Error {
  constructor(message, issues = []) {
    super(message);
    this.name = 'CopilotContractError';
    this.issues = issues;
  }
}

export const validateCopilotRequest = (request) => {
  const result = copilotRequestSchema.safeParse(request);
  if (!result.success) {
    throw new CopilotContractError('This Copilot request has an unsupported action or context.', result.error.issues);
  }
  return result.data;
};

export const validateCopilotCommand = (command) => {
  const result = copilotCommandSchema.safeParse(command);
  if (!result.success) {
    throw new CopilotContractError('This Copilot command is not supported.', result.error.issues);
  }
  return result.data;
};

export const validateCopilotProposal = (proposal) => {
  const result = copilotProposalSchema.safeParse(proposal);
  if (!result.success) {
    throw new CopilotContractError('The Copilot response did not satisfy the capability contract.', result.error.issues);
  }
  return result.data;
};
