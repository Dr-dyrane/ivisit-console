// Evidence-only requests from the signed-in Users directory, no identity attributes or record IDs.
const count=value=>value!==null&&value!==undefined&&Number.isSafeInteger(Number(value))&&Number(value)>=0?String(value):'Not reported';
const roleLabels={admin:'Platform admin',org_admin:'Organization admin',provider:'Provider',patient:'Patient',sponsor:'Sponsor',viewer:'Viewer',dispatcher:'Dispatcher'};
const onboardingLabels={pending:'Pending',complete:'Complete',skipped:'Skipped'};
const item=(label,value)=>({label,value});
export const createUsersStatisticsRequest=({stats,unavailable=false}={})=>({actionId:'users.statistics.explain',context:{usersStatistics:{heading:'User statistics',evidence:!stats||unavailable?[]:[['Users','total'],['Providers','provider'],['Organization admins','org_admin'],['Patients','patient'],['Verified','verified']].map(([label,key])=>item(label,count(stats[key])))}}});
export const createUsersRecordRequest=({role,verified,onboarding,canEdit=false}={})=>({actionId:'users.record.explain',context:{usersRecord:{heading:'User access',evidence:[item('Role',roleLabels[role]||'Not reported'),item('Identity verification',verified===true?'Verified':verified===false?'Unverified':'Not reported'),item('Onboarding',onboardingLabels[onboarding]||'Not reported'),item('Profile editing',canEdit?'Authorized fields only':'Read only')]}}});
