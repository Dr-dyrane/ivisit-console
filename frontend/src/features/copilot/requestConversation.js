import {readWords} from './conversationLanguage';
// Bounded deterministic intent resolution. This is not a language model.
// Active record references are ephemeral, never stored in the guide archive.
const numbers={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
const ordinals={first:0,second:1,third:2,fourth:3,fifth:4};
const normalized=question=>String(question||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();

// Do not convert negated or compound mutation requests into local reads or
// navigation. The dedicated workflow guide can explain these instead.
const conflictingReviewQuestion=q=>/\b(?:don t|do not|dont|never|not now|instead of|without opening|without checking)\b/.test(q)||
  /\b(?:and|then|also) (?:please |can you |should i |should we )?(?:cancel|delete|remove|retire|refund|approve|reject|submit|send|assign|dispatch|open|edit|change|update|add|create|book|pay)\b/.test(q);

// Exact, high-confidence commands avoid an unnecessary model round trip.
// The owning workflow still fetches fresh scoped evidence.
export function isDirectReviewQuestion(question) {
  const q=normalized(question);
  return /^(?:please )?(?:show (?:me )?(?:the )?(?:rest|remaining requests|other requests)|which (?:request|one) (?:came in first|was created first|has been waiting longest)|which request is oldest|why is (?:that one|it) still pending|why is (?:that one|it) waiting)$/.test(q);
}

export function resolveReviewIntent(question,referent) {
  const raw=normalized(question);
  const q=readWords(question);
  if(!referent||!q||conflictingReviewQuestion(raw)||conflictingReviewQuestion(q))return null;
  const wait=/\b(waiting longest|waited longest|longest wait|longest waiting|been waiting longest|how long has it waited|how long.*waiting)\b/.test(q);
  const earliest=/^(?:which|what) (?:came in first|was (?:received|created|submitted|logged) earliest|is the earliest request here|has the earliest timestamp)$/.test(q);
  const oldest=earliest||/\b(oldest|came in first|created first|submitted first|arrived first)\b/.test(q);
  const rest=/^(?:what else was on this list|show everyone else|anything besides that one|who else is in that queue|list everyone except that one)$/.test(q)||/^(?:please )?(?:(?:show|list|let me see)(?: me)? (?:the )?(?:other requests|other approvals|other rides|others|rest|remaining(?: requests| approvals| rides)?)|what about (?:the )?(?:others|rest|remaining requests))$/.test(q);
  const why=/^(?:please )?(?:why|why not|why (?:is|was) (?:it|that one|this request|the selected request) (?:still )?(?:pending|waiting|unassigned|not approved)|what happened(?: to (?:it|that one|this request))?)$/.test(q);
  const open=raw.match(/^(?:please )?open (?:the )?(first|second|third|fourth|1st|2nd|3rd|4th|[1-4])(?: one| request| ride| approval)?(?: please)?$/);
  const inspect=q.match(/^(?:please )?(?:tell me about|inspect|select|show) (?:the )?(first|second|third|fourth|1st|2nd|3rd|4th|[1-4])(?: one| request| ride| approval)?(?: please)?$/);
  const selected=/^(?:please )?open (?:that one|it|this request|request)$/.test(q);
  const assign=/^(?:please )?(?:assign|dispatch) (?:a |the )?(?:unit|ambulance|responder)(?: (?:to|for) (?:it|this request|that one))?$/.test(q)||/^(?:can (?:we|i) dispatch (?:it|this|that one|this request)|is (?:it|this|that one) ready for dispatch|check dispatch readiness for (?:it|this request))$/.test(q);
  if(!wait&&!oldest&&!rest&&!why&&!open&&!inspect&&!selected&&!assign)return null;
  if((wait||oldest)&&!earliest&&!/\b(?:request|requests|approval|approvals|ride|rides|one|ones|those|these|it|which|who)\b/.test(q))return null;
  if((wait||oldest)&&/\b(?:hospitals?|staff|users?|payments?|wallet|insurance|articles?|tickets?|appointments?|shifts?)\b/.test(q))return null;
  const action=wait?'wait':oldest?'oldest':rest?'rest':why?'why':open||selected?'open':inspect?'inspect':'assign';
  const explicitGroup=/\bapprovals?\b/.test(q)?'approvals':/\brequests?\b/.test(q)?'requests':null;
  const referenced=q.match(/\b(?:those|the|of) (\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/);
  const count=referenced?(numbers[referenced[1]]??Number(referenced[1])):null;
  const groups=Object.entries(referent.groups||{}).filter(([,n])=>Number.isSafeInteger(n));
  const possible=count!=null?groups.filter(([,n])=>n===count).map(([name])=>name):groups.map(([name])=>name);
  const group=explicitGroup||(count!=null&&action!=='rest'?(possible.length===1?possible[0]:null):(referent.activeGroup||(possible.length===1?possible[0]:null)));
  if(!group&&possible.length>1)return {action:'clarify',choices:possible,next:{action,index:(open||inspect)?(ordinals[(open||inspect)[1]]??Number.parseInt((open||inspect)[1],10)-1):null}};
  if(!group&&count!=null&&groups.length)return {action:'clarify',choices:groups.map(([name])=>name),next:{action,index:(open||inspect)?(ordinals[(open||inspect)[1]]??Number.parseInt((open||inspect)[1],10)-1):null}};
  if(!group)return {action:'unresolved'};
  return {action,group,index:(open||inspect)?(ordinals[(open||inspect)[1]]??Number.parseInt((open||inspect)[1],10)-1):null};
}

export const sameReviewMembers=(a,b)=>Boolean(a?.complete&&b?.complete&&a.count===b.count&&a.rows.length===b.rows.length&&
  a.rows.every(row=>b.rows.some(next=>row.id===next.id)));

const label=row=>row.displayId||'Request';
const validCreated=(row,observed)=>typeof row.createdAt==='string'&&Number.isFinite(Date.parse(row.createdAt))&&Date.parse(row.createdAt)<=observed;
const byAge=(a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)||a.id.localeCompare(b.id);
export const requestAgeText=(row,observedAt)=>{
  const observed=Date.parse(observedAt);
  if(!validCreated(row,observed))return 'Creation time unavailable';
  const minutes=Math.floor((observed-Date.parse(row.createdAt))/60000);
  return minutes<1?'Created just now':minutes<60?'Created '+minutes+' min ago':minutes<1440?'Created '+Math.floor(minutes/60)+' hr ago':'Created '+Math.floor(minutes/1440)+' d ago';
};

export function buildReviewAnswer(intent,previous,evidence) {
  const output=(title,body,extra={})=>({title,body,...extra});
  if(intent.group==='approvals')return Number.isSafeInteger(previous?.groups?.approvals)?output('Approvals','I can see the approval count, but do not have comparable approval record evidence here.',{handoff:'approvals'}):output('Approvals unavailable','No authorized approval count was included in Today.');
  if(evidence?.availability==='denied')return output('Access unavailable','Your current role or organization cannot review these records.');
  if(evidence?.availability!=='available')return output('Review unavailable','I could not check the request queue. Try again.');
  if(!evidence.complete)return output('Partial coverage','I can see '+evidence.count+' requests to review, but cannot compare a complete set here.',{handoff:'requests'});
  if(!evidence.count)return output('Queue clear','No requests are waiting for review in your current scope.');
  if(previous?.evidence&&!sameReviewMembers(previous.evidence,evidence))return output('The queue changed','The review group has changed. Here is the current queue; choose again.',{rows:evidence.rows,changed:true});
  if(!previous?.evidence&&Number.isSafeInteger(previous?.groups?.requests)&&previous.groups.requests!==evidence.count)return output('The queue changed','Today showed '+previous.groups.requests+'; the current queue contains '+evidence.count+'. Choose from the updated list.',{rows:evidence.rows,changed:true});
  const selected=evidence.rows.find(row=>row.id===previous?.selectedId);
  if(intent.action==='open'||intent.action==='inspect'){
    const id=intent.index==null?previous?.selectedId:previous?.visibleIds?.[intent.index];
    const row=evidence.rows.find(item=>item.id===id);
    return row?(intent.action==='inspect'?output(label(row),'Selected from the current review queue.',{rows:[row],selectedId:row.id}):output('Open '+label(row),'Opening the exact request in its authorized workflow.',{openId:row.id})):output('Choose a request','I cannot resolve that selection. Choose one of the current records.',{rows:evidence.rows});
  }
  if(intent.action==='assign')return output('Dispatch workflow','Unit assignment belongs to the authorized request workflow; no assignment has been made.',{handoff:'requests',...(selected?{rows:[selected]}:{})});
  if(intent.action==='why'){
    if(!selected)return output('Choose a request','Which request would you like to inspect?',{rows:evidence.rows});
    const assignment=selected.serviceType==='ambulance'&&!selected.unitAssigned?'No unit is assigned. ':selected.serviceType==='ambulance'&&selected.unitAssigned?'A unit is assigned. ':'';
    return output(label(selected),assignment+'The recorded pending-review state does not explain why it is waiting.',{rows:[selected],selectedId:selected.id});
  }
  if(intent.action==='rest'){
    const rows=evidence.rows.filter(row=>row.id!==previous?.selectedId);
    return output(rows.length?rows.length+' other request'+(rows.length===1?'':'s'):'No other requests','Current pending-review records in your authorized scope.',{rows});
  }
  const observed=Date.parse(evidence.observedAt);
  if(!Number.isFinite(observed)||evidence.rows.some(row=>!validCreated(row,observed)))return output('Time unavailable','A request has a missing or invalid creation time, so I cannot compare all records.',{handoff:'requests'});
  const sorted=[...evidence.rows].sort(byAge);
  const oldest=sorted.filter(row=>Date.parse(row.createdAt)===Date.parse(sorted[0].createdAt));
  const tied=oldest.length>1;
  const comparison=tied?'Earliest-created requests (tied)':label(oldest[0])+' was created first';
  const selection={rows:oldest,selectedId:tied?null:oldest[0].id};
  if(intent.action==='wait'){
    return output('Review start times are unavailable.',
      (tied?'These requests share the earliest creation time.':comparison+'.')+' Creation time alone can’t tell us who waited longest.',selection);
  }
  return output(comparison,'Creation time does not establish wait time or clinical priority.',selection);
}

// High-confidence factual intent works even without a language provider.
export function isCompletedRideQuestion(question){
 const q=normalized(question);
 return !conflictingReviewQuestion(q)&&!/\b(?:cancel|delete|remove|retire|refund|approve|reject|submit|send|assign|dispatch|edit|change|update|add|create|book|pay)\b/.test(q)&&/\b(ride|rides|ambulance|transport)\b/.test(q)&&/\b(completed|complete|finished|ended)\b/.test(q)&&/^(?:(?:please|ivi|hey ivi) )*(?:who|whos|whose|which|what|latest|last|recent|most recent|show|list|check|view|tell me|can you|could you)\b/.test(q)&&/\b(who|whos|whose|which|latest|last|recent|recently|just)\b/.test(q);
}
export function buildCompletedRideAnswer(evidence){
 if(evidence?.availability==='denied')return {title:'Access unavailable',body:'Your role cannot review completed rides.'};
 if(evidence?.availability!=='available')return {title:'Rides unavailable',body:'I could not check completed rides. Try again.'};
 if(!evidence.count)return {title:'No completed rides',body:'There are no completed ambulance rides in your current scope.'};
 if(evidence.unrankable||!evidence.rows?.length)return {title:'Completion time unavailable',body:'I found completed rides, but cannot verify which finished most recently.',handoff:'requests'};
 const tied=evidence.rows.length>1;
 return {title:tied?'Latest completed rides':'Latest completed ride',
 body:tied?'These rides share the latest recorded completion time.'+(evidence.moreTies?' More matching rides may exist.':''):'This is the most recently recorded ambulance completion in your scope.',rows:evidence.rows};
}


// The completed view shows at most four tied results. A contextual open may
// only target one displayed record; an ambiguous pronoun never chooses one.
export function completedRideFollowup(question,evidence){
 const q=String(question||'').trim().toLowerCase().replace(/[.?!]+$/,'').replace(/\s+/g,' ');
 const rows=evidence?.availability==='available'&&!evidence.unrankable?(evidence.rows||[]).slice(0,4):[];
 const match=q.match(/^(?:please )?(?:open|view|show me) (?:the )?(first|second|third|fourth|1st|2nd|3rd|4th)(?: one| ride| request)?$/);
 if(match){
  const ordinal=['first','second','third','fourth'].indexOf(match[1]);
  const row=rows[ordinal<0?Number(match[1][0])-1:ordinal];
  return row?{action:'openCompleted',recordId:row.id}:{action:'chooseCompleted'};
 }
 if(/^(?:please )?(?:open|view|show me) (?:it|that one|this ride|the request|the ride)$/.test(q)){
  return rows.length===1&&!evidence.moreTies?{action:'openCompleted',recordId:rows[0].id}:{action:'chooseCompleted'};
 }
 return null;
}
