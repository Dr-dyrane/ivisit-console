// Setup guidance is never an operational-readiness or booking authorization.
// Each completed item is derived from a persisted, scoped record/read.
export const getSetupScope = profile => {
  const scope=profile?.organization_scope;
  if(profile?.role!=='org_admin'||scope?.state!=='ready'||!scope.organizationId||profile.organization_id!==scope.organizationId)return null;
  const ids=Array.isArray(scope.facilityIds)?scope.facilityIds.filter(Boolean):[];
  const id=scope.primaryFacilityId;
  if(!id||!ids.includes(id))return null;
  return {organizationId:scope.organizationId,hospitalId:id,verification:scope.verificationStatus};
};
const text = x => typeof x==='string'&&Boolean(x.trim());
const number = x => (typeof x==='number'||(typeof x==='string'&&Boolean(x.trim())))&&Number.isFinite(Number(x));
const validCoordinates=h=>number(h.latitude)&&number(h.longitude)&&Math.abs(Number(h.latitude))<=90&&Math.abs(Number(h.longitude))<=180;
const item=(id,label,state,detail,section)=>({id,label,state,detail,section});
export function buildHospitalSetup({scope,hospital,pricing,staffCount=null,initialInventoryEnabled=false}){
  if(!scope||hospital?.id!==scope.hospitalId||hospital?.organization_id!==scope.organizationId)return null;
  const services=Array.isArray(hospital.service_types)?hospital.service_types.filter(text):[];
  const isHospital=hospital.provider_type==='hospital';
  const bedService=isHospital||services.some(s=>s.toLowerCase()==='bed');
  const fleetService=services.some(s=>s.toLowerCase()==='ambulance')||(isHospital&&number(hospital.ambulances_count)&&Number(hospital.ambulances_count)>0);
  const requiredServices=isHospital?['bed',...(fleetService?['ambulance']:[])]:services;
  const profileDone=text(hospital.name)&&text(hospital.phone);
  const locationDone=text(hospital.address)&&validCoordinates(hospital);
  const items=[
    item('profile','Facility profile',profileDone?'complete':'todo',profileDone?'Name and contact saved':'Add facility contact','location'),
    item('location','Location',locationDone?'complete':'todo',locationDone?'Address and map saved':'Confirm address and map','location'),
  ];
  if(!isHospital)items.push(item('services','Care services',services.length?'complete':'unknown',services.length?'Services recorded':'Service metadata not reported',null));
  if(bedService){
    const cap=number(hospital.total_beds)&&Number(hospital.total_beds)>0;
    const reported=number(hospital.available_beds)&&Number(hospital.available_beds)>=0&&Number(hospital.available_beds)<=Number(hospital.total_beds);
    items.push(item('beds','Bed capacity',cap&&reported?'complete':'todo',cap&&reported?String(Number(hospital.available_beds))+' reported available · capacity recorded':initialInventoryEnabled&&isHospital&&hospital.provider_source==='manual_seed'&&Number(hospital.total_beds)===0?'Record total and available beds':'Record bed capacity','beds'));
    if(!initialInventoryEnabled&&isHospital&&hospital.provider_source==='manual_seed'&&scope.verification!=='verified'&&Number(hospital.available_beds)===0)items.push(item('availability','Initial bed availability','blocked','No free beds reported. Initial availability publication is not available in Console.',null));
  }
  if(fleetService){
    const known=number(hospital.ambulances_count)&&Number(hospital.ambulances_count)>=0;
    const hasFleet=known&&Number(hospital.ambulances_count)>0;
    items.push(item('fleet','Ambulance fleet',hasFleet?'complete':known?'todo':'unknown',hasFleet?'Vehicles reported · readiness separate':known?'Add a vehicle':'Fleet not reported','fleet'));
  }else if(isHospital)items.push(item('fleet','Ambulance fleet','optional','Register a vehicle if your hospital operates ambulances','fleet'));
  const pricesVerified=pricing?.facility?.id===hospital.id&&pricing?.facility?.organization_id===scope.organizationId&&Array.isArray(pricing.rows);
  const rates=pricesVerified?pricing.rows.filter(r=>r.hospitalId===hospital.id&&number(r.amount)&&Number(r.amount)>=0):null;
  const missingRooms=pricesVerified&&Array.isArray(pricing.configurable)?pricing.configurable.filter(row=>row.hospitalId===hospital.id&&row.family==='room'&&row.source==='unconfigured'):[];
  const coverage=rates&&missingRooms.length===0&&requiredServices.length>0&&requiredServices.every(service=>{
    const id=service.trim().toLowerCase();
    return rates.some(rate=>id==='bed'?rate.family==='room':rate.family==='service'&&rate.type?.toLowerCase()===id);
  });
  items.push(item('pricing','Service pricing',rates===null?'unknown':coverage?'complete':'todo',rates===null?'Check rates':coverage?'Rates available for listed services':missingRooms.length?'Review missing bed rates':'Review missing service rates','pricing'));
  const staffKnown=number(staffCount)&&Number(staffCount)>=0;
  items.push(item('team','Organization care team',staffKnown?(Number(staffCount)>0?'complete':'todo'):'unknown',staffKnown?(Number(staffCount)>0?'Staff records available':'Review staff setup'):'Check team',null));
  const verified=scope.verification==='verified'&&(hospital.verification_status==='verified'||(hospital.verification_status==null&&hospital.verified===true));
  const verifyState=verified?'complete':scope.verification==='changes_requested'?'todo':scope.verification==='pending'||hospital.verification_status==='pending'?'pending':'unknown';
  items.push(item('verify','Verification',verifyState,verified?'Organization and facility verified':verifyState==='pending'?'Awaiting review':verifyState==='todo'?'Changes requested':'Check verification',null));
  const completed=items.filter(i=>i.state==='complete').length;
  return {name:hospital.name,items,completed,total:items.filter(i=>i.state!=='optional').length,hospitalId:hospital.id};
}

// Setup intent is scoped to the exact linked facility; no client URL may
// grant an edit capability or choose an arbitrary section.
export function getHospitalSetupIntent(profile, search) {
 const scope=getSetupScope(profile);
 const params=new URLSearchParams(search);
 const section=params.get('setup');
 if(!scope||params.get('id')!==scope.hospitalId||!['information','location','beds','pricing','fleet'].includes(section))return null;
 return {...scope,section,facilityIds:[scope.hospitalId]};
}

// The next unfinished, authorized step leads the checklist. Pending review is
// never presented as work the administrator can complete themselves.
export function getHospitalSetupPresentation(items, canNavigate) {
  const remaining = items.filter(item => item.state !== 'complete');
  const next = ['todo', 'unknown'].flatMap(state => remaining.filter(item => item.state === state)).find(canNavigate) ?? null;
  return { next, remaining: remaining.filter(item => item !== next), saved: items.filter(item => item.state === 'complete') };
}
