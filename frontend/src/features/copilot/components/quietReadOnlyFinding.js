import {COPILOT_ACTION_IDS as IDs,validateCopilotProposal} from '../model/copilotContracts';
// This presentation is only for the exact, already-scoped fleet readiness
// projection. Missing, conflicting or richer evidence uses the original
// renderer; this component cannot grant authority or infer readiness.
const blockers=Object.freeze({
  'Reported availability':'The unit is not available.',
  'Active staffing':'No active responder is linked.',
  'Responder eligibility':'Responder eligibility has not passed.',
  'Organization readiness':'Organization readiness has not passed.',
  'Facility readiness':'Facility readiness has not passed.',
  'Organization matches':'The organization does not match.',
  'Location':'The unit location is missing.',
  'Telemetry freshness':'Driver location is stale.',
  'Supported type':'The unit type is unsupported.',
  'No conflicting run':'There is a conflicting run.',
});

export function quietFleetFinding(proposal){
  if(proposal?.actionId!==IDs.FLEET_READINESS_EXPLAIN||
    proposal.availability!=='available'||proposal.proposalOnly!==true||
    proposal.suggestedActions?.length!==0||typeof proposal.title!=='string'||!proposal.title||
    !Array.isArray(proposal.evidence)||proposal.evidence.length!==Object.keys(blockers).length+1)return null;
  const byLabel=new Map(proposal.evidence.map(item=>[item.label,item]));
  if(byLabel.size!==proposal.evidence.length||proposal.evidence.some(item=>item.description||item.copyText))return null;
  const checks=Object.keys(blockers).map(label=>byLabel.get(label));
  if(checks.some(item=>!item||!((item.value==='Passed'&&item.status==='ready')||(item.value==='Not passed'&&item.status==='attention'))))return null;
  const failed=checks.filter(item=>item.value==='Not passed');
  const ready=failed.length===0;
  const status=byLabel.get('Dispatch readiness');
  if(status?.value!==(ready?'Ready':'Not ready')||status.status!==(ready?'ready':'attention'))return null;
  return {
    title:ready?proposal.title+' passed its checks.':proposal.title+' is not ready.',
    reason:ready?'A matching request is still required.':failed.length===1?blockers[failed[0].label]:failed.length+' checks did not pass.',
    ready,
  };
}


// A presentation-only allowlist of existing route-owned evidence schemas.
// Nothing here reads records, prepares commands, or infers readiness.
const oneOf=(...values)=>value=>values.includes(value);
const count=value=>/^(0|[1-9]\d*)$/.test(String(value))&&Number.isSafeInteger(Number(value));
const text=value=>typeof value==='string'&&value.trim()===value&&value.length>0&&value.length<=100&&!/^(unknown|not reported|unavailable|not set|not recorded|not established|not confirmed|—)$/i.test(value);
const counts=(...labels)=>Object.fromEntries(labels.map(label=>[label,count]));
const plural=(n,word,pluralWord=word+'s')=>n+' '+(Number(n)===1?word:pluralWord);
const result=(title,reason)=>({title,reason});
const stat=(heading,fields,project,optional={})=>({heading,fields,optional,project});
const record=(heading,fields,project)=>stat(heading,fields,project);
const approvalQueue=oneOf('Provider','Facility');
const insuranceStatus=oneOf('Active','Pending','Inactive','Expired','Cancelled','Canceled');
const subscriberStatus=oneOf('Active','Pending','Inactive','Expired','Cancelled','Unsubscribed');
const paymentStatus=oneOf('Pending','Completed','Failed','Declined','Refunded','Processing','Paid','Cancelled','Canceled');
const role=oneOf('Platform admin','Organization admin','Provider','Patient','Sponsor','Viewer','Dispatcher');
const access=oneOf('Authorized fields only','Read only');
const rules={
  [IDs.USERS_RECORD_EXPLAIN]:record('User access',{'Role':role,'Identity verification':oneOf('Verified','Unverified'),'Onboarding':oneOf('Pending','Complete','Skipped'),'Profile editing':access},v=>result(v.Role+' role.','Identity: '+v['Identity verification'].toLowerCase()+'. Verification does not grant access.')),
  [IDs.USERS_STATISTICS_EXPLAIN]:stat('User statistics',counts('Users','Providers','Organization admins','Patients','Verified'),v=>result(plural(v.Users,'user')+' in scope.','Directory counts are not account activity.')),
  [IDs.STAFF_RECORD_EXPLAIN]:record('Staff status',{'Reported status':oneOf('Available','On call','Busy','Away','Invited','Unavailable for assignment'),'Profile editing':access,'Schedule access':oneOf('Available','Unavailable')},v=>result('Reported: '+v['Reported status']+'.','Schedule access: '+v['Schedule access'].toLowerCase()+'.')),
  [IDs.STAFF_STATISTICS_EXPLAIN]:stat('Staff statistics',counts('Staff in scope','Available','On call','Busy','Off duty'),v=>result(v.Available+' reported available.','Of '+v['Staff in scope']+' staff in scope; not a staffed schedule.')),
  [IDs.APPROVAL_RECORD_EXPLAIN]:record('Review status',{'Review queue':approvalQueue,'Recorded status':oneOf('Pending review','Approved','Verified','Rejected'),'Review authority':oneOf('Review using the available actions','Read only')},v=>v['Review queue']==='Provider'&&!['Pending review','Approved'].includes(v['Recorded status'])?null:result(v['Review queue']+': '+v['Recorded status'].toLowerCase()+'.','Only authorized reviewers can decide.')),
  [IDs.APPROVAL_STATISTICS_EXPLAIN]:stat('Approval statistics',{'Review queue':oneOf('Providers','Facilities'),...counts('Applications in scope','Pending review','Approved')},v=>(v['Review queue']==='Facilities'&&v.Rejected===undefined||v['Review queue']==='Providers'&&v.Rejected!==undefined)?null:result(v['Pending review']+' pending review.',v['Review queue']+' queue · '+v['Applications in scope']+' in scope.'),counts('Rejected')),
  [IDs.PRICING_RULE_EXPLAIN]:record(null,{'Recorded price':value=>typeof value==='string'&&/^[^\d\s]+\s*\d[\d,.]*(?: \/ night)?$/.test(value),'Price source':oneOf('Facility price','Platform fallback'),'Applies to':text,Family:oneOf('Room rate','Care service'),Type:text},v=>result(v['Recorded price']+' recorded.',v['Price source']+' · not a patient quote.')),
  [IDs.PRICING_STATISTICS_EXPLAIN]:stat('Pricing statistics',{'Selected filter':oneOf('All','Care services','Room rates','Platform fallback','Facility prices'),...counts('Matching price rules')},v=>result(plural(v['Matching price rules'],'matching price rule')+'.',v['Selected filter']+' · current price scope.'),counts('Care services','Room rates','Platform fallback','Facility price','Updated recently')),
  [IDs.FLEET_STATISTICS_EXPLAIN]:stat('Fleet statistics',counts('Matching fleet','Available','Active','En route','Returning','Service','Offline','Pending'),v=>result(v.Available+' reported available.','Of '+v['Matching fleet']+' units; not dispatch readiness.')),
  [IDs.VISIT_STATISTICS_EXPLAIN]:stat('Visit statistics',{'Visit source':oneOf('Appointments','Visit history'),...counts('Matching records','Scheduled','Active','Completed','Today')},v=>v['Visit source']==='Appointments'?(v['Cancelled or missed']!==undefined&&v.Cancelled===undefined?result(plural(v['Matching records'],'matching appointment')+'.','Current visit filters only.'):null):(v.Cancelled!==undefined&&v['Cancelled or missed']===undefined?result(plural(v['Matching records'],'matching record')+'.','Visit history · current filters only.'):null),counts('Cancelled or missed','Cancelled','No-show (included above)')),
  [IDs.INSURANCE_RECORD_EXPLAIN]:record('Policy record',{'Recorded status':insuranceStatus,Verification:oneOf('Verified','Not verified'),'End date category':oneOf('Past end date','Within 30 days','Beyond 30 days')},v=>result(v['End date category']+'.','Recorded '+v['Recorded status'].toLowerCase()+' · not proof of coverage.')),
  [IDs.INSURANCE_STATISTICS_EXPLAIN]:stat('Policy statistics',{...counts('Matching policies','Active','Pending','Expired','Expiring soon','Verified'),'Distribution coverage':oneOf('Visible page only')},v=>result(plural(v['Matching policies'],'matching policy','matching policies')+'.','Distribution is visible page only; coverage not assured.')),
  [IDs.SUBSCRIBER_RECORD_EXPLAIN]:record('Subscriber record',{'Recorded status':subscriberStatus,'List type':oneOf('Free','Paid'),'Welcome email':oneOf('Recorded sent','Not recorded sent')},v=>result(v['Recorded status']+' subscriber.','List type does not establish entitlement or consent.')),
  [IDs.SUBSCRIBER_STATISTICS_EXPLAIN]:stat('Subscriber statistics',{...counts('Subscribers','Active','Pending','Unsubscribed','New subscribers','Welcome emails sent'),Coverage:oneOf('Current filtered subscriber scope','Loaded rows only; exact statistics unavailable')},v=>v.Coverage==='Current filtered subscriber scope'?result(plural(v.Subscribers,'subscriber')+'.','Current filtered subscriber scope.'):null),
  [IDs.WALLET_STATISTICS_EXPLAIN]:stat('Payment statistics',{...counts('Loaded activity','Loaded patient payments','Completed payments','Needs review','Last 30 days','Loaded ledger transactions'),Coverage:oneOf('Loaded payment and transaction records only')},v=>result(v['Needs review']+' marked for review.','Loaded records only; payment and ledger activity differ.')),
  [IDs.SUPPORT_STATISTICS_EXPLAIN]:stat('Support statistics',counts('Matching requests','Open','In progress','Resolved','Urgent'),v=>result(plural(v.Urgent,'urgent support request')+'.','Of '+v['Matching requests']+' matching requests.')),
  [IDs.HEALTH_NEWS_STATISTICS_EXPLAIN]:stat('News statistics',{...counts('Articles','Published','Recent'),Coverage:oneOf('Loaded rows only','Matching published articles')},v=>v.Coverage==='Matching published articles'?result(plural(v.Published,'published article')+'.','Publication does not validate medical content.'):null),
  [IDs.MAP_STATISTICS_EXPLAIN]:stat('Map area',{...counts('Requests shown','Hospitals shown','Units shown','Radius (km)'),'Route preview':oneOf('Shown','Not shown')},v=>result(plural(v['Requests shown'],'request')+' shown.','Within the current map lens only.')),
  [IDs.ANALYTICS_STATISTICS_EXPLAIN]:stat('Statistics',{'Request coverage':oneOf('Matching requests','Latest loaded requests'),...counts('Requests','Completed','Timed requests')},v=>result(plural(v.Requests,'request')+'.',v['Request coverage']+' only.'),counts('Facilities','Fleet')),
};
// Ledger and payment records deliberately use different schemas. Neither is
// entitled to an approval, settlement, payout or retry command.
const walletRecord=proposal=>proposal.title==='Transaction record'
 ? record('Transaction record',{'Recorded direction':oneOf('Credit','Debit'),'Amount recorded':oneOf('Yes')},v=>result('Recorded '+v['Recorded direction'].toLowerCase()+'.','Read only · not payout or refund authority.'))
 : record('Payment record',{'Recorded status':paymentStatus,Method:oneOf('Cash','Card','Wallet','Insurance','Stripe','Bank transfer','Mobile money','Transfer')},v=>result('Recorded payment: '+v['Recorded status'].toLowerCase()+'.','This does not authorize settlement or refund.'));
// Compare only explicitly documented subset facets. Some stats use overlapping
// categories, so do not add them together or manufacture a remaining total.
const subsets={
 [IDs.USERS_STATISTICS_EXPLAIN]:['Users','Providers','Organization admins','Patients','Verified'],
 [IDs.STAFF_STATISTICS_EXPLAIN]:['Staff in scope','Available','On call','Busy','Off duty'],
 [IDs.APPROVAL_STATISTICS_EXPLAIN]:['Applications in scope','Pending review','Approved','Rejected'],
 [IDs.FLEET_STATISTICS_EXPLAIN]:['Matching fleet','Available','Active','En route','Returning','Service','Offline','Pending'],
 [IDs.VISIT_STATISTICS_EXPLAIN]:['Matching records','Scheduled','Active','Completed','Today','Cancelled','Cancelled or missed','No-show (included above)'],
 [IDs.SUPPORT_STATISTICS_EXPLAIN]:['Matching requests','Open','In progress','Resolved','Urgent'],
 [IDs.INSURANCE_STATISTICS_EXPLAIN]:['Matching policies','Active','Pending','Expired','Expiring soon','Verified'],
 [IDs.SUBSCRIBER_STATISTICS_EXPLAIN]:['Subscribers','Active','Pending','Unsubscribed','New subscribers','Welcome emails sent'],
 [IDs.WALLET_STATISTICS_EXPLAIN]:['Loaded activity','Loaded patient payments','Completed payments','Needs review','Last 30 days','Loaded ledger transactions'],
 [IDs.HEALTH_NEWS_STATISTICS_EXPLAIN]:['Articles','Published','Recent'],
 [IDs.ANALYTICS_STATISTICS_EXPLAIN]:['Requests','Completed','Timed requests'],
};
const validateValues=(proposal,rule)=>{
  if(rule.heading!==null&&proposal.title!==rule.heading)return null;
  if(rule.heading===null&&!text(proposal.title))return null;
  const known={...rule.fields,...rule.optional},values=Object.create(null);
  if(!proposal.evidence.length)return null;
  for(const item of proposal.evidence){
    if(!Object.hasOwn(known,item.label)||Object.hasOwn(values,item.label)||item.description||item.copyText||!['neutral',undefined].includes(item.status)||!known[item.label](item.value))return null;
    values[item.label]=item.value;
  }
  if(Object.keys(rule.fields).some(label=>!Object.hasOwn(values,label)))return null;
  const [total,...parts]=subsets[proposal.actionId]||[];
  if(total&&parts.some(label=>Object.hasOwn(values,label)&&Number(values[label])>Number(values[total])))return null;
  if(proposal.actionId===IDs.FLEET_STATISTICS_EXPLAIN&&Number(values['En route'])>Number(values.Active))return null;
  return values;
};
export function quietReadOnlyFinding(input){
  let proposal;
  try{proposal=validateCopilotProposal(input);}catch{return null;}
  if(proposal.availability!=='available'||proposal.proposalOnly!==true||proposal.kind!=='explanation'||proposal.suggestedActions.length!==0||proposal.execution!==undefined)return null;
  if(proposal.actionId===IDs.FLEET_READINESS_EXPLAIN)return quietFleetFinding(proposal);
  const rule=proposal.actionId===IDs.WALLET_RECORD_EXPLAIN?walletRecord(proposal):rules[proposal.actionId];
  if(!rule)return null;
  const values=validateValues(proposal,rule),finding=values&&rule.project(values);
  if(!finding)return null;
  return {...finding,eyebrow:proposal.title,detailLabel:'Supporting evidence',closeLabel:'Done'};
}
