import {handleDemoStaffSchedule as run} from './staffSchedulingFixture';
const now=new Date('2026-12-26T10:00:00Z');
const actor={id:'a',role:'org_admin',organization_id:'o'};
const fixture=()=>({hospitals:[{id:'h',organization_id:'o',timezone:'Africa/Lagos',timezone_confirmed_at:now.toISOString(),timezone_confirmation_source:'manual'}],doctors:[{id:'d',hospital_id:'h',name:'Dr Test'}],visits:[],doctor_schedules:[]});
const draft={p_doctor_id:'d',p_date:'2026-12-27',p_start_time:'09:00',p_end_time:'11:00',p_shift_type:'day',p_is_available:true};
it('returns exact readback; rejects overlaps, out-of-scope, and booked deletion; removes verified shift',()=>{
 const world=fixture(),id='shift';
 expect(run('upsert_doctor_schedule',draft,actor,world,now,()=>id)).toMatchObject({id,doctor_id:'d',timezone:'Africa/Lagos'});
 expect(run('get_console_doctor_schedules',{p_hospital_id:'h',p_from_date:'2026-12-26',p_to_date:'2027-01-08'},actor,world,now)).toEqual([expect.objectContaining({schedule_id:id,hospital_id:'h',scheduled_timezone:'Africa/Lagos'})]);
 expect(run('upsert_doctor_schedule',draft,actor,world,now)).toMatchObject({id});
 expect(()=>run('upsert_doctor_schedule',{...draft,p_start_time:'10:00'},actor,world,now)).toThrow('overlaps');
 expect(()=>run('delete_doctor_schedule',{p_schedule_id:id},{...actor,organization_id:'other'},world,now)).toThrow('Unauthorized');
 world.visits.push({doctor_id:'d',care_mode:'in_person',status:'upcoming',scheduled_start_at:'2026-12-27T08:30:00Z',scheduled_end_at:'2026-12-27T08:45:00Z'});
 expect(()=>run('delete_doctor_schedule',{p_schedule_id:id},actor,world,now)).toThrow('booked');
 world.visits=[];expect(run('delete_doctor_schedule',{p_schedule_id:id},actor,world,now)).toBe(true);
});

it('checked local demo receipt is idempotent and stale original edit cannot replace newer shift',()=>{
 const world=fixture(), id='shift';
 const request={...draft,p_schedule_id:null,p_expected_revision:{}};
 const created=run('upsert_doctor_schedule_checked',request,actor,world,now,()=>id);
 const rev={updated_at:created.updated_at,date:created.date,start_time:created.start_time,end_time:created.end_time,shift_type:created.shift_type,is_available:created.is_available};
 const next={...request,p_schedule_id:id,p_expected_revision:rev,p_is_available:false};
 const changed=run('upsert_doctor_schedule_checked',next,actor,world,new Date(now.getTime()+1000));
 expect(changed.is_available).toBe(false);
 expect(run('upsert_doctor_schedule_checked',next,actor,world,new Date(now.getTime()+2000))).toEqual(changed);
 expect(()=>run('upsert_doctor_schedule_checked',{...next,p_is_available:true},actor,world,now)).toThrow('SCHEDULE_REFRESH_REQUIRED');
 expect(world.doctor_schedules).toHaveLength(1);
});
