import {
  createDashboardExplainRequest,
  createEmergencyNextActionRequest,
  createOrganizationReadinessRequest,
  formatPaymentEvidence,
} from './routeRequests';

describe('Copilot route evidence presentation', () => {
  it('humanizes payment method and terminal status tokens without changing the amount', () => {
    expect(formatPaymentEvidence('CASH_PAYMENT \u00b7 160.00 USD \u00b7 completed'))
      .toBe('Cash Payment \u00b7 160.00 USD \u00b7 Completed');
  });

  it('does not mark read-only details as an attention state', () => {
    const request = createEmergencyNextActionRequest({
      heading: 'Request REQ-514070',
      statusLabel: 'Completed',
      primaryAction: { kind: 'details', label: 'Details', available: true },
      arrivalConfirmation: 'Confirmed 3:46 PM',
      paymentValue: 'CASH_PAYMENT \u00b7 160.00 USD \u00b7 completed',
      responderValue: 'Demo Driver 2 \u00b7 ETA pending',
    });

    expect(request.context.emergency.evidence).toEqual(expect.arrayContaining([
      expect.objectContaining({
        label: 'Next available action',
        value: 'Details',
        status: 'neutral',
      }),
      expect.objectContaining({
        label: 'Payment',
        value: 'Cash Payment \u00b7 160.00 USD \u00b7 Completed',
      }),
    ]));
  });

  it('prepares role-scoped Today workflows across the P1-P3 ladder', () => {
    const admin = createDashboardExplainRequest({
      today: { headline: 'Today' },
      live: true,
      roleKind: 'admin',
    });
    const provider = createDashboardExplainRequest({
      today: { headline: 'Today' },
      live: true,
      roleKind: 'provider',
    });

    expect(admin.context.dashboard.suggestedActions.map((action) => action.label))
      .toEqual(expect.arrayContaining([
        'Review requests',
        'Review approvals',
        'Review organizations',
        'Review facilities',
        'Manage providers',
        'Prepare schedules',
      ]));
    expect(provider.context.dashboard.suggestedActions.map((action) => action.label))
      .toEqual(['Review requests', 'Open live map']);
    admin.context.dashboard.suggestedActions.forEach((action) => {
      expect(action.stages).toEqual(['prepare', 'confirm', 'execute']);
      expect(action.requiresConfirmation).toBe(true);
    });
  });

  it('guides organization onboarding and emergency operations through canonical workflows', () => {
    const organization = createOrganizationReadinessRequest({
      organization: { name: 'Care Group', verification_status: 'pending' },
      verificationLabel: 'Pending',
    });
    const emergency = createEmergencyNextActionRequest({
      heading: 'Request REQ-1',
      statusLabel: 'Active',
      primaryAction: { kind: 'details', label: 'Details', available: true },
      canOpenFinance: true,
      serviceType: 'ambulance',
      paymentStatus: 'failed',
    });

    expect(organization.context.organization.suggestedActions.map((action) => action.label))
      .toEqual(['Review verification', 'Review facilities', 'Manage providers', 'Prepare schedules']);
    expect(emergency.context.emergency.suggestedActions.map((action) => action.label))
      .toEqual(['Open request workspace', 'Open live map', 'Open Finance']);
  });

  it('keeps finance out of emergency guidance without finance-route authority', () => {
    const emergency = createEmergencyNextActionRequest({
      heading: 'Request REQ-2',
      statusLabel: 'Active',
      serviceType: 'ambulance',
      primaryAction: { kind: 'details', label: 'Details', available: true },
    });

    expect(emergency.context.emergency.suggestedActions.map((action) => action.label))
      .toEqual(['Open request workspace', 'Open live map']);
  });
});

test('Hospital Statistics Copilot preserves exact scoped totals, unknowns, and read-only authority',()=>{
  const {createHospitalStatisticsRequest}=require('./routeRequests');
  const {createLocalCopilotProposal}=require('./services/consoleCopilotProposalService');
  const {validateCopilotRequest}=require('./model/copilotContracts');
  const {getHospitalMobileStats}=require('../../components/mobile/hospitals/hospitalMobileStatsModel');
  const model=getHospitalMobileStats({exactCounts:true,total:12,available:7,busy:2,full:1,verified:8},[
    {available_beds:4,ambulances_count:0},{available_beds:null,ambulances_count:null}
  ]);
  const request=createHospitalStatisticsRequest({model});
  const proposal=createLocalCopilotProposal(request);
  expect(proposal).toMatchObject({proposalOnly:true,suggestedActions:[],source:'local-deterministic'});
  expect(proposal.evidence).toEqual(expect.arrayContaining([
    expect.objectContaining({label:'Matching hospitals',value:'12'}),
    expect.objectContaining({label:'Available beds · current page',value:'4',description:'1 of 2 reporting'}),
    expect.objectContaining({label:'Reported ambulances · current page',value:'0',description:'1 of 2 reporting'}),
  ]));
  expect(proposal.summary).toBe('7 of 12 matching hospitals report availability; check the others before routing patients. Confirm the required room type before routing. No ambulances reported on this page.');
  expect(()=>validateCopilotRequest({...request,context:{hospitalStatistics:{...request.context.hospitalStatistics,suggestedActions:[]}}})).toThrow();
  expect(createLocalCopilotProposal(createHospitalStatisticsRequest({model,unavailable:true})).availability).toBe('unavailable');
  const unknown=createLocalCopilotProposal(createHospitalStatisticsRequest({model:getHospitalMobileStats({exactCounts:false},[])}));
  expect(unknown.evidence[0].value).toBe('Not reported');
});

describe('contextual hospital administrator guidance', () => {
  const profile={role:'org_admin',organization_id:'org-1',organization_scope:{state:'ready',organizationId:'org-1',facilityIds:['hospital-1']}};
  const request=(overrides={})=>createDashboardExplainRequest({roleKind:'org_admin',profile,live:true,...overrides});
  it('prioritizes exact hospital workflows on an ordinary day, and requests when urgent',()=>{
    expect(request().context.dashboard.suggestedActions.slice(0,3).map(a=>a.id)).toEqual(['manage.beds','manage.hospital_pricing','manage.hospital_fleet']);
    expect(request({glanceItems:[{label:'Requests',value:'1 to review',tone:'danger'}]}).context.dashboard.suggestedActions[0].id).toBe('review.requests');
    const {createLocalCopilotProposal}=require('./services/consoleCopilotProposalService');
    expect(createLocalCopilotProposal(request()).suggestedActions[0].command.id).toBe('workflow.open_hospital_beds');
  });
  it.each([{live:false},{profile:null},{profile:{...profile,organization_id:'wrong'}},{roleKind:'provider'},{profile:{...profile,role:'viewer'}}])('never offers hospital management without current scoped authority (%o)',override=>{
    expect(request(override).context.dashboard.suggestedActions.map(a=>a.id)).not.toContain('manage.beds');
  });
});

test('statistics recommends only authorized navigation, prioritizing the reported gap',()=>{
  const {createHospitalStatisticsRequest}=require('./routeRequests');
  const {createLocalCopilotProposal}=require('./services/consoleCopilotProposalService');
  const {getHospitalMobileStats}=require('../../components/mobile/hospitals/hospitalMobileStatsModel');
  const profile={role:'org_admin',organization_id:'o',organization_scope:{state:'ready',organizationId:'o',facilityIds:['h']}};
  const model=getHospitalMobileStats({exactCounts:true,total:1,available:1,busy:0,full:0,verified:1},[{available_beds:4,ambulances_count:0}]);
  const req=createHospitalStatisticsRequest({profile,model});
  expect(createLocalCopilotProposal(req).suggestedActions.map(a=>a.id)).toEqual(['manage.hospital_fleet','manage.beds']);
  expect(createLocalCopilotProposal(createHospitalStatisticsRequest({profile,model,unavailable:true})).suggestedActions).toEqual([]);
  expect(createLocalCopilotProposal(createHospitalStatisticsRequest({profile:{...profile,role:'viewer'},model})).suggestedActions).toEqual([]);
});

test('bed Copilot offers the specific request, not irrelevant finance or map shortcuts', () => {
  const {createLocalCopilotProposal}=require('./services/consoleCopilotProposalService');
  const requestId='00000000-1111-4000-8000-000000000007';
  const proposal=createLocalCopilotProposal(createEmergencyNextActionRequest({
    requestId, serviceType:'bed', paymentStatus:'completed', canOpenFinance:true,
    statusLabel:'Ready to accept', primaryAction:{kind:'dispatch',label:'Accept bed',available:true}
  }));
  expect(proposal.summary).toContain('requested room type');
  expect(proposal.suggestedActions).toHaveLength(1);
  expect(proposal.suggestedActions[0].command).toEqual({id:'workflow.open_request_detail',requestId});
});

test('ambulance guidance distinguishes responder offer from confirmed acceptance', () => {
  const {createLocalCopilotProposal}=require('./services/consoleCopilotProposalService');
  const proposal=createLocalCopilotProposal(createEmergencyNextActionRequest({
    serviceType:'ambulance', statusLabel:'Ready to dispatch',
    primaryAction:{kind:'dispatch',label:'Dispatch',available:true}
  }));
  expect(proposal.summary).toContain('does not confirm acceptance');
  expect(proposal.suggestedActions.map(a=>a.id)).toContain('emergency.map');
});

test.each([
  ['Awaiting arrival','The responder will confirm arrival.'],
  ['Awaiting patient confirmation','The patient must confirm arrival before completion.'],
  ['Complete ride','The assigned responder will complete the ride.'],
])('copilot preserves the authorized ambulance milestone %s', (label,detail) => {
  const {createLocalCopilotProposal}=require('./services/consoleCopilotProposalService');
  const proposal=createLocalCopilotProposal(createEmergencyNextActionRequest({
    serviceType:'ambulance',statusLabel:'Arrived',primaryAction:{kind:'details',label:'Details',available:true},
    nextMilestone:{label,detail}
  }));
  expect(proposal.summary).toBe(detail);
  expect(proposal.evidence.find(item=>item.label==='Next milestone')).toEqual(expect.objectContaining({value:label,description:detail}));
  expect(proposal.suggestedActions.every(action=>action.command.id.startsWith('workflow.open_'))).toBe(true);
});

test('organization readiness proposal binds every command to the selected exact organization, and invalid identity cannot broaden',()=>{
 const org='12345678-1234-4234-a234-123456789abc';
 const create=id=>createOrganizationReadinessRequest({organization:{id,name:'North',verification_status:'pending'}});
 expect(create(org).context.organization.suggestedActions.map(a=>a.command.organizationId)).toEqual([org,org,org,org]);
 expect(create('not-a-uuid').context.organization.suggestedActions.every(a=>a.availability==='unavailable'&&!a.command)).toBe(true);
});
