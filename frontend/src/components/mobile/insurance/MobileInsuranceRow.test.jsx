import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileInsuranceRow} from './MobileInsuranceRow';
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));
test.each([[true,'verified','check'],[false,'unverified','x'],[null,null,null]])('verification is separate from pending operational status (%s)',(verified,marker,glyph)=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 try {
  act(()=>root.render(<MobileInsuranceRow policy={{id:'p',status:'pending',verified,policy_holder_name:'Holder',provider_name:'Payer',coverage_percentage:0}} onOpen={()=>{}}/>));
  const row=host.querySelector('[data-mobile-insurance-row]');
  expect(row.querySelector('.spatial-identity > [data-spatial-record-glyph="insurance"]')).not.toBeNull();
  expect(row.querySelector('[data-clc-subtext]').textContent).toBe('Payer');
  expect(row.querySelector('[data-row-trailing-value]').textContent).toBe('0%');
  expect(row.textContent).not.toMatch(/Verified|Pending/i);
  expect(row.getAttribute('aria-label')).toContain('Pending');
  if(marker)expect(row.querySelector(`[data-orb-status="${marker}"] .lucide-${glyph}`)).not.toBeNull();
  else expect(row.querySelector('[data-orb-status]')).toBeNull();
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
