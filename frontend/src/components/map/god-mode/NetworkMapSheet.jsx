import { IdentityArtwork } from '../../console/IdentityArtwork';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { BellRing, Layers3, Hospital, Ambulance, Bed, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { AppMapSheet } from '../AppMapSheet';
import { DockGlyph } from '../../navigation/DockGlyph';
import { MapSelectedDirectoryRecord } from '../MapSelectedDirectoryRecord';
import { MobileHospitalRow } from '../../mobile/hospitals/MobileHospitalRow';
import { MobileAmbulanceRow } from '../../mobile/ambulances/MobileAmbulanceRow';
import {PROVIDER_MAP_TONES} from '../MarkerIcons/providerMarker';
import { MapRequestRow } from './MapRequestRow';
import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import { getStandardizedPatient } from '../../../utils/patientUtils';
import { initialNetworkVisibility, isMarkerVisible, needsNetworkAttention, rankNetworkShortcuts, networkShortcutContext } from './networkMapModel';
import { resolveMapEntityLocation } from '../mapViewModel';
import { useMapDirectoryRead } from './useMapDirectoryRead';
import { useNavigate } from 'react-router-dom';
import { DirectoryAddButton } from '../../console/DirectoryAdd';
import { SearchRow } from '../../mobile/canon/SearchRow';
import { searchMapDirectory } from './mapSheetDirectory';
import { resolvePatientHospitalPhoto } from '../../pages/hospitals/HospitalPatientPhoto';
import { HospitalSpatialGlyph } from '../../pages/hospitals/HospitalSpatialGlyph';
import { Avatar, AvatarFallback, AvatarImage } from '../../ui/avatar';
import { FadingText } from '../../ui/FadingText';
import { requestScanMarkerTone } from '../../../constants/recordIdentity';
import { canonicalizeEmergencyStatus } from '../../../utils/emergencyStatus';
import { getMobileRequestAvatarClass } from '../../mobile/requests/mobileEmergencyModel';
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


function MapDirectoryRow({type,data,target,onOpen}) {
  return type==='hospital'
    ? <MobileHospitalRow hospital={data} mapStageTarget={target} trailingValue={null} inlineDetail onOpen={onOpen}/>
    : <MobileAmbulanceRow ambulance={data} mapStageTarget={target} inlineDetail onOpen={onOpen}/>;
}

const labelCount = (value, ready, exact) => !ready ? '—' : exact ? String(value) : value ? `${value}+` : '—';
const row = 'flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-card py-1 text-left hover:bg-foreground/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px]';
// Only service subjects use object art; Browse remains a functional navigation glyph.
function MapServiceIdentity({target,size,fallback}) {
  // The bed object here is an illustration of the Beds service, not a recorded bed subtype.
  const name={need:'notification',facilities:'hospital',rides:'ambulance-unknown',beds:'bed-standard',fleet:'ambulance-unknown'}[target];
  return <IdentityArtwork name={name} size={size} fallback={fallback}/>;
}
function NetworkAction({ icon: Icon, title, detail, value, tone, onClick, toggle, stageTarget }) {
  return <div className="flex items-center gap-1"><button type="button" data-map-stage-target={stageTarget} onClick={onClick} aria-label={toggle?title:undefined} className={row}>
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${tone ? 'map-sheet-service-glyph' : 'rounded-pill surface-control provider-sheet-identity'}`} style={tone?{'--marker-tone':PROVIDER_MAP_TONES[tone]}:undefined}>{tone ? <MapServiceIdentity target={stageTarget} size={34} fallback={stageTarget==='need' ? <Icon size={20} aria-hidden="true"/> : <SpatialRecordGlyph kind={tone} icon={Icon} size={34}/>}/> : <Icon size={20} aria-hidden="true"/>}</span>
    <span className="min-w-0 flex-1"><span className="block font-semibold text-sm">{title}</span>{detail && <span className="block text-xs text-muted-foreground">{detail}</span>}</span>
    {value !== undefined ? <span className="font-semibold tabular-nums">{value}</span> : !toggle && <ChevronRight size={16} className="text-muted-foreground"/>}
  </button>{toggle}</div>;
}
function MapFacilityImageCard({marker,onOpen}) {
  const hospital=marker.data;
  const photo=resolvePatientHospitalPhoto(hospital);
  const [failed,setFailed]=useState(null);
  const uri=!photo.generic && failed!==photo.uri ? photo.uri : null;
  return <button type="button" className="map-facility-image-card" data-map-stage-target={'facility:'+hospital.id}
    onClick={()=>onOpen(marker)} aria-label={hospital.name || 'Facility'}>
    {uri ? <img src={uri} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(uri)}/>
      : <span className="map-facility-image-fallback" aria-hidden="true"><HospitalSpatialGlyph size={40}/></span>}
    <span className="map-facility-image-title"><FadingText title={hospital.name || 'Facility'}>{hospital.name || 'Facility'}</FadingText></span>
  </button>;
}

function MapActiveRequestAvatar({ request, onOpen }) {
  const patient = getStandardizedPatient(request);
  const [Icon, label] = request.service_type === 'bed' ? [Bed, 'Bed request'] :
    request.service_type === 'ambulance' ? [Ambulance, 'Ambulance call'] : [];
  const name = patient.name === 'Unknown Patient' ? 'Name unavailable' : patient.name;
  return <button type="button" className="map-active-request-item" data-map-request-row={request.id} aria-label={label ? name + ' — ' + label : name} onClick={onOpen}>
    <span className="map-active-request-avatar" aria-hidden="true">
      <Avatar className={'map-active-request-face ' + getMobileRequestAvatarClass(request)}>
        {patient.avatar && <AvatarImage src={patient.avatar} referrerPolicy="no-referrer"/>}
        <AvatarFallback>{name==='Name unavailable' && Icon ? <SpatialRecordGlyph kind="request" icon={Icon} size={34}/> : patient.initials}</AvatarFallback>
      </Avatar>
      {Icon && <span className={'map-active-request-badge ' + requestScanMarkerTone(canonicalizeEmergencyStatus(request.status))}><Icon size={15} strokeWidth={2.5}/></span>}
    </span><FadingText className="map-active-request-name" title={name}>{name}</FadingText>
  </button>;
}
function MapDirectoryAdd({stage}) {
  const navigate = useNavigate();
  const facility = stage==='facilities';
  return <DirectoryAddButton aria-label={facility?'Add hospital':'Add unit'}
    onClick={()=>navigate(facility?'/hospitals?add=true':'/ambulances?add=true')}/>;
}
export function NetworkMapSheet({ network, selectedMarker, select, units = [], privateLocationView, visibility=initialNetworkVisibility(), changeVisibility, compactBrowse=false, refresh }) {
  const [stage, setStage] = useState('network');
  const [workLimit,setWorkLimit]=useState(4);
  const [requestOffset,setRequestOffset]=useState(0);
  const pendingWorkFocus=useRef(null);
  const [finder,setFinder]=useState({query:'',offset:0,engaged:false});
  const [serverTarget,setServerTarget]=useState(null);
  const [retry,setRetry]=useState(0);
  const serverContext=useRef(null);
  const pendingPageFocus=useRef(false);
  const directoryContext=useRef(null);
  const directory=stage==='facilities'||stage==='fleet';
  const actorId=network.role==='admin'?network.directoryActorId:null;
  const serverActive=Boolean(actorId&&directory&&finder.engaged&&!privateLocationView&&!selectedMarker);
  const serverDetail=serverActive&&serverTarget?.scopeKey===network.scopeKey?serverTarget:null;
  const page=useMapDirectoryRead({stage,search:finder.query,offset:finder.offset,actorId,scopeKey:network.scopeKey,enabled:serverActive,retry});
  const detail=useMapDirectoryRead({stage,id:serverDetail?.id,actorId,scopeKey:network.scopeKey,enabled:Boolean(serverDetail),retry});
  const [parentStage,setParentStage]=useState('network');
  const returnContext = useRef(null);
  const list = useRef(null);
  const returnStage = useRef(null);
  const parentContext = useRef(null);
  const carouselScroll = useRef(0);
  const requestRailScroll = useRef(0);
  const shortcutRail = useRef(null);
  const priorAttention = useRef(0);
  const currentAttention = network.requestsReady ? (network.attention || []).length : 0;
  React.useEffect(()=>{
    if(currentAttention>priorAttention.current&&shortcutRail.current)shortcutRail.current.scrollLeft=0;
    priorAttention.current=currentAttention;
  },[currentAttention]);
  const facilityRailRef = React.useCallback(node=>{if(node)node.scrollLeft=carouselScroll.current;},[]);
  const requestRailRef = React.useCallback(node=>{if(node)node.scrollLeft=requestRailScroll.current;},[]);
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
    if (!saved?.restore || !list.current || (selectedMarker && !(selectedMarker.type==='hospital' && selectedMarker.data.id===saved.facilityId))) return;
    saved.restore = false;
    const row = (saved.target && [...list.current.querySelectorAll('[data-map-stage-target]')].find(item=>item.dataset.mapStageTarget===saved.target))
      || [...list.current.querySelectorAll('[data-map-request-row]')].find(item => item.dataset.mapRequestRow === String(saved.id));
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
  useLayoutEffect(()=>{
    if(privateLocationView){directoryContext.current=null;return;}
    if(selectedMarker||!list.current||!directoryContext.current)return;
    const {target,scroll}=directoryContext.current;
    directoryContext.current=null;
    [...list.current.querySelectorAll('[data-map-stage-target]')].find(node=>node.dataset.mapStageTarget===target)?.focus({preventScroll:true});
    const viewport=list.current.closest('.app-map-sheet-scroll');
    if(viewport)viewport.scrollTop=scroll;
  },[selectedMarker,privateLocationView]);
  useLayoutEffect(()=>{
    if(!pendingPageFocus.current||!list.current||serverActive&&page?.loading)return;
    pendingPageFocus.current=false;
    list.current.querySelector('[data-map-directory-result]')?.focus();
  },[finder.offset,finder.engaged,serverActive,page?.loading]);
  useLayoutEffect(()=>{
    if(serverDetail||!serverContext.current?.restore||page?.loading||!list.current)return;
    const {target,scroll}=serverContext.current;serverContext.current=null;
    [...list.current.querySelectorAll('[data-map-stage-target]')].find(node=>node.dataset.mapStageTarget===target)?.focus({preventScroll:true});
    const viewport=list.current.closest('.app-map-sheet-scroll');if(viewport)viewport.scrollTop=scroll;
  },[serverDetail,page?.loading]);
  useLayoutEffect(()=>{
    const index=pendingWorkFocus.current;
    if(index===null||!list.current)return;
    pendingWorkFocus.current=null;
    const target=list.current.querySelectorAll('[data-map-request-row]')[index];
    target?.focus({preventScroll:true});target?.scrollIntoView?.({block:'nearest'});
  },[workLimit,requestOffset]);
  const [directoryRecordLocked,setDirectoryRecordLocked]=useState(false);
  if (privateLocationView || (selectedMarker && !facility)) return null;
  const openRequest = (marker, event, target) => {
    if (directoryRecordLocked) return;
    const viewport = event.currentTarget.closest('.app-map-sheet-scroll');
    returnContext.current = {id:marker.data.id, facilityId:facility?.hospital.id, target, scroll:viewport?.scrollTop || 0,
      detent:event.currentTarget.closest('[data-app-map-sheet]')?.dataset.detent || 'half', restore:true};
    setLastRequest(marker.data.id);
    select(marker);
  };
  const listScroll=()=>list.current?.closest('.app-map-sheet-scroll')?.scrollTop||0;
  const go = (next,target=next,restoreDetent) => { parentContext.current={stage:next,target,scroll:listScroll(),restoreDetent};returnContext.current = null; setLastRequest(null); setWorkLimit(4); setRequestOffset(0); setFinder({query:'',offset:0,engaged:false}); setParentStage(stage); setStage(next); };
  const back = () => {
    if (directoryRecordLocked) return;
    if(serverDetail){if(serverContext.current)serverContext.current.restore=true;setServerTarget(null);serverContext.current?.restoreDetent?.();return;}
    returnContext.current = null;
    setLastRequest(null);
    if(facility){returnStage.current=facilityContext.current;facilityContext.current=null;select(null);return;}
    const parent=parentContext.current;
    returnStage.current=parent?.stage===stage?parent:{target:stage,scroll:0};
    if(parent?.stage===stage)parent.restoreDetent?.();
    setWorkLimit(4);setRequestOffset(0);setFinder({query:'',offset:0,engaged:false});setStage(['beds','rides','fleet','facilities','active'].includes(stage)?parentStage:'network');setParentStage('network');
  };
  const title = serverDetail ? (detail?.data?.name||detail?.data?.call_sign||'Directory record') : facility?.hospital.name || {network:network.role==='admin'?'Network':network.role==='dispatcher'?'Dispatch':network.role==='org_admin'?'Operations':'Care network',need:'Needs attention',active:'Active requests',browse:'Browse services',facilities:'Facilities',beds:'Bed requests',rides:'Ambulance calls',fleet:'Ambulances'}[stage];
  const records = facility ? facility.requests.map(data=>({type:'emergency',data})) :
    stage === 'active' ? network.active.map(data=>({type:'emergency',data})) :
    stage === 'need' ? network.attention.map(data=>({type:'emergency',data})) :
    stage === 'facilities' ? network.facilities.map(f=>({type:'hospital',data:f.hospital})) :
    stage === 'fleet' ? units.map(data=>({type:'ambulance',data})) :
    ['rides','beds'].includes(stage) ? network.active.filter(r=>r.service_type===(stage==='beds'?'bed':'ambulance')).map(data=>({type:'emergency',data})) : [];
  const isDirectory=directory&&!facility&&!serverDetail;
  const isRequestQueue = compactBrowse&&!facility&&['rides','beds','need','active'].includes(stage);
  const requestPageSize = 4;
  const requestStart = Math.min(requestOffset, Math.max(0, Math.ceil(records.length/requestPageSize)-1)*requestPageSize);
  const serverRows=page?.data?.rows||[];
  const coverage=isDirectory?network.directorySources?.[stage]:null;
  const coverageReady=coverage?.ready===true;
  const coverageExact=coverageReady&&coverage?.partial===false;
  const filtered=isDirectory?searchMapDirectory(records,stage,finder.query):records;
  const firstPage=finder.engaged?12:4;
  const pageSize=finder.offset?12:firstPage;
  const offset=finder.offset>=filtered.length&&finder.offset>0?0:finder.offset;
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
  // The overview rail shows three patient identities at a glance; the
  // listing handles remaining scoped rows independent of map-pin visibility.
  const hasMoreActive = !network.requestsExact || network.active.length>3;
  const directActive = network.requestsExact && network.active.length===1;
  const activeAction = hasMoreActive ? 'View more' : 'View';
  const isOverview=stage==='network'&&!facility;
  const subtitle=isOverview
    ? `${labelCount(network.facilities.length,network.hospitalsReady,network.exact)} ${network.facilities.length===1?'facility':'facilities'} · ${count(network.active.length)} active ${network.active.length===1?'request':'requests'}`
    : facility&&compactBrowse ? statusLabel(facility.hospital.status,'Status not recorded') : !isDirectory&&!facility&&stage!=='browse'&&network.exact ? `${records.length} ${records.length===1?'record':'records'}` : null;
  const heading=<header className="map-sheet-heading">
    <h2 className="text-base font-semibold leading-tight [overflow-wrap:anywhere]">{title}</h2>
    {subtitle&&<p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
    {isDirectory
      ? <p className="mt-0.5 text-xs text-muted-foreground" role="status">{serverActive?'Directory search · Pins show loaded records':coverageReady
        ? coverageExact ? `${records.length} loaded` : `Searching ${records.length} loaded · Coverage incomplete`
        : records.length ? 'Updates unavailable · Searching loaded records' : 'Directory unavailable'}</p>
      : !serverDetail&&!network.exact&&<p className="text-xs text-muted-foreground">Partial or unavailable live counts</p>}
    {!facility&&!serverDetail&&groups[stage]&&<div className="map-sheet-heading-visibility">{toggle(stage,title)}</div>}
  </header>;
  const compactRoot=compactBrowse&&isOverview;
  const shortcuts={
    need:['notifications','Attention','attention'],
    facilities:['hospitals','Facilities','hospital'],
    rides:['ambulances','Calls','ambulance'],
    beds:['beds','Beds','bed'],
    fleet:['ambulances','Fleet','ambulance'],
  };
  const body=({detent,setDetent})=>{
    const openStage=(next,target=next)=>{
      go(next,target,()=>setDetent(detent));
      if(compactBrowse)setDetent('half');
    };
    const pageRequests=start=>{
      pendingWorkFocus.current=0;
      setRequestOffset(start);
    };
    return <div ref={list} data-network-map-sheet data-map-network-overview={isOverview || undefined} className="space-y-1">
      {!compactRoot&&!facility&&!serverDetail&&heading}
      {serverDetail ? <section className="space-y-3" aria-busy={detail?.loading||undefined}>
        {detail?.loading ? <p role="status">Verifying record…</p> : detail?.data ?
          <div data-map-directory-detail={detail.data.id} className="space-y-3">
            <MapSelectedDirectoryRecord type={stage==='facilities'?'hospital':'ambulance'} row={detail.data} requireFresh
              refresh={refresh} onLockChange={setDirectoryRecordLocked}/>
          </div> : <p role="status">Record unavailable or no longer in scope.</p>}
      </section>:compactRoot?<><div className="map-browse-shortcuts" aria-label="Map services" ref={shortcutRail}>
        {rankNetworkShortcuts(network,units).map(({target,emphasis,count})=>{
          const [glyph,label,tone]=shortcuts[target];
          const context=networkShortcutContext(network,units,target);
          return <button key={target} type="button" data-map-shortcut data-map-stage-target={target} data-map-orb-emphasis={emphasis}
            aria-label={label} aria-description={count ? `${count} ${count===1?'request':'requests'} awaiting approval` : context || undefined} onClick={()=>openStage(target)} className="map-browse-shortcut">
            <span className="map-browse-shortcut-icon identity-orb" style={{'--marker-tone':PROVIDER_MAP_TONES[tone]}}>
              <MapServiceIdentity target={target} size={54} fallback={<DockGlyph id={glyph} size={30} className="map-shortcut-filled-glyph"/>}/>
              {count>0 && <span className="map-orb-count" aria-hidden="true">{count>9?'9+':count}</span>}
            </span><span className="map-browse-shortcut-copy"><span>{label}</span><span className="map-browse-shortcut-context">{context}</span></span>
          </button>;
        })}
      </div><section className="map-facility-carousel map-active-request-carousel" aria-label="Active requests">
        <header className="map-facility-carousel-header"><h3>Active requests</h3>
          {network.active.length>0&&<button type="button" aria-label={directActive?'View active request':activeAction+' active requests'} data-map-stage-target="active-view-more"
            onClick={event=>directActive ? openRequest({type:'emergency',data:network.active[0]},event,'active-view-more') : openStage('active','active-view-more')}>{activeAction}</button>}
        </header>
        {network.active.length>0?<div className="map-facility-carousel-track map-active-request-track" ref={requestRailRef}
          onScroll={event=>{requestRailScroll.current=event.currentTarget.scrollLeft;}}>
          {network.active.map(request=><MapActiveRequestAvatar key={request.id} request={request} onOpen={event=>openRequest({type:'emergency',data:request},event)}/>)}
        </div>:<p className="map-facility-carousel-empty">{!network.requestsReady?'Requests unavailable.':network.exact?'No active requests.':'No loaded active requests.'}</p>}
      </section>
      {detent==='expanded'&&<section className="map-facility-carousel" aria-label="Facilities preview">
        <header className="map-facility-carousel-header">
          <h3>Facilities</h3>
          <button type="button" data-map-stage-target="facilities-view-more" onClick={()=>openStage('facilities','facilities-view-more')}>View more</button>
        </header>
        {groups.facilities.length>0?<div className="map-facility-carousel-track" ref={facilityRailRef} onScroll={event=>{carouselScroll.current=event.currentTarget.scrollLeft;}}>
          {groups.facilities.slice(0,8).map(marker=><MapFacilityImageCard key={marker.data.id} marker={marker} onOpen={record=>{facilityContext.current={target:'facility:'+record.data.id,scroll:listScroll()};select(record);}}/>)}
        </div>:<p className="map-facility-carousel-empty">{network.hospitalsReady?'No facilities in this view.':'Facilities unavailable.'}</p>}
      </section>}</>:stage==='network'&&!facility ? <>
        {!isClinical && <NetworkAction stageTarget="need" icon={BellRing} tone="attention" title="Needs attention" detail="Pending review" value={count(network.attention.length)} onClick={()=>openStage('need')}/>}
        {isDispatcher && <>{ridesAction()}{fleetAction()}</>}
        {isClinical ? <>{bedsAction()}{ridesAction()}{facilitiesAction()}</> :
          <NetworkAction stageTarget="browse" icon={Layers3} title="Browse services" detail="Facilities, requests and units" onClick={()=>openStage('browse')}/>}
      </> : stage==='browse'&&!facility ? <>
        {isDispatcher ? <>{fleetAction()}{ridesAction()}{bedsAction()}{facilitiesAction()}</> :
          <>{facilitiesAction()}{ridesAction()}{bedsAction()}{!isClinical&&fleetAction()}</>}
      </> : <>
        {isDirectory && <div className="px-1 pb-2 pt-1"><SearchRow compactMapSheet
          search={finder.query} placeholder={stage==='facilities'?'e.g. Cedar Hospital':'e.g. A02 or unit name'}
          searchAriaLabel={stage==='facilities'?'Search facilities':'Search fleet'}
          scopeControl={network.directoryCreate?.[stage]&&<MapDirectoryAdd stage={stage}/>}
          onSearchFocus={()=>{setDetent?.('expanded');setFinder(v=>v.engaged?v:{...v,engaged:true});}}
          onSearchCommit={query=>setFinder(v=>({...v,query,offset:0}))}/></div>}
        {facility && <>
          <MapSelectedDirectoryRecord type="hospital" row={facility.hospital} refresh={refresh}
            onLockChange={setDirectoryRecordLocked} onOpenRequest={id=>{
              const request=facility.requests.find(row=>row.id===id);
              if(!request||!list.current)return false;
              openRequest({type:'emergency',data:request},{currentTarget:list.current});
              return true;
            }}/>
          <h3 className="px-2 pt-2 text-sm font-semibold">Facility requests</h3>
        </>}
        {(isDirectory?serverActive?[]:filtered.slice(offset,offset+pageSize):isRequestQueue?records.slice(requestStart,requestStart+requestPageSize):records.length<=5?records:records.slice(0,workLimit)).map(marker=><div key={`${marker.type}:${marker.data.id}`} className="flex items-center gap-1">{marker.type==='emergency' ? <MapRequestRow request={marker.data} statusImplied={!facility && stage==='need' && needsNetworkAttention(marker.data)} selected={lastRequest===marker.data.id} onOpen={event=>openRequest(marker,event)}/> : <MapDirectoryRow type={marker.type} data={marker.data} target={(marker.type==='hospital'?'facility:':'unit:')+marker.data.id} onOpen={()=>{returnContext.current=null;setLastRequest(null);const context={target:(marker.type==='hospital'?'facility:':'unit:')+marker.data.id,scroll:listScroll()};if(marker.type==='hospital')facilityContext.current=context;else if(isDirectory)directoryContext.current=context;select(marker);}}/>}<VisibilityToggle markers={[marker]} visibility={visibility} changeVisibility={changeVisibility} quiet={marker.type==='emergency'} label={marker.type==='emergency'
          ? [getStandardizedPatient(marker.data).name,marker.data.display_id].filter(Boolean).join(' · ') || 'Request'
          : marker.data.call_sign||marker.data.name||marker.data.display_id||"Record"}/></div>)}
        {isDirectory&&serverActive&&<div aria-busy={page?.loading||undefined}>
          {page?.loading?<p role="status">Searching directory…</p>:page?.error?<div role="status" className="px-1 py-2">Directory unavailable. <button type="button" className="min-h-11 px-2 underline" onClick={()=>setRetry(v=>v+1)}>Retry</button></div>:serverRows.length ? serverRows.map(data=>{
            const loaded=records.find(marker=>marker.data.id===data.id);
            const type=stage==='facilities'?'hospital':'ambulance',target=type==='hospital'?'facility':'unit';
            const selector=target+':'+data.id;
            return <div key={data.id} className="flex items-center gap-1"><MapDirectoryRow type={type} data={data} target={selector} onOpen={()=>{
              const context={target:selector,scroll:listScroll()};
              if(loaded){if(type==='hospital')facilityContext.current=context;else directoryContext.current=context;select(loaded);}
              else {serverContext.current={...context,restoreDetent:()=>setDetent(detent)};setServerTarget({id:data.id,scopeKey:network.scopeKey});setDetent('half');}
            }}/>
              {loaded?<VisibilityToggle markers={[loaded]} visibility={visibility} changeVisibility={changeVisibility} label={data.call_sign||data.name||data.display_id||'Record'}/>:null}</div>;
          }):<p role="status" className="px-1 py-2 text-sm text-muted-foreground">No matching records.</p>}
          {!page?.loading&&!page?.error&&(finder.offset>0||page?.data?.nextOffset!=null)&&<nav aria-label="Map directory pages" className="flex justify-between gap-2 px-1">
            {finder.offset>0&&<button type="button" className="min-h-11 rounded-button px-3 text-sm" onClick={()=>{pendingPageFocus.current=true;setFinder(v=>({...v,offset:Math.max(0,v.offset-20)}));}}>Previous</button>}
            {page?.data?.nextOffset!=null&&<button type="button" className="ml-auto min-h-11 rounded-button px-3 text-sm font-medium" onClick={()=>{setDetent?.('expanded');pendingPageFocus.current=true;setFinder(v=>({...v,offset:page.data.nextOffset}));}}>Load more</button>}
          </nav>}
        </div>}
        {isDirectory&&!serverActive&&(offset>0||offset+pageSize<filtered.length||actorId)&&<nav aria-label="Map directory pages" className="flex justify-between gap-2 px-1">
          {offset>0&&<button type="button" className="min-h-11 rounded-button px-3 text-sm" onClick={()=>{pendingPageFocus.current=true;setFinder(v=>({...v,offset:Math.max(0,offset-12)}));}}>Previous</button>}
          {(offset+pageSize<filtered.length||actorId)&&<button type="button" className="ml-auto min-h-11 rounded-button px-3 text-sm font-medium" onClick={()=>{setDetent?.('expanded');pendingPageFocus.current=true;setFinder(v=>actorId?({...v,engaged:true,offset:0}):({...v,offset:offset+pageSize}));}}>Load more</button>}
        </nav>}
        {isDirectory&&!serverActive&&!filtered.length&&<p role="status" className="px-1 py-2 text-sm text-muted-foreground">{finder.query.trim()?(coverageExact?'No matching records.':'No matches in the loaded records.'):(coverageReady?'No records in this view.':'Directory unavailable. Use Refresh map to retry.')}</p>}
        {isRequestQueue&&(requestStart>0||requestStart+requestPageSize<records.length)&&
          <nav aria-label="Request pages" className="flex justify-between gap-2 px-1">
            {requestStart>0&&<button type="button" className="min-h-11 rounded-button px-3 text-sm" onClick={()=>pageRequests(requestStart-requestPageSize)}>Previous</button>}
            {requestStart+requestPageSize<records.length&&<button type="button" className="ml-auto min-h-11 rounded-button px-3 text-sm font-medium" onClick={()=>pageRequests(requestStart+requestPageSize)}>Load more</button>}
          </nav>}
        {!isDirectory&&!isRequestQueue&&records.length>5&&(workLimit<records.length||workLimit>4)&&<button type="button" aria-expanded={workLimit>4} className="w-full min-h-11 text-sm font-medium" onClick={()=>{if(workLimit>=records.length){pendingWorkFocus.current=0;setWorkLimit(4);}else {setDetent('expanded');pendingWorkFocus.current=workLimit;setWorkLimit(v=>v+12);}}}>{workLimit>=records.length?'Show less':'Load more'}</button>}
        {!isDirectory&&records.length===0&&<p className="py-2 text-sm text-muted-foreground">{facility ? (!network.requestsReady?'Request activity is unavailable.':network.exact?'No active requests linked to this facility.':'No active requests in the loaded records for this facility.') : stage==='need'?(!network.requestsReady?'Request activity is unavailable.':network.exact?'No requests awaiting approval.':'No requests awaiting approval in the loaded records.') : network.exact?'No matching records':'No loaded matching records'}</p>}
      </>}
    </div>;
  };
  return <AppMapSheet fixedDetents={compactBrowse} key={compactBrowse?(facility?'facility:'+facilityId:'network'):undefined} title={title} preserveContent={Boolean(facility||serverDetail)} backDisabled={directoryRecordLocked} iviScene={serverDetail?'directory-record':stage} onBack={!isOverview?back:undefined} backLabel="Back to previous map sheet" className={"network-map-sheet"+(compactRoot?" network-map-sheet--overview":compactBrowse&&(facility||serverDetail)?" network-map-sheet--record":"")} initial={returnContext.current?.restore ? returnContext.current.detent : compactBrowse?(facility?'half':priorDetent.current):'half'} onDetentChange={rememberDetent} collapsedContent={heading}>
    {body}
  </AppMapSheet>;
}
