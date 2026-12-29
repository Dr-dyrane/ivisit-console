// Open only a single explicit bed-capacity draft. Neither numbers nor a
// facility mentioned in free text supplies a mutation identity or authority.
export function isBedCapacityQuestion(question){
  const q=String(question||'').toLowerCase().replace(/[’‘]/g,"'").trim()
    .replace(/^(?:hey ivi[,.!]? |ivi[,:]? )/,'').replace(/[.!?]+$/,'').replace(/\s+/g,' ');
  if (/\b(?:and|then|also|except|without|not|cancel|delete|retire|reserve|admit|discharge|dispatch|approve|pay|transfer)\b/.test(q)) return false;
  return /^(?:(?:please|i (?:want|need|would like) to|i'd like to|(?:can|could|would) (?:you|we)|help me) )?(?:configure|set(?: up)?|change|update|manage|adjust|edit|increase|reduce) (?:the |my |our )?(?:(?:total )?bed (?:capacity|availability|inventory|count)|(?:available|icu|standard|private|maternity|pediatric|isolation) beds)(?:(?: to \d{1,10})?(?: (?:at|for|in) [a-z0-9][a-z0-9 .'-]{0,80})?(?: to \d{1,10})?)?(?: please)?$/.test(q);
}
