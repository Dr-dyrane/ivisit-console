import {readWords} from '../conversationLanguage';
import { READ_TOOLS } from '../registry/iviToolRegistry';
import { buildReviewAnswer, buildCompletedRideAnswer } from '../requestConversation';

// A turn only accepts a resolved intent. Record identity comes exclusively
// from the current in-memory selection or a freshly authorized read.
const denied = () => ({title:'Access unavailable',body:'This check isn’t available in your current workspace.'});
const unavailable = () => ({title:'Unable to verify',body:'The check did not finish. Try again or open Requests.'});
const requestOps = new Set(['oldest','wait','rest','inspect','open','assign','why']);
const cancelled = () => new DOMException('Stopped','AbortError');

// Only unambiguous, local requests become typed read intents. Explicit write
// requests still go through the existing draft/confirmation workflow.
export function dispatchQuestion(question, inQueue=false) {
  const q=String(question||'').trim().toLowerCase().replace(/[.?!]+$/,'').replace(/[,]/g,' ').replace(/\s+/g,' ')
    .replace(/^(?:please |hey ivi |ivi )+/,'').replace(/ please$/,'');
  if (/^(?:show|list|check|review)(?: me)? (?:the )?dispatch queue$/.test(readWords(q).replace(/\bdispatch que$/,'dispatch queue')))return {action:'queue'};
  if (/^(?:what (?:can|could) (?:i|we) dispatch(?: right now| now)?|(?:any|show|list) paid (?:rides|requests) without (?:a |an )?(?:unit|responder))$/.test(q))return {action:'queue'};
  if (/^(?:(?:can|could|would) you )?(?:show|list|check|review|which|what)(?: me)? (?:the )?(?:dispatch queue|dispatch readiness|(?:rides|requests) (?:are )?ready (?:to dispatch|for dispatch)|paid unassigned rides)$/.test(q) ||
      /^(?:which|what) (?:rides|requests) (?:can (?:we|i) dispatch|need (?:a )?responder|are awaiting dispatch)$/.test(q)) {
    return {action:'queue'};
  }
  if (inQueue) {
    if (/^(?:refresh|reload|show|list|review)(?: the)? (?:queue|rides|requests)(?: again)?$/.test(q) || /^(?:refresh|show all|show the rest|back to (?:the )?queue)$/.test(q)) return {action:'queue'};
    const position=q.match(/^(?:(?:can|could) you )?(?:(check|inspect|open|show|review)(?: readiness for)? |what about |how about |let's check )?(?:the )?(first|second|third|fourth|1st|2nd|3rd|4th)(?: one| ride| request)?$/);
    // Codex phrasing: additional exact read-only requests, never repaired open/navigation.
    const readPosition=q.match(/^(?:no |actually )?(?:please )?(?:(?:check|inspect|show|how about|what about|select) (?:the )?(?:number |ride |request )?(first|second|third|fourth|one|two|three|four|1st|2nd|3rd|4th|[1-4])(?: one| ride| request)?(?: instead)?|is (?:the )?(first|second|third|fourth) (?:one|ride|request) ready|can we try (?:the )?(first|second|third|fourth) (?:one|ride|request))$/);
    if(readPosition && !position){
      const value=readPosition.slice(1).find(Boolean);
      const index=[['first','one','1','1st'],['second','two','2','2nd'],['third','three','3','3rd'],['fourth','four','4','4th']].findIndex(words=>words.includes(value));
      return {action:'checkRide',index};
    }
    if(position){
      const ordinal=['first','second','third','fourth'].indexOf(position[2]);
      return {action:position[1]==='open'?'openRide':'checkRide',index:ordinal<0?Number(position[2][0])-1:ordinal};
    }
    if (/^(?:open|show me|view) (?:it|that one|this ride|the selected (?:ride|request)|the request)$/.test(q))return {action:'openRide'};
    if (/^(?:check again|recheck(?: it)?|why|why not|can (?:we|i) dispatch (?:it|that one|this ride)|is (?:it|this ride|that one) ready|is there (?:a|an) (?:unit|ambulance|responder)(?: available)?|(?:check|inspect) (?:it|that one|this ride))$/.test(q))return {action:'checkRide'};
  }
  return null;
}

export async function runIviTurn({intent,seed,tools,readers,signal,isCurrent,onStage,trace,timeoutMs=14000}) {
  const used=new Set();
  const controller=new AbortController();
  let timer, rejectStop;
  const interrupted=new Promise((_,reject)=>{rejectStop=reject;});
  const stop=()=>{controller.abort();rejectStop(cancelled());};
  const check=()=>{if(signal.aborted||!isCurrent())throw cancelled();};
  const read=async (key,id)=>{
    check();
    const tool=READ_TOOLS[key];
    if (!tool || !tools.canRead(key))return {availability:'denied'};
    if (used.has(key)||used.size>=3)throw new Error('Read limit');
    used.add(key);
    onStage?.(tool.stage);
    const start=Date.now();
    let outcome='failed';
    try {
      const result=await Promise.race([readers[key](controller.signal,id),interrupted]);
      check();
      if(!tools.canRead(key))return {availability:'denied'};
      outcome=result?.availability==='denied'?'denied':'returned';
      return result;
    } finally {
      trace?.({tool:key,outcome,elapsedMs:Date.now()-start});
    }
  };

  async function dispatch(){
    if(intent.action!=='queue' && (!seed.dispatchMode || (intent.index!=null &&
      (!Number.isInteger(intent.index)||intent.index<0||intent.index>3))))return {answer:denied()};
    const queue=await read('dispatchQueue');
    if(queue?.availability==='denied')return {answer:denied()};
    if(queue?.availability!=='available'||!Array.isArray(queue.rows)||!Number.isSafeInteger(queue.count)||
      queue.count<0||queue.rows.length!==Math.min(4,queue.count)||
      queue.rows.some(row=>!row?.id||!row.label)||new Set(queue.rows.map(row=>row.id)).size!==queue.rows.length)throw new Error('Invalid queue');
    const refs=queue.rows.map(row=>row.id);
    const rows=queue.rows.map(row=>({id:row.id,displayId:row.label,serviceType:'ambulance',dispatchCandidate:true}));
    const observedAt=new Date().toISOString();
    const list=(title,body)=>({answer:{title,body,rows},refs,queueCount:queue.count,observedAt});
    if(!refs.length)return list('No rides to check','No paid, unassigned rides were found in this dispatch queue.');
    if(intent.action==='queue')return list('Dispatch queue', (queue.count>4?'Showing 4 of '+queue.count+' rides. ':'')+'Choose a paid, unassigned ride to check for a ready responder.');
    if((Number.isSafeInteger(seed.queueCount)&&queue.count!==seed.queueCount) || refs.length!==seed.refs?.length || refs.some((id,i)=>id!==seed.refs[i])){
      return list('The queue changed','Choose from the updated list before continuing.');
    }
    // Ordinals refer to the currently shown result, not a hidden queue row.
    // The full original queue stays pinned for the freshness check above.
    const visible=seed.selectedId?[seed.selectedId]:seed.refs;
    const id=intent.index==null?seed.selectedId:visible[intent.index];
    const row=rows.find(item=>item.id===id);
    if(!row)return list('Which ride?','Select a ride to check readiness.');
    if(intent.action==='openRide')return {answer:{title:row.displayId,body:'Opening this request.',openId:id},refs,queueCount:queue.count,selectedId:id,observedAt};
    const match=await read('readiness',id);
    if(match?.availability==='denied')return {answer:denied()};
    if(match?.availability==='no_match'&&match.requestId===id)return {answer:{title:'No ready responder found',body:'No eligible unit was found in the checked fleet. No offer was sent. Review fleet readiness or retry when availability changes.',rows:[row],handoff:'requests'},selectedId:id,refs,queueCount:queue.count,observedAt};
    if(match?.requestId!==id||!match.ambulanceId||!match.ambulanceLabel||!Number.isFinite(Date.parse(match.checkedAt)))throw new Error('Unverified match');
    return {answer:{title:row.displayId,body:match.ambulanceLabel+' passed the readiness check. No offer was sent. Prepare an offer or open the request.',rows:[row],ready:true},
      selectedId:id,refs,queueCount:queue.count,observedAt:match.checkedAt};
  }

  try {
    check();
    signal.addEventListener('abort',stop,{once:true});
    timer=setTimeout(stop,timeoutMs);
    if(['queue','checkRide','openRide'].includes(intent.action))return await dispatch();
    if(intent.action==='completed'||intent.action==='openCompleted'){
      const opening=intent.action==='openCompleted';
      const selected=opening&&seed.completedMode&&seed.completedEvidence?.availability==='available'
        ? seed.completedEvidence.rows?.find(row=>row.id===intent.recordId):null;
      if(opening&&!selected)return {answer:denied()};
      const evidence=await read('completed');
      const answer=buildCompletedRideAnswer(evidence);
      if(!opening||evidence?.availability!=='available')return {answer,evidence};
      const fresh=!evidence.unrankable&&evidence.rows?.find(row=>row.id===selected.id&&row.completedAt===selected.completedAt);
      if(!fresh)return {answer:{...answer,title:'Completed rides changed',body:'The latest completion has changed. Review the updated result before opening a ride.'},evidence};
      return {answer:{title:fresh.displayId||'Completed ride',body:'Opening this request.',openId:fresh.id},evidence};
    }
    if(!Object.hasOwn(seed.groups,intent.group)||!requestOps.has(intent.action)||!['requests','approvals'].includes(intent.group)||
       (intent.index!=null&&(!Number.isInteger(intent.index)||intent.index<0||intent.index>3)))return {answer:denied()};
    if(intent.group==='approvals'&&!tools.command('approvals'))return {answer:denied()};
    if(intent.group==='approvals')return {answer:buildReviewAnswer(intent,seed,null)};
    if(intent.action==='assign'&&!tools.command('dispatch'))return {answer:denied()};
    const evidence=await read('review');
    const answer=buildReviewAnswer(intent,seed,evidence);
    if(intent.action==='assign'&&answer.handoff==='requests'&&evidence?.complete&&evidence.count>0){
      const row=answer.rows?.[0];
      if(!row)return {evidence,answer:{title:'Which request?',body:'Inspect a request before checking dispatch.',rows:evidence.rows}};
      const body=row.serviceType==='ambulance'?'This ride is still awaiting approval. Dispatch requires a paid ride in progress.':
        row.serviceType==='bed'?'This is a bed request. Ambulance dispatch applies to rides.':'I can’t verify an eligible ambulance request.';
      return {evidence,answer:{title:row.displayId||'Request review',body,rows:[row]}};
    }
    return {answer,evidence};
  } catch (error) {
    check();
    return {answer:used.has('readiness')?
      {title:'Readiness not confirmed',body:'Check the current request and fleet status before proceeding. No offer was sent.',handoff:'requests'}:unavailable()};
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort',stop);
  }
}
