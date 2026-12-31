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
 const f=getRideMetrics({...r,hospital_id:'h'},{...ctx,hospitals:[{id:'h',name:'Northside Hospital'}]},now);expect(f.leg).toBe('To Northside Hospital');expect(f.elapsed).toBe(125000);expect(f.arrival).toBeNull();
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

test('missing road estimates preserve all three metric slots',()=>{
 jest.useFakeTimers().setSystemTime(now);globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host);
 try{act(()=>root.render(<MapRideMetricsProvider routes={[route]} request={request} provider="leaflet"><MapRideMetricsIsland/></MapRideMetricsProvider>));
 expect(host.querySelector('[data-ride-status-only]')).not.toBeNull();expect(host.querySelector('[data-ride-metric=eta] strong').textContent).toBe('—');
 expect(host.textContent).toContain('Awaiting route');
 act(()=>root.render(<MapRideMetricsProvider routes={[route]} request={{...request,status:'arrived'}} provider="leaflet"><MapRideMetricsIsland/></MapRideMetricsProvider>));
 expect(host.textContent).toContain('At pickup');expect(host.querySelectorAll('[data-ride-metric]')).toHaveLength(3);}
 finally{act(()=>root.unmount());jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('compact Driver island prioritizes the leg without estimates and retains credible metrics when supplied',()=>{
 jest.useFakeTimers().setSystemTime(now);globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host);
 let report;function Reporter(){report=useMapRideMetricReporter();return null;}
 const drive={...request,responder_location:null};
 const render=(provider,compactDriverFallback)=>root.render(<MapRideMetricsProvider routes={[route]} request={drive} provider={provider} demo><Reporter/><MapRideMetricsIsland compactDriverFallback={compactDriverFallback}/></MapRideMetricsProvider>);
 try{
  act(()=>render('leaflet',true));
  const strip=host.querySelector('[data-map-driver-compact-tracking]');
  expect(strip.querySelector('.map-ride-identity').textContent).toBe('To patient');
  expect(strip.querySelector('[data-ride-signal]').textContent).toBe('No signal');
  expect(strip.querySelector('.map-ride-caption > span').textContent).toBe('Road estimate unavailable');
  expect(strip.querySelectorAll('[data-ride-metric]')).toHaveLength(0);
  expect(strip.textContent).not.toContain('Awaiting route');
  act(()=>render('leaflet',false));expect(host.querySelector('[data-map-driver-compact-tracking]')).toBeNull();
  act(()=>render('google',true));act(()=>report(route.id,metric));
  expect(host.querySelector('[data-map-driver-compact-tracking]')).toBeNull();
  expect(host.querySelector('.map-ride-values').textContent).toContain('2.1 km');
  expect(host.textContent).toContain('Demo road estimate');
 } finally {act(()=>root.unmount());jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
test('demo playback is separate from its tracker, with no fictional signal estimates',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host);
 const toggle=jest.fn(),reset=jest.fn();
 const render=(frame,playing=false)=>root.render(<MapRideMetricsProvider replay={{frame,playing,toggle,reset}}><MapRideMetricsIsland/></MapRideMetricsProvider>);
 try{
  act(()=>render(null));
  expect(host.querySelector('.map-demo-readout button')).toBeNull();
  expect(host.querySelector('[aria-label="Demo playback"]').textContent).not.toContain('Simulated');
  expect(host.querySelector('[aria-label="Simulated ride tracking"]')).not.toBeNull();
  expect(host.textContent).not.toContain('Practice ride');
  expect(host.textContent).not.toContain('From pickup. Record unchanged.');
  expect(host.querySelector('.map-ride-values').textContent).toBe('ETA—Distance—Elapsed0 min');
  expect(host.querySelector('[aria-label="Play simulation"]').textContent).toBe('');
  act(()=>host.querySelector('[aria-label="Play simulation"]').click());expect(toggle).toHaveBeenCalledTimes(1);
  act(()=>render({signal:'Signal delayed',delayed:true,minutesRemaining:null,distanceRemaining:null,elapsedMinutes:3},true));
  expect(host.querySelector('.map-ride-values').textContent).toBe('ETA—Distance—Elapsed3 min');
  expect(host.textContent).toContain('Signal delayed');
  expect(host.querySelector('[aria-label="Pause simulation"]').textContent).toBe('');
  act(()=>host.querySelector('[aria-label="Pause simulation"]').click());expect(toggle).toHaveBeenCalledTimes(2);
  act(()=>host.querySelector('[aria-label="Reset simulation"]').click());expect(reset).toHaveBeenCalledTimes(1);
  act(()=>render({signal:'Practice route complete',arrived:true,minutesRemaining:0,distanceRemaining:0,elapsedMinutes:8}));
  expect(host.querySelector('[aria-label="Replay simulation"]')).not.toBeNull();
  expect(host.querySelector('.map-ride-values').textContent).toContain('0 min');
 } finally {act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('the previous assignment cannot supply metrics at identical endpoints',()=>{
  const reassigned={...ctx,routes:[{...route,scope:'new'}],byId:{[route.id]:{...metric,scope:'old'}}};
  expect(getRideMetrics(request,reassigned,now).estimate).toBe(false);
});

test('dates the last calculation and suppresses an ambiguous moving countdown',()=>{
  const path=[{lat:6.5,lng:3.4},{lat:6.51,lng:3.4},{lat:6.52,lng:3.42}];
  const moving=(lng=3.4,age=15000,accuracy=10,destination=positions[1])=>{
    const at=now+age;
    const r={...request,responder_location:{type:'Point',coordinates:[lng,6.501]},
      responder_location_received_at:new Date(at-500).toISOString()};
    return getRideMetrics(r,{...ctx,routes:[{...route,accuracy,positions:[[6.501,lng],destination]}],
      byId:{[route.id]:{...metric,path}}},at);
  };
  expect(moving()).toMatchObject({arrival:now+359000,distance:2100,duration:344000,calculatedSecondsAgo:16});
  expect(moving(3.401).estimate).toBe(false);
  expect(moving(3.4,31000)).toMatchObject({duration:null,distance:2100,calculatedSecondsAgo:32});
  expect(moving(3.4,43000).estimate).toBe(false);
  expect(moving(3.40018)).toMatchObject({duration:null,distance:2100,calculatedSecondsAgo:16});
  expect(moving(3.4,15000,90).estimate).toBe(false);
  expect(moving(3.4,15000,10,[6.52001,3.42]).estimate).toBe(false);
});
