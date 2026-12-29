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

test('closing a selection restores the exact preselection viewport rather than resetting the overview',()=>{
 jest.useFakeTimers();globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const root=createRoot(document.createElement('div'));
 const element={closest:()=>null,getBoundingClientRect:()=>({width:390,height:760,left:0,right:390,top:0,bottom:760})};
 const fit=jest.fn(),view={center:{lat:6.514,lng:3.413},zoom:15.25},readView=jest.fn(()=>view),restoreView=jest.fn();
 const Harness=({selection})=>{useAppCameraIntent({element,focusLocation:{lat:6.5,lng:3.4},radiusKm:5,selection,routes:[],points:[],fit,readView,restoreView});return null;};
 const render=selection=>{act(()=>root.render(<Harness selection={selection}/>));act(()=>jest.advanceTimersByTime(100));};
 try{render(null);render({type:'ambulance',data:{id:'one',lat:6.51,lng:3.4}});render({type:'ambulance',data:{id:'two',lat:6.52,lng:3.4}});render(null);
 expect(readView).toHaveBeenCalledTimes(1);expect(restoreView).toHaveBeenCalledWith(view);expect(fit).toHaveBeenCalledTimes(3);}
 finally{act(()=>root.unmount());jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('Ivi adjusts only its active map, cancels auto framing, and rejects foreign roots',()=>{
 jest.useFakeTimers();globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('main');host.id='main-content';const element=document.createElement('div');host.appendChild(element);document.body.appendChild(host);
 element.getBoundingClientRect=()=>({width:390,height:760,left:0,right:390,top:0,bottom:760});const root=createRoot(document.createElement('div'));
 const fit=jest.fn(),adjustView=jest.fn(()=>true),readView=()=>({center:{lat:6.5,lng:3.4},zoom:12}),complete=jest.fn();
 const Harness=()=>{useAppCameraIntent({element,focusLocation:{lat:6.5,lng:3.4},radiusKm:5,selection:null,routes:[],points:[],fit,adjustView,readView});return null;};
 try{act(()=>root.render(<Harness/>));act(()=>window.dispatchEvent(new CustomEvent('ivi-map-camera',{detail:{origin:document.createElement('main'),action:'zoom-in',complete}})));expect(adjustView).not.toHaveBeenCalled();
 act(()=>window.dispatchEvent(new CustomEvent('ivi-map-camera',{detail:{origin:host,action:'zoom-in',complete}})));expect(adjustView).toHaveBeenCalledWith('zoom-in');expect(complete).toHaveBeenCalledWith(true);act(()=>jest.advanceTimersByTime(200));expect(fit).not.toHaveBeenCalled();}
 finally{act(()=>root.unmount());host.remove();jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
