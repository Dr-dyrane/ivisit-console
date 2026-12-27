import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MapPerspectiveControl} from './MapPerspectiveControl';
let mockMap;
jest.mock('@vis.gl/react-google-maps',()=>({useMap:()=>mockMap}));

const mounted = (kind, check) => {
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  let tilt=0;const listeners={};
  mockMap={getRenderingType:()=>kind,getTilt:()=>tilt,addListener:(event,call)=>{listeners[event]=call;return {remove:jest.fn()}},setTilt:jest.fn(value=>{tilt=value;listeners.tilt_changed?.()}),setHeading:jest.fn()};
  try{act(()=>root.render(<MapPerspectiveControl/>));check(host,mockMap);}
  finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
};
test('raster cannot advertise 3D',()=>mounted('RASTER',host=>expect(host.querySelector('button')).toBeNull()));
test('vector perspective responds to actual tilt and can return to north-up top-down',()=>mounted('VECTOR',(host,map)=>{
  const button=host.querySelector('button');
  expect(button.getAttribute('aria-pressed')).toBe('false');
  act(()=>button.click());expect(map.setTilt).toHaveBeenCalledWith(45);expect(button.getAttribute('aria-pressed')).toBe('true');
  act(()=>button.click());expect(map.setTilt).toHaveBeenCalledWith(0);expect(map.setHeading).toHaveBeenCalledWith(0);expect(button.getAttribute('aria-pressed')).toBe('false');
}));
