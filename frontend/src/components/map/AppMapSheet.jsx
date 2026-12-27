import React, {useRef, useState, useLayoutEffect} from 'react';
import './AppMapSheet.css';

// Ported from ivisit-app f367da8b MapSheetShell, mapSheetTokens and
// core/mapSheet.constants. Native BlurView becomes CSS backdrop material;
// the console's independent dock/navigation clearance is retained.
export function AppMapSheet({children, title, initial = 'half', detail = false, className = ''}) {
  const [detent, setDetent] = useState(initial);
  const sheet = useRef(null);
  useLayoutEffect(() => {
    // Detent changes notify the viewport and camera after the snap.
    const timer=setTimeout(()=>window.dispatchEvent(new Event('app-map-sheet-settled')),300);
    return ()=>clearTimeout(timer);
  },[detent]);
  const start = useRef(null);
  const dragged = useRef(false);
  const [dragHeight,setDragHeight]=useState(null);
  const states = detail ? ['half','expanded'] : ['collapsed','half','expanded'];
  const topDocked = () => Boolean(sheet.current?.closest('.app-map-mobile')?.closest('.standalone-map[data-map-sheet-edge=top]'));
  const dragDirection = () => topDocked() ? 1 : -1;
  const shift = direction => setDetent(current => states[Math.max(0,Math.min(states.length-1,states.indexOf(current)+direction))]);
  const handlePointerDown = event => {
    start.current = {y:event.clientY,x:event.clientX,at:performance.now(),height:sheet.current ? sheet.current.clientHeight-(parseFloat(getComputedStyle(sheet.current).paddingBottom)||0)-(parseFloat(getComputedStyle(sheet.current).paddingTop)||0) : 360}; dragged.current = false;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const handlePointerMove=event=>{
    if(!start.current)return;
    const dy=event.clientY-start.current.y, dx=event.clientX-start.current.x;
    if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)*1.3){
      dragged.current=true;
      setDragHeight(Math.max(detail?180:66, Math.min(window.innerHeight-100,start.current.height+dy*dragDirection())));
    }
  };
  const handlePointerUp = event => {
    if (start.current === null) return;
    const dy=event.clientY-start.current.y, dx=event.clientX-start.current.x;
    const velocity=Math.abs(dy)/Math.max(1,performance.now()-start.current.at);
    start.current=null;setDragHeight(null);
    if(Math.abs(dy)>Math.abs(dx)*1.3 && (Math.abs(dy)>=68 || (Math.abs(dy)>20 && velocity>.46))) { dragged.current=true;shift(dy*dragDirection()>0?1:-1); }

  };
  return <section ref={sheet} data-app-map-sheet data-detent={detent} data-dragging={dragHeight!==null} style={dragHeight!==null?{height:dragHeight}:undefined} className={`app-map-sheet ${className}`} aria-label={title}>
    <button className="app-map-sheet-handle" type="button"
      aria-label={detent==='expanded'?'Collapse map sheet':'Expand map sheet'}
      aria-expanded={detent!=='collapsed'}
      onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp}
      onPointerCancel={()=>{start.current=null;dragged.current=false;setDragHeight(null);}}
      onClick={()=>{if(dragged.current){dragged.current=false;return;}shift(detent==='expanded'?-1:1);}}
      onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();shift((e.key==='ArrowDown'?1:-1)*dragDirection());}}}>
      <span aria-hidden="true"/>
    </button>
    {detent==='collapsed' ? <button type="button" className="app-map-sheet-collapsed" onClick={()=>shift(1)}>{title}</button> :
      <div className="app-map-sheet-scroll">{children}</div>}
  </section>;
}
