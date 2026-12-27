import { searchService } from './searchService';
import { supabase } from '../lib/supabase';

jest.mock('../lib/supabase', () => ({supabase:{from:jest.fn()}}));

describe('Hospital management search scope',()=>{
  let projection;
  beforeEach(()=>{
    projection={ select:jest.fn().mockReturnThis(),eq:jest.fn().mockReturnThis(),or:jest.fn().mockReturnThis(),limit:jest.fn().mockResolvedValue({ data:[{id:'facility',name:'Facility'}],error:null }) };
    supabase.from.mockReset().mockReturnValue(projection);
  });
  it('queries across organizations for platform administrators',async()=>{
    expect(await searchService.searchHospitals('facility',50,{role:'admin'})).toHaveLength(1);
    expect(projection.eq).not.toHaveBeenCalled();
  });
  it('preserves reported zero, unknown capacity, and retirement identity',async()=>{
    projection.limit.mockResolvedValue({data:[{id:'a',available_beds:0},{id:'b',retired_at:'2026-12-26'}],error:null});
    const [a,b]=await searchService.searchHospitals('facility',50,{role:'admin'});
    expect(a.hospital.available_beds).toBe(0);
    expect(b.hospital.available_beds).toBeNull();
    expect(b.hospital.retired_at).toBe('2026-12-26');
    expect(projection.select.mock.calls[0][0]).toContain('available_beds');
  });
  it('matches the organization directory before limit and results',async()=>{
    expect(await searchService.searchHospitals('facility',50,{role:'org_admin',organization_id:'org'})).toHaveLength(1);
    expect(projection.eq).toHaveBeenCalledWith('organization_id','org');
    expect(projection.eq.mock.invocationCallOrder[0]).toBeLessThan(projection.limit.mock.invocationCallOrder[0]);
  });
  it.each([undefined,{role:'org_admin'},{role:'viewer'},{role:'sponsor'},{role:'dispatcher'},{role:'patient'},{role:'provider',provider_type:'doctor'},{role:'provider',provider_type:'driver'}])('does not query management directory for %p',async profile=>{
    expect(await searchService.searchHospitals('facility',50,profile)).toEqual([]);
    expect(supabase.from).not.toHaveBeenCalled();
  });
});
