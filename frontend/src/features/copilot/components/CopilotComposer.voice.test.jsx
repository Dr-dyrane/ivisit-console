import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {CopilotComposer} from './CopilotComposer';
jest.mock('../../../lib/supabase',()=>({demoPreviewEnabled:false}));
let mockAuth={user:{id:'a'},profile:{id:'a',role:'org_admin',organization_id:'org'}};
jest.mock('../../../contexts/AuthContext',()=>({useAuth:()=>mockAuth}));
let engine,host,root,ask,secure,previous,previousPrefixed;
class LocalRecognizer {
 static available=jest.fn(async()=> 'available');
 constructor(){engine=this;this.processLocally=false;this.start=jest.fn(()=>this.onstart?.());this.abort=jest.fn();}
}
const button=label=>host.querySelector(`button[aria-label="${label}"]`);
const render=async disabled=>act(async()=>root.render(<CopilotComposer onAsk={ask} disabled={disabled}/>));
const click=async label=>act(async()=>button(label).click());
const result=text=>({resultIndex:0,results:[Object.assign([{transcript:text}],{isFinal:true})]});
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;secure=Object.getOwnPropertyDescriptor(window,'isSecureContext');Object.defineProperty(window,'isSecureContext',{configurable:true,value:true});previous=window.SpeechRecognition;previousPrefixed=window.webkitSpeechRecognition;window.SpeechRecognition=LocalRecognizer;window.webkitSpeechRecognition=undefined;LocalRecognizer.available.mockClear();LocalRecognizer.available.mockResolvedValue('available');engine=null;mockAuth={user:{id:'a'},profile:{id:'a',role:'org_admin',organization_id:'org'}};ask=jest.fn();host=document.createElement('div');document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();window.SpeechRecognition=previous;window.webkitSpeechRecognition=previousPrefixed;if(secure)Object.defineProperty(window,'isSecureContext',secure);else delete window.isSecureContext;});
test('explicit mic activation requires local recognition, transcript is editable and never auto-sent',async()=>{
 await render(false);expect(engine).toBeNull();await click('Dictate question');
 expect(engine.processLocally).toBe(true);expect(LocalRecognizer.available).toHaveBeenCalledWith(expect.objectContaining({processLocally:true}));expect(engine.start).toHaveBeenCalledTimes(1);
 expect(host.textContent).toContain('Listening on this device');await act(async()=>engine.onresult(result('Show requests')));
 expect(engine.abort).toHaveBeenCalledTimes(1);expect(host.querySelector('textarea').value).toBe('Show requests');expect(ask).not.toHaveBeenCalled();
 await click('Send message');expect(ask).toHaveBeenCalledWith('Show requests');
});
test('missing local language pack never starts cloud or microphone',async()=>{
 LocalRecognizer.available.mockResolvedValue('downloadable');await render(false);await click('Dictate question');expect(engine.start).not.toHaveBeenCalled();expect(host.textContent).toContain('On-device dictation is unavailable');expect(host.querySelector('textarea').disabled).toBe(false);
});
test('no local API is an honest fallback',async()=>{
 window.SpeechRecognition=undefined;await render(false);await click('Dictate question');expect(engine).toBeNull();expect(host.textContent).toContain('On-device dictation is unavailable');
});
test('permission denial is recoverable and no text is submitted',async()=>{
 await render(false);await click('Dictate question');await act(async()=>engine.onerror({error:'not-allowed'}));expect(host.textContent).toContain('Microphone access is off');expect(ask).not.toHaveBeenCalled();expect(button('Dictate question')).not.toBeNull();
});
test('scope change aborts recording, drops prior text and rejects late transcript',async()=>{
 await render(false);await click('Dictate question');const stale=engine.onresult;mockAuth={...mockAuth,isIsolatedDemo:true};await render(false);expect(engine.abort).toHaveBeenCalled();await act(async()=>stale(result('private transcript')));expect(host.querySelector('textarea').value).toBe('');expect(ask).not.toHaveBeenCalled();
});
test('disable, stop and unmount prevent stale recognition',async()=>{
 await render(false);await click('Dictate question');const stale=engine.onresult;await click('Stop dictation');expect(engine.abort).toHaveBeenCalled();await act(async()=>stale(result('late')));expect(host.querySelector('textarea').value).toBe('');await click('Dictate question');await render(true);expect(engine.abort).toHaveBeenCalled();expect(button('Dictate question').disabled).toBe(true);
});
