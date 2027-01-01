import { searchService } from './searchService';
import { getUserDirectoryRecord } from './profiles/usersPageRead';
import { supabase } from '../lib/supabase';
import { getCurrentUser,applyAuthFilter } from './authService';
jest.mock('../lib/supabase',()=>({supabase:{from:jest.fn(),rpc:jest.fn()}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn(),applyAuthFilter:jest.fn((query)=>query)}));
const id='00000000-0000-0000-0000-000000000001',org='00000000-0000-0000-0000-000000000002',actorId='00000000-0000-0000-0000-000000000003';
const actor={id:actorId,role:'org_admin',organization_id:org};
const record={id,organization_id:org,full_name:'Demo User',role:'provider',email:'synthetic@example.invalid',phone:'synthetic'};
const stats={total:1,provider:1,org_admin:0,patient:0,verified:0};
const page=rows=>({data:{data:rows,count:rows.length,stats,statsError:null},error:null});
beforeEach(()=>{jest.clearAllMocks();applyAuthFilter.mockImplementation(query=>query);supabase.rpc.mockResolvedValue(page([]));});
test('search requires resolved management scope and projects only safe identity and navigation fields',async()=>{
  expect(await searchService.searchUsers('demo',5,{role:'provider'})).toEqual([]);
  expect(await searchService.searchUsers('demo',5,{role:'org_admin'})).toEqual([]);
  expect(supabase.from).not.toHaveBeenCalled();
  supabase.rpc.mockResolvedValueOnce(page([record]));
  const rows=await searchService.searchUsers('demo',5,actor);
  expect(supabase.rpc).toHaveBeenCalledWith('console_users_directory',expect.objectContaining({p_organization_id:org,p_search:'demo',p_limit:5}));
  expect(rows).toHaveLength(1);expect(rows[0].path).toBe(`/users?id=${id}`);
  expect(rows[0].user).not.toHaveProperty('email');expect(rows[0].user).not.toHaveProperty('phone');
  expect(supabase.from).not.toHaveBeenCalled();
});
test('exact record lookup rejects invalid ids, non-management, cross-org responses and absent rows',async()=>{
  expect(await getUserDirectoryRecord('not-id')).toBeNull();getCurrentUser.mockResolvedValueOnce({role:'viewer'});expect(await getUserDirectoryRecord(id)).toBeNull();expect(supabase.from).not.toHaveBeenCalled();
  getCurrentUser.mockResolvedValue(actor);
  expect(await getUserDirectoryRecord(id,{organization_id:'00000000-0000-0000-0000-000000000099'})).toBeNull();
  supabase.rpc.mockResolvedValueOnce(page([{...record,organization_id:'00000000-0000-0000-0000-000000000099'}]));
  await expect(getUserDirectoryRecord(id)).rejects.toThrow('Scoped user directory response unavailable');
  supabase.rpc.mockResolvedValueOnce(page([]));expect(await getUserDirectoryRecord(id)).toBeNull();
  supabase.rpc.mockResolvedValueOnce(page([record]));expect(await getUserDirectoryRecord(id)).toEqual({...record,directory_private_fields_omitted:true});
  expect(supabase.rpc).toHaveBeenLastCalledWith('console_users_directory',expect.objectContaining({p_record_id:id,p_organization_id:org,p_limit:1}));expect(supabase.from).not.toHaveBeenCalled();
});
test('user projection failures are propagated for searchAll category error reporting',async()=>{
  const failure=new Error('scope query failed');supabase.rpc.mockResolvedValueOnce({data:null,error:failure});
  await expect(searchService.searchUsers('demo',5,actor)).rejects.toThrow('scope query failed');
});
