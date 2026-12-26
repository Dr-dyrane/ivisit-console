import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {PricingContextPanel} from './PricingContextPanel';

jest.mock('../mobile/canon/Tap',()=>({TapCard:({children,...props})=><button {...props}>{children}</button>}));
const context={recentPricing:[],summary:{totalCount:4},canCreate:true};
let host,root;
const button=name=>host.querySelector('button[aria-label="'+name+'"]');
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
test('authorized Add, Stats and Filters close quick actions and dispatch the existing route commands',async()=>{
  const events=['closeMobileMenu','closeContextPanel','openPricingModal','openPricingAnalytics','openPricingFilters'];
  const calls=[];
  const listeners=events.map(name=>{const listener=()=>calls.push(name);window.addEventListener(name,listener);return ()=>window.removeEventListener(name,listener);});
  try{
    await act(async()=>root.render(<PricingContextPanel pricingContext={context}/>));
    for(const label of ['Add price','Stats','Filters'])await act(async()=>button(label).click());
    expect(calls).toEqual(['closeMobileMenu','closeContextPanel','openPricingModal','closeMobileMenu','closeContextPanel','openPricingAnalytics','closeMobileMenu','closeContextPanel','openPricingFilters']);
    expect(button('Export').disabled).toBe(true);
  }finally{listeners.forEach(remove=>remove());}
});
test('read-only or absent context never exposes Add',async()=>{
  await act(async()=>root.render(<PricingContextPanel pricingContext={{...context,canCreate:false}}/>));
  expect(button('Add price')).toBeNull();
  await act(async()=>root.render(<PricingContextPanel/>));
  expect(button('Add price')).toBeNull();
});
