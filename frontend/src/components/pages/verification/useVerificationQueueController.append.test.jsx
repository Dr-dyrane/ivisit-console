import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useVerificationQueueController} from './useVerificationQueueController';
import {getVerificationQueue,subscribeToVerificationQueue} from '../../../services/verificationService';
import {getOrgVerificationQueue,subscribeToOrgVerificationQueue} from '../../../services/orgVerificationService';
jest.mock('../../../services/verificationService',()=>({getVerificationQueue:jest.fn(),subscribeToVerificationQueue:jest.fn(),verifyProvider:jest.fn()}));
jest.mock('../../../services/orgVerificationService',()=>({getOrgVerificationQueue:jest.fn(),subscribeToOrgVerificationQueue:jest.fn(),verifyOrganization:jest.fn(),getPrivateVerificationDocumentUrl:jest.fn(),reviewFacilityClaim:jest.fn(),reviewOnboardingOrganization:jest.fn(),reviewOrganizationEvidence:jest.fn()}));
jest.mock('sonner',()=>({toast:{success:jest.fn(),error:jest.fn()}}));
jest.mock('../../../utils/errorHandler',()=>({handleApiError:jest.fn()}));
const rows=(prefix,count)=>Array.from({length:count},(_,i)=>({id:prefix+(i+1),created_at:new Date(2000000000000-i*60000).toISOString()}));
const page=(all,{page=1,limit=12,search=''})=>{const list=all.filter(x=>!search||x.id.includes(search));return {data:list.slice((page-1)*limit,page*limit),pagination:{total:list.length},stats:{pending:list.length,total:list.length}};};
const flush=()=>act(async()=>{await Promise.resolve();await Promise.resolve();});
let mounted,root,state;
const Harness=({organizationId}={})=>{state=useVerificationQueueController({canReview:true,canApprove:true,organizationId});return null;};
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;jest.clearAllMocks();subscribeToVerificationQueue.mockReturnValue(()=>{});subscribeToOrgVerificationQueue.mockReturnValue(()=>{});mounted=document.createElement('div');document.body.appendChild(mounted);root=createRoot(mounted);});
afterEach(()=>{act(()=>root.unmount());mounted.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
test('load more refreshes the whole live queue prefix after an earlier decision, no skipped or duplicate IDs',async()=>{
 let pending=rows('p',30);
 getVerificationQueue.mockImplementation(async opts=>page(pending,opts));
 getOrgVerificationQueue.mockImplementation(async opts=>page(rows('f',30),opts));
 act(()=>root.render(<Harness/>));await flush();
 expect(state.sortedItems.map(x=>x.id)).toEqual(pending.slice(0,12).map(x=>x.id));
 // A separately completed decision removes an early record. The next fetch
 // must not use a stale offset 12, which would omit the shifted thirteenth.
 pending=pending.filter(x=>x.id!=='p2');
 act(()=>state.pagination.loadMore());await flush();
 expect(state.sortedItems.map(x=>x.id)).toEqual(pending.slice(0,24).map(x=>x.id));
 expect(new Set(state.sortedItems.map(x=>x.id)).size).toBe(24);
 expect(state.pagination.hasMore).toBe(true);
 act(()=>state.pagination.loadMore());await flush();
 expect(state.sortedItems).toHaveLength(29);expect(state.pagination.hasMore).toBe(false);
 expect(getVerificationQueue.mock.calls.every(([q])=>q.page===1)).toBe(true);
});
test('late provider results cannot replace facility rows or total after switching queues',async()=>{
 let resolve;
 getVerificationQueue.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
 getOrgVerificationQueue.mockImplementation(async opts=>page(rows('f',25),opts));
 act(()=>root.render(<Harness/>));await flush();
 act(()=>state.setQueueType('organizations'));await flush();
 expect(state.sortedItems.map(x=>x.id)).toEqual(rows('f',25).slice(0,12).map(x=>x.id));
 await act(async()=>{resolve(page(rows('p',99),{page:1,limit:12}));await Promise.resolve();});
 expect(state.pagination.totalCount).toBe(25);
 expect(state.sortedItems.every(x=>x.id.startsWith('f'))).toBe(true);
});

test('both approval queue receivers receive the exact organization and return scoped totals',async()=>{
 const organizationId='12345678-1234-4234-a234-123456789abc';
 getVerificationQueue.mockImplementation(async opts=>{expect(opts.organizationId).toBe(organizationId);return page(rows('p',4),opts)});
 getOrgVerificationQueue.mockImplementation(async opts=>{expect(opts.organizationId).toBe(organizationId);return page(rows('f',3),opts)});
 act(()=>root.render(<Harness organizationId={organizationId}/>));await flush();
 expect(state.pagination.totalCount).toBe(4);
 act(()=>state.setQueueType('organizations'));await flush();
 expect(state.pagination.totalCount).toBe(3);
 expect(state.sortedItems.map(row=>row.id)).toEqual(['f1','f2','f3']);
});
