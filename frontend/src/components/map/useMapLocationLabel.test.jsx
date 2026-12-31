import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useMapLocationLabel} from './useMapLocationLabel';
import {useOperatorLocation} from './useOperatorLocation';

const live={demo:false,operatorStatus:'available',operatorLocation:{lat:10.12341,lng:20.56781}};
const response=address=>({ok:true,json:async()=>({status:'OK',results:[{formatted_address:address}]})});
const fixture=()=>{
 const node=document.createElement('div'),root=createRoot(node);
 function Label(props){return <span>{useMapLocationLabel(props)}</span>;}
 return {node,render:async props=>await act(async()=>root.render(<Label {...props}/>)),close:()=>act(()=>root.unmount())};
};
let originalFetch,originalKey;
beforeEach(()=>{global.IS_REACT_ACT_ENVIRONMENT=true;originalFetch=global.fetch;originalKey=process.env.REACT_APP_GOOGLE_MAPS_API_KEY;process.env.REACT_APP_GOOGLE_MAPS_API_KEY='test-public';global.fetch=jest.fn();});
afterEach(()=>{global.fetch=originalFetch;if(originalKey===undefined)delete process.env.REACT_APP_GOOGLE_MAPS_API_KEY;else process.env.REACT_APP_GOOGLE_MAPS_API_KEY=originalKey;delete global.IS_REACT_ACT_ENVIRONMENT;});

test('permission-authorized operator coordinates give the exact App-style abbreviated address once, never a generic device label',async()=>{
 global.fetch.mockResolvedValue(response('123 Main Street, Example City, Example State'));
 const f=fixture();try{
  await f.render(live);expect(f.node.textContent).toBe('123 Main Street');
  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(global.fetch.mock.calls[0][0]).toContain('latlng=10.1234,20.5678');
  // Repeated rendering/hovering or moving camera center never makes another lookup.
  await f.render({...live,operatorLocation:{...live.operatorLocation},mapCenter:{lat:70,lng:-100}});
  expect(global.fetch).toHaveBeenCalledTimes(1);expect(f.node.textContent).toBe('123 Main Street');
 }finally{f.close();}
});

test('demo, private demo and a verified manual pin never geocode operator or pin coordinates',async()=>{
 const f=fixture();try{
  const coordinates={lat:11.1111,lng:22.2222};
  await f.render({...live,operatorLocation:coordinates,demo:true});expect(f.node.textContent).toBe('Demo area');
  await f.render({...live,enabled:false,operatorLocation:coordinates});expect(f.node.textContent).toBe('Set location');
  await f.render({...live,operatorLocation:coordinates,manualPin:{point:{lat:1,lng:2},address:'Verified Avenue, Town'}});expect(f.node.textContent).toBe('Verified Avenue');
  await f.render({...live,operatorLocation:coordinates,manualPin:{point:{lat:1,lng:2}}});expect(f.node.textContent).toBe('Pinned location');
  expect(global.fetch).not.toHaveBeenCalled();
 }finally{f.close();}
});

test('no permission, missing or failed location gets truthful fallback, not a reverse geocode of panned center',async()=>{
 const f=fixture();try{
  const coordinates={lat:12.1111,lng:23.2222};
  await f.render({...live,operatorLocation:coordinates,operatorStatus:'denied'});expect(f.node.textContent).toBe('Location access denied');
  await f.render({...live,operatorLocation:null,mapCenter:coordinates});expect(f.node.textContent).toBe('Set location');
  await f.render({...live,operatorStatus:'locating',operatorLocation:null});expect(f.node.textContent).toBe('Finding location…');
  expect(global.fetch).not.toHaveBeenCalled();
  global.fetch.mockResolvedValue({ok:false});
  await f.render({...live,operatorLocation:coordinates});expect(f.node.textContent).toBe('Current location');
  expect(global.fetch).toHaveBeenCalledTimes(2); // existing Google → OSM provider fallback
 }finally{f.close();}
});

test('late geocode cannot overwrite a newer pin, new coordinate, denial or Demo',async()=>{
 let resolve;
 global.fetch.mockImplementationOnce(()=>new Promise(r=>{resolve=r;})).mockResolvedValue(response('New Road, New Town'));
 const f=fixture();try{
  await f.render({...live,operatorLocation:{lat:13.1111,lng:24.2222}});
  expect(f.node.textContent).toBe('Finding location…');
  await f.render({...live,operatorLocation:{lat:14.1111,lng:25.2222}});expect(f.node.textContent).toBe('New Road');
  await act(async()=>resolve(response('Old Road, Old Town')));expect(f.node.textContent).toBe('New Road');
  await f.render({...live,operatorLocation:{lat:14.1111,lng:25.2222},operatorStatus:'denied'});expect(f.node.textContent).toBe('Location access denied');
  await f.render({...live,demo:true,operatorLocation:{lat:14.1111,lng:25.2222}});expect(f.node.textContent).toBe('Demo area');
  expect(global.fetch).toHaveBeenCalledTimes(2);
 }finally{f.close();}
});

test('OSM fallback uses house plus street, not a generic label',async()=>{
 global.fetch.mockResolvedValueOnce({ok:false}).mockResolvedValueOnce({ok:true,json:async()=>({display_name:'7 Green Lane, Small Town',address:{house_number:'7',road:'Green Lane',town:'Small Town'}})});
 const f=fixture();try{await f.render({...live,operatorLocation:{lat:15.1111,lng:26.2222}});expect(f.node.textContent).toBe('7 Green Lane');}finally{f.close();}
});

test('mode changes hide previous authorized coordinates synchronously and ignore in-flight GPS callbacks',async()=>{
 const original=Object.getOwnPropertyDescriptor(navigator,'geolocation'),callbacks=[];
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:jest.fn(success=>callbacks.push(success))}});
 const node=document.createElement('div'),root=createRoot(node);let current;const renders=[];
 function Harness({demo}){current=useOperatorLocation({autoRequest:!demo});renders.push([demo,current.coordinates,current.status]);return null;}
 try{
  await act(async()=>root.render(<Harness demo={false}/>));expect(callbacks).toHaveLength(1);
  await act(async()=>callbacks[0]({coords:{latitude:52,longitude:20}}));expect(current.coordinates.lat).toBe(52);
  await act(async()=>root.render(<Harness demo/>));expect(current.coordinates).toBeNull();expect(renders.filter(r=>r[0]).every(r=>!r[1])).toBe(true);
  await act(async()=>{current.requestLocation();});expect(callbacks).toHaveLength(2);
  await act(async()=>root.render(<Harness demo={false}/>));expect(current.coordinates).toBeNull();expect(callbacks).toHaveLength(3);
  await act(async()=>callbacks[1]({coords:{latitude:99,longitude:20}}));expect(current.coordinates).toBeNull();
  await act(async()=>callbacks[2]({coords:{latitude:53,longitude:21}}));expect(current.coordinates.lat).toBe(53);
 }finally{act(()=>root.unmount());if(original)Object.defineProperty(navigator,'geolocation',original);else delete navigator.geolocation;}
});
