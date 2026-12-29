import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {GoogleMapsRenderer} from './GoogleMapsRenderer';

jest.mock('./google-maps/presentation',()=>({GOOGLE_MAPS_API_KEY:'test-public-client-key',GOOGLE_MAP_ID:null,LAGOS_CENTER:{lat:6.5,lng:3.4},getRouteStrokeOptions:()=>({})}));
let mockStatus='LOADING';
jest.mock('@vis.gl/react-google-maps',()=>({
  APILoadingStatus:{AUTH_FAILURE:'AUTH_FAILURE',FAILED:'FAILED'},
  useApiLoadingStatus:()=>mockStatus,
  APIProvider:({onError,children})=><div><button onClick={()=>onError(new Error('load failed'))}>Fail provider</button>{children}</div>,
  Map:({onTilesLoaded,children})=><div><button onClick={onTilesLoaded}>Load tiles</button>{children}</div>,
}));
jest.mock('./google-maps/MapPerspectiveControl',()=>({MapPerspectiveControl:()=>null}));
jest.mock('../MapRefiner/GoogleMapsRefiner',()=>({GoogleMapsMapRefiner:()=>null}));
jest.mock('../MapRefiner/GoogleMapsSmartRoute',()=>({GoogleMapsSmartRoute:()=>null}));
jest.mock('./google-maps/GoogleMapMarkerLayers',()=>({AmbulanceMarkerLayer:()=>null,EmergencyMarkerLayer:()=>null,HospitalMarkerLayer:()=>null,UserLocationMarker:()=>null}));

describe('Google geographic provider readiness',()=>{
  let host,root,unavailable;
  beforeEach(()=>{mockStatus='LOADING';globalThis.IS_REACT_ACT_ENVIRONMENT=true;jest.useFakeTimers();host=document.createElement('div');document.body.append(host);root=createRoot(host);unavailable=jest.fn();act(()=>root.render(<GoogleMapsRenderer theme="dark" activeRoutes={[]} showLayers={{}} onUnavailable={unavailable}/>));});
  afterEach(()=>{act(()=>root.unmount());host.remove();jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
  test('SDK error hands off once, including repeated failures and timeout',()=>{act(()=>host.querySelector('button').click());act(()=>host.querySelector('button').click());act(()=>jest.advanceTimersByTime(12000));expect(unavailable).toHaveBeenCalledTimes(1);});
  test('silent tile failure hands off after a bounded wait',()=>{act(()=>jest.advanceTimersByTime(11999));expect(unavailable).not.toHaveBeenCalled();act(()=>jest.advanceTimersByTime(1));expect(unavailable).toHaveBeenCalledTimes(1);});
  test('slow mobile load receives a longer foreground window',()=>{
    const original=window.matchMedia;window.matchMedia=()=>({matches:true});
    try{
      act(()=>root.unmount());root=createRoot(host);
      act(()=>root.render(<GoogleMapsRenderer theme="dark" activeRoutes={[]} showLayers={{}} onUnavailable={unavailable}/>));
      act(()=>jest.advanceTimersByTime(12000));expect(unavailable).not.toHaveBeenCalled();
      act(()=>jest.advanceTimersByTime(8000));expect(unavailable).toHaveBeenCalledTimes(1);
    }finally{window.matchMedia=original;}
  });
  test('backgrounded PWA does not fall back until a foreground load window expires',()=>{
    const original=Object.getOwnPropertyDescriptor(document,'visibilityState');
    try{
      Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
      act(()=>document.dispatchEvent(new Event('visibilitychange')));
      act(()=>jest.advanceTimersByTime(60000));expect(unavailable).not.toHaveBeenCalled();
      Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
      act(()=>document.dispatchEvent(new Event('visibilitychange')));
      act(()=>jest.advanceTimersByTime(12000));expect(unavailable).toHaveBeenCalledTimes(1);
    }finally{if(original)Object.defineProperty(document,'visibilityState',original);else delete document.visibilityState;}
  });
  test('authorization failure immediately removes the SDK map even after tiles were ready',()=>{
    act(()=>host.querySelectorAll('button')[1].click());
    mockStatus='AUTH_FAILURE';
    act(()=>root.render(<GoogleMapsRenderer theme="dark" activeRoutes={[]} showLayers={{}} onUnavailable={unavailable}/>));
    expect(unavailable).toHaveBeenCalledTimes(1);
    expect(host.textContent).not.toContain('Load tiles');
  });
  test('cached authorization failure on a new renderer does not mount SDK map',()=>{
    act(()=>root.unmount());root=createRoot(host);mockStatus='AUTH_FAILURE';
    act(()=>root.render(<GoogleMapsRenderer theme="dark" activeRoutes={[]} showLayers={{}} onUnavailable={unavailable}/>));
    expect(unavailable).toHaveBeenCalledTimes(1);expect(host.textContent).not.toContain('Load tiles');
  });
  test('real tile readiness prevents timeout failover',()=>{act(()=>host.querySelectorAll('button')[1].click());act(()=>jest.advanceTimersByTime(15000));expect(unavailable).not.toHaveBeenCalled();expect(host.querySelector('[data-google-basemap]').dataset.googleBasemap).toBe('ready');});
});
