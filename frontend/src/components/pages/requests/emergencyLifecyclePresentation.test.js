import {
  buildEmergencyLifecyclePresentation,
  canActorCompleteEmergency,
} from './emergencyLifecyclePresentation';

const READY_PAYMENT = {
  payment_id: 'payment-1',
  payment_method: 'cash',
  payment_status: 'completed',
};

const ACCEPTED_ASSIGNMENT = {
  current_responder_assignment_id: 'assignment-1',
  ambulance_id: 'ambulance-1',
  responder_id: 'responder-1',
};

const present = (request, options = {}) => buildEmergencyLifecyclePresentation(request, {
  canManage: true,
  receivers: { details: true, dispatch: true, complete: true, cancel: true },
  ...options,
});

describe('emergency lifecycle presentation', () => {
  it('shows approval review only to management roles, preserving read-only details', () => {
    const request = { id: 'cash-req', service_type: 'bed', status: 'pending_approval', payment_status: 'pending', payment_method: 'cash' };
    expect(present(request).actions.primary.kind).toBe('review');
    expect(present(request, { canManage: false }).actions.primary.kind).toBe('details');
  });
  it('offers ambulance dispatch only for a paid, unassigned in-progress request', () => {
    const lifecycle = present({
      id: 'request-1',
      status: 'in_progress',
      service_type: 'ambulance',
      ...READY_PAYMENT,
    });

    expect(lifecycle.status.label).toBe('Ready to dispatch');
    expect(lifecycle.progress).toMatchObject({ currentKey: 'pending_approval', activeIndex: 0 });
    expect(lifecycle.actions.primary).toMatchObject({
      kind: 'dispatch',
      label: 'Dispatch',
      available: true,
      receiver: 'console_dispatch_emergency',
    });
  });

  it('treats an active responder offer as awaiting acceptance, never dispatchable again', () => {
    const lifecycle = present({
      id: 'request-2',
      status: 'in_progress',
      service_type: 'ambulance',
      ...READY_PAYMENT,
      current_responder_assignment_id: 'assignment-1',
      ambulance_id: 'ambulance-1',
    });

    expect(lifecycle.status.label).toBe('Awaiting responder');
    expect(lifecycle.progress).toMatchObject({ currentKey: 'pending_approval', activeIndex: 0 });
    expect(lifecycle.actions.dispatch).toMatchObject({ available: false });
    expect(lifecycle.actions.primary.kind).toBe('details');
  });

  it('shows dispatched only after accepted assignment evidence and hides earlier commands', () => {
    const lifecycle = present({
      id: 'request-3',
      status: 'accepted',
      service_type: 'ambulance',
      ...READY_PAYMENT,
      ...ACCEPTED_ASSIGNMENT,
    });

    expect(lifecycle.status.label).toBe('Dispatched');
    expect(lifecycle.progress.currentKey).toBe('accepted');
    expect(lifecycle.actions.dispatch.available).toBe(false);
    expect(lifecycle.actions.complete.available).toBe(false);
    expect(lifecycle.actions.primary.kind).toBe('details');
  });

  it('allows arrival completion only for the assigned responder', () => {
    const request = {
      id: 'request-4',
      status: 'arrived',
      service_type: 'ambulance',
      patient_acknowledged_arrival_at: '2026-07-14T20:40:00.000Z',
      ...ACCEPTED_ASSIGNMENT,
    };
    const assignedResponderCanComplete = canActorCompleteEmergency(request, {
      isProvider: true,
      userId: 'responder-1',
    });
    const lifecycle = present(request, {
      canComplete: assignedResponderCanComplete,
      receivers: { details: true, complete: true },
    });

    expect(assignedResponderCanComplete).toBe(true);
    expect(canActorCompleteEmergency(request, {
      canManage: true,
      isProvider: false,
      userId: 'manager-1',
    })).toBe(false);
    expect(lifecycle.actions.primary).toMatchObject({
      kind: 'complete',
      label: 'Complete ride',
      available: true,
      receiver: 'responder_complete_emergency',
    });
  });

  it('shows the next milestone without granting managers responder authority', () => {
    const request = {id:'ride', service_type:'ambulance', ...READY_PAYMENT, ...ACCEPTED_ASSIGNMENT};
    expect(present({...request,status:'accepted'}).actions.nextMilestone.label).toBe('Awaiting arrival');
    const waiting = present({...request,status:'arrived'},{canComplete:true});
    expect(waiting.actions.complete.available).toBe(false);
    expect(waiting.actions.nextMilestone.label).toBe('Awaiting patient confirmation');
    const confirmed = {...request,status:'arrived',patient_acknowledged_arrival_at:'2026-07-14T20:40:00Z'};
    expect(present(confirmed).actions.nextMilestone.label).toBe('Awaiting completion');
    expect(present(confirmed,{canComplete:true}).actions.primary.label).toBe('Complete ride');
    expect(present({...confirmed,status:'completed'}).actions.nextMilestone).toBeNull();
  });

  it('distinguishes responder arrival from patient confirmation', () => {
    const awaitingPatient = present({
      id: 'request-arrived',
      status: 'arrived',
      service_type: 'ambulance',
      ...ACCEPTED_ASSIGNMENT,
    });
    const confirmed = present({
      id: 'request-confirmed',
      status: 'arrived',
      service_type: 'ambulance',
      patient_acknowledged_arrival_at: '2026-07-14T20:40:00.000Z',
      ...ACCEPTED_ASSIGNMENT,
    });

    expect(awaitingPatient.status.label).toBe('Arrived');
    expect(awaitingPatient.arrival).toEqual({
      acknowledged: false,
      patientAcknowledgedAt: null,
    });
    expect(confirmed.status.label).toBe('Arrival confirmed');
    expect(confirmed.arrival).toEqual({
      acknowledged: true,
      patientAcknowledgedAt: '2026-07-14T20:40:00.000Z',
    });
  });

  it.each(['completed', 'cancelled'])(
    'keeps %s requests free of dispatch, complete, and cancel commands',
    (status) => {
      const lifecycle = present({
        id: `request-${status}`,
        status,
        service_type: 'ambulance',
        ...READY_PAYMENT,
        ...ACCEPTED_ASSIGNMENT,
      }, { canComplete: true });

      expect(lifecycle.actions).toMatchObject({
        dispatch: { available: false },
        complete: { available: false },
        cancel: { available: false },
        primary: { kind: 'details' },
      });
    }
  );

  it('uses the bed receivers only when payment and facility evidence are ready', () => {
    const ready = present({
      id: 'bed-1',
      status: 'in_progress',
      service_type: 'bed',
      hospital_id: 'hospital-1',
      ...READY_PAYMENT,
    });
    const accepted = present({
      id: 'bed-2',
      status: 'accepted',
      service_type: 'bed',
      hospital_id: 'hospital-1',
    }, { canComplete: true });

    expect(ready.status.label).toBe('Ready to accept');
    expect(ready.actions.primary).toMatchObject({
      kind: 'dispatch',
      label: 'Accept bed',
      receiver: 'console_accept_bed_emergency',
    });
    expect(accepted.actions.primary).toMatchObject({
      kind: 'complete',
      receiver: 'console_complete_emergency',
    });
  });

  describe('service-specific progress', () => {
    const bed = {
      id: 'bed-history',
      service_type: 'bed',
      hospital_id: 'hospital-1',
      ...READY_PAYMENT,
    };
    const steps = [
      { key: 'pending_approval', label: 'Requested' },
      { key: 'accepted', label: 'Reserved' },
      { key: 'completed', label: 'Completed' },
    ];
    const ride = {
      id: 'ride-history',
      service_type: 'ambulance',
      ...READY_PAYMENT,
      ...ACCEPTED_ASSIGNMENT,
    };

    it.each([
      ['pending_approval', 'pending_approval', 0],
      ['in_progress', 'pending_approval', 0],
      ['accepted', 'accepted', 1],
      ['completed', 'completed', 2],
      ['resolved', 'completed', 2],
      ['cancelled', 'pending_approval', 0],
      ['payment_declined', 'pending_approval', 0],
      ['unrecognized', 'pending_approval', 0],
    ])('projects bed %s without manufacturing an arrival milestone', (status, currentKey, activeIndex) => {
      const result = present({ ...bed, status }, { canComplete: true });
      expect(result.progress).toMatchObject({
        steps,
        keys: steps.map((step) => step.key),
        currentKey,
        activeIndex,
      });
      expect(result.progress.steps.some((step) => step.key === 'arrived')).toBe(false);
    });

    it('keeps direct bed completion available after reservation', () => {
      const reserved = present({ ...bed, status: 'accepted' }, { canComplete: true });
      expect(reserved.actions.primary).toMatchObject({ kind: 'complete', receiver: 'console_complete_emergency' });
      const completed = present({ ...bed, status: 'completed', completed_at: '2026-12-31T20:00:00Z' }, { canComplete: true });
      expect(completed.actions.complete.available).toBe(false);
      expect(completed.progress.currentKey).toBe('completed');
    });

    it.each([
      ['arrived', undefined, 'arrived', 2],
      ['completed', '2026-12-31T19:00:00Z', 'completed', 3],
      ['cancelled', '2026-12-31T19:00:00Z', 'arrived', 2],
    ])('retains explicit legacy bed arrival evidence for %s', (status, arrived_at, currentKey, activeIndex) => {
      const result = present({ ...bed, status, arrived_at }, { canComplete: true });
      expect(result.progress).toMatchObject({
        keys: ['pending_approval', 'accepted', 'arrived', 'completed'],
        currentKey,
        activeIndex,
      });
      expect(result.progress.steps[2]).toEqual({ key: 'arrived', label: 'Arrived' });
      if (status === 'arrived') {
        expect(result.status.label).toBe('Arrived');
        expect(result.actions.complete.available).toBe(true);
      }
    });

    it.each([null, '', 'not an event', '   '])('does not infer a historical bed arrival from malformed evidence (%s)', (arrived_at) => {
      const result = present({ ...bed, status: 'completed', arrived_at, bed_number: 'B-4' });
      expect(result.progress.steps).toEqual(steps);
    });

    it('does not promote contradictory or ambulance-only metadata into bed arrival', () => {
      const unexpectedArrivalTimestamp = '2026-12-31T19:00:00Z';
      const accepted = present({ ...bed, status: 'accepted', arrived_at: unexpectedArrivalTimestamp });
      expect(accepted.progress.steps).toEqual(steps);
      const completed = present({ ...bed, status: 'completed', patient_acknowledged_arrival_at: unexpectedArrivalTimestamp });
      expect(completed.progress.steps).toEqual(steps);
    });

    it('uses dynamic progress keys and preserves ambulance arrival and confirmation gates', () => {
      const ambulanceSteps = [
        { key: 'pending_approval', label: 'Requested' },
        { key: 'accepted', label: 'Response' },
        { key: 'arrived', label: 'Arrived' },
        { key: 'completed', label: 'Completed' },
      ];
      const waiting = present({ ...ride, status: 'arrived' }, { canComplete: true });
      const confirmed = present({
        ...ride,
        status: 'arrived',
        patient_acknowledged_arrival_at: '2026-12-31T19:00:00Z',
      }, { canComplete: true });
      expect(waiting.progress).toMatchObject({ steps: ambulanceSteps, currentKey: 'arrived', activeIndex: 2 });
      expect(waiting.actions.complete.available).toBe(false);
      expect(waiting.actions.nextMilestone.label).toBe('Awaiting patient confirmation');
      expect(confirmed.actions.complete).toMatchObject({ available: true, receiver: 'responder_complete_emergency' });
      expect(present({ ...ride, status: 'completed' }).progress).toMatchObject({
        steps: ambulanceSteps,
        keys: ambulanceSteps.map((step) => step.key),
        currentKey: 'completed',
        activeIndex: 3,
      });
      expect(present({ ...ride, status: 'cancelled', arrived_at: '2026-12-31T19:00:00Z' }).progress).toMatchObject({
        currentKey: 'arrived', activeIndex: 2,
      });
    });

    it.each(['booking', 'unknown'])('preserves legacy generic %s progress without changing action authorization', (service_type) => {
      const result = present({ ...bed, service_type, status: 'in_progress' }, { canComplete: true });
      expect(result.progress.keys).toEqual(['pending_approval', 'accepted', 'arrived', 'completed']);
      expect(result.actions.dispatch.available).toBe(false);
      expect(result.actions.complete.available).toBe(false);
    });
  });

  it.each([
    [
      'missing payment identity',
      { payment_method: 'cash', payment_status: 'completed' },
      'Awaiting payment',
    ],
    [
      'missing settlement method',
      { payment_id: 'payment-1', payment_status: 'completed' },
      'Payment recorded',
    ],
    [
      'partial assignment evidence',
      { ...READY_PAYMENT, ambulance_id: 'ambulance-1' },
      'Assignment pending',
    ],
  ])('fails closed with %s', (_, evidence, label) => {
    const lifecycle = present({
      id: 'request-closed',
      status: 'in_progress',
      service_type: 'ambulance',
      ...evidence,
    });

    expect(lifecycle.status.label).toBe(label);
    expect(lifecycle.actions.dispatch.available).toBe(false);
    expect(lifecycle.actions.primary.kind).toBe('details');
  });

  it('does not invent dispatch or completion receivers for booking or unknown states', () => {
    const booking = present({
      id: 'booking-1',
      status: 'in_progress',
      service_type: 'booking',
      ...READY_PAYMENT,
    }, { canComplete: true });
    const unknown = present({
      id: 'request-unknown',
      status: 'mystery',
      service_type: 'ambulance',
      ...READY_PAYMENT,
    }, { canComplete: true });

    expect(booking.service).toMatchObject({ dispatchReceiver: null, completeReceiver: null });
    expect(booking.actions.primary.kind).toBe('details');
    expect(unknown.status).toMatchObject({ label: 'Unknown status', degraded: true });
    expect(unknown.actions.primary.kind).toBe('details');
  });

  it('normalizes the legacy dispatched alias before deriving its status and CTA', () => {
    const lifecycle = present({
      id: 'request-alias',
      status: 'dispatched',
      service_type: 'ambulance',
      ...READY_PAYMENT,
    });

    expect(lifecycle.status).toMatchObject({ key: 'in_progress', label: 'Ready to dispatch' });
    expect(lifecycle.progress.currentKey).toBe('pending_approval');
    expect(lifecycle.actions.primary.kind).toBe('dispatch');
  });

  it('requires an explicit mounted receiver before exposing a command', () => {
    const lifecycle = buildEmergencyLifecyclePresentation({
      id: 'request-no-receiver',
      status: 'in_progress',
      service_type: 'ambulance',
      ...READY_PAYMENT,
    }, { canManage: true, receivers: { details: true } });

    expect(lifecycle.actions.dispatch).toMatchObject({
      available: false,
      reason: 'Dispatch is not available from this request.',
    });
    expect(lifecycle.actions.primary.kind).toBe('details');
  });

  it('keeps payment retry unavailable even when a callback is mounted', () => {
    const lifecycle = buildEmergencyLifecyclePresentation({
      id: 'request-payment-declined',
      user_id: 'patient-1',
      status: 'payment_declined',
      service_type: 'ambulance',
    }, {
      canManage: true,
      receivers: { details: true, retryPayment: true },
    });

    expect(lifecycle.actions.retryPayment).toEqual({
      kind: 'retry',
      label: 'Retry payment',
      available: false,
      receiver: null,
      reason: 'Payment retry is not available here.',
    });
    expect(lifecycle.actions.primary.kind).toBe('details');
  });
});
