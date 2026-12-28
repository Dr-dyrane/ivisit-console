import { canReviewStaffDeparture, departStaffForReview } from './staffDepartureReview';
import { supabase, localReviewEnabled } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
jest.mock('../../lib/supabase',()=>({localReviewEnabled:true,supabase:{rpc:jest.fn()}}));
jest.mock('../authService',()=>({getCurrentUser:jest.fn()}));
const record={id:'staff',role:'provider',organization_id:'org',updated_at:'2026-12-27T04:00:00Z'};
const actor={id:'admin',role:'org_admin',organization_id:'org'};
const scope={actorId:actor.id,actorRole:actor.role,organizationId:actor.organization_id,record};
beforeEach(()=>{jest.clearAllMocks();getCurrentUser.mockResolvedValue(actor);});
test('review entry strictly scoped',()=>{
  expect(localReviewEnabled).toBe(true);
  expect(canReviewStaffDeparture(scope)).toBe(true);
  expect(canReviewStaffDeparture({...scope,enabled:false})).toBe(false);
  expect(canReviewStaffDeparture({...scope,organizationId:'other'})).toBe(false);
  expect(canReviewStaffDeparture({...scope,actorId:record.id})).toBe(false);
});
test('requires fresh actor and exact receipt',async()=>{
  const receipt={success:true,profile_id:record.id,staff_departed_at:'2026-12-28T04:00:00Z'};
  supabase.rpc.mockResolvedValueOnce({data:receipt});
  await expect(departStaffForReview(record)).resolves.toBe(receipt);
  expect(getCurrentUser).toHaveBeenCalledWith({force:true});
  expect(supabase.rpc).toHaveBeenCalledWith('depart_organization_staff',{p_target_profile_id:record.id,p_expected_organization_id:'org',p_expected_updated_at:record.updated_at});
  supabase.rpc.mockResolvedValueOnce({data:{...receipt,profile_id:'other'}});
  await expect(departStaffForReview(record)).rejects.toThrow('could not be confirmed');
});
test('denies out-of-scope without RPC',async()=>{
  getCurrentUser.mockResolvedValueOnce({...actor,organization_id:'other'});
  await expect(departStaffForReview(record)).rejects.toThrow('unavailable');
  expect(supabase.rpc).not.toHaveBeenCalled();
});
