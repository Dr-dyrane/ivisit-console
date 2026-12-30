import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MobileEmergencyDetailSheet } from './MobileEmergencyDetailSheet';
import { requestIdentity } from '../../../constants/recordIdentity';

jest.mock('../../modals/EmergencyDetailsModal',()=>({EmergencyDetailsModal:()=>null}));

jest.mock('../MobileDetailSheet', () => ({
  MobileDetailSheet: () => null,
}));

jest.mock('../../../features/copilot', () => ({
  CopilotActionButton: () => null,
  createEmergencyNextActionRequest: (data) => data,
}));

const ready = {
  id: 'request-1', status: 'in_progress', hospital_id: 'hospital-1',
  payment_id: 'payment-1', payment_status: 'completed', payment_method: 'card',
  patient_name: 'Example patient',
};

const present = (request, overrides = {}) => {
  const onDispatch = jest.fn();
  const onClose = jest.fn();
  const runInlineDispatch=jest.fn((request,command)=>command(request,{inlineFeedback:true}));
  const component = MobileEmergencyDetailSheet({
    controller: { activeRequest: request, setActiveRequestId: onClose, runInlineDispatch },
    canManageRequests: true,
    canCompleteRequest: () => false,
    onView: jest.fn(),
    onDispatch,
    ...overrides,
  });
  return { props: component.props, onDispatch, onClose };
};

describe('mobile request sheet lifecycle', () => {

  it('leaves hosted Map closure to its owning surface, preserving standalone dismissal and pending guard', () => {
    const row = { ...ready, service_type: 'bed' };
    const normal = present(row);
    normal.props.onClose();
    expect(normal.onClose).toHaveBeenCalledWith(null);
    const explicit = jest.fn();
    expect(present(row, {onClose: explicit}).props.onClose).toBe(explicit);
    expect(present(row, {hostScroll: true, onClose: explicit}).props.onClose).toBeUndefined();
    expect(explicit).not.toHaveBeenCalled();
    const busyClose = jest.fn();
    const busy = present(row, {controller: {activeRequest: row, setActiveRequestId: busyClose, inlineDispatch:{phase:'pending'}}});
    expect(busy.props.summaryCloseDisabled).toBe(true);
    busy.props.onClose();
    expect(busyClose).not.toHaveBeenCalled();
  });

  it('accepts beds without suggesting an ambulance responder', () => {
    const row = { ...ready, service_type: 'bed', bed_category: 'icu' };
    const { props, onDispatch, onClose } = present(row);
    expect(props.primary.label).toBe('Accept bed');
    expect(React.Children.toArray(props.summaryActions.props.children).find(item=>item.props.iconRows).props.children.map(item => item.props.label)).not.toContain('Responder');
    expect(React.Children.toArray(props.summaryActions.props.children).find(item=>item.props.iconRows).props.children.map(item => item.props.label)).not.toContain('Patient');
    expect(props.secondaryIslands.filter(Boolean).map(item => item.label)).toContain('Reference');
    props.primary.onClick();
    expect(onClose).not.toHaveBeenCalled();
    expect(onDispatch).toHaveBeenCalledWith(row,{inlineFeedback:true});
  });

  it('prioritizes identity and action while relegating secondary facts to disclosure', () => {
    const { props } = present({ ...ready, service_type: 'bed', patient_phone: '1234567890', patient_email: 'patient@example.invalid', bed_category: 'icu' });
    expect(props.profileHero).toBe(true);
    expect(props.profileCentered).toBe(true);
    expect(props.secondaryFocus).toBe(true);
    expect(props.compactSummary).toBe(true);
    expect(props.title).toBe('Example patient');
    expect(React.Children.toArray(props.summaryActions.props.children).find(item=>item.props.suggested).props).toMatchObject({label:'Accept bed',suggested:true});
    expect(React.Children.toArray(props.summaryActions.props.children).find(item=>item.props.iconRows).props.children.map(row => row.props.label)).toEqual(['Facility','Bed']);
    expect(props.secondaryIslands.filter(Boolean).map(row => row.label)).toContain('Reference');
    expect(props.secondaryLabel).toEqual('Details');
    expect(props.disclosureChildren.props.inlineMode).toBe('history');
    expect(React.Children.toArray(props.children).some(child => child.props.label === 'Request history')).toBe(false);
  });

  it('keeps full reported incident and triage in Details and surfaces the minimum in first paint', () => {
    const { props } = present({
      ...ready,
      service_type: 'ambulance',
      patient_snapshot: {
        incident_type: 'respiratory',
        description: 'Patient reports difficulty breathing.',
        triage: { progress: { severityBand: 'urgent' } },
      },
    }, { canManageRequests: false });
    const reported = props.secondaryIslands.filter(item => item && item.label.startsWith('Reported'));
    expect(reported).toEqual([
      { ...requestIdentity.incident, label: 'Reported incident', value: 'Respiratory' },
      { ...requestIdentity.clinicalRecord, label: 'Reported description', value: 'Patient reports difficulty breathing.' },
      { ...requestIdentity.priority, label: 'Reported triage urgency', value: 'Urgent', valueOnRight: true },
    ]);
    expect(props.secondaryFocus).toBe(true);
    expect(props.primary).toBeUndefined();
    const context = React.Children.toArray(props.summaryActions.props.children).find(item=>item.props['data-request-ride-context'] !== undefined);
    const markup = renderToStaticMarkup(context);
    expect(markup).toContain('Reported incident');
    expect(markup).toContain('Respiratory');
    expect(markup).toContain('Urgent');
    expect(markup).toContain('Patient reports difficulty breathing.');
    expect(markup).toContain('No phone contact');
    expect(markup).toContain('Location not available');
    expect(markup).toContain('Not recorded');
    expect(props.profileCentered).toBe(false);
    expect(present({ ...ready, service_type: 'ambulance', patient_snapshot: { priority: 'critical' } }).props.secondaryIslands.filter(item => item && item.label.startsWith('Reported'))).toEqual([]);
  });

  it('keeps actual pickup and destination distinct, including a destination-only record', () => {
    const ride = {...ready, service_type:'ambulance', patient_phone:'+234 123456789', pickup_location:{address:'Pickup street'}, destination_location:{address:'Destination street',coordinates:[3.39,6.52]}};
    const context = props => renderToStaticMarkup(React.Children.toArray(props.summaryActions.props.children).find(item=>item.props['data-request-ride-context']!==undefined));
    const html = context(present(ride).props);
    expect(html).toContain('Pickup street');
    expect(html).toContain('Destination street');
    expect(html).toContain('+234 123456789');
    const destinationOnly = present({...ride,pickup_location:null}).props;
    expect(context(destinationOnly)).toContain('Location not available');
    const pickup = destinationOnly.secondaryIslands.find(item=>item?.label==='Pickup');
    expect(pickup.href).toBeUndefined();
    expect(React.Children.toArray(present({...ride,status:'completed'}).props.summaryActions.props.children).some(item=>item.props['data-request-ride-context']!==undefined)).toBe(false);
  });

  it('shows the next live ride milestone without exposing a privileged completion action', () => {
    const assigned = {...ready,service_type:'ambulance',status:'accepted',current_responder_assignment_id:'offer-1',ambulance_id:'unit-1',responder_id:'driver-1'};
    const next = props=>React.Children.toArray(props.summaryActions.props.children).find(item=>item.props['data-request-next-milestone']!==undefined)?.props.children.props;
    expect(next(present(assigned).props).label).toBe('Awaiting arrival');
    const arrived = {...assigned,status:'arrived'};
    expect(next(present(arrived,{canCompleteRequest:()=>true,onComplete:jest.fn()}).props).label).toBe('Awaiting patient confirmation');
    const acknowledged = {...arrived,patient_acknowledged_arrival_at:'2026-12-25T12:00:00Z'};
    expect(next(present(acknowledged).props).label).toBe('Awaiting completion');
    expect(present(acknowledged,{canCompleteRequest:()=>true,onComplete:jest.fn()}).props.primary.label).toBe('Complete ride');
  });

  it('shows actual offer outcomes without green success for a released or cancelled offer', () => {
    const request = {...ready, service_type:'ambulance'};
    const feedback = (row) => React.Children.toArray(present(row, {controller:{activeRequest:row, inlineDispatch:{phase:'confirmed',kind:'offer'}}}).props.summaryActions.props.children).find(item=>item.props.title)?.props;
    expect(feedback(request)).toMatchObject({title:'Offer no longer active',tone:'warning',celebrate:false});
    expect(feedback({...request,status:'cancelled'})).toMatchObject({title:'Request cancelled',tone:'muted',celebrate:false});
    expect(feedback({...request,current_responder_assignment_id:'offer-1',ambulance_id:'unit-1'})).toMatchObject({title:'Responder offer sent'});
    expect(feedback({...request,status:'accepted',current_responder_assignment_id:'offer-1',ambulance_id:'unit-1',responder_id:'driver-1'})).toMatchObject({title:'Responder accepted'});
  });

  it('dispatches an ambulance only when the existing lifecycle allows it', () => {
    const row = { ...ready, service_type: 'ambulance' };
    expect(present(row).props.primary.label).toBe('Dispatch');
    expect(present(row, { canManageRequests: false }).props.primary).toBeUndefined();
    expect(present({ ...row, payment_status: 'pending' }).props.primary).toBeUndefined();
    expect(present({ ...row, current_responder_assignment_id: 'offer-1', ambulance_id: 'unit-1' }).props.primary).toBeUndefined();
  });
});
