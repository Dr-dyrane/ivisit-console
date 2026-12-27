import { resolveNotificationDestination, filterHospitalNotificationDestination, filterPaymentNotificationDestination } from './notificationRoutes';

describe('notification route resolution', () => {
  it.each([
    ['ambulance', '/ambulances?id=record-1'],
    ['doctor', '/doctors?id=record-1'],
    ['hospital', '/hospitals?id=record-1'],
    ['visit', '/visits?id=record-1'],
    ['emergency_request', '/emergencies?id=record-1'],
  ])('routes %s notifications to their canonical detail surface', (type, destination) => {
    expect(resolveNotificationDestination({ type, target_id: 'record-1', action_type: 'updated' }))
      .toBe(destination);
  });

  it.each([
    'acknowledge_responder_arrival',
    'approve_cash_payment',
    'respond_emergency_offer',
    'track_emergency',
    'view_emergency',
    'view_emergency_assignment',
    'view_emergency_request',
    'view_emergency_visit',
  ])('routes canonical emergency action %s to the Request surface', (actionType) => {
    expect(resolveNotificationDestination({
      type: 'emergency',
      action_type: actionType,
      action_data: { requestId: 'request-1' },
    })).toBe('/emergencies?id=request-1');
  });

  it('prefers canonical action routing and action_data identity over compatibility fields', () => {
    expect(resolveNotificationDestination({
      type: 'hospital',
      action_type: 'view_emergency',
      action_data: { requestId: 'REQ 10/2' },
      target_id: 'legacy-hospital-id',
      metadata: { targetId: 'metadata-hospital-id' },
    })).toBe('/emergencies?id=REQ%2010%2F2');
  });

  it('falls back to legacy target identity for a canonical emergency action', () => {
    expect(resolveNotificationDestination({
      type: 'emergency',
      action_type: 'view_emergency',
      target_id: 'legacy-request-id',
    })).toBe('/emergencies?id=legacy-request-id');
  });

  it('uses the compatibility metadata target and safely encodes it', () => {
    expect(resolveNotificationDestination({
      type: 'hospital',
      metadata: { targetId: 'HSP 10/2' },
      action_type: 'updated',
    })).toBe('/hospitals?id=HSP%2010%2F2');
  });

  it.each([
    { type: 'news', target_id: 'article-1', action_type: 'published' },
    { type: 'user', target_id: 'user-1', action_type: 'updated' },
    { type: 'hospital', target_id: 'hospital-1', action_type: 'deleted' },
    { type: 'hospital', action_type: 'updated' },
  ])('leaves notifications without a proven live-record destination inert', (notification) => {
    expect(resolveNotificationDestination(notification)).toBeNull();
  });
});

describe('Hospital notification management authority',()=>{
  const destination='/hospitals?id=hospital-1';
  const linked={role:'org_admin',organization_id:'org-1',organization_scope:{state:'ready',organizationId:'org-1',facilityIds:['hospital-1','hospital-2']}};
  it('keeps the platform and exact scoped organization links',()=>{
    expect(filterHospitalNotificationDestination(destination,{role:'admin'})).toBe(destination);
    expect(filterHospitalNotificationDestination(destination,linked)).toBe(destination);
  });
  it('leaves historical events readable without unavailable management links',()=>{
    for(const profile of [{role:'viewer'},{role:'provider'},{role:'dispatcher'},{role:'sponsor'},{role:'patient'},{role:'org_admin'}, {...linked,organization_id:'different'}, {...linked,organization_scope:{...linked.organization_scope,facilityIds:['other']}}]){
      expect(filterHospitalNotificationDestination(destination,profile)).toBeNull();
    }
    expect(filterHospitalNotificationDestination('/emergencies?id=123',{role:'provider'})).toBe('/emergencies?id=123');
  });
});

describe('canonical payment receipt notification', () => {
  const paymentId='11111111-1111-4111-8111-111111111111';
  const requestId='22222222-2222-4222-8222-222222222222';
  const destination=`/wallet?tab=payments&id=${paymentId}&receipt=1`;
  const event={type:'payment',action_type:'view_payment',target_id:paymentId,
    action_data:{id:paymentId,paymentId,requestId}};
  it('routes the payment UUID, never the accompanying emergency request UUID',()=>{
    expect(resolveNotificationDestination(event)).toBe(destination);
    expect(resolveNotificationDestination({...event,target_id:null})).toBe(destination);
    expect(resolveNotificationDestination({...event,target_id:requestId})).toBeNull();
    expect(resolveNotificationDestination({...event,target_id:null,action_data:{requestId}})).toBeNull();
    expect(resolveNotificationDestination({...event,target_id:'PAYMENT-1'})).toBeNull();
    expect(resolveNotificationDestination({...event,type:'emergency'})).toBeNull();
  });
  it('leaves payment-owner history readable without exposing a forbidden Console route',()=>{
    expect(filterPaymentNotificationDestination(destination,{role:'admin'})).toBe(destination);
    const profile={role:'org_admin',organization_id:'org-1',organization_scope:{state:'ready',organizationId:'org-1'}};
    expect(filterPaymentNotificationDestination(destination,profile)).toBe(destination);
    for(const denied of [{role:'patient'},{role:'provider'},{role:'dispatcher'},{role:'org_admin'},{...profile,organization_id:'org-2'}]){
      expect(filterPaymentNotificationDestination(destination,denied)).toBeNull();
    }
  });
});
