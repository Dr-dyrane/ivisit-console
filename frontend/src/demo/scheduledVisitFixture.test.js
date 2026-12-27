import {createDemoScheduledVisits,canReadDemoScheduledVisit,transitionDemoScheduledVisit} from './scheduledVisitFixture';
const now=new Date('2026-12-26T12:00:00Z'),id=x=>String(x),doctor={id:'d',profile_id:'clin',specialization:'General',name:'Demo doctor'},facility={id:'h',organization_id:'o',name:'Demo facility'},patient={id:'p',full_name:'Demo patient'};
const world=()=>({hospitals:[facility],doctors:[doctor],visits:createDemoScheduledVisits({id,doctor,facility,patient,organizationId:'o',now})});
const admin={role:'admin',id:'a'},org={role:'org_admin',organization_id:'o',id:'o'},other={role:'org_admin',organization_id:'x',id:'x'};
const action=(world,actor,i,a)=>transitionDemoScheduledVisit({p_visit_id:world.visits[i].id,p_action:a},actor,world,now);
test('scoped synthetic records and terminal transitions preserve unrelated rows',()=>{
 const w=world();expect(canReadDemoScheduledVisit(w.visits[0],other,w)).toBe(false);
 expect(()=>action(w,other,0,'start')).toThrow('Unauthorized');
 expect(action(w,org,0,'start').visit.status).toBe('in_progress');
 expect(action(w,admin,0,'complete').visit.status).toBe('completed');
 expect(()=>action(w,admin,0,'start')).toThrow('clinical window');
 expect(action(w,org,6,'no_show').visit.lifecycle_state).toBe('no_show');
 expect(action(w,org,1,'cancel').visit.status).toBe('cancelled');
 expect(w.visits[2].status).toBe('upcoming');
 expect(()=>action(w,admin,2,'reschedule')).toThrow('No clinician');
 expect(w.visits[2].status).toBe('upcoming');
});
