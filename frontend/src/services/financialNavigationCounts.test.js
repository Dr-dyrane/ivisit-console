import { getWalletNavigationCount } from './wallet/pageData';
import { getInsuranceNavigationCount } from './insurance/policyProjection';
import { supabase } from '../lib/supabase';

jest.mock('../lib/supabase',()=>({supabase:{from:jest.fn(),functions:{invoke:jest.fn()},rpc:jest.fn()}}));
jest.mock('./supabaseHelpers',()=>({withRetry:operation=>operation()}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));

const org='11111111-1111-4111-8111-111111111111';
const actor={id:'sample',role:'org_admin',organization_id:org};
function builder(result) {
 const q={select:jest.fn(()=>q),eq:jest.fn(()=>q),abortSignal:jest.fn(()=>q)};
 q.then=(yes,no)=>Promise.resolve(result).then(yes,no);
 return q;
}
beforeEach(()=>jest.clearAllMocks());
test('payments badge uses count-only canonical own-organization query',async()=>{
 const q=builder({count:0,error:null});
 supabase.from.mockReturnValue(q);
 const ctrl=new AbortController();
 await expect(getWalletNavigationCount(actor,ctrl.signal)).resolves.toBe(0);
 expect(supabase.from).toHaveBeenCalledWith('payments');
 expect(q.select).toHaveBeenCalledWith('id',{count:'exact',head:true});
 expect(q.eq).toHaveBeenCalledWith('organization_id',org);
 expect(q.abortSignal).toHaveBeenCalledWith(ctrl.signal);
 expect(supabase.functions.invoke).not.toHaveBeenCalled();
 expect(supabase.rpc).not.toHaveBeenCalled();
});
test('missing or unauthorized scope never reads and missing count is not zero',async()=>{
 await expect(getWalletNavigationCount({...actor,organization_id:'unknown'})).rejects.toThrow('scope');
 await expect(getWalletNavigationCount({...actor,role:'provider'})).rejects.toThrow('scope');
 await expect(getInsuranceNavigationCount(actor)).rejects.toThrow('scope');
 expect(supabase.from).not.toHaveBeenCalled();
 const q=builder({count:null,error:null});supabase.from.mockReturnValue(q);
 await expect(getWalletNavigationCount({id:'sample',role:'admin'})).rejects.toThrow('unavailable');
 expect(q.eq).not.toHaveBeenCalled();
});
test('insurance count means policies only, exact admin query, cancellation prevents reads',async()=>{
 const q=builder({count:3,error:null});
 supabase.from.mockReturnValue(q);
 await expect(getInsuranceNavigationCount({id:'sample',role:'admin'})).resolves.toBe(3);
 expect(supabase.from).toHaveBeenCalledWith('insurance_policies');
 expect(q.select).toHaveBeenCalledWith('id',{count:'exact',head:true});
 expect(q.eq).not.toHaveBeenCalled();
 const ctl=new AbortController();ctl.abort();
 await expect(getInsuranceNavigationCount({id:'sample',role:'admin'},ctl.signal)).rejects.toBeDefined();
 expect(supabase.from).toHaveBeenCalledTimes(1);
});
