import {COPILOT_ACTION_IDS,COPILOT_COMMAND_IDS} from './model/copilotContracts';
import {isValidUUID} from '../../lib/utils';
import {explainRequestPayment} from './requestPaymentContext';

const words = question => String(question||'').normalize('NFKC').toLowerCase()
  .replace(/\b(ride|request|trip|call)[’']s\b/g,'$1').replace(/[’']/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
// Compose action, referent, and destination; a standalone map topic is not
// a selected ride. Never extract executable IDs, destinations or edits from text.
const referent='(?:(?:this|that|the selected|the current|the same|my selected) (?:ride|request|trip|call)|it|this one|that one|the one we (?:just )?(?:reviewed|discussed))';
const map='(?:the |live |the live )?map(?: view)?';
const pre='(?:please )?(?:(?:can|could|would) you )?';
const mapTurn=new RegExp('^'+pre+'(?:'+
  '(?:show|open|display|locate|find|pin|pull up|bring up|zoom (?:in )?to|center(?: the map)? on)(?: me)? '+referent+'(?: (?:on|in) '+map+')|'+
  '(?:show|open|pull up|bring up)(?: me)? '+map+' (?:for|with) '+referent+'|'+
  '(?:take me to|let me see) '+referent+' (?:on|in) '+map+'|'+
  'where (?:is|can i see) '+referent+' (?:on|in) '+map+
  ')(?: please)?$');
const deny=/\b(?:not|dont|never|instead|without|cancel|delete|refund|approve|reject|dispatch|assign|send|submit|override|update|modify|edit|pay|settle|transfer)\b/;
const hasReference=new RegExp('\\b'+referent+'\\b');
const asks=/^(?:please )?(?:(?:can|could|would) you )?(?:what|whats|where|when|which|how|why|who|is|has|did|does|tell me|show me|explain)\b/;
const fields=[
  [/\b(?:lifecycle|request status|ride status|status|stage|progress)\b/, 'Lifecycle status'],
  [/\b(?:what(?:s| is) next|next (?:step|action)|can (?:i|we) do)\b/, 'Next available action'],
  [/\bmilestone\b/, 'Next milestone'],
  [/\b(?:arrival|arrived|acknowledged)\b/, 'Patient arrival'],
  [/\b(?:assigned|responder|driver|unit)\b/, 'Responder'],
  [/\b(?:destination|dropoff|drop off|headed|heading)\b/, 'Destination'],
];

export function resolveRequestRecordTurn(question,proposal,{previousPayment=false}={}){
  if(proposal?.actionId!==COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION)return null;
  const q=words(question);
  if(!q)return null;
  if(deny.test(q))return hasReference.test(q)&&/\bmap\b/.test(q)
    ? {answer:{title:'No changes made',body:'I left this request where it is. Ask for map navigation on its own if that’s what you want.'}} : null;
  const paymentFollowup=previousPayment&&/^(?:what (?:does (?:it|that|this) (?:include|cover)|is included)|(?:can|could) you itemi[sz]e (?:it|that|this)|(?:any|is there an) itemi[sz]ation|is there a breakdown)$/.test(q);
  const payment=explainRequestPayment(paymentFollowup?'What does the recorded payment include?':question,proposal);
  if(payment)return {answer:payment};
  if(mapTurn.test(q)){
    const action=proposal.suggestedActions?.find(item=>item.id==='emergency.map'&&item.availability==='available'&&
      item.command?.id===COPILOT_COMMAND_IDS.OPEN_LIVE_MAP&&isValidUUID(item.command.requestId));
    return action?{mapAction:action}:{answer:{title:'No map view for this request',body:'The selected request doesn’t have a map action here. You can still review its request details.'}};
  }
  if(asks.test(q)){
    // Only evidence already rendered in this authorized request view. These
    // are snapshot answers, not fresh reads or inferred actions.
    const labels=fields.filter(([pattern])=>pattern.test(q)).map(([,label])=>label);
    const matched=labels.length===1 && (hasReference.test(q) ||
      /^(?:whats|what is|show me|tell me) (?:the )?(?:status|next step|next action|destination|responder|milestone)$/.test(q) ||
      /^(?:whats|what is) next$/.test(q));
    if(matched){
      const item=proposal.evidence?.find(item=>item.label===labels[0]);
      const value=String(item?.value||'').trim();
      const available=value&&!/^(?:unavailable|unknown|not set|not reported|—)$/i.test(value);
      return {answer:{title:labels[0],body:available
        ? `The selected request shows: ${value}.`
        : 'That detail isn’t available in the selected request view.'}};
    }
  }
  if(hasReference.test(q)&&/\bmap\b/.test(q))return {answer:{title:'Keep this request in view',body:'To open this exact request on Live Map, ask to show the selected ride on the map or use its map action.'}};
  return null;
}
