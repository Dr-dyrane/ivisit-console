import React,{useCallback,useEffect,useRef,useState} from 'react';
import {ChevronRight,Compass} from 'lucide-react';

// PX LocationChrome: teach once, collapse out of the map's way, reveal on
// intentional hover/focus/tap. The slot remains 46px while the chip expands.
export function MapLocationChrome({slot,buttonRef,active,open,label,onOpen}){
  const [revealed,setRevealed]=useState(false);
  const timer=useRef(null),taught=useRef(false),chip=useRef(null);
  const clear=useCallback(()=>{clearTimeout(timer.current);timer.current=null;},[]);
  const collapse=useCallback(()=>{clear();setRevealed(false);},[clear]);
  const reveal=useCallback(duration=>{clear();setRevealed(true);if(duration)timer.current=setTimeout(collapse,duration);},[clear,collapse]);
  useEffect(()=>{
    if(!slot||taught.current||open)return;
    timer.current=setTimeout(()=>{taught.current=true;reveal(2200);},1400);
    return clear;
  },[slot,open,reveal,clear]);
  useEffect(()=>()=>clear(),[clear]);
  useEffect(()=>{if(open)collapse();},[open,collapse]);
  const leave=()=>{clear();if(!chip.current?.contains(document.activeElement))timer.current=setTimeout(collapse,900);};
  const enter=()=>{taught.current=true;reveal();};
  const activate=()=>{taught.current=true;if(revealed)collapse();else reveal(4200);};
  return <span className="map-location-chrome-anchor"><span ref={chip} className="map-location-chrome" data-location-revealed={revealed}
    onPointerEnter={e=>{if(e.pointerType==='mouse')enter();}} onPointerLeave={e=>{if(e.pointerType==='mouse')leave();}} onFocus={e=>{if(e.target.matches(':focus-visible'))enter();}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))leave();}}>
    <button type="button" ref={buttonRef} className="map-manual-location-button map-location-chrome-icon"
      aria-label={active?'Change manual map location, active':'Set manual map location'} aria-expanded={revealed} onClick={activate}
      onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();collapse();}if(e.key==='ArrowRight'){e.preventDefault();reveal();requestAnimationFrame(()=>chip.current?.querySelector('.map-location-chrome-copy')?.focus());}}}>
      <Compass size={24} aria-hidden="true"/>
      {active&&<span className="map-manual-location-badge" data-map-manual-active aria-hidden="true"/>}
    </button>
    <button type="button" className="map-location-chrome-copy" tabIndex={revealed?0:-1} disabled={!revealed} aria-label={`Open location: ${label}`} onClick={onOpen}>
      <span className="map-location-chrome-text"><span>Map location</span><strong>{label}</strong></span><ChevronRight aria-hidden="true" size={17}/>
    </button>
  </span></span>;
}
