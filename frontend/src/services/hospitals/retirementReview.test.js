jest.mock('../../lib/supabase',()=>({demoPreviewEnabled:false,supabase:{rpc:jest.fn()}}));
jest.mock('../authService',()=>({getCurrentUser:jest.fn()}));
const env='REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED';
const old=process.env[env], oldDemo=process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO;
const id=n=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0');
const me=id(1), own=id(2), foreign=id(3), hospital={id:id(4),organization_id:own}, token=id(5);
const row={approval_type:'hospital_retirement',request_id:token,hospital_id:hospital.id,facility_name:'Test hospital',organization_id:own,requested_at:'2026-12-26T00:00:00Z',reason:'Review request',approval_available:false,ownership_changed:false};
const actor={id:me,role:'org_admin',organization_id:own};
function load(enabled=true,demo=false){
  jest.resetModules();
  if(enabled)process.env[env]='true';else delete process.env[env];
  if(demo)process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO='true';else delete process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO;
  const {supabase}=require('../../lib/supabase');
  const {getCurrentUser}=require('../authService');
  getCurrentUser.mockResolvedValue(actor);
  const api=require('./retirementReview');
  return {api,rpc:supabase.rpc,getCurrentUser};
}
afterAll(()=>{if(old===undefined)delete process.env[env];else process.env[env]=old;if(oldDemo===undefined)delete process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO;else process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO=oldDemo;});
test.each([[false,false],[true,true]])('flag and synthetic build are fail-closed (%s,%s)',async(enabled,demo)=>{
  const {api,rpc,getCurrentUser}=load(enabled,demo);
  expect(api.hospitalRetirementReviewLiveEnabled).toBe(false);
  await expect(api.listHospitalRetirementReviews(me)).rejects.toThrow('unavailable');
  await expect(api.requestHospitalRetirementReview(me,hospital,token,'Review')).rejects.toThrow('unavailable');
  await expect(api.resolveHospitalRetirementReview(me,row,'withdraw','Review')).rejects.toThrow('unavailable');
  expect(rpc).not.toHaveBeenCalled();expect(getCurrentUser).not.toHaveBeenCalled();
});
test.each(['dispatcher','provider','patient','viewer'])('staff and other roles denied before RPC: %s', async role=>{
  const {api,rpc,getCurrentUser}=load();getCurrentUser.mockResolvedValue({...actor,role});
  await expect(api.listHospitalRetirementReviews(me)).rejects.toThrow('unavailable');
  await expect(api.requestHospitalRetirementReview(me,hospital,token,'Review')).rejects.toThrow('unavailable');
  await expect(api.resolveHospitalRetirementReview(me,row,'withdraw','Review')).rejects.toThrow('unavailable');
  expect(rpc).not.toHaveBeenCalled();
});
test('org request uses exact canonical RPC params; foreign, stale actor and platform requests denied',async()=>{
  const {api,rpc,getCurrentUser}=load();
  rpc.mockResolvedValue({data:{state:'pending',request_id:token,approval_available:false}});
  expect(await api.requestHospitalRetirementReview(me,hospital,token,' Review ')).toEqual({state:'pending',request_id:token});
  expect(rpc).toHaveBeenCalledWith('request_hospital_retirement_review',{hid:hospital.id,expected_org:own,token,note:'Review'});
  await expect(api.requestHospitalRetirementReview(me,{...hospital,organization_id:foreign},token,'Review')).rejects.toThrow('unavailable');
  await expect(api.requestHospitalRetirementReview(id(99),hospital,token,'Review')).rejects.toThrow('unavailable');
  getCurrentUser.mockResolvedValue({...actor,role:'admin'});
  await expect(api.requestHospitalRetirementReview(me,hospital,token,'Review')).rejects.toThrow('unavailable');
  expect(rpc).toHaveBeenCalledTimes(1);
});
test('blocked and failed request receipt remain distinct; no invented success',async()=>{
  const {api,rpc}=load();
  rpc.mockResolvedValueOnce({data:{state:'blocked',approval_available:false,blockers:{additional_proof_required:true,open_requests:1}}})
    .mockResolvedValueOnce({data:{state:'pending',request_id:id(99),approval_available:false}})
    .mockResolvedValueOnce({data:{state:'pending',request_id:token,approval_available:true}})
    .mockResolvedValueOnce({error:{message:'private'}});
  expect(await api.requestHospitalRetirementReview(me,hospital,token,'Review')).toEqual({state:'blocked'});
  for(let i=0;i<3;i++)await expect(api.requestHospitalRetirementReview(me,hospital,token,'Review')).rejects.toThrow('could not be confirmed');
});
test('typed scope read validates before rendering; actual empty distinct from denied/error/malformed',async()=>{
  const {api,rpc,getCurrentUser}=load();
  rpc.mockResolvedValueOnce({data:[{...row,private_extra:'do not project'}]})
     .mockResolvedValueOnce({data:[]})
     .mockResolvedValueOnce({data:null})
     .mockResolvedValueOnce({error:{message:'Forbidden'}})
     .mockResolvedValueOnce({data:[{...row,organization_id:foreign}]})
     .mockResolvedValueOnce({data:[{...row,approval_available:true}]})
     .mockResolvedValueOnce({data:[row,row]})
     .mockResolvedValueOnce({data:[{...row,ownership_changed:true}]});
  expect(await api.listHospitalRetirementReviews(me)).toEqual([row]);expect(await api.listHospitalRetirementReviews(me)).toEqual([]);
  for(let i=0;i<6;i++)await expect(api.listHospitalRetirementReviews(me)).rejects.toThrow('could not be confirmed');
  getCurrentUser.mockResolvedValue({...actor,role:'admin'});
  rpc.mockResolvedValue({data:[{...row,organization_id:foreign,ownership_changed:true,facility_name:null}]});
  expect(await api.listHospitalRetirementReviews(me)).toEqual([{...row,organization_id:foreign,ownership_changed:true,facility_name:null}]);
});
test('own org withdraws, platform declines, never approves/deletes',async()=>{
  const {api,rpc,getCurrentUser}=load();
  rpc.mockResolvedValue({data:{state:'withdrawn',request_id:token}});
  expect(await api.resolveHospitalRetirementReview(me,row,'withdraw','Done')).toEqual({state:'withdrawn',request_id:token});
  expect(rpc).toHaveBeenCalledWith('resolve_hospital_retirement_review',{hid:hospital.id,token,decision:'withdraw',note:'Done'});
  for(const decision of ['decline','approve','delete'])await expect(api.resolveHospitalRetirementReview(me,row,decision,'Done')).rejects.toThrow('unavailable');
  await expect(api.resolveHospitalRetirementReview(me,{...row,organization_id:foreign},'withdraw','Done')).rejects.toThrow('unavailable');
  getCurrentUser.mockResolvedValue({...actor,role:'admin'});rpc.mockResolvedValue({data:{state:'declined',request_id:token}});
  expect(await api.resolveHospitalRetirementReview(me,{...row,organization_id:foreign,ownership_changed:true},'decline','Done')).toEqual({state:'declined',request_id:token});
  await expect(api.resolveHospitalRetirementReview(me,row,'approve','Done')).rejects.toThrow('unavailable');
  expect(rpc).toHaveBeenCalledTimes(2);
});
test('unexpected resolution receipt fails closed',async()=>{
  const {api,rpc}=load();rpc.mockResolvedValue({data:{state:'withdrawn',request_id:id(999)}});
  await expect(api.resolveHospitalRetirementReview(me,row,'withdraw','Done')).rejects.toThrow('could not be confirmed');
});
