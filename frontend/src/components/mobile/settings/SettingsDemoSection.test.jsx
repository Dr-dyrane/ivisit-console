import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {SettingsDemoSection,useDemoModeSwitch} from './SettingsDemoSection';
import {beginDemoModeTransition} from '../../../demo/demoTransition';
let mockDemoPreviewEnabled=true, mockHostedDemoEnabled=false, mockCanLaunch=false, mockSkip=false;
const mockAdmin={user:{id:'a'},profile:{id:'a',role:'admin'}};
jest.mock('../../../contexts/AuthContext',()=>({useAuth:()=>mockAdmin}));
jest.mock('../../../lib/supabase',()=>({get demoPreviewEnabled(){return mockDemoPreviewEnabled},get hostedDemoEnabled(){return mockHostedDemoEnabled}}));
jest.mock('../../../demo/demoSession',()=>({canLaunchDemo:()=>mockCanLaunch,isDemoEntryOrigin:()=>true,skipsDemoReminder:()=>mockSkip}));
jest.mock('../../../demo/demoTransition',()=>({beginDemoModeTransition:jest.fn()}));
jest.mock('./MobileSettingsPrimitives',()=>({SettingsSection:({children})=><section>{children}</section>,SettingsActionRow:({title,value,onClick,pending})=><button disabled={pending} onClick={onClick}>{title} {value}</button>}));
jest.mock('../../ui/ModalShell',()=>({ModalShell:({isOpen,children,footer})=>isOpen?<section role="dialog">{children}{footer}</section>:null}));
jest.mock('../canon/WorkflowSheetNavigation',()=>({WorkflowSheetHeader:()=>null,WorkflowSheetNavigationProvider:({children})=>children}));
jest.mock('../../modals/hospital/HospitalWorkflowLayout',()=>({WorkflowPrimary:({children,...props})=><button {...props}>{children}</button>,WorkflowBack:({children,...props})=><button {...props}>{children}</button>}));
let host,root;
beforeEach(()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.append(host);root=createRoot(host);
 mockDemoPreviewEnabled=true;mockHostedDemoEnabled=false;mockCanLaunch=false;mockSkip=false;
 beginDemoModeTransition.mockReset().mockResolvedValue(true);
});
afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
const render=()=>act(()=>root.render(<SettingsDemoSection/>));
const buttons=()=>Array.from(host.querySelectorAll('button'));
const click=async button=>act(async()=>{button.click()});
test('local isolated demo opens existing controls; unauthorized live session has no launch affordance',async()=>{
 const listener=jest.fn();window.addEventListener('ivisit:open-demo-controls',listener);
 try{render();expect(host.textContent).toBe('Demo mode On');await click(buttons()[0]);expect(listener).toHaveBeenCalledTimes(1);
 mockDemoPreviewEnabled=false;render();expect(host.textContent).toBe('');expect(beginDemoModeTransition).not.toHaveBeenCalled();
 }finally{window.removeEventListener('ivisit:open-demo-controls',listener);}
});
test('verified live entry explains isolation, defaults unchecked and cancel is side-effect free',async()=>{
 mockDemoPreviewEnabled=false;mockCanLaunch=true;render();await click(buttons()[0]);
 expect(host.querySelector('[role="dialog"]').textContent).toContain('Your live account and records won’t be affected');
 expect(host.querySelector('input').checked).toBe(false);
 await click(buttons().find(button=>button.textContent==='Cancel'));
 expect(host.querySelector('[role="dialog"]')).toBeNull();expect(beginDemoModeTransition).not.toHaveBeenCalled();
 await click(buttons()[0]);act(()=>host.querySelector('input').click());
 await click(buttons().find(button=>button.textContent==='Enter Demo'));
 expect(beginDemoModeTransition).toHaveBeenCalledWith('enter',expect.objectContaining({remember:true,getAuth:expect.any(Function)}));
 expect(buttons()[0].disabled).toBe(true);
});
test('remembered live principal enters directly and failure leaves clear retry',async()=>{
 mockDemoPreviewEnabled=false;mockCanLaunch=true;mockSkip=true;beginDemoModeTransition.mockResolvedValue(false);
 render();await click(buttons()[0]);expect(host.querySelector('[role="dialog"]')).toBeNull();
 expect(host.querySelector('[role="alert"]').textContent).toContain('unchanged');
 expect(buttons()[0].disabled).toBe(false);
 expect(beginDemoModeTransition).toHaveBeenCalledTimes(1);
});
test('hosted exit bypasses explanation and requests the clean return transition',async()=>{
 mockHostedDemoEnabled=true;render();await click(buttons()[0]);
 expect(beginDemoModeTransition).toHaveBeenCalledWith('exit',expect.any(Object));
 expect(host.textContent).toContain('Returning to live');
 expect(host.querySelector('[role="dialog"]')).toBeNull();
});

test('menu switch exposes only eligible live sessions, and reuses confirmation',async()=>{
 const Menu=()=>{const demo=useDemoModeSwitch();return <>{(demo.liveEntryAvailable||demo.hostedDemoEnabled)&&<button onClick={demo.onClick}>{demo.hostedDemoEnabled?'Exit Demo':'Switch to Demo'}</button>}{demo.open&&<span>Confirmation required</span>}</>};
 const renderMenu=()=>act(()=>root.render(<Menu/>));
 mockDemoPreviewEnabled=false;mockHostedDemoEnabled=false;mockCanLaunch=false;renderMenu();expect(buttons()).toHaveLength(0);
 mockCanLaunch=true;renderMenu();await click(buttons()[0]);expect(host.textContent).toContain('Confirmation required');expect(beginDemoModeTransition).not.toHaveBeenCalled();
 mockDemoPreviewEnabled=true;mockHostedDemoEnabled=true;renderMenu();expect(buttons()[0].textContent).toBe('Exit Demo');await click(buttons()[0]);expect(beginDemoModeTransition).toHaveBeenCalledWith('exit',expect.any(Object));
});
