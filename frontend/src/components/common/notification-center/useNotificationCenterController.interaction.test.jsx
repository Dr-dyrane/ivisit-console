import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useNotificationCenterController } from './useNotificationCenterController';
import { getUnreadNotificationCount, markNotificationAsRead, subscribeToNotifications } from '../../../services/notificationService';
import { readNotificationsForUser, invalidateNotificationsForUser } from './notificationData';
let mockUser={id:'a'};
let mockProfile=null;
const mockInvalidateQueries=jest.fn();
const mockQueryClient={invalidateQueries:mockInvalidateQueries};
jest.mock('@tanstack/react-query',()=>({useQueryClient:()=>mockQueryClient}));
const mockNavigate=jest.fn();
jest.mock('react-router-dom',()=>({useNavigate:()=>mockNavigate}));
jest.mock('../../../contexts/AuthContext',()=>({useAuth:()=>({user:mockUser,profile:mockProfile})}));
jest.mock('../../../contexts/NavigationContext',()=>({useNavigation:()=>({usesCompactNavigation:true})}));
jest.mock('../../../services/notificationService',()=>({
 getUnreadNotificationCount:jest.fn(),markNotificationAsRead:jest.fn(),dismissNotifications:jest.fn(),subscribeToNotifications:jest.fn(),
}));
jest.mock('./notificationData',()=>({
 ...jest.requireActual('./notificationData'),readNotificationsForUser:jest.fn(),invalidateNotificationsForUser:jest.fn(),
}));
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
const row=(user_id,id,read=false)=>({user_id,id,read,dismissed_at:null});
let host,root,controller,renders,callbacks;
function Harness(){controller=useNotificationCenterController();renders.push({user:mockUser?.id,ids:controller.notifications.map(n=>n.id)});return null;}
const render=()=>act(async()=>{root.render(<Harness/>);});
beforeEach(()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 jest.useFakeTimers();
 jest.clearAllMocks();
 mockUser={id:'a'};
 mockProfile=null;
 renders=[];callbacks={};
 host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);
 getUnreadNotificationCount.mockResolvedValue(0);
 subscribeToNotifications.mockImplementation((id,cb)=>{callbacks[id]=cb;return jest.fn();});
 readNotificationsForUser.mockResolvedValue([]);
});
afterEach(async()=>{
 await act(async()=>root.unmount());host.remove();jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
test('switching principal hides prior rows before effects, rejects delayed fetch and stale subscription',async()=>{
 const pending=deferred();
 readNotificationsForUser.mockResolvedValueOnce([row('a','a-one')]).mockReturnValueOnce(pending.promise).mockResolvedValueOnce([row('b','b-one')]);
 getUnreadNotificationCount.mockResolvedValue(1);
 await render();
 expect(controller.notifications.map(n=>n.id)).toEqual(['a-one']);
 act(()=>{controller.fetchNotifications({force:true});});
 mockUser={id:'b'}; await render();
 expect(renders.filter(r=>r.user==='b').every(r=>!r.ids.includes('a-one'))).toBe(true);
 expect(controller.notifications.map(n=>n.id)).toEqual(['b-one']);
 await act(async()=>{pending.resolve([row('a','late-a')]);callbacks.a({eventType:'INSERT',new:row('a','late-realtime')});});
 expect(controller.notifications.map(n=>n.id)).toEqual(['b-one']);
 mockUser=null;await render();expect(controller.notifications).toEqual([]);expect(controller.unreadCount).toBe(0);
});
test('realtime recipient guard and stale fetch reconciliation preserve latest unread state',async()=>{
 const pending=deferred();
 readNotificationsForUser.mockResolvedValueOnce([row('a','a-one')]).mockReturnValueOnce(pending.promise).mockResolvedValueOnce([row('a','a-one',true),row('a','a-two')]);
 getUnreadNotificationCount.mockResolvedValueOnce(1).mockResolvedValueOnce(1).mockResolvedValueOnce(1);
 await render();
 act(()=>{controller.fetchNotifications({force:true});});
 act(()=>callbacks.a({eventType:'INSERT',new:row('b','foreign')}));
 expect(controller.notifications.map(n=>n.id)).toEqual(['a-one']);
 act(()=>callbacks.a({eventType:'UPDATE',new:row('a','a-one',true)}));
 act(()=>callbacks.a({eventType:'INSERT',new:row('a','a-two')}));
 await act(async()=>pending.resolve([row('a','a-one')]));
 expect(controller.notifications).toEqual([row('a','a-two'),row('a','a-one',true)]);
 await act(async()=>jest.advanceTimersByTime(100));
 expect(controller.notifications).toEqual([row('a','a-one',true),row('a','a-two')]);
 expect(controller.unreadCount).toBe(1);
 expect(invalidateNotificationsForUser).toHaveBeenCalledWith('a');
});
test('confirmed mark read reconciles cache, and count distinguishes bounded list from unread total',async()=>{
 readNotificationsForUser.mockResolvedValueOnce([row('a','a-one')]).mockResolvedValueOnce([row('a','a-one',true)]);
 getUnreadNotificationCount.mockResolvedValueOnce(42).mockResolvedValueOnce(41);
 markNotificationAsRead.mockResolvedValue(true);
 await render();expect(controller.unreadCount).toBe(42);expect(controller.loadedUnreadCount).toBe(1);expect(controller.unreadCountExact).toBe(true);
 await act(async()=>controller.handleMarkRead('a-one'));
 expect(markNotificationAsRead).toHaveBeenCalledWith('a-one','a');
 expect(controller.loadedUnreadCount).toBe(0);expect(controller.unreadCount).toBe(41);
});


test('canonical trusted events refresh existing relationships exactly once without creating a notification',async()=>{
 const requestId='11111111-1111-4111-8111-111111111111';
 const paymentId='22222222-2222-4222-8222-222222222222';
 mockProfile={id:'a',role:'admin'};
 const paymentRefresh=jest.fn();window.addEventListener('paymentsDataChanged',paymentRefresh);
 try {
  await render();
  const request={...row('a','request-notification'),type:'emergency',action_type:'approve_cash_payment',target_id:requestId,event_key:`emergency_request:${requestId}:payment:${paymentId}:cash_approval_required`,action_data:{id:requestId,requestId,paymentId}};
  const payment={...row('a','payment-notification'),type:'payment',action_type:'view_payment',target_id:paymentId,event_key:`payment:${paymentId}:status:completed`,action_data:{id:paymentId,paymentId,requestId}};
  act(()=>callbacks.a({eventType:'INSERT',new:{...request,user_id:'foreign'}}));
  act(()=>callbacks.a({eventType:'INSERT',new:{...request,target_id:paymentId}}));
  act(()=>callbacks.a({eventType:'UPDATE',new:request}));
  expect(mockInvalidateQueries).not.toHaveBeenCalled();expect(paymentRefresh).not.toHaveBeenCalled();
  act(()=>callbacks.a({eventType:'INSERT',new:request}));
  act(()=>callbacks.a({eventType:'INSERT',new:request}));
  expect(mockInvalidateQueries).toHaveBeenCalledTimes(1);expect(mockInvalidateQueries).toHaveBeenCalledWith({queryKey:['emergency']});
  expect(paymentRefresh).toHaveBeenCalledTimes(1);
  act(()=>callbacks.a({eventType:'INSERT',new:payment}));
  expect(paymentRefresh).toHaveBeenCalledTimes(2);
  expect(mockInvalidateQueries).toHaveBeenCalledTimes(1);
  const visit={...row('a','visit-notification'),type:'visit',action_type:'view_scheduled_visit',target_id:requestId,event_key:`scheduled_visit:${requestId}:booked:clinician`,action_data:{id:requestId,visitId:requestId}};
  act(()=>callbacks.a({eventType:'INSERT',new:visit}));
  expect(mockInvalidateQueries).toHaveBeenCalledTimes(2);
  expect(mockInvalidateQueries).toHaveBeenLastCalledWith({queryKey:['visits','navigation-count']});
  mockProfile={id:'a',role:'viewer'};await render();
  act(()=>callbacks.a({eventType:'INSERT',new:{...payment,event_key:`payment:${paymentId}:status:refunded`}}));
  expect(paymentRefresh).toHaveBeenCalledTimes(2);
 }finally{window.removeEventListener('paymentsDataChanged',paymentRefresh);}
});
