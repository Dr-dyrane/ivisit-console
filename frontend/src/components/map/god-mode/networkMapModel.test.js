import { buildNetworkMapModel, projectNetworkMarkers } from './networkMapModel';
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
