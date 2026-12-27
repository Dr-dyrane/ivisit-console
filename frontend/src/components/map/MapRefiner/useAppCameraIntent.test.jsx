import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useAppCameraIntent} from './useAppCameraIntent';
test('manual pan pauses automatic telemetry and detent framing until recenter',()=>{
 jest.useFakeTimers();globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host);
 const element={closest:()=>null,getBoundingClientRect:()=>({width:390,height:760,left:0,right:390,top:0,bottom:760})};
 const fit=jest.fn(),pan=jest.fn();let manual;
 const subscribeManual=callback=>{manual=callback;return ()=>{};};
 const Harness=({lat})=>{useAppCameraIntent({element,focusLocation:{lat,lng:3.4},radiusKm:5,selection:{type:'ambulance',data:{id:'one',lat,lng:3.4}},routes:[],points:[],fit,pan,subscribeManual});return null;};
 act(()=>root.render(<Harness lat={6.51}/>));act(()=>jest.advanceTimersByTime(100));
 expect(fit).toHaveBeenCalledTimes(1);pan.mockClear();
 act(()=>root.render(<Harness lat={6.512}/>));expect(pan).toHaveBeenCalledTimes(1);
 act(()=>manual());pan.mockClear();
 act(()=>root.render(<Harness lat={6.513}/>));expect(pan).not.toHaveBeenCalled();
 act(()=>window.dispatchEvent(new Event('app-map-sheet-settled')));expect(fit).toHaveBeenCalledTimes(1);
 act(()=>window.dispatchEvent(new CustomEvent('recenter-map',{detail:{center:{lat:6.5,lng:3.4}}})));expect(fit).toHaveBeenCalledTimes(2);
 act(()=>root.unmount());jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
