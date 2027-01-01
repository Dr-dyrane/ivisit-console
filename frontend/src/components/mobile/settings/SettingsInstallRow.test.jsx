import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { SettingsInstallRow } from './SettingsInstallRow';
import { usePWAContext } from '../../../contexts/PWAContext';
jest.mock('../../../contexts/PWAContext',()=>({usePWAContext:jest.fn()}));
jest.mock('./MobileSettingsPrimitives',()=>({SettingsActionRow:({title,onClick,pending,expanded,controls})=><button disabled={pending} onClick={onClick} aria-expanded={expanded} aria-controls={controls}>{title}</button>}));
describe('Settings installation entry',()=>{
 let host,root;
 beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.append(host);root=createRoot(host);});
 afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
 it('shows a quiet row and reveals correct iOS instructions only on demand',async()=>{
   usePWAContext.mockReturnValue({installMode:'ios'});
   await act(async()=>root.render(<SettingsInstallRow/>));
   expect(host.textContent).toBe('Install iVisit');
   await act(async()=>host.querySelector('button').click());
   expect(host.textContent).toContain('Share');
   expect(host.textContent).toContain('Add to Home Screen');
   expect(host.querySelector('button').getAttribute('aria-expanded')).toBe('true');
 });
 it('uses the native prompt when offered and hides the row in standalone',async()=>{
   const promptInstall=jest.fn().mockResolvedValue(true);
   usePWAContext.mockReturnValue({installMode:'native',promptInstall});
   await act(async()=>root.render(<SettingsInstallRow/>));
   await act(async()=>host.querySelector('button').click());
   expect(promptInstall).toHaveBeenCalledTimes(1);
   usePWAContext.mockReturnValue({isInstalled:true,installMode:null});
   await act(async()=>root.render(<SettingsInstallRow/>));
   expect(host.textContent).toBe('');
 });
});
