import React, {useLayoutEffect, useRef} from 'react';
import {LocateFixed, Navigation, RefreshCw} from 'lucide-react';

// Follow the sheet's actual top edge across content, detents and viewport sizes.
// Wide layouts leave the left island separate from the map's right controls.
export function MapFloatingControls({onRefresh,onLocate,refreshing=false,locating=false,privateLocationView=false,children}) {
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const controls=ref.current, host=controls?.closest('.app-map-mobile,.app-map-desktop');
    if(!host)return;
    let frame=0;
    const observed=new Set();
    const update=()=>{
      const bounds=host.getBoundingClientRect();
      const sheets=[...host.querySelectorAll('[data-app-map-sheet]')].filter(sheet=>sheet.getBoundingClientRect().height>0);
      const sheet=sheets.find(node=>node.classList.contains('app-map-sheet-detail'))
        ||sheets.find(node=>node.classList.contains('driver-map-sheet'))
        ||sheets[0];
      const mobile=host.classList.contains('app-map-mobile');
      const topDocked=mobile&&host.closest('.standalone-map[data-map-sheet-edge=top]');
      if(topDocked){
        controls.style.bottom='calc(env(safe-area-inset-bottom, 0px) + 68px)';
        controls.style.visibility='visible';controls.inert=false;
        return;
      }
      // Use layout coordinates, not an animated transform during map return.
      const legalClearance=mobile&&host.closest('.standalone-map')?32:12;
      const bottom=sheet ? Math.max(18,sheet.offsetHeight+(parseFloat(getComputedStyle(sheet).bottom)||0)+legalClearance):24;
      const room=bounds.height-bottom;
      controls.style.bottom=`${mobile?bottom:Math.min(bottom,bounds.height-100)}px`;
      controls.inert=mobile&&room<112;
      controls.style.visibility=mobile&&room<112?'hidden':'visible';
      for(const node of sheets)if(!observed.has(node)){observed.add(node);resize?.observe(node);}
      for(const node of observed)if(!host.contains(node)){resize?.unobserve(node);observed.delete(node);}
    };
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
    const resize=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
    resize?.observe(host);
    const mutation=new MutationObserver(schedule);
    mutation.observe(host,{subtree:true,childList:true});
    window.addEventListener('app-map-sheet-settled',schedule);
    window.addEventListener('resize',schedule);
    schedule();
    return()=>{cancelAnimationFrame(frame);resize?.disconnect();mutation.disconnect();window.removeEventListener('app-map-sheet-settled',schedule);window.removeEventListener('resize',schedule);};
  },[]);
  const cls='map-floating-control chrome-glass flex h-11 w-11 items-center justify-center rounded-pill text-foreground transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-50';
  return <div ref={ref} data-map-floating-controls className="absolute right-4 z-[120] flex items-center gap-2" style={{bottom:24}}>
    {children}
    <button type="button" className={cls} onClick={onRefresh} disabled={refreshing} aria-busy={refreshing} aria-label={refreshing?'Refreshing map':'Refresh map'}><RefreshCw size={19} className={refreshing?'animate-spin':''}/></button>
    <button type="button" className={cls} onClick={onLocate} disabled={locating} aria-busy={locating} aria-label={privateLocationView?'Return to Demo operations':'My location'}>{privateLocationView?<Navigation size={19}/>:<LocateFixed size={19}/>}</button>
  </div>;
}
