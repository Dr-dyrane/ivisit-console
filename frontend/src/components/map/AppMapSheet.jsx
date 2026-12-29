import React, {useRef, useState, useLayoutEffect, useId} from 'react';
import {ChevronUp,ChevronDown,History,Layers3} from 'lucide-react';
import './AppMapSheet.css';
import {useMapIvi,MapIviConversation,MAP_IVI_BACK_EVENT} from './MapIvi';
import {MapIviHistory} from './MapIviHistory';
import {IviMark} from '../../features/copilot/components/IviMark';
import {MAP_GROUP_SHEET_REVEAL} from './useMapGroupSheetReveal';
import {PageBackGlyph} from '../navigation/PageBackControl';

// Ported from ivisit-app f367da8b MapSheetShell, mapSheetTokens and
// core/mapSheet.constants. Native BlurView becomes CSS backdrop material;
// the console's independent dock/navigation clearance is retained.
export function AppMapSheet({children, title, initial = 'half', detail = false, collapsedContent, onBack, backLabel = 'Back within map', leadingStatus, collapsedBrowse = false, onDetentChange, className = ''}) {
  const [preferredDetent, setDetent] = useState(initial);
  const [revealToken,setRevealToken]=useState(null);
  const detent=revealToken?'collapsed':preferredDetent;
  useLayoutEffect(()=>{onDetentChange?.(preferredDetent);},[preferredDetent,onDetentChange]);
  const ivi=useMapIvi(), sheetId=useId(), priorDetent=useRef(initial);
  const chatting=ivi?.active===sheetId;
  const explainRecord=ivi?()=>{priorDetent.current=detent;ivi.open(sheetId,'Explain this record');if(detent==='collapsed')setDetent('half');}:undefined;
  const switchIvi=()=>{if(chatting){if(ivi.requestBrowse(sheetId))setDetent(priorDetent.current);}else{priorDetent.current=detent;ivi.open(sheetId);if(detent==='collapsed')setDetent('half');}};
  const wasChatting=useRef(false);
  const iviTrigger=useRef(null), iviBack=useRef(null), historyTrigger=useRef(null), historyTarget=useRef(null);
  const [historyOpen,setHistoryOpen]=useState(false);
  const wasHistoryVisible=useRef(false), historyTitle=useRef(null);
  const historyChatScope=useRef(null);
  const historyVisible=chatting&&historyOpen&&historyChatScope.current===ivi?.scope;
  const changeHistory=open=>{
    if(open){historyChatScope.current=ivi?.scope;historyTarget.current=null;}
    setHistoryOpen(open);
  };
  useLayoutEffect(()=>{
    if(!chatting||historyChatScope.current!==ivi?.scope){setHistoryOpen(false);historyTarget.current=null;}
  },[chatting,ivi?.scope]);
  useLayoutEffect(()=>{
    if(wasChatting.current&&!chatting){
      setDetent(priorDetent.current);
      iviTrigger.current?.focus({preventScroll:true});
    }else if(!wasChatting.current&&chatting){
      iviBack.current?.focus({preventScroll:true});
    }
    wasChatting.current=chatting;
  },[chatting]);
  const sheet = useRef(null);
  useLayoutEffect(()=>{
    if(!wasHistoryVisible.current&&historyVisible){
      if(detent==='collapsed')iviBack.current?.focus({preventScroll:true});
      else historyTitle.current?.focus({preventScroll:true});
    }else if(wasHistoryVisible.current&&!historyVisible&&chatting&&historyChatScope.current===ivi?.scope){
      const index=historyTarget.current;
      const target=index===null?null:sheet.current?.querySelector(`[data-map-ivi-turn="${index}"]`);
      if(target){
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'nearest'});
      }else historyTrigger.current?.focus({preventScroll:true});
      historyTarget.current=null;
    }
    wasHistoryVisible.current=historyVisible;
  },[historyVisible,chatting,detent,ivi?.scope]);
  const content = useRef(null);
  const scroll = useRef(null);
  useLayoutEffect(()=>{
    const node=sheet.current;
    const onReveal=({detail})=>{
      setRevealToken(current=>detail.open?detail.token:current===detail.token?null:current);
    };
    node?.addEventListener(MAP_GROUP_SHEET_REVEAL,onReveal);
    return()=>node?.removeEventListener(MAP_GROUP_SHEET_REVEAL,onReveal);
  },[]);
  useLayoutEffect(()=>{
    if(!chatting)return;
    const map=sheet.current?.closest('[data-standalone-map]');
    if(!map)return;
    const back=event=>{event.preventDefault();if(historyVisible)setHistoryOpen(false);else switchIvi();};
    map.addEventListener(MAP_IVI_BACK_EVENT,back);
    return()=>map.removeEventListener(MAP_IVI_BACK_EVENT,back);
  });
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
  },[detent,children,chatting]);
  const canExpand=chatting||progressive||hasMore;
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
  const shift = direction => !revealToken && setDetent(current => current==='half'&&direction>0&&!canExpand?current:states[Math.max(0,Math.min(states.length-1,states.indexOf(current)+direction))]);
  const handlePointerDown = event => {
    if(revealToken)return;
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
  return <section ref={sheet} data-app-map-sheet data-ivi-chat={chatting||undefined} data-detent={detent} data-dragging={dragHeight!==null} style={{...(naturalHeight===null?{}:{'--map-content-height':naturalHeight+'px'}),...(dragHeight!==null?{height:dragHeight}:{})}} className={`app-map-sheet ${className}`} data-has-summary={Boolean(collapsedContent)} data-map-browse-compact={collapsedBrowse||undefined} aria-label={title}>
    <div className="app-map-sheet-detents" role="group" aria-label="Map sheet size">
    {!chatting&&leadingStatus}
    {!chatting&&!className.includes("map-location-setup")&&<span data-map-location-slot/>}
    {!chatting&&onBack&&<button type="button" className="map-sheet-back app-map-sheet-step" aria-label={backLabel} onClick={onBack}><PageBackGlyph size={20}/></button>}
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
    {chatting&&<>
      {!historyVisible&&<button ref={historyTrigger} type="button" className="map-sheet-back app-map-sheet-step" aria-label="History" aria-expanded={false} onClick={()=>changeHistory(true)}><History size={16} aria-hidden="true"/></button>}
      <button ref={iviBack} type="button" className="map-sheet-back map-sheet-back-right app-map-sheet-step" aria-label={historyVisible?"Back to chat":"Back to map details"} onClick={historyVisible?()=>changeHistory(false):switchIvi}><PageBackGlyph size={20}/></button>
    </>}
    {ivi&&!chatting&&<button ref={iviTrigger} type="button" className="map-ivi-trigger" aria-label="Ask Ivi about this map" aria-expanded={false} onClick={switchIvi}><IviMark size={29}/></button>}
    </div>
    {ivi?.attentionOnly&&<div className="flex items-center justify-between gap-2 px-3"><span className="text-xs font-semibold">Needs attention · Pending approval</span><button type="button" className="min-h-11 px-2 text-xs font-semibold" onClick={ivi.clearAttention}>Clear filter</button></div>}
    {detent==='collapsed' && (chatting?<button type="button" className="app-map-sheet-collapsed" onClick={()=>setDetent('half')}>{historyVisible?'History':'Ivi conversation'}</button>:collapsedBrowse ? <button type="button" data-map-browse-orb className="app-map-browse-orb" onClick={()=>shift(1)}><span className="app-map-browse-glyph"><Layers3 size={29} strokeWidth={2.35} aria-hidden="true"/></span><span>Browse</span></button> :collapsedContent ? <div className="app-map-sheet-summary">{collapsedContent}</div> : <button type="button" className="app-map-sheet-collapsed" onClick={()=>shift(1)}>{title}</button>)}
      {(chatting||detent!=='collapsed'||revealToken)&&<div style={detent==='collapsed'?{display:'none'}:undefined} ref={scroll} className="app-map-sheet-scroll"><div ref={content} className="app-map-sheet-content"><div hidden={chatting}>{progressive?children({detent,setDetent,explainRecord}):children}</div>{chatting&&<>
          <div hidden={historyVisible}><MapIviConversation/></div>
          {historyVisible&&<MapIviHistory titleRef={historyTitle} turns={ivi.turns} inlineGuide={ivi.inlineGuide}
            onSelect={index=>{historyTarget.current=index;setHistoryOpen(false);}}/>}
        </>}</div></div>}
  </section>;
}
