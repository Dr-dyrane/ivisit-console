jest.mock('../../lib/supabase',()=>({demoPreviewEnabled:false}));
import {iviSessionScope,createIviMemory,rememberIviThread,forgetIviThreads,setIviMemoryEnabled} from './iviSessionMemory';
const user={id:'actor'},profile={id:'actor',role:'org_admin',organization_id:'org',hospital_ids:['b','a'],is_active:true,organization_scope:{facilityIds:['a','b']}};
const auth={user,profile,orgId:'org'};
const snapshot={turns:[{question:'Requests',response:{title:'Guide',body:'Open Requests.'}}]};
test('session scope separates auth identity, role, organization, facility, access and Demo',()=>{
 const baseline=iviSessionScope(auth);
 expect(iviSessionScope({...auth,profile:{...profile,hospital_ids:['a','b']}})).toBe(baseline);
 for(const other of [{...auth,user:{id:'new'}},{...auth,isIsolatedDemo:true},{...auth,profile:{...profile,role:'provider'}},{...auth,profile:{...profile,organization_id:'different'}},{...auth,profile:{...profile,is_active:false}},{...auth,profile:{...profile,organization_scope:{facilityIds:['b']}}},{...auth,profile:{...profile,staff_departed_at:'now'}}])expect(iviSessionScope(other)).not.toBe(baseline);
});
test('bounded session archive, scope mismatch, clear and delete cannot resurrect current thread',()=>{
 let memory=createIviMemory('a');
 for(let id=1;id<=12;id++)memory=rememberIviThread(memory,'a',id,snapshot);
 expect(memory.threads.map(t=>t.id)).toEqual([12,11,10,9,8,7,6,5]);
 expect(rememberIviThread(memory,'b',13,snapshot)).toBe(memory);
 memory=forgetIviThreads(memory,'a',[12]);
 expect(rememberIviThread(memory,'a',12,snapshot)).toBe(memory);
 memory=forgetIviThreads(memory,'a',memory.threads.map(t=>t.id));
 expect(memory.threads).toHaveLength(0);
 expect(rememberIviThread(memory,'a',11,snapshot)).toBe(memory);
 expect(rememberIviThread(memory,'a',13,snapshot).threads).toHaveLength(1);
});
test('pause preserves archived guides, excludes current conversation and only resumes new ones',()=>{
 let memory=rememberIviThread(createIviMemory('a'),'a',1,snapshot);
 memory=setIviMemoryEnabled(memory,'a',false,1);
 expect(memory.threads).toHaveLength(1);
 expect(rememberIviThread(memory,'a',2,snapshot)).toBe(memory);
 memory=setIviMemoryEnabled(memory,'a',true,2);
 expect(rememberIviThread(memory,'a',2,snapshot)).toBe(memory);
 expect(rememberIviThread(memory,'a',3,snapshot).threads.map(t=>t.id)).toEqual([3,1]);
});
