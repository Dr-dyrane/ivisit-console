import { supabase } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
jest.mock('../../lib/supabase',()=>({supabase:{from:jest.fn(),rpc:jest.fn()},demoPreviewEnabled:false}));
jest.mock('../authService',()=>({getCurrentUser:jest.fn()}));
process.env.REACT_APP_PRICING_RETIREMENT_ENABLED='true';
const {previewFacilityPriceRemoval,confirmFacilityPriceRemoval,canRemoveFacilityPrice}=require('./facilityPricing');
const hospitalId='00000000-1111-4000-8000-000000000001';
const selected={id:'00000000-1111-4000-8000-000000000002',hospitalId,family:'room',type:'private',amount:50,source:'facility',updatedAt:'2026-12-26T10:00:00Z'};
const fallback={private:{amount:30,currency:'USD',source:'default',row_id:null}};
const receipt=preview=>({success:true,preview,hospital_id:hospitalId,target_id:selected.id,fallback});
beforeEach(()=>{
 jest.clearAllMocks();getCurrentUser.mockResolvedValue({role:'org_admin',organization_id:'org-one'});
 const q={select:()=>q,eq:()=>q,single:async()=>({data:{id:hospitalId,organization_id:'org-one'},error:null})};
 supabase.from.mockReturnValue(q);
 supabase.rpc.mockImplementation(async (_,args)=>({data:receipt(args.p_preview),error:null}));
});
test('previews and confirms exact facility override, preserving fallback receipt',async()=>{
 expect(canRemoveFacilityPrice(selected)).toBe(true);
 const quote=await previewFacilityPriceRemoval({hospitalId,selected});
 expect(quote).toEqual(fallback);
 await expect(confirmFacilityPriceRemoval({hospitalId,selected,fallback:quote})).resolves.toEqual(fallback);
 expect(supabase.rpc).toHaveBeenNthCalledWith(1,'retire_facility_pricing_override',{p_hospital_id:hospitalId,p_family:'room',p_target_id:selected.id,p_expected_amount:50,p_expected_updated_at:selected.updatedAt,p_preview:true,p_expected_fallback:null});
 expect(supabase.rpc).toHaveBeenNthCalledWith(2,'retire_facility_pricing_override',expect.objectContaining({p_preview:false,p_expected_fallback:fallback}));
});
test('rejects platform or unsupported rates and unauthorized actor before RPC',async()=>{
 expect(canRemoveFacilityPrice({...selected,hospitalId:null})).toBe(false);
 expect(canRemoveFacilityPrice({...selected,family:'service',type:'consultation'})).toBe(false);
 await expect(previewFacilityPriceRemoval({hospitalId,selected:{...selected,source:'fallback'}})).rejects.toMatchObject({code:'invalid_removal'});
 getCurrentUser.mockResolvedValue({role:'patient'});
 await expect(previewFacilityPriceRemoval({hospitalId,selected})).rejects.toMatchObject({code:'facility_denied'});
 expect(supabase.rpc).not.toHaveBeenCalled();
});
test('rejects changed, invalid or ambiguous fallback and never claims success',async()=>{
 supabase.rpc.mockResolvedValueOnce({data:{...receipt(true),fallback:{private:{...fallback.private,amount:0}}},error:null});
 await expect(previewFacilityPriceRemoval({hospitalId,selected})).rejects.toMatchObject({code:'removal_unconfirmed'});
 supabase.rpc.mockResolvedValueOnce({data:{...receipt(false),fallback:{private:{...fallback.private,amount:45}}},error:null});
 await expect(confirmFacilityPriceRemoval({hospitalId,selected,fallback})).rejects.toMatchObject({code:'removal_unconfirmed'});
 supabase.rpc.mockResolvedValueOnce({data:null,error:{message:'PRICE_FALLBACK_CHANGED'}});
 await expect(confirmFacilityPriceRemoval({hospitalId,selected,fallback})).rejects.toMatchObject({code:'removal_failed'});
});
