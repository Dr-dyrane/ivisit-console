// Fictional read-only review data used only by the native loopback fixture bridge.
// It models the proven published-feed and owner/admin ticket scopes, not writes.
const id = n => '00000000-1111-4000-8000-' + String(800000+n).padStart(12,'0');
export const supportNewsFixtureCount = raw => ['0','1','12'].includes(String(raw)) ? Number(raw) : null;
const newsTitles = [
  'Sample: Preparing for a routine checkup', 'Sample: Medication safety checklist',
  'Sample: Questions to ask your care team', 'Sample: A guide to preventive screening',
  'Sample: Planning a virtual visit', 'Sample: Understanding patient referrals',
  'Sample: Navigating a follow-up appointment', 'Sample: Preparing discharge questions',
  'Sample: Finding local health resources', 'Sample: Preparing an emergency contact list',
  'Sample: Building a personal health record', 'Sample: Navigating community care options',
];
const supportSubjects = [
  ['technical','Sample: Dispatch screen not updating'],
  ['billing','Sample: Receipt assistance'],
  ['account','Sample: Update account contact details'],
  ['bug_report','Sample: Calendar display issue'],
  ['feature_request','Sample: Saved search suggestion'],
  ['medical','Sample: Facility information inquiry'],
  ['general','Sample: Workspace guidance'],
  ['technical','Sample: Notification delivery question'],
  ['billing','Sample: Payment history inquiry'],
  ['account','Sample: Profile access question'],
  ['general','Sample: Where to find my records'],
  ['bug_report','Sample: Search result display'],
];
export function readNativeSupportNews(profile, request, count) {
  const url = new URL(request.url), table=url.pathname.split('/').pop();
  if (!['support_tickets','health_news'].includes(table) || !['GET','HEAD'].includes(request.method) || url.hostname!=='console-demo.invalid') return null;
  const isNews=table==='health_news';
  if (isNews && !['admin','org_admin'].includes(profile.role)) return new Response(null,{status:403});
  let records=Array.from({length:count},(_,i)=>{
    const now=new Date(Date.now()-(i+1)*3600000).toISOString();
    return isNews
      ? {id:id(i),title:newsTitles[i],category:i<8?'medical':'general',source:'Fictional iVisit review',url:'https://example.invalid/health-'+(i+1),published:true,created_at:now,updated_at:now}
      : {id:id(100+i),subject:supportSubjects[i][1],message:'Synthetic support message for UI review.',user_id:profile.id,organization_id:profile.organization_id||null,customer_name:'Demo Operator',assigned_to:null,category:supportSubjects[i][0],priority:i===0?'urgent':i===1?'high':'normal',status:i<8?'open':'in_progress',created_at:now,updated_at:now};
  });
  // Negative fixture: same category, never exposed to a non-admin user (or in published news).
  if(count && isNews) records.push({...records[0],id:id(90),title:'Unpublished fixture — never show',published:false});
  if(count && !isNews && profile.role!=='admin') records.push({...records[0],id:id(190),subject:'Other owner — never show',user_id:id(999)});
  records=records.filter(row=>isNews?row.published:profile.role==='admin'||row.user_id===profile.id);
  for(const [key,value] of url.searchParams) {
    if(value.startsWith('eq.')) records=records.filter(r=>String(r[key])===value.slice(3));
    else if(value.startsWith('in.('))records=records.filter(r=>value.slice(4,-1).split(',').includes(String(r[key])));
    else if(value.startsWith('gt.'))records=records.filter(r=>String(r[key])>value.slice(3));
    else if(value.startsWith('gte.'))records=records.filter(r=>String(r[key])>=value.slice(4));
    else if(value.startsWith('lte.'))records=records.filter(r=>String(r[key])<=value.slice(4));
    else if(key==='or'){
      const terms=value.replace(/^\(|\)$/g,'').split(',').map(s=>s.match(/^([a-z_]+)\.ilike\.%(.+)%$/i));
      if(terms.every(Boolean))records=records.filter(r=>terms.some(m=>String(r[m[1]]||'').toLowerCase().includes(m[2].toLowerCase())));
    }
  }
  const order=url.searchParams.get('order')?.split('.')||[];
  if(order[0])records.sort((a,b)=>String(a[order[0]]||'').localeCompare(String(b[order[0]]||''))*(order[1]==='desc'?-1:1));
  const total=records.length,offset=Number(url.searchParams.get('offset')||0),limit=Number(url.searchParams.get('limit')||total);
  const rows=records.slice(offset,offset+limit);
  const selection=url.searchParams.get('select');
  const result=selection==='category'?rows.map(r=>({category:r.category})):rows;
  return new Response(request.method==='HEAD'?null:JSON.stringify(result),{status:200,headers:{
    'Content-Type':'application/json','Content-Range':total?offset+'-'+Math.max(offset,offset+rows.length-1)+'/'+total:'*/0','Preference-Applied':'count=exact'
  }});
}
