import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {getRideMetrics,MapRideMetricsProvider,MapRideMetrics,MapRideMetricsIsland,useMapRideMetricReporter} from './MapRideMetrics';
const now=Date.parse('2026-12-27T22:00:00Z');
const request={id:'r',status:'accepted',service_type:'ambulance',ambulance_id:'a',responder_location:{type:'Point',coordinates:[3.4,6.5]},responder_location_received_at:new Date(now-1000).toISOString()};
const positions=[[6.5,3.4],[6.52,3.42]];
const route={id:'route-amb-r',kind:'pickup',state:'active',routable:true,positions};
const metric={durationMillis:360000,distanceMeters:2100,calculatedAt:now-1000,origin:positions[0],destination:positions[1]};
const ctx={provider:'google',routes:[route],byId:{[route.id]:metric}};
test('arrival and route metrics are supplied by the current exact road leg',()=>{
 const f=getRideMetrics(request,ctx,now);expect(f.tracking.state).toBe('live');expect(f.duration).toBe(359000);expect(f.distance).toBe(2100);expect(f.arrival).toBe(now+359000);expect(f.elapsed).toBeNull();
});
test('OSM fallback, missing signal, wrong destination, expired estimate and wrong request never invent an ETA',()=>{
 for(const [r,c,t] of [[request,{...ctx,provider:'leaflet'},now],[{...request,responder_location:null},ctx,now],[request,{...ctx,routes:[{...route,positions:[positions[0],[6.6,3.5]]}]},now],[request,ctx,now+121000],[{...request,id:'other'},ctx,now]]) expect(getRideMetrics(r,c,t).arrival).toBeNull();
});
test('App-style countdown is anchored to the latest route and does not change reported distance',()=>{
 const f=getRideMetrics(request,ctx,now+10000);expect(f.duration).toBe(349000);expect(f.distance).toBe(2100);expect(f.arrival).toBe(now+359000);
 expect(getRideMetrics(request,{...ctx,byId:{[route.id]:{...metric,durationMillis:500}}},now).arrival).toBeNull();
});
test('confirmed pickup changes the leg and elapsed time is anchored to the actual acknowledgement',()=>{
 const r={...request,status:'arrived',patient_acknowledged_arrival_at:new Date(now-125000).toISOString()};
 const f=getRideMetrics(r,ctx,now);expect(f.leg).toBe('To facility');expect(f.elapsed).toBe(125000);expect(f.arrival).toBeNull();
 expect(getRideMetrics({...r,patient_acknowledged_arrival_at:null},ctx,now).leg).toBe('At pickup');
 expect(getRideMetrics({...r,status:'completed'},ctx,now)).toBeNull();
 expect(getRideMetrics({...r,service_type:'bed'},ctx,now)).toBeNull();
});
test('demo may show a clearly labeled actual road estimate, not live telemetry',()=>{
 const f=getRideMetrics({...request,responder_location:null},{...ctx,demo:true},now);
 expect(f.demoEstimate).toBe(true);expect(f.tracking.state).toBe('missing');expect(f.distance).toBe(2100);
});
test('renders the Apple-style metric strip and clears it when road provider falls back',()=>{
 jest.useFakeTimers().setSystemTime(now);globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
 let report;function Reporter(){report=useMapRideMetricReporter();return null;}
 const render=provider=>root.render(<MapRideMetricsProvider routes={[route]} request={request} provider={provider}><Reporter/><MapRideMetrics request={request}/></MapRideMetricsProvider>);
 try{act(()=>render('google'));act(()=>report(route.id,metric));expect(host.textContent).toContain('6 min');expect(host.textContent).toContain('2.1 km');expect(host.textContent).toContain('Route estimate');
 act(()=>render('leaflet'));expect(host.textContent).not.toContain('2.1 km');expect(host.textContent).toContain('Road estimate unavailable');}
 finally{act(()=>root.unmount());host.remove();jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('one route-owned island clears on private lens, request completion and scope removal',()=>{
 jest.useFakeTimers().setSystemTime(now);globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
 const render=(request,provider='leaflet')=>root.render(<MapRideMetricsProvider routes={[route]} request={request} provider={provider}><div data-app-map-sheet>Ride record</div><MapRideMetricsIsland/></MapRideMetricsProvider>);
 try{act(()=>render(request));expect(host.querySelectorAll('[data-map-ride-island]').length).toBe(1);expect(host.querySelector('[data-app-map-sheet] [data-map-ride-metrics]')).toBeNull();
 act(()=>render(request,'private'));expect(host.querySelector('[data-map-ride-island]')).toBeNull();
 act(()=>render({...request,status:'completed'}));expect(host.querySelector('[data-map-ride-island]')).toBeNull();
 act(()=>render(request));act(()=>render(null));expect(host.querySelector('[data-map-ride-island]')).toBeNull();}
 finally{act(()=>root.unmount());host.remove();jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
