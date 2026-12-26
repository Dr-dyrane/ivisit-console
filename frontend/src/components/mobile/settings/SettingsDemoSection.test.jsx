import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {SettingsDemoSection} from './SettingsDemoSection';
let mockDemoPreviewEnabled=true, mockHostedDemoEnabled=false;
jest.mock('../../../contexts/AuthContext',()=>({useAuth:()=>({})}));
jest.mock('../../../lib/supabase',()=>({get demoPreviewEnabled(){return mockDemoPreviewEnabled},get hostedDemoEnabled(){return mockHostedDemoEnabled}}));
jest.mock('../../../demo/demoSession',()=>({canLaunchDemo:()=>false,isDemoEntryOrigin:()=>false,enterDemo:jest.fn(),exitDemo:jest.fn()}));
jest.mock('./MobileSettingsPrimitives',()=>({SettingsSection:({children})=><section>{children}</section>,SettingsActionRow:({title,value,onClick})=><button onClick={onClick}>{title} {value}</button>}));
test('local isolated demo is discoverable and opens existing controls without entering or exiting a live session',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('div');document.body.append(host);const root=createRoot(host);const listener=jest.fn();window.addEventListener('ivisit:open-demo-controls',listener);
 try{act(()=>root.render(<SettingsDemoSection/>));expect(host.textContent).toBe('Demo mode On');act(()=>host.querySelector('button').click());expect(listener).toHaveBeenCalledTimes(1);
 mockDemoPreviewEnabled=false;act(()=>root.render(<SettingsDemoSection/>));expect(host.textContent).toBe('');
 }finally{act(()=>root.unmount());host.remove();window.removeEventListener('ivisit:open-demo-controls',listener);delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
