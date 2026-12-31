import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MapFloatingControls} from './MapFloatingControls';
import {useOperatorLocation} from './useOperatorLocation';
import {DEMO_MAP_LOCATIONS,resolveManualMapAddress,sameMapPin} from './MapLocationSearch';
import {DRIVER_MAP_PIN_EVENT} from './MapRefiner/driverMapPin';

const point={lat:6.52,lng:3.36};
function fixture(role){
 const host=document.createElement('div');host.className='app-map-mobile';document.body.append(host);
 const canvas=host.appendChild(document.createElement('div'));
 const mount=host.appendChild(document.createElement('div'));
 const root=createRoot(mount),actions=[],startTracking=jest.fn(),locate=jest.fn();let currentPoint=point;
 host.addEventListener(DRIVER_MAP_PIN_EVENT,event=>{
  actions.push(event.detail);
  const action=event.detail.action;
  if(action==='preview')currentPoint=event.detail.center;
  if(action.startsWith('pan-'))currentPoint={lat:currentPoint.lat+0.01,lng:currentPoint.lng};
  event.detail.complete(action==='begin'?{element:canvas,point:currentPoint}:action==='preview'?true:currentPoint);
 });
 const Harness=({demo})=>{
  const operator=useOperatorLocation({autoRequest:false});
  return <>
  <section aria-label="Selected ride" data-app-map-sheet data-detent="half">
    <span data-map-location-slot />
    {role==='driver'&&<button onClick={startTracking}>Share location</button>}
  </section>
  <MapFloatingControls onLocate={locate} demo={demo} operatorLocation={operator.coordinates} operatorStatus={operator.status} requestOperatorLocation={operator.requestLocation}/>
 </>;};
 const render=(demo=true)=>root.render(<Harness demo={demo}/>);
 act(()=>{render();});
 act(()=>jest.advanceTimersByTime(20));
 return {host,canvas,actions,startTracking,locate,
  open:(demo=true)=>{
   act(()=>render(demo));
   const copy=()=>host.querySelector('.map-location-chrome-copy');
   if(copy().disabled)act(()=>host.querySelector('.map-manual-location-button').click());
   act(()=>copy().click());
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
  f.press('Choose on map');
  expect(f.canvas.querySelector('.map-location-reticle [data-spatial-destination-glyph="/map"]')).not.toBeNull();
  expect(f.host.querySelector('[aria-label="Pan map north"]')).toBeNull();
  expect(f.host.querySelector('[aria-label="Adjust pin using arrow keys"]').tabIndex).toBe(0);
  act(()=>f.host.querySelector('[aria-label="Adjust pin using arrow keys"]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true,cancelable:true})));
  f.press('Use location');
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
 const originalFetch=global.fetch;
 global.fetch=jest.fn(async()=>({ok:true,json:async()=>({display_name:'Test Road, Test City',address:{road:'Test Road',city:'Test City'}})}));
 const f=fixture('driver');
 try{
  f.open(false);
  const gpsWell=f.host.querySelector('[aria-label="Use my location"] [data-map-location-action-well]');
  expect(gpsWell.className).toContain('text-cyan-700');expect(gpsWell.className).toContain('dark:text-cyan-200');
  expect(getCurrentPosition).not.toHaveBeenCalled();
  await act(async()=>[...f.host.querySelectorAll('button')].find(b=>b.textContent==='Use my location').click());
  expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  expect(f.actions.find(a=>a.action==='center').center).toEqual(point);
  expect(f.host.textContent).toContain('Map centered privately');
  expect(f.host.querySelector('.map-location-chrome-text strong').textContent).toBe('Test Road');
  expect(f.startTracking).not.toHaveBeenCalled();
 }finally{
  f.close();
  global.fetch=originalFetch;
  if(original)Object.defineProperty(navigator,'geolocation',original);
  else delete navigator.geolocation;
 }
});

test('back from pin returns to choices, then Escape restores the previously selected ride',()=>{
 const f=fixture('driver');
 try{
  f.open();f.press('Choose on map');
  act(()=>f.host.querySelector('[aria-label="Back to location options"]').click());
  expect(f.host.textContent).toContain('Choose on map');
  expect(f.canvas.querySelector('.map-location-reticle')).toBeNull();
  act(()=>f.host.querySelector('[data-map-location-panel] h2').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})));
  expect(f.host.querySelector('[data-map-location-panel]')).toBeNull();
  expect(f.host.querySelector('[aria-label="Selected ride"]')).not.toBeNull();
 }finally{f.close();}
});

function typeSearch(f,value){
 const input=f.host.querySelector('[aria-label="Search address or place"]');
 act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));});
 act(()=>jest.advanceTimersByTime(401));
}
test('location chrome teaches once and collapses without consuming permanent map space',()=>{
 const f=fixture('administrator');
 try{
  const chip=f.host.querySelector('.map-location-chrome');
  expect(chip.dataset.locationRevealed).toBe('false');
  act(()=>jest.advanceTimersByTime(1400));expect(chip.dataset.locationRevealed).toBe('true');
  act(()=>jest.advanceTimersByTime(2200));expect(chip.dataset.locationRevealed).toBe('false');
  act(()=>f.host.querySelector('.map-manual-location-button').click());
  expect(chip.dataset.locationRevealed).toBe('true');
  act(()=>jest.advanceTimersByTime(4200));expect(chip.dataset.locationRevealed).toBe('false');
 }finally{f.close();}
});
test('demo search immediately previews resolved coordinates and commits only after explicit verification',async()=>{
 const f=fixture('administrator');
 try{
  f.open();expect(f.host.querySelector('[aria-label="Search address or place"]')).not.toBeNull();
  expect(f.host.querySelector('#map-manual-address-country')).toBeNull();
  typeSearch(f,'Demo Medical');
  await act(async()=>f.press(DEMO_MAP_LOCATIONS[2].address));
  expect(f.actions.find(a=>a.action==='preview').center).toEqual(DEMO_MAP_LOCATIONS[2].point);
  expect(f.actions.some(a=>a.action==='confirm')).toBe(false);
  f.press('Use location');
  expect(f.actions.some(a=>a.action==='confirm')).toBe(true);
  expect(f.host.textContent).toContain('Map location confirmed privately');
 }finally{f.close();}
});
test('moving a searched point requires another explicit confirmation without the original address',async()=>{
 const f=fixture('driver');
 try{f.open();typeSearch(f,'Demo Medical');await act(async()=>f.press(DEMO_MAP_LOCATIONS[2].address));
 act(()=>f.host.querySelector('[aria-label="Adjust pin using arrow keys"]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true,cancelable:true})));f.press('Use location');
 expect(f.actions.some(a=>a.action==='confirm')).toBe(false);
 expect(f.host.textContent).toContain('Use this point without the searched address?');
 f.press('Use location');expect(f.host.textContent).toContain('Pinned manually · not shared as GPS');
 expect(f.startTracking).not.toHaveBeenCalled();}finally{f.close();}
});
test('manual fallback requires country-scoped provider results and rejects mismatches',async()=>{
 const draft={country:'NG',state:'Lagos',city:'Lagos',address:'Sample Avenue'};
 const geocoder={geocode:jest.fn(async()=>({results:[{formatted_address:'Sample Avenue, Lagos',geometry:{location:{lat:()=>6.52,lng:()=>3.38}},address_components:[{types:['country'],short_name:'NG'}]}, {formatted_address:'Wrong country',geometry:{location:{lat:()=>1,lng:()=>2}},address_components:[{types:['country'],short_name:'US'}]}]}))};
 expect((await resolveManualMapAddress(draft,{demo:true,geocoder})).length).toBe(2);expect(geocoder.geocode).not.toHaveBeenCalled();
 expect(await resolveManualMapAddress(draft,{demo:false,geocoder})).toEqual([{address:'Sample Avenue, Lagos',point:{lat:6.52,lng:3.38}}]);
 expect(geocoder.geocode).toHaveBeenCalledWith(expect.objectContaining({componentRestrictions:{country:'NG'}}));
 expect(sameMapPin({lat:1,lng:-180},{lat:1,lng:180})).toBe(true);
});

test('location choice rows use shared functional wells on a flat canvas with independent semantic targets',()=>{
 const f=fixture('administrator');try{f.open();const rows=[...f.host.querySelectorAll('[data-map-location-action]')];
 expect(rows.map(row=>row.getAttribute('aria-label'))).toEqual(['Choose on map','Enter manually']);
 const map=rows[0].querySelector('[data-map-location-action-well]'),manual=rows[1].querySelector('[data-map-location-action-well]');
 expect(map.className).toContain('bg-sky-500/10');expect(map.className).toContain('text-sky-700');expect(map.className).toContain('dark:text-sky-200');
 expect(manual.className).toContain('text-muted-foreground');expect(rows.every(row=>!row.disabled&&row.className.includes('min-h-[52px]'))).toBe(true);
 expect(f.host.querySelector('[data-map-location-panel] .surface-group')).toBeNull();
 }finally{f.close();}
});

test('a hidden map cannot enter pin placement or apply an invisible point',()=>{
 const f=fixture('administrator');try{f.canvas.style.visibility='hidden';f.open();f.press('Choose on map');expect(f.host.textContent).toContain('The map is still loading.');expect(f.canvas.querySelector('.map-location-reticle')).toBeNull();expect(f.actions.some(a=>a.action==='confirm')).toBe(false);}finally{f.close();}
});
