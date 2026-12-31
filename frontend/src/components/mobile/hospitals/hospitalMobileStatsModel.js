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
    const counts=list.filter(row=>key!=='available_beds'||reportedCount(row?.total_beds)!==0).map(row=>reportedCount(row?.[key])).filter(v=>v!==null);
    return {value:counts.length?counts.reduce((a,b)=>a+b,0):null,reported:counts.length};
  };
  return {total,available,busy,full,other,verified,notVerified:total!==null&&verified!==null&&verified<=total?total-verified:null,
    visibleCount:list.length,beds:sumReported('available_beds'),fleet:sumReported('ambulances_count')};
};
export const getHospitalLead = ({searching=false,stats,rows=[],loading=false,error=false,scopeCount=null,statusFilter='all'}={})=>{
  const {total,available,busy,full,other,verified}=getHospitalMobileStats(stats);
  const counts={available,busy,full,verified};
  const active=Array.isArray(statusFilter)?statusFilter.filter(key=>['available','busy','full'].includes(key)):[statusFilter];
  const restricted=active.length>0&&!active.includes('all');
  const selected=restricted&&active.length===1?active[0]:null;
  const countForView=restricted&&active.every(key=>counts[key]!==null&&counts[key]!==undefined)?active.reduce((sum,key)=>sum+counts[key],0):scopeCount;
  const subhead=loading?'Loading hospitals…':error?'Hospital status could not refresh':countForView===null?'Hospital count unavailable':countForView===1?'1 hospital in this view':countForView+' hospitals in this view';
  const result=(label,tone='muted',actionFilter=null)=>({label,tone,subhead,actionFilter});
  if(loading)return result('Loading');
  if(error)return result('Refresh needed');
  if(total===null||available===null||other===null)return result('Availability unknown');
  // Only label the scope when the complete, single-facility inventory is known.
  if(!restricted && total===1 && full===1 && rows?.length===1 &&
    reportedCount(rows[0]?.total_beds)===0 && reportedCount(rows[0]?.available_beds)===0)
    return result('Bed capacity not set');
  const label=(n,state)=>state==='full' ? (n===0 ? 'No hospitals marked full' : `${n} hospital${n===1?'':'s'} marked full`) : n===0?`No ${state} hospitals`:`${n} hospital${n===1?'':'s'} ${state}`;
  if(selected&&counts[selected]!==undefined&&counts[selected]!==null){
    const tone=selected==='full'?'danger':selected==='busy'?'warning':selected==='available'?'success':'primary';
    return result(label(counts[selected],selected),counts[selected]===0?'muted':tone,'all');
  }
  if(total===0)return result(searching?'Search':'No hospitals');
  const includes=key=>!restricted||active.includes(key);
  if(includes('full')&&full>0)return result(label(full,'full'),'danger','full');
  if(includes('busy')&&busy>0)return result(label(busy,'busy'),'warning','busy');
  if(includes('available')&&available===total)return result('All available','success','available');
  if(includes('available')&&available>0)return result(label(available,'available'),'success','available');
  if(other>0)return result('Availability unknown');
  return result('No hospitals');
};

/** Page-wide summary, deliberately independent of the filtered or paginated list. */
export const getHospitalHeadline = ({searching=false,stats,loading=false,error=false}={}) => {
  if(loading) return 'Checking facility availability';
  if(error) return 'Refresh facility availability';
  const {total,available}=getHospitalMobileStats(stats);
  if(total===null||available===null||available>total) return 'Review facility availability';
  if(total===0) return searching?'No matching hospitals':'No facilities registered';
  return available+' of '+total+' '+(total===1?'facility':'facilities')+' marked available';
};
