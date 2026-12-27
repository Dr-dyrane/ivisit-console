import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {ApprovalCompactRow} from './ApprovalCompactRow';
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));
test('facility uses a single title with truthful trailing application age; absent time has no empty slot',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
 try {
   const item={id:'f1',name:'Synthetic hospital',type:'hospital',verification_status:'pending',created_at:'2026-12-24T00:00:00Z'};
   act(()=>root.render(<ApprovalCompactRow item={item} queueType="organizations" onOpen={()=>{}}/>));
   const row=host.querySelector('[data-mobile-approval-row]');
   expect(row.querySelector('[data-clc-subtext]')).toBeNull();
   expect(row.querySelector('[data-row-trailing-value]').textContent).toBeTruthy();
   expect(row.querySelector('[data-orb-status="pending"]')).not.toBeNull();
   act(()=>root.render(<ApprovalCompactRow item={{...item,created_at:null}} queueType="organizations" onOpen={()=>{}}/>));
   expect(row.querySelector('[data-clc-subtext]')).toBeNull();
   expect(row.querySelector('[data-row-trailing-value]')).toBeNull();
 } finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
