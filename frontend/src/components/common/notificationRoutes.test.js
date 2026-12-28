import { resolveNotificationDestination, filterHospitalNotificationDestination, filterPaymentNotificationDestination, filterNotificationDestination } from './notificationRoutes';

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


describe('notification Open affordance matches the real navigation persona', () => {
  const org = {role:'org_admin', organization_id:'org-1', organization_scope:{state:'ready', organizationId:'org-1', facilityIds:['facility-1']}};
  const dispatcher = {...org, role:'dispatcher'};
  const doctor = {role:'provider', provider_type:'doctor'};
  const driver = {role:'provider', provider_type:'driver'};
  const patients = [{role:'patient'}, {role:'viewer'}, {role:'sponsor'}, null];
  it.each(['/ambulances?id=fleet-1','/doctors?id=staff-1','/hospitals?id=facility-1','/wallet?tab=payments&id=payment-1&receipt=1'])('shows %s only to management with ready scope', destination=>{
    expect(filterNotificationDestination(destination,{role:'admin'})).toBe(destination);
    expect(filterNotificationDestination(destination,org)).toBe(destination);
    for(const denied of [...patients,dispatcher,doctor,driver,{...org,organization_scope:{state:'missing_org'}}]) {
      expect(filterNotificationDestination(destination,denied)).toBeNull();
    }
  });
  it('distinguishes provider and dispatcher operations from forbidden Visits',()=>{
    const request='/emergencies?id=request-1', visit='/visits?id=visit-1';
    for(const allowed of [doctor,driver,dispatcher,org,{role:'admin'}]) expect(filterNotificationDestination(request,allowed)).toBe(request);
    for(const denied of [...patients,{...dispatcher,organization_scope:null}]) expect(filterNotificationDestination(request,denied)).toBeNull();
    for(const allowed of [doctor,org,{role:'admin'}]) expect(filterNotificationDestination(visit,allowed)).toBe(visit);
    for(const denied of [...patients,driver,dispatcher]) expect(filterNotificationDestination(visit,denied)).toBeNull();
  });
});

describe('canonical keyed event identity',()=>{
  const requestId='11111111-1111-4111-8111-111111111111';
  const paymentId='22222222-2222-4222-8222-222222222222';
  const event={type:'emergency', action_type:'approve_cash_payment', target_id:requestId,
    event_key:`emergency_request:${requestId}:payment:${paymentId}:cash_approval_required`,
    action_data:{id:requestId,requestId,paymentId},metadata:{requestId,paymentId}};
  it('never uses the accompanying payment or assignment ID as a request ID',()=>{
    expect(resolveNotificationDestination(event)).toBe(`/emergencies?id=${requestId}`);
    for(const invalid of [{...event,target_id:paymentId},{...event,target_id:null},{...event, action_data:{requestId:paymentId}},
      {...event,metadata:{requestId:paymentId}}, {...event,event_key:`emergency_request:${paymentId}:created`},
      {...event,event_key:'emergency_request:invalid:created'},{...event,event_key:`emergency_request:${requestId}:other`},
      {...event,event_key:`emergency_request:${requestId}:created`},{...event,action_type:'unknown'},{...event,type:'hospital'}]) {
      expect(resolveNotificationDestination(invalid)).toBeNull();
    }
  });
  it('requires the payment event key and metadata to agree with the exact receipt',()=>{
    const payment={type:'payment',action_type:'view_payment',target_id:paymentId,event_key:`payment:${paymentId}:status:completed`,action_data:{id:paymentId,paymentId,requestId},metadata:{paymentId,requestId}};
    expect(resolveNotificationDestination(payment)).toBe(`/wallet?tab=payments&id=${paymentId}&receipt=1`);
    expect(resolveNotificationDestination({...payment,event_key:`payment:${requestId}:status:completed`})).toBeNull();
    expect(resolveNotificationDestination({...payment,metadata:{paymentId:requestId}})).toBeNull();
    expect(resolveNotificationDestination({...payment,event_key:`payment:${paymentId}:status:pending`})).toBeNull();
  });
});


test('canonical booked or transitioned scheduled visit opens exact scheduled-only record; consult reads do not open history',()=>{
  const visitId='11111111-1111-4111-8111-111111111111', eventId='22222222-2222-4222-8222-222222222222';
  const event={type:'visit',action_type:'view_scheduled_visit',target_id:visitId,event_key:`scheduled_visit:${visitId}:booked:clinician`,action_data:{id:visitId,visitId},metadata:{visitId}};
  const expected=`/visits?id=${visitId}&source=scheduled`;
  expect(resolveNotificationDestination(event)).toBe(expected);
  expect(resolveNotificationDestination({...event,event_key:`scheduled_visit:${visitId}:transition:${eventId}:reassigned`,metadata:{visitId,transitionEventId:eventId}})).toBe(expected);
  expect(resolveNotificationDestination({...event,event_key:`scheduled_visit:${eventId}:booked:clinician`})).toBeNull();
  expect(resolveNotificationDestination({...event,action_data:{id:eventId}})).toBeNull();
  expect(resolveNotificationDestination({...event,action_type:'open_async_consult',event_key:`async_consult_message:${eventId}:received`,action_data:{id:visitId,visitId,messageId:eventId}})).toBe(expected);
  expect(resolveNotificationDestination({...event,action_type:'open_async_consult',event_key:`async_consult_message:${eventId}:received`,action_data:{id:visitId,visitId,messageId:visitId}})).toBeNull();
  expect(filterNotificationDestination(expected,{role:'provider',provider_type:'doctor'})).toBe(expected);
  expect(filterNotificationDestination(expected,{role:'provider',provider_type:'driver'})).toBeNull();
  expect(resolveNotificationDestination({type:'system',action_type:'view_driver_assignment',event_key:`ambulance_staffing:${eventId}:assigned`,target_id:visitId})).toBeNull();
});

describe('canonical support lifecycle notification', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  const other = '22222222-2222-4222-8222-222222222222';
  const event = { type:'support', action_type:'view_ticket', target_id:id,
    event_key:'support_ticket:' + id + ':status:resolved:123456',
    action_data:{id,ticketId:id},
    metadata:{ticketId:id,status:'resolved',eventName:'support.status.resolved'} };
  it('opens its exact ticket, only for an allowed route', () => {
    const route = '/support-tickets?id='+id+'&notification=1';
    expect(resolveNotificationDestination(event)).toBe(route);
    expect(filterNotificationDestination(route,{role:'admin'})).toBe(route);
    expect(filterNotificationDestination(route,{role:'patient'})).toBeNull();
  });
  it.each([
    {...event,target_id:other},
    {...event,event_key:null},
    {...event,action_data:{id,ticketId:other}},
    {...event,metadata:{...event.metadata,status:'closed'}},
    {...event,metadata:{...event.metadata,ticketId:other}},
    {...event,event_key:'support_ticket:'+id+':status:pending:123456'},
  ])('rejects inconsistent or noncanonical records', invalid => {
    expect(resolveNotificationDestination(invalid)).toBeNull();
  });
});
