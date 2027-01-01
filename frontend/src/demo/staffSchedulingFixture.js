// Local synthetic store only: canonical RPC shape; no live transport or synthetic availability in live mode.
import {addScheduleDateDays,getFacilityDateKey,isValidIanaTimezone,isScheduleTimezoneConfirmed,validateScheduleDraft} from '../services/staff-scheduling/projection';
export const schedulingCommands = ['get_console_doctor_schedules','upsert_doctor_schedule','upsert_doctor_schedule_checked','delete_doctor_schedule','confirm_hospital_timezone'];
const denied=()=>{throw Error('Unauthorized: facility outside schedule scope');};
const overlap=(a,b,c,d)=>a<d&&b>c;
const parts=(date,zone)=>Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date).map(p=>[p.type,p.value]));
const localMillis=(date,time,zone)=>{
 const text=date+'T'+time.slice(0,5),center=Date.parse(text+'Z');
 // PostgreSQL chooses standard time (later UTC occurrence) in a repeated hour.
 for(let offset=14*60;offset>=-14*60;offset-=15){
  const instant=center+offset*60000,p=parts(new Date(instant),zone);
  if(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`===text)return instant;
 }
 throw Error('Schedule boundaries must be valid facility-local times');
};
export function handleDemoStaffSchedule(command,p,actor,world,now=new Date(),uuid=()=>crypto.randomUUID()){
 if(!['admin','org_admin'].includes(actor.role))return denied();
 const facility=id=>world.hospitals.find(h=>h.id===id&&(actor.role==='admin'||h.organization_id===actor.organization_id));
 const doctor=id=>(world.doctors||[]).find(d=>d.id===id&&facility(d.hospital_id));
 world.doctor_schedules ||= [];
 const rows=world.doctor_schedules;
 if(command==='get_console_doctor_schedules'){
  if(p.p_hospital_id&&!facility(p.p_hospital_id))return denied();
  return rows.filter(r=>doctor(r.doctor_id)&&r.date>=p.p_from_date&&r.date<=p.p_to_date&&(!p.p_hospital_id||doctor(r.doctor_id).hospital_id===p.p_hospital_id)).map(r=>{
   const d=doctor(r.doctor_id),h=facility(d.hospital_id);
   return {...r,schedule_id:r.id,schedule_date:r.date,doctor_name:d.name,hospital_id:h.id,hospital_name:h.name,scheduled_timezone:r.timezone,timezone_confirmed_at:h.timezone_confirmed_at,timezone_confirmation_source:h.timezone_confirmation_source};
  });
 }
 if(command==='confirm_hospital_timezone'){
  const h=facility(p.p_hospital_id);if(!h)return denied();
  if(!isValidIanaTimezone(p.p_timezone))throw Error('Invalid IANA timezone');
  Object.assign(h,{timezone:p.p_timezone,timezone_confirmed_at:now.toISOString(),timezone_confirmation_source:'manual',timezone_confirmed_by:actor.id});
  return {hospital_id:h.id,timezone:h.timezone,timezone_confirmed_at:h.timezone_confirmed_at,timezone_confirmation_source:h.timezone_confirmation_source};
 }
 let existing=p.p_schedule_id?rows.find(r=>r.id===p.p_schedule_id):null;
 if(p.p_schedule_id&&(!existing||!doctor(existing.doctor_id)))return denied();
 const booked=(r,start,end,available)=>{
  if(!r)return false;
  const from=localMillis(r.date,r.start_time,r.timezone),to=localMillis(r.date,r.end_time,r.timezone);
  return (world.visits||[]).some(v=>v.doctor_id===r.doctor_id&&v.care_mode&&['upcoming','in_progress'].includes(v.status)&&overlap(Date.parse(v.scheduled_start_at),Date.parse(v.scheduled_end_at),from,to)&&(!available||Date.parse(v.scheduled_start_at)<start||Date.parse(v.scheduled_end_at)>end));
 };
 if(command==='delete_doctor_schedule'){
  if(!existing)return denied();
  if(booked(existing,null,null,false))throw Error('Schedule has active booked visits');
  world.doctor_schedules=rows.filter(r=>r.id!==existing.id);return true;
 }
 const checked=command==='upsert_doctor_schedule_checked';
 if(command!=='upsert_doctor_schedule'&&!checked)return denied();
 const d=doctor(p.p_doctor_id);if(!d||existing&&existing.doctor_id!==d.id)return denied();
 const h=facility(d.hospital_id);if(!isScheduleTimezoneConfirmed(h))throw Error('Facility timezone is not confirmed');
 const min=getFacilityDateKey(h.timezone,now),max=addScheduleDateDays(min,365);
 const draft={doctor_id:d.id,date:p.p_date,start_time:p.p_start_time,end_time:p.p_end_time,shift_type:p.p_shift_type};
 const errors=validateScheduleDraft(draft,{min,max});if(Object.keys(errors).length)throw Error(Object.values(errors)[0]);
 const start=localMillis(draft.date,draft.start_time,h.timezone),end=localMillis(draft.date,draft.end_time,h.timezone);
 if(end<=start)throw Error('Schedule must resolve to a positive facility-local window');
 const matches=(r,x)=>r.date===x.date&&r.start_time.slice(0,5)===x.start_time.slice(0,5)&&r.end_time.slice(0,5)===x.end_time.slice(0,5)&&r.shift_type===x.shift_type&&(r.is_available!==false)===(x.is_available!==false);
 if(!existing)existing=rows.find(r=>r.doctor_id===d.id&&r.date===draft.date&&r.start_time.slice(0,5)===draft.start_time.slice(0,5)&&r.end_time.slice(0,5)===draft.end_time.slice(0,5))||null;
 const identical=existing&&matches(existing,{...draft,is_available:p.p_is_available!==false});
 if(checked){
  const rev=p.p_expected_revision;
  if(!rev||typeof rev!=='object'||Array.isArray(rev)||(!p.p_schedule_id&&Object.keys(rev).length)||p.p_schedule_id&&(!rev.updated_at||!rev.date||!rev.start_time||!rev.end_time||!rev.shift_type||typeof rev.is_available!=='boolean'))throw Error('SCHEDULE_REFRESH_REQUIRED: reopen the shift');
  if(existing&&!identical&&(!p.p_schedule_id||existing.updated_at!==rev.updated_at||!matches(existing,rev)))throw Error('SCHEDULE_REFRESH_REQUIRED: shift changed; reopen the shift');
 }
 if(rows.some(r=>r.doctor_id===d.id&&r.id!==existing?.id&&r.date===draft.date&&overlap(r.start_time.slice(0,5),r.end_time.slice(0,5),draft.start_time.slice(0,5),draft.end_time.slice(0,5))))throw Error('Schedule overlaps an existing shift');
 if(booked(existing,start,end,p.p_is_available!==false))throw Error('Schedule change would remove active booked visits');
 if(identical)return existing;
 const row={...draft,id:existing?.id||uuid(),timezone:h.timezone,is_available:p.p_is_available!==false,updated_at:now.toISOString()};
 if(existing)Object.assign(existing,row);else rows.push(row);
 return row;
}
