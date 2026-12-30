import {readinessReply} from '../../features/copilot/iviReadiness';
import React,{useEffect,useRef,useState} from 'react';
import {ChevronLeft} from 'lucide-react';
import {IviMark} from '../../features/copilot/components/IviMark';
import {CopilotComposer} from '../../features/copilot/components/CopilotComposer';
import {getIviOnboardingKnowledge} from '../../features/copilot/iviWorkflowKnowledge';

const accountPrompts = [
  {question: 'Which email should I use?', title: 'Use your work email', body: 'Use a work email address you can access. If Console asks you to confirm it, follow the message sent to that address and then return to registration.'},
  {question: 'Already invited?', title: 'Use your invitation', body: 'If your team already invited you, open that invitation and follow its instructions rather than registering another organization. If you already have a Console account, choose Sign in.'},
  {question: 'Can I use Google?', title: 'Continue with Google', body: 'You can use Continue with Google instead of entering a password here. Choose the Google account you use for work.'},
];
const documentPrompts = ['Why verification?', 'What documents do I need?', 'Can I upload later?'];
const showDocumentHelp = (id) => ['evidence-intro', 'evidence', 'consent'].includes(id);

export function OnboardingIviHelp({card,profile,organizationType,organizationMode,correctionMode,onClose}){
 const [reply,setReply]=useState(null),heading=useRef(null);
 useEffect(()=>heading.current?.focus({preventScroll:true}),[]);
 const account = card.id === 'account';
 const prompts = account ? accountPrompts.map(({question}) => question) : showDocumentHelp(card.id) ? documentPrompts : [];
 const ask=question=>{
  const accountReply = account ? accountPrompts.find(prompt=>prompt.question===question) : null;
  if (accountReply) { setReply(accountReply); return; }
  const match=readinessReply(question,reply)||getIviOnboardingKnowledge(question,{profile,organizationType,organizationMode,correctionMode});
  setReply(match||{title:card.title,body:'You are on this step. '+card.detail+' I can explain registration requirements and saved progress, but cannot verify details or submit registration for you.'});
 };
 return <section aria-labelledby="onboarding-ivi-title" className="space-y-5">
  <button type="button" className="min-h-11 flex items-center gap-1 text-sm text-muted-foreground" onClick={onClose}><ChevronLeft size={18}/>Return to registration</button>
  <div className="flex items-center gap-3"><IviMark size={40}/><h2 ref={heading} id="onboarding-ivi-title" tabIndex={-1} className="text-xl font-semibold">Ask Ivi</h2></div>
  {reply?<div aria-live="polite" className="space-y-2"><h3 className="font-semibold">{reply.title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{reply.body}</p></div>:<><p className="text-sm leading-relaxed text-muted-foreground">Need help with this step?</p><div className="flex flex-wrap gap-2">{prompts.map(q=><button key={q} type="button" className="surface-card rounded-pill px-3 min-h-11 text-sm" onClick={()=>ask(q)}>{q}</button>)}</div></>}
  <CopilotComposer onAsk={ask}/>
 </section>;
}
