import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {WalkthroughProvider,TodayGuideEntry,SettingsGuideEntry} from './WalkthroughProvider';
jest.mock('../../contexts/AuthContext',()=>({useAuth:()=>({user:{id:'guide-test'},profile:{id:'guide-test',role:'admin'},assuranceState:{status:'satisfied'}})}));
jest.mock('../../lib/supabase',()=>({demoPreviewEnabled:true}));
jest.mock('../../components/mobile/settings/MobileSettingsPrimitives',()=>({
 SettingsSection:({children})=><section>{children}</section>,
 SettingsActionRow:({title,onClick})=><button onClick={onClick}>{title}</button>,
}));
const tick=()=>new Promise(resolve=>setTimeout(resolve,100));
test('real Radix Escape restores the renamed Today trigger and direct skip restores Settings trigger',async()=>{
 global.IS_REACT_ACT_ENVIRONMENT=true;
 sessionStorage.clear();
 const container=document.createElement('div');document.body.append(container);
 const root=createRoot(container);
 try{
  await act(async()=>root.render(<MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}><WalkthroughProvider><main id="main-content"><TodayGuideEntry/><SettingsGuideEntry/></main></WalkthroughProvider></MemoryRouter>));
  const opener=[...container.querySelectorAll('button')].find(el=>el.getAttribute('aria-label')==='Explore your workspace');
  opener.focus();
  await act(async()=>{opener.click();await tick();});
  const dialog=document.querySelector('[role=dialog]');
  expect(dialog).not.toBeNull();
  const next=[...dialog.querySelectorAll('button')].find(el=>el.textContent==='Next');
  await act(async()=>next.click());
  await act(async()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await tick();});
  await act(async()=>tick());
  expect(document.querySelector('[role=dialog]')).toBeNull();
  expect(opener.getAttribute('aria-label')).toBe('Resume workspace guide');
  expect(document.activeElement).toBe(opener);
  const settings=[...container.querySelectorAll('button')].find(el=>el!==opener&&el.textContent==='Resume workspace guide');
  await act(async()=>{settings.focus();settings.click();await tick();});
  const skip=[...document.querySelector('[role=dialog]').querySelectorAll('button')].find(el=>el.textContent==='Skip for now');
  await act(async()=>{skip.click();await tick();});await act(async()=>tick());
  expect(document.activeElement).toBe(settings);
 }finally{await act(async()=>root.unmount());container.remove();sessionStorage.clear();delete global.IS_REACT_ACT_ENVIRONMENT;}
});

test('explicit later hides Today for 24 hours, leaves Settings resume, and a route handoff advances only after arrival',async()=>{
 global.IS_REACT_ACT_ENVIRONMENT=true;
 sessionStorage.clear();
 const container=document.createElement('div');document.body.append(container);
 const root=createRoot(container);
 try{
  await act(async()=>root.render(<MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}><WalkthroughProvider><main id="main-content"><TodayGuideEntry/><SettingsGuideEntry/></main></WalkthroughProvider></MemoryRouter>));
  const button=(text,within=document)=>[...within.querySelectorAll('button')].find(el=>el.textContent===text);
  let opener=container.querySelector('[aria-label="Explore your workspace"]');
  await act(async()=>{opener.click();await tick();});
  await act(async()=>button('Next',document.querySelector('[role=dialog]')).click());
  await act(async()=>{button('Skip for now',document.querySelector('[role=dialog]')).click();await tick();});
  expect(container.querySelector('[data-today-guide-entry]')).toBeNull();
  await act(async()=>{button('Resume workspace guide',container).click();await tick();});
  expect(document.querySelector('[role=dialog] h2').textContent).toBe('Hospital directory');
  await act(async()=>{document.querySelector('[aria-label="Open workspace: Hospital directory"]').click();await tick();});
  expect(document.querySelector('[role=dialog]')).toBeNull();
  await act(async()=>{button('Resume workspace guide',container).click();await tick();});
  expect(document.querySelector('[role=dialog] h2').textContent).toBe('Requests');
 }finally{await act(async()=>root.unmount());container.remove();sessionStorage.clear();delete global.IS_REACT_ACT_ENVIRONMENT;}
});
