import {localReviewEnabled} from '../../../lib/supabase';

// No path to this service in hosted or live Console. The loopback companion
// owns provider credentials. No record data, scope IDs, or session tokens cross.
export const iviLanguagePreview = localReviewEnabled && process.env.REACT_APP_IVI_LANGUAGE_PREVIEW === 'true';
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
  if(!iviLanguagePreview||!question?.trim()||question.length>160)return null;
  // Must never send obvious personal identifiers; only synthetic test questions
  // should be typed in this explicitly labeled preview.
  if(/https?:\/\/|\b(?:[a-f0-9]{8}-[a-f0-9]{4}-|sk-[\w-]{8,}|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\d{7,})|\b(?:bearer|password|ssn)\b/i.test(question))return null;
  const timeout=new AbortController(),timer=setTimeout(()=>timeout.abort(),14000);
  const abort=()=>timeout.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
  try{
    const response=await fetch('http://127.0.0.1:4901/ivi-intent',{method:'POST',headers:{'Content-Type':'application/json','x-ivi-preview':'synthetic'},body:JSON.stringify({question,context,activeGroup:groups.includes(activeGroup)?activeGroup:'auto',activeTopic:topics.includes(activeTopic)?activeTopic:'none'}),signal:timeout.signal,credentials:'omit',cache:'no-store'});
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
      return finished&&!buffer.trim()&&!timeout.signal.aborted?terminal:null;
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
