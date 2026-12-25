// Hospital analytics use the existing route projection; no invented histories,
// emergency counts or network-wide capacity from a paginated list.
export const reportedCount = value => {
  if(value===null || value===undefined || value==='') return null;
  const n=Number(value);
  return Number.isSafeInteger(n) && n>=0 ? n : null;
};
const metric = (stats,key) => stats?.exactCounts ? reportedCount(stats[key]) : null;
export const getHospitalMobileStats = (stats,rows=[]) => {
  const total=metric(stats,'total'),available=metric(stats,'available'),busy=metric(stats,'busy'),full=metric(stats,'full'),verified=metric(stats,'verified');
  const statuses=[available,busy,full];
  const other=total!==null&&statuses.every(v=>v!==null)&&statuses.reduce((a,b)=>a+b,0)<=total
    ? total-statuses.reduce((a,b)=>a+b,0) : null;
  const list=Array.isArray(rows)?rows:[];
  const sumReported=key=>{
    const counts=list.map(row=>reportedCount(row?.[key])).filter(v=>v!==null);
    return {value:counts.length?counts.reduce((a,b)=>a+b,0):null,reported:counts.length};
  };
  return {total,available,busy,full,other,verified,notVerified:total!==null&&verified!==null&&verified<=total?total-verified:null,
    visibleCount:list.length,beds:sumReported('available_beds'),fleet:sumReported('ambulances_count')};
};
export const getHospitalLead = ({stats,loading=false,error=false,scopeCount=null}={})=>{
  const {total,available,other}=getHospitalMobileStats(stats);
  const subhead=loading?'Loading hospitals…':error?'Hospital status could not refresh':scopeCount===null?'Hospital count unavailable':scopeCount===1?'1 hospital in this view':scopeCount+' hospitals in this view';
  if(loading)return {label:'Loading',tone:'muted',subhead};
  if(error)return {label:'Refresh needed',tone:'muted',subhead};
  if(total===null||available===null||other===null)return {label:'Availability unknown',tone:'muted',subhead};
  if(total===0)return {label:'No hospitals',tone:'muted',subhead};
  if(available===total)return {label:'All available',tone:'success',subhead};
  if(available===0&&other>0)return {label:'Availability unknown',tone:'muted',subhead};
  if(available===0)return {label:'None available',tone:'warning',subhead};
  return {label:'Some available',tone:'muted',subhead};
};
