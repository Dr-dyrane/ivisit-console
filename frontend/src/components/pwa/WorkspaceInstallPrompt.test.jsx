import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {WorkspaceInstallPrompt} from './WorkspaceInstallPrompt';
import {useAuth} from '../../contexts/AuthContext';
import {usePWAContext} from '../../contexts/PWAContext';
import {useLocation} from 'react-router-dom';

jest.mock('../../contexts/AuthContext',()=>({useAuth:jest.fn()}));
jest.mock('../../contexts/PWAContext',()=>({usePWAContext:jest.fn()}));
jest.mock('react-router-dom',()=>({useLocation:jest.fn()}));
jest.mock('framer-motion',()=>({
  AnimatePresence:({children})=>children,
  motion:{div:({initial,animate,exit,transition,children,...props})=><div {...props}>{children}</div>},
  useReducedMotion:()=>true
}));
it('waits on the useful authenticated route and suppresses the prompt for setup, demo, and standalone',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  jest.useFakeTimers();
  localStorage.clear();
  const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
  const refresh=()=>act(async()=>root.render(<WorkspaceInstallPrompt/>));
  const wait=()=>act(async()=>jest.advanceTimersByTime(30000));
  useAuth.mockReturnValue({isIsolatedDemo:true});
  useLocation.mockReturnValue({search:''});
  usePWAContext.mockReturnValue({installMode:'ios',isInstalled:false});
  try {
    await refresh();await wait();expect(host.textContent).toBe('');
    useAuth.mockReturnValue({isIsolatedDemo:false});
    useLocation.mockReturnValue({search:'?setup=1'});
    await refresh();await wait();expect(host.textContent).toBe('');
    useLocation.mockReturnValue({search:''});
    usePWAContext.mockReturnValue({isInstalled:true});
    await refresh();await wait();expect(host.textContent).toBe('');
    usePWAContext.mockReturnValue({installMode:'ios',isInstalled:false});
    await refresh();
    expect(host.textContent).toBe('');
    await wait();
    expect(host.textContent).toContain('Install iVisit');
    expect(host.textContent).toContain('Share');
    expect(host.textContent).toContain('Add to Home Screen');
    expect(host.querySelector('[aria-label="Install iVisit"]')).not.toBeNull();
  }finally{
    await act(async()=>root.unmount());host.remove();
    jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
