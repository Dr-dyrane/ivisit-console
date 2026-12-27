import { searchService } from './searchService';
import { getUserDirectoryRecord } from './profiles/usersPageRead';
import { supabase } from '../lib/supabase';
import { getCurrentUser,applyAuthFilter } from './authService';
jest.mock('../lib/supabase',()=>({supabase:{from:jest.fn(),rpc:jest.fn().mockResolvedValue({data:[]})}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn(),applyAuthFilter:jest.fn((query)=>query)}));
const id='00000000-0000-0000-0000-000000000001',org='00000000-0000-0000-0000-000000000002';
const actor={role:'org_admin',organization_id:org};
const record={id,organization_id:org,full_name:'Demo User',role:'provider'};
const chain=data=>{const q={};['select','eq','or'].forEach(k=>q[k]=jest.fn(()=>q));q.limit=jest.fn().mockResolvedValue({data,error:null});q.maybeSingle=jest.fn().mockResolvedValue({data,error:null});return q;};
beforeEach(()=>{jest.clearAllMocks();applyAuthFilter.mockImplementation(query=>query);supabase.rpc.mockResolvedValue({data:[]});});
test('search requires a resolved management scope before requesting any user records',async()=>{
  expect(await searchService.searchUsers('demo',5,{role:'provider'})).toEqual([]);
  expect(await searchService.searchUsers('demo',5,{role:'org_admin'})).toEqual([]);
  expect(supabase.from).not.toHaveBeenCalled();
  const q=chain([record,{...record,id:'other',organization_id:'other-org'}]);supabase.from.mockReturnValueOnce(q);
  const rows=await searchService.searchUsers('demo',5,actor);
  expect(applyAuthFilter).toHaveBeenCalledWith(q,actor,{userIdField:'id',orgIdField:'organization_id'});
  expect(rows).toHaveLength(1);expect(rows[0].path).toBe(`/users?id=${id}`);
  expect(q.select.mock.calls[0][0]).not.toMatch(/email|phone|payout/);
});
test('exact record lookup rejects invalid ids, non-management, and cross-org rows',async()=>{
  expect(await getUserDirectoryRecord('not-id')).toBeNull();getCurrentUser.mockResolvedValueOnce({role:'viewer'});expect(await getUserDirectoryRecord(id)).toBeNull();expect(supabase.from).not.toHaveBeenCalled();
  getCurrentUser.mockResolvedValue(actor);const q=chain({...record,organization_id:'other-org'});supabase.from.mockReturnValueOnce(q);expect(await getUserDirectoryRecord(id)).toBeNull();
  expect(q.eq).toHaveBeenCalledWith('id',id);expect(applyAuthFilter).toHaveBeenCalledWith(q,actor,{userIdField:'id',orgIdField:'organization_id'});
  supabase.from.mockReturnValueOnce(chain(record));expect(await getUserDirectoryRecord(id)).toEqual(record);
});

test('user projection failures are propagated for searchAll category error reporting',async()=>{
  const q=chain([]); const failure=new Error('scope query failed');q.limit.mockResolvedValue({data:null,error:failure});supabase.from.mockReturnValueOnce(q);
  await expect(searchService.searchUsers('demo',5,actor)).rejects.toThrow('scope query failed');
});
