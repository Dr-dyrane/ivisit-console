import React from 'react';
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

  it('keeps reported incident and triage in focused read-only Details with shared identity', () => {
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
    expect(React.Children.toArray(props.summaryActions.props.children).find(item=>item.props.iconRows).props.children.map(row => row.props.label)).not.toContain('Reported incident');
    expect(present({ ...ready, service_type: 'ambulance', patient_snapshot: { priority: 'critical' } }).props.secondaryIslands.filter(item => item && item.label.startsWith('Reported'))).toEqual([]);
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
