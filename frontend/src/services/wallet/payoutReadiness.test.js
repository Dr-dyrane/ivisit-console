import {getLivePayoutReadiness,isExactPayoutReadiness} from './payoutReadiness';
import {supabase} from '../../lib/supabase';
jest.mock('../../lib/supabase',()=>({demoPreviewEnabled:false,supabase:{auth:{getUser:jest.fn()},functions:{invoke:jest.fn()}}}));
const actorId='11111111-1111-4111-8111-111111111111',organizationId='22222222-2222-4222-8222-222222222222';
const ready=()=>({success:true,ready:true,mode:'live',actorId,organizationId,checkedAt:new Date().toISOString()});
beforeEach(()=>{jest.clearAllMocks();supabase.auth.getUser.mockResolvedValue({data:{user:{id:actorId}}});});
test('requires fresh scoped live readiness from same Edge',async()=>{const data=ready();supabase.functions.invoke.mockResolvedValue({data});await expect(getLivePayoutReadiness(actorId,organizationId)).resolves.toBe(data);expect(supabase.functions.invoke).toHaveBeenCalledWith('create-payout',{body:{action:'readiness',organization_id:organizationId}});});
test('rejects revoked/missing mode or actor/scope and expired provider checks',async()=>{for(const override of [{ready:false},{mode:'test'},{mode:undefined},{organizationId:'wrong'},{actorId:'wrong'},{checkedAt:new Date(Date.now()-61000).toISOString()},{checkedAt:'bad'}]){const data={...ready(),...override};expect(isExactPayoutReadiness(data,actorId,organizationId)).toBe(false);supabase.functions.invoke.mockResolvedValue({data});await expect(getLivePayoutReadiness(actorId,organizationId)).rejects.toThrow();}});
test('wrong authenticated actor fails before invoking provider',async()=>{supabase.auth.getUser.mockResolvedValue({data:{user:{id:'other'}}});await expect(getLivePayoutReadiness(actorId,organizationId)).rejects.toThrow();expect(supabase.functions.invoke).not.toHaveBeenCalled();});
