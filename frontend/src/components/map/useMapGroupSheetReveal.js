import {useLayoutEffect} from 'react';

export const MAP_GROUP_SHEET_REVEAL='map-group-sheet-reveal';

// Only borrow a snap when this specific chooser overlaps a mobile map sheet.
// The event is local to the visible sheet, not global routing or app state.
export function useMapGroupSheetReveal(anchor, chooser, key) {
  useLayoutEffect(()=>{
    if(!key)return;
    const host=anchor.current?.closest('.app-map-mobile');
    if(!host)return;
    const token={};
    let release, frame;
    const measure=()=>{
      const rect=chooser.current?.getBoundingClientRect();
      if(!rect?.width||!rect.height||rect.left<-1000){frame=requestAnimationFrame(measure);return;}
      const sheets=[...host.querySelectorAll('[data-app-map-sheet]:not([data-detent=collapsed]):not([data-ivi-chat=true])')];
      const sheet=sheets.find(node=>node.classList.contains('app-map-sheet-detail'))
        ||sheets.find(node=>node.classList.contains('driver-map-sheet'))||sheets[0];
      const bounds=sheet?.getBoundingClientRect();
      if(bounds&&rect.left<bounds.right&&rect.right>bounds.left&&rect.top<bounds.bottom&&rect.bottom>bounds.top){
        sheet.dispatchEvent(new CustomEvent(MAP_GROUP_SHEET_REVEAL,{detail:{token,open:true}}));
        release=()=>{if(sheet.isConnected)sheet.dispatchEvent(new CustomEvent(MAP_GROUP_SHEET_REVEAL,{detail:{token,open:false}}));};
      }
    };
    frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(measure);});
    return()=>{cancelAnimationFrame(frame);release?.();};
  },[anchor,chooser,key]);
}
