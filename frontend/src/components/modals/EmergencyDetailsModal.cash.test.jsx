import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {EmergencyDetailsModal} from './EmergencyDetailsModal';
import {getEmergencyDetailProjection,approveCashAndFulfill} from '../../services/emergencyService';

jest.mock('../../contexts/AuthContext',()=>({useAuth:()=>({canOperateDispatch:()=>true,isAdmin:()=>false,profile:{organization_id:'org'}})}));
jest.mock('../../hooks/useBreakpoint',()=>({useBreakpoint:()=>({isPhone:true})}));
jest.mock('react-router-dom',()=>({...jest.requireActual('react-router-dom'),useNavigate:()=>jest.fn()}));
jest.mock('../../services/emergencyService',()=>({
  getEmergencyDetailProjection:jest.fn(),subscribeToEmergencyDetail:()=>()=>{},cashFulfillmentEnabled:true,approveCashAndFulfill:jest.fn(),
}));

describe('cash review fee coverage',()=>{
  let root,host;
  beforeEach(()=>{
    globalThis.IS_REACT_ACT_ENVIRONMENT=true;
    host=document.createElement('div');
    document.body.appendChild(host);
    root=createRoot(host);
  });
  afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
  const review=async(fee,organization_id='org',service_type='bed')=>{
    const request={id:'request',service_type,status:'pending_approval',payment_status:'pending',payment_method:'cash'};
    const latestPayment={id:'payment',emergency_request_id:request.id,organization_id,payment_method:'cash',amount:25,currency:'USD',status:'pending',ivisit_fee_amount:fee};
    getEmergencyDetailProjection.mockResolvedValue({request,latestPayment,paymentVisibilityState:'visible'});
    await act(async()=>root.render(<EmergencyDetailsModal request={request} inlineMode="review" isOpen onClose={jest.fn()}/>));
    return Array.from(host.querySelectorAll('button')).find(b=>b.textContent.includes('Approve cash'));
  };
  test.each(['bed','ambulance'])('explains the positive fee before %s approval without moving funds',async type=>{
    const approve=await review('1.25','org',type);
    expect(approve.disabled).toBe(false);
    expect(host.textContent).toContain('1.25 USD');
    expect(host.textContent).toContain('wallet must cover the iVisit fee');
    const summary=host.querySelector('summary');
    expect(summary.textContent).toContain('How to cover the fee');
    expect(host.textContent).not.toContain('Top-ups');
    await act(async()=>{summary.click();summary.parentElement.dispatchEvent(new Event('toggle'));});
    expect(host.textContent).toContain('once they settle');
    expect(host.textContent).toContain('Top-ups are unavailable');
    expect(approveCashAndFulfill).not.toHaveBeenCalled();
  });
  test.each([0,null,undefined,'invalid'])('no positive fee warning for %s',async fee=>{
    expect((await review(fee)).disabled).toBe(false);
    expect(host.textContent).not.toContain('wallet must cover');
  });
  test('keeps out-of-scope review disabled',async()=>{
    expect((await review(1.25,'other')).disabled).toBe(true);
    expect(host.textContent).toContain('Only the payment-owning organization');
    expect(host.textContent).not.toContain('wallet must cover');
  });
});
