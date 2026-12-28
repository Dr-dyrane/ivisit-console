import { canReviewStaffDeparture, departStaffForReview, staffDepartureModeEnabled } from './staffDepartureReview';
import { supabase, localReviewEnabled } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
jest.mock('../../lib/supabase',()=>({localReviewEnabled:true,demoPreviewEnabled:true,supabase:{rpc:jest.fn(),auth:{getSession:jest.fn()}}}));
jest.mock('../authService',()=>({getCurrentUser:jest.fn()}));
const record={id:'staff',role:'provider',organization_id:'org',updated_at:'2026-12-27T04:00:00Z'};
const actor={id:'admin',role:'org_admin',organization_id:'org'};
const scope={actorId:actor.id,actorRole:actor.role,organizationId:actor.organization_id,record};
beforeEach(()=>{jest.clearAllMocks();getCurrentUser.mockResolvedValue(actor);supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:actor.id}}}});});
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
  await expect(departStaffForReview(record,actor.id)).resolves.toBe(receipt);
  expect(getCurrentUser).toHaveBeenCalledWith({force:true});
  expect(supabase.rpc).toHaveBeenCalledWith('depart_organization_staff',{p_target_profile_id:record.id,p_expected_organization_id:'org',p_expected_updated_at:record.updated_at});
  supabase.rpc.mockResolvedValueOnce({data:{...receipt,profile_id:'other'}});
  await expect(departStaffForReview(record,actor.id)).rejects.toThrow('could not be confirmed');
});
test('denies out-of-scope without RPC',async()=>{
  getCurrentUser.mockResolvedValueOnce({...actor,organization_id:'other'});
  await expect(departStaffForReview(record,actor.id)).rejects.toThrow('unavailable');
  expect(supabase.rpc).not.toHaveBeenCalled();
});

test('denies session changes after the confirmation was displayed',async()=>{supabase.auth.getSession.mockResolvedValueOnce({data:{session:{user:{id:'other'}}}});await expect(departStaffForReview(record,actor.id)).rejects.toThrow('unavailable');expect(supabase.rpc).not.toHaveBeenCalled();});
test('live mode and local fixture are enabled; hosted demo cannot reach live',()=>{expect(staffDepartureModeEnabled(false,false)).toBe(true);expect(staffDepartureModeEnabled(true,true)).toBe(true);expect(staffDepartureModeEnabled(false,true)).toBe(false);});
test('blocks self, departed staff, elevated roles and unscoped actors',()=>{expect(canReviewStaffDeparture({...scope,record:{...record,staff_departed_at:'2026-12-28T04:00:00Z'}})).toBe(false);expect(canReviewStaffDeparture({...scope,record:{...record,role:'org_admin'}})).toBe(false);expect(canReviewStaffDeparture({...scope,actorRole:'dispatcher'})).toBe(false);expect(canReviewStaffDeparture({...scope,actorId:record.id})).toBe(false);});