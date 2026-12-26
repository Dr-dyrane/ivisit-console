import {searchService} from './searchService';
import {supabase} from '../lib/supabase';
jest.mock('../lib/supabase',()=>({supabase:{from:jest.fn()}}));
const O='00000000-1111-4000-8000-000000000002',H='00000000-1111-4000-8000-000000000003';
describe('Fleet search uses the directory scope and minimal row projection',()=>{
 let projection;
 beforeEach(()=>{
  projection={select:jest.fn().mockReturnThis(),eq:jest.fn().mockReturnThis(),or:jest.fn().mockReturnThis(),order:jest.fn().mockReturnThis(),limit:jest.fn().mockResolvedValue({data:[{id:'unit',call_sign:'A01',status:'available',type:'BLS'}],error:null})};
  supabase.from.mockReset().mockReturnValue(projection);
 });
 it('matches direct ownership and legacy facility fallback before applying search and limit',async()=>{
   const [result]=await searchService.searchAmbulances('A01',8,{role:'org_admin',organization_id:O,hospital_ids:[H]});
   expect(projection.or).toHaveBeenNthCalledWith(1,`organization_id.eq.${O},and(organization_id.is.null,hospital_id.in.(${H}))`);
   expect(projection.or).toHaveBeenNthCalledWith(2,'call_sign.ilike.%A01%,vehicle_number.ilike.%A01%,license_plate.ilike.%A01%');
   expect(projection.select.mock.calls[0][0]).not.toMatch(/profile_id|current_call|crew|phone/);
   expect(result.ambulance).toMatchObject({id:'unit',call_sign:'A01',status:'available',type:'BLS'});
 });
 it.each([undefined,{role:'org_admin'},{role:'provider',provider_type:'driver'},{role:'patient'},{role:'viewer'}])('does not query fleet for %p',async profile=>{
   expect(await searchService.searchAmbulances('A01',8,profile)).toEqual([]);
   expect(supabase.from).not.toHaveBeenCalled();
 });
});
