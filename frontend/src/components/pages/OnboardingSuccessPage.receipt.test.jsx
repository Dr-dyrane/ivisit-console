import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {HelmetProvider} from 'react-helmet-async';
import {OnboardingSuccessPage} from './OnboardingSuccessPage';

let mockAuth;
jest.mock('../../contexts/AuthContext',()=>({useAuth:()=>mockAuth}));
jest.mock('../ui/theme-toggle',()=>()=> <button aria-label="Use dark theme"/>);
jest.mock('framer-motion',()=>({useReducedMotion:()=>true,motion:{section:({initial,animate,transition,...props})=><section {...props}/>}}));

const verified={success:true,provisioningVerified:true,authUserId:'owner',organization:{id:'org-1',name:'Sample Hospital',display_id:'ORG-1',walletState:'ready'},facility:{display_id:'HOSP-1'},evidence:{count:1},claim:{id:'claim-1',status:'pending'}};
test.each([
  ['verified',verified,true],
  ['wrong owner',{...verified,authUserId:'other'},false],
  ['missing wallet',{...verified,organization:{...verified.organization,walletState:'pending'}},false],
  ['no receipt',undefined,false],
])('receipt: %s',async(_,result,success)=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  mockAuth={user:{id:'owner'},profile:{id:'owner',onboarding_status:'pending'},loading:false};
  const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
  try{
    await act(async()=>root.render(<MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}} initialEntries={[{pathname:'/onboarding-success',state:{result}}]}><HelmetProvider><OnboardingSuccessPage/></HelmetProvider></MemoryRouter>));
    expect(host.querySelector('.atlas-entry')).not.toBeNull();
    expect(host.querySelector('h1').textContent).toBe(success?'Registration submitted':'Registration status unavailable');
    expect(host.textContent.includes('Sample Hospital')).toBe(success);
    expect(Boolean(host.querySelector('button[aria-label="Use dark theme"]'))).toBe(!success);
    if(success){
      expect(host.querySelector('[data-workflow-group]').classList.contains('surface-card')).toBe(false);
      expect(host.textContent).toContain('1 file submitted');
      expect(host.textContent).toContain('Pending');
      expect(host.textContent).toContain('Ownership unchanged until approval.');
      expect(host.querySelector('a[href="/"]').textContent).toContain('Open Console');
    }else{
      expect(host.querySelector('a[href="/onboarding"]').textContent).toContain('Return to registration');
      expect(host.querySelector('[data-workflow-group]')).toBeNull();
    }
  }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
