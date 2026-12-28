import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileWalletActivityRow} from './MobileWalletActivity';
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));
test.each([
 ['ledger','credit','completed',10,'+$10.00',true],
 ['ledger','debit','completed',10,'-$10.00',false],
 ['ledger','credit','completed',0,'$0.00',false],
 ['payments','credit','completed',10,'$10.00',false],
 ['payments','debit','pending',10,'$10.00',false],
])('financial row %s / %s / %s uses only ledger direction',(activeTab,transaction_type,status,amount,label,green)=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 try{
  act(()=>root.render(<MobileWalletActivityRow item={{id:'a',transaction_type,status,amount,currency:'USD'}} activeTab={activeTab} wallet={{currency:'USD'}} formatCurrency={(v)=>'$'+v.toFixed(2)} onOpen={()=>{}}/>));
  const row=host.querySelector('[data-mobile-payment-row]');
  const value=row.querySelector('[data-row-trailing-value] > span');
  expect(value.textContent).toBe(label);
  expect(value.className.includes('text-emerald-700')).toBe(green);
  if(activeTab==='payments'){
   expect(row.querySelector('[data-spatial-record-glyph="payment"]')).not.toBeNull();
   expect(row.querySelector('.spatial-identity').className).toContain('text-muted-foreground');
   expect(row.querySelector(`[data-orb-status="${status}"]`)).not.toBeNull();
   expect(row.querySelector('[data-clc-subtext]')).toBeNull();
  }
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
