import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {GoogleMapsSmartRoute} from './GoogleMapsSmartRoute';
const mockMap={};
jest.mock('@vis.gl/react-google-maps',()=>({useMap:()=>mockMap}));
jest.mock('../MapRenderers/google-maps/presentation',()=>({getRouteStrokeOptions:()=>({strokeOpacity:0})}));
const start={lat:6.5,lng:3.4}, end={lat:6.52,lng:3.42};
const road=[start,{lat:6.51,lng:3.4},end];
describe('road geometry continuity',()=>{
 let host,root,polyline,compute,report;
 beforeEach(()=>{
   globalThis.IS_REACT_ACT_ENVIRONMENT=true;jest.useFakeTimers();
   host=document.createElement('div');document.body.append(host);root=createRoot(host);
   compute=jest.fn();report=jest.fn();
   polyline={setMap:jest.fn(),setOptions:jest.fn()};
   window.google={maps:{Polyline:jest.fn(()=>polyline),importLibrary:jest.fn(async()=>({Route:{computeRoutes:compute}}))}};
 });
 afterEach(()=>{act(()=>root.unmount());host.remove();jest.useRealTimers();delete window.google;delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
 const render=(root,report,origin=start,destination=end,routable=true)=>root.render(<GoogleMapsSmartRoute start={origin} end={destination} routable={routable} options={{strokeOpacity:1}} previewOptions={{strokeOpacity:0}} onRouteState={report}/>);
 const lastPath=()=>polyline.setOptions.mock.calls.map(([options])=>options.path).filter(Boolean).pop();
 it('keeps real geometry while telemetry advances and accepts the refreshed result',async()=>{
   let resolve;
   compute.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
   await act(async()=>render(root,report));
   await act(async()=>render(root,report,{lat:6.5001,lng:3.4}));
   await act(async()=>resolve({routes:[{path:road}]}));
   expect(lastPath()).toEqual(road);expect(report).toHaveBeenLastCalledWith('road');
   await act(async()=>render(root,report,{lat:6.501,lng:3.4}));
   expect(lastPath()).toEqual(road);
   compute.mockResolvedValueOnce({routes:[]});
   await act(async()=>jest.advanceTimersByTime(5000));
   expect(lastPath()).toEqual(road);expect(report).toHaveBeenLastCalledWith('stale-road');
 });
 it('does not paint a previous destination after changing the leg',async()=>{
   let resolve;
   compute.mockImplementationOnce(()=>new Promise(r=>{resolve=r;})).mockResolvedValueOnce({routes:[{path:[start,{lat:6.515,lng:3.4},{lat:6.53,lng:3.42}]}]});
   await act(async()=>render(root,report));
   await act(async()=>render(root,report,start,{lat:6.53,lng:3.42}));
   await act(async()=>resolve({routes:[{path:road}]}));
   expect(lastPath().at(-1)).toEqual({lat:6.53,lng:3.42});
   expect(compute).toHaveBeenCalledTimes(2);
 });
 it('reports provider distance and traffic duration through the same route request, clearing on fallback',async()=>{
   const metrics=jest.fn();
   compute.mockResolvedValueOnce({routes:[{path:road,durationMillis:360000,distanceMeters:2100}]});
   const paint=(origin=start)=>root.render(<GoogleMapsSmartRoute start={origin} end={end} options={{strokeOpacity:1}} onMetrics={metrics}/>);
   await act(async()=>paint());
   expect(compute.mock.calls[0][0].fields).toEqual(['path','durationMillis','distanceMeters']);
   expect(metrics).toHaveBeenLastCalledWith(expect.objectContaining({durationMillis:360000,distanceMeters:2100,origin:[6.5,3.4],destination:[6.52,3.42]}));
   compute.mockResolvedValueOnce({routes:[]});
   await act(async()=>paint({lat:6.501,lng:3.4}));
   await act(async()=>jest.advanceTimersByTime(5000));
   expect(metrics).toHaveBeenLastCalledWith(null);
 });
 it('keeps historical connections direct and makes no route provider call',async()=>{
   await act(async()=>render(root,report,start,end,false));
   expect(lastPath()).toEqual([start,end]);expect(compute).not.toHaveBeenCalled();
 });
});
