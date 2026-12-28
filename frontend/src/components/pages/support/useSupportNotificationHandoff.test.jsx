import React, {useState} from 'react';
import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,useNavigate} from 'react-router-dom';
import {toast} from 'sonner';
import {getOwnSupportTicket} from '../../../services/supportTicketsService';
import {useSupportNotificationHandoff} from './useSupportNotificationHandoff';
jest.mock('../../../services/supportTicketsService',()=>({getOwnSupportTicket:jest.fn()}));
jest.mock('sonner',()=>({toast:{info:jest.fn(),error:jest.fn()}}));
const actor='11111111-1111-4111-8111-111111111111';
const first='22222222-2222-4222-8222-222222222222';
const second='33333333-3333-4333-8333-333333333333';
const route=id=>'/support-tickets?id='+id+'&notification=1';
let root, host, navigate;
function View({allowed=true}){
  navigate=useNavigate();
  const [selected,setSelected]=useState(null);
  useSupportNotificationHandoff({actorId:actor,allowed,onOpen:setSelected,onClear:()=>setSelected(null)});
  return <div>{selected?.id||'none'}</div>;
}
const render=async(entry,props={})=>act(async()=>root.render(<MemoryRouter initialEntries={[entry]} future={{v7_startTransition:true,v7_relativeSplatPath:true}}><View {...props}/></MemoryRouter>));
beforeEach(()=>{jest.clearAllMocks();globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
test('opens exact owned ticket outside the visible page',async()=>{
  getOwnSupportTicket.mockResolvedValue({id:first,user_id:actor});
  await render(route(first));
  expect(host.textContent).toBe(first);
  expect(getOwnSupportTicket).toHaveBeenCalledWith(first,actor);
  expect(getOwnSupportTicket).toHaveBeenCalledTimes(1);
});
test.each([{id:second,user_id:actor},{id:first,user_id:second},null])('refuses an unavailable or mismatched result',async(ticket)=>{
  getOwnSupportTicket.mockResolvedValue(ticket);
  await render(route(first));expect(host.textContent).toBe('none');expect(toast.info).toHaveBeenCalled();
});
test('cancels a superseded request',async()=>{
  let resolveOld;
  getOwnSupportTicket.mockImplementation(id=>id===first?new Promise(resolve=>{resolveOld=resolve;}):Promise.resolve({id:second,user_id:actor}));
  await render(route(first));
  await act(async()=>navigate(route(second)));
  expect(host.textContent).toBe(second);
  await act(async()=>resolveOld({id:first,user_id:actor}));
  expect(host.textContent).toBe(second);
});
test('denied role never fetches',async()=>{
  await render(route(first),{allowed:false});expect(getOwnSupportTicket).not.toHaveBeenCalled();
});
