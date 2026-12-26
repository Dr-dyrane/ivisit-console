import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {NotificationGroupList} from './NotificationContent';
jest.mock('../../mobile/canon/Tap',()=>({TapCard:({children,...props})=><button {...props}>{children}</button>,TapButton:require('react').forwardRef(({children,...props},ref)=><button ref={ref} {...props}>{children}</button>)}));
jest.mock('../../../utils/revealDisclosure',()=>({revealDisclosure:jest.fn()}));
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));
jest.mock('../NotificationCard',()=>({NotificationCard:({notification,onDismiss,grouped,showDivider})=><div data-test-card={notification.id} data-grouped={grouped} data-divider={showDivider}><span>{notification.message}</span><button onClick={()=>onDismiss(notification.id)}>Dismiss</button></div>}));
jest.mock('framer-motion',()=>({AnimatePresence:({children})=>children}));

test('notification overflow discloses in its day group and Clear still covers hidden records',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host);document.body.append(host);
 const notifications=Array.from({length:6},(_,i)=>({id:'notification-'+i,message:'Context '+i,created_at:new Date(Date.now()-i*1000).toISOString()}));
 const onDismiss=jest.fn();
 const render=()=>act(()=>root.render(<NotificationGroupList notifications={notifications} onDismiss={onDismiss}/>));
 try{
  render();
  const cards=()=>[...host.querySelectorAll('[data-test-card]')];
  expect(cards()).toHaveLength(4);
  expect(host.querySelector('[aria-expanded]').textContent).toBe('Show 2 more');
  expect(cards().every(c=>c.getAttribute('data-grouped')==='true')).toBe(true);
  act(()=>cards()[0].querySelector('button').click());
  expect(onDismiss).toHaveBeenLastCalledWith(notifications[0].id);
  act(()=>host.querySelector('[aria-expanded]').click());
  expect(cards()).toHaveLength(6);expect(cards()[5].textContent).toContain('Context 5');
  act(()=>host.querySelector('[aria-expanded]').click());expect(cards()).toHaveLength(4);
  act(()=>[...host.querySelectorAll('button')].find(b=>b.textContent==='Clear').click());
  expect(onDismiss).toHaveBeenLastCalledWith(notifications.map(n=>n.id));
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
