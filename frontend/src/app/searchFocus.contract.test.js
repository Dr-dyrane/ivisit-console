import {act,renderHook} from '@testing-library/react';
import fs from 'fs';
import {useShellKeyboardViewport} from './useShellKeyboardViewport';

test('search entry points retain user zoom but set a touch editor font floor',()=>{
  const read=p=>fs.readFileSync(p,'utf8');
  expect(read('src/components/navigation/QuickSearch.jsx')).toContain('data-search-editor="true"');
  expect(read('src/components/mobile/canon/SearchRow.jsx')).toContain('data-search-editor="true"');
  expect(read('src/app/mobileShell.css')).toMatch(/@media \(any-pointer: coarse\)\s*\{\s*input\[data-search-editor\]\s*\{ font-size: max\(16px, 1rem\);/);
  expect(read('public/index.html')).not.toMatch(/user-scalable\s*=\s*(no|0)|maximum-scale/);
});

test('keyboard cleanup on blur, navigation and pinch zoom does not leave shell inset',()=>{
  const previous=Object.getOwnPropertyDescriptor(window,'visualViewport');
  const viewport=Object.assign(new EventTarget(),{height:400,offsetTop:0,scale:1});
  Object.defineProperty(window,'visualViewport',{configurable:true,value:viewport});
  const input=document.createElement('input'); document.body.append(input);
  const root=document.documentElement;
  const {rerender,unmount}=renderHook(({route})=>useShellKeyboardViewport(true,route),{initialProps:{route:'/search'}});
  try{
    act(()=>input.focus());
    expect(root.dataset.shellKeyboardOpen).toBe('true');
    act(()=>{viewport.scale=2;viewport.dispatchEvent(new Event('resize'));});
    expect(root.dataset.shellKeyboardOpen).toBeUndefined();
    act(()=>{viewport.scale=1;viewport.dispatchEvent(new Event('resize'));});
    expect(root.dataset.shellKeyboardOpen).toBe('true');
    act(()=>input.blur());
    expect(root.dataset.shellKeyboardOpen).toBeUndefined();
    act(()=>input.focus());
    input.remove();rerender({route:'/hospitals'});
    expect(root.dataset.shellKeyboardOpen).toBeUndefined();
    expect(root.style.getPropertyValue('--shell-keyboard-inset')).toBe('');
  }finally{unmount();input.remove();if(previous)Object.defineProperty(window,'visualViewport',previous);else delete window.visualViewport;}
});
