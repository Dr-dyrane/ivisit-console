import React,{act,Suspense,lazy} from 'react';
import {createRoot} from 'react-dom/client';
import {RouteLoadingState} from './RouteLoadingState';
import {isMapLoadingPath,MapLoadingState} from '../components/map/MapLoadingState';

let host,root;
beforeEach(()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  host=document.createElement('div');document.body.append(host);
  root=createRoot(host);
});
afterEach(async()=>{
  await act(async()=>root.unmount());host.remove();
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
test.each([
  ['/map',true],['/map/',true],['/',false],['/emergencies',false],
  ['/hospitals',false],['/map-other',false],['/map/unknown',false],
])('suspended synthetic route %s selects accessible fallback, then clears it on resolution',async(path,map)=>{
  let resolve;
  const pending=new Promise(r=>resolve=r);
  const DeferredRoute=lazy(()=>pending);
  expect(isMapLoadingPath(path)).toBe(map);
  await act(async()=>root.render(
    <Suspense fallback={isMapLoadingPath(path) ? <MapLoadingState/> : <RouteLoadingState/>}><DeferredRoute/></Suspense>
  ));
  const status=host.querySelector('[role="status"]');
  expect(status).not.toBeNull();
  expect(status.getAttribute('aria-live')).toBe('polite');
  if(map){
    expect(status.getAttribute('aria-label')).toBe('Loading live map');
    expect(status.hasAttribute('data-map-loading-state')).toBe(true);
    expect(status.querySelector('[data-map-loading-sheet]')).not.toBeNull();
    expect(host.querySelector('[data-testid="route-loading-state"]')).toBeNull();
  }else{
    expect(status.getAttribute('data-testid')).toBe('route-loading-state');
    expect(status.textContent).toContain('Loading page');
    expect(host.querySelector('[data-map-loading-state]')).toBeNull();
  }
  await act(async()=>resolve({default:()=> <div data-resolved-route>Ready</div>}));
  expect(host.querySelector('[role="status"]')).toBeNull();
  expect(host.querySelector('[data-resolved-route]').textContent).toBe('Ready');
});
