import {Request,Response,Headers} from 'whatwg-fetch';
import {randomUUID} from 'crypto';
import {createCleanStart} from './cleanStart';
import {createIsolatedDemoStore} from './recoveredDemoStore';
import {canPreviewHospitalCreate} from '../components/pages/hospitals/hospitalCreateModel';

beforeAll(()=>{
  Object.assign(global,{Request,Response,Headers});
  if(!global.crypto) global.crypto={randomUUID};
  else if(!global.crypto.randomUUID) global.crypto.randomUUID=randomUUID;
});
const enter=(scenario,role='org_admin')=>createIsolatedDemoStore(role,{scenario,isolatePersonas:true,populateReviewVisits:true});
const base='https://console-demo.invalid/rest/v1/';
const read=async(store,table)=>{
  const result=await store.fetchLocal(base+table+'?select=*');
  expect(result.status).toBe(200);
  return result.json();
};
const rpc=(store,name,payload)=>store.fetchLocal(base+'rpc/'+name,{method:'POST',body:JSON.stringify(payload)});
const add=(store,id)=>rpc(store,'request_additional_hospital',{
  p_organization_id:id,p_name:'Orchid Practice Hospital',p_address:'12 Fictional Crescent',
  p_latitude:6.5002,p_longitude:3.3102,p_documents:[{storagePath:'onboarding/'+store.profile.id+'/synthetic.pdf',mimeType:'application/pdf',sizeBytes:22}],
});

test('clean world starts without operations or a searchable seeded claim, independent of prefilled',async()=>{
  const fresh=createCleanStart(), prefilled={};
  const admin=enter(fresh,'admin'), seeded=enter(prefilled,'admin');
  expect((await read(seeded,'hospitals')).length).toBeGreaterThan(0);
  expect((await read(seeded,'emergency_requests')).length).toBeGreaterThan(0);
  for(const table of Object.keys(fresh.tables).filter(t=>t!=='profiles'))expect(await read(admin,table)).toEqual([]);
  expect(admin.events()).toEqual([]);
  expect(admin.setup.create('Ineligible')).toBe(false);
  const owner=enter(fresh);
  expect(canPreviewHospitalCreate(true,owner.profile)).toBe(false);
  expect(owner.setup.create('   ')).toBe(false);
  expect(owner.setup.create('Orchid Practice')).toBe(true);
  expect(owner.setup.create('Duplicate')).toBe(false);
  expect(enter(prefilled).setup).toBeUndefined();
  expect((await read(enter(prefilled,'admin'),'organizations')).some(o=>o.name==='Orchid Practice')).toBe(false);
});

test('separate platform review, pending first facility, exact readback and independent resets',async()=>{
  const fresh=createCleanStart();
  const first=enter(fresh);
  expect(first.setup.create('Orchid Practice')).toBe(true);
  const pending=enter(fresh);
  const id=pending.profile.organization_id;
  expect(canPreviewHospitalCreate(true,pending.profile)).toBe(false);
  expect(pending.setup.approve(id)).toBe(false);
  expect((await add(pending,id)).ok).toBe(false);
  const platform=enter(fresh,'admin');
  expect(platform.setup.approve(randomUUID())).toBe(false);
  expect(platform.setup.approve(id)).toBe(true);
  expect(platform.setup.approve(id)).toBe(false);
  const owner=enter(fresh);
  expect(owner.profile.id).toBe(first.profile.id);
  expect(canPreviewHospitalCreate(true,owner.profile)).toBe(true);
  expect((await rpc(owner,'get_demo_hospital_create_candidates',{p_organization_id:id,p_query:'Riverside'})).status).toBe(200);
  expect(await (await rpc(owner,'get_demo_hospital_create_candidates',{p_organization_id:id,p_query:'Riverside'})).json()).toEqual([]);
  expect((await add(owner,randomUUID())).ok).toBe(false);
  expect((await add(owner,id)).status).toBe(200);
  const [facility]=await read(owner,'hospitals');
  expect(facility).toMatchObject({name:'Orchid Practice Hospital',organization_id:id,total_beds:0,verified:false,dispatch_eligible:false,verification_status:'pending',status:'offline'});
  expect(await read(owner,'organization_verification_documents')).toEqual([expect.objectContaining({organization_id:id,facility_id:facility.id,uploaded_by:first.profile.id})]);
  for(const role of ['viewer','patient','dispatcher','driver']){
    const outsider=enter(fresh,role);
    expect(outsider.setup.organization).toBeUndefined();
    expect(outsider.setup.approve(id)).toBe(false);
    expect(outsider.setup.create('Other')).toBe(false);
    for(const table of ['organizations','hospitals','organization_verification_documents'])expect(await read(outsider,table)).toEqual([]);
    expect((await add(outsider,id)).ok).toBe(false);
  }
  expect((await owner.fetchLocal(base+'hospitals')).ok).toBe(false);
  const review=enter(fresh,'admin');
  expect(await read(review,'hospitals')).toEqual([facility]);
  expect((await read(review,'organizations'))[0].id).toBe(id);
  const restored=enter(fresh);
  expect(restored.profile.organization_scope.facilityIds).toEqual([facility.id]);
  expect((await read(restored,'hospitals'))).toEqual([facility]);
  restored.deactivate();
  const next=enter(createCleanStart());
  expect(next.profile.organization_id).toBeNull();
  expect(next.profile.id).not.toBe(restored.profile.id);
  expect(await read(next,'hospitals')).toEqual([]);
  expect((await add(restored,id)).ok).toBe(false);
  expect((await read(enter({},'admin'),'hospitals')).length).toBeGreaterThan(0);
});

test('new organization can assign an explicitly eligible fixture driver without inheriting readiness',async()=>{
  const scenario=createCleanStart();
  expect(enter(scenario).setup.create('Fleet Practice')).toBe(true);
  const platform=enter(scenario,'admin');
  const org=platform.setup.organization.id;
  expect(platform.setup.approve(org)).toBe(true);
  const owner=enter(scenario);
  expect((await add(owner,org)).ok).toBe(true);
  const [facility]=await read(owner,'hospitals');
  const vehicle={id:randomUUID(),organization_id:org,hospital_id:facility.id,call_sign:'UNIT-FRESH',license_plate:'PLATE-FRESH',type:'bls'};
  const created=await owner.fetchLocal(base+'ambulances',{method:'POST',body:JSON.stringify(vehicle)});
  expect(created.ok).toBe(true);
  const roster=async(store,organization)=>rpc(store,'get_eligible_ambulance_responders',{p_organization_id:organization});
  const staff=async(store,driver)=>rpc(store,'staff_ambulance_responder',{p_ambulance_id:vehicle.id,p_responder_id:driver});
  const ready=async store=>(await rpc(store,'get_ambulance_dispatch_readiness',{p_ambulance_id:vehicle.id})).json();
  const driver={id:randomUUID(),role:'provider',provider_type:'driver',onboarding_status:'complete',organization_id:org,full_name:'Fictional Eligible Driver'};
  const wrong={...driver,id:randomUUID(),organization_id:randomUUID()};
  const incomplete={...driver,id:randomUUID(),onboarding_status:'pending'};
  expect(await (await roster(owner,org)).json()).toEqual([]);
  // Inject actor rows in the unit test only: no account, invite, or UI provisioning.
  scenario.tables.profiles.push(driver,wrong,incomplete);
  expect((await roster(owner,wrong.organization_id)).ok).toBe(false);
  expect(await (await roster(owner,org)).json()).toEqual([expect.objectContaining({responder_id:driver.id})]);
  expect((await staff(owner,wrong.id)).ok).toBe(false);
  expect((await staff(owner,incomplete.id)).ok).toBe(false);
  expect((await ready(owner)).staffed).toBe(false);
  expect((await staff(owner,driver.id)).ok).toBe(true);
  const reopened=enter(scenario);
  expect((await read(reopened,'ambulances'))[0]).toMatchObject({id:vehicle.id,profile_id:driver.id,location:null});
  expect(scenario.tables.ambulance_staff_assignments).toEqual([expect.objectContaining({ambulance_id:vehicle.id,responder_id:driver.id,organization_id:org,status:'active'})]);
  expect(await ready(reopened)).toMatchObject({ready:false,staffed:true,responder_eligible:true,telemetry_fresh:false});
});

test('first hospital deferral stays bound to the live Clean Start owner and full tables', async () => {
  const scenario = createCleanStart();
  expect(enter(scenario).setup.create('Synthetic fleet')).toBe(true);
  const platform = enter(scenario, 'admin');
  const org = platform.setup.organization.id;
  expect(platform.setup.approve(org)).toBe(true);
  const owner = enter(scenario);
  expect((await add(owner, org)).ok).toBe(true);
  const { hospitals, organizations, profiles, ambulances } = scenario.tables;
  const station = hospitals[0];
  const allows = () => owner.setup.canDeferFirstUnit(station.id, org);
  expect(allows()).toBe(false);
  Object.assign(station, { verified: true, verification_status: 'verified' });
  expect(allows()).toBe(true);
  expect(owner.setup.canDeferFirstUnit(randomUUID(), org)).toBe(false);
  expect(owner.setup.canDeferFirstUnit(station.id, randomUUID())).toBe(false);
  for (const [record, field, value] of [
    [station, 'retired_at', '2026-12-01'], [station, 'organization_id', randomUUID()],
    [station, 'verified', false], [station, 'verification_status', 'pending'],
    [organizations[0], 'is_active', false], [organizations[0], 'verification_status', 'pending'],
    [organizations[0], 'org_admin_id', randomUUID()],
  ]) {
    const previous = record[field];
    record[field] = value;
    expect(allows()).toBe(false);
    record[field] = previous;
  }
  const actorIndex = profiles.findIndex(profile => profile.id === owner.profile.id);
  const actor = profiles[actorIndex];
  profiles[actorIndex] = { ...actor, is_active: false };
  expect(allows()).toBe(false);
  profiles[actorIndex] = actor;
  const orgRow = organizations[0];
  organizations[0] = { ...orgRow, verification_status: 'pending' };
  expect(allows()).toBe(false);
  organizations[0] = orgRow;
  expect(allows()).toBe(true);
  profiles.push({ role: 'provider', provider_type: 'driver', organization_id: org, onboarding_status: 'complete' });
  expect(allows()).toBe(false);
  profiles.pop();
  ambulances.push({ hospital_id: station.id, retired_at: '2026-12-01' });
  expect(allows()).toBe(false);
  ambulances.pop();
  expect(allows()).toBe(true);
  owner.deactivate();
  expect(allows()).toBe(false);
  for (const role of ['admin', 'dispatcher', 'doctor', 'driver', 'clinic', 'ambulance', 'ambulance_service',
    'paramedic', 'pharmacy', 'viewer', 'patient', 'sponsor']) {
    expect(enter(scenario, role).setup.canDeferFirstUnit(station.id, org)).toBe(false);
  }
});

test('an unstaffed first unit cannot receive a synthetic automatic offer even with fresh location', async () => {
  const scenario = createCleanStart();
  enter(scenario).setup.create('Synthetic dispatch control');
  const admin = enter(scenario, 'admin');
  const org = admin.setup.organization.id;
  admin.setup.approve(org);
  const owner = enter(scenario);
  expect((await add(owner, org)).ok).toBe(true);
  const world = scenario.tables;
  const hospital = world.hospitals[0];
  // Test-only positive prerequisites isolate the staffing gate from unrelated failures.
  Object.assign(hospital, { verified: true, verification_status: 'verified', dispatch_eligible: true });
  const vehicle = { id: randomUUID(), organization_id: org, hospital_id: hospital.id,
    call_sign: 'L01', license_plate: 'TEST-L01', type: 'BLS', crew: [] };
  expect((await owner.fetchLocal(base + 'ambulances', { method: 'POST', body: JSON.stringify(vehicle) })).ok).toBe(true);
  const unit = world.ambulances[0];
  Object.assign(unit, { location: { type: 'Point', coordinates: [3.31, 6.5] },
    location_received_at: new Date().toISOString(), telemetry_lease_expires_at: new Date(Date.now() + 45000).toISOString() });
  const request = { id: randomUUID(), hospital_id: hospital.id, service_type: 'ambulance',
    status: 'pending_approval', payment_status: 'pending' };
  const payment = { id: randomUUID(), emergency_request_id: request.id, payment_method: 'cash', status: 'pending' };
  world.emergency_requests.push(request);
  world.payments.push(payment);
  const result = await rpc(owner, 'console_approve_cash_and_fulfill', { p_request_id: request.id, p_payment_id: payment.id });
  expect(result.status).toBe(400);
  expect((await result.json()).message).toContain('No eligible ambulance');
  expect(world.emergency_responder_assignments).toHaveLength(0);
  expect(payment.status).toBe('pending');
  expect(unit).toMatchObject({ profile_id: null, current_call: null });
});
