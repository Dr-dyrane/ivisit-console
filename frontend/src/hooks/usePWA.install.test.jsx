import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { usePWA } from './usePWA';

describe('PWA installation capability', () => {
    let root, host, state, descriptors, originalMatchMedia;
    const set = (key, value) => Object.defineProperty(navigator, key, { configurable: true, value });
    const render = () => act(async () => root.render(<Harness />));
    function Harness() { state = usePWA(); return null; }
    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        descriptors = Object.fromEntries(['userAgent', 'platform', 'maxTouchPoints', 'standalone'].map(k=>[k,Object.getOwnPropertyDescriptor(navigator,k)]));
        originalMatchMedia = window.matchMedia;
        window.matchMedia = () => ({ matches:false });
        set('standalone', false);
        set('platform', 'iPhone');
        set('userAgent', 'Mozilla/5.0 (iPhone) AppleWebKit Safari');
        host=document.createElement('div');
        document.body.append(host);
        root=createRoot(host);
    });
    afterEach(async () => {
        await act(async()=>root.unmount());
        host.remove();
        Object.entries(descriptors).forEach(([k,v])=>v?Object.defineProperty(navigator,k,v):delete navigator[k]);
        window.matchMedia=originalMatchMedia;
        delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    });
    it('offers manual iPhone installation without a native prompt', async()=>{
        await render();
        expect(state.installMode).toBe('ios');
        expect(state.canInstall).toBe(false);
    });
    it('recognizes desktop-class iPad Safari', async()=>{
        set('platform','MacIntel');
        set('maxTouchPoints',5);
        set('userAgent','Mozilla/5.0 (Macintosh) AppleWebKit Safari');
        await render();
        expect(state.installMode).toBe('ios');
    });
    it('never offers install inside the installed iOS web app, even without display-mode support', async()=>{
        set('standalone',true);
        await render();
        expect(state.isInstalled).toBe(true);
        expect(state.installMode).toBeNull();
    });
    it('consumes the native browser event once even when declined, keeping menu guidance', async()=>{
        set('platform','Linux');
        set('userAgent','Chrome Android');
        await render();
        expect(state.installMode).toBe('browser');
        const event=new Event('beforeinstallprompt',{cancelable:true});
        event.prompt=jest.fn().mockResolvedValue(undefined);
        event.userChoice=Promise.resolve({outcome:'dismissed'});
        await act(async()=>window.dispatchEvent(event));
        expect(event.defaultPrevented).toBe(true);
        expect(state.installMode).toBe('native');
        await act(async()=>{
            expect(await state.promptInstall()).toBe(false);
            expect(await state.promptInstall()).toBe(false);
        });
        expect(event.prompt).toHaveBeenCalledTimes(1);
        expect(state.installMode).toBe('browser');
        await act(async()=>window.dispatchEvent(new Event('appinstalled')));
        expect(state.installMode).toBeNull();
    });
    it('suppresses unsupported browsers rather than presenting a fake install action', async()=>{
        set('platform','Linux');
        set('userAgent','Firefox');
        await render();
        expect(state.installMode).toBeNull();
    });
});
