import {resolveIviMapRequest} from './useIviMapHandoff';
const id='12345678-1234-4234-a234-123456789abc';
const request={id,service_type:'ambulance'};
const controller={mapData:{sourceState:{emergencies:{ready:true}},emergencyRequests:[request]}};
test('history hint selects only the matching ride in the current scoped feed',()=>{
 expect(resolveIviMapRequest(controller,id)).toEqual({kind:'select',request});
 expect(resolveIviMapRequest(controller,'REQ-CASH1')).toEqual({kind:'unavailable'});
 expect(resolveIviMapRequest({...controller,loading:true},id)).toEqual({kind:'waiting'});
 expect(resolveIviMapRequest({...controller,mapData:{...controller.mapData,emergencyRequests:[]}},id)).toEqual({kind:'unavailable'});
 expect(resolveIviMapRequest({...controller,privateLocationView:true},id)).toEqual({kind:'unavailable'});
 expect(resolveIviMapRequest({...controller,isDriverMode:true},id)).toEqual({kind:'unavailable'});
});
