import { searchService } from './searchService';
import { supabase } from '../lib/supabase';

jest.mock('../lib/supabase',()=>({supabase:{auth:{getUser:jest.fn()},from:jest.fn()}}));

describe('clear personal recent searches',()=>{
  let del,eq;
  beforeEach(()=>{
    eq=jest.fn().mockResolvedValue({error:null});
    del=jest.fn().mockReturnValue({eq});
    supabase.from.mockReset().mockReturnValue({delete:del});
    supabase.auth.getUser.mockReset().mockResolvedValue({data:{user:{id:'actor-id'}},error:null});
  });
  it('deletes only authenticated actor history, never shared trends or other records',async()=>{
    await searchService.clearRecentSearches();
    expect(supabase.from).toHaveBeenCalledTimes(1);
    expect(supabase.from).toHaveBeenCalledWith('search_history');
    expect(del).toHaveBeenCalledTimes(1);
    expect(eq).toHaveBeenCalledWith('user_id','actor-id');
  });
  it('fails closed without an authenticated user',async()=>{
    supabase.auth.getUser.mockResolvedValue({data:{user:null},error:null});
    await expect(searchService.clearRecentSearches()).rejects.toThrow('Sign in');
    expect(supabase.from).not.toHaveBeenCalled();
  });
  it('propagates auth and delete failures',async()=>{
    supabase.auth.getUser.mockResolvedValueOnce({data:{user:null},error:new Error('Expired')});
    await expect(searchService.clearRecentSearches()).rejects.toThrow('Expired');
    expect(supabase.from).not.toHaveBeenCalled();
    eq.mockResolvedValueOnce({error:new Error('Offline')});
    await expect(searchService.clearRecentSearches()).rejects.toThrow('Offline');
  });
});
