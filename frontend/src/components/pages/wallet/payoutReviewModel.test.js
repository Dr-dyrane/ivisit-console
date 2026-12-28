import { canReviewOrganizationPayout, parsePayoutCents, getDemoAvailableCents, createDemoPayoutReceipt, resolveDemoPayoutReceipt } from './payoutReviewModel';
const actorId='11111111-1111-4111-8111-111111111111';
const organizationId='22222222-2222-4222-8222-222222222222';
const requestId='33333333-3333-4333-8333-333333333333';
const scope={demo:true, orgAdmin:true, admin:false, actorId, organizationId};
test('only the isolated organization administrator may access review',()=>{
  expect(canReviewOrganizationPayout(scope)).toBe(true);
  for(const invalid of [{demo:false},{demo:undefined},{orgAdmin:false},{admin:true},{organizationId:null},{actorId:'wrong'}])
    expect(canReviewOrganizationPayout({...scope,...invalid})).toBe(false);
});
test('positive exact cents, known fresh USD balance only',()=>{
  expect(parsePayoutCents('12.50')).toBe(1250);
  for(const invalid of ['0','0.00','12.501','1e2','-0.01','NaN','Infinity','1,000.00','',null]) expect(parsePayoutCents(invalid)).toBeNull();
  expect(getDemoAvailableCents({currency:'USD',balance:0},{wallet:'ready'})).toBe(0);
  expect(getDemoAvailableCents({currency:'USD',balance:12.50},{wallet:'ready'})).toBe(1250);
  expect(getDemoAvailableCents({currency:'USD',balance:12.50},{wallet:'stale'})).toBeNull();
  expect(getDemoAvailableCents({currency:'EUR',balance:12.50},{wallet:'ready'})).toBeNull();
});
test('synthetic submission is pending and receipt identity survives terminal transitions',()=>{
  const receipt=createDemoPayoutReceipt({amountCents:1250,requestId,organizationId});
  expect(receipt).toEqual({success:true,request_id:requestId,organization_id:organizationId,amount:12.50,currency:'usd',status:'pending',payout_id:null,reconciliation_required:true,simulated:true});
  const paid=resolveDemoPayoutReceipt(receipt,'paid');
  expect(paid).toEqual({...receipt,status:'paid',reconciliation_required:false});
  expect(resolveDemoPayoutReceipt(paid,'failed')).toBe(paid);
  expect(resolveDemoPayoutReceipt({...receipt,simulated:false},'paid').status).toBe('pending');
  expect(createDemoPayoutReceipt({amountCents:0,requestId,organizationId})).toBeNull();
});
