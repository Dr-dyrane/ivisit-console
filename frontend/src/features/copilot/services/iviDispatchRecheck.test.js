import {runIviTurn} from './iviAgent';
import {prepareIviResponderOffer} from '../../../services/emergencyResponseService';
import {getCurrentUser} from '../../../services/authService';
import {getEmergencyRequest} from '../../../services/emergency/detailProjection';
import {getAmbulance} from '../../../services/ambulancesService';
import {supabase} from '../../../lib/supabase';
jest.mock('../../../lib/supabase',()=>({demoPreviewEnabled:true,supabase:{rpc:jest.fn()}}));
jest.mock('../../../services/authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('../../../services/emergency/detailProjection',()=>({getEmergencyRequest:jest.fn()}));
jest.mock('../../../services/ambulancesService',()=>({getAmbulance:jest.fn()}));
jest.mock('../../../services/emergency/lifecycleCommands',()=>({acceptEmergencyRequest:jest.fn()}));
jest.mock('../../../services/emergency/listQueries',()=>({listIviDispatchRequests:jest.fn()}));
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',c='33333333-3333-4333-8333-333333333333';
const scope={id:'dispatcher',role:'dispatcher',organization_id:'org',hospital_ids:['facility']};
const ride={id:b,display_id:'Ride B',status:'in_progress',service_type:'ambulance',payment_status:'completed',hospital_id:'facility',patient_location:{lat:6.5,lng:3.4}};
const queue={availability:'available',count:2,rows:[{id:a,label:'Ride A'},{id:b,label:'Ride B'}]};
function setup(){
 const input={intent:{action:'checkRide',index:1},seed:{dispatchMode:true,refs:[a,b]},tools:{canRead:jest.fn(()=>true)},
  readers:{dispatchQueue:jest.fn(async()=>queue),readiness:jest.fn((_,id)=>prepareIviResponderOffer(scope,id))},
  signal:new AbortController().signal,isCurrent:()=>true,trace:jest.fn()};
 return input;
}
beforeEach(()=>{
 jest.resetAllMocks();getCurrentUser.mockResolvedValue(scope);getEmergencyRequest.mockResolvedValue(ride);
 getAmbulance.mockResolvedValue({id:c,status:'available',organization_id:'org',call_sign:'Unit C'});
 supabase.rpc.mockImplementation(async key=>key==='nearby_ambulances'?{data:[{id:c,distance:1}]}:{data:{ready:true}});
});
test('queue → selected exact ride → fresh scope → candidate lookup, no write',async()=>{
 const input=setup();const result=await runIviTurn(input);
 expect(result).toMatchObject({selectedId:b,answer:{ready:true}});
 expect(input.readers.dispatchQueue.mock.invocationCallOrder[0]).toBeLessThan(getEmergencyRequest.mock.invocationCallOrder[0]);
 expect(getEmergencyRequest).toHaveBeenCalledWith(b);
 expect(getEmergencyRequest.mock.invocationCallOrder[0]).toBeLessThan(getCurrentUser.mock.invocationCallOrder[1]);
 expect(getCurrentUser.mock.invocationCallOrder[1]).toBeLessThan(supabase.rpc.mock.invocationCallOrder[0]);
});
test.each([{count:1,rows:[queue.rows[0]]},{count:2,rows:[...queue.rows].reverse()},{count:2,rows:[queue.rows[0],{id:c,label:'Ride C'}]}])('changed queue %o stops selected-ride and responder reads',async patch=>{
 const input=setup();input.readers.dispatchQueue.mockResolvedValue({...queue,...patch});
 expect((await runIviTurn(input)).answer.title).toBe('The queue changed');
 expect(input.readers.readiness).not.toHaveBeenCalled();expect(getEmergencyRequest).not.toHaveBeenCalled();
 expect(supabase.rpc).not.toHaveBeenCalled();
});
test('revoked permission during queue read prevents selected-ride lookup',async()=>{
 const input=setup();let allowed=true;input.tools.canRead.mockImplementation(()=>allowed);
 input.readers.dispatchQueue.mockImplementation(async()=>{allowed=false;return queue;});
 expect((await runIviTurn(input)).answer.title).toBe('Access unavailable');
 expect(input.readers.readiness).not.toHaveBeenCalled();expect(getEmergencyRequest).not.toHaveBeenCalled();expect(supabase.rpc).not.toHaveBeenCalled();
});
test('ride changed after queue read prevents nearby-responder lookup',async()=>{
 const input=setup();getEmergencyRequest.mockResolvedValue({...ride,payment_status:'pending'});
 expect((await runIviTurn(input)).answer.title).toBe('Readiness not confirmed');
 expect(input.readers.readiness).toHaveBeenCalledWith(expect.anything(),b);
 expect(supabase.rpc).not.toHaveBeenCalled();expect(getAmbulance).not.toHaveBeenCalled();
});
test('facility access revoked during ride read prevents nearby-responder lookup',async()=>{
 const input=setup();getCurrentUser.mockResolvedValueOnce(scope).mockResolvedValue({...scope,hospital_ids:[]});
 expect((await runIviTurn(input)).answer.title).toBe('Readiness not confirmed');
 expect(supabase.rpc).not.toHaveBeenCalled();expect(getAmbulance).not.toHaveBeenCalled();
});

test('Stop during selected ride read prevents starting the nearby lookup',async()=>{
 const controller=new AbortController();
 getEmergencyRequest.mockImplementationOnce(async()=>{controller.abort();return ride;});
 await expect(prepareIviResponderOffer(scope,b,{signal:controller.signal})).rejects.toMatchObject({name:'AbortError'});
 expect(supabase.rpc).not.toHaveBeenCalled();
});
test('Stop during nearby lookup prevents candidate and readiness reads',async()=>{
 const controller=new AbortController();
 supabase.rpc.mockImplementationOnce(async()=>{controller.abort();return {data:[{id:c}]};});
 await expect(prepareIviResponderOffer(scope,b,{signal:controller.signal})).rejects.toMatchObject({name:'AbortError'});
 expect(getAmbulance).not.toHaveBeenCalled();
 expect(supabase.rpc).toHaveBeenCalledTimes(1);
});
test('scope change during candidate read prevents further readiness calls',async()=>{
 let current=true;
 getAmbulance.mockImplementationOnce(async()=>{current=false;return {id:c,status:'available',organization_id:'org'};});
 await expect(prepareIviResponderOffer(scope,b,{isCurrent:()=>current})).rejects.toMatchObject({name:'AbortError'});
 expect(supabase.rpc).toHaveBeenCalledTimes(1);
});
test('mismatched candidate ID cannot lead to a readiness query',async()=>{
 getAmbulance.mockResolvedValueOnce({id:a,status:'available',organization_id:'org'});
 await expect(prepareIviResponderOffer(scope,b)).rejects.toThrow('temporarily unavailable');
 expect(supabase.rpc).toHaveBeenCalledTimes(1);
});
test('verified no candidates differs from an unavailable or partial lookup',async()=>{
 supabase.rpc.mockResolvedValueOnce({data:[]});
 expect(await prepareIviResponderOffer(scope,b)).toEqual({availability:'no_match',requestId:b});
 supabase.rpc.mockResolvedValueOnce({error:{code:'503'}});
 await expect(prepareIviResponderOffer(scope,b)).rejects.toThrow('temporarily unavailable');
 supabase.rpc.mockResolvedValueOnce({data:null});
 await expect(prepareIviResponderOffer(scope,b)).rejects.toThrow('temporarily unavailable');
});

test('partial responder readiness evidence must not be reported as an empty fleet',async()=>{
 supabase.rpc.mockImplementation(async key=>key==='nearby_ambulances'?{data:[{id:c}]}:{error:{code:'503'}});
 await expect(prepareIviResponderOffer(scope,b)).rejects.toThrow('temporarily unavailable');
});
