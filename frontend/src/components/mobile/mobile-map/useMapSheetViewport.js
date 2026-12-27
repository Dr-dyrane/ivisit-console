import {useLayoutEffect} from 'react';

// Keep native provider credits above the tallest visible sheet without touching provider DOM.
export function useMapSheetViewport(hostRef){
  useLayoutEffect(()=>{
    const host=hostRef.current;
    if(!host?.closest('.standalone-map')||host.closest('.standalone-map[data-map-sheet-edge=top]'))return;
    let frame=0;
    const observed=new Set();
    const update=()=>{
      const sheets=[...host.querySelectorAll('[data-app-map-sheet]')];
      for(const node of sheets)if(!observed.has(node)){observed.add(node);resize?.observe(node);}
      for(const node of observed)if(!host.contains(node)){resize?.unobserve(node);observed.delete(node);}
      const bottom=Math.max(0,...sheets.map(node=>node.offsetHeight+(parseFloat(getComputedStyle(node).bottom)||0)));
      if(bottom>0){
        const value=bottom+'px';
        if(host.style.getPropertyValue('--map-visible-inset')!==value)host.style.setProperty('--map-visible-inset',value);
      }else host.style.removeProperty('--map-visible-inset');
    };
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
    const resize=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
    resize?.observe(host);
    const mutation=new MutationObserver(schedule);
    mutation.observe(host,{childList:true,subtree:true});
    update();
    window.addEventListener('app-map-sheet-settled',schedule);
    return()=>{cancelAnimationFrame(frame);resize?.disconnect();mutation.disconnect();window.removeEventListener('app-map-sheet-settled',schedule);host.style.removeProperty('--map-visible-inset');};
  },[hostRef]);
}
