import { searchService } from './searchService';
import { supabase } from '../lib/supabase';
jest.mock('../lib/supabase',()=>({supabase:{from:jest.fn()}}));
const org='00000000-0000-4000-8000-000000000001';
const hospital='00000000-0000-4000-8000-000000000002';
const other='00000000-0000-4000-8000-000000000003';
describe('Staff search uses management directory scope and compact identity',()=>{
 let projection;
 beforeEach(()=>{projection={select:jest.fn().mockReturnThis(),eq:jest.fn().mockReturnThis(),in:jest.fn().mockReturnThis(),or:jest.fn().mockReturnThis(),limit:jest.fn().mockResolvedValue({data:[{id:'d',name:'Demo',specialization:'Care',hospital_id:hospital,status:null}],error:null})};supabase.from.mockReset().mockReturnValue(projection);});
 it.each([undefined,{role:'viewer'},{role:'provider'},{role:'patient'},{role:'org_admin'},{role:'org_admin',organization_id:org},{role:'org_admin',organization_id:org,hospital_ids:[]},{role:'org_admin',organization_id:org,hospital_ids:['invalid']}])('fails closed before query for %p',async profile=>{expect(await searchService.searchDoctors('Demo',50,profile)).toEqual([]);expect(supabase.from).not.toHaveBeenCalled();});
 it('uses exact resolved hospital filters before applying limit',async()=>{const result=await searchService.searchDoctors('Demo',50,{role:'org_admin',organization_id:org,hospital_ids:[hospital,other]});expect(projection.in).toHaveBeenCalledWith('hospital_id',[hospital,other]);expect(projection.in.mock.invocationCallOrder[0]).toBeLessThan(projection.limit.mock.invocationCallOrder[0]);expect(result[0].doctor.status).toBe('unknown');expect(result[0].path).toBe('/doctors?id=d');expect(projection.select.mock.calls[0][0]).not.toMatch(/phone|email|rating/);});
 it('preserves authorized actual case count and identity image, including zero',async()=>{projection.limit.mockResolvedValue({data:[{id:'d',name:'Demo',current_patients:0,image:'https://example.test/staff.png'}],error:null});const [result]=await searchService.searchDoctors('Demo',20,{role:'admin'});expect(result.doctor.current_patients).toBe(0);expect(result.doctor.image).toBe('https://example.test/staff.png');expect(projection.select.mock.calls[0][0]).toContain('current_patients');expect(projection.select.mock.calls[0][0]).toContain('image');});
 it('scope single facility and do not scope platform admin',async()=>{await searchService.searchDoctors('Demo',50,{role:'org_admin',organization_id:org,hospital_ids:[hospital]});expect(projection.eq).toHaveBeenCalledWith('hospital_id',hospital);projection.eq.mockClear();await searchService.searchDoctors('Demo',50,{role:'admin'});expect(projection.eq).not.toHaveBeenCalled();});
});
