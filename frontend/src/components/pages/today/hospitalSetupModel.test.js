import {getSetupScope,buildHospitalSetup,getHospitalSetupPresentation} from './hospitalSetupModel';
const profile={role:'org_admin',organization_id:'org',organization_scope:{state:'ready',organizationId:'org',facilityIds:['h'],primaryFacilityId:'h',verificationStatus:'verified'}};
const scope=getSetupScope(profile);
const hospital={id:'h',organization_id:'org',name:'Northside',phone:'123',address:'Road',latitude:0,longitude:0,service_types:['bed','ambulance'],total_beds:12,available_beds:0,ambulances_count:2,verification_status:'verified'};
const pricing={facility:{id:'h',organization_id:'org'},rows:[{hospitalId:'h',amount:0,family:'room',type:'standard'},{hospitalId:'h',amount:0,family:'service',type:'ambulance'}]};
test('setup accepts only validated organization and primary facility scope',()=>{
  expect(getSetupScope({...profile,role:'provider'})).toBeNull();
  expect(getSetupScope({...profile,organization_id:'other'})).toBeNull();
  expect(getSetupScope({...profile,organization_scope:{...profile.organization_scope,primaryFacilityId:'foreign'}})).toBeNull();
  expect(buildHospitalSetup({scope,hospital:{...hospital,organization_id:'foreign'}})).toBeNull();
});
test('real saved facts drive resumable setup even when every bed is occupied',()=>{
  const model=buildHospitalSetup({scope,hospital,pricing,staffCount:2});
  expect(model.completed).toBe(model.total);
  expect(model.items.find(i=>i.id==='beds').state).toBe('complete');
  expect(model.items.find(i=>i.id==='pricing').state).toBe('complete');
  const incomplete=buildHospitalSetup({scope,hospital:{...hospital,phone:null,latitude:null},staffCount:null});
  expect(incomplete.items.filter(i=>i.state==='todo').map(i=>i.id)).toEqual(['profile','location']);
  expect(incomplete.items.filter(i=>i.state==='unknown').map(i=>i.id)).toEqual(['pricing','team']);
});
test('no bed or fleet requirement for a facility that does not offer those services',()=>{
  const model=buildHospitalSetup({scope,hospital:{...hospital,service_types:['consultation']}});
  expect(model.items.map(i=>i.id)).not.toContain('beds');
  expect(model.items.map(i=>i.id)).not.toContain('fleet');
});

test('partial pricing is not mistaken for configured service coverage',()=>{
 const model=buildHospitalSetup({scope,hospital,pricing:{...pricing,rows:pricing.rows.slice(0,1)},staffCount:2});
 expect(model.items.find(i=>i.id==='pricing').state).toBe('todo');
});
test('setup deep links are restricted to primary facility and known sections',()=>{
 const {getHospitalSetupIntent}=require('./hospitalSetupModel');
 expect(getHospitalSetupIntent(profile,'?id=h&setup=location')).toMatchObject({hospitalId:'h',section:'location'});
 expect(getHospitalSetupIntent(profile,'?id=other&setup=location')).toBeNull();
 expect(getHospitalSetupIntent(profile,'?id=h&setup=delete')).toBeNull();
});

test('seven of eight shows the one unsaved contact as the next action, with saved steps separated',()=>{
 const model=buildHospitalSetup({scope,hospital:{...hospital,phone:null},pricing,staffCount:2});
 expect(model.completed).toBe(7);
 const p=getHospitalSetupPresentation(model.items,item=>Boolean(item.section));
 expect(p.next).toMatchObject({id:'profile',detail:'Add facility contact',section:'location'});
 expect(p.remaining).toEqual([]);
 expect(p.saved).toHaveLength(7);
});
test('next step skips unactionable review and prioritizes unfinished work over unknown data',()=>{
 const items=[{id:'pending',state:'pending'},{id:'unknown',state:'unknown'},{id:'no-access',state:'todo'},{id:'action',state:'todo'},{id:'saved',state:'complete'}];
 const p=getHospitalSetupPresentation(items,item=>item.id!=='no-access');
 expect(p.next.id).toBe('action');
 expect(p.remaining.map(i=>i.id)).toEqual(['pending','unknown','no-access']);
 expect(p.saved.map(i=>i.id)).toEqual(['saved']);
});
