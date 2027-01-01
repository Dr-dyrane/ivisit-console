// Local review-only, fictional verification evidence. No Supabase writes,
// public Storage URLs, or live data. Native fixture bridge enforces persona.
const id=n=>'00000000-1111-4000-8000-'+String(n).padStart(12,'0');
const own=id(1),other=id(777),organization=id(2),facility=id(3);
export const nativeEvidenceRows=[
 {id:id(7801),organization_id:organization,facility_id:facility,uploaded_by:own,original_name:'Facility registration.pdf',document_type:'registration',review_status:'accepted',created_at:'2026-12-24T12:00:00Z',file:'facility-registration'},
 {id:id(7802),organization_id:organization,facility_id:facility,uploaded_by:other,original_name:'Operating licence.pdf',document_type:'registration',review_status:'pending',created_at:'2026-12-24T11:00:00Z',file:'operating-licence'},
 {id:id(7803),organization_id:organization,facility_id:null,uploaded_by:own,original_name:'Organization registration.pdf',document_type:'registration',review_status:'accepted',created_at:'2026-12-23T12:00:00Z',file:'organization-registration'},
].map(row=>({facility_claim_id:null,reviewed_at:null,reviewed_by:null,rejection_reason:null,...row,storage_path:'onboarding/'+row.uploaded_by+'/synthetic-'+row.file+'.pdf'}));
const scoped=(actor,row)=>actor?.role==='admin'||actor?.role==='org_admin'&&actor.organization_id===row.organization_id;
export function readNativeEvidence(actor,request){
 const url=new URL(request.url);
 let rows=nativeEvidenceRows.filter(row=>scoped(actor,row));
 for(const key of ['organization_id','facility_id','id']){
   const value=url.searchParams.get(key);
   if(value?.startsWith('eq.'))rows=rows.filter(row=>row[key]===value.slice(3));
 }
 const fields=url.searchParams.get('select')?.split(',')||[];
 if(fields.length&&fields[0]!=='*')rows=rows.map(row=>Object.fromEntries(fields.filter(field=>Object.hasOwn(row,field)).map(field=>[field,row[field]])));
 const single=(request.headers.get('accept')||'').includes('vnd.pgrst.object');
 return new Response(JSON.stringify(single?rows[0]||null:rows),{status:200,headers:{'Content-Type':'application/json'}});
}
export function signNativeEvidence(actor,path,expiresIn){
 const row=nativeEvidenceRows.find(row=>row.storage_path===path&&scoped(actor,row)&&(actor.role==='admin'||row.uploaded_by===actor.id));
 if(!row||expiresIn!==60)return {data:null,error:new Error('Synthetic evidence access denied')};
 return {data:{signedUrl:'http://127.0.0.1:4568/__demo/evidence/'+row.file+'.pdf'},error:null};
}
