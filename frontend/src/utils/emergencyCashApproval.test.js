import fs from 'fs';
import { isEmergencyCashPaymentPair, shouldCombineEmergencyCashApproval } from './emergencyCashApproval';

describe('emergency cash approval surface parity', () => {
  it.each(['bed','ambulance'])('combines %s for live opt-in and isolated demo, never flag-off live', service_type => {
    const request = {id:'request',service_type};
    expect(shouldCombineEmergencyCashApproval(request,true,false)).toBe(true);
    expect(shouldCombineEmergencyCashApproval(request,false,true)).toBe(true);
    expect(shouldCombineEmergencyCashApproval(request,false,false)).toBe(false);
  });
  it.each([undefined, 'visit', 'scheduled'])('does not combine non-emergency service %s', service_type => {
    expect(shouldCombineEmergencyCashApproval({id:'request',service_type},true,true)).toBe(false);
  });
  it('requires exact payment foreign key, rejecting stale or unrelated payment projections', () => {
    const request = {id:'request'};
    expect(isEmergencyCashPaymentPair(request,{id:'payment',emergency_request_id:'request'})).toBe(true);
    expect(isEmergencyCashPaymentPair(request,{id:'payment',emergency_request_id:'other'})).toBe(false);
    expect(isEmergencyCashPaymentPair(request,{id:'payment'})).toBe(false);
    expect(isEmergencyCashPaymentPair(request,null)).toBe(false);
  });
  it('uses the same flag decision for inline and standalone emergency detail commands, including Visits entry', () => {
    const modal=fs.readFileSync('src/components/modals/EmergencyDetailsModal.jsx','utf8');
    const visits=fs.readFileSync('src/components/pages/VisitsPage.jsx','utf8');
    expect(visits).toContain('<EmergencyDetailsModal');
    expect(modal).toContain('shouldCombineEmergencyCashApproval(activeRequest, cashFulfillmentEnabled, demoPreviewEnabled)');
    expect(modal).toContain('isEmergencyCashPaymentPair(activeRequest, paymentData)');
    expect(modal).toContain('() => combinedCash ? approveCashAndFulfill(paymentData.id, activeRequest.id) : approveCashPayment(paymentData.id, activeRequest.id)');
    expect(modal).toContain('await (combinedCash ? approveCashAndFulfill(paymentData.id, activeRequest.id) : approveCashPayment(paymentData.id, activeRequest.id))');
  });
});
