jest.mock('../lib/supabase',()=>({demoPreviewEnabled:true,supabase:{rpc:jest.fn()}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
import {supabase} from '../lib/supabase';
import {getCurrentUser} from './authService';
import {activeFleetOnly,canRequestFleetRetirement,retireFleetUnit} from './fleetRetirementService';
const id='00000000-0000-4000-8000-000000000001',org='00000000-0000-4000-8000-000000000002',actorId='00000000-0000-4000-8000-000000000003',stationId='00000000-0000-4000-8000-000000000004';
const ts='2026-12-26T22:00:00.987654Z',record={id,organization_id:org,hospital_id:stationId,status:'available',updated_at:ts},actor={id:actorId,organization_id:org,role:'org_admin'},station={id:stationId,organization_id:org};
beforeEach(()=>{jest.clearAllMocks();getCurrentUser.mockResolvedValue(actor);});
test('active projection uses marker, scoped mutation preserves exact reviewed timestamp and validates receipt',async()=>{
 const q={is:jest.fn().mockReturnThis()};expect(activeFleetOnly(q)).toBe(q);expect(q.is).toHaveBeenCalledWith('retired_at',null);
 const receipt={success:true,already_retired:false,ambulance_id:id,retired_at:ts,updated_at:ts,status:'offline',released_staffing_count:1};
 supabase.rpc.mockResolvedValue({data:receipt});expect(await retireFleetUnit(record,actorId,station)).toEqual(receipt);
 expect(supabase.rpc).toHaveBeenCalledTimes(1);expect(supabase.rpc).toHaveBeenCalledWith('retire_ambulance',{p_ambulance_id:id,p_expected_updated_at:ts});
});
test.each([{...actor,role:'dispatcher'},{...actor,organization_id:stationId},{...actor,id:stationId}])('fresh principal mismatch denies mutation',async wrong=>{
 getCurrentUser.mockResolvedValue(wrong);await expect(retireFleetUnit(record,actorId,station)).rejects.toMatchObject({code:'42501'});expect(supabase.rpc).not.toHaveBeenCalled();
});
test('retired, running and conflicting ownership records cannot initiate retirement',()=>{
 expect(canRequestFleetRetirement({...record,retired_at:ts},actor,station)).toBe(false);
 expect(canRequestFleetRetirement({...record,current_call:stationId},actor,station)).toBe(false);
 expect(canRequestFleetRetirement(record,actor,{...station,organization_id:stationId})).toBe(false);
});
test('ambiguous receipt never reports success or retries',async()=>{
 supabase.rpc.mockResolvedValue({data:{success:true,ambulance_id:id}});
 await expect(retireFleetUnit(record,actorId,station)).rejects.toThrow('Receipt'.toLowerCase());expect(supabase.rpc).toHaveBeenCalledTimes(1);
});
