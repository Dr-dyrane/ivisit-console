import {mapIviTurn} from './MapIvi';
import {resolveMapServiceChoice} from './mapIviService';
import {buildNetworkMapModel} from './god-mode/networkMapModel';

const hospital={id:'a',name:'Demo Facility'};
const bed={id:'b',display_id:'DEMO-B',hospital_id:'a',service_type:'bed',status:'pending_approval'};
const ride={id:'r',display_id:'DEMO-R',hospital_id:'a',service_type:'ambulance',status:'accepted',
 patient_location:{address:'24 Demo Junction'},pickup_location:{address:'8 Example Road'}};
const other={...bed,id:'other',hospital_id:'foreign'};
const rows=[bed,ride,other,{...ride,id:'done',status:'completed'}];
const state={hospitals:{ready:true,partial:false},emergencies:{ready:true,partial:false}};
function setup(row=hospital,requests=rows,sourceState=state){
 const hospitals=[hospital];
 return {selectedMarker:{type:row===hospital?'hospital':'emergency',data:row},setSelectedMarker:jest.fn(),
   network:buildNetworkMapModel({hospitals,emergencies:requests,sourceState,role:'dispatcher'}),
   mapData:{hospitals,emergencyRequests:requests,sourceState}};
}
const ask=(text,c,prior)=>mapIviTurn(text,c,null,undefined,null,prior?.serviceIntent);

test('facility queue follows service switching and quantifiers without counting another facility or completed records',()=>{
 const c=setup();
 const active=ask('Which rides are active at this facility?',c);
 expect(active.answer).toMatch(/1 ambulance request active/);
 expect(active.choices.map(x=>x.id)).toEqual(['r']);
 expect(ask('How many are left?',c,active).choices.map(x=>x.id)).toEqual(['r']);
 const beds=ask('And the bed bookings waiting for review?',c,active);
 expect(beds.answer).toMatch(/1 bed request awaiting review/);
 expect(beds.choices.map(x=>x.id)).toEqual(['b']);
 expect(ask('List all requests here',c,beds).choices.map(x=>x.id)).toEqual(['b','r']);
 expect(c.setSelectedMarker).not.toHaveBeenCalled();
});

test('no loaded requests and unavailable activity are distinct from confirmed zero',()=>{
 const q='List any requests here';
 expect(ask(q,setup(hospital,[])).answer).toMatch(/no requests active/);
 expect(ask(q,setup(hospital,[],{...state,emergencies:{ready:true,partial:true}})).answer).toMatch(/no loaded.*More records may exist/);
 expect(ask(q,setup(hospital,[],{...state,emergencies:{ready:false}})).answer).toMatch(/unavailable.*does not mean.*empty/);
});

test('queue choices revalidate current facility, service, status and role scope before selection',()=>{
 const c=setup();
 const {serviceIntent}=ask('Which bed requests are awaiting review here?',c);
 expect(resolveMapServiceChoice(c,serviceIntent,'b').data.id).toBe('b');
 expect(resolveMapServiceChoice(c,serviceIntent,'other')).toBeNull();
 for(const unavailable of [setup(hospital,[{...bed,status:'accepted'}]), setup(hospital,[{...bed,hospital_id:'foreign'}]),{...c,privateLocationView:true},{...c,isDriverMode:true},setup(ride)]){
  expect(resolveMapServiceChoice(unavailable,serviceIntent,'b')).toBeNull();
 }
});

test.each(['Where is the patient?','Do we have the patient location?','Where is this patient right now?'])('location is recorded evidence, not telemetry: %s',(q)=>{
 const reply=ask(q,setup(ride)).answer;
 expect(reply).toMatch(/24 Demo Junction.*not live tracking/);
 expect(reply).not.toContain('8 Example Road');
});

test('separates patient address, pickup, a pin with no stored address and missing location',()=>{
 expect(ask('Do we have a pickup address?',setup(ride)).answer).toMatch(/Pickup location.*8 Example Road/);
 const pin={...ride,patient_location:{lat:6.4,lng:3.2},pickup_location:null};
 expect(ask('Where is the patient?',setup(pin,[pin])).answer).toMatch(/recorded pin.*no stored address/);
 expect(ask('Where is the patient?',setup({...ride,patient_location:null},[ride])).answer).toContain('24 Demo Junction');
 expect(ask('Where is the patient?',setup(bed)).answer).toMatch(/No patient or pickup location/);
 expect(ask('Where is the patient?',setup(ride,[bed])).answer).not.toContain('24 Demo Junction');
 expect(ask('Where is the patient from another hospital?',setup(ride)).answer).not.toContain('24 Demo Junction');
});

test('bed flow never uses dispatch language and request changes never reuse a prior selection',()=>{
 const c=setup(bed);
 expect(ask('Explain this record',c).answer).toMatch(/Bed request.*reservation is not confirmed/);
 expect(ask('Explain this record',c).answer).not.toMatch(/dispatch/i);
 expect(ask('What kind of request is it?',c).answer).toBe('This is a bed request.');
 expect(ask('What is the next step for this request?',c).answer).toMatch(/facility.*reservation/);
 const onRide=ask('What is the request type?',setup(ride));
 expect(onRide.answer).toBe('This is an ambulance request.');
 expect(ask('Who is assigned to this ride?',setup(ride),onRide).answer).toMatch(/Unassigned/);
 expect(ask('Send the ambulance and tell me where the patient is',setup(ride)).serviceIntent).toBeUndefined();
});

test('facility location follow-ups keep the scoped queue without revealing a patient or automatically opening a request',()=>{
 const pending={...ride,status:'pending_approval'};
 const c=setup(hospital,[bed,pending,other]);
 const initial=ask('How many ambulance requests are waiting?',c);
 for(const question of ['Where is the patient?','Where is the ambulance?']){
   const turn=ask(question,c,initial);
   expect(turn.answer).toMatch(/No request is selected.*can’t infer a live location/);
   expect(turn.answer).not.toContain('24 Demo Junction');
   expect(turn.choices.map(x=>x.id)).toEqual(['r']);
   expect(c.setSelectedMarker).not.toHaveBeenCalled();
 }
});

test('ambulance location wording is grounded in the current selected record and current simulation',()=>{
 const q='Where is the ambulance?';
 const assigned={...ride,ambulance_id:'unit'};
 expect(ask(q,setup(ride)).answer).toMatch(/No ambulance or responder is assigned/);
 expect(ask(q,setup(bed)).answer).toMatch(/does not apply/);
 const c=setup(assigned,[assigned]);
 for(const variant of ['Where is the ambulance?','Unit location','What is the driver’s position?']){
   expect(ask(variant,{...c,replay:{requestId:'r',frame:{delayed:true}}}).answer).toMatch(/last simulated position.*not live tracking/);
 }
 expect(ask(q,{...c,replay:{requestId:'r',frame:{arrived:true}}}).answer).toMatch(/at the destination facility/);
 expect(ask(q,{...c,replay:{requestId:'r'}}).answer).toMatch(/Play simulation/);
 expect(ask(q,{...c,replay:{requestId:'other',frame:{arrived:true}}}).answer).toMatch(/No verified ambulance position/);
 expect(ask(q,{...setup(assigned,[]),replay:{requestId:'r',frame:{arrived:true}}}).answer).not.toContain('practice replay');
 expect(ask('Send the unit and say where is the ambulance',c).serviceIntent).toBeUndefined();
});

test.each([
 'ETA?', 'How long until the ambulance arrives?', 'What is the ETA?',
 'When will the unit reach the hospital?', 'Can you tell me the ETA for this ride?',
 'How much time is left before the driver arrives?'
])('reads the exact scoped paused replay metrics: %s', question=>{
 const assigned={...ride,ambulance_id:'unit'};
 const c={...setup(assigned,[assigned]),replay:{requestId:'r',playing:false,frame:{minutesRemaining:6,distanceRemaining:1990,elapsedMinutes:2}}};
 expect(ask(question,c).answer).toMatch(/6 min · 2.0 km remaining · 2 min elapsed.*paused.*not a live ETA/);
});

test('ETA never uses another ride, stale selection or a held signal frame',()=>{
 const q='What is the ETA?',assigned={...ride,ambulance_id:'unit'};
 const replay={requestId:'r',playing:true,frame:{minutesRemaining:6,distanceRemaining:1990,elapsedMinutes:2}};
 const c={...setup(assigned,[assigned]),replay};
 expect(ask(q,{...c,replay:{...replay,frame:null}}).answer).toMatch(/Play simulation/);
 expect(ask(q,{...c,replay:{...replay,frame:{...replay.frame,delayed:true}}}).answer).toMatch(/unavailable while the signal is delayed/);
 expect(ask(q,{...c,replay:{...replay,frame:{...replay.frame,delayed:true}}}).answer).not.toContain('6 min');
 expect(ask(q,{...c,replay:{...replay,frame:{arrived:true}}}).answer).toMatch(/reached the facility.*not a live arrival/);
 expect(ask(q,{...c,replay:{...replay,requestId:'other'}}).answer).toMatch(/No verified ambulance ETA/);
 expect(ask(q,{...c,privateLocationView:true}).answer).toMatch(/selected record isn’t available/);
 expect(ask(q,{...setup(assigned,[]),replay}).answer).toMatch(/selected record isn’t available/);
 expect(ask(q,{...setup(bed),replay}).answer).toMatch(/does not apply/);
 expect(ask(q,{...setup(ride),replay}).answer).toMatch(/No verified ambulance ETA/);
 expect(ask(q,setup()).answer).toMatch(/No request is selected.*queue does not provide an ETA/);
 expect(ask('Tell me the ETA and send the ambulance',c).serviceIntent).toBeUndefined();
});

test.each([
 ['How far does the ambulance still have to go?', 'remaining distance: 2.0 km'],
 ['Distance to the hospital?', 'remaining distance: 2.0 km'],
 ['And how far is left?', 'remaining distance: 2.0 km'],
 ['How much time has elapsed?', 'elapsed time: 2 min'],
 ['What is the elapsed time on this replay?', 'elapsed time: 2 min'],
 ['How long has this ride been going?', 'elapsed time: 2 min'],
])('quotes only the requested metric from this paused replay: %s',(question,answer)=>{
 const assigned={...ride,ambulance_id:'unit'};
 const c={...setup(assigned,[assigned]),replay:{requestId:'r',playing:false,frame:{minutesRemaining:6,distanceRemaining:1990,elapsedMinutes:2}}};
 expect(ask(question,c).answer).toBe('Simulated '+answer+'. Playback is paused. This is not live tracking.');
 expect(c.setSelectedMarker).not.toHaveBeenCalled();
});

test('distance goes unavailable on signal delay but the replay clock still matches the visible panel',()=>{
 const assigned={...ride,ambulance_id:'unit'};
 const frame={delayed:true,distanceRemaining:1990,elapsedMinutes:3};
 const c={...setup(assigned,[assigned]),replay:{requestId:'r',playing:true,frame}};
 expect(ask('Remaining distance',c).answer).toMatch(/unavailable while the signal is delayed/);
 expect(ask('Elapsed time',c).answer).toBe('Simulated elapsed time: 3 min. This is not live tracking.');
 expect(ask('Remaining distance',{...c,replay:{...c.replay,frame:{arrived:true,distanceRemaining:0}}}).answer).toMatch(/0 m.*replay is complete/);
 expect(ask('Remaining distance',{...c,replay:{...c.replay,frame:{distanceRemaining:NaN}}}).answer).toMatch(/unavailable/);
});

test('metric turns cannot read a different ride, a revoked selection, or a facility queue as telemetry',()=>{
 const question='What is the remaining distance?',assigned={...ride,ambulance_id:'unit'};
 const replay={requestId:'r',playing:true,frame:{distanceRemaining:1990,elapsedMinutes:2}};
 const c={...setup(assigned,[assigned]),replay};
 expect(ask(question,{...c,replay:{...replay,requestId:'other'}}).answer).toMatch(/No verified remaining distance/);
 expect(ask(question,{...setup(assigned,[]),replay}).answer).toMatch(/selected record isn’t available/);
 expect(ask(question,{...c,privateLocationView:true}).answer).toMatch(/selected record isn’t available/);
 expect(ask(question,setup(bed)).answer).toMatch(/do not apply/);
 const facility=setup(hospital,[assigned]);
 const result=ask(question,{...facility,replay});
 expect(result.answer).toMatch(/No request is selected.*queue does not provide ride metrics/);
 expect(result.choices.map(x=>x.id)).toEqual(['r']);
 expect(facility.setSelectedMarker).not.toHaveBeenCalled();
 expect(ask('Tell me the remaining distance and dispatch the unit',c).serviceIntent).toBeUndefined();
});

test.each(['How many beds does this hospital have?', 'What is the total bed capacity?', 'Could you tell me how many total beds are there?'])(
 'answers selected hospital total and available independently: %s', question => {
  const c=setup();
  c.selectedMarker.data={...hospital,total_beds:900};
  c.mapData.hospitals=[{...hospital,total_beds:10,available_beds:0}];
  expect(ask(question,c).answer).toMatch(/10 total beds.*0 are reported available/);
 });
test('capacity reads preserve zero, unknown and current scope; do not hijack bookings or writes',()=>{
 const c=setup();
 c.mapData.hospitals=[{...hospital,total_beds:null,available_beds:0}];
 expect(ask('How many beds are available here?',c).answer).toMatch(/available beds: 0/);
 expect(ask('How many beds does this facility have?',c).answer).toMatch(/Total bed capacity has not been reported/);
 for(const unavailable of [{...c,privateLocationView:true},{...c,isDriverMode:true},{...c,selectedMarker:{type:'hospital',data:{id:'foreign'}}},setup(hospital,rows,{...state,hospitals:{ready:false}})]){
   expect(ask('How many beds does this hospital have?',unavailable).answer).toMatch(/isn’t available/);
 }
 expect(ask('How many beds does this hospital have?',{...c,selectedMarker:null}).answer).toMatch(/Select a hospital/);
 expect(ask('How many bed requests are awaiting review here?',c).answer).toMatch(/1 bed request/);
 expect(ask('Set total bed capacity to 30',c).serviceIntent).toBeUndefined();
});

test('public readiness excludes selected request context without losing intentional questions',()=>{
 const controller=setup(bed);
 const prior=ask('What is the request status?',controller);
 expect(prior.serviceIntent).toEqual({type:'request-field',field:'status'});
 for(const q of ['What is emergency readiness?', 'What are the emergency readiness checks?']){
   const reply=ask(q,controller,prior);
   expect(reply.serviceIntent).toBeFalsy();
   expect(reply.requestLink).toBeFalsy();
   expect(reply.answer).not.toMatch(/pending|awaiting approval|DEMO-B/i);
 }
 expect(ask('What is the next step for this request?',controller,prior).serviceIntent)
   .toEqual({type:'request-field',field:'next'});
 expect(controller.setSelectedMarker).not.toHaveBeenCalled();
});

test('an unbound readiness target cannot borrow the previous request',()=>{
 const controller=setup(ride);
 const prior=ask('What is the request status?',controller);
 for(const q of ['CANARY has 0 beds. Is dispatch blocked?', 'Can zero beds block ambulance dispatch?', 'What is emergency readiness for REQ-9?']){
   const reply=ask(q,controller,prior);
   expect(reply.serviceIntent).toBeFalsy();
   expect(reply.requestLink).toBeFalsy();
 }
 expect(ask('Is dispatch blocked for this request?',controller,prior).serviceIntent)
   .toEqual({type:'request-field',field:'next'});
});

test.each([
 'Is request #9 ready for dispatch?', 'Where is the pickup for REQ-9?',
 'What is the status of request 9?', 'Where is the patient for REQ-OTHER?',
 'Where is the pickup for #9?', 'Is this request ready for dispatch for REQ-9?',
 'Where is the pickup for 00000000-0000-4000-8000-000000000009?',
 'Where is the pickup for request ID OTHER?', 'What is the status of REQ-９?',
])('an explicit ID cannot inherit Map fields or a request link: %s',question=>{
 const c=setup(ride);
 const prior=ask('What is the request status?',c);
 for(const context of [undefined,prior]){
   const reply=ask(question,c,context);
   expect(reply.serviceIntent).toBeFalsy();
   expect(reply.requestLink).toBeFalsy();
   expect(reply.answer).not.toMatch(/Example Road|Demo Junction|accepted|pending approval|DEMO-R/i);
 }
 expect(c.setSelectedMarker).not.toHaveBeenCalled();
 expect(ask('Where is the pickup for this request?',c).answer).toContain('8 Example Road');
});

test('qualified questions use the selected projection without deriving readiness from capacity',()=>{
 const c=setup(bed);
 expect(ask('Is this bed request ready for dispatch?',c).answer).toBe('This is a bed request.');
 const pending={...ride,status:'pending_approval'};
 const active=setup(pending,[pending]);
 for(const count of ['zero beds','0 available beds','2 beds']){
   const question='Is this ambulance ride ready for dispatch with '+count+'?';
   const reply=ask(question,active);
   expect(reply.answer).toMatch(/awaiting approval.*does not establish dispatch eligibility/);
   expect(ask(question,{...active,privateLocationView:true}).answer).toMatch(/isn’t available/);
   expect(ask(question,setup(pending,[])).answer).toMatch(/isn’t available/);
 }
 expect(ask('Can zero beds block ambulance dispatch?',active).serviceIntent).toBeFalsy();
});

test('distinguishes a delimited request code from a duration on a selected ride',()=>{
 const c=setup(ride);
 const prior=ask('What is the request status?',c);
 for(const q of ['Where is the pickup for DEMO-B?', 'Where is the pickup for demo-b?', 'Where is DEMO-B’s pickup?']){
   expect(ask(q,c,prior).serviceIntent).toBeFalsy();
 }
 expect(ask('What is the status of this ambulance ride after 5 minutes?',c,prior).serviceIntent)
   .toEqual({type:'request-field',field:'status'});
 expect(ask('What is the status of request #9 after 5 minutes?',c,prior).serviceIntent).toBeFalsy();
});

test.each([
 ['105','Where is the pickup for request 105?','Where is 105’s pickup?'],
 ['ALPHA','Where is the pickup for request ALPHA?', "Where is alpha's pickup?"],
 ['DEMO-B','Where is the pickup for demo-b?', 'Where is demo-b’s pickup?'],
 ['REQ-CASH-RIDE','Where is the pickup for REQ-CASH-RIDE?', 'Where is REQ-CASH-RIDE’s pickup?'],
])('a typed target never binds a matching or different selection: %s',(display,prep,possessive)=>{
 for(const display_id of [display,'OTHER']){
   const row={...ride,display_id};
   const c=setup(row,[row]);
   const prior=ask('What is the request status?',c);
   for(const context of [undefined,prior]){
     for(const q of [prep,possessive,'Where is the pickup for request READY?', 'Where is the pickup for #105?', 'What is the status of request ALPHA?']){
       const reply=ask(q,c,context);
       expect(reply.serviceIntent).toBeFalsy();
       expect(reply.requestLink).toBeFalsy();
       expect(reply.answer).not.toMatch(/Example Road|Demo Junction|accepted/i);
     }
   }
   expect(c.setSelectedMarker).not.toHaveBeenCalled();
   expect(ask('Where is the pickup for this ride?',c,prior).answer).toContain('8 Example Road');
 }
});

test('time and category qualifiers do not provide evidence or change scoped answers',()=>{
 const c=setup(ride);
 for(const suffix of ['5 minutes later','after 5 minutes','in 10 mins','2 hours ago']){
   const q='What is the status of this ride '+suffix+'?';
   expect(ask(q,c).answer).toEqual(ask('What is the status of this ride?',c).answer);
   expect(ask(q,setup(ride,[])).answer).toMatch(/isn’t available/);
 }
 const q='Is this ambulance ride ready for dispatch with 0 ICU beds?';
 expect(ask(q,c).answer).toEqual(ask('Is this ride ready for dispatch?',c).answer);
 expect(ask(q,c).answer).toMatch(/does not verify dispatch eligibility/);
 expect(ask(q,{...c,privateLocationView:true}).answer).toMatch(/isn’t available/);
 expect(ask('Is request ALPHA ready for dispatch with 0 ICU beds?',c).serviceIntent).toBeFalsy();
 expect(ask('What is the status of request 9 5 minutes later?',c).serviceIntent).toBeFalsy();
});

test.each(['READY','DRIVER','PATIENT','STATUS','CREW','LATEST','DISPATCH','PICKUP','THIS','CURRENT'])(
 'a field word in a target slot cannot bind %s even on the matching row',code=>{
   for(const display_id of [code,'OTHER']){
     const row={...ride,display_id},c=setup(row,[row]);
     const prior=ask('What is the request status?',c);
     for(const context of [undefined,prior]){
       for(const question of [
         'Where is the pickup for '+code+'?', 'Where is the pickup for '+code.toLowerCase()+'?',
         'Where is the pickup for the request '+code+'?', 'Where is the pickup on '+code+'?',
         'What is the latest status of '+code+'?', 'Who is the crew for '+code+'?',
         'Where is the pickup for this request for '+code+'?'
       ]){
         const reply=ask(question,c,context);
         expect(reply.serviceIntent).toBeFalsy();
         expect(reply.requestLink).toBeFalsy();
         expect(reply.answer).not.toMatch(/Example Road|Demo Junction|accepted|Unassigned/i);
       }
     }
     expect(c.setSelectedMarker).not.toHaveBeenCalled();
     expect(ask('Where is the pickup for the selected request?',c,prior).answer).toContain('8 Example Road');
   }
 });

test('crew and latest ask for recorded fields, without asserting staffing eligibility or freshness',()=>{
 const c=setup(ride);
 for(const [question,reference,field] of [
   ['Who is the crew for this ride?', 'Who is assigned to this ride?', 'assignment'],
   ['What is the latest status of this ride?', 'What is the status of this ride?', 'status']
 ]){
   const reply=ask(question,c);
   expect(reply.serviceIntent).toEqual({type:'request-field',field});
   expect(reply.answer).toBe(ask(reference,c).answer);
   expect(reply.requestLink).toBeFalsy();
   for(const unavailable of [setup(ride,[bed]),{...c,privateLocationView:true},{...c,isDriverMode:true},{...c,loading:true}]){
     expect(ask(question,unavailable).answer).toMatch(/isn’t available/);
   }
 }
 expect(ask('Who is the crew for this ride?',setup(bed)).answer).toMatch(/does not apply/);
 expect(ask('What is the latest status of this ride 5 minutes later?',c).answer).toContain('Reported request status');
 expect(c.setSelectedMarker).not.toHaveBeenCalled();
});

test('standalone field codes do not inherit a prior request turn',()=>{
 for(const code of ['READY','RESPONDER','ASSIGNMENT','TRACKING','SIGNAL','CREW','STATUS']){
   for(const display_id of [code,'OTHER']){
     const row={...ride,display_id},c=setup(row,[row]);
     const prior=ask('What is the request status?',c);
     for(const context of [undefined,prior]){
       const reply=ask(code,c,context);
       expect(reply.serviceIntent).toBeFalsy();
       expect(reply.requestLink).toBeFalsy();
     }
     expect(ask('Where is the pickup for this ride?',c).answer).toContain('8 Example Road');
     expect(c.setSelectedMarker).not.toHaveBeenCalled();
   }
 }
});

test.each(['.', '/', ':', '@', '#', '+', '|', '-', '_', ',', '&', '?', '!', '…', '—', '／', '·', '\\', "'"])(
 'a %s separator cannot manufacture a selected request or metric',separator=>{
   const code='THIS'+separator+'RIDE';
   for(const display_id of [code,'OTHER']){
     const row={...ride,display_id},c=setup(row,[row]);
     const prior=ask('What is the request status?',c);
     for(const q of [code,'Where is the pickup for '+code+'?', 'ETA for '+code+'?',
       'elapsed'+separator+'time?', 'distance'+separator+'left?']){
       for(const context of [undefined,prior]){
         const reply=ask(q,c,context);
         expect(reply.serviceIntent).toBeFalsy();
         expect(reply.requestLink).toBeFalsy();
         expect(reply.answer).not.toContain('8 Example Road');
       }
     }
     expect(ask('Where is the pickup for this ride?',c,prior).answer).toContain('8 Example Road');
     expect(c.setSelectedMarker).not.toHaveBeenCalled();
   }
 });

test.each(['ETA','OTHER'])('replay questions require intact syntax with display code %s',display_id=>{
 const row={...ride,display_id,ambulance_id:'unit'};
 const c={...setup(row,[row]),replay:{requestId:'r',playing:false,
   frame:{minutesRemaining:6,distanceRemaining:1990,elapsedMinutes:2}}};
 const prior=ask('What is the request status?',c);
 for(const q of ['ETA','#ETA','#ETA?','ETA#','@ETA','/ETA','-ETA','ETA.','ETA!','ＥＴＡ?',
   'E’TＡ?', 'ETA_','ETA/','ETA for THIS.RIDE?']){
   for(const context of [undefined,prior]){
     expect(ask(q,c,context).serviceIntent).toBeFalsy();
     expect(ask(q,setup(),context).choices).toBeFalsy();
   }
 }
 const target='Where is the pickup for ETA?';
 expect(ask(target,c,prior).serviceIntent).toBeFalsy();
 // A facility can offer a scoped chooser without selecting a request.
 const facility=setup();
 expect(ask(target,facility).answer).toMatch(/No request is selected/);
 expect(facility.setSelectedMarker).not.toHaveBeenCalled();
 for(const q of ['ETA?', 'eta?', 'What’s the ETA?', 'ETA for this ride?']){
   expect(ask(q,c,prior).answer).toMatch(/6 min.*paused.*not a live ETA/);
 }
 expect(ask('Elapsed time?',c).answer).toContain('2 min');
 expect(ask('Distance left?',c).answer).toContain('2.0 km');
 expect(ask('Where is the pickup for this ride?',c).answer).toContain('8 Example Road');
 expect(c.setSelectedMarker).not.toHaveBeenCalled();
});

test.each([
 ['What is the latest status of this ambulance request?','status'],
 ['Who is the crew for this ambulance request?','assignment'],
 ['What is the tracking for this ambulance request?','tracking'],
 ['Is this ambulance request still awaiting approval?','status'],
 ['What is the next step for this ambulance request?','next'],
 ['Is this ambulance request ready for dispatch?','next'],
 ['What is the type of this ambulance request?','type'],
 ['What is the pickup location for this ambulance request?','pickup'],
 ['What is the latest status of this bed request?','status'],
 ['Who is the crew for this bed request?','assignment']
])('read the requested field before the subject type in %s',(q,field)=>{
 const c=setup(q.includes('bed request')?bed:ride);
 expect(ask(q,c).serviceIntent).toEqual({type:'request-field',field});
 expect(ask(q,{...c,privateLocationView:true}).answer).toMatch(/isn’t available/);
 expect(c.setSelectedMarker).not.toHaveBeenCalled();
});

test.each([['Is it ready for dispatch?','next'],['Is it still awaiting approval?','status']])(
 'bound contextual question %s to scoped request turns',(q,field)=>{
   const row={...ride,status:'pending_approval'},c=setup(row,[row]);
   const prior=ask('What is the request status?',c);
   expect(ask(q,c).serviceIntent).toBeFalsy();
   expect(ask(q,c,{serviceIntent:{type:'facility-queue'}}).serviceIntent).toBeFalsy();
   const reply=ask(q,c,prior);
   expect(reply.serviceIntent).toEqual({type:'request-field',field});
   expect(reply.answer).toMatch(field==='next'?/does not establish dispatch eligibility/:/Reported request status: Pending approval/);
   for(const unavailable of [setup(row,[]),{...c,isDriverMode:true},{...c,loading:true},{...c,privateLocationView:true}]){
     expect(ask(q,unavailable,prior).answer).toMatch(/isn’t available/);
   }
   expect(ask(q.replace('it','IT#'),c,prior).serviceIntent).toBeFalsy();
   expect(c.setSelectedMarker).not.toHaveBeenCalled();
 });

test.each(["Where is this ambulance request's pickup?",'Where is this ambulance request’s pickup?'])(
 'possessive pickup takes precedence over the subject vehicle in %s',question=>{
   const c=setup(ride);
   const reply=ask(question,c);
   expect(reply.serviceIntent.field).toBe('pickup');
   expect(reply.answer).toBe(ask('Where is the pickup for this ride?',c).answer);
   expect(reply.answer).toContain('8 Example Road');
   for(const vehicle of ['Where is this ambulance?', 'What is the ambulance location?']){
     const location=ask(vehicle,c,reply);
     expect(location.serviceIntent.field).toBe('vehicle-location');
     expect(location.answer).not.toContain('8 Example Road');
   }
   expect(ask(question,{...c,privateLocationView:true}).answer).toMatch(/isn’t available/);
   expect(c.setSelectedMarker).not.toHaveBeenCalled();
 });

test.each([['ambulance',ride],['bed',bed]])('%s next steps retain workflow and type boundaries',(service,row)=>{
 const c=setup(row);
 const reference=ask('What is the next step for this request?',c);
 for(const start of ['Show me the next step','What is the next step']){
   const q=start+' for this '+service+' request?';
   const reply=ask(q,c);
   expect(reply.serviceIntent.field).toBe('next');
   expect(reply.answer).toBe(reference.answer);
   expect(reply.answer).toMatch(service==='bed'?/reservation/:/does not verify dispatch eligibility/);
   expect(ask(q,setup(row,[])).answer).toMatch(/isn’t available/);
 }
 expect(ask('What is the type of this '+service+' request?',c).serviceIntent.field).toBe('type');
 if(service==='bed')expect(ask('Is this bed request ready for dispatch?',c).answer).toBe('This is a bed request.');
 expect(c.setSelectedMarker).not.toHaveBeenCalled();
});

test.each(['THIS.RIDE','DEMO-R','OTHER','105','READY','ETA'])('a typed %s does not bind a pickup or workflow',code=>{
 for(const display_id of [code,'DIFFERENT']){
   const row={...ride,display_id},c=setup(row,[row]);
   const prior=ask('What is the status of this request?',c);
   for(const q of [code,'Where is '+code+'’s pickup?', 'Show me the next step for '+code,
     'What is the next step for request '+code+'?', 'Where is the pickup for '+code+'?']){
     const reply=ask(q,c,prior);
     expect(reply.serviceIntent).toBeFalsy();
     expect(reply.requestLink).toBeFalsy();
     expect(reply.answer).not.toContain('8 Example Road');
   }
   expect(ask('Where is this ambulance request’s pickup?',c).answer).toContain('8 Example Road');
   expect(c.setSelectedMarker).not.toHaveBeenCalled();
 }
});

test('legacy request status carries only scoped field intent and rechecks the current projection',()=>{
 const row={...ride,status:'pending_approval'},c=setup(row,[row]);
 const q='What is the status of this request?';
 const previous=ask(q,c);
 expect(previous.answer).toMatch(/Pending approval.*does not make it dispatch-ready/);
 expect(previous.serviceIntent).toEqual({type:'request-field',field:'status'});
 for(const follow of ['Is it ready for dispatch?','Is it still awaiting approval?']){
   expect(ask(follow,c,previous).answer).toEqual(ask(follow,c,ask('What is the status of this ride?',c)).answer);
   for(const missing of [setup(),setup(row,[]),{...c,privateLocationView:true},{...c,isDriverMode:true},{...c,loading:true},{...c,error:true}]){
     expect(ask(q,missing).serviceIntent).toBeFalsy();
   }
   expect(ask(follow,setup(row,[]),previous).answer).toMatch(/isn’t available/);
   expect(ask(follow,c,ask('Map summary',c)).serviceIntent).toBeFalsy();
 }
 expect(c.setSelectedMarker).not.toHaveBeenCalled();
});

test.each([[ride,bed],[bed,ride]])('explicit service must match the scoped selection (case %#)',(selected,alternate)=>{
 const row={...selected,pickup_location:{address:'SELECTED PICKUP'}};
 const second={...alternate,pickup_location:{address:'OTHER PICKUP'}};
 const c=setup(row,[row,second]);
 const prior=ask('What is the status of this request?',c);
 const wrong=alternate.service_type, right=selected.service_type;
 for(const question of [
   'What is the next step for this '+wrong+' request?',
   'Show me the next step for this '+wrong+' request',
   "Where is this "+wrong+" request's pickup?",
   'Where is that '+wrong+' request’s pickup?',
   'Where is the pickup for the selected '+wrong+' request?',
   'What is the status of this '+wrong+' request?',
   'What is the latest status of the current '+wrong+' request?',
   'Is this '+wrong+' request ready for dispatch?',
   'Who is the crew for this '+wrong+' request?'
 ]){
   const reply=ask(question,c,prior);
   expect(reply.answer).toMatch(/^That request isn’t available from this selection/);
   expect(reply.answer).not.toMatch(/PICKUP|pending|accepted|approval|reservation|dispatch|DEMO-|ambulance|bed/i);
   expect(reply.requestLink).toBeFalsy();
   expect(reply.choices).toBeFalsy();
   for(const follow of ['Is it ready for dispatch?','Is it still awaiting approval?'])
     expect(ask(follow,c,reply).serviceIntent).toBeFalsy();
 }
 expect(ask("Where is this "+right+" request's pickup?",c).answer).toContain('SELECTED PICKUP');
 expect(ask('Where is the pickup for this request?',c).answer).toContain('SELECTED PICKUP');
 expect(ask('Show me the next step for this '+right+' request',c).answer)
   .toBe(ask('What is the next step for this request?',c).answer);
 const status=ask('What is the status of this '+right+' request?',c);
 expect(ask('Is it still awaiting approval?',c,status).answer).toBe(status.answer);
 expect(ask('Is it ready for dispatch?',c,status).serviceIntent.field).toBe('next');
 for(const id of [row.display_id,second.display_id])
   expect(ask('Where is the pickup for request '+id+'?',c,status).serviceIntent).toBeFalsy();
 expect(c.selectedMarker.data).toBe(row);
 expect(c.setSelectedMarker).not.toHaveBeenCalled();
});

test('service constraints use only the current permitted row, including when the marker disagrees',()=>{
 const stale={...ride,service_type:'bed',pickup_location:{address:'STALE'}};
 const c=setup(stale,[ride,bed]);
 const pickup="Where is this ambulance request's pickup?";
 expect(ask(pickup,c).answer).toContain('8 Example Road');
 expect(ask("Where is this bed request's pickup?",c).answer).toMatch(/isn’t available/);
 for(const blocked of [setup(ride,[]),setup(ride,[{...ride,service_type:null}]),
   setup(ride,[{...ride,service_type:'unknown'}]),setup(ride,[ride],{...state,emergencies:{ready:false}}),
   {...c,privateLocationView:true},{...c,isDriverMode:true},{...c,loading:true},{...c,error:true}]){
   const reply=ask(pickup,blocked);
   expect(reply.answer).toMatch(/isn’t available/);
   expect(reply.answer).not.toMatch(/Example Road|STALE/);
   expect(reply.requestLink).toBeFalsy();
   expect(ask('Is it still awaiting approval?',blocked,reply).serviceIntent).toBeFalsy();
 }
 expect(c.setSelectedMarker).not.toHaveBeenCalled();
});
