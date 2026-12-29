import {readinessReply} from '../../features/copilot/iviReadiness';
import {rideDistanceParts} from './useSimulatedRide';
import {CANONICAL_EMERGENCY_STATUSES, canonicalizeEmergencyStatus, isActiveEmergencyStatus} from '../../utils/emergencyStatus';
import {statusLabel} from '../mobile/mobile-map/mobileMapPresentation';
import {getRequestTracking} from './mapViewModel';
import {needsNetworkAttention} from './god-mode/networkMapModel';

const normal=value=>String(value||'').normalize('NFKC').toLowerCase()
  .replace(/[’']/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const unavailable='The selected record isn’t available in the current map view. Return to Browse to choose a visible record.';
const phraseStart=/^(?:(?:please |(?:can|could|would) you )?)(?:show|list|which|what|whats|what is|what are|how many|tell me|who|is|are|has|do|does|where|why|anything|any|check)\b/;
const actionWords=/\b(?:refund|delete|cancel|submit|close|complete|assign|reschedule|approve|decline|reject|update|edit|change|notify|send|pay)\b/;
const rideFacets=/\b(?:rides?|ambulance calls?|ambulance requests?|transports?)\b/;
const bedFacets=/\b(?:beds? (?:requests?|bookings?|reservations?)|bed queue)\b/;
const waitingFacets=/\b(?:(?:still )?waiting|pending approval|awaiting (?:review|approval)|need(?:s|ing)? (?:review|attention|approval)|to review|to approve|unreviewed)\b/;
const countFollow=/^(?:and )?(?:how many(?: (?:are|of them are))?(?: (?:there|left|still waiting))?|what(?:s| is) the (?:total|count)|any(?: still)? waiting)$/;
// Bounded facility reads, separate from bed requests and capacity writes.
const facilityRef = "(?:(?:this|that|the|the selected|the current) (?:hospital|facility)|it)";
const facilityBedCount = new RegExp(
  `^how many (?:(total|available|open|free) )?beds(?: (?:does ${facilityRef} have|(?:are )?(?:there|available|open|free|left)(?: (?:here|at ${facilityRef}))?|(?:at|in) ${facilityRef}))?$`
);
const facilityBedMetric = /^(?:whats? |what is |show me |tell me )?(?:(?:the|its|this hospitals|this facilitys) )?(total (?:beds|bed capacity)|bed capacity|available beds|bed availability)(?: (?:here|at (?:this|the selected) (?:hospital|facility)))?$/;
function bedMetric(question) {
  const count = question.match(facilityBedCount);
  if (count) return count[1] !== 'total' && /\b(?:available|open|free|left)\b/.test(question) ? 'available' : 'total';
  const metric = question.match(facilityBedMetric)?.[1];
  return metric ? /availability|available/.test(metric) ? 'available' : 'total' : null;
}

const requestType = row => ['bed','ambulance'].includes(row.service_type) ? row.service_type : null;
const knownStatus = row => {const value=canonicalizeEmergencyStatus(row.status);return CANONICAL_EMERGENCY_STATUSES.includes(value)?value:null;};
const locationField=/\b(?:pickup(?: (?:address|location|point|spot))?|patient (?:address|location|pin)|location of the patient|where (?:is|was) (?:the |this |that )?patient|where (?:do|should) we (?:meet|collect) (?:them|the patient)|pick(?:ing)? (?:them|the patient) up)\b/;
const vehicleLocationField=/\b(?:where (?:is|was|are) (?:the |this |that |our )?(?:ambulance|unit|vehicle|responder|driver)(?! (?:going|headed|heading)\b)|(?:ambulance|unit|vehicle|responder|driver)(?:s)? (?:position|location|pin)|location of (?:the )?(?:ambulance|unit|vehicle|responder|driver))\b/;
// Read-only time questions. A ride reference is optional only inside the current Map context.
const etaQuestion=/^(?:(?:and |please )?(?:(?:can|could|would) you (?:tell me |check |show me ))?)?(?:(?:(?:what(?:s| is)|do we have|give me|show me) (?:the |an? )?)?(?:the |an? )?(?:(?:current|estimated|simulated) )?(?:eta|estimated (?:time of arrival|arrival time)|(?:time (?:to|until) arrival))(?:(?: for| of| on) (?:this|the|that) (?:ride|trip|ambulance|unit|request))?|how (?:long|much time)(?: (?:is )?(?:left|remaining))?(?:(?: until| till| before) (?:(?:the |this |that |our )?(?:ambulance|unit|driver|responder|vehicle|they|it|we) (?:arrive(?:s)?|reach(?:es)? (?:the )?(?:facility|hospital|destination)|get(?:s)? there)|arrival)| (?:will|does) it take (?:to arrive|to reach (?:the )?(?:facility|hospital|destination))| (?:will|does) (?:the |this )?(?:ambulance|unit|driver|responder|vehicle|they|it|we) take (?:to arrive|to get there))|when (?:will|does|is) (?:the |this |that |our )?(?:ambulance|unit|driver|responder|vehicle|they|it|we) (?:arrive|arriving|due|reach (?:the )?(?:facility|hospital|destination)|get there))$/;
// Only read metrics already visible in this replay. Never calculate a live distance or duration.
const distanceQuestion=/^(?:(?:and|please) )?(?:(?:can|could|would) you (?:tell me|check|show me) )?(?:(?:what(?:s| is) (?:the )?)?(?:remaining distance|distance (?:remaining|left|to (?:the )?(?:facility|hospital|destination)))|how far (?:is (?:it|the ambulance|the unit|the driver) from (?:the )?(?:facility|hospital|destination)|(?:is )?(?:left|remaining)|(?:do|does) (?:we|it|the ambulance|the unit) (?:still )?have to go))$/;
const elapsedQuestion=/^(?:(?:and|please) )?(?:(?:can|could|would) you (?:tell me|check|show me) )?(?:(?:what(?:s| is) (?:the )?)?(?:elapsed time|time elapsed)(?: (?:on|for) (?:this|the) (?:ride|trip|replay|simulation))?|how (?:long|much time) (?:has elapsed|has (?:the|this) (?:ride|trip|replay|simulation) (?:been running|been going|lasted)|(?:are we|is it) into (?:this|the) (?:ride|trip|replay|simulation)))$/;
const scopedReference=/\b(?:(?:this|that|the selected|current|the current) (?:facility|hospital|ride|request|call|trip|record)|there|here|it|its|those|them|these|ones)\b/;

export function scopedRecord(controller,type) {
  const marker=controller.selectedMarker;
  if (controller.privateLocationView||controller.isDriverMode||controller.loading||controller.error||marker?.type!==type||!marker.data?.id)return null;
  const source={hospital:'hospitals',emergency:'emergencies',ambulance:'ambulances'}[type];
  if(!source)return null;
  const bucket=type==='emergency'?'emergencyRequests':source;
  if(controller.mapData?.sourceState?.[source]?.ready!==true)return null;
  return controller.mapData[bucket]?.find(row=>row.id===marker.data.id)||null;
}

// A facility's named queue is only within the selected facility. Role and
// facility access come from the same current projection used by the map.
function facilityQueue(controller,filter={}){
  const facility=scopedRecord(controller,'hospital');
  const network=controller.network;
  if(!facility)return {kind:'unavailable'};
  if(network?.requestsReady!==true||controller.mapData?.sourceState?.emergencies?.ready!==true||
     !network.facilities?.some(entry=>entry.hospital?.id===facility.id))return {kind:'requests-unavailable'};
  const rows=(controller.mapData.emergencyRequests||[]).filter(row=>row.id&&row.hospital_id===facility.id&&isActiveEmergencyStatus(row.status)&&
    (!filter.kind||requestType(row)===filter.kind)&&(!filter.attention||needsNetworkAttention(row)));
  return {kind:'ready',rows,facility,partial:controller.mapData.sourceState.emergencies.partial!==false};
}

const nameFor=row=>row.service_type==='bed'?'Bed request':row.service_type==='ambulance'?'Ambulance request':'Request';
const labelFor=row=>[nameFor(row),row.display_id,statusLabel(knownStatus(row),'Status not recorded')].filter(Boolean).join(' · ');

const selectedRequest=/\b(?:this|that|(?:the )?(?:selected|current)) (?:(bed|ambulance) )?(?:ride|request|call|trip|record)\b/;

// A field word is not a target. Match whole field phrases, so a prior
// request turn cannot supply a record for a stray name, code or qualifier.
const requestFields=[
  /^(?:pickup(?: address| location| point| spot| pin)?|patient(?: address| location| pin)?|location of the patient)$/,
  /^(?:ambulance|unit|vehicle|responder|driver)s?(?: position| location| pin)?$/,
  /^location of the (?:ambulance|unit|vehicle|responder|driver)$/,
  /^(?:assigned|assigned (?:crew|driver|responder|unit)|(?:driver|responder|unit) assigned|assignment|crew|tracking|signal|telemetry|live location)$/,
  /^(?:(?:request|ride) )?(?:status|stage|progress|type|next step|next action)$/,
  /^(?:service type|bed or ambulance|ambulance or bed|bed request|ambulance request)$/,
  /^(?:ready|ready for dispatch|dispatch readiness|dispatch blocked|eligible for dispatch|(?:still )?awaiting approval)$/,
];

// Check the original boundaries before normal() can turn a code into
// a selection phrase or a replay command. Keep ordinary possessives.
function hasQuestionSyntax(question){
  const words=String(question).trim().replace(/[?!.]$/,'')
    .replace(/\b(what|who|driver|unit|ambulance|vehicle|responder|ride|request|call|trip|record)['’]s\b/gi,'$1s');
  return /^[a-z0-9 ]+$/i.test(words);
}

function isFieldQuestion(q,selected){
  if(!q.includes(' '))return false;
  // Only a selected record can carry a measured qualifier. Neither quantity
  // supplies evidence or changes the current record used by the answer.
  const words=selected?q
    .replace(/ (?:after|in|for) \d+ (?:seconds?|minutes?|hours?|mins?)$/, '')
    .replace(/ \d+ (?:seconds?|minutes?|hours?|mins?) (?:later|ago)$/, '')
    .replace(/ with (?:\d+|zero|no) (?:(?:free|available|icu|standard|emergency) ){0,2}beds?$/, ''):q;
  // normal() produces only letters, digits and spaces. Only the explicit
  // selection phrase can supply the placeholder, never a typed identifier.
  const clause=words
    .replace(selectedRequest,'@')
    .replace(/^(?:please |(?:can|could|would) you )/,'')
    .replace(/ (?:right now|currently|now|yet|please)$/,'');
  if(/^(?:what (?:kind|type) of (?:request|ride|call|booking)(?: is (?:it|this|@))?|what (?:is|was) this for|where (?:do|should) we pick (?:them|the patient) up|where (?:do|should) we (?:meet|collect|pick up) (?:them|the patient))$/.test(clause))return true;
  const field=clause
    .replace(/^(?:what is|whats|where is|where was|where are|who is|whos|do we have|is|are|show me|show|check|explain|tell me) /,'')
    .replace(/ (?:for|of|on|to|about) @$/,'')
    .replace(/^(?:@|the|an?|this|that|its|my|our) /,'')
    .replace(/^(?:current|latest|recorded|reported|last known) /,'');
  return requestFields.some(pattern=>pattern.test(field));
}

export function resolveMapServiceIntent(question,controller,prior=null){
  // A prior request-field turn must not turn a public lesson into a record lookup.
  if(readinessReply(question))return null;
  const q=normal(question);
  if(!q||/\b(?:dont|do not|never|without|instead of|(?:another|different|other) (?:patient|facility|hospital|ride|request|call|record))\b/.test(q))return null;
  const type=controller.selectedMarker?.type;
  const metric=etaQuestion.test(q)?'eta':distanceQuestion.test(q)?'distance':elapsedQuestion.test(q)?'elapsed':null;
  if((type==='emergency'||metric)&&!hasQuestionSyntax(question))return null;
  // A bare code is ambiguous. Require a question mark for one-word ETA.
  if(q==='eta'&&!/^eta\?$/i.test(String(question).trim()))return null;
  if (!type || type==='hospital') {
    const field = bedMetric(q.replace(/^(?:please |(?:can|could|would) you (?:tell me |check |show me ))/, '').replace(/ please$/, ''));
    if (field) return {type:'facility-bed-capacity',field};
  }
  if(type==='hospital'){
    const queueNoun=/\b(?:requests?|bookings?|reservations?|ambulance calls?|rides?|queue|transports?)\b/.test(q);
    const attention=waitingFacets.test(q);
    const kind=bedFacets.test(q)?'bed':rideFacets.test(q)?'ambulance':null;
    if(actionWords.test(q)&&!(/\bto approve$/.test(q)&&!(/\b(?:and|then|also)\b/.test(q))))return null;
    const reads=phraseStart.test(q)||/^(?:and |what about |how about )/.test(q);
    const quantifier=countFollow.test(q);
    if ((metric||reads&&(vehicleLocationField.test(q)||locationField.test(q))) && !actionWords.test(q)) {
      return {type:'facility-queue',filter:prior?.type==='facility-queue'?prior.filter:{kind:null,attention:false},clarifyLocation:metric||(vehicleLocationField.test(q)?'vehicle':'patient')};
    }

    if(reads&&(queueNoun||attention&&(scopedReference.test(q)||prior?.type==='facility-queue')||quantifier&&prior?.type==='facility-queue')){
      if(!scopedReference.test(q)&&/\b(?:other|another|all facilities|across|organization|network|systemwide)\b/.test(q))return null;
      // An explicit service switches dimensions; a bare follow-up refines the
      // active set. "All requests" resets the previous service/attention lens.
      const reset=/\b(?:all|every) (?:the )?requests?\b/.test(q);
      const keep=Boolean(prior?.type==='facility-queue'&&!reset&&!kind&&(scopedReference.test(q)||quantifier));
      return {type:'facility-queue',filter:{kind:kind||(keep?prior.filter.kind:null),attention:attention||(keep&&prior.filter.attention)||false}};
    }
  }
  if(type==='emergency'){
    const selected=selectedRequest.test(q);
    if(prior?.type==='request-field'){
      if(q==='is it ready for dispatch')return {type:'request-field',field:'next'};
      if(/^is it (?:still )?awaiting approval$/.test(q))return {type:'request-field',field:'status'};
    }
    // Match the same subject for both possessive and prepositional questions.
    const subject=q.replace(/\b(ride|request|call|trip|record)s (?=(?:latest |current )?(?:status|crew|pickup|assignment)\b)/,'$1 ');
    if(!metric&&!isFieldQuestion(subject,selected))return null;
    // A service qualifier constrains the current scoped row. Never retarget.
    const service=subject.match(selectedRequest)?.[1];
    if(service){
      const row=scopedRecord(controller,'emergency');
      if(!row||requestType(row)!==service)return {type:'request-unavailable'};
    }
    const readiness=/\b(?:ready|readiness|dispatch)\b/.test(q);
    if(readiness && !selected && /\b(?:emergency readiness|beds?)\b/.test(q))return null;
    if(metric)return {type:'request-field',field:metric};
    const typeField=/\b(?:(?:kind|type) of (?:request|ride|call|booking)|(?:request|service) type|bed or ambulance|ambulance or bed|(?:a |an )?(?:bed|ambulance) (?:request|booking|call)|what (?:is|was) this for)\b/;
    const contextual=selected||scopedReference.test(q)||prior?.type==='request-field'||locationField.test(q)||vehicleLocationField.test(q)||typeField.test(q);
    if(!contextual&&!/^(?:(?:whats|what is|check|show|explain) (?:the |my )?)?(?:responder|assignment|tracking|signal|request status|ready for dispatch|dispatch readiness|next step|next action)$/.test(q))return null;
    if(actionWords.test(q)&&!/\b(?:next (?:step|action)|dispatch readiness)\b/.test(q))return null;
    if(/\b(?:and|then|also)\b/.test(q)&&(actionWords.test(q)||/\bdispatch\b/.test(q)))return null;
    // In “this ambulance request’s pickup”, ambulance qualifies the request.
    if(locationField.test(q)&&phraseStart.test(q)||/^(?:pickup(?: address| location)?|patient location)$/.test(q))
      return {type:'request-field',field:/\b(?:pickup|pick(?:ing)? (?:them|the patient) up)\b/.test(q)?'pickup':'location'};
    if(vehicleLocationField.test(q)&&(phraseStart.test(q)||/^(?:ambulance|unit|vehicle|responder|driver) (?:position|location|pin)$/.test(q)))return {type:'request-field',field:'vehicle-location'};
    // Service nouns in the selected subject do not override the field.
    if(/\b(?:tracking|signal|telemetry|live location)\b/.test(q)&&phraseStart.test(q)||/^(?:tracking|signal)$/.test(q))return {type:'request-field',field:'tracking'};
    if(/\b(?:responder|driver|assigned|assignment|crew)\b/.test(q)&&phraseStart.test(q)||/^(?:responder|assignment)$/.test(q))return {type:'request-field',field:'assignment'};
    if(/\b(?:status|stage|progress|awaiting)\b/.test(q)&&phraseStart.test(q))return {type:'request-field',field:'status'};
    if(/\bnext (?:step|action)\b/.test(q)&&/^(?:show|what|whats|check|next)\b/.test(q))return {type:'request-field',field:'next'};
    // Keep dispatch questions about a bed request on the type explanation.
    if(!/\bbed request\b/.test(q)&&/\b(?:dispatch|ready|readiness|next (?:step|action))\b/.test(q)&&
       /^(?:can|could|are|is|what|whats|check|ready|dispatch readiness|next)/.test(q))return {type:'request-field',field:'next'};
    if(typeField.test(q)&&phraseStart.test(q)||/^(?:request|service) type$/.test(q))return {type:'request-field',field:'type'};
  }
  return null;
}

function recordedPlace(value){
  const raw=typeof value==='string'?value:value?.address;
  if(typeof raw==='string'){
    const label=raw.trim();
    if(label&&label.length<=240&&!/^0101[0-9a-f]+$/i.test(label)&&!/^[-+]?\d+(?:\.\d+)?\s*,\s*[-+]?\d+(?:\.\d+)?$/.test(label))return {label};
    if(/^0101[0-9a-f]+$/i.test(label)||/^[-+]?\d+(?:\.\d+)?\s*,\s*[-+]?\d+(?:\.\d+)?$/.test(label))return {pin:true};
  }
  return value?.lat!=null&&value?.lng!=null&&Number.isFinite(Number(value.lat))&&Number.isFinite(Number(value.lng))?{pin:true}:null;
}

export function answerMapServiceIntent(intent,controller){
  if(intent.type==='request-unavailable')return {answer:'That request isn’t available from this selection. Select the intended request on the map and ask again.'};
  if (intent.type==='facility-bed-capacity') {
    const facility=scopedRecord(controller,'hospital');
    if (!facility) return {answer:controller.selectedMarker ? unavailable : 'Select a hospital on the map before asking about its bed capacity.'};
    const reported=value=>Number.isInteger(value)&&value>=0;
    const total=facility.total_beds, available=facility.available_beds;
    if (intent.field==='available') return {answer:reported(available)
      ? `Reported available beds: ${available}. Availability is not a booking confirmation.`
      : 'Available beds have not been reported for this facility.'};
    return {answer:reported(total)
      ? `This facility reports ${total} total ${total===1?'bed':'beds'}.`+(reported(available)?` Of those, ${available} ${available===1?'is':'are'} reported available.`:' Available beds have not been reported.')
      : 'Total bed capacity has not been reported for this facility.'};
  }
  if(intent.type==='facility-queue'){
    const queue=facilityQueue(controller,intent.filter);
    if(queue.kind==='unavailable')return {answer:unavailable};
    if(queue.kind!=='ready')return {answer:'Request activity for this facility is unavailable right now. That does not mean its queue is empty.'};
    if(intent.clarifyLocation){
      const subject={eta:'arrival estimate',distance:'remaining distance',elapsed:'elapsed time',vehicle:'ambulance position'}[intent.clarifyLocation]||'recorded patient or pickup location';
      if(!queue.rows.length)return {answer:`No matching request is loaded for this facility. Browse other requests on the map before asking about the ${subject}.`};
      const choices=queue.rows.slice(0,4).map(row=>({id:row.id,label:labelFor(row)}));
      return {answer:'No request is selected. Open '+(choices.length===1?'the request':'one of these requests')+' on the map, then ask about its '+subject+(intent.clarifyLocation==='eta'?'. The facility queue does not provide an ETA.':['distance','elapsed'].includes(intent.clarifyLocation)?'. The facility queue does not provide ride metrics.':'. I can’t infer a live location from this queue.'),choices};
    }
    const {kind,attention}=intent.filter;
    const noun=kind==='bed'?'bed requests':kind==='ambulance'?'ambulance requests':'requests';
    const activity=attention?'awaiting review':'active';
    const answer=queue.rows.length
      ? `${queue.facility.name||'This facility'}: ${queue.partial?'at least ':''}${queue.rows.length} ${queue.rows.length===1?noun.slice(0,-1):noun} ${activity}.`
      : `${queue.facility.name||'This facility'}: no ${queue.partial?'loaded ':''}${noun} ${activity}.`;
    return {answer:[answer,queue.partial?'More records may exist.':null,queue.rows.length>4?'Showing the first 4 loaded records.':null].filter(Boolean).join(' '),
      choices:queue.rows.slice(0,4).map(row=>({id:row.id,label:labelFor(row)}))};
  }
  const row=scopedRecord(controller,'emergency');
  if(!row)return {answer:unavailable};
  const status=knownStatus(row),service=requestType(row),marker={type:'emergency',data:row};
  if(intent.field==='type')return {answer:service==='bed'?'This is a bed request.':service==='ambulance'?'This is an ambulance request.':'The current map record does not identify the request type.'};
  if(intent.field==='location'||intent.field==='pickup'){
    const pickup=intent.field==='pickup', patient=pickup?null:recordedPlace(row.patient_location);
    const place=patient||recordedPlace(row.pickup_location);
    if(!place)return {answer:pickup?'No pickup location is recorded in this map view.':'No patient or pickup location is recorded in this map view.'};
    const label=patient?'Patient location':'Pickup location';
    return {answer:place.label?`${label} recorded on this request: ${place.label}. This is not live tracking.`:`${label}: a recorded pin is available in Details, but there is no stored address in this view. This is not live tracking.`};
  }
  if(intent.field==='status')return {answer:`Reported request status: ${statusLabel(status,'Not recorded')}.`};
  if(intent.field==='assignment')return {answer:service!=='ambulance'
    ? service==='bed'?'This is a bed request; responder assignment does not apply.':'The request type is not recorded, so the map cannot verify responder assignment.'
    : row.responder_id?'A responder is recorded for this request. The map does not verify acceptance or eligibility from that alone.'
    : row.ambulance_id?'An ambulance is linked, but no responder is recorded in the map feed.'
    : 'Unassigned in the current map feed. No responder or ambulance is recorded.'};
  if(intent.field==='distance'||intent.field==='elapsed'){
    const distance=intent.field==='distance';
    const label=distance?'remaining distance':'elapsed time';
    if(service==='bed')return {answer:'This is a bed request; ambulance ride metrics do not apply.'};
    const replay=controller.replay?.requestId===row.id?controller.replay:null;
    if(service!=='ambulance'||!replay||!row.ambulance_id&&!row.responder_id)
      return {answer:`No verified ${label} is available for this request in Ivi.`};
    const {frame,playing}=replay;
    if(!frame)return {answer:`No simulated ${label} yet. Choose Play simulation on the map to start the practice replay.`};
    if(distance&&frame.delayed)return {answer:'Simulated remaining distance is unavailable while the signal is delayed. The marker holds at its last simulated position. This is not live tracking.'};
    const value=distance?frame.distanceRemaining:frame.elapsedMinutes;
    if(!Number.isFinite(value)||value<0)return {answer:`Simulated ${label} is unavailable at this point in the replay.`};
    const formatted=distance?rideDistanceParts(value).join(' '):`${value} min`;
    const playback=frame.arrived?' The replay is complete.':playing?'':' Playback is paused.';
    return {answer:`Simulated ${label}: ${formatted}.${playback} This is not live tracking.`};
  }
  if(intent.field==='eta'){
    if(service==='bed')return {answer:'This is a bed request; an ambulance ETA does not apply.'};
    if(service!=='ambulance')return {answer:'This record does not identify an ambulance request. No ETA can be verified.'};
    const replay=controller.replay?.requestId===row.id?controller.replay:null;
    if(!replay||!row.ambulance_id&&!row.responder_id)return {answer:'No verified ambulance ETA is available for this request in Ivi.'};
    const {frame,playing}=replay;
    if(!frame)return {answer:'No simulated ETA yet. Choose Play simulation on the map to start the practice replay.'};
    if(frame.arrived)return {answer:'The simulated ambulance has reached the facility. This is not a live arrival.'};
    if(frame.delayed)return {answer:'Simulated ETA is unavailable while the signal is delayed. The marker holds at its last simulated position. This is not live tracking.'};
    if(!Number.isFinite(frame.minutesRemaining)||frame.minutesRemaining<0)return {answer:'No ETA is available at this point in the practice replay.'};
    const [distance,unit]=rideDistanceParts(frame.distanceRemaining??null);
    const remaining=unit?` · ${distance} ${unit} remaining`:'';
    const elapsed=Number.isFinite(frame.elapsedMinutes)?` · ${frame.elapsedMinutes} min elapsed`:'';
    return {answer:`Simulated ETA to the facility: ${frame.minutesRemaining} min${remaining}${elapsed}.${playing?'':' Playback is paused.'} This is not a live ETA.`};
  }
  if(intent.field==='vehicle-location'){
    if(service!=='ambulance')return {answer:service==='bed'?'This is a bed request; ambulance tracking does not apply.':'This record does not identify an ambulance request. No ambulance position can be verified.'};
    const frame=controller.replay?.requestId===row.id?controller.replay.frame:null;
    if(frame){
      const location=frame.arrived?'at the destination facility':frame.delayed?'holding at its last simulated position while the signal is delayed':'en route to the destination facility';
      return {answer:`In the practice replay, the simulated ambulance is ${location}. Follow its marker on this map. This is not live tracking.`};
    }
    if(!row.ambulance_id&&!row.responder_id)return {answer:'No ambulance or responder is assigned in this map view, so there’s no vehicle position to show.'};
    if(controller.replay?.requestId===row.id)return {answer:'No simulated ambulance position is shown yet. Choose Play simulation on the map to start the practice replay.'};
    return {answer:'No verified ambulance position is available for this request in Ivi. A direct connection on the map does not establish a live vehicle location.'};
  }
  if(intent.field==='tracking'&&controller.replay?.requestId===row.id&&controller.replay.frame)
    return {answer:`Simulated tracking: ${controller.replay.frame.signal}. This practice replay does not show a real responder or patient location.`};
  if(intent.field==='tracking')return {answer:service!=='ambulance'
    ? service==='bed'?'Ride tracking does not apply to bed requests.':'The request type is not recorded; ride tracking cannot be verified.'
    : !row.responder_id&&!row.ambulance_id?'No responder or unit is recorded, so live ride tracking isn’t available here.'
    : `Tracking: ${getRequestTracking(row).label}. A map connection is not proof of a live driving route or ETA.`};
  if(service==='bed')return {answer:status==='pending_approval'
    ? 'This bed request is awaiting approval. The facility can review the reservation in Requests; an open bed is not a booking confirmation.'
    : 'This is a bed reservation workflow. Open the request to check its current reservation state and permitted next steps.',marker};
  if(!service)return {answer:'The map cannot verify the request type. Open the request to see its authorized workflow.',marker};
  if(status==='pending_approval')return {answer:'This request is awaiting approval. Review it first; an approval state does not establish dispatch eligibility.',marker};
  if(!isActiveEmergencyStatus(status))return {answer:'The map cannot confirm a dispatch action for this request. Check its current state in Requests.',marker};
  return {answer:'The map does not verify dispatch eligibility. Open the request to check its current workflow, payment and responder readiness before an offer.',marker};
}

// A button/adapted follow-up is only a local selection. Never use a previous
// row if its current facility, service, status or visibility has changed.
export function resolveMapServiceChoice(controller,intent,id){
  if(intent?.type!=='facility-queue'||!controller.setSelectedMarker)return null;
  const queue=facilityQueue(controller,intent.filter);
  if(queue.kind!=='ready')return null;
  const row=queue.rows.slice(0,4).find(item=>item.id===id);
  return row?{type:'emergency',data:row}:null;
}
