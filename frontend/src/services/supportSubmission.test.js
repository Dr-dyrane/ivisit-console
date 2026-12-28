import {createSupportTicket} from './supportTicketsService';
import {getCurrentUser} from './authService';
import {supabase} from '../lib/supabase';
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('../lib/supabase',()=>({supabase:{from:jest.fn()}}));
jest.mock('./supabaseHelpers',()=>({withAudit:(_event,_resource,fn)=>fn()}));
const actor={id:'11111111-1111-4111-8111-111111111111',role:'org_admin',organization_id:'22222222-2222-4222-8222-222222222222'};
const draft={subject:'Test subject',message:'Test description',category:'technical',priority:'normal'};
const options={actor,isCurrent:()=>true};
const receipt={...draft,id:'33333333-3333-4333-8333-333333333333',user_id:actor.id,organization_id:actor.organization_id,status:'open',assigned_to:null};
let insert,single;
beforeEach(()=>{jest.clearAllMocks();getCurrentUser.mockResolvedValue(actor);single=jest.fn().mockResolvedValue({data:receipt,error:null});insert=jest.fn(()=>({select:()=>({single})}));supabase.from.mockReturnValue({insert});});
test('confirmed support caller uses a single canonical writer and exact receiver receipt', async()=>{
 await expect(createSupportTicket(draft,options)).resolves.toEqual(receipt);
 expect(insert).toHaveBeenCalledTimes(1);expect(insert).toHaveBeenCalledWith([{...draft,user_id:actor.id,organization_id:actor.organization_id,status:'open',assigned_to:null}]);
});
test.each(['patient','dispatcher','viewer','unknown'])('denies %s before sending',async role=>{
 await expect(createSupportTicket(draft,{...options,actor:{...actor,role}})).rejects.toMatchObject({code:'SUPPORT_NOT_SENT'});
 expect(supabase.from).not.toHaveBeenCalled();
});
test('denies changed principal and untrusted fields before sending',async()=>{
 getCurrentUser.mockResolvedValue({...actor,organization_id:null});
 await expect(createSupportTicket(draft,options)).rejects.toMatchObject({code:'SUPPORT_NOT_SENT'});
 await expect(createSupportTicket({...draft,user_id:'other'},options)).rejects.toMatchObject({code:'SUPPORT_NOT_SENT'});
 expect(supabase.from).not.toHaveBeenCalled();
});
test('an attempted but unconfirmed submit never exposes receiver error or retries',async()=>{
 single.mockResolvedValue({error:new Error('Private draft echo')});
 await expect(createSupportTicket(draft,options)).rejects.toMatchObject({code:'SUPPORT_UNCERTAIN',message:'Submission could not be confirmed. Check Support before creating another request.'});
 expect(insert).toHaveBeenCalledTimes(1);
});
test('current principal changes while preflight is pending: no receiver call', async()=>{
 let current=true;getCurrentUser.mockImplementation(async()=>{current=false;return actor;});
 await expect(createSupportTicket(draft,{actor,isCurrent:()=>current})).rejects.toMatchObject({code:'SUPPORT_NOT_SENT'});
 expect(supabase.from).not.toHaveBeenCalled();
});
test('malformed or mismatched receipt blocks success after the one write attempt',async()=>{
 single.mockResolvedValue({data:{...receipt,organization_id:null},error:null});
 await expect(createSupportTicket(draft,options)).rejects.toMatchObject({code:'SUPPORT_UNCERTAIN'});
 expect(insert).toHaveBeenCalledTimes(1);
});
