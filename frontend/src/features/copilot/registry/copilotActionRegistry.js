import { COPILOT_ACTION_IDS } from '../model/copilotContracts';

export const COPILOT_ACTION_REGISTRY = Object.freeze({
  [COPILOT_ACTION_IDS.MAP_STATISTICS_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.MAP_STATISTICS_EXPLAIN,title:'Explain map area',contextKey:'mapStatistics',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.MAP_RECORD_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.MAP_RECORD_EXPLAIN,title:'Explain map record',contextKey:'mapRecord',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.ANALYTICS_STATISTICS_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.ANALYTICS_STATISTICS_EXPLAIN,title:'Explain statistics',contextKey:'analyticsStatistics',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.WALLET_STATISTICS_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.WALLET_STATISTICS_EXPLAIN,title:'Explain payment statistics',contextKey:'walletStatistics',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.WALLET_RECORD_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.WALLET_RECORD_EXPLAIN,title:'Explain payment record',contextKey:'walletRecord',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.INSURANCE_STATISTICS_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.INSURANCE_STATISTICS_EXPLAIN,title:'Explain policy statistics',contextKey:'insuranceStatistics',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.INSURANCE_RECORD_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.INSURANCE_RECORD_EXPLAIN,title:'Explain policy record',contextKey:'insuranceRecord',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.SUBSCRIBER_STATISTICS_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.SUBSCRIBER_STATISTICS_EXPLAIN,title:'Explain subscriber statistics',contextKey:'subscriberStatistics',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.SUBSCRIBER_RECORD_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.SUBSCRIBER_RECORD_EXPLAIN,title:'Explain subscriber record',contextKey:'subscriberRecord',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.SUPPORT_STATISTICS_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.SUPPORT_STATISTICS_EXPLAIN,title:'Explain support statistics',contextKey:'supportStatistics',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.HEALTH_NEWS_STATISTICS_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.HEALTH_NEWS_STATISTICS_EXPLAIN,title:'Explain news statistics',contextKey:'healthNewsStatistics',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.DASHBOARD_EXPLAIN]: Object.freeze({
    id: COPILOT_ACTION_IDS.DASHBOARD_EXPLAIN,
    title: 'Explain this dashboard',
    contextKey: 'dashboard',
    kind: 'explanation',
    mode: 'capability-ladder',
    authority: 'scoped-read-projection',
  }),
  [COPILOT_ACTION_IDS.ORGANIZATION_EXPLAIN_READINESS]: Object.freeze({
    id: COPILOT_ACTION_IDS.ORGANIZATION_EXPLAIN_READINESS,
    title: 'Explain readiness',
    contextKey: 'organization',
    kind: 'explanation',
    mode: 'capability-ladder',
    authority: 'scoped-read-projection',
  }),
  [COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION]: Object.freeze({
    id: COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION,
    title: 'Explain next action',
    contextKey: 'emergency',
    kind: 'explanation',
    mode: 'capability-ladder',
    authority: 'backend-derived-read-only-evidence',
  }),
  [COPILOT_ACTION_IDS.SUPPORT_TICKET_GUIDANCE]: Object.freeze({
    id: COPILOT_ACTION_IDS.SUPPORT_TICKET_GUIDANCE,
    title: 'Review support request',
    contextKey: 'supportTicket',
    kind: 'explanation',
    mode: 'capability-ladder',
    authority: 'scoped-read-projection',
  }),
  [COPILOT_ACTION_IDS.QUICK_SEARCH_ASK]: Object.freeze({
    id: COPILOT_ACTION_IDS.QUICK_SEARCH_ASK,
    title: 'Review visible search results',
    contextKey: 'quickSearch',
    kind: 'explanation',
    mode: 'capability-ladder',
    authority: 'scoped-read-projection',
  }),
  [COPILOT_ACTION_IDS.HEALTH_NEWS_GUIDANCE]: Object.freeze({
    id: COPILOT_ACTION_IDS.HEALTH_NEWS_GUIDANCE,
    title: 'Review article metadata',
    contextKey: 'healthNews',
    kind: 'explanation',
    mode: 'capability-ladder',
    authority: 'backend-derived-read-only-evidence',
  }),
  [COPILOT_ACTION_IDS.HOSPITAL_STATISTICS_EXPLAIN]: Object.freeze({
    id: COPILOT_ACTION_IDS.HOSPITAL_STATISTICS_EXPLAIN,
    title: 'Explain these numbers',
    contextKey: 'hospitalStatistics',
    kind: 'explanation',
    mode: 'capability-ladder',
    authority: 'scoped-read-projection',
  }),
  [COPILOT_ACTION_IDS.PRICING_STATISTICS_EXPLAIN]: Object.freeze({
    id: COPILOT_ACTION_IDS.PRICING_STATISTICS_EXPLAIN, title: 'Explain these numbers', contextKey: 'pricingStatistics',
    kind: 'explanation', mode: 'capability-ladder', authority: 'scoped-read-projection',
  }),
  [COPILOT_ACTION_IDS.PRICING_RULE_EXPLAIN]: Object.freeze({
    id: COPILOT_ACTION_IDS.PRICING_RULE_EXPLAIN, title: 'Explain this price', contextKey: 'pricingRule',
    kind: 'explanation', mode: 'capability-ladder', authority: 'scoped-read-projection',
  }),
  [COPILOT_ACTION_IDS.FLEET_STATISTICS_EXPLAIN]: Object.freeze({
    id: COPILOT_ACTION_IDS.FLEET_STATISTICS_EXPLAIN, title: 'Explain these numbers', contextKey: 'fleetStatistics',
    kind: 'explanation', mode: 'capability-ladder', authority: 'scoped-read-projection',
  }),
  [COPILOT_ACTION_IDS.FLEET_READINESS_EXPLAIN]: Object.freeze({
    id: COPILOT_ACTION_IDS.FLEET_READINESS_EXPLAIN, title: 'Explain readiness', contextKey: 'fleetReadiness',
    kind: 'explanation', mode: 'capability-ladder', authority: 'scoped-read-projection',
  }),
  [COPILOT_ACTION_IDS.FLEET_UNIT_EXPLAIN]: Object.freeze({
    id:COPILOT_ACTION_IDS.FLEET_UNIT_EXPLAIN,title:'Explain this unit',contextKey:'fleetUnit',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection',
  }),
  [COPILOT_ACTION_IDS.VISIT_STATISTICS_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.VISIT_STATISTICS_EXPLAIN,title:'Explain these numbers',contextKey:'visitStatistics',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.VISIT_RECORD_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.VISIT_RECORD_EXPLAIN,title:'Explain visit lifecycle',contextKey:'visitRecord',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.STAFF_STATISTICS_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.STAFF_STATISTICS_EXPLAIN,title:'Explain these numbers',contextKey:'staffStatistics',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.STAFF_RECORD_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.STAFF_RECORD_EXPLAIN,title:'Explain staff status',contextKey:'staffRecord',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.APPROVAL_STATISTICS_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.APPROVAL_STATISTICS_EXPLAIN,title:'Explain these numbers',contextKey:'approvalStatistics',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.APPROVAL_RECORD_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.APPROVAL_RECORD_EXPLAIN,title:'Explain review status',contextKey:'approvalRecord',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.USERS_STATISTICS_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.USERS_STATISTICS_EXPLAIN,title:'Explain these numbers',contextKey:'usersStatistics',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
  [COPILOT_ACTION_IDS.USERS_RECORD_EXPLAIN]: Object.freeze({id:COPILOT_ACTION_IDS.USERS_RECORD_EXPLAIN,title:'Explain user access',contextKey:'usersRecord',kind:'explanation',mode:'capability-ladder',authority:'scoped-read-projection'}),
});

export const getCopilotAction = (actionId) => COPILOT_ACTION_REGISTRY[actionId] || null;

export const isCopilotActionAllowed = (actionId) => Boolean(getCopilotAction(actionId));
