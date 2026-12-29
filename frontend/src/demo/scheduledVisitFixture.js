// Synthetic-only review data and exact simple lifecycle transitions. Source:
// canonical transition_scheduled_visit in 0100. No live transport.
const MS=60000;
export function createDemoScheduledVisits({id,facility,organizationId,doctor,patient,now=new Date(),paging=false}){
 const base=Math.floor(now.getTime()/(15*MS))*15*MS;
 return [
  ['upcoming','upcoming',15],
  ['upcoming','upcoming',120],
  ['upcoming','upcoming',1440],
  ['upcoming','upcoming',2880],
  ['upcoming','upcoming',4320],
  ['upcoming','upcoming',5760],
  ['upcoming','upcoming',-60],
  ['in_progress','in_progress',-15],
  ['completed','completed',-1440],
  ['cancelled','no_show',-2880],
  ...(paging ? Array.from({length:35},(_,i)=>['upcoming','upcoming',7200+i*1440]) : []),
 ].map(([status,lifecycle_state,delta],index)=>{
  const start=new Date(base+delta*MS),end=new Date(start.getTime()+30*MS);
  return {id:id(2400+index),display_id:'APT-DEMO-'+(index+1),request_id:null,user_id:patient.id,doctor_id:doctor.id,hospital_id:facility.id,organization_id:organizationId,care_mode:'in_person',type:'consultation',specialty:doctor.specialization,doctor_name:doctor.name,hospital_name:facility.name,date:start.toISOString().slice(0,10),scheduled_start_at:start.toISOString(),scheduled_end_at:end.toISOString(),scheduled_timezone:'Africa/Lagos',status,lifecycle_state,lifecycle_updated_at:now.toISOString(),created_at:now.toISOString(),updated_at:now.toISOString(),patient,doctor_record:doctor,hospital_record:{id:facility.id,name:facility.name,timezone:'Africa/Lagos'}};
 });
}
export function canReadDemoScheduledVisit(visit,actor,world){
 const facility=world.hospitals.find(h=>h.id===visit.hospital_id), doctor=world.doctors.find(d=>d.id===visit.doctor_id);
 return Boolean(facility&&doctor&&!visit.request_id&&visit.care_mode&&visit.scheduled_start_at&&(actor.role==='admin'||(actor.role==='org_admin'&&actor.organization_id&&actor.organization_id===facility.organization_id)||(actor.role==='provider'&&actor.id===doctor.profile_id)||(actor.role==='patient'&&actor.id===visit.user_id)));
}
// The local Prefilled exception is narrower than general scheduled care.
export function activeDemoDoctor(world, id, organizationId) {
  const matches = world.profiles.filter(profile => profile.id === id);
  const profile = matches[0];
  return matches.length === 1 && id && organizationId && profile.organization_id === organizationId &&
    profile.role === 'provider' && profile.provider_type === 'doctor' && profile.is_active === true &&
    profile.staff_departed_at == null ? profile : null;
}

export function canCompletePrefilledVisit(args, actor, world) {
  if (args?.p_action !== 'complete' || !args.p_visit_id ||
      Object.keys(args).some(key => !['p_action', 'p_visit_id', 'p_reason'].includes(key)) ||
      (args.p_reason != null && typeof args.p_reason !== 'string')) return false;
  // A replaced profile invalidates the old session, even if the UUID is unchanged.
  if (activeDemoDoctor(world, actor.id, actor.organization_id) !== actor) return false;
  const visit = world.visits.find(row => row.id === args.p_visit_id);
  if (!visit || visit.request_id !== null || visit.care_mode !== 'in_person' ||
      visit.status !== 'in_progress' || visit.lifecycle_state !== 'in_progress' ||
      !visit.scheduled_start_at || !Number.isFinite(Date.parse(visit.scheduled_start_at)) ||
      visit.organization_id !== actor.organization_id) return false;
  const doctor = world.doctors.find(row => row.id === visit.doctor_id);
  const hospital = world.hospitals.find(row => row.id === visit.hospital_id);
  return Boolean(doctor && hospital && doctor.profile_id === actor.id &&
    doctor.hospital_id === hospital.id && hospital.organization_id === actor.organization_id &&
    visit.doctor_record?.id === doctor.id && visit.doctor_record.profile_id === actor.id);
}

export function transitionDemoScheduledVisit(p,actor,world,now=new Date()){
 const visit=world.visits.find(v=>v.id===p.p_visit_id);
 if(!visit||!canReadDemoScheduledVisit(visit,actor,world))throw Error('Unauthorized: scheduled visit outside actor scope');
 const action=p.p_action,operator=['admin','org_admin'].includes(actor.role),clinician=actor.role==='provider',patient=actor.role==='patient';
 const start=Date.parse(visit.scheduled_start_at),end=Date.parse(visit.scheduled_end_at),time=now.getTime();
 let status,lifecycle;
 if(String(p.p_reason||'').length>500)throw Error('Reason cannot exceed 500 characters');
 if(action==='cancel'){
  if(!operator&&!patient)throw Error('Unauthorized: cancellation outside actor scope');
  if(visit.status!=='upcoming')throw Error('Only an upcoming visit can be cancelled');
  if(patient&&start<=time+120*MS)throw Error('Patient cancellation closes 2 hours before the visit');
  status=lifecycle='cancelled';
 }else{
  if(action==='reschedule')throw Error('No clinician is available for the new slot in this isolated fixture');
  if(!operator&&!clinician)throw Error('Unauthorized: assigned clinician or schedule administrator required');
  if(action==='start'){
   if(visit.status!=='upcoming'||time<start-30*MS||time>end+30*MS)throw Error('Visit can start only within its clinical window');
   status=lifecycle='in_progress';
  }else if(action==='complete'){
   if(visit.status!=='in_progress')throw Error('Only an in-progress visit can be completed');
   status=lifecycle='completed';
  }else if(action==='no_show'){
   if(visit.status!=='upcoming'||time<start+15*MS)throw Error('No-show is available 15 minutes after an upcoming visit starts');
   status='cancelled';lifecycle='no_show';
  }else throw Error('Valid scheduled visit and action are required');
 }
 Object.assign(visit,{status,lifecycle_state:lifecycle,updated_at:now.toISOString(),lifecycle_updated_at:now.toISOString()});
 return {visit};
}
