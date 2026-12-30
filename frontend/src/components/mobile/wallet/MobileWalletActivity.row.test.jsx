import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {projectOrganizationPaymentActivity} from '../../pages/wallet/organizationPaymentActivity';
import {MobileWalletActivity,MobileWalletActivityRow} from './MobileWalletActivity';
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

test('wallet glyph survives repeated row refresh and selection without replaying mount animation',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 const item={id:'a',transaction_type:'credit',status:'completed',amount:10,currency:'USD'};
 const render=(amount,selected)=>act(()=>root.render(<MobileWalletActivityRow item={{...item,amount}} activeTab="ledger" wallet={{currency:'USD'}} selected={selected} formatCurrency={v=>'$'+v.toFixed(2)} onOpen={()=>{}}/>));
 try{
  render(10,false);const glyph=host.querySelector('[data-spatial-record-glyph="wallet"]');
  expect(glyph).not.toBeNull();render(11,true);expect(host.querySelector('[data-spatial-record-glyph="wallet"]')).toBe(glyph);
  render(12,false);expect(host.querySelector('[data-spatial-record-glyph="wallet"]')).toBe(glyph);
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('six payments render eight activity entries with separately named fees and one status each',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');
  document.body.appendChild(host);
  const root=createRoot(host);
  try {
    const payments=Array.from({length:6},(_,i)=>({
      id:String(i),emergency_request_id:'request-'+i,organization_id:'org',payment_method:'cash',
      amount:10,currency:'USD',status:i<4?'completed':'pending',ivisit_fee_amount:i<2?0.5:0,
    }));
    const items=projectOrganizationPaymentActivity(payments);
    await act(async()=>root.render(<MobileWalletActivity activeTab="payments" controller={{items}} search="">
      {items.map(item=><MobileWalletActivityRow key={item.id} item={item} activeTab="payments" formatCurrency={v=>'$'+v.toFixed(2)} onOpen={()=>{}}/>)}
    </MobileWalletActivity>));
    expect(host.textContent).toMatch(/8\s*loaded payment activity entries/);
    const names=Array.from(host.querySelectorAll('[data-mobile-payment-row]'),row=>row.getAttribute('aria-label'));
    expect(names).toHaveLength(8);
    expect(names.filter(name=>name==='iVisit platform fee, -$0.50, debit, completed')).toHaveLength(2);
    expect(names.filter(name=>name==='Emergency service payment, $10.00, pending')).toHaveLength(2);
    expect(names.filter(name=>name==='Emergency service payment, +$10.00, credit, completed')).toHaveLength(4);
  } finally {act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test.each([
  ['ledger',1,false,'1 loaded transaction'],
  ['ledger',2,false,'2 loaded transactions'],
  ['payments',1,false,'1 loaded payment activity entry'],
  ['payments',0,true,'Patient payments unavailable'],
])('%s heading with %i items and blocked=%s',async(activeTab,count,activityBlocked,expected)=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');
  const root=createRoot(host);
  try {
    const controller={items:Array.from({length:count}),activityBlocked};
    await act(async()=>root.render(<MobileWalletActivity activeTab={activeTab} controller={controller} search="" loading/>));
    expect(host.textContent.replace(/\s/g,'')).toContain(expected.replace(/\s/g,''));
  } finally {act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
