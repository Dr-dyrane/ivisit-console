import {localReviewEnabled,demoPreviewEnabled,supabase} from '../../../lib/supabase';
import {extractPublicGuideSignals} from './publicGuideSignals';

// The loopback companion owns preview credentials. The independent live
// guide path sends only public workflow signals to the App-owned receiver.
export const iviLanguagePreview = localReviewEnabled && process.env.REACT_APP_IVI_LANGUAGE_PREVIEW === 'true';
// Live guide interpretation remains separately disabled until hosted verification.
export const iviLiveGuideEnabled = !demoPreviewEnabled && process.env.REACT_APP_IVI_LIVE_GUIDE_ENABLED === 'true';
export const iviGuideLanguageEnabled = iviLanguagePreview || iviLiveGuideEnabled;
const topics=['add-hospital','beds','pricing','fleet','schedules','approvals','visits','support','payments','settings','requests','dispatch','map'];
const actions=['oldest','wait','why','rest','inspect','open','assign'];
const groups=['requests','approvals','auto'];
export function validateIviIntent(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!=='action,group,kind,ordinal,topic')return null;
  const {kind,topic,action,group,ordinal}=value;
  if(!['review','guide','unsupported'].includes(kind)||![...topics,'none'].includes(topic)||![...actions,'none'].includes(action)||!groups.includes(group)||!Number.isInteger(ordinal)||ordinal< -1||ordinal>3)return null;
  if(kind==='review'&&(topic!=='none'||action==='none'||(!['inspect','open'].includes(action)&&ordinal!==-1)))return null;
  if(kind==='guide'&&(topic==='none'||action!=='none'||group!=='auto'||ordinal!==-1))return null;
  if(kind==='unsupported'&&(topic!=='none'||action!=='none'||group!=='auto'||ordinal!==-1))return null;
  return value;
}
export async function interpretIviQuestion(question,{context='guide',activeGroup='auto',activeTopic='none',signal,onProgress}={}){
  if(!iviLanguagePreview&&!(iviLiveGuideEnabled&&context==='guide'))return null;
  if(!question?.trim()||question.length>160)return null;
  const publicInput=iviLanguagePreview?null:extractPublicGuideSignals(question,activeTopic);
  if(!iviLanguagePreview&&!publicInput)return null;
  // Must never send obvious personal identifiers; only synthetic test questions
  // should be typed in this explicitly labeled preview.
  if(/https?:\/\/|\b(?:[a-f0-9]{8}-[a-f0-9]{4}-|sk-[\w-]{8,}|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\d{7,})|\b(?:bearer|password|ssn)\b/i.test(question))return null;
  const timeout=new AbortController(),timer=setTimeout(()=>timeout.abort(),14000);
  const abort=()=>timeout.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
  try{
    let response, guideToken;
    if(iviLanguagePreview){
      response=await fetch('http://127.0.0.1:4901/ivi-intent',{method:'POST',headers:{'Content-Type':'application/json','x-ivi-preview':'synthetic'},body:JSON.stringify({question,context,activeGroup:groups.includes(activeGroup)?activeGroup:'auto',activeTopic:topics.includes(activeTopic)?activeTopic:'none'}),signal:timeout.signal,credentials:'omit',cache:'no-store'});
    }else{
      const endpoint=new URL('/functions/v1/ivi-intent',process.env.REACT_APP_SUPABASE_URL);
      if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password)return null;
      const {data,error}=await supabase.auth.getSession();const accessToken=data?.session?.access_token;
      if(error||!accessToken||timeout.signal.aborted)return null;
      guideToken=accessToken;
      response=await fetch(endpoint.href,{method:'POST',headers:{'Content-Type':'application/json','x-ivi-preview':'live-guide',authorization:'Bearer '+accessToken,apikey:process.env.REACT_APP_SUPABASE_ANON_KEY},body:JSON.stringify(publicInput),signal:timeout.signal,credentials:'omit',cache:'no-store',redirect:'error'});
    }
    if(!response.ok||!response.body||!response.headers.get('content-type')?.startsWith('application/x-ndjson'))return null;
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',total=0,terminal=null,finished=false;
    try{
      while(true){
        const {done,value}=await reader.read();if(done)break;
        total+=value.byteLength;if(total>8192)return null;
        buffer+=decoder.decode(value,{stream:true});
        const lines=buffer.split('\n');buffer=lines.pop();
        for(const line of lines){if(!line.trim())continue;const event=JSON.parse(line);
          if(finished)return null;
          if(event.type==='progress'&&['interpreting','fallback'].includes(event.stage))onProgress?.(event.stage);
          else if(event.type==='intent'){terminal=validateIviIntent(event.intent);finished=true;}
          else if(event.type==='unavailable'){finished=true;}
          else return null;
        }
      }
      if(guideToken){
        const current=await supabase.auth.getSession();
        if(current.error||current.data?.session?.access_token!==guideToken)return null;
      }
      return finished&&!buffer.trim()&&!timeout.signal.aborted&&(iviLanguagePreview||terminal?.kind==='guide'||terminal?.kind==='unsupported')?terminal:null;
    }finally{await reader.cancel().catch(()=>{});}
  }catch{return null;}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
export function reviewIntentFromModel(value,seed){
  if(value?.kind!=='review'||!seed)return null;
  // A model alone may never navigate. An inferred open becomes an inspection
  // card; the operator can explicitly open the canonical record afterwards.
  const action=value.action==='open'?'inspect':value.action;
  const index=value.ordinal<0?null:value.ordinal;
  const possible=Object.keys(seed.groups||{});
  const group=value.group!=='auto'?value.group:seed.activeGroup||(possible.length===1?possible[0]:null);
  if(!group||!possible.includes(group))return possible.length?{action:'clarify',choices:possible,next:{action,index}}:null;
  return {action,group,index};
}
