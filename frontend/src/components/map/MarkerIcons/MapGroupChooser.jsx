import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useMapGroupSheetReveal} from '../useMapGroupSheetReveal';
import { X, ChevronRight } from 'lucide-react';
import { getProviderMarkerHtml } from './providerMarker';
const labelFor=marker=>marker.type==='hospital'?'Hospital':marker.type==='ambulance'?'Ambulance':'Request';
const nameFor=({type,data})=>type==='hospital'?data.name||data.hospital_name||'Hospital':type==='ambulance'?data.call_sign||data.vehicle_number||'Ambulance':data.display_id||'Request';
export function MapGroupChooser({ids,markers,onClose,onSelect}){
  const close=useRef(null), anchor=useRef(null), chooser=useRef(null);
  const [host,setHost]=useState(null);
  const members=ids?markers.filter(member=>ids.includes(member.id)):[];
  const open=members.length>1;
  const groupKey=open?ids.join('|'):null;
  useLayoutEffect(()=>{if(open)setHost(anchor.current?.closest('.app-map-mobile')||null);},[open]);
  useMapGroupSheetReveal(anchor,chooser,groupKey);
  useEffect(()=>{
    if(!open)return;
    const previous=document.activeElement;
    close.current?.focus({preventScroll:true});
    const escape=e=>{if(e.key==='Escape'){e.stopPropagation();onClose();}};
    document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('keydown',escape);if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[open,onClose]);
  if(!open)return null;
  const panel=<section ref={chooser} className="provider-group-chooser chrome-glass" aria-label="Nearby map points" role="dialog">
    <header><h2>{members.length} nearby points</h2><button ref={close} type="button" aria-label="Close nearby points" onClick={onClose}><X size={18}/></button></header>
    <div className="provider-group-rows">{members.map(marker=><button type="button" key={marker.id} onClick={()=>{onClose();onSelect(marker.type,marker.data);}}>
      <span aria-hidden="true" className="provider-group-glyph" dangerouslySetInnerHTML={{__html:getProviderMarkerHtml(marker.type,marker.data)}}/>
      <span className="provider-group-name"><strong>{nameFor(marker)}</strong><small>{labelFor(marker)}</small></span>
      <ChevronRight size={16} aria-hidden="true"/>
    </button>)}</div>
  </section>;
  return <><span ref={anchor} hidden/>{host?createPortal(panel,host):panel}</>;
}
