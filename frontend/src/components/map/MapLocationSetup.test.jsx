import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MapFloatingControls} from './MapFloatingControls';
import {DRIVER_MAP_PIN_EVENT} from './MapRefiner/driverMapPin';

const point={lat:6.52,lng:3.36};
function fixture(role){
 const host=document.createElement('div');host.className='app-map-mobile';document.body.append(host);
 const canvas=host.appendChild(document.createElement('div'));
 const mount=host.appendChild(document.createElement('div'));
 const root=createRoot(mount),actions=[],startTracking=jest.fn(),locate=jest.fn();
 host.addEventListener(DRIVER_MAP_PIN_EVENT,event=>{
  actions.push(event.detail);
  event.detail.complete(event.detail.action==='begin'?{element:canvas,point}:point);
 });
 const render=(demo=true)=>root.render(<>
  <section aria-label="Selected ride" data-app-map-sheet data-detent="half">
    <span data-map-location-slot />
    {role==='driver'&&<button onClick={startTracking}>Share location</button>}
  </section>
  <MapFloatingControls onLocate={locate} demo={demo}/>
 </>);
 act(()=>{render();});
 act(()=>jest.advanceTimersByTime(20));
 return {host,canvas,actions,startTracking,locate,
  open:(demo=true)=>{
   act(()=>render(demo));
   act(()=>host.querySelector('[aria-label="Set manual map location"]').click());
  },
  press:(text)=>act(()=>[...host.querySelectorAll('button')].find(node=>node.textContent===text).click()),
  close:()=>{act(()=>root.unmount());host.remove();}
 };
}
beforeEach(()=>{global.IS_REACT_ACT_ENVIRONMENT=true;jest.useFakeTimers();});
afterEach(()=>{delete global.IS_REACT_ACT_ENVIRONMENT;jest.useRealTimers();});

test.each(['administrator','driver'])('%s can orient using a demo pin without granting GPS or changing the selected sheet',role=>{
 const f=fixture(role);
 try{
  const sheet=f.host.querySelector('[aria-label="Selected ride"]');
  f.open();
  expect(f.host.dataset.mapLocationSetup).toBe('open');
  expect(f.host.textContent).not.toContain('Use my location');
  f.press('Choose on map without an address');
  expect(f.canvas.querySelector('.map-location-reticle')).not.toBeNull();
  act(()=>f.host.querySelector('[aria-label="Pan map north"]').click());
  f.press('Confirm pin');
  expect(f.host.dataset.mapLocationSetup).toBeUndefined();
  expect(f.host.querySelector('[aria-label="Selected ride"]')).toBe(sheet);
  expect(sheet.dataset.detent).toBe('half');
  expect(f.host.textContent).toContain('Pinned manually · not shared as GPS');
  expect(f.actions.map(a=>a.action)).toEqual(['begin','pan-north','confirm','cancel']);
  expect(f.startTracking).not.toHaveBeenCalled();
 }finally{f.close();}
});

test('private orientation requests GPS only after explicit click and never starts driver sharing',async()=>{
 const original=Object.getOwnPropertyDescriptor(navigator,'geolocation');
 const getCurrentPosition=jest.fn(success=>success({coords:{latitude:point.lat,longitude:point.lng}}));
 Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition},configurable:true});
 const f=fixture('driver');
 try{
  f.open(false);
  expect(getCurrentPosition).not.toHaveBeenCalled();
  await act(async()=>[...f.host.querySelectorAll('button')].find(b=>b.textContent==='Use my location').click());
  expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  expect(f.actions.find(a=>a.action==='center').center).toEqual(point);
  expect(f.host.textContent).toContain('Map centered privately');
  expect(f.startTracking).not.toHaveBeenCalled();
 }finally{
  f.close();
  if(original)Object.defineProperty(navigator,'geolocation',original);
  else delete navigator.geolocation;
 }
});

test('back from pin returns to choices, then Escape restores the previously selected ride',()=>{
 const f=fixture('driver');
 try{
  f.open();f.press('Choose on map without an address');
  act(()=>f.host.querySelector('[aria-label="Back to address"]').click());
  expect(f.host.textContent).toContain('Choose on map');
  expect(f.canvas.querySelector('.map-location-reticle')).toBeNull();
  act(()=>f.host.querySelector('[data-map-location-panel] h2').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})));
  expect(f.host.querySelector('[data-map-location-panel]')).toBeNull();
  expect(f.host.querySelector('[aria-label="Selected ride"]')).not.toBeNull();
 }finally{f.close();}
});
