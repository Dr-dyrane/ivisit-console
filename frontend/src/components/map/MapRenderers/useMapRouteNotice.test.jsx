import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {toast} from 'sonner';
import {useMapRouteNotice} from './useMapRouteNotice';
jest.mock('sonner',()=>({toast:{info:jest.fn()}}));
const Notice=({message,retry})=>{useMapRouteNotice(message,retry);return null;};
test('shows one short route notice with optional retry and does not repeat on telemetry renders',()=>{
 jest.useFakeTimers();globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const root=createRoot(document.createElement('div')),retry=jest.fn();
 try{
  act(()=>root.render(<Notice message="Direct connection" retry={retry}/>));
  act(()=>jest.advanceTimersByTime(500));
  expect(toast.info).toHaveBeenCalledTimes(1);
  expect(toast.info).toHaveBeenCalledWith("Direct connection",expect.objectContaining({duration:3500,style:{pointerEvents:'none'},actionButtonStyle:{pointerEvents:'auto'},action:expect.objectContaining({label:"Retry Google"})}));
  toast.info.mock.calls[0][1].action.onClick();expect(retry).toHaveBeenCalledTimes(1);
  act(()=>root.render(<Notice message="Direct connection" retry={()=>{}}/>));
  act(()=>jest.advanceTimersByTime(10000));expect(toast.info).toHaveBeenCalledTimes(1);
 }finally{act(()=>root.unmount());jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
