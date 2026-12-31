import React from 'react';
import { EntryIviSheet } from '../../entry/EntryIviSheet';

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
const recoveryPrompts = [
  { question: 'What password can I use?', body: 'Choose a password with at least eight characters, then enter it again to confirm.' },
  { question: 'My link expired', body: 'Return to sign in and request a new password link. Open the newest message.' },
  { question: 'Where is my link?', body: 'Check the inbox and spam folder for your work email. If needed, request another link from sign in.' },
];
export function LoginIviHelp({ step, onClose }) {
  const prompts = step === 'recovery' ? recoveryPrompts : step === 'password' ? passwordPrompts : step === '2fa' ? securityPrompts : emailPrompts;
  const ask = (question) => {
    const text = question.toLowerCase();
    const match = prompts.find(p => p.question.toLowerCase() === text)
      || (step === 'password' && /reset|forgot|forget/.test(text) ? passwordPrompts[0] : null)
      || (step === 'password' && /invite|setup|set up|first time|verif/.test(text) ? passwordPrompts[1] : null)
      || (step === 'password' && /email/.test(text) ? passwordPrompts[2] : null)
      || (step === '2fa' && /code|authenticat/.test(text) ? securityPrompts[0] : null)
      || (step === 'recovery' && /expired|invalid|unavailable/.test(text) ? recoveryPrompts[1] : null)
      || (step === 'recovery' && /link|email|inbox/.test(text) ? recoveryPrompts[2] : null)
      || (step === 'recovery' && /password|character|length/.test(text) ? recoveryPrompts[0] : null);
    return {body: match?.body || 'I can help with signing in, password recovery and security checks. For other account issues, contact support.'};
  };
  return <EntryIviSheet prompts={prompts.map(p=>p.question)} resolve={ask} support onClose={onClose}/>;
}
