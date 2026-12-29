import {decorateLiveDispatchVehicle,getLiveDispatchVehicle} from './liveDispatchVehicle';
import {groupProviderMarkers,visibleProviderMarkers} from '../MarkerIcons/providerMarkerGroups';

const now=Date.parse('2026-12-29T20:20:00.000Z');
const unit={id:'a02',organization_id:'org1',current_call:'r1',lat:6.1,lng:3.1};
const request={
  id:'r1',ambulance_id:'a02',responder_id:'responder',dispatch_organization_id:'org1',current_responder_assignment_id:'assignment-1',status:'accepted',service_type:'ambulance',
  responder_location:{coordinates:[3.4,6.5]},responder_heading:92,
  responder_location_received_at:new Date(now).toISOString(),
  responder_telemetry_lease_expires_at:new Date(now+6000).toISOString(),
};
const scope={actor:'admin',role:'admin',enabled:true,unit,request};
const select=(patch={},at=now)=>getLiveDispatchVehicle({...scope,...patch},at);

test('uses only latest confirmed request-owned coordinates and verified heading',()=>{
  const one=select();
  expect(one).toEqual({lat:6.5,lng:3.4,heading:92,expiresAt:now+6000,unitId:'a02'});
  const two=select({request:{...request,responder_location:{coordinates:[3.41,6.51]},responder_heading:null}});
  expect(two).toMatchObject({lat:6.51,lng:3.41,heading:null});
  const other={...unit,id:'a03'};
  expect(decorateLiveDispatchVehicle([other,unit],one)).toEqual([other,{...unit,lat:6.5,lng:3.4,liveDispatchVehicle:{heading:92}}]);
  expect(decorateLiveDispatchVehicle([unit],null)[0]).toBe(unit);
});

test('fails closed on ownership, stale fix, future timestamps, terminal states and disabled mode',()=>{
  expect(select({enabled:false})).toBeNull();
  expect(select({actor:null})).toBeNull();
  expect(select({role:'viewer'})).toBeNull();
  expect(select({unit:{...unit,id:'wrong'}})).toBeNull();
  expect(select({unit:{...unit,organization_id:'wrong'}})).toBeNull();
  expect(select({unit:{...unit,current_call:'another'}})).toBeNull();
  expect(select({request:{...request,responder_location:null}})).toBeNull();
  expect(select({request:{...request,assignment_status:'declined'}})).toBeNull();
  expect(select({request:{...request,status:'completed'}})).toBeNull();
  expect(select({request:{...request,status:'arrived'}})).toBeNull();
  expect(select({request:{...request,status:'arrived',patient_acknowledged_arrival_at:new Date(now).toISOString()}})).not.toBeNull();
  expect(select({},now-1)).toBeNull();
  expect(select({},now+6000)).toBeNull();
  expect(select({request:{...request,responder_telemetry_lease_expires_at:null}},now+30001)).toBeNull();
});

test('driver only sees the decorated vehicle from their selected current assignment',()=>{
  const assignment={assignment_id:'assignment-1',request_id:'r1',ambulance_id:'a02',responder_id:'responder',assignment_status:'accepted'};
  expect(select({role:'driver',actor:'responder',assignment})).toMatchObject({unitId:'a02'});
  expect(select({role:'driver',actor:'responder',assignment:null})).toBeNull();
  expect(select({role:'driver',actor:'other',assignment})).toBeNull();
});

test('the confirmed vehicle is not replaced by an overlap group; regular markers still group',()=>{
  const [live]=decorateLiveDispatchVehicle([unit],select());
  const hospital={id:'h',lat:live.lat,lng:live.lng};
  const request={id:'r1',lat:live.lat,lng:live.lng};
  const markers=visibleProviderMarkers({requests:[request],hospitals:[hospital],ambulances:[live],showLayers:{emergencies:true,hospitals:true,ambulances:true}});
  const group=groupProviderMarkers(markers);
  expect(group.map(g=>g.members.length).sort()).toEqual([1,2]);
  expect(group.find(g=>g.members.length===1).id).toBe('ambulance:a02');
});
