import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {CardPaymentNotice} from './CardPaymentNotice';
import {lookupIviWorkflowKnowledge} from '../../../features/copilot/iviWorkflowKnowledge';
import {getOrganization} from '../../../services/organizationsService';
import {useAuth} from '../../../contexts/AuthContext';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
jest.mock('../../../services/organizationsService',()=>({getOrganization:jest.fn()}));
jest.mock('../../../contexts/AuthContext',()=>({useAuth:jest.fn()}));
jest.mock('../../../lib/supabase',()=>({supabase:{functions:{invoke:jest.fn()}},demoPreviewEnabled:false}));
const actor='11111111-1111-4111-8111-111111111111',organization='22222222-2222-4222-8222-222222222222';

it.each(['missing','linked','unknown','pending','departed','dispatcher','demo','foreign','inactive'])('card setup notice %s',async kind=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const profile={id:actor,organization_id:organization,role:kind==='dispatcher'?kind:'org_admin',staff_departed_at:kind==='departed'?'past':null};
 useAuth.mockReturnValue({user:{id:actor},profile,isIsolatedDemo:kind==='demo'});
 getOrganization.mockReset().mockResolvedValue({id:kind==='foreign'?actor:organization,is_active:kind!=='inactive',verification_status:kind==='pending'?'pending':'verified',stripe_account_id:kind==='linked'?'linked':kind==='unknown'?undefined:null});
 const host=document.createElement('div'),root=createRoot(host),client=new QueryClient();
 await act(async()=>root.render(<QueryClientProvider client={client}><CardPaymentNotice/></QueryClientProvider>));
 await act(async()=>new Promise(resolve=>setTimeout(resolve,20)));
 expect(host.textContent.includes('contact iVisit support')).toBe(kind==='missing');
 if(['departed','dispatcher','demo'].includes(kind))expect(getOrganization).not.toHaveBeenCalled();
 const answer=lookupIviWorkflowKnowledge('How can I accept card payments?',{profile});
 expect(answer.body).toContain(['departed','dispatcher'].includes(kind)?'organization administrator':'iVisit support');
 await act(async()=>root.unmount());
 client.clear();
});
