jest.mock('../lib/supabase',()=>({demoPreviewEnabled:false,supabase:{rpc:jest.fn()}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
const originalFlag=process.env.REACT_APP_AMBULANCE_RETIREMENT_ENABLED;
const originalDemo=process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO;
afterEach(()=>{if(originalFlag===undefined)delete process.env.REACT_APP_AMBULANCE_RETIREMENT_ENABLED;else process.env.REACT_APP_AMBULANCE_RETIREMENT_ENABLED=originalFlag;if(originalDemo===undefined)delete process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO;else process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO=originalDemo;});
test.each([['false','false',false],['true','true',false],['true','false',true]])('live retirement activation %s, synthetic mode %s',async(flag,synthetic,enabled)=>{
 process.env.REACT_APP_AMBULANCE_RETIREMENT_ENABLED=flag;
 process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO=synthetic;
 jest.resetModules();
 {
  const {fleetRetirementLiveEnabled,activeFleetOnly,retireFleetUnit}=require('./fleetRetirementService');
  const {supabase}=require('../lib/supabase');
  const {getCurrentUser}=require('./authService');
  expect(fleetRetirementLiveEnabled).toBe(enabled);
  const query={is:jest.fn().mockReturnThis()};
  expect(activeFleetOnly(query)).toBe(query);
  if(enabled){
   expect(query.is).toHaveBeenCalledWith('retired_at',null);
   const id='00000000-0000-4000-8000-000000000001',org='00000000-0000-4000-8000-000000000002',actorId='00000000-0000-4000-8000-000000000003';
   const updated_at='2026-12-26T22:00:00.987654Z';
   const record={id,organization_id:org,status:'available',updated_at};
   getCurrentUser.mockResolvedValue({id:actorId,role:'org_admin',organization_id:org});
   const receipt={success:true,already_retired:false,ambulance_id:id,retired_at:updated_at,updated_at,status:'offline',released_staffing_count:1};
   supabase.rpc.mockResolvedValue({data:receipt});
   await expect(retireFleetUnit(record,actorId)).resolves.toEqual(receipt);
   expect(supabase.rpc).toHaveBeenCalledWith('retire_ambulance',{p_ambulance_id:id,p_expected_updated_at:updated_at});
  }else{
   expect(query.is).not.toHaveBeenCalled();
   await expect(retireFleetUnit({},'')).rejects.toMatchObject({code:'42501'});
   expect(supabase.rpc).not.toHaveBeenCalled();
  }
 }
});
