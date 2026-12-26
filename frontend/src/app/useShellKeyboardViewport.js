import {useEffect} from 'react';

export const keyboardInset=({height,offsetTop=0,scale=1},layoutHeight,editing)=>editing&&scale===1?Math.max(0,layoutHeight-height-offsetTop):0;
const editable=element=>Boolean(element?.matches?.('textarea:not([readonly]), input:not([readonly]):not([type=button]):not([type=checkbox]):not([type=radio]):not([type=submit]), [contenteditable="true"]'));

// Safari can shrink only the visual viewport while the CSS layout viewport and
// fixed chrome remain unchanged. Use the measured overlap only for text entry;
// pinch zoom and normal browser-toolbar movement must not hide navigation.
export const useShellKeyboardViewport=(active,routeKey)=>useEffect(()=>{
  if(!active||typeof window==='undefined'||!window.visualViewport)return undefined;
  const root=document.documentElement;const viewport=window.visualViewport;
  const update=(event)=>{
    const focused=event?.type==='focusout'?event.relatedTarget:document.activeElement;
    const inset=keyboardInset(viewport,window.innerHeight,editable(focused));
    if(inset>100){root.dataset.shellKeyboardOpen='true';root.style.setProperty('--shell-keyboard-inset',`${inset}px`);}
    else{delete root.dataset.shellKeyboardOpen;root.style.removeProperty('--shell-keyboard-inset');}
  };
  viewport.addEventListener('resize',update);viewport.addEventListener('scroll',update);document.addEventListener('focusin',update);document.addEventListener('focusout',update);
  update();return ()=>{viewport.removeEventListener('resize',update);viewport.removeEventListener('scroll',update);document.removeEventListener('focusin',update);document.removeEventListener('focusout',update);delete root.dataset.shellKeyboardOpen;root.style.removeProperty('--shell-keyboard-inset');};
},[active,routeKey]);
