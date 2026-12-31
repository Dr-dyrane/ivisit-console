import {readinessReply} from '../../features/copilot/iviReadiness';
import React from 'react';
import {EntryIviSheet} from '../entry/EntryIviSheet';
import {getIviOnboardingKnowledge} from '../../features/copilot/iviWorkflowKnowledge';

const accountPrompts = [
  {question: 'Which email should I use?', title: 'Use your work email', body: 'Use a work email address you can access. If Console asks you to confirm it, follow the message sent to that address and then return to registration.'},
  {question: 'Already invited?', title: 'Use your invitation', body: 'Open your team’s invitation. Already have a Console account? Choose Sign in.'},
  {question: 'Can I use Google?', title: 'Continue with Google', body: 'You can use Continue with Google instead of entering a password here. Choose the Google account you use for work.'},
];
const documentPrompts = ['Why verification?', 'What documents do I need?', 'Can I finish later?'];
const showDocumentHelp = (id) => ['evidence-intro', 'evidence', 'consent'].includes(id);

export function OnboardingIviHelp({card,profile,organizationType,organizationMode,correctionMode,onClose}){
 const account = card.id === 'account';
 const prompts = account ? accountPrompts.map(({question}) => question) : showDocumentHelp(card.id) ? documentPrompts : [];
 const ask=(question,reply)=>{
  const accountReply = account ? accountPrompts.find(prompt=>prompt.question===question) : null;
  if (accountReply) return accountReply;
  const match=readinessReply(question,reply)||getIviOnboardingKnowledge(question,{profile,organizationType,organizationMode,correctionMode});
  return match||{title:card.title,body:'You are on this step. '+card.detail+' I can explain registration requirements and saved progress, but cannot verify details or submit registration for you.'};
 };
 return <EntryIviSheet prompts={prompts} resolve={ask} onClose={onClose}/>;
}
