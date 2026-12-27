// Use only bounded, non-identifying facts already rendered by an authorized route.
const value = v => v === null || v === undefined ? 'Not reported' : String(v);
const count = v => v != null && Number.isSafeInteger(Number(v)) && Number(v)>=0 ? Number(v) : null;
const item = (label,v) => ({label,value:value(v)});
const request = (actionId,key,heading,evidence) => ({actionId,context:{[key]:{heading,evidence}}});
export const createStaffStatisticsRequest=({stats,unavailable=false}={})=>request('staff.statistics.explain','staffStatistics','Staff statistics',unavailable||!stats?[]:[
  ...[['Staff in scope','total'],['Available','available'],['On call','on_call'],['Busy','busy'],['Off duty','off_duty']].map(([label,key])=>item(label,count(stats[key])))
]);
export const createStaffRecordRequest=({status,canManage,canSchedule}={})=>request('staff.record.explain','staffRecord','Staff status',[
  item('Reported status',status),item('Profile editing',canManage?'Authorized fields only':'Read only'),item('Schedule access',canSchedule?'Available':'Unavailable')
]);
export const createApprovalStatisticsRequest=({stats,queueType,unavailable=false}={})=>request('approval.statistics.explain','approvalStatistics','Approval statistics',unavailable||!stats?[]:[
  item('Review queue',queueType==='providers'?'Providers':'Facilities'),...[["Applications in scope",'total'],['Pending review','pending'],['Approved','approved'],...(queueType==='organizations'?[['Rejected','rejected']]:[])].map(([label,key])=>item(label,count(stats[key])))
]);
export const createApprovalRecordRequest=({queueType,status,canApprove=false}={})=>request('approval.record.explain','approvalRecord','Review status',[
  item('Review queue',queueType==='providers'?'Provider':'Facility'),item('Recorded status',status),item('Review authority',canApprove?'Review using the available actions':'Read only')
]);
