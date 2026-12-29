import { buildNetworkMapModel, projectNetworkMarkers, projectScopedNetwork } from './networkMapModel';
const hospitals=[{id:'a'},{id:'b'}];
const emergencies=[
 {id:'r1',hospital_id:'a',status:'pending_approval',ambulance_id:'u1'},
 {id:'r2',hospital_id:'a',status:'accepted'},
 {id:'r3',hospital_id:'b',status:'pending'},
 {id:'r4',hospital_id:'b',status:'completed'},
 {id:'r5',status:'pending_approval'},
];
const sourceState={emergencies:{ready:true,partial:false},hospitals:{ready:true,partial:false}};
test('counts only canonical pending attention and actual assigned facility associations',()=>{
 const model=buildNetworkMapModel({hospitals,emergencies,sourceState});
 expect(model.exact).toBe(true);
 expect(model.active.map(r=>r.id)).toEqual(['r1','r2','r3','r5']);
 expect(model.attention.map(r=>r.id)).toEqual(['r1','r3','r5']);
 expect(model.facilities.map(f=>f.attention)).toEqual([1,1]);
 expect(model.unassigned.map(r=>r.id)).toEqual(['r5']);
});
test('partial and unavailable inputs never masquerade as complete counts',()=>{
 const partial=buildNetworkMapModel({hospitals,emergencies,sourceState:{...sourceState,emergencies:{ready:true,partial:true}}});
 expect(partial.exact).toBe(false);
 const failed=buildNetworkMapModel({hospitals,emergencies:[],sourceState:{...sourceState,emergencies:{ready:false,partial:false}}});
 expect(failed.exact).toBe(false);
 expect(failed.facilities.map(f=>f.attention)).toEqual([null,null]);
});
test('platform network initially shows facilities only, with scoped drill down',()=>{
 const network=buildNetworkMapModel({hospitals,emergencies,sourceState});
 const input={network,hospitals,requests:emergencies,ambulances:[{id:'u1'},{id:'u2'}]};
 const first=projectNetworkMarkers(input);
 expect(first.requests).toEqual([]);
 expect(first.ambulances).toEqual([]);
 expect(first.hospitals.map(h=>h.networkAttention)).toEqual([1,1]);
 const detail=projectNetworkMarkers({...input,selectedMarker:{type:'emergency',data:emergencies[0]}});
 expect(detail.requests.map(r=>r.id)).toEqual(['r1']);
 expect(detail.ambulances.map(r=>r.id)).toEqual(['u1']);
 expect(detail.hospitals.map(r=>r.id)).toEqual(['a']);
});
test.each(['admin','org_admin','dispatcher','provider','viewer','sponsor'])('same network surface accepts scoped records for %s without inventing records',role=>{
 const model=buildNetworkMapModel({hospitals:[hospitals[0]],emergencies:[emergencies[0]],sourceState,role});
 expect(model.role).toBe(role);
 expect(model.facilities.map(f=>f.hospital.id)).toEqual(['a']);
 expect(model.attention.map(r=>r.id)).toEqual(['r1']);
});

test('moving request-owned telemetry stays visible outside the browse lens with only its exact assigned unit',()=>{
 const request={id:'r',hospital_id:'a',ambulance_id:'u',responder_id:'p',status:'accepted',service_type:'ambulance',
  responder_location:{coordinates:[3.5,6.6]},responder_heading:90};
 const network=buildNetworkMapModel({hospitals,emergencies:[request],sourceState});
 const projection=projectScopedNetwork({network,selectedMarker:{type:'emergency',data:request},
  ambulances:[{id:'u',profile_id:'p'},{id:'other',profile_id:'p',lat:1,lng:2}],
  mappedHospitals:hospitals,mappedAmbulances:[],processedEmergencies:[request],processedHospitals:[],filteredRequests:[],processedAmbulances:[]});
 expect(projection.ambulances).toMatchObject([{id:'u',lng:3.5,lat:6.6,heading:90}]);
 expect(projection.requests).toEqual([request]);
 const moved={...request,responder_location:{coordinates:[3.51,6.61]}};
 expect(projectNetworkMarkers({network,hospitals,requests:[moved],ambulances:projection.ambulances,selectedMarker:{type:'emergency',data:moved}}).ambulances)
  .toMatchObject([{id:'u',lng:3.51,lat:6.61}]);
});

test('operator pins are independent of temporary focused records and group toggles',()=>{
 const {initialNetworkVisibility,setNetworkVisibility,visibleNetworkProjection}=require('./networkMapModel');
 const units=[{id:'u1',lat:6.5,lng:3.5,hospital_id:'a'},{id:'u2',lat:6.6,lng:3.6}];
 const network=buildNetworkMapModel({hospitals,emergencies,sourceState});
 const markers=units.map(data=>({type:'ambulance',data}));
 const base={hospitals:[],requests:[],ambulances:[]};
 let visibility=initialNetworkVisibility();
 const render=(selectedMarker=null,focused=base)=>visibleNetworkProjection({base:focused,network,visibility,selectedMarker,mappedHospitals:hospitals,mappedAmbulances:units,processedEmergencies:emergencies,processedHospitals:hospitals});
 expect(render().ambulances).toEqual([]);
 visibility=setNetworkVisibility(visibility,markers,true,'fleet');
 expect(render().ambulances).toEqual(units);
 visibility=setNetworkVisibility(visibility,[markers[1]],false);
 expect(render().ambulances).toEqual([units[0]]);
 visibility=setNetworkVisibility(visibility,markers,false,'fleet');
 expect(render().ambulances).toEqual([]);
 expect(render(markers[1],{...base,ambulances:[units[1]]}).ambulances).toEqual([units[1]]);
 expect(render().ambulances).toEqual([]);
 visibility=setNetworkVisibility(visibility,[markers[1]],true);
 expect(render().ambulances).toEqual([units[1]]);
});

test('attention projection only adds mapped pending records, preserving selection and manual projection',()=>{
 const {projectNetworkAttention,buildNetworkMapModel}=require('./networkMapModel');
 const selected={id:'selected',status:'in_progress'},other={id:'other',status:'in_progress'};
 const pending={id:'pending',status:'pending_approval'}, unplaced={id:'unplaced',status:'pending_approval'};
 const baseline={hospitals:[{id:'h'}],ambulances:[{id:'a'}],requests:[selected,other]};
 const network=buildNetworkMapModel({emergencies:[selected,other,pending,unplaced]});
 const result=projectNetworkAttention(baseline,network,[selected,other,pending],{type:'emergency',data:selected});
 expect(result.requests).toEqual([pending,selected]);
 expect(result.hospitals).toBe(baseline.hospitals);
 expect(result.ambulances).toBe(baseline.ambulances);
 expect(baseline.requests).toEqual([selected,other]);
});
