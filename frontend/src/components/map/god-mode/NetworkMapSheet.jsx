import React, { useState } from 'react';
import { ArrowLeft, BellRing, Layers3, Hospital, Ambulance, Bed, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { AppMapSheet } from '../AppMapSheet';
import { MapRecordIdentity } from '../MapRecordOverview';
import {PROVIDER_MAP_TONES} from '../MarkerIcons/providerMarker';
import { MapRecordLink } from '../MapRecordLink';
import { initialNetworkVisibility, isMarkerVisible } from './networkMapModel';
import { resolveMapEntityLocation } from '../mapViewModel';

function VisibilityToggle({markers,group,visibility,changeVisibility,label}) {
  if(!changeVisibility)return null;
  const available=markers.filter(marker=>resolveMapEntityLocation(marker.data));
  const shown=available.filter(marker=>isMarkerVisible(visibility,marker)).length;
  const all=available.length>0&&shown===available.length, mixed=shown>0&&!all;
  const Icon=shown>0?Eye:EyeOff;
  return <button type="button" data-marker-visibility={group||markers[0]?.data.id} aria-label={`${label} visibility`} title={available.length?(all?'Hide on map':'Show on map'):'Location unavailable'} aria-pressed={mixed?'mixed':all}
    disabled={!available.length} onClick={()=>changeVisibility(markers,!all,group)}
    className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-pill transition-colors focus-visible:outline focus-visible:outline-2 disabled:opacity-30 ${shown?'surface-control text-foreground':'text-muted-foreground hover:bg-foreground/[0.06]'}`}>
    <Icon size={19} aria-hidden="true"/>{mixed&&<span aria-hidden="true" className="absolute right-1 top-1 h-2 w-2 rounded-pill bg-current"/>}
  </button>;
}


const labelCount = (value, ready, exact) => !ready ? '—' : exact ? String(value) : value ? `${value}+` : '—';
const row = 'flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-card px-3 py-2 text-left hover:bg-foreground/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px]';
function NetworkAction({ icon: Icon, title, detail, value, tone, onClick, toggle }) {
  return <div className="flex items-center gap-1"><button type="button" onClick={onClick} className={row}>
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill surface-control provider-sheet-identity" style={tone?{'--marker-tone':PROVIDER_MAP_TONES[tone]}:undefined}><Icon size={20} aria-hidden="true"/></span>
    <span className="min-w-0 flex-1"><span className="block font-semibold text-sm">{title}</span>{detail && <span className="block text-xs text-muted-foreground">{detail}</span>}</span>
    {value !== undefined ? <span className="font-semibold tabular-nums">{value}</span> : !toggle && <ChevronRight size={16} className="text-muted-foreground"/>}
  </button>{toggle}</div>;
}
export function NetworkMapSheet({ network, selectedMarker, select, units = [], privateLocationView, visibility=initialNetworkVisibility(), changeVisibility }) {
  const [stage, setStage] = useState('network');
  const [expanded, setExpanded] = useState(false);
  const [parentStage,setParentStage]=useState('network');
  const facility = selectedMarker?.type === 'hospital' ? network.facilities.find(f => f.hospital.id === selectedMarker.data.id) : null;
  if (privateLocationView || (selectedMarker && !facility)) return null;
  const go = next => { setExpanded(false); setParentStage(stage); setStage(next); };
  const back = () => { if(facility){select(null);return;} setExpanded(false); setStage(['beds','rides','fleet','facilities'].includes(stage)?parentStage:'network'); setParentStage('network'); };
  const title = facility?.hospital.name || {network:network.role==='admin'?'Network':network.role==='dispatcher'?'Dispatch':network.role==='org_admin'?'Operations':'Care network',need:'Needs attention',browse:'Browse services',facilities:'Facilities',beds:'Bed requests',rides:'Ambulance calls',fleet:'Ambulances'}[stage];
  const records = facility ? facility.requests.map(data=>({type:'emergency',data})) :
    stage === 'need' ? network.attention.map(data=>({type:'emergency',data})) :
    stage === 'facilities' ? network.facilities.map(f=>({type:'hospital',data:f.hospital})) :
    stage === 'fleet' ? units.map(data=>({type:'ambulance',data})) :
    ['rides','beds'].includes(stage) ? network.active.filter(r=>r.service_type===(stage==='beds'?'bed':'ambulance')).map(data=>({type:'emergency',data})) : [];
  const groups={
    facilities:network.facilities.map(f=>({type:'hospital',data:f.hospital})),
    fleet:units.map(data=>({type:'ambulance',data})),
    rides:network.active.filter(r=>r.service_type==='ambulance').map(data=>({type:'emergency',data})),
    beds:network.active.filter(r=>r.service_type==='bed').map(data=>({type:'emergency',data})),
  };
  const toggle=(group,label)=>changeVisibility?<VisibilityToggle markers={groups[group]} group={group} visibility={visibility} changeVisibility={changeVisibility} label={label}/>:null;
  const count = n => labelCount(n,network.requestsReady,network.exact);
  const isDispatcher=network.role==='dispatcher', isClinical=network.role==='provider';
  const service=(group,Icon,label,tone)=><NetworkAction icon={Icon} tone={tone} title={label} toggle={toggle(group,label)} onClick={()=>go(group)}/>;
  const facilitiesAction=()=>service('facilities',Hospital,'Facilities','hospital');
  const ridesAction=()=>service('rides',Ambulance,'Ambulance calls','ambulance');
  const bedsAction=()=>service('beds',Bed,'Bed requests','bed');
  const fleetAction=()=>service('fleet',Ambulance,'Ambulances','ambulance');
  return <AppMapSheet title={title} className="network-map-sheet" initial="half" collapsedContent={<div className="map-network-summary"><span className="text-sm font-semibold">{title}</span>{stage==='network'&&!facility&&<span className="text-xs text-muted-foreground">{count(network.active.length)} active requests</span>}{facility&&<button type="button" onClick={back} aria-label="Back to network" className="chrome-glass h-11 w-11 shrink-0 rounded-pill grid place-items-center"><ArrowLeft size={18}/></button>}</div>}>
    <div data-network-map-sheet className="space-y-2">
      <header className="flex items-center gap-3 pb-2">
        {(stage!=='network'||facility) && <button type="button" aria-label="Back to network" onClick={back} className="surface-control flex h-11 w-11 shrink-0 items-center justify-center rounded-pill"><ArrowLeft size={19}/></button>}
        <div className="min-w-0 flex-1"><h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          {stage==='network'&&!facility && <p className="text-xs text-muted-foreground">{labelCount(network.facilities.length,network.hospitalsReady,network.exact)} {network.facilities.length===1?'facility':'facilities'} · {count(network.active.length)} active {network.active.length===1?'request':'requests'}</p>}
          {!network.exact && <span className="text-xs text-muted-foreground">Partial or unavailable live counts</span>}
        </div>
        {!facility&&groups[stage]&&toggle(stage,title)}
      </header>
      {stage==='network'&&!facility ? <>
        {!isClinical && <NetworkAction icon={BellRing} tone="attention" title="Needs attention" detail="Pending review" value={count(network.attention.length)} onClick={()=>go('need')}/>}
        {isDispatcher && <>{ridesAction()}{fleetAction()}</>}
        {isClinical ? <>{bedsAction()}{ridesAction()}{facilitiesAction()}</> :
          <NetworkAction icon={Layers3} title="Browse services" detail="Facilities, requests and units" onClick={()=>go('browse')}/>}
      </> : stage==='browse'&&!facility ? <>
        {isDispatcher ? <>{fleetAction()}{ridesAction()}{bedsAction()}{facilitiesAction()}</> :
          <>{facilitiesAction()}{ridesAction()}{bedsAction()}{!isClinical&&fleetAction()}</>}
      </> : <>
        {facility && <MapRecordLink marker={{type:'hospital',data:facility.hospital}}/>}
        {(expanded||records.length<=5?records:records.slice(0,4)).map(marker=><div key={`${marker.type}:${marker.data.id}`} className="flex items-center gap-1"><button type="button" className={row} onClick={()=>select(marker)}><div className="min-w-0 flex-1"><MapRecordIdentity marker={marker}/></div>{marker.type==='hospital' && <span className="font-semibold tabular-nums">{count(network.facilities.find(f=>f.hospital.id===marker.data.id)?.attention||0)}</span>}</button><VisibilityToggle markers={[marker]} visibility={visibility} changeVisibility={changeVisibility} label={marker.data.call_sign||marker.data.name||marker.data.display_id||"Record"}/></div>)}
        {records.length>5&&<button type="button" aria-expanded={expanded} className="w-full min-h-11 text-sm font-medium" onClick={()=>setExpanded(v=>!v)}>{expanded?'Show less':`Show ${records.length-4} more`}</button>}
        {records.length===0&&<p className="px-3 py-3 text-sm text-muted-foreground">{network.exact?'No matching records':'No loaded matching records'}</p>}
      </>}
    </div>
  </AppMapSheet>;
}
