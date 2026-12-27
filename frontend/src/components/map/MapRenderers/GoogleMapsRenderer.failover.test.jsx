import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {GoogleMapsRenderer} from './GoogleMapsRenderer';

jest.mock('./google-maps/presentation',()=>({GOOGLE_MAPS_API_KEY:'test-public-client-key',GOOGLE_MAP_ID:null,LAGOS_CENTER:{lat:6.5,lng:3.4},getRouteStrokeOptions:()=>({})}));
jest.mock('@vis.gl/react-google-maps',()=>({
  APIProvider:({onError,children})=><div><button onClick={()=>onError(new Error('load failed'))}>Fail provider</button>{children}</div>,
  Map:({onTilesLoaded,children})=><div><button onClick={onTilesLoaded}>Load tiles</button>{children}</div>,
}));
jest.mock('./google-maps/MapPerspectiveControl',()=>({MapPerspectiveControl:()=>null}));
jest.mock('../MapRefiner/GoogleMapsRefiner',()=>({GoogleMapsMapRefiner:()=>null}));
jest.mock('../MapRefiner/GoogleMapsSmartRoute',()=>({GoogleMapsSmartRoute:()=>null}));
jest.mock('./google-maps/GoogleMapMarkerLayers',()=>({AmbulanceMarkerLayer:()=>null,EmergencyMarkerLayer:()=>null,HospitalMarkerLayer:()=>null,UserLocationMarker:()=>null}));

describe('Google geographic provider readiness',()=>{
  let host,root,unavailable;
  beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;jest.useFakeTimers();host=document.createElement('div');document.body.append(host);root=createRoot(host);unavailable=jest.fn();act(()=>root.render(<GoogleMapsRenderer theme="dark" activeRoutes={[]} showLayers={{}} onUnavailable={unavailable}/>));});
  afterEach(()=>{act(()=>root.unmount());host.remove();jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
  test('SDK error hands off once, including repeated failures and timeout',()=>{act(()=>host.querySelector('button').click());act(()=>host.querySelector('button').click());act(()=>jest.advanceTimersByTime(12000));expect(unavailable).toHaveBeenCalledTimes(1);});
  test('silent tile failure hands off after a bounded wait',()=>{act(()=>jest.advanceTimersByTime(11999));expect(unavailable).not.toHaveBeenCalled();act(()=>jest.advanceTimersByTime(1));expect(unavailable).toHaveBeenCalledTimes(1);});
  test('real tile readiness prevents timeout failover',()=>{act(()=>host.querySelectorAll('button')[1].click());act(()=>jest.advanceTimersByTime(15000));expect(unavailable).not.toHaveBeenCalled();expect(host.querySelector('[data-google-basemap]').dataset.googleBasemap).toBe('ready');});
});
