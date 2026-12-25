import React, {useRef,useState} from 'react';
import { Camera, Loader2, Upload, Check } from 'lucide-react';
import { WorkflowTapButton as Button } from '../../mobile/canon/WorkflowTapButton';
import { ROW_IDENTITY_TONES } from '../../mobile/canon/GroupedList';
import fallbackImage from './patient-hospital-fallback.png';
import {useConfirmedFeedback} from '../../../hooks/useConfirmedFeedback';
import '../../console/confirmedActionCard.css';

// Mirrors ivisit-app services/hospitalsService.js and mapHospitalImage.js.
// Canonical image URL/provenance stays with the hospital record, not a console upload.
const sources=new Set(['hospital_upload','provider_photo','provider_image','official_website_image','seed_image','deterministic_fallback']);
const fallbackUrls=[
  'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1632833239869-a37e3a5806d2?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1551190822-a9333d879b1f?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?auto=format&fit=crop&w=1200&q=80',
];
const text=value=>typeof value==='string'?value.trim():'';
const list=value=>Array.isArray(value)?value.map(text).filter(Boolean):[];
const hash=value=>{const input=String(value||'hospital');let hash=0;for(let i=0;i<input.length;i++){hash=(hash<<5)-hash+input.charCodeAt(i);hash|=0;}return Math.abs(hash);};
const valid=value=>{try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&url.hostname.toLowerCase()!=='logo.clearbit.com';}catch{return false;}};
export function resolvePatientHospitalPhoto(hospital={}){
  const explicit=text(hospital.image);
  const providerType=text(hospital.provider_type)||'hospital';
  const seed=hospital.place_id||hospital.id||hospital.name;
  const raw=explicit||text(hospital.imageUri)||list(hospital.google_photos)[0]||list(hospital.googlePhotos)[0]||fallbackUrls[hash(providerType+':'+seed)%fallbackUrls.length];
  const source=text(hospital.image_source)||text(hospital.imageSource)||(explicit?'provider_image':'deterministic_fallback');
  const confidence=Number(hospital.image_confidence??hospital.imageConfidence??(explicit?0.95:0.35));
  const approved=sources.has(source)&&(source==='deterministic_fallback'||confidence>=0.35)&&valid(raw);
  return {uri:approved?raw:fallbackImage,source:approved?source:'deterministic_fallback',generic:!approved||source==='deterministic_fallback'};
}
export function HospitalPatientPhoto({hospital, background=false, onChangePhoto, saving=false, previewUri, onPreviewStatus, onConfirmPhoto, photoReady=false, photoConfirmed=false}){
  const fileInput=useRef(null);
  const confirmationAnchor=useConfirmedFeedback(photoConfirmed,hospital.id);
  const photo=resolvePatientHospitalPhoto(hospital);
  const [failed,setFailed]=useState(null);
  const unavailable=failed===photo.uri;
  const uri=previewUri||(unavailable?fallbackImage:photo.uri);
  const generic=!previewUri&&(photo.generic||unavailable);
  const attribution=(!previewUri&&!generic&&hospital.image_attribution_text)?String(hospital.image_attribution_text).replace(/<[^>]*>/g,''):'';
  // Patient app MapHospitalDetailBody uses an edge-to-edge hero with a
  // bottom material merge. Mask the image itself so the existing translucent
  // console sheet remains the only material (no opaque gradient slab).
  const illustration=uri===fallbackImage;
  return <figure data-patient-hospital-photo data-photo-treatment="sheet-hero" className={background?"relative h-full w-full":"relative h-[190px] w-full"}>
    <div className="absolute inset-0 overflow-hidden" style={{maskImage:'linear-gradient(to bottom, transparent, transparent 14%, black 40%, black 75%, transparent)',WebkitMaskImage:'linear-gradient(to bottom, transparent, transparent 14%, black 40%, black 75%, transparent)'}}>
      <img src={uri} alt={generic?'Default hospital illustration':hospital.name+' patient-facing photo'} className={`h-full w-full opacity-90 ${illustration?'object-contain scale-[1.25] translate-y-4':'object-cover'}`} onLoad={()=>{if(previewUri)onPreviewStatus?.(true);}} onError={()=>{if(previewUri)onPreviewStatus?.(false);else setFailed(photo.uri);}} referrerPolicy="no-referrer"/>
    </div>
    {onChangePhoto&&<><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-label="Choose hospital photo" disabled={Boolean(previewUri)||saving||photoConfirmed} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)onChangePhoto(file);}}/><Button ref={confirmationAnchor} type="button" variant={previewUri?"default":"outline"} aria-label={previewUri?"Upload photo":photoConfirmed?"Photo updated":"Change hospital photo"} data-photo-phase={saving?'uploading':previewUri?'review':photoConfirmed?'confirmed':'camera'} disabled={saving||photoConfirmed||(Boolean(previewUri)&&!photoReady)} onClick={previewUri?onConfirmPhoto:()=>fileInput.current?.click()} className={`pointer-events-auto absolute bottom-4 right-5 z-20 h-11 rounded-pill shadow-none ${previewUri?'gap-2 px-4':'w-11 p-0'} ${photoConfirmed?ROW_IDENTITY_TONES.success+' disabled:opacity-100':''}`}>{saving?<Loader2 className="h-5 w-5 animate-spin" aria-hidden="true"/>:previewUri?<Upload className="h-5 w-5" aria-hidden="true"/>:photoConfirmed?<span data-confirmation-check data-animate="true"><Check className="h-5 w-5" aria-hidden="true"/></span>:<Camera className="h-5 w-5" aria-hidden="true"/>}{previewUri&&<span>{saving?'Uploading…':'Upload'}</span>}</Button>{photoConfirmed&&<span className="sr-only" role="status">Photo updated</span>}</>}
    {attribution&&<figcaption className="absolute inset-x-4 bottom-0 text-center text-[10px] text-muted-foreground">{attribution}</figcaption>}
  </figure>;
}
