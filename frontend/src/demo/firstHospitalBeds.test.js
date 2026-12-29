import {Request,Response,Headers} from 'whatwg-fetch';
import {randomUUID} from 'crypto';
import {createIsolatedDemoStore} from './recoveredDemoStore';
import {createCleanStart} from './cleanStart';
import {createDemoRoster} from './userRoster';
import {installPreviewDemoStore,supabase} from '../lib/supabase';
import {loadValidatedProfile} from '../contexts/auth/authIdentityProjection';
import {reviewOrganizationEvidence} from '../services/orgVerificationService';
import {getCurrentUser,primeCurrentUserCache} from '../services/authService';
import {previewHospitalSubmit} from '../components/pages/hospitals/hospitalCreatePreviewService';
import {buildHospitalCreateCommand} from '../components/pages/hospitals/hospitalCreateModel';
import {loadIviBedFacilities} from '../services/hospitals/iviBedCapacity';
import {loadBedCapacity,changeBedCapacity} from '../services/hospitals/recoveredBedInventory';

// Select the in-memory transport. No mocked hospital, identity, approval or inventory calls.
jest.mock('./demoSession',()=>({readHostedDemoSession:()=>true}));
beforeAll(()=>{
  Object.assign(global,{Request,Response,Headers});
  if(!global.crypto)global.crypto={randomUUID};
  else if(!global.crypto.randomUUID)global.crypto.randomUUID=randomUUID;
});

test.each([['prefilled',false],['clean',false],['prefilled',true],['clean',true]])('%s (before approval: %s): registration to first beds and fresh readback',async (mode,beforeApproval)=>{
  const scenario=mode==='clean'?createCleanStart():{};
  const enter=role=>{
    const store=createIsolatedDemoStore(role,{scenario,isolatePersonas:true});
    installPreviewDemoStore(store);
    primeCurrentUserCache(store.user,store.profile);
    return store;
  };
  if (mode==='clean') {
    const fresh=enter('org_admin');
    expect(fresh.profile.organization_id).toBeNull();
    expect(fresh.setup.create('First Beds Practice')).toBe(true);
    const scoped=enter('org_admin');
    expect(scoped.setup.approve(scoped.profile.organization_id)).toBe(false);
    expect(enter('admin').setup.approve(scoped.profile.organization_id)).toBe(true);
  }
  const {profile:owner}=enter('org_admin');
  const command=buildHospitalCreateCommand({orgId:owner.organization_id,name:'First Beds Synthetic',
    address:'New Test Road',lat:5.12345,lon:8.12345,documents:[{documentType:'registration',
      storagePath:'onboarding/'+owner.id+'/synthetic.pdf',mimeType:'application/pdf',sizeBytes:12,originalName:'synthetic.pdf'}]});
  const receipt=await previewHospitalSubmit(owner,command,null);
  const id=receipt.facilityId;
  expect(receipt.outcome).toBe('verification_pending');
  expect(owner.hospital_ids).not.toContain(id);
  const fresh=await loadValidatedProfile(owner.id);
  expect(fresh.hospital_ids).toContain(id);
  expect(fresh.organization_scope.facilityIds).toContain(id);
  expect((await getCurrentUser({force:true})).hospital_ids).toContain(id);
  await expect(loadIviBedFacilities(owner)).rejects.toMatchObject({outcome:'blocked'});
  expect((await loadIviBedFacilities(fresh)).filter(h=>h.id===id)).toHaveLength(1);
  const pending=await loadBedCapacity(id);
  const change={next:'12',initialAvailable:'10',initialIcu:'2'};
  const raw=snapshot=>supabase.rpc('update_hospital_by_admin',{target_hospital_id:id,payload:{
    total_beds:12,available_beds:10,icu_beds_available:2,initial_bed_inventory:{
      version:'initial-bed-inventory-v1',expected_updated_at:snapshot.updatedAt,expected_bed_availability:snapshot.bedAvailability}}});
  expect(pending).toMatchObject({total:0,available:0,offline:true,approvalRequired:false});
  if (beforeApproval) {
    expect((await raw({...pending,updatedAt:'stale'})).error).toBeTruthy();
    expect((await changeBedCapacity({...change,snapshot:pending})).confirmed).toBe(true);
    expect((await raw(pending)).error).toBeTruthy();
    enter('org_admin');
    expect(await loadBedCapacity(id)).toMatchObject({hospitalId:id,total:12,available:10,icu:2,
      bedAvailability:{standard:8,icu:2,available:10,total:12},offline:true,bookingEligible:false,dispatchEligible:false});
    const {data:row}=await supabase.from('hospitals').select('*').eq('id',id).single();
    expect(row).toMatchObject({verified:false,verification_status:'pending',management_activation_pending:true,
      status:'offline',emergency_eligible:false,booking_eligible:false,dispatch_eligible:false});
    return;
  }
  const approve=()=>supabase.rpc('update_hospital_by_admin',{target_hospital_id:id,payload:{verified:true,verification_status:'verified'}});
  expect((await approve()).error).toBeTruthy();
  const {profile:reviewer}=enter('admin');
  const {data:doc}=await supabase.from('organization_verification_documents').select('*').eq('facility_id',id).single();
  expect(doc).toMatchObject({organization_id:owner.organization_id,uploaded_by:owner.id,review_status:'pending'});
  expect((await approve()).error).toBeTruthy();
  const decision=await reviewOrganizationEvidence(doc.id,'accept','',{
    actorId:reviewer.id,organizationId:owner.organization_id,facilityClaimId:null});
  expect(decision).toMatchObject({documentId:doc.id,status:'accepted',reviewedBy:reviewer.id});
  expect((await approve()).error).toBeNull();
  enter('org_empty');
  await expect(loadBedCapacity(id)).rejects.toMatchObject({code:'facility_denied'});
  expect((await raw(pending)).error).toBeTruthy();
  const {profile:after}=enter('org_admin');
  expect(after.id).toBe(owner.id);
  const snapshot=await loadBedCapacity(id);
  expect(snapshot).toMatchObject({hospitalId:id,total:0,available:0,icu:0,offline:true,approvalRequired:false});
  expect((await raw({...snapshot,updatedAt:'stale'})).error).toBeTruthy();
  const saved=await changeBedCapacity({...change,snapshot});
  expect(saved.confirmed).toBe(true);
  expect((await raw(snapshot)).error).toBeTruthy();
  // Recreate the actor against the same Demo tables. A hard reload intentionally resets Demo.
  const {profile:remounted}=enter('org_admin');
  expect(remounted.hospital_ids).toContain(id);
  expect(await loadBedCapacity(id)).toMatchObject({hospitalId:id,organizationId:owner.organization_id,
    total:12,available:10,icu:2,bedAvailability:{standard:8,icu:2,available:10,total:12},
    offline:true,bookingEligible:false,dispatchEligible:false});
  const {data:rows}=await supabase.from('hospitals').select('*').eq('name',command.p_name);
  expect(rows).toEqual([expect.objectContaining({id,verified:true,management_activation_pending:false,status:'offline'})]);
  if (mode==='clean') {
    const roster=createDemoRoster(scenario,remounted,true);
    expect(roster.list()).toEqual([]);
    roster.save({intendedRole:'provider',providerType:'driver',name:'Practice Driver',email:'driver@example.invalid',organizationId:owner.organization_id});
    const drivers=await supabase.rpc('get_eligible_ambulance_responders',{p_organization_id:owner.organization_id});
    expect(drivers.data).toEqual([]);
    const unitId=randomUUID();
    const {error}=await supabase.from('ambulances').insert([{id:unitId,organization_id:owner.organization_id,
      hospital_id:id,type:'BLS',call_sign:'CLEAN-01',license_plate:'DEMO-CLEAN',crew:[]}]);
    expect(error).toBeNull();
    const {data:unit}=await supabase.from('ambulances').select('*').eq('id',unitId).single();
    expect(unit).toMatchObject({id:unitId,hospital_id:id,profile_id:null});
    const nearby=await supabase.rpc('nearby_ambulances',{user_lat:5.12,user_lng:8.12});
    expect(nearby.data).toEqual([]);
    const afterSwitch=enter('org_admin');
    expect(createDemoRoster(scenario,afterSwitch.profile,true).list()).toHaveLength(1);
    const {data:savedUnit}=await supabase.from('ambulances').select('*').eq('id',unitId).single();
    expect(savedUnit).toMatchObject({id:unitId,profile_id:null});
  }
});
