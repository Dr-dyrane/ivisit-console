import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {DEMO_RIDE_ID,getReplayEligibility,getSimulationFrame,useSimulatedRide} from './useSimulatedRide';

const hospital={id:'facility',lat:6.5244,lng:3.3792};
const unit={id:'unit'};
const request={id:DEMO_RIDE_ID,hospital_id:hospital.id,ambulance_id:unit.id,service_type:'ambulance',status:'arrived',patient_acknowledged_arrival_at:'demo'};
const input={enabled:true,blocked:false,role:'dispatcher',request,unit,hospital};

test('the replay is limited to the eligible fixture and never available to a different ride, unit, facility, stale scope, or unrelated driver',()=>{
 expect(getReplayEligibility(input)).toMatchObject({requestId:DEMO_RIDE_ID,unitId:'unit'});
 for(const override of [
   {enabled:false},{blocked:true},{role:'viewer'},{role:'driver'},
   {request:{...request,id:'other'}},{request:{...request,status:'completed'}},
   {request:{...request,patient_acknowledged_arrival_at:null}},
   {unit:{id:'other'}},{hospital:{...hospital,id:'other'}},
 ]) expect(getReplayEligibility({...input,...override})).toBeNull();
 expect(getReplayEligibility({...input,role:'driver',ownAssignment:true})).not.toBeNull();
 expect(getReplayEligibility({...input,requireMappedRoad:true})).not.toBeNull();
 expect(getReplayEligibility({...input,requireMappedRoad:true,hospital:{...hospital,lat:6.53}})).toBeNull();
});

test('the simulated route advances, withholds ETA and distance during a delay, and clears at arrival',()=>{
 const destination={lat:hospital.lat,lng:hospital.lng};
 const frame=sec=>getSimulationFrame(sec,destination);
 expect(frame(0)).toMatchObject({minutesRemaining:8,elapsedMinutes:0});
 expect(frame(0).positions.length).toBeGreaterThan(2);
 expect(frame(7).point).not.toEqual(frame(0).point);
 expect(frame(8)).toMatchObject({point:frame(7).point,minutesRemaining:null,distanceRemaining:null,signal:'Signal delayed'});
 expect(frame(12)).toMatchObject({signal:'Signal restored',elapsedMinutes:4});
 expect(frame(12).point).not.toEqual(frame(7).point);
 expect(frame(24)).toMatchObject({arrived:true,point:destination,positions:[],minutesRemaining:0,distanceRemaining:0});
});

test('play, pause, reset and scope changes do not let stale simulation state carry forward',()=>{
 jest.useFakeTimers();
 try{
   globalThis.IS_REACT_ACT_ENVIRONMENT=true;
   const node=document.createElement('div'),root=createRoot(node),result={};
   const Probe=({scope,blocked})=>{result.current=useSimulatedRide({...input,blocked},scope);return null;};
   const rerender=props=>act(()=>root.render(React.createElement(Probe,props)));
   rerender({scope:'one',blocked:false});
   expect(result.current.frame).toBeNull();
   act(()=>result.current.toggle());
   act(()=>jest.advanceTimersByTime(3000));
   expect(result.current.frame.time).toBe(3);
   act(()=>result.current.toggle());
   act(()=>jest.advanceTimersByTime(2000));
   expect(result.current.frame.time).toBe(3);
   act(()=>result.current.reset());
   expect(result.current.frame).toBeNull();
   act(()=>result.current.toggle());
   rerender({scope:'two',blocked:false});
   expect(result.current.frame).toBeNull();
   rerender({scope:'two',blocked:true});
   expect(result.current).toBeNull();
   act(()=>root.unmount());
 }finally{jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
