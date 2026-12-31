import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useIviPromptVoice} from './useIviPromptVoice';
let host,root,synth,last,before;
const local={localService:true,lang:'en-US',default:true};
class Utterance{constructor(text){this.text=text;last=this;}}
function Probe(props){const voice=useIviPromptVoice(props);return <><button onClick={voice.toggle}>{voice.enabled?'Off':'On'}</button><span>{voice.speaking?'speaking':''}{voice.message}</span></>;}
const render=async props=>act(async()=>root.render(<Probe scope="a" blocked={false} {...props}/>));
const click=async()=>act(async()=>host.querySelector('button').click());
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;synth={speaking:false,pending:false,paused:false,getVoices:()=>[local],speak:jest.fn(),cancel:jest.fn()};before=[window.speechSynthesis,window.SpeechSynthesisUtterance];Object.defineProperty(window,'speechSynthesis',{value:synth,writable:true,configurable:true});Object.defineProperty(window,'SpeechSynthesisUtterance',{value:Utterance,writable:true,configurable:true});host=document.createElement('div');document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();window.speechSynthesis=before[0];window.SpeechSynthesisUtterance=before[1];});
test('no mount/reload audio; deliberate opt-in speaks current visible prompt and subsequent unseen prompt once',async()=>{
 await render({promptKey:1,prompt:'Hi, I’m Ivi. What should I call you?'});expect(synth.speak).not.toHaveBeenCalled();await click();expect(last.text).toContain('What should I call you?');expect(last.voice).toEqual(local);expect(last.rate).toBe(.92);
 await act(async()=>last.onend());await render({promptKey:2,prompt:'What’s your work email?'});expect(last.text).toBe('What’s your work email?');expect(synth.speak).toHaveBeenCalledTimes(2);
 await render({promptKey:1,prompt:'Hi, I’m Ivi. What should I call you?'});expect(synth.speak).toHaveBeenCalledTimes(2);expect(synth.cancel).toHaveBeenCalled();
});
test('credential step, help dialog, scope and tab blur stop; resume requires new opt-in',async()=>{
 await render({promptKey:1,prompt:'First prompt'});await click();await render({promptKey:2,prompt:null});expect(synth.cancel).toHaveBeenCalled();expect(synth.speak).toHaveBeenCalledTimes(1);
 await render({promptKey:3,prompt:'Visible next',blocked:true});expect(host.textContent).toContain('On');await render({promptKey:3,prompt:'Visible next'});expect(synth.speak).toHaveBeenCalledTimes(1);await click();expect(synth.speak).toHaveBeenCalledTimes(2);
 await act(async()=>window.dispatchEvent(new Event('blur')));expect(host.textContent).toContain('On');await render({promptKey:4,prompt:'Again'});expect(synth.speak).toHaveBeenCalledTimes(2);
 await click();await render({promptKey:5,prompt:'Other account',scope:'b'});expect(synth.speak).toHaveBeenCalledTimes(3);expect(host.textContent).toContain('On');
});
