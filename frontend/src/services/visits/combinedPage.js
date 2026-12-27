// Both source-specific readers remain authoritative. This composition never
// substitutes one source for a denied or failed read, nor combines overlapping rows.
export function compareVisitActivity(a,b,direction='desc'){
 const time=row=>{const t=Date.parse(row.updated_at||'');return Number.isFinite(t)?t:null;};
 const x=time(a),y=time(b);
 if(x===null||y===null){if(x!==y)return x===null?1:-1;}
 else if(x!==y)return (x-y)*(direction==='asc'?1:-1);
 return String(a.id).localeCompare(String(b.id));
}
export function visitSourceMode(filters={},scheduledEnabled=true){
 if(!scheduledEnabled)return 'all';
 const source=Array.isArray(filters.record_source)?filters.record_source:[];
 const history=source.length===0||source.includes('history');
 const appointments=source.length===0||source.includes('scheduled');
 if(history&&!appointments)return 'all';
 if(appointments&&!history)return 'scheduled';
 if(filters.visit_type?.length&&!filters.care_mode?.length)return 'all';
 if(filters.care_mode?.length&&!filters.visit_type?.length)return 'scheduled';
 return 'combined';
}
export async function readCombinedVisitPage({readHistory,readAppointments,options,compact}){
 const {range={start:0,end:19},filters={},sortConfig={direction:'desc'}}=options;
 const prefix={start:0,end:range.end};
 const {record_source,visit_type,care_mode,...common}=filters;
 const [history,appointments]=await Promise.all([
  readHistory({...options,filters:{...common,visit_type},range:prefix,sortConfig:{key:'updated_at',direction:sortConfig.direction}}),
  readAppointments({...options,filters:{...common,care_mode},range:prefix,compact:true,sortConfig:{key:compact?'scheduled_start_at':'updated_at',direction:compact?'asc':sortConfig.direction}}),
 ]);
 if(!Number.isSafeInteger(history.count)||!Number.isSafeInteger(appointments.count))throw Error('Visit source counts unavailable');
 const hr=history.visits||[],ar=appointments.visits||[];
 const joined=[...hr,...ar];
 if(new Set(joined.map(row=>row.id)).size!==joined.length)throw Error('Visit sources overlap');
 // In compact view, give each source space in the initial window. The existing
 // time/status grouping owns presentation. Desktop retains one exact time sort.
 let ordered=joined;
 if(compact){
   ordered=[];
   for(let i=0;i<Math.max(hr.length,ar.length);i++){if(ar[i])ordered.push(ar[i]);if(hr[i])ordered.push(hr[i]);}
 }else ordered.sort((a,b)=>compareVisitActivity(a,b,sortConfig.direction));
 const stats={};
 for(const key of ['total','scheduled','inProgress','completed','cancelled','today','noShow']){
   const left=history.stats?.[key]??0,right=appointments.stats?.[key]??0;
   stats[key]=left+right;
 }
 return {visits:ordered.slice(range.start,range.end+1),count:history.count+appointments.count,stats};
}
