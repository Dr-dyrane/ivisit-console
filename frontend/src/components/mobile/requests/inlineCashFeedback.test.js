import { exactCashFulfillmentReceipt, cashReceiptReadback, cashReceiptMessage } from './inlineCashFeedback';

const request = { id:'request-1', service_type:'bed', hospital_id:'hospital-1', status:'pending_approval' };
const response = { success:true, outcome:'bed_accepted', request_id:request.id, payment_id:'payment-1',
  service_type:'bed', request_status:'accepted', hospital_id:'hospital-1' };
const accepted = { ...request, status:'accepted', payment_id:'payment-1', payment_status:'completed' };

describe('committed atomic cash feedback',()=>{
  const receipt=exactCashFulfillmentReceipt(response,request,'approve_accept','payment-1');
  it('recognizes exact persisted RPC outcome, without a second write or finance visibility assumption',()=>{
    expect(receipt).toMatchObject({requestId:request.id,paymentId:'payment-1',hospitalId:'hospital-1'});
    expect(cashReceiptReadback(receipt,accepted)).toBe('confirmed');
    expect(cashReceiptReadback(receipt,{...accepted,payment_status:null})).toBe('confirmed');
    expect(cashReceiptReadback(receipt,{...accepted,payment_status:'pending'})).toBe('confirmed');
    expect(cashReceiptMessage(receipt)).toMatch(/Cash approved and bed accepted/);
  });
  it.each([
    { success:false }, { request_id:'other' }, { payment_id:'other' }, { service_type:'ambulance' },
    { outcome:'offer_sent' }, { hospital_id:null },
  ])('never interprets incomplete or wrong receipt %p as committed', override=>{
    expect(exactCashFulfillmentReceipt({...response,...override},request,'approve_accept','payment-1')).toBeNull();
  });
  it('keeps blocked stale, missing or out-of-scope request readback',()=>{
    expect(cashReceiptReadback(receipt,null)).toBeNull();
    expect(cashReceiptReadback(receipt,{...accepted,id:'other'})).toBeNull();
    expect(cashReceiptReadback(receipt,{...accepted,hospital_id:'other'})).toBeNull();
    expect(cashReceiptReadback(receipt,request)).toBeNull();
    expect(cashReceiptReadback(receipt,{...accepted,status:'cancelled'})).toBe('changed');
    expect(cashReceiptReadback(receipt,{...accepted,payment_status:'refunded'})).toBe('changed');
  });
  it('recognizes exact offer but does not claim it is still active when replaced',()=>{
    const ride={id:'ride-1',service_type:'ambulance'};
    const offer=exactCashFulfillmentReceipt({success:true,outcome:'offer_sent',request_id:ride.id,
      payment_id:'payment-2',service_type:'ambulance',assignment_id:'offer-1'},ride,'approve_offer','payment-2');
    expect(cashReceiptReadback(offer,{...ride,status:'in_progress',current_responder_assignment_id:'offer-1'})).toBe('confirmed');
    expect(cashReceiptReadback(offer,{...ride,status:'in_progress',current_responder_assignment_id:'other'})).toBeNull();
    expect(cashReceiptReadback(offer,{...ride,status:'completed',current_responder_assignment_id:'other'})).toBe('changed');
  });
});
