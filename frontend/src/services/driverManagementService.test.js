import { supabase } from '../lib/supabase';
import { driverManagementService } from './driverManagementService';

jest.mock('../lib/supabase', () => ({
  supabase: {
    channel: jest.fn(),
    from: jest.fn(),
    removeChannel: jest.fn(),
    rpc: jest.fn(),
  },
}));

jest.mock('./emergencyResponseService', () => ({
  getResponderTelemetryState: jest.fn(),
  reportResponderTelemetry: jest.fn(),
}));

const arrivedItem = {
  assignment_id: 'assignment-1',
  assignment_status: 'arrived',
  ambulance_id: 'ambulance-1',
  request_id: 'request-1',
};

describe('driverManagementService dispatch projection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('enriches arrived assignments with patient acknowledgement truth', async () => {
    supabase.rpc
      .mockResolvedValueOnce({ data: { success: true, items: [arrivedItem] }, error: null })
      .mockResolvedValueOnce({
        data: {
          success: true,
          available: true,
          patient_acknowledged_arrival_at: '2026-07-18T12:00:00.000Z',
        },
        error: null,
      });

    await expect(driverManagementService.getDispatchFeed()).resolves.toEqual([
      expect.objectContaining({
        patient_acknowledgement_state: 'confirmed',
        patient_acknowledged_arrival_at: '2026-07-18T12:00:00.000Z',
      }),
    ]);
    expect(supabase.rpc).toHaveBeenNthCalledWith(2, 'get_current_emergency_responder', {
      p_request_id: 'request-1',
    });
  });

  it('keeps the arrived assignment safe when acknowledgement cannot be read', async () => {
    supabase.rpc
      .mockResolvedValueOnce({ data: { success: true, items: [arrivedItem] }, error: null })
      .mockResolvedValueOnce({ data: null, error: new Error('offline') });

    await expect(driverManagementService.getDispatchFeed()).resolves.toEqual([
      expect.objectContaining({ patient_acknowledgement_state: 'unavailable' }),
    ]);
  });

  it('refreshes for assignment and patient acknowledgement changes', () => {
    const channel = {
      on: jest.fn(),
      subscribe: jest.fn(),
    };
    channel.on.mockReturnValue(channel);
    channel.subscribe.mockReturnValue(channel);
    supabase.channel.mockReturnValue(channel);
    const callback = jest.fn();

    const unsubscribe = driverManagementService.subscribeToDispatchFeed('driver-1', callback);

    expect(channel.on).toHaveBeenNthCalledWith(1, 'postgres_changes', expect.objectContaining({
      table: 'emergency_responder_assignments',
      filter: 'responder_id=eq.driver-1',
    }), callback);
    expect(channel.on).toHaveBeenNthCalledWith(2, 'postgres_changes', expect.objectContaining({
      table: 'emergency_requests',
      filter: 'responder_id=eq.driver-1',
    }), callback);
    unsubscribe();
    expect(supabase.removeChannel).toHaveBeenCalledWith(channel);
  });
});

it('reads only the active staffing row through the existing RLS receiver',async()=>{
  const row={id:'staffing',ambulance_id:'unit'};
  const query={select:jest.fn(),eq:jest.fn(),maybeSingle:jest.fn()};
  query.select.mockReturnValue(query);query.eq.mockReturnValue(query);query.maybeSingle.mockResolvedValue({data:row,error:null});
  supabase.from.mockReturnValue(query);
  await expect(driverManagementService.getActiveStaffing('unit','org')).resolves.toBe(row);
  expect(supabase.from).toHaveBeenCalledWith('ambulance_staff_assignments');
  expect(query.eq.mock.calls).toEqual([['ambulance_id','unit'],['organization_id','org'],['status','active']]);
});

test('strict roster reads reject invalid envelopes without changing the legacy fallback', async () => {
  for (const data of [null, {}, '[]', false]) {
    supabase.rpc.mockResolvedValueOnce({ data }).mockResolvedValueOnce({ data });
    await expect(driverManagementService.getEligibleResponders('own', { requireArray: true })).rejects.toThrow();
    await expect(driverManagementService.getEligibleResponders('own')).resolves.toEqual([]);
  }
  supabase.rpc.mockResolvedValueOnce({ data: [], error: new Error('Denied') });
  await expect(driverManagementService.getEligibleResponders('own', { requireArray: true })).rejects.toThrow('Denied');
  expect(supabase.rpc).toHaveBeenLastCalledWith('get_eligible_ambulance_responders', { p_organization_id: 'own' });
});

describe('End duty server boundary',()=>{
 beforeEach(()=>jest.clearAllMocks());
 it('sends only the exact staffed unit, assignment, driver and revision to new command',async()=>{
  const receipt={success:true,ambulance_id:'unit',staffing_id:'link',responder_id:'driver'};
  supabase.rpc.mockResolvedValueOnce({data:receipt,error:null});
  await expect(driverManagementService.endDriverDuty({ambulanceId:'unit',staffingId:'link',responderId:'driver',expectedUpdatedAt:'revision'})).resolves.toBe(receipt);
  expect(supabase.rpc).toHaveBeenCalledWith('end_ambulance_driver_duty',{p_ambulance_id:'unit',p_staffing_id:'link',p_responder_id:'driver',p_expected_updated_at:'revision'});
  expect(supabase.from).not.toHaveBeenCalled();
 });
 it('keeps server rejection and does not fall back to raw writes',async()=>{
  supabase.rpc.mockResolvedValueOnce({data:null,error:{code:'23514',message:'DRIVER_DUTY_ACTIVE_CARE'}});
  await expect(driverManagementService.endDriverDuty({ambulanceId:'unit',staffingId:'link',responderId:'driver',expectedUpdatedAt:'revision'})).rejects.toMatchObject({code:'23514'});
  expect(supabase.from).not.toHaveBeenCalled();
 });
 it('reads exact ended history in existing RLS scope, not only active rows',async()=>{
  const ended={id:'link',status:'ended'};const q={select:jest.fn(),eq:jest.fn(),maybeSingle:jest.fn()};
  q.select.mockReturnValue(q);q.eq.mockReturnValue(q);q.maybeSingle.mockResolvedValue({data:ended,error:null});supabase.from.mockReturnValue(q);
  await expect(driverManagementService.getStaffingRecord('link','unit','org')).resolves.toBe(ended);
  expect(q.eq.mock.calls).toEqual([['id','link'],['ambulance_id','unit'],['organization_id','org']]);
 });
});
