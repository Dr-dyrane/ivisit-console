import {Request,Response,Headers} from "whatwg-fetch";
import {randomUUID} from "crypto";
import {createIsolatedDemoStore} from './recoveredDemoStore';
import {GENERIC_VISIT_SOURCE_FILTER} from '../services/visits/pageProjection';
import {canPreviewHospitalCreate} from '../components/pages/hospitals/hospitalCreateModel';
const base='https://console-demo.invalid/rest/v1/';
const rpc=async(store,action,args)=>{const res=await store.fetchLocal(base+'rpc/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args)});return {status:res.status,data:await res.json()};};
const read=async(store,table)=>{const res=await store.fetchLocal(base+table+'?select=*');return {status:res.status,data:await res.json()};};
beforeAll(()=>{Object.assign(global,{Request,Response,Headers});if(!global.crypto)global.crypto={randomUUID};else if(!global.crypto.randomUUID)global.crypto.randomUUID=randomUUID;});
test('canonical synthetic transport: role handoffs, evidence, retirement, rate fallback and reset',async()=>{
 const scenario={};
 const create=role=>createIsolatedDemoStore(role,{scenario,isolatePersonas:true});
 const org=create('org_admin'),orgId=org.profile.organization_id;
 const created=await rpc(org,'request_additional_hospital',{p_organization_id:orgId,p_name:'Demo Unused',p_address:'Demo Test Road',p_latitude:2,p_longitude:3,p_documents:[{storagePath:'onboarding/'+org.user.id+'/test.pdf',mimeType:'application/pdf',sizeBytes:2,originalName:'test.pdf'}]});
 expect(created.status).toBe(200);const id=created.data.facilityId;
 const platform=create('admin');expect(platform.user.id).not.toBe(org.user.id);expect((await read(org,'hospitals')).status).not.toBe(200);
 const doc=(await read(platform,'organization_verification_documents')).data.find(d=>d.facility_id===id),verifyArgs={target_hospital_id:id,payload:{verification_status:'verified',verified:true}};
 expect((await rpc(platform,'update_hospital_by_admin',verifyArgs)).status).not.toBe(200);
 expect((await rpc(platform,'review_organization_verification_document',{p_document_id:doc.id,p_decision:'accept'})).status).toBe(200);
 expect((await rpc(platform,'update_hospital_by_admin',verifyArgs)).status).toBe(200);
 const org2=create('org_admin');expect(org2.profile.hospital_ids).toContain(id);
 const token='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
 expect((await rpc(org2,'request_hospital_retirement_review',{hid:id,expected_org:orgId,token,note:'Unused'})).data.state).toBe('pending');
 const admin2=create('admin');expect((await rpc(admin2,'list_hospital_retirement_reviews',{})).data[0].hospital_id).toBe(id);
 expect((await rpc(admin2,'approve_hospital_retirement_review',{hid:id,token,note:'Unused'})).data.state).toBe('retired');
 const org3=create('org_admin');expect(org3.profile.hospital_ids).not.toContain(id);
 expect((await read(org3,'hospitals')).data.find(h=>h.id===id).retired_at).toBeTruthy();
 const patient=(await read(org3,'profiles')).data.find(x=>x.role==='patient');
 expect((await rpc(org3,'console_create_emergency_request',{p_payload:{hospital_id:id,user_id:patient.id,service_type:'bed'}})).status).not.toBe(200);
 const hospital=(await read(org3,'hospitals')).data.find(h=>h.name==='Benevolent Hospital');
 expect((await rpc(org3,'upsert_room_pricing',{payload:{hospital_id:hospital.id,room_type:'standard',price_per_night:200}})).status).toBe(200);
 const rate=(await read(org3,'room_pricing')).data.find(r=>r.hospital_id===hospital.id);
 const args={p_hospital_id:hospital.id,p_family:'room',p_target_id:rate.id,p_expected_amount:200,p_expected_updated_at:rate.updated_at,p_preview:true};
 const quote=await rpc(org3,'retire_facility_pricing_override',args);expect(quote.status).toBe(200);expect(quote.data.fallback.standard.amount).toBe(150);
 const admin3=create('admin');expect((await rpc(admin3,'retire_facility_pricing_override',{...args,p_preview:false,p_expected_fallback:quote.data.fallback})).status).toBe(200);
 expect((await read(admin3,'room_pricing')).data.some(r=>r.id===rate.id)).toBe(false);
 admin3.deactivate();
 const reset=createIsolatedDemoStore('admin',{scenario:{},isolatePersonas:true});
 expect((await read(admin3,'hospitals')).status).not.toBe(200);
 expect((await read(reset,'hospitals')).data.some(h=>h.id===id)).toBe(false);
});


test('fleet readiness, staffing and dispatch use the same synthetic receiver state',async()=>{
 const store=createIsolatedDemoStore('org_admin',{scenario:{},isolatePersonas:true});
 const fleet=(await read(store,'ambulances')).data;
 const available=fleet.find(row=>row.call_sign==='A01'),offline=fleet.find(row=>row.call_sign==='A03');
 expect((await rpc(store,'get_ambulance_dispatch_readiness',{p_ambulance_id:available.id,p_request_id:null})).data).toMatchObject({ready:true,status_ready:true,staffed:true,located:true});
 expect((await rpc(store,'get_ambulance_dispatch_readiness',{p_ambulance_id:offline.id,p_request_id:null})).data).toMatchObject({ready:false,status_ready:false,staffed:false,located:false});
 const roster=(await rpc(store,'get_eligible_ambulance_responders',{p_organization_id:offline.organization_id})).data;
 const driver=roster.find(row=>!row.linked_ambulance_id);
 expect((await rpc(store,'staff_ambulance_responder',{p_ambulance_id:offline.id,p_responder_id:driver.responder_id})).status).toBe(200);
 const actual=(await read(store,'ambulances')).data.find(row=>row.id===offline.id);
 expect(actual).toMatchObject({profile_id:driver.responder_id,status:'offline'});
 expect((await rpc(store,'get_ambulance_dispatch_readiness',{p_ambulance_id:offline.id,p_request_id:null})).data).toMatchObject({ready:false,status_ready:false,staffed:true,responder_eligible:true,located:false,telemetry_fresh:false});
});

test('provider approval native receiver changes only the exact provider and denies org/admin non-provider actions', async () => {
 const scenario={};
 const platform=createIsolatedDemoStore('admin',{scenario,isolatePersonas:true});
 const candidates=(await read(platform,'profiles')).data.filter(p=>p.role==='provider'&&p.bvn_verified===false);
 expect(candidates.length).toBeGreaterThan(1);
 const [target, unrelated] = candidates;
 const args={target_user_id:target.id,profile_data:{bvn_verified:true}};
 expect((await rpc(platform,'update_profile_by_admin',args)).data).toMatchObject({success:true,id:target.id});
 expect((await read(platform,'profiles')).data.find(p=>p.id===target.id).bvn_verified).toBe(true);
 expect((await read(platform,'profiles')).data.find(p=>p.id===unrelated.id).bvn_verified).toBe(false);
 expect((await rpc(platform,'update_profile_by_admin',{...args,profile_data:{bvn_verified:false}})).status).not.toBe(200);
 expect((await rpc(platform,'update_profile_by_admin',{...args,target_user_id:platform.user.id})).status).not.toBe(200);
 const org=createIsolatedDemoStore('org_admin',{scenario,isolatePersonas:true});
 expect((await rpc(org,'update_profile_by_admin',{...args,target_user_id:unrelated.id})).status).not.toBe(200);
 const review=createIsolatedDemoStore('admin',{scenario,isolatePersonas:true});
 expect((await read(review,'profiles')).data.find(p=>p.id===unrelated.id).bvn_verified).toBe(false);
});

test('synthetic staff roster has confirmed facility time and remains scoped', async () => {
 const scenario={};
 const admin=createIsolatedDemoStore('admin',{scenario,isolatePersonas:true});
 const roster=(await read(admin,'doctors')).data;
 expect(roster).toHaveLength(2);
 const facility=(await read(admin,'hospitals')).data.find(h=>h.id===roster[0].hospital_id);
 expect(facility).toMatchObject({timezone:'Africa/Lagos',timezone_confirmation_source:'manual'});
 expect(facility.timezone_confirmed_at).toBeTruthy();
 expect(roster.every(d=>d.hospital_id===facility.id && d.profile_id===null)).toBe(true);
 const org=createIsolatedDemoStore('org_admin',{scenario,isolatePersonas:true});
 expect((await read(org,'doctors')).data).toEqual(roster);
 expect((await read(org,'doctor_schedules')).data).toEqual([]);
 const empty=createIsolatedDemoStore('org_empty',{scenario,isolatePersonas:true});
 expect((await read(empty,'doctors')).data).toEqual([]);
});

test('opt-in scheduled fixture has scoped reads and canonical simple lifecycle receiver; default unchanged',async()=>{
 const admin=createIsolatedDemoStore('admin',{fixtureScheduledVisits:true,scenario:{},isolatePersonas:true});
 const list=await read(admin,'visits');expect(list.data).toHaveLength(10);
 const history=await admin.fetchLocal(base+'visits?select=*&or='+encodeURIComponent('('+GENERIC_VISIT_SOURCE_FILTER+')'));
 expect(await history.json()).toEqual([]);
 const appointmentPage=await admin.fetchLocal(base+'visits?select=*&request_id=is.null&care_mode=in.(in_person,telemedicine_async)&scheduled_start_at=not.is.null');
 expect(await appointmentPage.json()).toHaveLength(10);
 const chosen=list.data.find(v=>v.display_id==='APT-DEMO-1');
 expect((await rpc(admin,'transition_scheduled_visit',{p_visit_id:chosen.id,p_action:'start'})).data.visit.status).toBe('in_progress');
 const orgEmpty=createIsolatedDemoStore('org_empty',{fixtureScheduledVisits:true,scenario:{},isolatePersonas:true});
 expect((await read(orgEmpty,'visits')).data).toEqual([]);
 expect((await rpc(orgEmpty,'transition_scheduled_visit',{p_visit_id:chosen.id,p_action:'complete'})).status).not.toBe(200);
 const baseline=createIsolatedDemoStore('admin',{scenario:{},isolatePersonas:true});
 expect((await read(baseline,'visits')).data).toEqual([]);
});


test('fresh onboarding persona is canonical pending patient and cannot provision or upload', async () => {
 const scenario={};
 const fresh=createIsolatedDemoStore('onboarding_fresh',{scenario,isolatePersonas:true});
 expect(fresh.profile).toMatchObject({role:'patient',onboarding_status:'pending',organization_id:null,hospital_ids:[]});
 expect(fresh.user).toMatchObject({id:fresh.profile.id,email:'fresh-onboarding@example.invalid'});
 const lookup=await fresh.fetchLocal('https://console-demo.invalid/functions/v1/search-onboarding-facilities',{method:'POST',body:JSON.stringify({query:'Synthetic'})});
 expect(lookup.status).toBe(200);
 expect((await lookup.json()).data.map(r=>[r.name,r.claimable])).toEqual([['Synthetic Review Hospital',true],['Synthetic Managed Hospital',false]]);

 expect((await rpc(fresh,'provision_console_organization',{p_payload:{organizationName:'Never created'}})).status).not.toBe(200);
 expect((await fresh.fetchLocal('https://console-demo.invalid/storage/v1/object/documents/onboarding/demo.pdf',{method:'POST',body:'synthetic'})).status).not.toBe(200);
 expect((await fresh.fetchLocal(base+'profiles?id=eq.'+fresh.profile.id,{method:'PATCH',body:JSON.stringify({role:'org_admin'})})).status).not.toBe(200);
 const unlinked=createIsolatedDemoStore('org_unlinked',{scenario,isolatePersonas:true});
 expect(unlinked.profile).toMatchObject({role:'org_admin',onboarding_status:'complete',organization_id:null});
 expect(unlinked.user.id).not.toBe(fresh.user.id);
 expect((await read(unlinked,'organizations')).data.some(item=>item.name==='Never created')).toBe(false);
});

test('actual synthetic persona exposes Add hospital only to an eligible organization admin',()=>{
 const create=role=>createIsolatedDemoStore(role,{scenario:{},isolatePersonas:true});
 const profile=create('org_admin').profile;
 expect(profile.onboarding_status).toBe('complete');
 expect(canPreviewHospitalCreate(true,profile)).toBe(true);
 expect(canPreviewHospitalCreate(true,{...profile,onboarding_status:'completed'})).toBe(true);
 expect(canPreviewHospitalCreate(true,{...profile,onboarding_status:'pending'})).toBe(false);
 for(const role of ['admin','org_unlinked','dispatcher','doctor','viewer']) expect(canPreviewHospitalCreate(true,create(role).profile)).toBe(false);
 expect(canPreviewHospitalCreate(false,create('org_admin').profile)).toBe(false);
});


test('opt-in staff pagination fixture seeds scoped, stable records and permits synthetic removal only',async()=>{
 const scenario={};
 const admin=createIsolatedDemoStore('admin',{scenario,fixtureStaffPaging:true});
 const ordered=async(store,query='')=>(await (await store.fetchLocal(base+'doctors?order=created_at.desc,id.asc'+query)).json());
 const across=await ordered(admin);expect(across).toHaveLength(45);
 expect(new Set(across.map(row=>row.id)).size).toBe(45);
 expect(await ordered(admin,'&offset=20&limit=20')).toEqual(across.slice(20,40));
 const org=createIsolatedDemoStore('org_admin',{scenario,fixtureStaffPaging:true});
 const own=await ordered(org);expect(own).toHaveLength(44);
 const foreign=across.find(row=>row.name==='Paging Staff 43');expect(org.fixtureRemoveStaff(foreign.id)).toBe(false);
 expect(org.fixtureRemoveStaff(own.find(row=>row.name==='Paging Staff 01').id)).toBe(true);
 expect(await ordered(org)).toHaveLength(43);
 const driver=createIsolatedDemoStore('driver',{scenario,fixtureStaffPaging:true});expect(await ordered(driver)).toHaveLength(0);
 expect(createIsolatedDemoStore('admin').fixtureRemoveStaff).toBeUndefined();
});


test('synthetic Staff create and edit honor existing column authority without linking, transfer or delete',async()=>{
 const scenario={};const org=createIsolatedDemoStore('org_admin',{scenario,isolatePersonas:true});
 const [facility]=org.profile.hospital_ids;const call=async(store,method,body,id)=>{
  const response=await store.fetchLocal(base+'doctors'+(id?'?id=eq.'+id:''),{method,headers:{'Content-Type':'application/json','Accept':'application/vnd.pgrst.object+json'},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,data:await response.json()};
 };
 const payload={hospital_id:facility,name:'Synthetic Nurse Example',specialization:'General Practice',email:'staff@example.invalid'};
 const created=await call(org,'POST',[payload]);expect(created.status).toBe(201);expect(created.data).toMatchObject({profile_id:null,status:'available',hospital_id:facility});
 const {id}=created.data;
 const saved=await call(org,'PATCH',{specialization:'Emergency Medicine'},id);expect(saved.status).toBe(200);expect(saved.data).toMatchObject({name:payload.name,specialization:'Emergency Medicine',email:payload.email,hospital_id:facility});
 for(const forged of [{status:'off_duty'},{hospital_id:facility},{profile_id:id}])expect((await call(org,'PATCH',forged,id)).status).not.toBe(200);
 expect((await call(org,'DELETE',null,id)).status).not.toBe(200);
 const admin=createIsolatedDemoStore('admin',{scenario,isolatePersonas:true});const foreign=(await read(admin,'hospitals')).data.find(h=>h.organization_id!==org.profile.organization_id&&!h.retired_at).id;
 const other=await call(admin,'POST',[{...payload,hospital_id:foreign,name:'Other synthetic staff'}]);expect(other.status).toBe(201);
 const own=createIsolatedDemoStore('org_admin',{scenario,isolatePersonas:true});expect((await call(own,'POST',[{...payload,hospital_id:foreign}])).status).not.toBe(201);expect((await call(own,'PATCH',{specialization:'Invalid'},other.data.id)).status).not.toBe(200);
 const driver=createIsolatedDemoStore('driver',{scenario,isolatePersonas:true});expect((await call(driver,'POST',[payload])).status).not.toBe(201);expect((await call(driver,'PATCH',{specialization:'Invalid'},id)).status).not.toBe(200);
 const verify=createIsolatedDemoStore('admin',{scenario,isolatePersonas:true});expect((await read(verify,'doctors')).data.find(r=>r.id===id).specialization).toBe('Emergency Medicine');
 expect((await read(createIsolatedDemoStore('admin'),'doctors')).data.some(r=>r.id===id)).toBe(false);
});

test.each([0,1,12])('opt-in finance fixture preserves exact counts and role gates (%s)', async count => {
 const admin=createIsolatedDemoStore('admin',{fixtureFinancialCount:count});
 for(const table of ['insurance_policies','subscribers','wallet_ledger']){
   expect((await read(admin,table)).data).toHaveLength(count);
   const head=await admin.fetchLocal(base+table+'?select=id',{method:'HEAD',headers:{Prefer:'count=exact'}});
   expect(head.headers.get('Content-Range').split('/')[1]).toBe(String(count));
   expect((await admin.fetchLocal(base+table,{method:'POST',body:JSON.stringify({})})).status).toBe(403);
 }
 const org=createIsolatedDemoStore('org_admin',{fixtureFinancialCount:count});
 for(const table of ['insurance_policies','subscribers','wallet_ledger','ivisit_main_wallet']) expect((await read(org,table)).data).toHaveLength(0);
 expect((await read(org,'organization_wallets')).data).toHaveLength(1);
 expect((await read(createIsolatedDemoStore('admin'),'subscribers')).data).toHaveLength(0);
});

test('opt-in notification receipt fixture keeps recipient and financial scope separate, ordinary Demo unchanged',async()=>{
 const store=createIsolatedDemoStore('org_admin',{fixtureNotificationReceipt:true,scenario:{},isolatePersonas:true});
 const rows=(await read(store,'notifications')).data;
 const own=rows.find(r=>r.title==='Synthetic receipt ready');
 const outside=rows.find(r=>r.title==='Historical out-of-scope receipt');
 expect(own).toBeTruthy();expect(outside).toBeTruthy();expect(rows.every(r=>r.user_id===store.user.id)).toBe(true);
 expect(own.event_key).toBe(`payment:${own.target_id}:status:completed`);
 expect(rows.some(r=>r.title==='Foreign recipient fixture')).toBe(false);
 const payments=(await read(store,'payments')).data;
 expect(payments.find(row=>row.id===own.target_id)).toMatchObject({user_id:store.user.id,status:'completed'});
 expect(payments.some(row=>row.id===outside.target_id)).toBe(false);
 const request=await store.fetchLocal(base+'notifications?id=eq.'+own.id+'&user_id=eq.'+store.user.id+'&dismissed_at=is.null',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({read:true})});
 expect(request.ok).toBe(true);expect((await read(store,'notifications')).data.find(r=>r.id===own.id).read).toBe(true);
 const normal=createIsolatedDemoStore('org_admin',{scenario:{},isolatePersonas:true});expect((await read(normal,'notifications')).data).toHaveLength(7);
});

test('ordinary hosted Demo has scoped and reconcilable wallet analytics without a QA fixture',async()=>{
 const scenario={};
 const admin=createIsolatedDemoStore('admin',{scenario,isolatePersonas:true});
 const [wallet]=(await read(admin,'ivisit_main_wallet')).data;
 expect(wallet).toMatchObject({currency:'USD'});
 const response=await admin.fetchLocal(base+'wallet_ledger?wallet_id=eq.'+wallet.id+'&order=created_at.asc');
 const rows=await response.json();
 expect(rows).toHaveLength(12);
 expect(rows.some(r=>r.transaction_type==='credit')).toBe(true);
 expect(rows.some(r=>r.transaction_type==='debit')).toBe(true);
 expect(rows.reduce((sum,r)=>sum+(r.transaction_type==='credit'?r.amount:-r.amount),0)).toBe(wallet.balance);
 expect(new Set(rows.map(r=>r.created_at.slice(0,10))).size).toBeGreaterThan(1);
 expect(rows.some(r=>Date.now()-Date.parse(r.created_at)<60_000)).toBe(true);
 const org=createIsolatedDemoStore('org_admin',{scenario,isolatePersonas:true});
 expect((await read(org,'ivisit_main_wallet')).data).toHaveLength(0);
 expect((await read(org,'wallet_ledger')).data).toHaveLength(0);
 expect((await read(org,'organization_wallets')).data).toHaveLength(1);
});
test('support submission demo receiver admits exact owner, denies mismatched scope and dispatcher',async()=>{
 const scenario={};
 const org=createIsolatedDemoStore('org_admin',{scenario,isolatePersonas:true});
 const payload={subject:'Synthetic request',message:'Synthetic narrative',category:'general',priority:'normal',user_id:org.user.id,organization_id:org.profile.organization_id,assigned_to:null,status:'open'};
 const post=async(store,row)=>store.fetchLocal(base+'support_tickets',{method:'POST',headers:{'Content-Type':'application/json',accept:'application/vnd.pgrst.object+json'},body:JSON.stringify([row])});
 expect((await post(org,{...payload,user_id:'spoofed'})).status).not.toBe(201);
 expect((await post(org,{...payload,organization_id:null})).status).not.toBe(201);
 const saved=await post(org,payload);expect(saved.status).toBe(201);
 expect(await saved.json()).toMatchObject(payload);
 const admin=createIsolatedDemoStore('admin',{scenario,isolatePersonas:true});
 expect((await read(admin,'support_tickets')).data).toHaveLength(1);
 const dispatcher=createIsolatedDemoStore('dispatcher',{scenario,isolatePersonas:true});
 expect((await post(dispatcher,{...payload,user_id:dispatcher.user.id,organization_id:dispatcher.profile.organization_id})).status).not.toBe(201);
 expect((await read(dispatcher,'support_tickets')).data).toHaveLength(0);
});
