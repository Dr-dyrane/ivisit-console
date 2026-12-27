import React, { useState } from 'react';
import { ArrowLeft, BellRing, Layers3, Hospital, Ambulance, Bed, ChevronRight } from 'lucide-react';
import { AppMapSheet } from '../AppMapSheet';
import { MapRecordIdentity } from '../MapRecordOverview';
import {PROVIDER_MAP_TONES} from '../MarkerIcons/providerMarker';
import { MapRecordLink } from '../MapRecordLink';

const labelCount = (value, ready, exact) => !ready ? '—' : exact ? String(value) : value ? `${value}+` : '—';
const row = 'flex min-h-14 w-full items-center gap-3 rounded-card px-3 py-2 text-left hover:bg-foreground/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px]';
function NetworkAction({ icon: Icon, title, detail, value, tone, onClick }) {
  return <button type="button" onClick={onClick} className={row}>
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill surface-control provider-sheet-identity" style={tone?{'--marker-tone':PROVIDER_MAP_TONES[tone]}:undefined}><Icon size={20} aria-hidden="true"/></span>
    <span className="min-w-0 flex-1"><span className="block font-semibold text-sm">{title}</span>{detail && <span className="block text-xs text-muted-foreground">{detail}</span>}</span>
    {value !== undefined ? <span className="font-semibold tabular-nums">{value}</span> : <ChevronRight size={16} className="text-muted-foreground"/>}
  </button>;
}
export function NetworkMapSheet({ network, selectedMarker, select, units = [], privateLocationView }) {
  const [stage, setStage] = useState('network');
  const [expanded, setExpanded] = useState(false);
  const facility = selectedMarker?.type === 'hospital' ? network.facilities.find(f => f.hospital.id === selectedMarker.data.id) : null;
  if (privateLocationView || (selectedMarker && !facility)) return null;
  const go = next => { setExpanded(false); setStage(next); };
  const back = () => facility ? select(null) : go(['beds','rides','fleet','facilities'].includes(stage) ? 'browse' : 'network');
  const title = facility?.hospital.name || {network:network.role==='admin'?'Network':network.role==='dispatcher'?'Dispatch':network.role==='org_admin'?'Operations':'Care network',need:'Needs attention',browse:'Browse services',facilities:'Facilities',beds:'Bed requests',rides:'Ambulance calls',fleet:'Ambulances'}[stage];
  const records = facility ? facility.requests.map(data=>({type:'emergency',data})) :
    stage === 'need' ? network.attention.map(data=>({type:'emergency',data})) :
    stage === 'facilities' ? network.facilities.map(f=>({type:'hospital',data:f.hospital})) :
    stage === 'fleet' ? units.map(data=>({type:'ambulance',data})) :
    ['rides','beds'].includes(stage) ? network.active.filter(r=>r.service_type===(stage==='beds'?'bed':'ambulance')).map(data=>({type:'emergency',data})) : [];
  const count = n => labelCount(n,network.requestsReady,network.exact);
  return <AppMapSheet title={title} className="network-map-sheet" initial="half">
    <div data-network-map-sheet className="space-y-2">
      <header className="flex items-center gap-3 pb-2">
        {(stage!=='network'||facility) && <button type="button" aria-label="Back to network" onClick={back} className="surface-control flex h-11 w-11 shrink-0 items-center justify-center rounded-pill"><ArrowLeft size={19}/></button>}
        <div className="min-w-0 flex-1"><h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          {stage==='network'&&!facility && <p className="text-xs text-muted-foreground">{labelCount(network.facilities.length,network.hospitalsReady,network.exact)} {network.facilities.length===1?'facility':'facilities'} · {count(network.active.length)} active {network.active.length===1?'request':'requests'}</p>}
          {!network.exact && <span className="text-xs text-muted-foreground">Partial or unavailable live counts</span>}
        </div>
      </header>
      {stage==='network'&&!facility ? <>
        <NetworkAction icon={BellRing} tone="attention" title="Needs attention" detail="Pending review" value={count(network.attention.length)} onClick={()=>go('need')}/>
        <NetworkAction icon={Layers3} title="Browse services" detail="Facilities, requests and units" onClick={()=>go('browse')}/>
      </> : stage==='browse'&&!facility ? <>
        <NetworkAction icon={Hospital} tone="hospital" title="Facilities" onClick={()=>go('facilities')}/>
        <NetworkAction icon={Ambulance} tone="ambulance" title="Ambulance calls" onClick={()=>go('rides')}/>
        <NetworkAction icon={Bed} tone="bed" title="Bed requests" onClick={()=>go('beds')}/>
        <NetworkAction icon={Ambulance} tone="ambulance" title="Ambulances" onClick={()=>go('fleet')}/>
      </> : <>
        {facility && <MapRecordLink marker={{type:'hospital',data:facility.hospital}}/>}
        {(expanded||records.length<=5?records:records.slice(0,4)).map(marker=><button type="button" key={`${marker.type}:${marker.data.id}`} className={row} onClick={()=>select(marker)}><div className="min-w-0 flex-1"><MapRecordIdentity marker={marker}/></div>{marker.type==='hospital' && <span className="font-semibold tabular-nums">{count(network.facilities.find(f=>f.hospital.id===marker.data.id)?.attention||0)}</span>}</button>)}
        {records.length>5&&<button type="button" aria-expanded={expanded} className="w-full min-h-11 text-sm font-medium" onClick={()=>setExpanded(v=>!v)}>{expanded?'Show less':`Show ${records.length-4} more`}</button>}
        {records.length===0&&<p className="px-3 py-3 text-sm text-muted-foreground">{network.exact?'No matching records':'No loaded matching records'}</p>}
      </>}
    </div>
  </AppMapSheet>;
}
