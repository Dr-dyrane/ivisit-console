import vocabulary from './publicGuideVocabulary.json';
const lookup=new Map(Object.entries(vocabulary.signals).flatMap(([signal,words])=>words.map(word=>[word,signal])));
const domains=new Set(['facility','beds','pricing','fleet','schedule','approval','visit','support','payments','settings','requests','dispatch','tracking']);
const topics=new Set(['add-hospital','beds','pricing','fleet','schedules','approvals','visits','support','payments','settings','requests','dispatch','map']);
// Do not transmit free text or record identifiers. Each code is a fixed public
// workflow concept; unknown terms are discarded and negative actions stay local.
export function extractPublicGuideSignals(question,activeTopic='none'){
 if(typeof question!=='string'||question.length>160||/\b(?:don['’]?t|do not|never|not|without|instead|cannot|can['’]?t)\b/i.test(question))return null;
 const words=question.toLowerCase().match(/[a-z]+/g)||[];
 const signals=[...new Set(words.map(word=>lookup.get(word)).filter(Boolean))];
 if(signals.length>12||signals.includes('negative')||!signals.some(signal=>domains.has(signal)))return null;
 return {version:vocabulary.version,signals,activeTopic:topics.has(activeTopic)?activeTopic:'none'};
}
