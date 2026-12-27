import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
let host, root;
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);});
afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
const render=(element)=>{act(()=>root.render(element));return {container:host};};
import { walletRecordProjection, WalletRecordOverview, WalletRecordEvidence } from './WalletRecordOverview';

jest.mock('../../../features/copilot', () => ({ CopilotActionButton: () => null }));
const formatCurrency=(value,currency)=>currency+' '+Number(value).toFixed(2);
const payment={id:'sensitive-uuid', amount:25,currency:'EUR',status:'completed',payment_method:'card',ivisit_fee_amount:0,processed_at:'2026-12-01T00:00:00Z',user_details:{first_name:'Jane',last_name:'Doe',email:'jane@example.test'},emergency_requests:{hospitals:{name:'Test Facility',address:'123 Test Street'}}};
describe('wallet record first paint and disclosure',()=>{
  it('keeps authoritative signed ledger directions and zero neutral; patient payment is not inferred income',()=>{
    const p=walletRecordProjection({item:payment,kind:'payments',formatCurrency});
    expect(p.amount).toBe('EUR 25.00');
    expect(p.fee).toBe('EUR 0.00');
    expect(p.amountTone).toBe('font-semibold text-foreground');
    expect(p.timeLabel).toBe('Processed');
    const ledger=(transaction_type,amount)=>walletRecordProjection({item:{transaction_type,amount},kind:'ledger',wallet:{currency:'USD'},formatCurrency});
    expect(ledger('credit',5).amount).toBe('+USD 5.00');
    expect(ledger('credit',5).amountTone).toContain('emerald');
    expect(ledger('debit',5).amount).toBe('-USD 5.00');
    expect(ledger('credit',0).amount).toBe('USD 0.00');
    expect(ledger('credit',0).amountTone).not.toContain('emerald');
    expect(walletRecordProjection({item:{...payment,currency:null},kind:'payments',formatCurrency}).amount).toBe('Unavailable');
    expect(walletRecordProjection({item:{...payment,amount:null},kind:'payments',formatCurrency}).amount).toBe('Unavailable');
  });
  it('first paint shows summary without raw reference, payer details, hairlines or edit controls',()=>{
    const p=walletRecordProjection({item:payment,kind:'payments',formatCurrency});
    const {container}=render(<WalletRecordOverview projection={p}/>);
    expect(host.textContent).toContain('EUR 25.00');
    expect(host.textContent).not.toContain('Test Facility');
    expect(host.textContent).toContain('Method');
    expect(host.textContent).not.toContain('sensitive-uuid');
    expect(host.textContent).not.toContain('jane@example.test');
    expect(Array.from(host.querySelectorAll('button')).filter(b=>/save|delete|refund/i.test(b.textContent))).toHaveLength(0);
    expect(container.querySelector('[data-canon-hairline]')).toBeNull();
  });
  it('reveals authorized payer, facility address, reference and zero fee only in evidence',()=>{
    const p=walletRecordProjection({item:payment,kind:'payments',formatCurrency});
    render(<WalletRecordEvidence projection={p}/>);
    expect(host.textContent).toContain('Jane Doe');
    expect(host.textContent).toContain('jane@example.test');
    expect(host.textContent).toContain('123 Test Street');
    expect(host.textContent).toContain('Test Facility');
    expect(host.textContent).toContain('EUR 0.00');
    expect(host.textContent).toContain('sensitive-uuid');
  });
});
