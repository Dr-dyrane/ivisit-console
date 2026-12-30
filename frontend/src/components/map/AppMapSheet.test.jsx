import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {AppMapSheet} from './AppMapSheet';
test('App map sheet has native half, expanded, collapsed detents and accessible handle',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'); const root=createRoot(host);
 act(()=>root.render(<AppMapSheet title="Map operations"><button>Record</button></AppMapSheet>));
 const sheet=()=>host.querySelector('[data-app-map-sheet]');
 const handle=()=>host.querySelector('.app-map-sheet-handle');
 expect(sheet().dataset.detent).toBe('half');
 act(()=>handle().click());expect(sheet().dataset.detent).toBe('expanded');
 act(()=>handle().dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})));expect(sheet().dataset.detent).toBe('half');
 act(()=>handle().dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})));expect(sheet().dataset.detent).toBe('collapsed');
 expect(host.textContent).not.toContain('Record');
 act(()=>host.querySelector('.app-map-sheet-collapsed').click());expect(sheet().dataset.detent).toBe('half');
 act(()=>root.unmount()); delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

test('top-docked sheet expands downward and collapses upward with directional keys',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const outer=document.createElement('main');outer.className='standalone-map';outer.dataset.mapSheetEdge='top';
 const host=document.createElement('div');host.className='app-map-mobile';outer.appendChild(host);document.body.appendChild(outer);
 const root=createRoot(host);
 act(()=>root.render(<AppMapSheet title="Network"><button>Record</button></AppMapSheet>));
 const sheet=host.querySelector('[data-app-map-sheet]'),handle=host.querySelector('.app-map-sheet-handle');
 act(()=>handle.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})));expect(sheet.dataset.detent).toBe('expanded');
 act(()=>handle.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true})));expect(sheet.dataset.detent).toBe('half');
 act(()=>handle.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true})));expect(sheet.dataset.detent).toBe('collapsed');
 act(()=>root.unmount());outer.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

test('static short contents do not open an empty larger detent',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 const rect=jest.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockImplementation(function(){return {height:this.classList.contains('app-map-sheet-detents')?44:90,width:300,top:0,bottom:90,left:0,right:300};});
 const client=jest.spyOn(HTMLElement.prototype,'clientHeight','get').mockReturnValue(100);
 try{
  act(()=>root.render(<AppMapSheet title="Network"><div>Two short rows</div></AppMapSheet>));
  const sheet=host.querySelector('[data-app-map-sheet]');
  expect(sheet.dataset.detent).toBe('half');
  expect(sheet.querySelector('[aria-label="Show more details"]').disabled).toBe(true);
  act(()=>sheet.querySelector('.app-map-sheet-handle').click());
  expect(sheet.dataset.detent).toBe('collapsed');
 }finally{act(()=>root.unmount());host.remove();rect.mockRestore();client.mockRestore();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('surface and handle gestures snap once, cancel safely, and preserve button input',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const outer=document.createElement('main');outer.className='standalone-map';outer.dataset.mapSheetEdge='bottom';
 const host=document.createElement('div');host.className='app-map-mobile';outer.appendChild(host);document.body.appendChild(outer);
 const root=createRoot(host),back=jest.fn();
 const fire=(node,type,x,y)=>{const ev=new MouseEvent(type,{bubbles:true,button:0,clientX:x,clientY:y});Object.defineProperty(ev,'pointerId',{value:1});Object.defineProperty(ev,'isPrimary',{value:true});node.dispatchEvent(ev);};
 const swipe=(node,dx,dy,cancel=false)=>act(()=>{fire(node,'pointerdown',140,300);fire(node,'pointermove',140+dx,300+dy);fire(node,cancel?'pointercancel':'pointerup',140+dx,300+dy);node.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));});
 try{
  act(()=>root.render(<AppMapSheet fixedDetents title="Network" onBack={back}><button>Record</button></AppMapSheet>));
  const sheet=host.querySelector('[data-app-map-sheet]'),header=sheet.querySelector('.app-map-sheet-detents'),handle=header.querySelector('.app-map-sheet-handle');
  swipe(header,0,-100);expect(sheet.dataset.detent).toBe('expanded');
  swipe(handle,0,-100);expect(sheet.dataset.detent).toBe('expanded');
  swipe(handle,100,15);expect(sheet.dataset.detent).toBe('expanded');
  swipe(handle,0,100,true);expect(sheet.dataset.detent).toBe('expanded');expect(sheet.dataset.dragging).toBe('false');
  swipe(handle,0,100);expect(sheet.dataset.detent).toBe('half');
  swipe(sheet.querySelector('.app-map-sheet-scroll'),0,-100);expect(sheet.dataset.detent).toBe('expanded');
  swipe(sheet.querySelector('.app-map-sheet-scroll'),0,-100);expect(sheet.dataset.detent).toBe('expanded');
  swipe(sheet.querySelector('.app-map-sheet-scroll'),0,100);expect(sheet.dataset.detent).toBe('half');
  swipe(sheet.querySelector('.app-map-sheet-scroll'),0,100);expect(sheet.dataset.detent).toBe('collapsed');
  expect(sheet.querySelector('[aria-label="Show more map"]').disabled).toBe(true);
  swipe(handle,0,-100);expect(sheet.dataset.detent).toBe('half');
  act(()=>{const button=header.querySelector('[aria-label="Back within map"]');fire(button,'pointerdown',0,0);fire(button,'pointerup',0,0);button.click();});
  expect(back).toHaveBeenCalledTimes(1);
 }finally{act(()=>root.unmount());outer.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('native touch surface ownership preserves scroll, taps, edit controls, horizontal rails and cancellation',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),tap=jest.fn();
 const touch=(node,type,x,y,cancelable=true)=>{
  const t={identifier:7,clientX:x,clientY:y,target:node};
  const e=new Event(type,{bubbles:true,cancelable});
  Object.defineProperty(e,'touches',{value:type==='touchend'||type==='touchcancel'?[]:[t]});
  Object.defineProperty(e,'changedTouches',{value:[t]});
  node.dispatchEvent(e);return e.defaultPrevented;
 };
 const swipe=(node,dx,dy,{cancel=false,cancelable=true}={})=>{let claimed;act(()=>{touch(node,'touchstart',140,300);claimed=touch(node,'touchmove',140+dx,300+dy,cancelable);touch(node,cancel?'touchcancel':'touchend',140+dx,300+dy);});return claimed;};
 try{
  act(()=>root.render(<AppMapSheet fixedDetents title="Network" collapsedContent={<div data-summary>Summary</div>}>
   <div data-body>Noninteractive surface</div><button onClick={tap}>Record</button><textarea aria-label="Composer"/><div style={{overflowY:'auto'}} data-nested><div>Nested</div></div>
  </AppMapSheet>));
  const sheet=host.querySelector('[data-app-map-sheet]'),body=host.querySelector('[data-body]'),record=host.querySelector('button:not(.app-map-sheet-step):not(.app-map-sheet-handle)'),scroll=host.querySelector('.app-map-sheet-scroll'),nested=host.querySelector('[data-nested]');
  Object.defineProperty(scroll,'scrollHeight',{value:500});Object.defineProperty(scroll,'clientHeight',{value:200});
  Object.defineProperty(nested,'scrollHeight',{value:200});Object.defineProperty(nested,'clientHeight',{value:100});
  expect(swipe(body,100,5)).toBe(false);expect(sheet.dataset.detent).toBe('half');
  expect(swipe(nested,0,-100)).toBe(false);expect(sheet.dataset.detent).toBe('half');
  expect(swipe(host.querySelector('textarea'),0,-100)).toBe(false);expect(sheet.dataset.detent).toBe('half');
  expect(swipe(body,0,-100,{cancel:true})).toBe(true);expect(sheet.dataset.detent).toBe('half');expect(sheet.dataset.dragging).toBe('false');
  expect(swipe(body,0,-100,{cancelable:false})).toBe(false);expect(sheet.dataset.detent).toBe('half');
  expect(swipe(body,0,-100)).toBe(true);expect(sheet.dataset.detent).toBe('expanded');
  scroll.scrollTop=40;expect(swipe(body,0,100)).toBe(false);expect(sheet.dataset.detent).toBe('expanded');
  scroll.scrollTop=0;expect(swipe(body,0,-100)).toBe(false);expect(sheet.dataset.detent).toBe('expanded');
  expect(swipe(body,0,100)).toBe(true);expect(sheet.dataset.detent).toBe('half');
  act(()=>{touch(record,'touchstart',30,30);touch(record,'touchend',30,30);record.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));});expect(tap).toHaveBeenCalledTimes(1);
  expect(swipe(record,0,100)).toBe(true);expect(sheet.dataset.detent).toBe('collapsed');expect(tap).toHaveBeenCalledTimes(1);
  expect(swipe(host.querySelector('[data-summary]'),0,-100)).toBe(true);expect(sheet.dataset.detent).toBe('half');
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
