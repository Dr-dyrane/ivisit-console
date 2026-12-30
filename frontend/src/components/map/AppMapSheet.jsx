import React, {useRef, useState, useLayoutEffect, useId} from 'react';
import {ChevronUp,ChevronDown,History,Layers3} from 'lucide-react';
import './AppMapSheet.css';
import './MapIviImmersion.css';
import {useMapIvi,MapIviConversation,MAP_IVI_BACK_EVENT} from './MapIvi';
import {MapIviHistory} from './MapIviHistory';
import {IviMark} from '../../features/copilot/components/IviMark';
import {MAP_GROUP_SHEET_REVEAL} from './useMapGroupSheetReveal';
import {PageBackGlyph} from '../navigation/PageBackControl';

// Ported from ivisit-app f367da8b MapSheetShell, mapSheetTokens and
// core/mapSheet.constants. Native BlurView becomes CSS backdrop material;
// the console's independent dock/navigation clearance is retained.
export function AppMapSheet({children, title, initial = 'half', detail = false, collapsedContent, onBack, backDisabled = false, backLabel = 'Back within map', leadingStatus, collapsedBrowse = false, preserveContent = false, fixedDetents = false, iviScene, onDetentChange, className = ''}) {
  const [preferredDetent, setDetent] = useState(initial);
  const [revealToken,setRevealToken]=useState(null);
  const detent=revealToken?'collapsed':preferredDetent;
  useLayoutEffect(()=>{onDetentChange?.(preferredDetent);},[preferredDetent,onDetentChange]);
  const ivi=useMapIvi(), sheetId=useId(), priorDetent=useRef(initial);
  const chatting=ivi?.active===sheetId;
  const priorScroll=useRef(0), restoreScroll=useRef(false);
  const openIvi=question=>{
    priorDetent.current=detent;
    priorScroll.current=scroll.current?.scrollTop||0;
    ivi.open(sheetId,question,iviScene);
    if(detent==='collapsed')setDetent('half');
  };
  const explainRecord=ivi?()=>openIvi('Explain this record'):undefined;
  const switchIvi=()=>{if(chatting){if(ivi.requestBrowse(sheetId))setDetent(priorDetent.current);}else openIvi();};
  const wasChatting=useRef(false);
  const iviTrigger=useRef(null), iviBack=useRef(null), historyTrigger=useRef(null), historyTarget=useRef(null);
  const [historyOpen,setHistoryOpen]=useState(false);
  const wasHistoryVisible=useRef(false), historyTitle=useRef(null);
  const historyChatScope=useRef(null), historyFromCollapsed=useRef(false);
  const historyVisible=chatting&&historyOpen&&historyChatScope.current===ivi?.scope;
  const changeHistory=open=>{
    if(open){
      historyChatScope.current=ivi?.scope;historyTarget.current=null;
      historyFromCollapsed.current=detent==='collapsed';
      if(historyFromCollapsed.current)setDetent('half');
    }else{
      if(historyFromCollapsed.current&&historyTarget.current===null)setDetent('collapsed');
      historyFromCollapsed.current=false;
    }
    setHistoryOpen(open);
  };
  useLayoutEffect(()=>{
    if(!chatting||historyChatScope.current!==ivi?.scope){setHistoryOpen(false);historyTarget.current=null;historyFromCollapsed.current=false;}
  },[chatting,ivi?.scope]);
  useLayoutEffect(()=>{
    if(wasChatting.current&&!chatting){
      restoreScroll.current=true;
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
    if(chatting||!restoreScroll.current||detent!==priorDetent.current)return;
    restoreScroll.current=false;
    if(scroll.current)scroll.current.scrollTop=priorScroll.current;
  },[chatting,detent]);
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
    const back=event=>{event.preventDefault();if(historyVisible)changeHistory(false);else switchIvi();};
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
  const canExpand=chatting||fixedDetents||progressive||hasMore;
  useLayoutEffect(() => {
    // Detent changes notify the viewport and camera after the snap.
    const timer=setTimeout(()=>window.dispatchEvent(new Event('app-map-sheet-settled')),300);
    return ()=>clearTimeout(timer);
  },[detent]);
  const handleControl = useRef(null);
  const start = useRef(null);
  const dragged = useRef(false);
  const [dragHeight,setDragHeight]=useState(null);
  const states = ['collapsed','half','expanded'];
  const topDocked = () => Boolean(sheet.current?.closest('.app-map-mobile')?.closest('.standalone-map[data-map-sheet-edge=top]'));
  const dragDirection = () => topDocked() ? 1 : -1;
  const shift = direction => !revealToken && setDetent(current => current==='half'&&direction>0&&!canExpand?current:states[Math.max(0,Math.min(states.length-1,states.indexOf(current)+direction))]);
  // A surface gesture is owned only after its direction is known. On touch,
  // use a non-passive listener: a browser taking native scrolling ownership
  // would cancel pointer events before the sheet can arbitrate an expanded
  // body's scroll boundary. Do not disable native pan on the sheet/body.
  const beginGesture=(id,x,y,target,kind)=>{
    if(revealToken||start.current||!target?.closest)return false;
    dragged.current=false;
    if(target.closest('input,select,textarea,[contenteditable],[role="textbox"],[role="combobox"],[role="slider"],[data-map-no-sheet-drag]'))return false;
    const handle=target.closest('.app-map-sheet-handle');
    if(kind==='pointer'&&!handle&&target.closest('button,a,[role="button"]'))return false;
    const node=sheet.current, viewport=scroll.current;
    if(!node)return false;
    const grip=Boolean(target.closest('.app-map-sheet-detents'));
    // Preserve independently scrollable nested content. A horizontal-only rail
    // can hand a vertical gesture to the sheet, but keeps its native x pan.
    let nestedVertical=false;
    for(let el=target;el&&el!==node&&el!==viewport;el=el.parentElement){
      if(/auto|scroll/.test(getComputedStyle(el).overflowY)&&el.scrollHeight>el.clientHeight+2){nestedVertical=true;break;}
    }
    if(nestedVertical)return false;
    const body=Boolean(viewport?.contains(target)), direction=dragDirection();
    const atCollapseBoundary=!body||!viewport||(direction<0?viewport.scrollTop<=2:
      viewport.scrollTop+viewport.clientHeight>=viewport.scrollHeight-2);
    const style=getComputedStyle(node),rect=node.getBoundingClientRect();
    const padding=(parseFloat(style.paddingBottom)||0)+(parseFloat(style.paddingTop)||0);
    const height=node.clientHeight-padding;
    const available=topDocked()?window.innerHeight-rect.top-100:rect.bottom-100;
    const max=Math.max(height,Math.min(window.innerHeight*(fixedDetents ? .77 : .70),available-padding));
    start.current={id,kind,x,y,at:performance.now(),height,max,axis:null,direction,grip,body,atCollapseBoundary,
      expanded:detent==='expanded',canGrow:detent!=='expanded'&&(detent!=='half'||canExpand),canShrink:detent!=='collapsed'};
    return true;
  };
  const moveGesture=(id,x,y,kind,claim)=>{
    const current=start.current;
    if(!current||current.id!==id||current.kind!==kind)return;
    const dy=y-current.y,dx=x-current.x;
    if(!current.axis&&Math.max(Math.abs(dx),Math.abs(dy))>=5){
      if(Math.abs(dy)<=Math.abs(dx)*1.3)current.axis='other';
      else {
      const delta=dy*current.direction;
      if(current.expanded&&current.body&&!current.grip&&!(delta<0&&current.atCollapseBoundary)){
        current.axis='scroll';return;
      }
      current.axis='vertical';
      }
    }
    if(current.axis==='other'&&Math.max(Math.abs(dx),Math.abs(dy))>10)dragged.current=true;
    if(current.axis!=='vertical')return;
    // A native scroll already underway cannot be converted into a snap.
    if(claim()===false){current.axis='scroll';setDragHeight(null);return;}
    dragged.current=true;
    const delta=dy*current.direction;
    if((delta>0&&!current.canGrow)||(delta<0&&!current.canShrink)){setDragHeight(null);return;}
    setDragHeight(Math.max(fixedDetents?90:detail&&collapsedContent?90:66,Math.min(current.max,current.height+delta)));
  };
  const endGesture=(id,x,y,kind)=>{
    const current=start.current;
    if(!current||current.id!==id||current.kind!==kind)return;
    const dy=y-current.y,dx=x-current.x;
    const velocity=Math.abs(dy)/Math.max(1,performance.now()-current.at);
    const vertical=current.axis==='vertical'&&Math.abs(dy)>Math.abs(dx)*1.3;
    start.current=null;setDragHeight(null);
    if(vertical&&(Math.abs(dy)>=68||(Math.abs(dy)>20&&velocity>.46)))shift(dy*current.direction>0?1:-1);
  };
  const cancelGesture=(id,kind)=>{
    if(start.current?.id!==id||start.current.kind!==kind)return;
    const owned=start.current.axis==='vertical';
    start.current=null;setDragHeight(null);
    if(owned)dragged.current=true;
  };
  const handlePointerDown=event=>{
    if(event.pointerType==='touch'||event.isPrimary===false||event.button!==0)return;
    beginGesture(event.pointerId,event.clientX,event.clientY,event.target,'pointer');
  };
  const handlePointerMove=event=>moveGesture(event.pointerId,event.clientX,event.clientY,'pointer',()=>{
    if(!event.currentTarget.hasPointerCapture?.(event.pointerId))event.currentTarget.setPointerCapture?.(event.pointerId);
    if(event.cancelable)event.preventDefault();
    return true;
  });
  const handlePointerUp=event=>endGesture(event.pointerId,event.clientX,event.clientY,'pointer');
  const cancelPointer=event=>cancelGesture(event.pointerId,'pointer');
  // Keep the native listener stable during drag-height renders; the ref is
  // updated with the current detent/authority every committed render.
  const touchHandlers=useRef(null);
  touchHandlers.current={
    down:event=>{
      if(event.touches.length!==1){if(start.current?.kind==='touch')cancelGesture(start.current.id,'touch');return;}
      const t=event.changedTouches[0];
      if(t)beginGesture(t.identifier,t.clientX,t.clientY,event.target,'touch');
    },
    move:event=>{
      if(event.touches.length!==1){if(start.current?.kind==='touch')cancelGesture(start.current.id,'touch');return;}
      const t=Array.from(event.changedTouches).find(t=>t.identifier===start.current?.id);
      if(t)moveGesture(t.identifier,t.clientX,t.clientY,'touch',()=>{
        if(!event.cancelable)return false;
        event.preventDefault();return true;
      });
    },
    up:event=>{const t=Array.from(event.changedTouches).find(t=>t.identifier===start.current?.id);if(t)endGesture(t.identifier,t.clientX,t.clientY,'touch');},
    cancel:event=>{const t=Array.from(event.changedTouches).find(t=>t.identifier===start.current?.id);if(t)cancelGesture(t.identifier,'touch');}
  };
  useLayoutEffect(()=>{
    const node=sheet.current;if(!node)return;
    const pairs=[['touchstart','down'],['touchmove','move'],['touchend','up'],['touchcancel','cancel']]
      .map(([type,key])=>[type,event=>touchHandlers.current?.[key](event)]);
    for(const [type,listener] of pairs)node.addEventListener(type,listener,{passive:false});
    return()=>{for(const [type,listener] of pairs)node.removeEventListener(type,listener);};
  },[]);
  const consumeDragClick=event=>{
    if(dragged.current&&event.detail!==0){dragged.current=false;event.preventDefault();event.stopPropagation();}
  };
  const canShowMoreMap = !revealToken && detent!=='collapsed';
  const canShowMoreDetails = !revealToken && (detent==='collapsed'||detent==='half'&&canExpand);
  const stepButton = (event,direction) => {
    shift(direction);
    if(event.detail===0)handleControl.current?.focus({preventScroll:true});
  };
  return <section ref={sheet} data-app-map-sheet data-map-fixed-detents={fixedDetents||undefined} data-ivi-chat={chatting||undefined} data-detent={detent} data-dragging={dragHeight!==null} style={{...(naturalHeight===null?{}:{'--map-content-height':naturalHeight+'px'}),...(dragHeight!==null?{height:dragHeight,maxHeight:dragHeight,minHeight:0}:{})}} className={`app-map-sheet ${className}`} data-has-summary={Boolean(collapsedContent)} data-map-browse-compact={collapsedBrowse||undefined} aria-label={title} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={cancelPointer} onLostPointerCapture={cancelPointer} onClickCapture={consumeDragClick}>
    <div className="app-map-sheet-detents" role="group" aria-label="Map sheet size">
    {!chatting&&leadingStatus}
    {!chatting&&!className.includes("map-location-setup")&&<span data-map-location-slot/>}
    {!chatting&&onBack&&<button type="button" className="map-sheet-back app-map-sheet-step" aria-label={backLabel} onClick={onBack} disabled={backDisabled}><PageBackGlyph size={20}/></button>}
    <button disabled={!canShowMoreMap} type="button" className="app-map-sheet-step" aria-label="Show more map" onClick={event=>stepButton(event,-1)}><ChevronUp aria-hidden="true" size={15}/></button>
    <button ref={handleControl} className="app-map-sheet-handle" type="button"
      aria-label={detent==='expanded'||detent==='half'&&!canExpand?'Collapse map sheet':'Expand map sheet'}
      aria-expanded={detent!=='collapsed'}
      onClick={()=>{shift(detent==='expanded'||detent==='half'&&!canExpand?-1:1);}}
      onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();shift((e.key==='ArrowDown'?1:-1)*dragDirection());}}}>
      <span aria-hidden="true"/>
    </button>
    <button disabled={!canShowMoreDetails} type="button" className="app-map-sheet-step" aria-label="Show more details" onClick={event=>stepButton(event,1)}><ChevronDown aria-hidden="true" size={15}/></button>
    {chatting&&<>
      {!historyVisible&&<button ref={historyTrigger} type="button" className="map-sheet-back app-map-sheet-step" aria-label="History" aria-expanded={false} onClick={()=>changeHistory(true)}><History size={16} aria-hidden="true"/></button>}
      <button ref={iviBack} type="button" className="map-sheet-back map-sheet-back-right app-map-sheet-step" aria-label={historyVisible?"Back to chat":"Back to map details"} onClick={historyVisible?()=>changeHistory(false):switchIvi}><PageBackGlyph size={20}/></button>
    </>}
    {ivi&&!chatting&&<button ref={iviTrigger} type="button" className="map-ivi-trigger" aria-label="Ask Ivi about this map" aria-expanded={false} onClick={switchIvi}><IviMark size={29}/></button>}
    </div>
    {ivi?.attentionOnly&&<div className="flex items-center justify-between gap-2 px-3"><span className="text-xs font-semibold">Needs attention · Pending approval</span><button type="button" className="min-h-11 px-2 text-xs font-semibold" onClick={ivi.clearAttention}>Clear filter</button></div>}
    {detent==='collapsed' && (chatting?<button type="button" className="app-map-sheet-collapsed" onClick={()=>setDetent('half')}>{historyVisible?'History':'Ivi conversation'}</button>:collapsedBrowse ? <button type="button" data-map-browse-orb className="app-map-browse-orb" onClick={()=>shift(1)}><span className="app-map-browse-glyph"><Layers3 size={29} strokeWidth={2.35} aria-hidden="true"/></span><span>Browse</span></button> :collapsedContent ? <div className="app-map-sheet-summary">{typeof collapsedContent==='function'?collapsedContent({setDetent}):collapsedContent}</div> : <button type="button" className="app-map-sheet-collapsed" onClick={()=>shift(1)}>{title}</button>)}
      {(chatting||detent!=='collapsed'||revealToken||preserveContent)&&<div style={detent==='collapsed'?{display:'none'}:undefined} ref={scroll} className="app-map-sheet-scroll"><div ref={content} className="app-map-sheet-content"><div hidden={chatting}>{progressive?children({detent,setDetent,explainRecord}):children}</div>{chatting&&<>
          <div hidden={historyVisible}><MapIviConversation/></div>
          {historyVisible&&<MapIviHistory titleRef={historyTitle} turns={ivi.turns} inlineGuide={ivi.inlineGuide}
            onSelect={index=>{historyTarget.current=index;changeHistory(false);}}/>}
        </>}</div></div>}
  </section>;
}
