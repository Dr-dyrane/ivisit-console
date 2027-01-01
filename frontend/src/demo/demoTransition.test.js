jest.mock('../services/consoleWebPush',()=>({revokeConsolePush:async()=>{}}));
import {beginDemoModeTransition, finishDemoArrival} from './demoTransition';
import {DEMO_SESSION_KEY, DEMO_TRANSITION_KEY,enterDemo,exitDemo,rememberDemoPreference} from './demoSession';
jest.mock('./demoSession',()=>({
  DEMO_SESSION_KEY:'mode-test',
  DEMO_TRANSITION_KEY:'transition-test',
  canLaunchDemo:auth=>auth?.allowed===true,
  isDemoEntryOrigin:()=>true,
  enterDemo:jest.fn(),
  exitDemo:jest.fn(),
  rememberDemoPreference:jest.fn()
}));
const html='<div id="root"></div><div hidden id="console-demo-transition"><span data-demo-transition-label></span></div>';
beforeEach(()=>{
 jest.useFakeTimers();sessionStorage.clear();document.body.innerHTML=html;
 enterDemo.mockReset();exitDemo.mockReset();rememberDemoPreference.mockReset();
});
afterEach(()=>{jest.useRealTimers();document.body.innerHTML='';});
test('pre-navigation feedback, duplicate suppression, and storage/authorization failure recovery',async()=>{
 const auth={allowed:true};enterDemo.mockReturnValue(false);
 const attempt=beginDemoModeTransition('enter',{getAuth:()=>auth,remember:true});
 const overlay=document.getElementById('console-demo-transition');
 expect(overlay.hidden).toBe(false);
 expect(overlay.textContent).toContain('Entering Demo');
 expect(document.getElementById('root').hasAttribute('inert')).toBe(true);
 expect(await beginDemoModeTransition('enter',{getAuth:()=>auth})).toBe(false);
 expect(enterDemo).not.toHaveBeenCalled();
 finishDemoArrival();expect(overlay.hidden).toBe(false);
 jest.advanceTimersByTime(170);
 expect(await attempt).toBe(false);
 expect(overlay.hidden).toBe(true);
 expect(document.getElementById('root').hasAttribute('inert')).toBe(false);
 expect(sessionStorage.getItem(DEMO_TRANSITION_KEY)).toBeNull();
 expect(rememberDemoPreference).not.toHaveBeenCalled();
});
test('a storage-denied entry does not begin a navigation',async()=>{
 const spy=jest.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('denied')});
 try{expect(await beginDemoModeTransition('enter',{getAuth:()=>({allowed:true})})).toBe(false);expect(enterDemo).not.toHaveBeenCalled();}
 finally{spy.mockRestore();}
});
test('committed arrival removes bootstrap overlay and unlocks route',()=>{
 const overlay=document.getElementById('console-demo-transition');overlay.dataset.phase='arriving';overlay.hidden=false;
 document.getElementById('root').setAttribute('inert','');
 finishDemoArrival();expect(overlay.hidden).toBe(true);expect(document.getElementById('root').hasAttribute('inert')).toBe(false);
});

test('accepted exit that stalls restores the old marker and becomes retryable',async()=>{
 sessionStorage.setItem(DEMO_SESSION_KEY,'synthetic');
 exitDemo.mockImplementation(()=>{sessionStorage.removeItem(DEMO_SESSION_KEY);return true;});
 const onFailure=jest.fn();
 const attempt=beginDemoModeTransition('exit',{onFailure});
 jest.advanceTimersByTime(170);
 expect(await attempt).toBe(true);
 expect(sessionStorage.getItem(DEMO_SESSION_KEY)).toBeNull();
 jest.advanceTimersByTime(15000);
 expect(sessionStorage.getItem(DEMO_SESSION_KEY)).toBe('synthetic');
 expect(sessionStorage.getItem(DEMO_TRANSITION_KEY)).toBeNull();
 expect(onFailure).toHaveBeenCalledTimes(1);
 expect(document.getElementById('console-demo-transition').hidden).toBe(true);
});