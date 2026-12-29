import { ProgressiveAddress } from '../../address/ProgressiveAddress';
import { countries, addressReady, formatAddress, resultCountry } from '../../address/addressModel';
import React,{useRef,useState} from 'react';
import { APIProvider, Map, Marker, useMapsLibrary } from '@vis.gl/react-google-maps';
import {useGoogleMapProviderUnavailable} from '../../map/MapRenderers/google-maps/GoogleMapProviderGuard';
import { MapPin, Hospital, CheckCircle2 } from 'lucide-react';
import { WorkflowHeading, WorkflowGroup, WorkflowRow, WorkflowPrimary } from '../../modals/hospital/HospitalWorkflowLayout';
import { WorkflowTapButton as Button } from '../../mobile/canon/WorkflowTapButton';
import {useConfirmedFeedback} from '../../../hooks/useConfirmedFeedback';
import '../../console/confirmedActionCard.css';
import { hospitalAddressDraft, loadedHospitalSuggestions, preserveAddressUnit } from './hospitalAddressModel';
import { isSyntheticProfileDemo, locationPayload, saveHospitalLocation } from '../../../services/hospitals/profileMediaLocation';
import { GOOGLE_MAPS_API_KEY, GOOGLE_MAP_ID } from '../../map/MapRenderers/google-maps/presentation';

const FIXTURE_PLACES=[
  {address:'Sample Avenue, Lagos',latitude:6.5244,longitude:3.3792},
  {address:'Sample Avenue, Main Entrance, Lagos',latitude:6.5251,longitude:3.3801},
  {address:'Demo Medical Road, Lagos',latitude:6.5235,longitude:3.3781}
];
const fromGoogle=result=>{
  const point=result?.geometry?.location;
  if(!point||!result.formatted_address)return null;
  try{return locationPayload({address:result.formatted_address,latitude:point.lat(),longitude:point.lng()});}catch{return null;}
};
function DemoPinMap({candidate,onPick,disabled}){
  return <div data-demo-confirm-map aria-label="Synthetic location map" className="relative h-48 overflow-hidden rounded-card surface-card">
    <svg viewBox="0 0 320 192" preserveAspectRatio="none" className="absolute inset-0 h-full w-full text-muted-foreground/20" aria-hidden="true">
      <path d="M-10 50 H330 M-10 132 H330 M110 -10 V202 M226 -10 V202 M-30 180 L350 -10" stroke="currentColor" strokeWidth="11" fill="none"/>
      <path d="M-10 50 H330 M-10 132 H330 M110 -10 V202 M226 -10 V202" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </svg>
    {FIXTURE_PLACES.map((p,i)=><button key={p.address} type="button" aria-label={'Select '+p.address} disabled={disabled} onClick={()=>onPick(p)} className={`absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-pill ${p.latitude===candidate.latitude&&p.longitude===candidate.longitude?'bg-primary text-primary-foreground':'bg-background text-muted-foreground'}`} style={{left:[35,70,18][i]+'%',top:[68,26,26][i]+'%'}}><MapPin className="h-5 w-5"/></button>)}
    <span className="absolute bottom-2 left-3 text-[11px] text-muted-foreground">Demo map</span>
  </div>;
}
function LocationEditor({hospital,loadedHospitals=[],onBack,onSaved,onSaving,onUncertain,onConfirmLocation,geocoder,synthetic=false,providerUnavailable=false}){
  const codeFor = value => countries.find(item =>
    [item.code, item.label].some(text => text.toLowerCase() === String(value || '').trim().toLowerCase()))?.code;
  const lockedCountry = codeFor(hospital.country);
  const [draft,setDraft] = useState(() => {
    const current = hospitalAddressDraft(hospital);
    return { country: lockedCountry || '', address: current.street, state: current.region,
      city: current.city, unit: current.unit, postal: current.postal };
  });
  const [lookupActive,setLookupActive]=useState(false);
  const matches = (known,selected) => !known || known.trim().toLowerCase() === selected?.trim().toLowerCase();
  const suggestions = lookupActive ? loadedHospitalSuggestions(loadedHospitals,draft.address)
    .filter(row => (!row.country || codeFor(row.country) === draft.country) &&
      matches(row.city,draft.city) && matches(row.state || row.region,draft.state)) : [];
  const change = (next,field) => {
    setDraft(next); setResults([]); setSearched(false); setError('');
    setCandidate(null); setTilesReady(false); setLookupActive(field==='address');
  };
  const selectLoadedFacility = facility => {
    const next = hospitalAddressDraft(facility);
    change({...draft, address:next.street, postal:next.postal, unit:next.unit, district:''});
  };
  const [results,setResults]=useState([]);
  const [candidate,setCandidate]=useState(null);
  const [step,setStep]=useState('search');
  const [busy,setBusy]=useState(false);
  const [searched,setSearched]=useState(false);
  const [tilesReady,setTilesReady]=useState(false);
  const [error,setError]=useState('');
  const locked=useRef(false);
  const back=()=>{if(busy)return;if(step==='confirm'){setStep('search');setError('');}else onBack();};
  const choose=point=>{setCandidate({...point,address:preserveAddressUnit(point.address,draft.unit)});setTilesReady(synthetic);setError('');setLookupActive(false);setStep('confirm');};
  const search=async event=>{
    event?.preventDefault();if(providerUnavailable||busy||!addressReady(draft)||(!synthetic&&!geocoder))return;
    setBusy(true);setLookupActive(false);setError('');setResults([]);setSearched(true);
    try{
      let places;
      if(synthetic){
        const street=draft.address.trim().toLowerCase(),city=draft.city.trim().toLowerCase();
        places=FIXTURE_PLACES.filter(p=>draft.country==='NG'&&p.address.toLowerCase().includes(street)&&p.address.toLowerCase().includes(city));
      }else {
        // Structured address provides locality bias without mixing address and
        // reverse-geocode inputs. No provider calls on each keystroke.
        const response=await geocoder.geocode({address:formatAddress(draft),componentRestrictions:{country:draft.country}});
        places=(response.results||[]).filter(row=>resultCountry(row)===draft.country).map(fromGoogle).filter(Boolean).slice(0,6);
      }
      setResults(places);
      if(places.length===1)choose(places[0]);
    }catch{setError('No locations found. Try a more specific address.');}finally{setBusy(false);}
  };
  const adjust=async point=>{
    if(providerUnavailable||!point||busy||!geocoder)return;setBusy(true);setError('');
    try{const response=await geocoder.geocode({location:point});const next=(response.results||[]).filter(row=>resultCountry(row)===draft.country).map(fromGoogle).find(Boolean);if(!next)throw Error();setCandidate({...next,address:preserveAddressUnit(next.address,draft.unit),latitude:point.lat,longitude:point.lng});}
    catch{setCandidate(null);setError('Could not confirm this pin. Choose another location.');}
    finally{setBusy(false);}
  };
  const save=async()=>{
    if(providerUnavailable||locked.current||busy||!candidate||!tilesReady)return;
    if(onConfirmLocation){onConfirmLocation(candidate);return;}
    locked.current=true;setBusy(true);onSaving(true);setError('');
    try{const row=await saveHospitalLocation(hospital.id,candidate);setStep('done');onSaved(row);}
    catch(e){onUncertain?.();setError(e.message||'Location could not be confirmed.');setStep('failed');}
    finally{onSaving(false);setBusy(false);locked.current=false;}
  };
  const confirmationAnchor=useConfirmedFeedback(step==='done',candidate?.address);
  const title=step==='search'?'Change address':step==='confirm'?'Confirm location':step==='done'?'Location updated':'Location not confirmed';
  return <div className="space-y-4" data-hospital-location-editor>
    <WorkflowHeading compact={step!=="confirm"} title={title} subtitle={hospital.name} onBack={step==='done'||step==='failed'?onBack:back} backDisabled={busy}/>
    {step==='search'&&<>
      <form onSubmit={search} className="space-y-3">
        <ProgressiveAddress prefix="hospital-address" original={hospital.address} focus
          lockCountry={Boolean(hospital.country)} disabled={busy} value={draft} onChange={change}/>
        {hospital.country && !lockedCountry && <p role="alert">The saved country needs verification before changing this location.</p>}
        {Boolean(suggestions.length) && <div aria-label="Matching hospitals">
          {suggestions.map(h=><WorkflowRow key={h.id} label={h.name} detail={h.address}
            icon={Hospital} onClick={()=>selectLoadedFacility(h)}/>)}
        </div>}
        <WorkflowPrimary type="submit" disabled={providerUnavailable||busy||!addressReady(draft)||(!synthetic&&!geocoder)}>{busy?'Finding location…':'Continue'}</WorkflowPrimary>
      </form>
      {searched&&!busy&&!results.length&&!error&&<p className="text-sm text-muted-foreground">No matching addresses.</p>}
      {Boolean(results.length)&&<WorkflowGroup family="record" iconRows>{results.map(p=><WorkflowRow key={p.address+p.latitude+p.longitude} label={p.address} icon={MapPin} onClick={()=>choose(p)}/>)}</WorkflowGroup>}
    </>}
    {step==='confirm'&&<>
      {synthetic && candidate ? <DemoPinMap candidate={candidate} disabled={busy} onPick={choose}/> : candidate&&!providerUnavailable&&<div className="h-52 overflow-hidden rounded-card surface-card">
        <Map defaultCenter={{lat:candidate.latitude,lng:candidate.longitude}} defaultZoom={16} className="h-full w-full" gestureHandling="greedy" mapId={GOOGLE_MAP_ID||undefined} onTilesLoaded={()=>setTilesReady(true)} onClick={event=>adjust(event.detail.latLng)} disableDefaultUI>
          <Marker position={{lat:candidate.latitude,lng:candidate.longitude}}/>
        </Map>
      </div>}
      {candidate&&<WorkflowGroup iconRows><WorkflowRow label="Selected address" detail={candidate.address} icon={MapPin}/></WorkflowGroup>}
      {!candidate&&<WorkflowPrimary onClick={()=>setStep('search')}>Choose another address</WorkflowPrimary>}
      {candidate&&<WorkflowPrimary disabled={providerUnavailable||busy||!tilesReady} onClick={save}>{busy?'Saving location…':'Confirm location'}</WorkflowPrimary>}
    </>}
    {step==='done'&&<><div ref={confirmationAnchor} role="status" className="surface-card rounded-card flex flex-col items-center gap-3 p-6 text-center"><span data-confirmation-check data-animate="true"><CheckCircle2 className="h-10 w-10 text-emerald-500"/></span><p className="text-base font-medium">{candidate.address}</p></div><WorkflowPrimary onClick={onBack}>Done</WorkflowPrimary></>}
    {step==='failed'&&<WorkflowPrimary onClick={onBack}>Back to location</WorkflowPrimary>}
    {providerUnavailable&&<p role="status" className="text-sm text-muted-foreground">Location search is unavailable. Your changes have not been saved.</p>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}
function GoogleLocationEditor(props){
  const unavailable=useGoogleMapProviderUnavailable();
  const library=useMapsLibrary('geocoding');
  const [geocoder,setGeocoder]=useState(null);
  React.useEffect(()=>{if(library)setGeocoder(new library.Geocoder());},[library]);
  return <LocationEditor {...props} geocoder={geocoder} providerUnavailable={unavailable||props.providerUnavailable}/>;
}
export function HospitalLocationEditor(props){
  const [loadFailed,setLoadFailed]=useState(false);
  if(isSyntheticProfileDemo)return <LocationEditor {...props} synthetic/>;
  if(!GOOGLE_MAPS_API_KEY)return <div><WorkflowHeading title="Change location" subtitle={props.hospital.name} onBack={props.onBack}/><p className="text-sm text-muted-foreground">Location search is unavailable.</p><Button onClick={props.onBack}>Back</Button></div>;
  return <APIProvider apiKey={GOOGLE_MAPS_API_KEY} onError={()=>setLoadFailed(true)}><GoogleLocationEditor {...props} providerUnavailable={loadFailed}/></APIProvider>;
}
