import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { IviMark } from '../../../features/copilot/components/IviMark';
import { CopilotComposer } from '../../../features/copilot/components/CopilotComposer';

const passwordPrompts = [
  { question: 'Forgot my password', body: 'Choose Forgot password? on the sign-in screen. Open the reset link sent to your email.' },
  { question: 'First time signing in?', body: 'Use Set up password if you received an invitation. If you need to verify your email, choose the verification option when available.' },
  { question: 'Wrong email?', body: 'Choose Change email to return to the previous screen.' },
];
const securityPrompts = [
  { question: 'Where is my code?', body: 'Open the authenticator app linked to your account and enter its current six-digit code.' },
  { question: 'Code not working?', body: 'Try the next current code or retry the security check if offered.' },
];
const emailPrompts = [
  { question: 'Which email should I use?', body: 'Use the work email associated with your organization or your invitation.' },
  { question: 'Can I use Google or Apple?', body: 'Choose an available sign-in provider and use your work account.' },
];
export function LoginIviHelp({ step, onClose }) {
  const heading = useRef(null);
  const [reply, setReply] = useState(null);
  const prompts = step === 'password' ? passwordPrompts : step === '2fa' ? securityPrompts : emailPrompts;
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const ask = (question) => {
    const text = question.toLowerCase();
    const match = prompts.find(p => p.question.toLowerCase() === text)
      || (step === 'password' && /reset|forgot|forget/.test(text) ? passwordPrompts[0] : null)
      || (step === 'password' && /invite|setup|set up|first time|verif/.test(text) ? passwordPrompts[1] : null)
      || (step === 'password' && /email/.test(text) ? passwordPrompts[2] : null)
      || (step === '2fa' && /code|authenticat/.test(text) ? securityPrompts[0] : null);
    setReply(match?.body || 'I can help with signing in, password recovery and security checks. For other account issues, contact support.');
  };
  return <section aria-labelledby="login-ivi-title" className="entry-overlay space-y-5">
    <button type="button" onClick={onClose} className="min-h-11 flex items-center gap-1 text-sm text-muted-foreground"><ChevronLeft size={18} aria-hidden="true" />Return to sign in</button>
    <div className="flex items-center gap-3"><IviMark size={40}/><h2 ref={heading} tabIndex={-1} id="login-ivi-title" className="text-xl font-semibold">Ask Ivi</h2></div>
    {reply ? <p role="status" className="text-sm leading-relaxed">{reply}</p> :
      <div className="flex flex-wrap gap-2">{prompts.map(p => <button key={p.question} type="button" onClick={() => ask(p.question)} className="surface-card rounded-pill min-h-11 px-3 text-sm">{p.question}</button>)}</div>}
    <CopilotComposer onAsk={ask}/>
    <a href="https://www.ivisit.ng/support" target="_blank" rel="noopener noreferrer" className="block min-h-11 text-center text-sm text-muted-foreground">Contact support</a>
  </section>;
}
