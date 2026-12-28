import { READ_TOOLS } from '../registry/iviToolRegistry';
import { buildReviewAnswer, buildCompletedRideAnswer } from '../requestConversation';

// A turn only accepts a resolved intent. Record identity comes exclusively
// from the current in-memory selection or a freshly authorized read.
const denied = () => ({title:'Access unavailable',body:'This check isn’t available in your current workspace.'});
const unavailable = () => ({title:'Unable to verify',body:'The check did not finish. Try again or open Requests.'});
const requestOps = new Set(['oldest','wait','rest','inspect','open','assign','why']);
const cancelled = () => new DOMException('Stopped','AbortError');

export function dispatchQuestion(question, inQueue=false) {
  const q=question.trim().toLowerCase().replace(/[.?!]+$/,'').replace(/\s+/g,' ');
  if (/^(?:please )?(?:show|list|check|review|which|what)(?: me)? (?:the )?(?:dispatch queue|dispatch readiness|(?:rides|requests) (?:are )?ready (?:to dispatch|for dispatch)|paid unassigned rides)$/.test(q)) {
    return {action:'queue'};
  }
  if (inQueue) {
    const match=q.match(/^(check|inspect|open|show)(?: readiness for)? (?:the )?(first|second|third|fourth)(?: one| ride| request)?$/);
    if(match)return {action:match[1]==='open'?'openRide':'checkRide',index:['first','second','third','fourth'].indexOf(match[2])};
    if (/^(?:check again|why|can we dispatch (?:it|that one)|is it ready)$/.test(q))return {action:'checkRide'};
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
    const list=(title,body)=>({answer:{title,body,rows},refs,observedAt});
    if(!refs.length)return list('No rides to check','No paid, unassigned rides were found in this dispatch queue.');
    if(intent.action==='queue')return list('Dispatch queue', (queue.count>4?'Showing 4 of '+queue.count+' rides. ':'')+'Choose a paid, unassigned ride to check for a ready responder.');
    if(refs.length!==seed.refs?.length || refs.some((id,i)=>id!==seed.refs[i])){
      return list('The queue changed','Choose from the updated list before continuing.');
    }
    const id=intent.index==null?seed.selectedId:seed.refs[intent.index];
    const row=rows.find(item=>item.id===id);
    if(!row)return list('Which ride?','Select a ride to check readiness.');
    if(intent.action==='openRide')return {answer:{title:row.displayId,body:'Opening this request.',openId:id},refs,selectedId:id,observedAt};
    const match=await read('readiness',id);
    if(match?.availability==='denied')return {answer:denied()};
    if(match?.requestId!==id||!match.ambulanceId||!match.ambulanceLabel||!Number.isFinite(Date.parse(match.checkedAt)))throw new Error('Unverified match');
    return {answer:{title:row.displayId,body:match.ambulanceLabel+' passed the readiness check. No offer was sent. Open the request to review dispatch.',rows:[row],ready:true},
      selectedId:id,refs,observedAt:match.checkedAt};
  }

  try {
    check();
    signal.addEventListener('abort',stop,{once:true});
    timer=setTimeout(stop,timeoutMs);
    if(['queue','checkRide','openRide'].includes(intent.action))return await dispatch();
    if(intent.action==='completed'){
      const evidence=await read('completed');
      return {answer:buildCompletedRideAnswer(evidence),evidence};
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
