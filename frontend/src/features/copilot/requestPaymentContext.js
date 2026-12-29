import {COPILOT_ACTION_IDS} from './model/copilotContracts';

// Read-only questions, not payment instructions. Use the currently displayed
// authorized proposal; never use an amount typed in the question as evidence.
export function explainRequestPayment(question,proposal) {
  if (proposal?.actionId!==COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION) return null;
  const text=String(question||'').normalize('NFKC').trim().toLowerCase().replace(/[.!?]+$/,'');
  const asksQuestion=/^(?:(?:please|can you|could you|would you) )?(?:explain|break down|what|which|how|is|was|does|did|why)\b/.test(text);
  const asksPayment=/\b(payment|price|charge|cost|cash|total|amount|fee|fees|charged|paid|itemized|itemised|breakdown)\b/.test(text);
  const write=/\b(refund|approve|decline|cancel|submit|dispatch|assign|send|settle|transfer|override|edit|pay)\b/.test(text);
  if (!asksQuestion||!asksPayment||write) return null;
  const parts=String(proposal.evidence?.find(item=>item.label==='Payment')?.value||'').split(' · ');
  const safe=parts.filter(part=>/^(?:Cash(?: owed)?|Card|Wallet|Insurance|Bank Transfer|Mobile Money|Pending|Completed|Failed|Declined|Refunded|Cancelled|Canceled|Paid|[-\d,.]+ [A-Z]{3}|[A-Z]{3}\s?[-\d,.]+|[$€£₦]\s?[-\d,.]+)$/.test(part));
  const itemization='An itemized breakdown isn’t available in this request view.';
  return {title:'Recorded payment',body:safe.length
    ? `The selected request shows ${safe.join(' · ')}. ${itemization}`
    : `Payment details aren’t available in the selected request view. ${itemization}`};
}
