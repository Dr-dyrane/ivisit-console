import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {NotificationCard} from './NotificationCard';
let mockProfile;
jest.mock('../../contexts/AuthContext',()=>({useAuth:()=>({profile:mockProfile})}));
const req='11111111-1111-4111-8111-111111111111';
const event={id:'notification-1',type:'emergency',action_type:'view_emergency',event_key:`emergency_request:${req}:created`,target_id:req,action_data:{id:req,requestId:req},title:'New request',message:'A request is waiting.',read:false,created_at:'2026-12-27T15:00:00Z'};

test('role change leaves history readable and dismissible without an unauthorized Open affordance',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
 const onDismiss=jest.fn(),onOpenNotification=jest.fn(),onMarkRead=jest.fn();
 const render=notification=>act(()=>root.render(<NotificationCard notification={notification} onDismiss={onDismiss} onOpenNotification={onOpenNotification} onMarkRead={onMarkRead}/>));
 try {
  mockProfile={role:'admin'};render(event);
  act(()=>host.querySelector('[aria-label="Open New request"]').click());
  expect(onOpenNotification).toHaveBeenCalledWith(`/emergencies?id=${req}`);
  expect(onMarkRead).toHaveBeenCalledWith(event.id);
  mockProfile={role:'viewer'};render(event);
  expect(host.querySelector('[aria-label="Open New request"]')).toBeNull();
  act(()=>host.querySelector('[aria-label="Mark notification as read"]').click());
  expect(onOpenNotification).toHaveBeenCalledTimes(1);expect(onMarkRead).toHaveBeenCalledTimes(2);
  render({...event,read:true});
  expect(host.querySelector('[role="button"]')).toBeNull();
  expect(host.textContent).toContain(event.title);
  act(()=>host.querySelector('[aria-label="Dismiss notification"]').click());
  expect(onDismiss).toHaveBeenCalledWith(event.id);
  mockProfile={role:'admin'};render({...event,target_id:'22222222-2222-4222-8222-222222222222'});
  expect(host.querySelector('[aria-label="Open New request"]')).toBeNull();
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
