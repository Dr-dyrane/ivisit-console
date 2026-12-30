import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useEmergencyRequestQuery } from '../../../hooks/useEmergencyQuery';
import { useSelectedEmergencyDetail } from './useSelectedEmergencyDetail';

jest.mock('../../../hooks/useEmergencyQuery',()=>({useEmergencyRequestQuery:jest.fn()}));
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({})}));
jest.mock('../../../hooks/useReadableLocation',()=>({useReadableLocation:()=>null}));
jest.mock('../../../utils/visitContextUtils',()=>({fetchRequestVisitIdentity:jest.fn()}));
jest.mock('../../../utils/emergencyRequestMapper',()=>({buildEmergencyRenderProjection:()=>({})}));

const pending={id:'request-1',service_type:'bed',status:'pending_approval',hospital_id:'facility-1',payment_id:'payment-1',payment_status:'pending'};
const accepted={...pending,status:'accepted',payment_status:null};
const receipt={success:true,outcome:'bed_accepted',request_id:pending.id,payment_id:pending.payment_id,
  hospital_id:pending.hospital_id,service_type:'bed',request_status:'accepted'};
let host,root,current,query;
function Harness(){current=useSelectedEmergencyDetail(pending.id);return null;}
const render=async()=>act(async()=>{root.render(<Harness/>);});
beforeEach(async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  host=document.createElement('div');root=createRoot(host);
  query={isSuccess:true,request:pending,refetch:jest.fn().mockResolvedValue({data:pending})};
  useEmergencyRequestQuery.mockImplementation(()=>query);
  await render();
});
afterEach(async()=>{await act(async()=>root.unmount());});

it('does one mutation and at most two reads, then reconciles a later exact scoped Accepted snapshot',async()=>{
  const command=jest.fn().mockResolvedValue(receipt);
  await act(async()=>{await current.runInlineDispatch(pending,command,'approve_accept',pending.payment_id);});
  expect(command).toHaveBeenCalledTimes(1);
  expect(query.refetch).toHaveBeenCalledTimes(2);
  expect(current.inlineDispatch).toMatchObject({phase:'uncertain',message:expect.stringContaining('Cash approved and bed accepted')});
  await act(async()=>{await current.runInlineDispatch(pending,command,'approve_accept',pending.payment_id);});
  expect(command).toHaveBeenCalledTimes(1);
  query={...query,request:accepted};
  await render();
  expect(current.inlineDispatch.phase).toBe('confirmed');
});

it('reconciles immediately on bounded second scoped read, without requiring related payment visibility',async()=>{
  query.refetch.mockResolvedValueOnce({data:pending}).mockResolvedValueOnce({data:accepted});
  const command=jest.fn().mockResolvedValue(receipt);
  await act(async()=>{await current.runInlineDispatch(pending,command,'approve_accept',pending.payment_id);});
  expect(current.inlineDispatch.phase).toBe('confirmed');
  expect(command).toHaveBeenCalledTimes(1);
  expect(query.refetch).toHaveBeenCalledTimes(2);
});

it('keeps known commit blocked when scope is denied, and manual refresh only reads',async()=>{
  query.refetch.mockRejectedValue(new Error('scope denied'));
  const command=jest.fn().mockResolvedValue(receipt);
  await act(async()=>{await current.runInlineDispatch(pending,command,'approve_accept',pending.payment_id);});
  expect(current.inlineDispatch.phase).toBe('uncertain');
  query={...query,isSuccess:false,error:Error('scope denied'),request:accepted};
  await render();
  expect(current.inlineDispatch.phase).toBe('uncertain');
  query.refetch.mockResolvedValueOnce({data:accepted});
  await act(async()=>{await current.refreshInlineDispatch();});
  expect(current.inlineDispatch.phase).toBe('confirmed');
  expect(command).toHaveBeenCalledTimes(1);
});

it('keeps unknown transport failure distinct and does not retry the write',async()=>{
  const command=jest.fn().mockRejectedValue(new Error('network disconnected'));
  query.refetch.mockRejectedValue(new Error('network disconnected'));
  await act(async()=>{await current.runInlineDispatch(pending,command,'approve_accept',pending.payment_id);});
  expect(current.inlineDispatch).toMatchObject({phase:'uncertain',message:'The request could not be verified. Refresh before taking another action.'});
  expect(command).toHaveBeenCalledTimes(1);
  expect(query.refetch).toHaveBeenCalledTimes(1);
});
