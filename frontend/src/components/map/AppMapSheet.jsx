import React, {useRef, useState, useLayoutEffect} from 'react';
import {ChevronUp,ChevronDown} from 'lucide-react';
import './AppMapSheet.css';

// Ported from ivisit-app f367da8b MapSheetShell, mapSheetTokens and
// core/mapSheet.constants. Native BlurView becomes CSS backdrop material;
// the console's independent dock/navigation clearance is retained.
export function AppMapSheet({children, title, initial = 'half', detail = false, collapsedContent, className = ''}) {
  const [detent, setDetent] = useState(initial);
  const sheet = useRef(null);
  const content = useRef(null);
  const scroll = useRef(null);
  const [naturalHeight,setNaturalHeight]=useState(null);
  const [hasMore,setHasMore]=useState(true);
  const progressive=typeof children==='function';
  // Measure the intrinsic body rather than the stretched scroll viewport.
  // Keep a numeric height for animated snaps and live data changes.
  useLayoutEffect(()=>{
    if(detent==='collapsed'||!content.current||!scroll.current)return;
    const update=()=>{
      const body=content.current,viewport=scroll.current;
      if(!body||!viewport)return;
      const style=getComputedStyle(viewport);
      const height=Math.ceil(body.getBoundingClientRect().height+(parseFloat(style.paddingTop)||0)+(parseFloat(style.paddingBottom)||0));
      const grip=sheet.current?.querySelector('.app-map-sheet-detents')?.getBoundingClientRect().height||44;
      if(height>0){setNaturalHeight(height+grip);if(detent==='half'&&viewport.clientHeight>0)setHasMore(height>viewport.clientHeight+3);}
    };
    update();
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(update):null;
    observer?.observe(content.current);observer?.observe(scroll.current);
    window.addEventListener('resize',update);
    return()=>{observer?.disconnect();window.removeEventListener('resize',update);};
  },[detent,children]);
  const canExpand=progressive||hasMore;
  useLayoutEffect(() => {
    // Detent changes notify the viewport and camera after the snap.
    const timer=setTimeout(()=>window.dispatchEvent(new Event('app-map-sheet-settled')),300);
    return ()=>clearTimeout(timer);
  },[detent]);
  const start = useRef(null);
  const dragged = useRef(false);
  const [dragHeight,setDragHeight]=useState(null);
  const states = ['collapsed','half','expanded'];
  const topDocked = () => Boolean(sheet.current?.closest('.app-map-mobile')?.closest('.standalone-map[data-map-sheet-edge=top]'));
  const dragDirection = () => topDocked() ? 1 : -1;
  const shift = direction => setDetent(current => current==='half'&&direction>0&&!canExpand?current:states[Math.max(0,Math.min(states.length-1,states.indexOf(current)+direction))]);
  const handlePointerDown = event => {
    start.current = {y:event.clientY,x:event.clientX,at:performance.now(),height:sheet.current ? sheet.current.clientHeight-(parseFloat(getComputedStyle(sheet.current).paddingBottom)||0)-(parseFloat(getComputedStyle(sheet.current).paddingTop)||0) : 360}; dragged.current = false;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const handlePointerMove=event=>{
    if(!start.current)return;
    const dy=event.clientY-start.current.y, dx=event.clientX-start.current.x;
    if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)*1.3){
      dragged.current=true;
      setDragHeight(Math.max(detail&&collapsedContent?90:66, Math.min(window.innerHeight-100,start.current.height+dy*dragDirection())));
    }
  };
  const handlePointerUp = event => {
    if (start.current === null) return;
    const dy=event.clientY-start.current.y, dx=event.clientX-start.current.x;
    const velocity=Math.abs(dy)/Math.max(1,performance.now()-start.current.at);
    start.current=null;setDragHeight(null);
    if(Math.abs(dy)>Math.abs(dx)*1.3 && (Math.abs(dy)>=68 || (Math.abs(dy)>20 && velocity>.46))) { dragged.current=true;shift(dy*dragDirection()>0?1:-1); }

  };
  return <section ref={sheet} data-app-map-sheet data-detent={detent} data-dragging={dragHeight!==null} style={{...(naturalHeight===null?{}:{'--map-content-height':naturalHeight+'px'}),...(dragHeight!==null?{height:dragHeight}:{})}} className={`app-map-sheet ${className}`} data-has-summary={Boolean(collapsedContent)} aria-label={title}>
    <div className="app-map-sheet-detents" role="group" aria-label="Map sheet size">
    <button type="button" className="app-map-sheet-step" aria-label="Show more map" disabled={detent==='collapsed'} onClick={()=>shift(-1)}><ChevronUp aria-hidden="true" size={15}/></button>
    <button className="app-map-sheet-handle" type="button"
      aria-label={detent==='expanded'||detent==='half'&&!canExpand?'Collapse map sheet':'Expand map sheet'}
      aria-expanded={detent!=='collapsed'}
      onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp}
      onPointerCancel={()=>{start.current=null;dragged.current=false;setDragHeight(null);}}
      onClick={()=>{if(dragged.current){dragged.current=false;return;}shift(detent==='expanded'||detent==='half'&&!canExpand?-1:1);}}
      onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();shift((e.key==='ArrowDown'?1:-1)*dragDirection());}}}>
      <span aria-hidden="true"/>
    </button>
    <button type="button" className="app-map-sheet-step" aria-label="Show more details" disabled={detent==='expanded'||detent==='half'&&!canExpand} onClick={()=>shift(1)}><ChevronDown aria-hidden="true" size={15}/></button>
    </div>
    {detent==='collapsed' ? collapsedContent ? <div className="app-map-sheet-summary">{collapsedContent}</div> : <button type="button" className="app-map-sheet-collapsed" onClick={()=>shift(1)}>{title}</button> :
      <div ref={scroll} className="app-map-sheet-scroll"><div ref={content} className="app-map-sheet-content">{progressive?children({detent,setDetent}):children}</div></div>}
  </section>;
}
