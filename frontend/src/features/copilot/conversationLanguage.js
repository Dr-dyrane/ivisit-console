// Repair a single omitted letter or adjacent swap in known domain words.
// Ambiguous spellings stay unchanged. Only used for read-only intent matching.
const repairs=new Map();
const vocabulary='hospital facility ambulance emergency request requests dispatch queue shift schedule scheduling appointments appointment capacity support ticket account settings pricing payment payments verification approvals register oldest tracking responder'.split(' ');
function remember(key,word){
  if(vocabulary.includes(key))return;
  repairs.set(key,repairs.has(key)&&repairs.get(key)!==word?null:word);
}
for(const word of vocabulary){
  for(let i=0;i<word.length;i++){
    const left=word.slice(0,i), right=word.slice(i+1);
    remember(left+right,word);
    if(right)remember(left+right[0]+word[i]+right.slice(1),word);
  }
}


export const readWords=value=>String(value||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ')
  .replace(/\s+/g,' ').trim().split(' ').map(word=>repairs.get(word)||word).join(' ');

// Match a destination, never an operation or record. Exact catalogue matches
// take priority. Keep specialized knowledge answers ahead of broad aliases.
const destinations={
  'add-hospital':/\b(?:add|ad|register|claim|enroll?|onboard) (?:new )?(?:clinic|facility|hospital)\b|\b(?:clinic|hospital|facility) join (?:network|ivisit)\b/,
  beds:/\bbed (?:count|capacity|availability)\b|\bbeds (?:can|does) (?:ward|hospital|facility)\b/,
  pricing:/\b(?:pricing|service prices|ambulance fees|room rates|what we charge)\b|^(?:where are )?rates$/,
  fleet:/\b(?:register|add|enroll?) (?:another |new )?(?:ambulance|unit|vehicle)\b|\bvehicle on roster\b|\bput van into service\b|\bmanage fleet\b/,
  schedules:/\b(?:shifts?|rota|staffing hours|staff schedules?|shift scheduling|roster (?:nurse|doctor|clinician)|schedule (?:doctor|nurse|clinician))\b/,
  approvals:/\b(?:approvals|verification queue|pending verifications|sign off|approve (?:organization|hospital)|verify (?:clinic|hospital))\b/,
  visits:/\b(?:appointments?|visits|booking calendar|find consultation)\b/,
  support:/\b(?:support|raise ticket|report bug|log issue|file complaint|get help with app)\b/,
  payments:/\b(?:payments|check payment|inspect charge|billing|review receipt)\b/,
  settings:/\b(?:settings|preferences|account options|personal details|edit profile|change email|where is profile)\b/,
  requests:/\b(?:incoming queue|calls for help|(?:pending|open|emergency|incoming) requests)\b|^(?:where are |show |view )?requests$/,
  dispatch:/\b(?:send|dispatch|assign|allocate) (?:unit|responder|ambulance|crew)\b|\bselect unit for call\b|\boffer ride to responder\b|^(?:where is )?dispatch$/,
  map:/\b(?:map|tracking|track (?:ambulance|unit|ride)|follow unit|where is vehicle|how far away is driver|(?:see|view|show|find) (?:current )?route)\b/,
};
export function guideAliases(question){
  const q=readWords(question).split(' ').filter(word=>!['a','an','the','our','my'].includes(word)).join(' ');
  return Object.keys(destinations).filter(id=>destinations[id].test(q));
}

// Only intercept references to the current list. A new workflow question
// must still be able to leave the review.
export function needsSelectionHelp(question){
  const q=readWords(question);
  return /^(?:which one|that one|the other one|that other one|what about (?:it|that|this)|what now|which ride|which request|can you check it)$/.test(q) ||
    /^(?:(?:no|actually) )?(?:check|inspect|show|open|select|what about|how about) (?:the )?(?:other|next|previous|first|second|third|fourth|fifth|number|\d+)(?: |$)/.test(q);
}

// Shared by the workflow guide and the public lesson. Never matches a draft request.
export function guideStepDirection(q){
  if(/^(?:next|what next|what s next|what should i do next|what do i do next|continue|continue please|next step|show me the next step)$/.test(q))return 'next';
  if(/^(?:back|previous step|go back a step|show me the previous step)$/.test(q))return 'back';
  return null;
}
