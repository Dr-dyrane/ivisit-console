import * as adapter from './finalDomainRequests';
import { createHealthNewsGuidanceRequest, createSupportTicketGuidanceRequest } from './routeRequests';
import { createLocalCopilotProposal } from './services/consoleCopilotProposalService';
import { validateCopilotRequest } from './model/copilotContracts';
import { canReachRoute } from '../../config/mobileRouteActions';

const secret = 'NEVER_EXPOSE_PRIVATE';
const record = { id:secret, user_id:secret, name:secret, email:secret, patient_name:secret, address:secret, latitude:secret, message:secret, title:secret, source:secret, status:'active' };
const proposal = request => createLocalCopilotProposal(request);
const evidence = request => Object.fromEntries(proposal(request).evidence.map(({label,value})=>[label,value]));

describe('Final domain Copilot local read-only evidence',()=>{
  test.each([
    adapter.createMapStatisticsRequest({lens:{requests:0,hospitals:'Hidden',ambulances:'N/A',radiusKm:20},routeCount:0}),
    adapter.createMapRecordRequest({marker:{type:'emergency',data:{...record,priority:'critical'}}}),
    adapter.createAnalyticsStatisticsRequest({stats:{totalEmergencies:4},sourceReadiness:{requests:true}}),
    adapter.createFinanceStatisticsRequest({type:'payments',analytics:{total:3}}),
    adapter.createWalletRecordRequest({record:{...record,status:'completed'}}),
    adapter.createWalletRecordRequest({record:{...record,transaction_type:'debit'},kind:'ledger'}),
    adapter.createFinanceStatisticsRequest({type:'insurance',analytics:{total:1}}),
    adapter.createInsuranceRecordRequest({policy:record}),
    adapter.createFinanceStatisticsRequest({type:'subscription',analytics:{total:1}}),
    adapter.createSubscriberRecordRequest({subscriber:record}),
    adapter.createSupportStatisticsRequest({stats:{total:0,exactCounts:true}}),
    adapter.createNewsStatisticsRequest({analytics:{total:0}}),
    createHealthNewsGuidanceRequest({article:record,relatedEntries:[{...record,id:'another'}]}),
    createSupportTicketGuidanceRequest({ticket:{...record,subject:secret,category:'billing'}})
  ])('is read only and excludes private content (%j)', request=>{
    expect(proposal(request)).toMatchObject({proposalOnly:true,suggestedActions:[]});
    expect(JSON.stringify(request)).not.toContain(secret);
    expect(JSON.stringify(proposal(request))).not.toContain(secret);
    const key=Object.keys(request.context)[0];
    expect(()=>validateCopilotRequest({...request,context:{[key]:{...request.context[key],suggestedActions:[]}}})).toThrow();
  });
  it('represents hidden, missing, denied, and refreshing evidence without invented counts',()=>{
    expect(evidence(adapter.createMapStatisticsRequest({lens:{requests:0,hospitals:'Hidden',ambulances:'N/A',radiusKm:' '}}))).toMatchObject({'Requests shown':0,'Hospitals shown':'Hidden','Units shown':'N/A','Radius (km)':'Unavailable'});
    expect(evidence(adapter.createAnalyticsStatisticsRequest({stats:{totalEmergencies:50,totalHospitals:12,totalAmbulances:18},sourceReadiness:{requests:false,hospitals:true,ambulances:false}}))).toEqual({'Request coverage':'Unavailable','Facilities':12});
    expect(proposal(adapter.createAnalyticsStatisticsRequest({isFetching:true})).availability).toBe('unavailable');
    expect(proposal(adapter.createFinanceStatisticsRequest({type:'payments',blocked:true,analytics:{total:99}})).availability).toBe('unavailable');
    expect(proposal(adapter.createSupportStatisticsRequest({stats:{total:1,exactCounts:false}})).availability).toBe('unavailable');
  });
  it('separates ledger, payments, verification and subscriber evidence',()=>{
    expect(evidence(adapter.createWalletRecordRequest({record:{transaction_type:'credit',amount:'12.34'},kind:'ledger'}))).toEqual({'Recorded direction':'Credit','Amount recorded':'Yes'});
    expect(evidence(adapter.createInsuranceRecordRequest({policy:{status:'active',verified:false,end_date:'2026-03-10'},now:new Date('2026-03-01')}))).toEqual({'Recorded status':'Active','Verification':'Not verified','End date category':'Within 30 days'});
    expect(evidence(adapter.createSubscriberRecordRequest({subscriber:{type:'paid',status:'active',welcome_email_sent:false}}))).toEqual({'Recorded status':'Active','List type':'Paid','Welcome email':'Not recorded sent'});
  });
  it('rejects stale route, anonymous principals and role-denied route access',()=>{
    const request=adapter.createFinanceStatisticsRequest({type:'insurance',analytics:{total:1}});
    const allow=profile=>adapter.canOpenFinalDomainRequest({request,pathname:'/insurance',profile,canReach:canReachRoute});
    expect(allow({id:'test',role:'admin'})).toBe(true);
    expect(allow({id:'test',role:'viewer'})).toBe(false);
    expect(allow({role:'admin'})).toBe(false);
    expect(adapter.canOpenFinalDomainRequest({request,pathname:'/wallet',profile:{id:'test',role:'admin'},canReach:canReachRoute})).toBe(false);
  });
});
