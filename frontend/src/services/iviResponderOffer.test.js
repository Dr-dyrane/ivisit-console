import {supabase} from '../lib/supabase';
import {getCurrentUser} from './authService';
import {getAmbulance} from './ambulancesService';
import {getEmergencyRequest,getCurrentResponderAssignment} from './emergency/detailProjection';
import {acceptEmergencyRequest} from './emergency/lifecycleCommands';
import {listIviDispatchRequests} from './emergency/listQueries';
import {prepareIviResponderOffer,confirmIviResponderOffer,listIviOfferRequests} from './emergencyResponseService';
jest.mock('../lib/supabase',()=>({demoPreviewEnabled:true,supabase:{rpc:jest.fn()}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('./ambulancesService',()=>({getAmbulance:jest.fn()}));
jest.mock('./emergency/detailProjection',()=>({getEmergencyRequest:jest.fn(),getCurrentResponderAssignment:jest.fn()}));
jest.mock('./emergency/lifecycleCommands',()=>({acceptEmergencyRequest:jest.fn()}));
jest.mock('./emergency/listQueries',()=>({listIviDispatchRequests:jest.fn()}));
const requestId='11111111-1111-4111-8111-111111111111',ambulanceId='22222222-2222-4222-8222-222222222222',other='33333333-3333-4333-8333-333333333333';
const scope={id:'operator',role:'dispatcher',organization_id:'org',hospital_ids:['facility']};
const request={id:requestId,display_id:'REQ-RIDE1',status:'in_progress',service_type:'ambulance',payment_status:'completed',hospital_id:'facility',patient_location:{lat:6.5,lng:3.4}};
const draft={requestId,ambulanceId};
beforeEach(()=>{
 jest.clearAllMocks();getCurrentUser.mockResolvedValue(scope);getEmergencyRequest.mockResolvedValue(request);
 getAmbulance.mockImplementation(async id=>({id,status:'available',organization_id:'org',call_sign:'A01',type:'advanced'}));
 supabase.rpc.mockImplementation(async name=>name==='nearby_ambulances'?{data:[{id:ambulanceId,distance:2}]}:{data:{ready:true}});
});
test('draft checks canonical readiness and never submits',async()=>{
 expect(await prepareIviResponderOffer(scope,requestId)).toMatchObject({requestId,ambulanceId,ambulanceLabel:'A01',distanceKm:2});
 expect(supabase.rpc).toHaveBeenCalledWith('get_ambulance_dispatch_readiness',{p_ambulance_id:ambulanceId,p_request_id:requestId});
 expect(acceptEmergencyRequest).not.toHaveBeenCalled();
});
test('viewer denied before reads',async()=>{
 const viewer={...scope,role:'viewer'};
 expect(await listIviOfferRequests(viewer)).toEqual({availability:'denied'});
 await expect(prepareIviResponderOffer(viewer,requestId)).rejects.toThrow('access');
 expect(listIviDispatchRequests).not.toHaveBeenCalled();expect(getEmergencyRequest).not.toHaveBeenCalled();
});
test.each([{payment_status:'pending'},{hospital_id:'outside'},{ambulance_id:other},{status:'completed'}])('ineligible request %o cannot send',async patch=>{
 getEmergencyRequest.mockResolvedValue({...request,...patch});
 expect(await confirmIviResponderOffer(scope,draft,{isCurrent:()=>true})).toEqual({outcome:'not_sent'});
 expect(acceptEmergencyRequest).not.toHaveBeenCalled();
});
test('changed candidate and stale confirmation cannot submit',async()=>{
 supabase.rpc.mockImplementation(async name=>name==='nearby_ambulances'?{data:[{id:other,distance:1}]}:{data:{ready:true}});
 expect(await confirmIviResponderOffer(scope,draft,{isCurrent:()=>true})).toEqual({outcome:'changed'});
 expect(await confirmIviResponderOffer(scope,draft)).toEqual({outcome:'not_sent'});
 expect(acceptEmergencyRequest).not.toHaveBeenCalled();
});
test('confirmed only after exact current assignment readback',async()=>{
 acceptEmergencyRequest.mockResolvedValue({current_responder_assignment_id:'assignment'});
 getEmergencyRequest.mockResolvedValueOnce(request).mockResolvedValueOnce({...request,ambulance_id:ambulanceId,current_responder_assignment_id:'assignment'});
 getCurrentResponderAssignment.mockResolvedValue({id:'assignment',status:'offered'});
 expect(await confirmIviResponderOffer(scope,draft,{isCurrent:()=>true})).toMatchObject({outcome:'confirmed',assignmentStatus:'offered'});
 expect(acceptEmergencyRequest).toHaveBeenCalledTimes(1);
});
test('unconfirmed receipt is uncertain, no automatic retry',async()=>{
 acceptEmergencyRequest.mockResolvedValue({current_responder_assignment_id:'assignment'});
 expect(await confirmIviResponderOffer(scope,draft,{isCurrent:()=>true})).toEqual({outcome:'uncertain'});
 expect(acceptEmergencyRequest).toHaveBeenCalledTimes(1);
});

test('fresh selected ride is read before any nearby-responder lookup',async()=>{
 await prepareIviResponderOffer(scope,requestId);
 expect(getEmergencyRequest).toHaveBeenCalledWith(requestId);
 expect(getEmergencyRequest.mock.invocationCallOrder[0]).toBeLessThan(supabase.rpc.mock.invocationCallOrder[0]);
});
test.each([
 {payment_status:'pending'}, {status:'cancelled'}, {current_responder_assignment_id:other},
 {ambulance_id:other}, {hospital_id:'outside'}, {id:other},
])('changed selected ride %o stops all responder reads',async patch=>{
 getEmergencyRequest.mockResolvedValue({...request,...patch});
 await expect(prepareIviResponderOffer(scope,requestId)).rejects.toThrow();
 expect(supabase.rpc).not.toHaveBeenCalled();expect(getAmbulance).not.toHaveBeenCalled();
 expect(acceptEmergencyRequest).not.toHaveBeenCalled();
});
test.each([
 {role:'viewer'}, {is_active:false}, {organization_id:'new-org'}, {hospital_ids:[]},
])('access revoked during the selected-ride read %o stops responder lookup',async patch=>{
 getCurrentUser.mockResolvedValueOnce(scope).mockResolvedValue({...scope,...patch});
 await expect(prepareIviResponderOffer(scope,requestId)).rejects.toThrow();
 expect(getEmergencyRequest).toHaveBeenCalledWith(requestId);
 expect(supabase.rpc).not.toHaveBeenCalled();expect(getAmbulance).not.toHaveBeenCalled();
 expect(acceptEmergencyRequest).not.toHaveBeenCalled();
});
