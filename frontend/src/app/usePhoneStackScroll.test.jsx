import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {usePhoneStackScroll} from './usePhoneStackScroll';
jest.mock('react-router-dom',()=>({useNavigationType:()=> 'PUSH'}));

test('retained tab scroll survives a subsequent content reset, then yields to user input',()=>{
 const saved=globalThis.IS_REACT_ACT_ENVIRONMENT;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 jest.useFakeTimers();const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 const Test=({path,id,scope='a'})=>{const ref=usePhoneStackScroll(true,{pathname:path,key:id},scope,path==='/');return <main ref={ref}><div/></main>;};
 const render=(path,id,scope)=>act(()=>root.render(<Test path={path} id={id} scope={scope}/>));
 try{
  render('/','a');const port=host.querySelector('main');let y=0;
  Object.defineProperty(port,'scrollTop',{configurable:true,get:()=>y,set:v=>{y=v;}});
  port.scrollTo=jest.fn(({top})=>{y=top;});
  act(()=>{jest.advanceTimersByTime(1100);y=94;port.dispatchEvent(new Event('scroll'));});
  render('/search','b');expect(y).toBe(0);
  render('/','c');expect(y).toBe(94);
  // Simulate a loading-to-data reflow dropping the native scroll position.
  act(()=>{y=0;port.dispatchEvent(new Event('scroll'));jest.advanceTimersByTime(32);});
  expect(y).toBe(94);
  act(()=>{port.dispatchEvent(new Event('pointerdown'));y=25;port.dispatchEvent(new Event('scroll'));jest.advanceTimersByTime(32);});
  expect(y).toBe(25);
  render('/search','d');render('/','e');expect(y).toBe(25);
  render('/','f','new-role');expect(y).toBe(0);
 }finally{act(()=>root.unmount());host.remove();jest.useRealTimers();globalThis.IS_REACT_ACT_ENVIRONMENT=saved;}
});
