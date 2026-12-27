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
