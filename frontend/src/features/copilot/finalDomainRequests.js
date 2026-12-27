import { COPILOT_ACTION_IDS as IDs } from './model/copilotContracts';

// Only fixed evidence labels and bounded scalar values from the current route
// projection. No raw records, user-supplied text, identities or commands.
const heading = (actionId, key, title, evidence) => ({actionId, context:{[key]:{heading:title,evidence}}});
const fact = (label,value) => ({label,value: value ?? 'Unavailable'});
const count = (value) => value !== null && value !== undefined && (typeof value==='number'||typeof value==='string'&&value.trim()!=='') && Number.isSafeInteger(Number(value)) && Number(value)>=0 ? Number(value) : null;
const counts = (object, pairs) => pairs.map(([key,label])=>fact(label,count(object?.[key])));
const known = (value, allowed) => typeof value==='string' && allowed.includes(value) ? value.replace(/_/g,' ').replace(/^./,x=>x.toUpperCase()) : 'Unknown';
const boolean = (value, yes, no) => value===true?yes:value===false?no:'Unknown';
const state = (value) => value==='Hidden'||value==='N/A'?value:count(value);
const status = ['active','pending','inactive','expired','cancelled','canceled','completed','accepted','arrived','in_progress','available','dispatched','offline','on_duty','busy','maintenance','en_route','unavailable','failed','declined','refunded','processing','paid','approved','rejected','unsubscribed','open','resolved','closed','requested','scheduled'];
const unavailable = (actionId,key,title)=>heading(actionId,key,title,[]);

export const createMapStatisticsRequest = ({lens,routeCount,unavailable:blocked=false}={}) => blocked||!lens ? unavailable(IDs.MAP_STATISTICS_EXPLAIN,'mapStatistics','Map area') :
  heading(IDs.MAP_STATISTICS_EXPLAIN,'mapStatistics','Map area',[
    fact('Requests shown',state(lens.requests)),fact('Hospitals shown',state(lens.hospitals)),fact('Units shown',state(lens.ambulances)),
    fact('Radius (km)',count(lens.radiusKm)),fact('Route preview',count(routeCount)===null?'Unknown':routeCount>0?'Shown':'Not shown')
  ]);
export const createMapRecordRequest = ({marker}={}) => {
  const type=marker?.type, data=marker?.data;
  if (!data || !['emergency','ambulance','hospital'].includes(type))return null;
  return heading(IDs.MAP_RECORD_EXPLAIN,'mapRecord','Map record',[
    fact('Record type',known(type,['emergency','ambulance','hospital'])),fact('Reported status',known(data.status,status)),
    ...(type==='emergency'?[fact('Priority',known(data.priority,['low','medium','high','urgent','critical']))]:[]),
    ...(type==='ambulance'?[fact('Dispatch readiness','Not established by map status')]:[]),
    ...(type==='hospital'?[fact('Available beds',count(data.available_beds)),fact('Reported units',count(data.ambulances_count))]:[])
  ]);
};

export const createAnalyticsStatisticsRequest = ({stats,requestSample,sourceReadiness,isFetching=false}={}) => {
  if (!sourceReadiness||isFetching)return unavailable(IDs.ANALYTICS_STATISTICS_EXPLAIN,'analyticsStatistics','Statistics');
  const evidence=[fact('Request coverage',sourceReadiness.requests===true?(requestSample?.complete===true?'Matching requests':'Latest loaded requests'):'Unavailable')];
  if(sourceReadiness.requests===true)evidence.push(...counts(stats,[['totalEmergencies','Requests'],['completedEmergencies','Completed'],['responseSampleSize','Timed requests']]));
  if(sourceReadiness.hospitals===true)evidence.push(...counts(stats,[['totalHospitals','Facilities']]));
  if(sourceReadiness.ambulances===true)evidence.push(...counts(stats,[['totalAmbulances','Fleet']]));
  return heading(IDs.ANALYTICS_STATISTICS_EXPLAIN,'analyticsStatistics','Statistics',evidence);
};

export const createFinanceStatisticsRequest = ({type,analytics,blocked=false}={}) => {
  const options={
    insurance:[IDs.INSURANCE_STATISTICS_EXPLAIN,'insuranceStatistics','Policy statistics',[['total','Matching policies'],['active','Active'],['pending','Pending'],['expired','Expired'],['expiringSoon','Expiring soon'],['verified','Verified']]],
    subscription:[IDs.SUBSCRIBER_STATISTICS_EXPLAIN,'subscriberStatistics','Subscriber statistics',[['total','Subscribers'],['active','Active'],['pending','Pending'],['unsubscribed','Unsubscribed'],['newUsers','New subscribers'],['welcomeEmailsSent','Welcome emails sent']]],
    payments:[IDs.WALLET_STATISTICS_EXPLAIN,'walletStatistics','Payment statistics',[['total','Loaded activity'],['paymentCount','Loaded patient payments'],['completed','Completed payments'],['needsReview','Needs review'],['recent','Last 30 days']]],
  };
  const config=options[type];if(!config)return null;
  const [actionId,key,title,pairs]=config;
  if(blocked||!analytics)return unavailable(actionId,key,title);
  const evidence=counts(analytics,pairs);
  if(type==='payments') evidence.push(fact('Loaded ledger transactions',count(analytics.byCategory?.transactions)),fact('Coverage','Loaded payment and transaction records only'));
  if(type==='insurance')evidence.push(fact('Distribution coverage','Visible page only'));
  if(type==='subscription')evidence.push(fact('Coverage',analytics.statsAvailable===true?'Current filtered subscriber scope':'Loaded rows only; exact statistics unavailable'));
  return heading(actionId,key,title,evidence);
};

export const createWalletRecordRequest = ({record,kind='payments'}={}) => {
  if(!record||!['payments','ledger'].includes(kind))return null;
  return heading(IDs.WALLET_RECORD_EXPLAIN,'walletRecord',kind==='ledger'?'Transaction record':'Payment record',kind==='ledger'?[
    fact('Recorded direction',known(record.transaction_type,['credit','debit'])),
    fact('Amount recorded',record.amount!==null&&record.amount!==undefined&&String(record.amount).trim()!==''&&Number.isFinite(Number(record.amount))?'Yes':'Not established')
  ]:[fact('Recorded status',known(record.status,status)),fact('Method',known(record.payment_method,['cash','card','wallet','insurance','stripe','bank_transfer','mobile_money','transfer']))]);
};
export const createInsuranceRecordRequest = ({policy,now=new Date()}={}) => {
  if(!policy)return null;
  const expiry=typeof policy.end_date==='string'&&/^\d{4}-\d\d-\d\d/.test(policy.end_date)?new Date(policy.end_date):null;
  const expiryMs=expiry?.getTime();
  const expiryState=!Number.isFinite(expiryMs)?'Not recorded':expiryMs<now.getTime()?'Past end date':expiryMs-now.getTime()<=30*864e5?'Within 30 days':'Beyond 30 days';
  return heading(IDs.INSURANCE_RECORD_EXPLAIN,'insuranceRecord','Policy record',[fact('Recorded status',known(policy.status,status)),fact('Verification',boolean(policy.verified,'Verified','Not verified')),fact('End date category',expiryState)]);
};
export const createSubscriberRecordRequest = ({subscriber}={}) => {
  if(!subscriber)return null;
  return heading(IDs.SUBSCRIBER_RECORD_EXPLAIN,'subscriberRecord','Subscriber record',[fact('Recorded status',known(subscriber.status,status)),fact('List type',known(subscriber.type,['free','paid'])),fact('Welcome email',boolean(subscriber.welcome_email_sent,'Recorded sent','Not recorded sent'))]);
};
export const createSupportStatisticsRequest = ({stats,loading,error}={}) => {
  if(loading||error||stats?.exactCounts!==true)return unavailable(IDs.SUPPORT_STATISTICS_EXPLAIN,'supportStatistics','Support statistics');
  return heading(IDs.SUPPORT_STATISTICS_EXPLAIN,'supportStatistics','Support statistics',counts(stats,[['total','Matching requests'],['open','Open'],['inProgress','In progress'],['resolved','Resolved'],['urgent','Urgent']]));
};
export const createNewsStatisticsRequest = ({analytics,statsUnavailable,loading,error}={}) => {
  if(loading||error||!analytics)return unavailable(IDs.HEALTH_NEWS_STATISTICS_EXPLAIN,'healthNewsStatistics','News statistics');
  return heading(IDs.HEALTH_NEWS_STATISTICS_EXPLAIN,'healthNewsStatistics','News statistics',[...counts(analytics,[['total','Articles'],['published','Published'],['recent','Recent']]),fact('Coverage',statsUnavailable?'Loaded rows only':'Matching published articles')]);
};

// This is an additional UI boundary, not a replacement for route service/RLS.
// A stale action mounted during a principal/route transition must not open.
export const finalDomainActionPaths = Object.freeze({
  [IDs.MAP_STATISTICS_EXPLAIN]:'/map',[IDs.MAP_RECORD_EXPLAIN]:'/map',
  [IDs.ANALYTICS_STATISTICS_EXPLAIN]:'/analytics',
  [IDs.WALLET_STATISTICS_EXPLAIN]:'/wallet',[IDs.WALLET_RECORD_EXPLAIN]:'/wallet',
  [IDs.INSURANCE_STATISTICS_EXPLAIN]:'/insurance',[IDs.INSURANCE_RECORD_EXPLAIN]:'/insurance',
  [IDs.SUBSCRIBER_STATISTICS_EXPLAIN]:'/subscriptions',[IDs.SUBSCRIBER_RECORD_EXPLAIN]:'/subscriptions',
  [IDs.SUPPORT_STATISTICS_EXPLAIN]:'/support-tickets',[IDs.SUPPORT_TICKET_GUIDANCE]:'/support-tickets',
  [IDs.HEALTH_NEWS_STATISTICS_EXPLAIN]:'/health-news',[IDs.HEALTH_NEWS_GUIDANCE]:'/health-news'
});
export const canOpenFinalDomainRequest = ({request,pathname,profile,canReach}) => {
  const path=finalDomainActionPaths[request?.actionId];
  return !path || Boolean(profile?.id&&pathname===path&&canReach(profile,path));
};
