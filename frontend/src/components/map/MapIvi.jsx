import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import {useAuth} from '../../contexts/AuthContext';
import {getOperationalReadScope} from '../../utils/operationalReadScope';
import {CopilotComposer} from '../../features/copilot/components/CopilotComposer';
import {privateVoiceReply} from '../../features/copilot/hooks/useIviVoiceConversation';
import {IviMark} from '../../features/copilot/components/IviMark';
import {IviPresence} from '../../features/copilot/components/IviPresence';
import '../../features/copilot/components/iviBloomEntrance.css';
import {useConsoleCopilot} from '../../features/copilot/ConsoleCopilotContext';
import {GroundedGuidePanel} from '../../features/copilot/components/GroundedGuidePanel';
import {IviHeader} from '../../features/copilot/components/IviHeader';

import {explainSelectedMapRecord} from './mapIviRecord';
import {getMapIviSuggestions,mapIviScene,mapIviSceneAnswer} from './mapIviScene';
import {MapRecordLink} from './MapRecordLink';
import {answerMapServiceIntent,resolveMapServiceChoice,resolveMapServiceIntent,scopedRecord} from './mapIviService';

const Context=createContext(null);
export const useMapIvi=()=>useContext(Context);
export const MAP_IVI_CAMERA_EVENT='ivi-map-camera';
export const MAP_IVI_BACK_EVENT='ivi-map-back';
// Camera tools are presentation-only. Exact bounded intents cannot mutate a ride,
// change access, invoke an external model, or interpret an identifier as a record.
export function parseMapIviIntent(value){
 const q=String(value||'').toLowerCase().replace(/[?.!,]+$/,'').trim().replace(/\s+/g,' ').replace(/^(?:please |can you |could you |would you |i want you to )/,'').replace(/ please$/,'');
 if(/^(?:hi|hey|hello)(?: ivi)?$/.test(q))return 'hello';
 if(/^(?:zoom in|zoom closer|go closer|magnify(?: the map)?)(?: (?:a bit|a little|again))?$/.test(q))return 'zoom-in';
 if(/^(?:zoom out|zoom farther|zoom further|pull back|zoom away)(?: (?:a bit|a little|again))?$/.test(q))return 'zoom-out';
 if(/^(?:again|do that again|a little more|a bit more)$/.test(q))return 'repeat';
 const directions={up:'north',down:'south',left:'west',right:'east',north:'north',south:'south',east:'east',west:'west'};
 const pan=q.match(/^(?:pan|move|scroll)(?: the map)? (?:to the )?(north|south|east|west|up|down|left|right)$/);
 if(pan)return 'pan-'+directions[pan[1]];
 if(/^(?:fit|show|frame)(?: the| my| this| full)? (?:route|journey|ride)$/.test(q))return 'fit-route';
 if(/^(?:reset|recenter|centre|center)(?: the map)?$|^(?:fit|show|frame) (?:the )?(?:overview|map|current view)$/.test(q))return 'fit-view';
 if(/^(?:which|what) (?:hospitals|facilities)(?: (?:currently |now )?(?:have|are handling) (?:active |pending )?requests| (?:need|require) attention| (?:have|are handling) (?:active )?(?:rides|ambulance calls))$|^(?:hospitals|facilities) (?:with requests|needing attention|with active rides)$/.test(q))return 'facility-summary';
 if(/^(?:show(?: me)? )?(?:the )?requests (?:needing attention|awaiting (?:review|approval))(?: on (?:the |this )?map)?$/.test(q))return 'attention-on';
 if(/^(?:clear (?:the )?(?:attention|request|map) filter|show all (?:map )?requests|remove (?:the )?attention filter)$/.test(q))return 'attention-off';
 if(/^(?:explain (?:this|the selected) record|explain (?:this|the selected) request)$/.test(q))return 'explain-record';
 if(/^(?:what(?:'s| is) (?:the )?status (?:of|for) (?:this|the selected) request|what(?:'s| is) (?:this request's|its) status|request status)$/.test(q))return 'record-status';
 if(/^(?:what(?:'s| is) (?:the )?priority (?:of|for) (?:this|the selected) request|what(?:'s| is) (?:this request's|its) priority|request priority)$/.test(q))return 'record-priority';
 if(/^(?:active rides|active ambulances|ambulance calls|ride summary|what(?:'s| is) happening with (?:the )?rides|how many (?:active )?rides(?: are there)?)$/.test(q))return 'ride-summary';
 if(/^(?:what(?:'s| is) on (?:the |this )?map|what can i see|map summary|summarize (?:the )?map|show (?:my|the) assignment|what is my assignment|ride status|what is happening)$/.test(q))return 'summary';
 if(/^(?:help|what can you do|what can i do here|how can you help)$/.test(q))return 'hello';
 return null;
}
const cameraCopy={'zoom-in':'Zoomed in.','zoom-out':'Zoomed out.','pan-north':'Moved north.','pan-south':'Moved south.','pan-east':'Moved east.','pan-west':'Moved west.','fit-route':'Framed the current route.','fit-view':'Framed the current map view.'};
export function requestMapCamera(action,origin){
 let result=false;
 if(origin)window.dispatchEvent(new CustomEvent(MAP_IVI_CAMERA_EVENT,{detail:{action,origin,complete:accepted=>{result=accepted===true;}}}));
 return result;
}
const repeatableCamera = action => /^(?:zoom-in|zoom-out|pan-(?:north|south|east|west))$/.test(action||'');
const result = (answer, cameraAction=null) => ({answer,cameraAction});

// Match the actual visible projection and per-source readiness. A hidden or
// unavailable layer is not a zero-count layer, and a private view cannot reveal
// even a previously selected workspace route.
const countLabel=(n,singular,plural=singular+'s')=>`${n} ${n===1?singular:plural}`;

// Use the same scoped network model that supplies the map's facility badges.
// Layer toggles hide pins, not the already authorized facility workload.
function networkSummary(controller,kind){
 const network=controller.network;
 if(!network||!Array.isArray(network.facilities))return null;
 const visibleIds=new Set((controller.processedHospitals||[]).map(h=>h.id));
 const facilities=network.facilities.filter(f=>visibleIds.has(f.hospital?.id));
 const scope=controller.selectedMarker?.type==='hospital'&&facilities.length===1?'This facility':'The map';
 const exact=network.exact===true;
 if(!network.requestsReady)return `${scope} shows ${countLabel(facilities.length,'facility','facilities')}. Request activity is unavailable right now.`;
 const ridesOnly=kind==='ride-summary';
 const rows=facilities.map(f=>{
  const requests=(f.requests||[]).filter(r=>!ridesOnly||r.service_type==='ambulance');
  const pending=requests.filter(r=>network.attention?.some(a=>a.id===r.id)).length;
  return {name:f.hospital.name||'Unnamed facility',total:requests.length,pending,
   beds:requests.filter(r=>r.service_type==='bed').length,rides:requests.filter(r=>r.service_type==='ambulance').length};
 }).filter(f=>f.total>0).sort((a,b)=>b.pending-a.pending||b.total-a.total||a.name.localeCompare(b.name));
 const qualified=n=>exact?String(n):n>0?`at least ${n}`:'no loaded';
 const total=rows.reduce((n,f)=>n+f.total,0),pending=rows.reduce((n,f)=>n+f.pending,0);
 const headline=!total ? `${scope} shows ${countLabel(facilities.length,'facility','facilities')}. ${exact?'No active':'No loaded active'} ${ridesOnly?'ambulance calls':'requests'} are linked to the visible facilities.` : ridesOnly?`${scope} shows ${qualified(total)} active ${total===1?'ambulance call':'ambulance calls'} linked to visible facilities.`:
  `${scope} shows ${countLabel(facilities.length,'facility','facilities')}. ${qualified(total)} active ${total===1?'request':'requests'} at ${qualified(rows.length)} ${rows.length===1?'facility':'facilities'}${pending?`, ${qualified(pending)} awaiting review`:''}.`;
 const detail=rows.slice(0,4).map(f=>{
  const split=[f.beds?countLabel(f.beds,'bed request'):null,f.rides?countLabel(f.rides,'ambulance call'):null].filter(Boolean).join(', ');
  return `• ${f.name}: ${qualified(f.total)} active${split?` (${split})`:''}${f.pending?`, ${qualified(f.pending)} awaiting review`:''}.`;
 });
 const more=rows.length>4?`Plus ${countLabel(rows.length-4,'other facility','other facilities')} with activity.`:null;
 const hidden=(controller.filteredRequests||[]).length===0&&total>0?"Request pins aren't shown; facility activity is still available.":null;
 // An empty visible subset does not establish that the entire organization is idle.
 const partial=!exact?'Counts reflect loaded records; more may exist.':null;
 const linkedIds=new Set(facilities.flatMap(f=>(f.requests||[]).map(r=>r.id)));
 const separate=(controller.filteredRequests||[]).filter(r=>!linkedIds.has(r.id)&&(!ridesOnly||r.service_type==='ambulance'));
 const extra=separate.length?countLabel(separate.length,ridesOnly?'additional ambulance call':'additional request')+' visible outside the shown facilities.':null;
 const units=(controller.processedAmbulances||[]).length;
 const fleet=units?countLabel(units,'ambulance')+' visible.':null;
 return [headline,...detail,more,extra,fleet,hidden,partial].filter(Boolean).join('\n');
}
export function summarizeMapIvi(controller,kind='summary'){
 if(controller.privateLocationView)return 'You are viewing your private location. Workspace records are hidden.';
 if(controller.isDriverMode){
  if(controller.driverFeedLoading)return 'Checking your assignment.';
  if(controller.driverFeedError)return 'Your assignment is unavailable right now.';
  if(!controller.driverAssignment)return 'No assignment is currently loaded.';
  const status=controller.driverAssignment.assignment_status;
  return `Your assignment is ${status ? String(status).replace(/_/g,' ') : 'loaded, but its status is unavailable'}. ${controller.activeRoutes?.length?'A connected route is visible.':'No connected route is currently visible.'}`;
 }
 if(controller.loading||controller.error)return 'The map records are not fully loaded yet.';
 const contextual=networkSummary(controller,kind);
 if(contextual)return contextual;
 const layers=controller.showLayers||{}, source=controller.mapData?.sourceState||{};
 // Network renderer layer flags are derived from nonempty projected arrays,
 // not the user's visibility preferences; consult the actual group/row toggles.
 const visibility=controller.network?controller.networkVisibility:null;
 const networkGroups={emergencies:['beds','rides'],ambulances:['fleet'],hospitals:['facilities']};
 const markerType={emergencies:'emergency',ambulances:'ambulance',hospitals:'hospital'};
 const label=(key,records,name)=>{
  const requested=visibility ? Boolean(records?.length || networkGroups[key].some(group=>visibility.groups?.[group]) ||
    Object.entries(visibility.overrides||{}).some(([id,enabled])=>enabled&&id.startsWith(markerType[key]+':'))) : layers[key]!==false;
  if(!requested)return `${name}: hidden`;
  if(source[key]?.ready===false||!Array.isArray(records))return `${name}: unavailable`;
  return `${records.length} ${records.length===1?({requests:"request",ambulances:"ambulance",facilities:"facility"}[name]):name}`;
 };
 return [label('emergencies',controller.filteredRequests,'requests'),label('ambulances',controller.processedAmbulances,'ambulances'),label('hospitals',controller.processedHospitals,'facilities')].join(', ')+'. These are loaded map records, not organization-wide totals.';
}
export function mapIviTurn(question,controller,origin,camera=requestMapCamera,previousAction=null,previousService=null){
 const sceneAnswer=mapIviSceneAnswer(question,controller,controller.iviScene);
 if(sceneAnswer)return result(sceneAnswer);
 if(/^unit status[?.!]?$/i.test(String(question).trim())&&controller.selectedMarker?.type==='ambulance')
  return result(scopedRecord(controller,'ambulance') ? explainSelectedMapRecord(controller,'explain-record') : 'The selected unit is unavailable in this map view.');
 let intent=parseMapIviIntent(question);
 if(intent==='repeat'){
  if(!repeatableCamera(previousAction))return result('Which map movement would you like me to repeat? Try “Zoom in” or “Pan left”.');
  intent=previousAction;
 }
 const localService=(!intent||(['ride-summary','attention-on'].includes(intent)&&controller.selectedMarker?.type==='hospital'&&!/\bmap[?.!]*$/i.test(question)))&&resolveMapServiceIntent(question,controller,previousService);
 if(localService){
  const {answer,choices,marker}=answerMapServiceIntent(localService,controller);
  return {...result(answer),serviceIntent:localService,choices,requestLink:Boolean(marker)};
 }
 if(['explain-record','record-status','record-priority'].includes(intent)){
  const reply=result(explainSelectedMapRecord(controller,intent));
  if(intent==='record-status'&&scopedRecord(controller,'emergency'))reply.serviceIntent={type:'request-field',field:'status'};
  return reply;
 }
 if(intent==='attention-off'){
  if(!controller.attentionOnly||!controller.setAttentionOnly)return result('The Needs attention filter is not active.');
  controller.setAttentionOnly(false);return result('Needs attention cleared. Your previous map visibility is restored.');
 }
 if(intent==='attention-on'){
  if(controller.privateLocationView||controller.network?.requestsReady!==true||!['admin','org_admin','dispatcher'].includes(controller.network.role)||!controller.setAttentionOnly)
   return result('Needs attention is unavailable in this map view. You can still use Browse.');
  controller.setAttentionOnly(true);
  return result('Needs attention is on. Request pins now show loaded pending-approval requests with mapped locations. Your selected record stays open.');
 }
 if(intent==='hello')return result('I can show you which facilities have requests, explain active rides, or move the map.');
 if(['summary','facility-summary','ride-summary'].includes(intent))return result(summarizeMapIvi(controller,intent));
 if(intent==='fit-route'&&controller.privateLocationView)return result('Workspace routes are hidden in your private location view. Return to the workspace map first.');
 if(intent==='fit-route'&&!controller.activeRoutes?.length)return result('There is no connected route to frame yet. Select a connected ride first.');
 if(cameraCopy[intent])return camera(intent,origin)?result(cameraCopy[intent],intent):result('The map camera is unavailable in this view. Try again when the map loads.');
 return result('I can control this map and explain its visible state. Dispatch, assignment changes and clinical actions stay in their authorized request workflow. Try “Zoom in” or “Show route”.');
}
export function mapIviReply(question,controller,origin,camera=requestMapCamera){
 return mapIviTurn(question,controller,origin,camera).answer;
}
export function MapIviProvider({controller,children}){
 const {user,profile,orgId}=useAuth();
 const copilot=useConsoleCopilot();
 const focusType=controller.selectedMarker?.type;
 const scope=JSON.stringify([getOperationalReadScope(user,profile),profile?.status,profile?.is_active,orgId,
  Array.isArray(profile?.organization_scope?.facilityIds)?[...profile.organization_scope.facilityIds].sort():null,
  controller.network?.role,controller.demo,Boolean(controller.privateLocationView),focusType,controller.selectedMarker?.data?.id,
  Boolean(focusType&&scopedRecord(controller,focusType))]);
 const [session,setSession]=useState({scope,active:null,turns:[]});
 const [closingGuide,setClosingGuide]=useState(null);
 const inlineGuide=Boolean(copilot.inlineMapActive&&!controller.privateLocationView);
 const current=session.scope===scope?session:{scope,active:null,turns:[]};
 useEffect(()=>{setSession(s=>s.scope===scope?s:{scope,active:null,turns:[]});},[scope]);
 const change=fn=>setSession(previous=>fn(previous.scope===scope?previous:{scope,active:null,turns:[]}));
 const scene=mapIviScene(current.scene);
 const sceneController={...controller,iviScene:scene};
 const open=(id,question,nextScene)=>{
  const next=mapIviScene(nextScene);
  change(s=>({...s,active:id,scene:next,turns:question?[{question,...mapIviTurn(question,{...controller,iviScene:next})}]:mapIviScene(s.scene)===next?s.turns:[]}));
 };
 const suggestions=getMapIviSuggestions(sceneController,scene);
 const close=id=>change(s=>s.active===id?{...s,active:null}:s);
 const openGuide=question=>!controller.privateLocationView&&copilot.openMapGuide?.(question)===true;
 // Keep the canonical draft's own confirmation guard when leaving the sheet.
 const requestBrowse=id=>{
  if(inlineGuide){if(copilot.guide?.busy||copilot.isExecuting)return false;setClosingGuide(id);copilot.closeCopilot();return false;}
  close(id);return true;
 };
 useEffect(()=>{if(closingGuide&&!copilot.inlineMapActive){close(closingGuide);setClosingGuide(null);}else if(closingGuide&&copilot.inlineMapActive&&!copilot.discardRequested&&copilot.guide?.draftActive)setClosingGuide(null);},[closingGuide,copilot.inlineMapActive,copilot.discardRequested,copilot.guide?.draftActive,scope]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(controller.privateLocationView&&copilot.inlineMapActive)copilot.abandonMapGuide?.();},[controller.privateLocationView,copilot.inlineMapActive]); // eslint-disable-line react-hooks/exhaustive-deps
 const previousService=current.turns.at(-1)?.serviceIntent;
 const handlesLocal=(question,prior=previousService)=>Boolean(mapIviSceneAnswer(question,sceneController,scene)||(/^unit status[?.!]?$/i.test(String(question).trim())&&controller.selectedMarker?.type==='ambulance')||parseMapIviIntent(question)||resolveMapServiceIntent(question,sceneController,prior));
 const localAsk=(question,origin,prior=previousService)=>{
  const turn=mapIviTurn(question,sceneController,origin,requestMapCamera,current.turns.at(-1)?.cameraAction,prior);
  change(s=>({...s,turns:[...s.turns,{question,...turn}].slice(-12)}));return turn.answer;
 };
 const ask=(question,origin)=>{if(!handlesLocal(question)&&openGuide(question))return;localAsk(question,origin);};
 // Only the immediately visible Map reply can supply inline follow-up context.
 const askInline=(question,origin,continuesMap)=>{
  const prior=continuesMap?previousService:null;
  return handlesLocal(question,prior)?localAsk(question,origin,prior):null;
 };
 const latest=current.turns.at(-1);
 const choose=id=>{
  const choice=latest?.choices?.find(item=>item.id===id);
  if(!choice)return;
  const marker=resolveMapServiceChoice(controller,latest.serviceIntent,id);
  if(marker){controller.setSelectedMarker(marker);return;}
  change(s=>({...s,turns:[...s.turns,{question:'Open request on the map',...result('This request is no longer in the current list. Ask for an updated list or return to Browse.'),serviceIntent:latest.serviceIntent}].slice(-12)}));
 };
 const requestMarker=latest?.requestLink?answerMapServiceIntent(latest.serviceIntent,controller).marker:null;
 return <Context.Provider value={{attentionOnly:controller.attentionOnly,clearAttention:()=>controller.setAttentionOnly?.(false),active:current.active,scope:JSON.stringify([scope,scene]),suggestions,turns:current.turns,open,close,requestBrowse,ask,localAsk,handlesLocal,askInline,choose,requestMarker,inlineGuide,guide:copilot.guide,guideAvailable:!controller.privateLocationView&&copilot.guideAvailable,openGuide,newGuideChat:copilot.newGuideChat,closeGuide:copilot.closeCopilot,hasRoute:!controller.privateLocationView&&Boolean(controller.activeRoutes?.length)}}>{children}</Context.Provider>;
}
export function MapIviConversation(){
 const ivi=useMapIvi(),host=useRef(null),end=useRef(null);
 const turns=ivi?.turns||[];
 useEffect(()=>{if(end.current){const parent=end.current.parentElement;parent.scrollTop=parent.scrollHeight;}},[turns.length]);
 if(!ivi)return null;
 const ask=q=>ivi.ask(q,host.current?.closest('[data-standalone-map]'));
 if(ivi.inlineGuide&&ivi.guide)return <div className="map-ivi-inline" data-map-ivi-conversation data-map-ivi-workspace ref={host}><IviHeader hideHistory onNewChat={ivi.newGuideChat} disabled={ivi.guide.busy}/><div data-ivi-conversation-body><GroundedGuidePanel key={ivi.guide.sessionId} {...ivi.guide} onLocalMapAsk={(q,continuesMap)=>ivi.askInline(q,host.current?.closest('[data-standalone-map]'),continuesMap)}/></div></div>;
 return <div className="map-ivi-conversation" data-map-ivi-conversation ref={host}>
   <div className="map-ivi-turns" role="log" aria-label="Map conversation" aria-live="polite">
     {!turns.length?<div data-map-ivi-empty className="w-full min-w-0 space-y-3 px-2 text-center">
       <div className="flex flex-col items-center gap-1"><IviPresence size={64}/><span className="font-semibold text-lg">What would you like to see?</span></div>
       <div data-map-ivi-suggestions className="flex flex-wrap justify-center gap-2">{ivi.suggestions.map(q=><button key={q} type="button" className="surface-control max-w-full rounded-pill px-3 min-h-10 text-sm font-medium" onClick={()=>ask(q)}>{q}</button>)}</div>
     </div>:turns.map((turn,i)=><div key={i} data-map-ivi-turn={i} tabIndex={-1} className="space-y-2"><p className="ml-auto w-fit max-w-[88%] rounded-card surface-control px-3 py-2 text-sm break-words">{turn.question}</p><div className="flex items-start gap-2 text-sm leading-relaxed"><IviMark size={21}/><p className="whitespace-pre-line">{turn.answer}</p></div></div>)}
     {Boolean(turns.at(-1)?.choices?.length)&&<ul aria-label="Requests in this facility" className="grid gap-2">{turns.at(-1).choices.map(choice=><li key={choice.id}><button type="button" className="surface-control rounded-card px-3 py-2 min-h-11 w-full text-sm font-medium text-left" onClick={()=>ivi.choose(choice.id)}>View {choice.label}</button></li>)}</ul>}
   {ivi.requestMarker&&<MapRecordLink marker={ivi.requestMarker}/>}
   <div ref={end}/>
   </div>
   {ivi.guideAvailable&&<button type="button" className="min-h-10 text-sm text-muted-foreground font-medium text-left px-2" onClick={()=>ivi.openGuide('')}>Explore console workflows</button>}
   <CopilotComposer onAsk={ask} voiceReply={{key:turns.at(-1),text:privateVoiceReply}}/>
 </div>;
}
