import {createLocalCopilotProposal as propose} from '../services/consoleCopilotProposalService';
import {quietReadOnlyFinding as finding} from './quietReadOnlyFinding';
import {createStaffRecordRequest,createStaffStatisticsRequest,createApprovalRecordRequest,createApprovalStatisticsRequest} from '../staffApprovalEvidence';
import {createUsersRecordRequest,createUsersStatisticsRequest} from '../usersEvidence';
import {createFleetStatisticsRequest,createPricingRuleRequest,createPricingStatisticsRequest,createFleetReadinessRequest,createOrganizationReadinessRequest,createEmergencyNextActionRequest,createSupportTicketGuidanceRequest,createHealthNewsGuidanceRequest,createQuickSearchAskRequest,createFleetUnitRequest,createHospitalStatisticsRequest} from '../routeRequests';
import {createVisitRecordRequest,createVisitStatisticsRequest} from '../../../components/pages/visits/visitCopilot';
import {createMapStatisticsRequest,createMapRecordRequest,createAnalyticsStatisticsRequest,createFinanceStatisticsRequest,createInsuranceRecordRequest,createSubscriberRecordRequest,createWalletRecordRequest,createSupportStatisticsRequest,createNewsStatisticsRequest} from '../finalDomainRequests';

const stats={total:10,provider:3,org_admin:2,patient:4,verified:5,available:4,on_call:1,busy:2,off_duty:3,pending:2,approved:7,rejected:1,scheduled:1,inProgress:2,completed:3,cancelled:4,today:2,active:5,expired:1,expiringSoon:2,unsubscribed:1,newUsers:2,welcomeEmailsSent:3,paymentCount:5,needsReview:2,recent:3,byCategory:{transactions:5},statsAvailable:true,published:8,open:3,resolved:5,urgent:2,exactCounts:true};
const cases=[
 [createUsersRecordRequest({role:'provider',verified:false,onboarding:'complete',canEdit:true}),'Provider role.'],
 [createUsersStatisticsRequest({stats}),'10 users in scope.'],
 [createStaffRecordRequest({status:'On call'}),'Reported: On call.'],
 [createStaffStatisticsRequest({stats}),'4 reported available.'],
 [createApprovalRecordRequest({queueType:'providers',status:'Pending review'}),'Provider: pending review.'],
 [createApprovalStatisticsRequest({queueType:'organizations',stats}),'2 pending review.'],
 [createPricingRuleRequest({name:'Care level',amount:'$30.00 / night',family:'Room rate',type:'ICU',scope:'Facility A',globalRule:false}),'$30.00 / night recorded.'],
 [createPricingStatisticsRequest({facet:'all',facetLabel:'All',data:{counts:{all:10},scopeRows:[{label:'Facility price',value:8}],familyRows:[{label:'Care services',value:2}],showRecent:true,recent:1}}),'10 matching price rules.'],
 [createFleetStatisticsRequest({values:{total:10,available:3,busy:5,onRoute:2,returning:1,maintenance:0,offline:1,pendingApproval:0}}),'3 reported available.'],
 [createVisitStatisticsRequest({viewMode:'scheduled',stats}),'10 matching appointments.'],
 [createInsuranceRecordRequest({policy:{status:'active',verified:true,end_date:'2030-01-01'},now:new Date('2027-01-01')}),'Beyond 30 days.'],
 [createFinanceStatisticsRequest({type:'insurance',analytics:stats}),'10 matching policies.'],
 [createSubscriberRecordRequest({subscriber:{status:'active',type:'paid',welcome_email_sent:false}}),'Active subscriber.'],
 [createFinanceStatisticsRequest({type:'subscription',analytics:stats}),'10 subscribers.'],
 [createWalletRecordRequest({record:{status:'completed',payment_method:'card'}}),'Recorded payment: completed.'],
 [createWalletRecordRequest({kind:'ledger',record:{transaction_type:'debit',amount:10}}),'Recorded debit.'],
 [createFinanceStatisticsRequest({type:'payments',analytics:stats}),'2 marked for review.'],
 [createSupportStatisticsRequest({stats}),'2 urgent support requests.'],
 [createNewsStatisticsRequest({analytics:stats}),'8 published articles.'],
 [createMapStatisticsRequest({lens:{requests:1,hospitals:2,ambulances:3,radiusKm:4},routeCount:0}),'1 request shown.'],
 [createAnalyticsStatisticsRequest({stats:{totalEmergencies:3,completedEmergencies:2,responseSampleSize:1,totalHospitals:3},sourceReadiness:{requests:true,hospitals:true},requestSample:{complete:false}}),'3 requests.'],
];
test.each(cases)('recognized real projection %p stays read-only and meaningful',(request,title)=>{
 const p=propose(request),f=finding(p);
 expect(f).toMatchObject({title,closeLabel:'Done',detailLabel:'Supporting evidence'});
 expect(p.proposalOnly).toBe(true);expect(p.suggestedActions).toEqual([]);
 expect(f.ready).toBeUndefined(); // counts and recorded statuses are never readiness.
});
test('unknown, unavailable, inconsistent, duplicate, critical, rich and executable evidence keeps original UI',()=>{
 const p=propose(createUsersRecordRequest({role:'admin',verified:true,onboarding:'complete'}));
 expect(finding({...p,evidence:p.evidence.slice(0,-1)})).toBeNull();
 expect(finding({...p,evidence:[...p.evidence,p.evidence[0]]})).toBeNull();
 expect(finding({...p,evidence:p.evidence.map((e,i)=>i===0?{...e,status:'critical'}:e)})).toBeNull();
 expect(finding({...p,evidence:p.evidence.map((e,i)=>i===0?{...e,description:'Additional information'}:e)})).toBeNull();
 expect(finding({...p,evidence:p.evidence.map((e,i)=>i===0?{...e,copyText:'Copy me'}:e)})).toBeNull();
 expect(finding({...p,proposalOnly:false})).toBeNull();
 expect(finding({...p,execution:{}})).toBeNull();
 expect(finding(propose(createUsersRecordRequest({role:'admin',verified:null,onboarding:'complete'})))).toBeNull();
 expect(finding(propose(createUsersStatisticsRequest({stats:{...stats,verified:11}})))).toBeNull();
 expect(finding(propose(createFinanceStatisticsRequest({type:'subscription',analytics:{...stats,statsAvailable:false}})))).toBeNull();
 expect(finding(propose(createNewsStatisticsRequest({analytics:stats,statsUnavailable:true})))).toBeNull();
 expect(finding(propose(createMapStatisticsRequest({lens:{requests:'Hidden',hospitals:2,ambulances:3,radiusKm:4},routeCount:0})))).toBeNull();
 expect(finding(propose(createApprovalRecordRequest({queueType:'providers',status:'Rejected'})))).toBeNull();
 expect(finding(propose(createWalletRecordRequest({record:{status:'active',payment_method:'card'}})))).toBeNull();
});
test('richer and command-bearing workflows remain unchanged; existing fleet compact projector preserved',()=>{
 for(const request of [
   createVisitRecordRequest({source:'scheduled_visit',status:'Scheduled',careMode:'In person',capabilities:[{enabled:true,label:'Complete visit'}]}),
   createMapRecordRequest({marker:{type:'emergency',data:{status:'accepted',priority:'critical'}}}),
   createFleetUnitRequest({name:'A01',readiness:'ready'}),
   createSupportTicketGuidanceRequest({ticket:{status:'open',priority:'urgent',category:'general'}}),
   createHealthNewsGuidanceRequest({article:{published:true,source:'Known'}}),
   createQuickSearchAskRequest({query:'Test',resultGroups:[{category:'Hospitals',items:[{title:'Northside'}]}]}),
   createOrganizationReadinessRequest({organization:{name:'Northside',verification_status:'pending'}}),
   createEmergencyNextActionRequest({heading:'Request',statusLabel:'Pending',primaryAction:{label:'Review',available:true}}),
 ])expect(finding(propose(request))).toBeNull();
 const ready={ready:true,status_ready:true,staffed:true,responder_eligible:true,organization_ready:true,facility_ready:true,organization_match:true,located:true,telemetry_fresh:true,type_supported:true,no_conflicting_call:true};
 expect(finding(propose(createFleetReadinessRequest({unitLabel:'A01',readiness:ready})))).toEqual({title:'A01 passed its checks.',reason:'A matching request is still required.',ready:true});
});
