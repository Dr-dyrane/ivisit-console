// Route-owned, evidence-only adapter. Never pass a visit object or patient identity.
const evidenceItem = (label,value) => ({label,value:String(value ?? 'Not reported')});
const count = value => value != null && Number.isSafeInteger(Number(value)) && Number(value)>=0 ? Number(value) : null;
export const createVisitStatisticsRequest = ({stats,viewMode,unavailable}={}) => ({
  actionId:'visit.statistics.explain',
  context:{visitStatistics:{heading:'Visit statistics',evidence:unavailable||!stats?[]:[
    evidenceItem('Visit source',viewMode==='scheduled'?'Appointments':'Visit history'),
    ...[['Matching records','total'],['Scheduled','scheduled'],['Active','inProgress'],['Completed','completed'],[viewMode==='scheduled'?'Cancelled or missed':'Cancelled','cancelled'],['Today','today']].map(([label,key])=>evidenceItem(label,count(stats[key]))),
    ...(stats.noShow==null?[]:[evidenceItem('No-show (included above)',count(stats.noShow))])
  ]}}
});
export const createVisitRecordRequest = ({source,status,careMode,capabilities=[]}={}) => ({
  actionId:'visit.record.explain',
  context:{visitRecord:{heading:'Visit lifecycle',evidence:[
    evidenceItem('Visit source',source==='scheduled_visit'?'Appointments':'Visit history'),
    evidenceItem('Status',status),evidenceItem('Care mode',careMode),
    evidenceItem('Available actions',capabilities.filter(x=>x.enabled).map(x=>x.label).join(', ')||'Read only')
  ]}}
});
