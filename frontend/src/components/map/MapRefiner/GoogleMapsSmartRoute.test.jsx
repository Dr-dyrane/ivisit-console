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
   await act(async()=>jest.advanceTimersByTime(30000));
   expect(lastPath()).toEqual(road);expect(report).toHaveBeenLastCalledWith('stale-road');
 });
 it('does not paint a previous destination after changing the leg',async()=>{
   let resolve;
   compute.mockImplementationOnce(()=>new Promise(r=>{resolve=r;})).mockResolvedValueOnce({routes:[{path:[start,{lat:6.515,lng:3.4},{lat:6.53,lng:3.42}]}]});
   await act(async()=>render(root,report));
   await act(async()=>render(root,report,start,{lat:6.53,lng:3.42}));
   await act(async()=>resolve({routes:[{path:road}]}));
   expect(compute).toHaveBeenCalledTimes(1);
   await tick(5000);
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
   await act(async()=>jest.advanceTimersByTime(30000));
   expect(metrics).toHaveBeenLastCalledWith(null);
 });
 it('keeps historical connections direct and makes no route provider call',async()=>{
   await act(async()=>render(root,report,start,end,false));
   expect(lastPath()).toEqual([start,end]);expect(compute).not.toHaveBeenCalled();
 });
 const tick=ms=>act(async()=>{jest.advanceTimersByTime(ms);});
 const move=(origin=start,destination=end,props={})=>act(async()=>{
   root.render(<GoogleMapsSmartRoute start={origin} end={destination} options={{strokeOpacity:1}}
     onRouteState={report} {...props}/>);
 });
 const respond=()=>compute.mockImplementation(async({origin,destination})=>({
   routes:[{path:[origin,destination],durationMillis:60000,distanceMeters:900}],
 }));
 it('limits a 20 minute, 5 second on-road replay to 40 requests including the initial solve',async()=>{
   respond();
   const destination={lat:6.7,lng:3.4};
   for(let step=0;step<240;step++){
     if(step) await tick(5000);
     await move({lat:6.5+step*0.00045,lng:3.4},destination);
   }
   await tick(4999);
   expect(compute).toHaveBeenCalledTimes(40);
 });
 it('does not poll a stationary preview or reroute for GPS drift',async()=>{
   respond();
   await move();
   await move({lat:6.50006,lng:3.4});
   await tick(1200000);
   expect(compute).toHaveBeenCalledTimes(1);
 });
 it('refreshes traffic only with an unexpired live signal for a stationary active leg',async()=>{
   respond();
   await move(start,end,{liveUntil:Date.now()+95000});
   await tick(89000);
   expect(compute).toHaveBeenCalledTimes(1);
   await tick(1000);
   expect(compute).toHaveBeenCalledTimes(2);
   await tick(120000);
   expect(compute).toHaveBeenCalledTimes(2);
 });
 it('requires two distinct off-road samples and ignores poor accuracy for early rerouting',async()=>{
   respond();
   await move();
   await move({lat:6.5,lng:3.402},{...end},{accuracy:100});
   await move({lat:6.5,lng:3.403});
   await tick(11000);
   expect(compute).toHaveBeenCalledTimes(1);
   await move({lat:6.5,lng:3.404});
   expect(compute).toHaveBeenCalledTimes(2);
 });
 it('clears old geometry immediately and coalesces small pickup changes to the latest exact point',async()=>{
   respond();
   await move();
   const corrected={lat:6.52009,lng:3.42};
   await move(start,{...end,lat:6.52005});
   await move(start,corrected);
   expect(lastPath()).toEqual([start,corrected]);
   expect(report).toHaveBeenLastCalledWith('preview');
   await tick(14000);
   expect(compute).toHaveBeenCalledTimes(1);
   await tick(1000);
   expect(compute.mock.calls[1][0].destination).toEqual(corrected);
 });
 it('does not leave a reverted correction stuck on a direct connection',async()=>{
   respond();
   await move();
   await move(start,{...end,lat:6.52005});
   await move();
   await tick(15000);
   expect(report).toHaveBeenLastCalledWith('road');
   expect(compute).toHaveBeenCalledTimes(2);
 });
 it('does not fan out during an in-flight request or accept a timed-out result',async()=>{
   let resolve;
   respond().mockImplementationOnce(()=>new Promise(done=>{resolve=done;}));
   await move();
   await move({lat:6.503,lng:3.4});
   await tick(12000);
   await act(async()=>resolve({routes:[{path:road}]}));
   expect(report).toHaveBeenLastCalledWith('preview');
   await tick(14000);
   expect(compute).toHaveBeenCalledTimes(1);
   await tick(1000);
   expect(compute).toHaveBeenCalledTimes(2);
   expect(compute.mock.calls[1][0].origin.lat).toBe(6.503);
 });
 it('bounds provider retries and rejects malformed road segments',async()=>{
   compute.mockResolvedValue({routes:[{path:[start,{lat:91,lng:3.4},end]}]});
   await move();
   await tick(15000);
   await tick(30000);
   await tick(120000);
   expect(compute).toHaveBeenCalledTimes(3);
   expect(report).toHaveBeenLastCalledWith('preview');
 });
 it('does not request an invalid or hidden leg and resumes once using the latest fix',async()=>{
   respond();
   await move({lat:null,lng:3.4});
   await move({lat:6.5,lng:181});
   const hidden=jest.spyOn(document,'hidden','get').mockReturnValue(true);
   try {
     await move();
     await move({lat:6.502,lng:3.4});
     await tick(90000);
     expect(compute).not.toHaveBeenCalled();
     hidden.mockReturnValue(false);
     await act(async()=>{document.dispatchEvent(new Event('visibilitychange'));});
     expect(compute).toHaveBeenCalledTimes(1);
     expect(compute.mock.calls[0][0].origin.lat).toBe(6.502);
   } finally {hidden.mockRestore();}
 });
 it('rejects a previous assignment response even at the same pickup',async()=>{
   let resolve;
   respond().mockImplementationOnce(()=>new Promise(done=>{resolve=done;}));
   await move(start,end,{key:'a'});
   await move(start,end,{key:'b'});
   await act(async()=>resolve({routes:[{path:road}]}));
   expect(lastPath()).toEqual([start,end]);
   expect(compute).toHaveBeenCalledTimes(2);
 });
 it('uses geometry only for planned routes and obtains new traffic data on activation',async()=>{
   respond();
   const metrics=jest.fn();
   await move(start,end,{onMetrics:metrics,trafficAware:false});
   expect(compute.mock.calls[0][0]).toMatchObject({fields:['path'],routingPreference:'TRAFFIC_UNAWARE'});
   expect(report).toHaveBeenLastCalledWith('road');
   expect(metrics).toHaveBeenLastCalledWith(null);
   await move(start,end,{onMetrics:metrics,trafficAware:true});
   expect(compute.mock.calls[1][0]).toMatchObject({fields:['path','durationMillis','distanceMeters'],routingPreference:'TRAFFIC_AWARE'});
   expect(metrics).toHaveBeenLastCalledWith(expect.objectContaining({durationMillis:60000}));
 });
 it('coalesces large destination edits even while the previous request is pending',async()=>{
   let release;
   respond().mockImplementationOnce(()=>new Promise(done=>{release=done;}));
   await move();
   for(let step=1;step<=80;step++){
     await tick(100);
     await move(start,{lat:end.lat+step*0.0003,lng:end.lng});
   }
   const latest={lat:end.lat+80*0.0003,lng:end.lng};
   expect(compute).toHaveBeenCalledTimes(1);
   await act(async()=>release({routes:[{path:road}]}));
   expect(lastPath()).toEqual([start,latest]);
   await tick(1000);
   expect(compute).toHaveBeenCalledTimes(2);
   expect(compute.mock.calls[1][0].destination).toEqual(latest);
 });
 it('waits for a renewed lease at the same coordinates before solving after resume',async()=>{
   respond();
   await move(start,end,{liveUntil:Date.now()-1000});
   await tick(90000);
   expect(compute).not.toHaveBeenCalled();
   await move(start,end,{liveUntil:Date.now()+45000});
   expect(compute).toHaveBeenCalledTimes(1);
 });
});
