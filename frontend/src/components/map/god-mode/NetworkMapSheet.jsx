import React, { useLayoutEffect, useRef, useState } from 'react';
import { BellRing, Layers3, Hospital, Ambulance, Bed, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { AppMapSheet } from '../AppMapSheet';
import { DockGlyph } from '../../navigation/DockGlyph';
import { MapRecordIdentity } from '../MapRecordOverview';
import {PROVIDER_MAP_TONES} from '../MarkerIcons/providerMarker';
import { MapRecordLink } from '../MapRecordLink';
import { MapRequestRow } from './MapRequestRow';
import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import { getStandardizedPatient } from '../../../utils/patientUtils';
import { initialNetworkVisibility, isMarkerVisible, needsNetworkAttention, rankNetworkShortcuts } from './networkMapModel';
import { resolveMapEntityLocation } from '../mapViewModel';
import { statusLabel } from '../../mobile/mobile-map/mobileMapPresentation';

function VisibilityToggle({markers,group,visibility,changeVisibility,label,quiet=false}) {
  if(!changeVisibility)return null;
  const available=markers.filter(marker=>resolveMapEntityLocation(marker.data));
  const shown=available.filter(marker=>isMarkerVisible(visibility,marker)).length;
  const all=available.length>0&&shown===available.length, mixed=shown>0&&!all;
  const Icon=shown>0?Eye:EyeOff;
  return <button type="button" data-marker-visibility={group||markers[0]?.data.id} aria-label={`${label} visibility`} title={available.length?(all?'Hide on map':'Show on map'):'Location unavailable'} aria-pressed={mixed?'mixed':all}
    disabled={!available.length} onClick={()=>changeVisibility(markers,!all,group)}
    className={'map-visibility-toggle relative flex h-11 w-11 shrink-0 items-center justify-center rounded-pill disabled:opacity-30 ' + (quiet ? 'map-request-visibility' : '')}>
    <span className={'map-visibility-icon relative grid size-7 place-items-center rounded-pill text-muted-foreground ' + (shown&&!quiet ? 'surface-control text-foreground' : '')} aria-hidden="true">
      <Icon size={14}/>{mixed&&<span className="absolute right-0.5 top-0.5 size-1.5 rounded-pill bg-current"/>}
    </span>
  </button>;
}


const labelCount = (value, ready, exact) => !ready ? '—' : exact ? String(value) : value ? `${value}+` : '—';
const row = 'flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-card py-1 text-left hover:bg-foreground/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px]';
function NetworkAction({ icon: Icon, title, detail, value, tone, onClick, toggle, stageTarget }) {
  return <div className="flex items-center gap-1"><button type="button" data-map-stage-target={stageTarget} onClick={onClick} aria-label={toggle?title:undefined} className={row}>
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${tone && tone !== 'attention' ? 'map-sheet-service-glyph' : 'rounded-pill surface-control provider-sheet-identity'}`} style={tone?{'--marker-tone':PROVIDER_MAP_TONES[tone]}:undefined}>{tone && tone !== 'attention' ? <SpatialRecordGlyph kind={tone} icon={Icon} size={34}/> : <Icon size={20} aria-hidden="true"/>}</span>
    <span className="min-w-0 flex-1"><span className="block font-semibold text-sm">{title}</span>{detail && <span className="block text-xs text-muted-foreground">{detail}</span>}</span>
    {value !== undefined ? <span className="font-semibold tabular-nums">{value}</span> : !toggle && <ChevronRight size={16} className="text-muted-foreground"/>}
  </button>{toggle}</div>;
}
export function NetworkMapSheet({ network, selectedMarker, select, units = [], privateLocationView, visibility=initialNetworkVisibility(), changeVisibility, compactBrowse=false }) {
  const [stage, setStage] = useState('network');
  const [expanded, setExpanded] = useState(false);
  const [parentStage,setParentStage]=useState('network');
  const returnContext = useRef(null);
  const list = useRef(null);
  const returnStage = useRef(null);
  const parentContext = useRef(null);
  const facilityContext = useRef(null);
  const [lastRequest, setLastRequest] = useState(null);
  const priorDetent=useRef('half');
  const rememberDetent=React.useCallback(value=>{if(!selectedMarker)priorDetent.current=value;},[selectedMarker?.type,selectedMarker?.data?.id]);
  const facilityId = selectedMarker?.type === 'hospital' ? selectedMarker.data.id :
    !selectedMarker ? returnContext.current?.facilityId : null;
  const facility = facilityId ? network.facilities.find(f => f.hospital.id === facilityId) : null;
  useLayoutEffect(() => {
    const saved = returnContext.current;
    if (privateLocationView) { returnContext.current = null; return; }
    if (selectedMarker || !saved?.restore || !list.current) return;
    saved.restore = false;
    const row = [...list.current.querySelectorAll('[data-map-request-row]')].find(item => item.dataset.mapRequestRow === String(saved.id));
    if (!row) return;
    row.focus({preventScroll:true});
    const viewport = list.current.closest('.app-map-sheet-scroll');
    if (viewport) viewport.scrollTop = saved.scroll;
  }, [selectedMarker, privateLocationView]);
  useLayoutEffect(()=>{
    if(!returnStage.current||selectedMarker||!list.current)return;
    const {target,scroll}=returnStage.current;
    returnStage.current=null;
    [...list.current.querySelectorAll('[data-map-stage-target]')].find(node=>node.dataset.mapStageTarget===target)?.focus({preventScroll:true});
    const viewport=list.current.closest('.app-map-sheet-scroll');
    if(viewport)viewport.scrollTop=scroll;
  },[stage,selectedMarker]);
  if (privateLocationView || (selectedMarker && !facility)) return null;
  const openRequest = (marker, event) => {
    const viewport = event.currentTarget.closest('.app-map-sheet-scroll');
    returnContext.current = {id:marker.data.id, facilityId:facility?.hospital.id, scroll:viewport?.scrollTop || 0,
      detent:event.currentTarget.closest('[data-app-map-sheet]')?.dataset.detent || 'half', restore:true};
    setLastRequest(marker.data.id);
    select(marker);
  };
  const listScroll=()=>list.current?.closest('.app-map-sheet-scroll')?.scrollTop||0;
  const go = next => { parentContext.current={target:next,scroll:listScroll()};returnContext.current = null; setLastRequest(null); setExpanded(false); setParentStage(stage); setStage(next); };
  const back = () => {
    returnContext.current = null;
    setLastRequest(null);
    if(facility){returnStage.current=facilityContext.current;facilityContext.current=null;select(null);return;}
    returnStage.current=parentContext.current?.target===stage?parentContext.current:{target:stage,scroll:0};
    setExpanded(false);setStage(['beds','rides','fleet','facilities'].includes(stage)?parentStage:'network');setParentStage('network');
  };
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
  const service=(group,Icon,label,tone)=>{
    const available=groups[group].filter(marker=>resolveMapEntityLocation(marker.data));
    const shown=available.filter(marker=>isMarkerVisible(visibility,marker)).length;
    const detail=available.length ? `${shown} of ${available.length} shown on map` : 'No mapped locations';
    return <NetworkAction stageTarget={group} icon={Icon} tone={tone} title={label} detail={detail} toggle={toggle(group,label)} onClick={()=>go(group)}/>;
  };
  const facilitiesAction=()=>service('facilities',Hospital,'Facilities','hospital');
  const ridesAction=()=>service('rides',Ambulance,'Ambulance calls','ambulance');
  const bedsAction=()=>service('beds',Bed,'Bed requests','bed');
  const fleetAction=()=>service('fleet',Ambulance,'Ambulances','ambulance');
  const isOverview=stage==='network'&&!facility;
  const subtitle=isOverview
    ? `${labelCount(network.facilities.length,network.hospitalsReady,network.exact)} ${network.facilities.length===1?'facility':'facilities'} · ${count(network.active.length)} active ${network.active.length===1?'request':'requests'}`
    : facility&&compactBrowse ? statusLabel(facility.hospital.status,'Status not recorded') : !facility&&stage!=='browse'&&network.exact ? `${records.length} ${records.length===1?'record':'records'}` : null;
  const heading=<header className="map-sheet-heading">
    <h2 className="text-base font-semibold leading-tight [overflow-wrap:anywhere]">{title}</h2>
    {subtitle&&<p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
    {!network.exact&&<p className="text-xs text-muted-foreground">Partial or unavailable live counts</p>}
    {!facility&&groups[stage]&&<div className="map-sheet-heading-visibility">{toggle(stage,title)}</div>}
  </header>;
  const compactRoot=compactBrowse&&isOverview;
  const shortcuts={
    need:['notifications','Attention','attention'],
    facilities:['hospitals','Facilities','hospital'],
    rides:['ambulances','Calls','ambulance'],
    beds:['beds','Beds','bed'],
    fleet:['ambulances','Fleet','ambulance'],
  };
  const body=({detent,setDetent})=>
    <div ref={list} data-network-map-sheet data-map-network-overview={isOverview || undefined} className="space-y-1">
      {heading}
      {compactRoot&&detent==='half'?<div className="map-browse-shortcuts" aria-label="Map services">
        {rankNetworkShortcuts(network,units).map(({target,emphasis,count})=>{
          const [glyph,label,tone]=shortcuts[target];
          return <button key={target} type="button" data-map-shortcut data-map-stage-target={target} data-map-orb-emphasis={emphasis}
            aria-label={label} aria-description={count ? `${count} ${count===1?'request':'requests'} awaiting approval` : undefined} onClick={()=>go(target)} className="map-browse-shortcut">
            <span className="map-browse-shortcut-icon identity-orb" style={{'--marker-tone':PROVIDER_MAP_TONES[tone]}}>
              <DockGlyph id={glyph} size={30} className="map-shortcut-filled-glyph"/>
              {count>0 && <span className="map-orb-count" aria-hidden="true">{count>9?'9+':count}</span>}
            </span><span>{label}</span>
          </button>;
        })}
      </div>:stage==='network'&&!facility ? <>
        {!isClinical && <NetworkAction stageTarget="need" icon={BellRing} tone="attention" title="Needs attention" detail="Pending review" value={count(network.attention.length)} onClick={()=>go('need')}/>}
        {isDispatcher && <>{ridesAction()}{fleetAction()}</>}
        {isClinical ? <>{bedsAction()}{ridesAction()}{facilitiesAction()}</> :
          <NetworkAction stageTarget="browse" icon={Layers3} title="Browse services" detail="Facilities, requests and units" onClick={()=>go('browse')}/>}
      </> : stage==='browse'&&!facility ? <>
        {isDispatcher ? <>{fleetAction()}{ridesAction()}{bedsAction()}{facilitiesAction()}</> :
          <>{facilitiesAction()}{ridesAction()}{bedsAction()}{!isClinical&&fleetAction()}</>}
      </> : <>
        {facility && <MapRecordLink marker={{type:'hospital',data:facility.hospital}}/>}
        {compactBrowse&&facility&&detent==='half'&&<button type="button" className="map-record-more" onClick={()=>setDetent('expanded')}>View facility requests<ChevronRight size={16} aria-hidden="true"/></button>}
        {(!compactBrowse||!facility||detent==='expanded')&&(expanded||records.length<=5?records:records.slice(0,4)).map(marker=><div key={`${marker.type}:${marker.data.id}`} className="flex items-center gap-1">{marker.type==='emergency' ? <MapRequestRow request={marker.data} statusImplied={!facility && stage==='need' && needsNetworkAttention(marker.data)} selected={lastRequest===marker.data.id} onOpen={event=>openRequest(marker,event)}/> : <button type="button" data-map-stage-target={`${marker.type==='hospital'?'facility':'unit'}:${marker.data.id}`} className={row} onClick={()=>{returnContext.current=null;setLastRequest(null);if(marker.type==='hospital')facilityContext.current={target:`facility:${marker.data.id}`,scroll:listScroll()};select(marker);}}><div className="min-w-0 flex-1"><MapRecordIdentity marker={marker} spatial solidServiceGlyph/></div>{marker.type==='hospital' && <span className="font-semibold tabular-nums">{count(network.facilities.find(f=>f.hospital.id===marker.data.id)?.attention||0)}</span>}</button>}<VisibilityToggle markers={[marker]} visibility={visibility} changeVisibility={changeVisibility} quiet={marker.type==='emergency'} label={marker.type==='emergency'
          ? [getStandardizedPatient(marker.data).name,marker.data.display_id].filter(Boolean).join(' · ') || 'Request'
          : marker.data.call_sign||marker.data.name||marker.data.display_id||"Record"}/></div>)}
        {(!compactBrowse||!facility||detent==='expanded')&&records.length>5&&<button type="button" aria-expanded={expanded} className="w-full min-h-11 text-sm font-medium" onClick={()=>setExpanded(v=>!v)}>{expanded?'Show less':`Show ${records.length-4} more`}</button>}
        {(!compactBrowse||!facility||detent==='expanded')&&records.length===0&&<p className="py-2 text-sm text-muted-foreground">{facility ? (!network.requestsReady?'Request activity is unavailable.':network.exact?'No active requests linked to this facility.':'No active requests in the loaded records for this facility.') : stage==='need'?(!network.requestsReady?'Request activity is unavailable.':network.exact?'No requests awaiting approval.':'No requests awaiting approval in the loaded records.') : network.exact?'No matching records':'No loaded matching records'}</p>}
      </>}
    </div>;
  return <AppMapSheet key={compactBrowse?(facility?'facility:'+facilityId:'network'):undefined} title={title} onBack={!isOverview?back:undefined} backLabel="Back to previous map sheet" className="network-map-sheet" initial={returnContext.current?.restore ? returnContext.current.detent : compactBrowse?(facility?'half':priorDetent.current):'half'} onDetentChange={rememberDetent} collapsedContent={heading}>
    {compactBrowse?body:body({})}
  </AppMapSheet>;
}
