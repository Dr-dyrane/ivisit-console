import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useIviPromptVoice,iviPromptClip,iviVoiceAmplitude,IVI_STEP_SETTLE_MS} from './useIviPromptVoice';
let host,root,last,previous;
const clips=[];
class LocalAudio{constructor(src){last=this;this.src=src;this.play=jest.fn(async()=>{this.onplaying?.();});this.pause=jest.fn();clips.push(this);}}
function Probe(props){const voice=useIviPromptVoice(props);return <><button onClick={voice.toggle}>{voice.enabled?'Off':'On'}</button><span>{voice.speaking?'speaking':''}{voice.message}</span></>;}
const render=async props=>act(async()=>root.render(<Probe scope="a" blocked={false} {...props}/>));
const click=async()=>act(async()=>host.querySelector('button').click());
beforeEach(()=>{jest.useFakeTimers();globalThis.IS_REACT_ACT_ENVIRONMENT=true;last=null;clips.length=0;previous=window.Audio;window.Audio=LocalAudio;host=document.createElement('div');document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();window.Audio=previous;jest.useRealTimers();});
test('no mount audio; explicit coral starts exact Kelvin-style clip and unseen question follows once',async()=>{
 await render({promptKey:1,prompt:'Hi, I’m Ivi. What’s your name?'});expect(clips).toHaveLength(0);await click();expect(last.src).toBe('/ivi-narration/arrival.m4a');expect(last.play).toHaveBeenCalledTimes(1);expect(last.loop).toBe(false);
 await act(async()=>last.onended());expect(last.src).toBe('/ivi-narration/welcome.m4a');expect(last.play).toHaveBeenCalledTimes(2);
 await act(async()=>last.onended());await render({promptKey:2,prompt:'What’s your work email?'});expect(clips).toHaveLength(1);await act(async()=>jest.advanceTimersByTime(IVI_STEP_SETTLE_MS-1));expect(clips).toHaveLength(1);await act(async()=>jest.advanceTimersByTime(1));expect(last.src).toBe('/ivi-narration/work-email.m4a');expect(clips).toHaveLength(2);
 await render({promptKey:1,prompt:'Hi, I’m Ivi. What’s your name?'});expect(clips).toHaveLength(2);expect(last.pause).toHaveBeenCalled();
});
test('credential step, help, scope and tab blur stop; new opt-in required',async()=>{
 await render({promptKey:1,prompt:'What type of organization?'});await click();await render({promptKey:2,prompt:null});expect(last.pause).toHaveBeenCalled();expect(clips).toHaveLength(1);
 await render({promptKey:3,prompt:'Find your hospital',blocked:true});expect(host.textContent).toContain('On');await render({promptKey:3,prompt:'Find your hospital'});expect(clips).toHaveLength(1);await click();expect(clips).toHaveLength(2);
 await act(async()=>window.dispatchEvent(new Event('blur')));expect(host.textContent).toContain('On');await render({promptKey:4,prompt:'Registration details'});expect(clips).toHaveLength(2);
 await click();await render({promptKey:5,prompt:'Add documents',scope:'b'});expect(clips).toHaveLength(3);expect(host.textContent).toContain('On');
});
test('never produces media path for unknown prompt, private value or unscripted credential',()=>{
 expect(iviPromptClip('private@example.invalid')).toBeNull();expect(iviPromptClip('Choose a password.')).toBeNull();expect(iviPromptClip('__proto__')).toBeNull();
});
test('actual welcome amplitude follows its decoded silence and speech; no active clip returns zero',async()=>{
 await render({promptKey:1,prompt:'Hi, I’m Ivi. What’s your name?'});
 await click();
 expect(last.src).toBe('/ivi-narration/arrival.m4a');await act(async()=>last.onended());expect(last.src).toBe('/ivi-narration/welcome.m4a');
 expect(iviVoiceAmplitude('welcome',0)).toBe(0);
 expect(Math.max(...Array.from({length:80},(_,i)=>iviVoiceAmplitude('welcome',i*.025)))).toBeGreaterThan(.5);
 expect(iviVoiceAmplitude('welcome',100)).toBe(0);
 expect(iviVoiceAmplitude('unknown',1)).toBe(0);
});

test('stopping during the arrival prevents the greeting, even if an ended event was pending',async()=>{
 await render({promptKey:1,prompt:'Hi, I’m Ivi. What’s your name?'});await click();const stale=last.onended;await click();await act(async()=>stale());expect(last.src).toBe('/ivi-narration/arrival.m4a');expect(last.play).toHaveBeenCalledTimes(1);expect(last.pause).toHaveBeenCalled();
});

test('subsequent prompt waits, rapid steps cancel stale audio, and stop cancels pending narration',async()=>{
 await render({promptKey:1,prompt:'What type of organization?'});await click();expect(clips).toHaveLength(1);
 await render({promptKey:2,prompt:'Find your hospital'});await act(async()=>jest.advanceTimersByTime(350));expect(clips).toHaveLength(1);expect(last.pause).toHaveBeenCalled();
 await render({promptKey:3,prompt:'Registration details'});await act(async()=>jest.advanceTimersByTime(IVI_STEP_SETTLE_MS-1));expect(clips).toHaveLength(1);
 await act(async()=>jest.advanceTimersByTime(1));expect(last.src).toBe(iviPromptClip('Registration details'));expect(clips).toHaveLength(2);
 await render({promptKey:4,prompt:'Add documents'});await click();await act(async()=>jest.advanceTimersByTime(IVI_STEP_SETTLE_MS));expect(clips).toHaveLength(2);
});
test('overlay and blur cancel deferred prompts before they can play',async()=>{
 await render({promptKey:1,prompt:'What type of organization?'});await click();
 await render({promptKey:2,prompt:'Find your hospital'});await render({promptKey:2,prompt:'Find your hospital',blocked:true});await act(async()=>jest.advanceTimersByTime(IVI_STEP_SETTLE_MS));expect(clips).toHaveLength(1);
 await render({promptKey:2,prompt:'Find your hospital'});await click();expect(clips).toHaveLength(2);
 await render({promptKey:3,prompt:'Registration details'});await act(async()=>window.dispatchEvent(new Event('blur')));await act(async()=>jest.advanceTimersByTime(IVI_STEP_SETTLE_MS));expect(clips).toHaveLength(2);
});
