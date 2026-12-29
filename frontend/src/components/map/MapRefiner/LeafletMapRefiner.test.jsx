import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {LeafletMapRefiner,guardLeafletZoomOnUnload} from './LeafletMapRefiner';

let mockMap;
let mockCancel;
jest.mock('react-leaflet',()=>({useMap:()=>mockMap}));
jest.mock('../MarkerIcons/providerLabelLayout',()=>({createProviderLabelLayout:()=>()=>{}}));
jest.mock('./useAppCameraIntent',()=>({useAppCameraIntent:({cancelMotion})=>{mockCancel=cancelMotion;}}));

test('Leaflet cancellation is safe after the parent has removed the map pane',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div'),root=createRoot(host),mapContainer=document.createElement('div');
  let pane=document.createElement('div');
  mapContainer.appendChild(pane);
  mockMap={getContainer:()=>mapContainer,getPane:()=>pane,stop:jest.fn(()=>{if(!pane)throw Error('missing map pane');})};
  act(()=>root.render(<LeafletMapRefiner focusLocation={{lat:6.5,lng:3.4}}/>));
  mockCancel();
  expect(mockMap.stop).toHaveBeenCalledTimes(1);
  pane.remove(); // React-Leaflet may retain a detached pane reference
  expect(()=>mockCancel()).not.toThrow();
  expect(mockMap.stop).toHaveBeenCalledTimes(1);
  pane=undefined; // React-Leaflet MapContainer passive cleanup has already removed it
  expect(()=>mockCancel()).not.toThrow();
  expect(mockMap.stop).toHaveBeenCalledTimes(1);
  act(()=>root.unmount());
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

test('unloading Leaflet during a zoom lets a late zoom timer exit without touching the removed pane',()=>{
 const events={};
 const map={_animatingZoom:true,on:(event,fn)=>{events[event]=fn;},off:jest.fn()};
 const cleanup=guardLeafletZoomOnUnload(map);
 expect(map._animatingZoom).toBe(true);
 events.unload();
 expect(map._animatingZoom).toBe(false);
 cleanup();
 expect(map.off).toHaveBeenCalledWith('unload',events.unload);
});
