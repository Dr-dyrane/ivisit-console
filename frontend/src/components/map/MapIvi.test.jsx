import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MapIviProvider,mapIviReply,parseMapIviIntent,useMapIvi} from './MapIvi';
import {AppMapSheet} from './AppMapSheet';
let mockAuth={user:{id:'a'},profile:{id:'a',role:'provider'}};
jest.mock('../../contexts/AuthContext',()=>({useAuth:()=>mockAuth}));
test.each([['Please zoom in','zoom-in'],['Can you pan east?','pan-east'],['Frame the route','fit-route'],['Show the map','fit-view'],['Hi Ivi','hello'],['Do not zoom in',null],['Zoom in and dispatch the ride',null],['Assign the responder',null]])('bounded map intent %s',(q,expected)=>expect(parseMapIviIntent(q)).toBe(expected));
test('only successful scoped map camera effects are reported',()=>{
 const camera=jest.fn(()=>false);expect(mapIviReply('Zoom in',{},null,camera)).toContain('unavailable');
 expect(mapIviReply('Frame the route',{},null,camera)).toContain('no connected route');
 expect(camera).toHaveBeenCalledTimes(1);expect(mapIviReply('dispatch the ride',{},null,camera)).toContain('authorized request workflow');expect(camera).toHaveBeenCalledTimes(1);
});
test('private view hides record summaries and driver only reports own assignment',()=>{
 expect(mapIviReply('Map summary',{privateLocationView:true,filteredRequests:[{}]})).toContain('Workspace records are hidden');
 expect(mapIviReply('Map summary',{isDriverMode:true,driverAssignment:{assignment_status:'accepted'},filteredRequests:[{},{}]})).toContain('Your assignment is accepted');
});
test('flower swaps only sheet content, preserves conversation when reopened, and clears on actor change',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('main');host.id='main-content';host.dataset.standaloneMap='';document.body.appendChild(host);const root=createRoot(host);
 const render=()=>act(()=>root.render(<MapIviProvider controller={{activeRoutes:[]}}><AppMapSheet title="Map operations" initial="collapsed"><button>Record</button></AppMapSheet></MapIviProvider>));
 try{render();act(()=>host.querySelector('[aria-label="Ask Ivi about this map"]').click());expect(host.querySelector('[data-map-ivi-conversation]')).not.toBeNull();
 act(()=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent==='Zoom in').click());expect(host.textContent).toContain('camera is unavailable');
 act(()=>host.querySelector('[aria-label="Back to map details"]').click());expect(host.querySelector('[data-app-map-sheet]').dataset.detent).toBe('collapsed');
 act(()=>host.querySelector('[aria-label="Ask Ivi about this map"]').click());expect(host.textContent).toContain('camera is unavailable');
 mockAuth={user:{id:'b'},profile:{id:'b',role:'dispatcher'}};render();expect(host.querySelector('[data-map-ivi-conversation]')).toBeNull();act(()=>host.querySelector('[aria-label="Ask Ivi about this map"]').click());expect(host.textContent).not.toContain('camera is unavailable');
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('summary differentiates hidden, unavailable and genuinely empty visible layers',()=>{
 const c={filteredRequests:[{},{}],processedAmbulances:[],processedHospitals:[{}],showLayers:{emergencies:false},mapData:{sourceState:{hospitals:{ready:false}}}};
 expect(mapIviReply('Map summary',c)).toContain('requests: hidden, 0 ambulances, facilities: unavailable');
 expect(mapIviReply('Map summary',{isDriverMode:true,driverAssignment:{}})).toContain('status is unavailable');
});

test('a private map cannot frame a previous workspace route',()=>{
 const camera=jest.fn(()=>true);
 expect(mapIviReply('Show route',{privateLocationView:true,activeRoutes:[{}]},null,camera)).toContain('Workspace routes are hidden');
 expect(camera).not.toHaveBeenCalled();
});

test('follow-up camera action is bounded to the immediately previous successful pan or zoom',()=>{
 const {mapIviTurn}=require('./MapIvi');
 const camera=jest.fn(()=>true), c={activeRoutes:[{}]};
 expect(mapIviTurn('Zoom in a little',c,null,camera).cameraAction).toBe('zoom-in');
 expect(mapIviTurn('Again',c,null,camera,'zoom-in')).toEqual({answer:'Zoomed in.',cameraAction:'zoom-in'});
 expect(mapIviTurn('a bit more',c,null,camera,'pan-west').cameraAction).toBe('pan-west');
 expect(mapIviTurn('Again',c,null,camera,'fit-route').answer).toContain('Which map movement');
 expect(mapIviTurn('Again',c,null,camera,null).cameraAction).toBeNull();
 expect(mapIviTurn('Again and assign the driver',c,null,camera,'zoom-in').cameraAction).toBeNull();
 expect(camera).toHaveBeenCalledTimes(3);
 const failed=mapIviTurn('Zoom out',c,null,()=>false);
 expect(failed.cameraAction).toBeNull();
});

test('private location transition forgets workspace questions, results and camera references',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('main');host.id='main-content';host.dataset.standaloneMap='';document.body.appendChild(host);const root=createRoot(host);
 mockAuth={user:{id:'test'},profile:{id:'test',role:'dispatcher'}};
 const render=(privateLocationView)=>act(()=>root.render(<MapIviProvider controller={{privateLocationView,filteredRequests:[{},{}],processedAmbulances:[],processedHospitals:[]}}><AppMapSheet title="Map operations" initial="collapsed"/></MapIviProvider>));
 try{
  render(false);act(()=>host.querySelector('[aria-label="Ask Ivi about this map"]').click());act(()=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent==='Map summary').click());
  expect(host.textContent).toContain('2 requests');render(true);
  expect(host.querySelector('[data-map-ivi-conversation]')).toBeNull();
  act(()=>host.querySelector('[aria-label="Ask Ivi about this map"]').click());
  expect(host.textContent).not.toContain('2 requests');
  act(()=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent==='Map summary').click());
  expect(host.textContent).toContain('Workspace records are hidden');
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('network render flags do not mistake an enabled empty layer for a hidden layer',()=>{
 const c={network:{},networkVisibility:{groups:{facilities:false,fleet:true,beds:true,rides:false},overrides:{}},showLayers:{hospitals:true,ambulances:false,emergencies:false},filteredRequests:[],processedAmbulances:[],processedHospitals:[],mapData:{sourceState:{emergencies:{ready:false}}}};
 expect(mapIviReply('Map summary',c)).toContain('requests: unavailable, 0 ambulances, facilities: hidden');
 const selected={...c,processedHospitals:[{}]};
 expect(mapIviReply('Map summary',selected)).toContain('1 facility');
});

test('map summary explains real visible facility activity even when individual request pins are absent',()=>{
 const requests=[{id:'r1',hospital_id:'north',service_type:'bed',status:'pending_approval'},{id:'r2',hospital_id:'north',service_type:'ambulance',status:'accepted'},{id:'other',hospital_id:'other',service_type:'ambulance',status:'pending_approval'}];
 const hospitals=[{id:'north',name:'Northside Hospital'},{id:'empty',name:'Cedar Hospital'},{id:'other',name:'Unshown Facility'}];
 const {buildNetworkMapModel}=require('./god-mode/networkMapModel');
 const sourceState={emergencies:{ready:true,partial:false},hospitals:{ready:true,partial:false}};
 const network=buildNetworkMapModel({hospitals,emergencies:requests,sourceState});
 const c={network,processedHospitals:hospitals.slice(0,2),filteredRequests:[]};
 const answer=mapIviReply('Map summary',c);
 expect(answer).toContain('2 facilities. 2 active requests at 1 facility, 1 awaiting review');
 expect(answer).toContain('Northside Hospital: 2 active (1 bed request, 1 ambulance call), 1 awaiting review');
 expect(answer).not.toContain('Unshown Facility');
 expect(answer).toContain("Request pins aren't shown");
 expect(mapIviReply('Which hospitals have requests?',c)).toContain('Northside Hospital');
 expect(mapIviReply('Active rides',c)).toContain('1 active ambulance call');
 const partial={...c,network:{...network,exact:false}};
 expect(mapIviReply('Map summary',partial)).toContain('at least 2 active');
 expect(mapIviReply('Map summary',partial)).toContain('more may exist');
 expect(mapIviReply('Map summary',{...c,network:{...network,requestsReady:false}})).toContain('Request activity is unavailable');
 expect(mapIviReply('Map summary',{...c,privateLocationView:true})).not.toContain('Northside');
});

test('standalone back consumes the first press to restore the previous sheet and releases the next press',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('main');host.dataset.standaloneMap='';document.body.appendChild(host);
 const root=createRoot(host);
 const {MAP_IVI_BACK_EVENT}=require('./MapIvi');
 try{
 act(()=>root.render(<MapIviProvider controller={{}}><AppMapSheet title="Map operations" initial="collapsed"><button>Record</button></AppMapSheet></MapIviProvider>));
 act(()=>host.querySelector('[aria-label="Ask Ivi about this map"]').click());
 expect(host.querySelector('[data-map-ivi-conversation]')).not.toBeNull();
 let handled;
 act(()=>{handled=!host.dispatchEvent(new Event(MAP_IVI_BACK_EVENT,{cancelable:true}));});
 expect(handled).toBe(true);
 expect(host.querySelector('[data-map-ivi-conversation]')).toBeNull();
 expect(host.querySelector('[data-app-map-sheet]').dataset.detent).toBe('collapsed');
 expect(host.dispatchEvent(new Event(MAP_IVI_BACK_EVENT,{cancelable:true}))).toBe(true);
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('map summary includes visible requests and fleet when facility pins are switched off',()=>{
 const {buildNetworkMapModel}=require('./god-mode/networkMapModel');
 const hospitals=[{id:'h',name:'Hidden Hospital'}];
 const requests=[{id:'r',hospital_id:'h',service_type:'ambulance',status:'accepted'}];
 const network=buildNetworkMapModel({hospitals,emergencies:requests,sourceState:{emergencies:{ready:true,partial:false},hospitals:{ready:true,partial:false}}});
 const c={network,processedHospitals:[],filteredRequests:requests,processedAmbulances:[{id:'u'}]};
 const answer=mapIviReply('Map summary',c);
 expect(answer).toContain('1 additional request visible outside the shown facilities');
 expect(answer).toContain('1 ambulance visible');
 expect(answer).not.toContain('Hidden Hospital');
});

test('selected request answers use the scoped feed and do not infer priority or dispatch readiness',()=>{
 const question='What is the status of this request?';
 const record={id:'r',status:'pending_approval',service_type:'ambulance'};
 const controller={selectedMarker:{type:'emergency',data:{id:'r',status:'accepted',priority:'urgent'}},
  mapData:{sourceState:{emergencies:{ready:true}},emergencyRequests:[record]}};
 expect(mapIviReply(question,controller)).toContain('Reported request status: Pending approval.');
 expect(mapIviReply('Explain this record',controller)).toMatch(/does not make it dispatch-ready.*Reported priority: Not recorded/);
 expect(mapIviReply('What is the priority of this request?',controller)).not.toContain('Urgent');
 expect(mapIviReply(question,{...controller,mapData:{...controller.mapData,emergencyRequests:[{id:'other',status:'accepted'}]}})).toContain('not available');
 expect(mapIviReply(question,{...controller,privateLocationView:true})).toContain('not available');
});

test('exact review phrase toggles only a reversible scoped presentation filter',()=>{
 const setAttentionOnly=jest.fn(), camera=jest.fn();
 const question='Show me requests needing attention on the map';
 const c={network:{role:'dispatcher',requestsReady:true},setAttentionOnly};
 expect(mapIviReply(question,c,null,camera)).toContain('pending-approval');
 expect(setAttentionOnly).toHaveBeenLastCalledWith(true);
 expect(mapIviReply('Clear attention filter',{...c,attentionOnly:true})).toContain('previous map visibility');
 expect(setAttentionOnly).toHaveBeenLastCalledWith(false);
 expect(mapIviReply(question,{...c,network:{...c.network,role:'viewer'}})).toContain('unavailable');
 expect(mapIviReply(question,{...c,privateLocationView:true})).toContain('unavailable');
 expect(setAttentionOnly).toHaveBeenCalledTimes(2);
 expect(camera).not.toHaveBeenCalled();
});

test('record conversation forgets its evidence and pronouns when selection or access changes',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('main'),root=createRoot(host);
 let ivi;
 function Probe(){ivi=useMapIvi();return null;}
 mockAuth={user:{id:'d'},profile:{id:'d',role:'dispatcher',hospital_ids:['h']}};
 const ride={id:'r',service_type:'ambulance',patient_location:{address:'Synthetic example address'}};
 const bed={id:'b',service_type:'bed',status:'pending_approval'};
 const render=(record,rows)=>act(()=>root.render(<MapIviProvider controller={{selectedMarker:{type:'emergency',data:record},mapData:{sourceState:{emergencies:{ready:true}},emergencyRequests:rows}}}><Probe/></MapIviProvider>));
 try{
  render(ride,[ride,bed]);act(()=>ivi.open('sheet','Explain this record'));act(()=>ivi.ask('Where is the patient?'));
  expect(ivi.turns.at(-1).answer).toContain('Synthetic example address');
  render(bed,[ride,bed]);expect(ivi.turns).toEqual([]);expect(ivi.active).toBeNull();
  act(()=>ivi.ask('What kind of request is it?'));expect(ivi.turns.at(-1).answer).toBe('This is a bed request.');
  render(bed,[]);expect(ivi.turns).toEqual([]);
  act(()=>ivi.ask('What kind of request is it?'));expect(ivi.turns.at(-1).answer).toContain('isn’t available');
  mockAuth={...mockAuth,profile:{...mockAuth.profile,is_active:false}};
  render(bed,[]);expect(ivi.turns).toEqual([]);
 }finally{act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('the rendered Map sheet updates replay answers as the panel frame changes',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('main');host.dataset.standaloneMap='';document.body.appendChild(host);
 const root=createRoot(host);
 const ride={id:'demo-r',service_type:'ambulance',status:'arrived',ambulance_id:'demo-unit'};
 mockAuth={user:{id:'d'},profile:{id:'d',role:'dispatcher'}};
 let ivi;
 function Probe(){ivi=useMapIvi();return null;}
 const render=(frame,rows=[ride])=>act(()=>root.render(<MapIviProvider controller={{
   selectedMarker:{type:'emergency',data:ride},mapData:{sourceState:{emergencies:{ready:true}},emergencyRequests:rows},
   replay:{requestId:ride.id,frame,playing:false}
 }}><Probe/><AppMapSheet title="Map operations"><button>Ride details</button></AppMapSheet></MapIviProvider>));
 try{
  render({distanceRemaining:1990,elapsedMinutes:2});
  act(()=>host.querySelector('[aria-label="Ask Ivi about this map"]').click());
  act(()=>ivi.ask('How far is the unit from the hospital?'));
  expect(host.querySelector('[data-map-ivi-conversation]').textContent).toContain('Simulated remaining distance: 2.0 km.');
  render({distanceRemaining:null,elapsedMinutes:3,delayed:true});
  act(()=>ivi.ask('And how far is left?'));
  expect(host.textContent).toContain('Simulated remaining distance is unavailable while the signal is delayed.');
  act(()=>ivi.ask('How much time has elapsed?'));
  expect(host.textContent).toContain('Simulated elapsed time: 3 min.');
  render({distanceRemaining:null,elapsedMinutes:3,delayed:true},[]);
  expect(host.querySelector('[data-map-ivi-conversation]')).toBeNull();
  expect(host.textContent).not.toContain('2.0 km');
  expect(host.textContent).toContain('Ride details');
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('history from collapsed Ivi reveals its body, focuses the heading, and Back restores collapsed chat',()=>{
 const old=mockAuth;mockAuth={user:{id:'history'},profile:{id:'history',role:'provider'}};
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('main');host.dataset.standaloneMap='';document.body.appendChild(host);
 const root=createRoot(host);
 const button=label=>host.querySelector(`button[aria-label="${label}"]`);
 const sheet=()=>host.querySelector('[data-app-map-sheet]');
 try{
  act(()=>root.render(<MapIviProvider controller={{activeRoutes:[]}}><AppMapSheet title="Network" initial="collapsed"/></MapIviProvider>));
  act(()=>button('Ask Ivi about this map').click());
  act(()=>button('Show more map').click());
  expect(sheet().dataset.detent).toBe('collapsed');
  act(()=>button('History').click());
  const heading=host.querySelector('[data-map-ivi-history-pane] h2');
  expect(sheet().dataset.detent).toBe('half');
  expect(heading.closest('.app-map-sheet-scroll').style.display).toBe('');
  expect(document.activeElement).toBe(heading);
  act(()=>button('Back to chat').click());
  expect(sheet().dataset.detent).toBe('collapsed');
  expect(document.activeElement).toBe(button('History'));
 }finally{act(()=>root.unmount());host.remove();mockAuth=old;delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('scene suggestions reset across the actual sheet stage and preserve its prior scroll and detent',()=>{
 const old=mockAuth;mockAuth={user:{id:'admin'},profile:{id:'admin',role:'admin'}};
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.appendChild(host);
 const root=createRoot(host);
 const network={role:'admin',requestsReady:true,active:[{service_type:'ambulance'},{service_type:'bed'},{service_type:'bed'}]};
 const render=scene=>act(()=>root.render(<MapIviProvider controller={{network}}>
  <AppMapSheet title="Map list" initial="expanded" iviScene={scene}><button>Record</button></AppMapSheet>
 </MapIviProvider>));
 const open=()=>act(()=>host.querySelector('[aria-label="Ask Ivi about this map"]').click());
 const back=()=>act(()=>host.querySelector('[aria-label="Back to map details"]').click());
 const click=label=>act(()=>[...host.querySelectorAll('[data-map-ivi-suggestions] button')].find(b=>b.textContent===label).click());
 try{
  render('beds');
  const viewport=host.querySelector('.app-map-sheet-scroll');
  viewport.scrollTop=164;
  open();
  expect(host.textContent).toContain('Bed requests in this list');
  expect(host.textContent).not.toContain('Ambulance calls in this list');
  click('Bed requests in this list');
  expect(host.textContent).toContain('2 loaded in this map view');
  viewport.scrollTop=0;
  back();
  expect(viewport.scrollTop).toBe(164);
  expect(host.querySelector('[data-app-map-sheet]').dataset.detent).toBe('expanded');
  render('rides');
  open();
  expect(host.textContent).toContain('Ambulance calls in this list');
  expect(host.textContent).not.toContain('2 loaded in this map view');
  click('Ambulance calls in this list');
  expect(host.textContent).toContain('1 loaded in this map view');
 }finally{act(()=>root.unmount());host.remove();mockAuth=old;delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
