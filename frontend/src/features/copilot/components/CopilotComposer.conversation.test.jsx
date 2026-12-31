import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {CopilotComposer} from './CopilotComposer';
import {privateVoiceReply,findLocalVoice} from '../hooks/useIviVoiceConversation';
jest.mock('../../../lib/supabase',()=>({demoPreviewEnabled:false}));
let mockAuth={user:{id:'a'},profile:{id:'a',role:'org_admin',organization_id:'org'}};
jest.mock('../../../contexts/AuthContext',()=>({useAuth:()=>mockAuth}));
let host,root,ask,engine,synth,utterance,events,descriptors;
const local={localService:true,lang:'en-US',default:false},remote={localService:false,lang:'en-US',default:true};
class Recognition{static available=jest.fn(async()=> 'available');constructor(){engine=this;this.processLocally=false;this.start=jest.fn(()=>{events.push('listen');this.onstart?.()});this.abort=jest.fn(()=>events.push('abort-mic'));}}
class Utterance{constructor(text){this.text=text;utterance=this;}}
function Harness({privateReply=false,pending=false}){const [reply,setReply]=useState({key:0,text:'Old answer, do not speak'});return <CopilotComposer onAsk={q=>{ask(q);setReply(previous=>({key:previous.key+1,text:privateReply?privateVoiceReply:'Open Settings to manage your account.',pending}));}} voiceReply={reply}/>;}
const button=name=>host.querySelector(`button[aria-label="${name}"]`);
const click=async name=>act(async()=>button(name).click());
const type=async value=>act(async()=>{const input=host.querySelector('textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));});
const render=async props=>act(async()=>root.render(<Harness {...props}/>));
const result=text=>({resultIndex:0,results:[Object.assign([{transcript:text}],{isFinal:true})]});
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;events=[];engine=utterance=null;ask=jest.fn();Recognition.available.mockResolvedValue('available');synth={speaking:false,pending:false,paused:false,getVoices:jest.fn(()=>[remote,local]),speak:jest.fn(()=>events.push('speak')),cancel:jest.fn(()=>events.push('cancel-speech'))};
 descriptors=Object.fromEntries(['isSecureContext','SpeechRecognition','webkitSpeechRecognition','speechSynthesis','SpeechSynthesisUtterance'].map(k=>[k,Object.getOwnPropertyDescriptor(window,k)]));
 for(const [key,value] of Object.entries({isSecureContext:true,SpeechRecognition:Recognition,webkitSpeechRecognition:undefined,speechSynthesis:synth,SpeechSynthesisUtterance:Utterance}))Object.defineProperty(window,key,{value,writable:true,configurable:true});
 mockAuth={user:{id:'a'},profile:{id:'a',role:'org_admin',organization_id:'org'}};host=document.createElement('div');document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();for(const [key,descriptor] of Object.entries(descriptors)){if(descriptor)Object.defineProperty(window,key,descriptor);else delete window[key];}});
test('explicit conversation mode reads a new answer, no old reply, no auto-send, local voice only',async()=>{
 await render();expect(synth.speak).not.toHaveBeenCalled();await click('Start voice conversation');expect(synth.speak).not.toHaveBeenCalled();expect(engine).toBeNull();
 await click('Dictate question');await act(async()=>engine.onresult(result('Help with Settings')));expect(ask).not.toHaveBeenCalled();expect(synth.speak).not.toHaveBeenCalled();
 await click('Send message');expect(ask).toHaveBeenCalledWith('Help with Settings');expect(synth.speak).toHaveBeenCalledTimes(1);expect(utterance.text).toBe('Open Settings to manage your account.');expect(utterance.voice).toEqual(local);expect(events).toEqual(['listen','abort-mic','speak']);
 await click('Interrupt Ivi and dictate');expect(events.slice(-2)).toEqual(['cancel-speech','listen']);await click('End voice conversation');expect(engine.abort).toHaveBeenCalled();expect(button('Start voice conversation')).not.toBeNull();
});
test('typing while voice conversation is off stays silent; remote-only voice is never used',async()=>{
 await render();await type('Settings');await click('Send message');expect(synth.speak).not.toHaveBeenCalled();
 synth.getVoices.mockReturnValue([remote]);await click('Start voice conversation');await type('Settings again');await click('Send message');expect(synth.speak).not.toHaveBeenCalled();expect(host.textContent).toContain('No local speaking voice is available');
});
test('private operational response is a generic read-on-screen cue; scope change stops and revokes mode',async()=>{
 await render({privateReply:true});await click('Start voice conversation');await type('Read request');await click('Send message');expect(utterance.text).toBe(privateVoiceReply);const late=utterance.onend;
 mockAuth={...mockAuth,isIsolatedDemo:true};await render({privateReply:true});expect(synth.cancel).toHaveBeenCalled();expect(button('Start voice conversation')).not.toBeNull();await act(async()=>late());expect(synth.speak).toHaveBeenCalledTimes(1);
});
test('close, blur or pending reply does not start speech',async()=>{
 await render({pending:true});await click('Start voice conversation');await type('Review');await click('Send message');expect(synth.speak).not.toHaveBeenCalled();await act(async()=>window.dispatchEvent(new Event('blur')));expect(button('Start voice conversation')).not.toBeNull();
});

test('prefer conversational local preset, never a remote voice with the desired name',()=>{
 const preferred={name:'Shelley (English (United States))',lang:'en-US',localService:true};
 const alternate={name:'Tessa',lang:'en-ZA',localService:true};
 const remoteNamed={name:'Shelley',lang:'en-US',localService:false,default:true};
 expect(findLocalVoice({getVoices:()=>[remoteNamed,local,alternate,preferred]},'en-US')).toBe(preferred);
 expect(findLocalVoice({getVoices:()=>[remoteNamed,local,alternate]},'en')).toBe(alternate);
 expect(findLocalVoice({getVoices:()=>[remoteNamed]},'en-US')).toBeNull();
});
