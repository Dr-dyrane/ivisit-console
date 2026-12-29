import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { toast } from 'sonner';
import { driverManagementService as staff } from '../../../services/driverManagementService';

import {
  assertAmbulanceWriteScope,
  createAmbulance,
  filterAmbulanceStationOptions,
  getAmbulances, getAmbulance,
  updateAmbulance,
} from '../../../services/ambulancesService';
import { getHospitals, getHospital } from '../../../services/hospitalsService';
import {
  createNotification,
  NotificationActions,
  NotificationTypes,
} from '../../../services/notificationService';
import { handleApiError } from '../../../utils/errorHandler';
import { useInvalidateAmbulances } from '../../../hooks/useAmbulancesQuery';
import { useAmbulancesMutations } from '../../../hooks/useAmbulancesMutations';
import { useAmbulanceModalController } from './useAmbulanceModalController';

const mockAuth = {
  isAdmin: jest.fn(),
  isOrgAdmin: jest.fn(),
  orgId: null,
  profile: {},
};
const mockCreateMutateAsync = jest.fn();
const mockUpdateMutateAsync = jest.fn();

jest.mock('../../../lib/supabase',()=>({demoPreviewEnabled:true}));
jest.mock('../../../services/driverManagementService',()=>({driverManagementService:{getEligibleResponders:jest.fn(),getActiveStaffing:jest.fn(),getDispatchReadiness:jest.fn(),staffResponder:jest.fn()}}));

jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
  },
}));

jest.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => mockAuth,
}));

jest.mock('../../../services/ambulancesService', () => ({
  assertAmbulanceWriteScope: jest.fn(),
  createAmbulance: jest.fn(),
  filterAmbulanceStationOptions: jest.fn(),
  getAmbulances:jest.fn(),getAmbulance:jest.fn(),
  updateAmbulance: jest.fn(),
}));

jest.mock('../../../services/hospitalsService', () => ({
  getHospitals: jest.fn(),
  getHospital:jest.fn(),
}));

jest.mock('../../../services/notificationService', () => ({
  createNotification: jest.fn(),
  NotificationActions: {
    CREATED: 'created',
    UPDATED: 'updated',
  },
  NotificationTypes: {
    AMBULANCE: 'ambulance',
  },
}));

jest.mock('../../../utils/errorHandler', () => ({
  handleApiError: jest.fn(),
}));

jest.mock('../../../hooks/useAmbulancesQuery', () => ({ useInvalidateAmbulances: jest.fn() }));

const mockRefreshFleet = jest.fn(async () => {});

jest.mock('../../../hooks/useAmbulancesMutations', () => ({
  applyOptimisticUpsert: jest.fn(),
  useAmbulancesMutations: jest.fn(),
}));

const orgId = '11111111-1111-4111-8111-111111111111';
const driverId='66666666-6666-4666-8666-666666666666';
const staffId='77777777-7777-4777-8777-777777777777';
const driverRow={responder_id:driverId,provider_type:'driver',is_available:true,full_name:'Driver One'};
const hospital = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Authorized station',
};
const ambulance = {
  id: '22222222-2222-4222-8222-222222222222',
  call_sign: 'UNIT-7',
  type: 'BLS',
  status: 'en_route',
  vehicle_number: 'VAN-7',
  license_plate: 'PLATE-7',
  hospital_id: hospital.id,
  eta: '12 min',
  crew: ['Ada', 'Bola'],
  current_call: 'REQ-7',
  organization_id: orgId,
};

let savedRecord,activeStaff;
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('useAmbulanceModalController', () => {
  let container;
  let latest;
  let root;
  let errorSpy;
  let warnSpy;

  const Harness = (props) => {
    latest = useAmbulanceModalController(props);
    return null;
  };

  const renderController = async (props) => {
    await act(async () => {
      root.render(<Harness {...props} />);
      await flush();
      await flush();
    });
  };

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    Object.defineProperty(globalThis,'crypto',{configurable:true,value:{randomUUID:jest.fn(()=>ambulance.id)}});
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    jest.clearAllMocks();
    useInvalidateAmbulances.mockReturnValue(mockRefreshFleet);
    useAmbulancesMutations.mockImplementation(({ mutationFn }) => ({
      mutateAsync: mutationFn === createAmbulance ? mockCreateMutateAsync : mockUpdateMutateAsync,
    }));
    mockAuth.isAdmin.mockReturnValue(true);
    mockAuth.isOrgAdmin.mockReturnValue(false);
    mockAuth.orgId = null;
    mockAuth.profile = {
      role: 'admin',
      organization_id: null,
      hospital_ids: [],
      organization_scope: null,
    };
    getHospitals.mockResolvedValue([hospital]);
    getHospital.mockResolvedValue({...hospital,organization_id:orgId});
    filterAmbulanceStationOptions.mockImplementation((rows) => rows);
    assertAmbulanceWriteScope.mockImplementation((payload) => payload);
    savedRecord=null;activeStaff=null;
    getAmbulances.mockResolvedValue([]);
    getAmbulance.mockImplementation(async()=>savedRecord);
    staff.getEligibleResponders.mockResolvedValue([driverRow]);
    staff.getActiveStaffing.mockImplementation(async()=>activeStaff);
    staff.getDispatchReadiness.mockImplementation(async id=>({
      ambulance_id:id,organization_id:orgId,responder_id:null,request_id:null,ready:false,
      status_ready:true,staffed:false,responder_eligible:false,organization_ready:true,
      facility_ready:true,organization_match:true,located:false,telemetry_fresh:false,
      type_supported:true,no_conflicting_call:true,
    }));
    staff.staffResponder.mockImplementation(async(id,responderId)=>{
      activeStaff={id:staffId,ambulance_id:id,responder_id:responderId,organization_id:orgId,status:'active',duty_role:'driver',starts_at:'2026-01-01T00:00:00Z'};
      savedRecord={...savedRecord,profile_id:responderId};return {success:true,staffing_id:staffId};
    });
    mockCreateMutateAsync.mockImplementation(async payload=>{
      savedRecord={...payload,status:'available',profile_id:null,current_call:null};return savedRecord;
    });
    mockUpdateMutateAsync.mockResolvedValue({ id: ambulance.id });
    createNotification.mockResolvedValue(undefined);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });

  it('loads and scopes station options only while open', async () => {
    const onClose = jest.fn();
    const listFilter = { status: 'available' };

    await renderController({ isOpen: false, onClose, mode: 'create', listFilter });
    expect(getHospitals).not.toHaveBeenCalled();

    await renderController({ isOpen: true, onClose, mode: 'create', listFilter });

    expect(getHospitals).toHaveBeenCalledWith({ quiet: true, limit: 500 });
    expect(filterAmbulanceStationOptions).toHaveBeenCalledWith([hospital], {
      role: 'admin',
      organization_id: null,
      hospital_ids: [],
      organization_scope: null,
    });
    expect(latest.hospitals).toEqual([hospital]);
    expect(latest.loadingHospitals).toBe(false);
    expect(useAmbulancesMutations).toHaveBeenCalledWith(expect.objectContaining({
      mutationFn: createAmbulance,
      filter: listFilter,
    }));

    const updateOptions = useAmbulancesMutations.mock.calls
      .map(([options]) => options)
      .find((options) => options.mutationFn!==createAmbulance);
    await updateOptions.mutationFn({ id: ambulance.id, call_sign: 'UNIT-8' });
    expect(updateAmbulance).toHaveBeenCalledWith(ambulance.id, { call_sign: 'UNIT-8' });
  });

  it('creates through the scoped mutation, reports feedback, and closes with refresh', async () => {
    const onClose = jest.fn();
    mockAuth.isAdmin.mockReturnValue(false);
    mockAuth.isOrgAdmin.mockReturnValue(true);
    mockAuth.orgId = orgId;
    mockAuth.profile = {
      role: 'org_admin',
      organization_id: orgId,
      hospital_ids: [hospital.id],
      organization_scope: null,
    };

    await renderController({ isOpen: true, onClose, mode: 'create' });
    act(() => {
      latest.updateField('call_sign', ' UNIT-7 ');
      latest.updateField('crew', 'Ada, Bola');
      latest.updateField('license_plate','PLATE-7');
      latest.updateField('hospital_id', hospital.id);
    });

    await act(async()=>{await flush();});
    act(()=>latest.selectDriver(driverId));
    const event = { preventDefault: jest.fn() };
    await act(async () => {
      await latest.handleSubmit(event);
    });

    const expectedPayload = expect.objectContaining({
      call_sign: 'UNIT-7',
      type: 'BLS',
      hospital_id: hospital.id,
      crew: ['Ada', 'Bola'],
      organization_id: orgId,
    });
    expect(event.preventDefault).toHaveBeenCalled();
    expect(assertAmbulanceWriteScope).toHaveBeenCalledWith(expectedPayload, expect.objectContaining({
      role: 'org_admin',
      organization_id: orgId,
    }));
    expect(mockCreateMutateAsync).toHaveBeenCalledWith(expectedPayload);
    expect(createNotification).toHaveBeenCalledWith(
      NotificationTypes.AMBULANCE,
      NotificationActions.CREATED,
      savedRecord.id,
      { message: 'UNIT-7 was added' }
    );
    expect(toast.success).toHaveBeenCalledWith('Unit added');
    expect(mockRefreshFleet).toHaveBeenCalledTimes(1);
    expect(mockRefreshFleet.mock.invocationCallOrder[0]).toBeGreaterThan(staff.getActiveStaffing.mock.invocationCallOrder.at(-1));
    expect(mockRefreshFleet.mock.invocationCallOrder[0]).toBeLessThan(onClose.mock.invocationCallOrder[0]);
    expect(onClose).toHaveBeenCalledWith(true);
    expect(latest.loading).toBe(false);
  });

  it('keeps dispatch fields out of edits and does not fail a save when notification fails', async () => {
    const onClose = jest.fn();
    createNotification.mockRejectedValueOnce(new Error('notification unavailable'));

    const original={...ambulance,crew:{members:[{name:'Ada',role:'doctor'}]}};savedRecord=original;
    mockUpdateMutateAsync.mockImplementation(async({id,...patch})=>{savedRecord={...savedRecord,...patch};return savedRecord;});
    await renderController({ isOpen: true, onClose, ambulance:original, mode: 'edit' });
    act(()=>latest.updateField('license_plate','PLATE-8'));
    await act(async () => {
      await latest.handleSubmit({ preventDefault: jest.fn() });
    });

    const variables = mockUpdateMutateAsync.mock.calls[0][0];
    expect(variables.id).toBe(ambulance.id);
    expect(variables).not.toHaveProperty('status');
    expect(variables).not.toHaveProperty('current_call');
    expect(variables).toEqual({id:ambulance.id,license_plate:'PLATE-8'});
    expect(savedRecord.crew).toEqual(original.crew);
    expect(getAmbulance).toHaveBeenCalledTimes(3);
    expect(warnSpy).toHaveBeenCalledWith(
      'Ambulance notification was not created:',
      expect.any(Error)
    );
    expect(toast.success).toHaveBeenCalledWith('Unit updated');
    expect(onClose).toHaveBeenCalledWith(true);
  });

  it('fails closed for an out-of-scope station and routes save errors without closing', async () => {
    const onClose = jest.fn();
    const error = new Error('save denied');
    mockAuth.isAdmin.mockReturnValue(false);
    mockAuth.isOrgAdmin.mockReturnValue(true);
    mockAuth.orgId = orgId;
    mockAuth.profile = {
      role: 'org_admin',
      organization_id: orgId,
      hospital_ids: [],
      organization_scope: null,
    };
    filterAmbulanceStationOptions.mockReturnValue([]);
    mockUpdateMutateAsync.mockRejectedValueOnce(error);

    await renderController({ isOpen: true, onClose, ambulance, mode: 'edit' });

    expect(latest.stationOutOfScope).toBe(true);
    expect(latest.selectedStationIsInScope).toBe(false);
    expect(latest.canSubmit).toBe(false);

    await act(async () => {
      await latest.handleSubmit({ preventDefault: jest.fn() });
    });

    expect(mockUpdateMutateAsync).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(latest.loading).toBe(false);
  });

  const openEdit=async(record={...ambulance,status:'available',current_call:null})=>{
    const onClose=jest.fn();savedRecord=record;
    mockUpdateMutateAsync.mockImplementation(async({id,...patch})=>{savedRecord={...savedRecord,...patch};return savedRecord;});
    await renderController({isOpen:true,onClose,ambulance:record,mode:'edit'});return onClose;
  };
  const submitEdit=()=>act(async()=>latest.handleSubmit({preventDefault(){}}));
  it('does not write a no-op or backfill an unknown type',async()=>{
    await openEdit({...ambulance,type:null});expect(latest.formData.type).toBe('');await submitEdit();expect(mockUpdateMutateAsync).not.toHaveBeenCalled();
  });
  it('blocks a stale requested field or new active trip before writing',async()=>{
    await openEdit();act(()=>latest.updateField('vehicle_number','NEW'));savedRecord={...savedRecord,current_call:'case'};await submitEdit();expect(mockUpdateMutateAsync).not.toHaveBeenCalled();expect(latest.editNeedsRefresh).toBe(true);
  });
  it('preserves structured crew and permits editing only simple idle notes',async()=>{
    await openEdit({...ambulance,status:'available',current_call:null,crew:['Ada']});act(()=>latest.updateField('crew','Ada, Bola'));await submitEdit();expect(mockUpdateMutateAsync).toHaveBeenCalledWith({id:ambulance.id,crew:['Ada','Bola']});
  });
  it('retries definite denial but locks uncertain changes until exact readback',async()=>{
    const close=await openEdit();act(()=>latest.updateField('vehicle_number','NEW'));
    mockUpdateMutateAsync.mockRejectedValueOnce({code:'42501'});await submitEdit();expect(latest.editReceipt).toBeNull();expect(latest.canSubmit).toBe(true);
    mockUpdateMutateAsync.mockImplementationOnce(async({id,...patch})=>{savedRecord={...savedRecord,...patch};throw Error('network');});await submitEdit();expect(latest.editReceipt).toBeTruthy();expect(latest.canSubmit).toBe(false);expect(close).not.toHaveBeenCalled();await submitEdit();expect(mockUpdateMutateAsync).toHaveBeenCalledTimes(2);await act(async()=>latest.checkEdit());expect(close).toHaveBeenCalledWith(true);
  });
  it('does not report success for a wrong readback',async()=>{
    const close=await openEdit();act(()=>latest.updateField('vehicle_number','NEW'));mockUpdateMutateAsync.mockResolvedValueOnce({...savedRecord,vehicle_number:'wrong'});await submitEdit();expect(latest.editReceipt).toBeTruthy();await act(async()=>latest.checkEdit());expect(close).not.toHaveBeenCalled();expect(toast.success).not.toHaveBeenCalled();
  });
  it('permits only an idle same-organization station move and checks destination duplicates',async()=>{
    const target={id:'44444444-4444-4444-8444-444444444444',name:'Second station',organization_id:orgId};
    const source={...hospital,organization_id:orgId};const foreign={id:'88888888-8888-4888-8888-888888888888',organization_id:'other'};
    getHospitals.mockResolvedValue([source,target,foreign]);getHospital.mockImplementation(async id=>[source,target,foreign].find(row=>row.id===id));
    await openEdit();expect(latest.editStations).toEqual([source,target]);
    act(()=>latest.updateField('hospital_id',foreign.id));expect(latest.canSubmit).toBe(false);
    act(()=>latest.updateField('hospital_id',target.id));getAmbulances.mockResolvedValue([{...ambulance,id:'other',hospital_id:target.id}]);await submitEdit();expect(mockUpdateMutateAsync).not.toHaveBeenCalled();
    getAmbulances.mockResolvedValue([]);await submitEdit();expect(mockUpdateMutateAsync).toHaveBeenCalledWith({id:ambulance.id,hospital_id:target.id});
  });

  it('keeps view submit inert and preserves explicit close results', async () => {
    const onClose = jest.fn();
    const event = { preventDefault: jest.fn() };

    await renderController({ isOpen: true, onClose, ambulance, mode: 'view' });
    await act(async () => {
      await latest.handleSubmit(event);
    });

    expect(event.preventDefault).toHaveBeenCalled();
    expect(mockCreateMutateAsync).not.toHaveBeenCalled();
    expect(mockUpdateMutateAsync).not.toHaveBeenCalled();

    act(() => latest.closeModal(false));
    expect(onClose).toHaveBeenCalledWith(false);
  });

  const scopedRecord={...ambulance,call_sign:'A04',license_plate:'DEMO-004',status:'available'};
  const openScoped=async(onCreated,choose=true,embedded=false)=>{
    mockAuth.isAdmin.mockReturnValue(false);mockAuth.isOrgAdmin.mockReturnValue(true);mockAuth.orgId=orgId;
    mockAuth.profile={role:'org_admin',organization_id:orgId,hospital_ids:[hospital.id]};
    await renderController({isOpen:true,onClose:jest.fn(),mode:'create',stationId:hospital.id,onCreated,embedded});
    act(()=>{latest.updateField('call_sign','A04');latest.updateField('license_plate','DEMO-004');latest.updateField('type','BLS');latest.updateField('crew','Ada, Bola');latest.updateField('status','offline');latest.updateField('hospital_id','other');});
    if(choose)act(()=>latest.selectDriver(driverId));
  };
  describe('embedded first unit in local Clean Start', () => {
    let allowed, confirmed;
    const submit = () => latest.handleSubmit({ preventDefault() {} });
    const open = async (rows = []) => {
      allowed = jest.fn(() => true);
      mockAuth.canDeferFirstUnit = allowed;
      confirmed = jest.fn();
      staff.getEligibleResponders.mockResolvedValue(rows);
      await openScoped(confirmed, false, true);
    };
    const defer = () => {
      act(() => latest.updateField('crew', ''));
      act(() => { latest.deferDriver(); });
    };
    afterEach(() => { delete mockAuth.canDeferFirstUnit; });

    it('rejects other contexts even with an empty array', async () => {
      staff.getEligibleResponders.mockResolvedValue([]);
      await openScoped(jest.fn(), false, true);
      defer();
      expect(latest.assignLater).toBe(false);
      expect(latest.canSubmit).toBeFalsy();
    });
    it.each([[driverRow], [{ ...driverRow, linked_ambulance_id: ambulance.id }],
      [{ ...driverRow, active_request_id: 'run' }], [{ ...driverRow, is_available: false }],
      [{}], [null]])('never treats a nonempty roster as empty (%p)', async row => {
      await open([row]);
      defer();
      expect(latest.assignLater).toBe(false);
      expect(latest.canSubmit).toBeFalsy();
    });
    it('requires a completed lookup and explicit empty crew, rechecks and confirms once', async () => {
      let resolve;
      staff.getEligibleResponders.mockImplementationOnce(() => new Promise(r => { resolve = r; }));
      await open();
      expect(latest.rosterLoading).toBe(true);
      expect(latest.canDeferDriver).toBe(false);
      await act(async () => { resolve([]); });
      act(() => { latest.deferDriver(); });
      expect(latest.assignLater).toBe(false);
      expect(latest.formData.crew).toBe('Ada, Bola');
      defer();
      expect(latest.canSubmit).toBeTruthy();
      const before = staff.getEligibleResponders.mock.calls.length;
      await act(async () => { await Promise.all([submit(), submit()]); });
      expect(staff.getEligibleResponders).toHaveBeenCalledTimes(before + 1);
      expect(staff.getEligibleResponders).toHaveBeenLastCalledWith(orgId, { requireArray: true });
      expect(allowed).toHaveBeenCalledWith(hospital.id, orgId);
      expect(mockCreateMutateAsync).toHaveBeenCalledTimes(1);
      expect(confirmed).toHaveBeenCalledWith(expect.objectContaining({ id: ambulance.id, crew: [], profile_id: null }));
      expect(staff.staffResponder).not.toHaveBeenCalled();
    });
    it('ignores a stale empty lookup after a newer occupied result', async () => {
      let resolve;
      staff.getEligibleResponders.mockImplementationOnce(() => new Promise(r => { resolve = r; }));
      await open([{ ...driverRow, is_available: false }]);
      await act(async () => { latest.reloadRoster(); });
      await act(async () => { resolve([]); });
      defer();
      expect(latest.assignLater).toBe(false);
      expect(latest.canDeferDriver).toBe(false);
    });
    it.each(['occupied', 'new driver', 'invalid', 'failed', 'station changed', 'second unit', 'stale owner'])(
      'rejects a changed pre-submit check (%s)', async reason => {
        await open();
        defer();
        if (reason === 'occupied') staff.getEligibleResponders.mockResolvedValue([{ ...driverRow, is_available: false }]);
        if (reason === 'new driver') staff.getEligibleResponders.mockResolvedValue([driverRow]);
        if (reason === 'invalid') staff.getEligibleResponders.mockResolvedValue(null);
        if (reason === 'failed') staff.getEligibleResponders.mockRejectedValue(new Error('offline'));
        if (reason === 'station changed') getHospital.mockResolvedValue({ ...hospital, organization_id: 'foreign' });
        if (reason === 'second unit') getAmbulances.mockResolvedValue([ambulance]);
        if (reason === 'stale owner') allowed.mockReturnValue(false);
        await act(async () => { await submit(); });
        expect(mockCreateMutateAsync).not.toHaveBeenCalled();
        expect(confirmed).not.toHaveBeenCalled();
        expect(latest.registrationError).toMatch(/Go back/);
        expect(latest.canSubmit).toBeFalsy();
      });
    it('retains the staffed route if a driver is selected after returning from deferral', async () => {
      await open();
      defer();
      act(() => latest.selectDriver(''));
      staff.getEligibleResponders.mockResolvedValue([driverRow]);
      await act(async () => { latest.reloadRoster(); });
      act(() => { latest.selectDriver(driverId); latest.updateField('crew', 'Ada'); });
      expect(latest.assignLater).toBe(false);
      expect(latest.staffingReady).toBe(true);
      await act(async () => { await submit(); });
      expect(staff.staffResponder).toHaveBeenCalledWith(ambulance.id, driverId);
      expect(confirmed).toHaveBeenCalledWith(expect.objectContaining({ profile_id: driverId }));
    });
    it('retries a failed roster and only rechecks the same saved ID after uncertain readback', async () => {
      staff.getEligibleResponders.mockRejectedValueOnce(new Error('offline'));
      await open();
      expect(latest.rosterError).toBeTruthy();
      expect(latest.canDeferDriver).toBe(false);
      await act(async () => { latest.reloadRoster(); });
      defer();
      getAmbulance.mockImplementationOnce(async () => ({ ...savedRecord, profile_id: undefined }));
      await act(async () => { await submit(); });
      expect(confirmed).not.toHaveBeenCalled();
      expect(latest.unconfirmed).toMatchObject({ id: ambulance.id, driverId: null, canFinish: false });
      staff.getDispatchReadiness.mockResolvedValueOnce({ ready: false, ambulance_id: 'other' });
      await act(async () => { await latest.checkRegistration(); });
      expect(confirmed).not.toHaveBeenCalled();
      await act(async () => { await latest.checkRegistration(); });
      expect(confirmed).toHaveBeenCalledTimes(1);
      expect(mockCreateMutateAsync).toHaveBeenCalledTimes(1);
      expect(staff.staffResponder).not.toHaveBeenCalled();
    });
  });

  it('limits driver invitation guidance to admins with an organization in the registration flow', async()=>{
    staff.getEligibleResponders.mockResolvedValue([]);
    await openScoped(jest.fn(),false);
    expect(latest.showDriverInviteHint).toBe(true);
    mockAuth.isOrgAdmin.mockReturnValue(false);
    mockAuth.profile={role:'dispatcher',organization_id:orgId};
    await renderController({isOpen:true,onClose:jest.fn(),mode:'create',stationId:hospital.id});
    expect(latest.showDriverInviteHint).toBe(false);
  });
  it('registers using only allowed metadata, then verifies the existing staffing command', async()=>{
    const confirmed=jest.fn();await openScoped(confirmed);
    expect(latest.canSubmit).toBeTruthy();expect(latest.status).toBe('available');
    await act(async()=>Promise.all([latest.handleSubmit({preventDefault(){}}),latest.handleSubmit({preventDefault(){}})]));
    expect(mockCreateMutateAsync).toHaveBeenCalledTimes(1);
    const payload=mockCreateMutateAsync.mock.calls[0][0];
    expect(payload).toEqual(expect.objectContaining({hospital_id:hospital.id,organization_id:orgId,call_sign:'A04',license_plate:'DEMO-004',crew:['Ada','Bola']}));
    expect(payload).not.toHaveProperty('status');expect(payload).not.toHaveProperty('eta');expect(payload).not.toHaveProperty('profile_id');
    expect(staff.staffResponder).toHaveBeenCalledWith(payload.id,driverId);
    expect(confirmed).toHaveBeenCalledWith(expect.objectContaining({id:payload.id,profile_id:driverId,status:'available'}));
  });
  it('requires a staffing decision and still blocks duplicate registration',async()=>{
    const confirmed=jest.fn();await openScoped(confirmed,false);
    await act(async()=>latest.handleSubmit({preventDefault(){}}));expect(mockCreateMutateAsync).not.toHaveBeenCalled();
    act(()=>latest.selectDriver(driverId));getAmbulances.mockResolvedValue([scopedRecord]);
    await act(async()=>latest.handleSubmit({preventDefault(){}}));expect(mockCreateMutateAsync).not.toHaveBeenCalled();
    expect(latest.registrationError).toContain('already in this hospital');
  });
  it('saves once with an empty roster and no crew, with exact non-ready readback',async()=>{
    staff.getEligibleResponders.mockResolvedValue([]);
    const confirmed=jest.fn();await openScoped(confirmed,false);
    act(()=>{latest.updateField('crew','');latest.deferDriver();});
    await act(async()=>Promise.all([latest.handleSubmit({preventDefault(){}}),latest.handleSubmit({preventDefault(){}})]));
    expect(mockCreateMutateAsync).toHaveBeenCalledTimes(1);
    const payload=mockCreateMutateAsync.mock.calls[0][0];
    expect(payload.crew).toEqual([]);
    for(const key of ['profile_id','status','current_call','location'])expect(payload).not.toHaveProperty(key);
    expect(staff.getDispatchReadiness).toHaveBeenCalledWith(payload.id,null);
    expect(confirmed).toHaveBeenCalledWith(expect.objectContaining({id:payload.id,profile_id:null}));
    expect(staff.staffResponder).not.toHaveBeenCalled();
  });
  it('supports read-only recovery after a missing verdict, never assigning or recreating',async()=>{
    const confirmed=jest.fn();await openScoped(confirmed);
    act(()=>latest.deferDriver());expect(latest.driver).toBeNull();
    staff.getDispatchReadiness.mockRejectedValueOnce(Error('offline'));
    await act(async()=>latest.handleSubmit({preventDefault(){}}));
    expect(confirmed).not.toHaveBeenCalled();expect(latest.canSubmit).toBeFalsy();
    staff.getDispatchReadiness.mockResolvedValueOnce({ready:false,ambulance_id:'wrong'});
    await act(async()=>latest.checkRegistration());
    expect(latest.unconfirmed.canFinish).toBe(false);
    expect(confirmed).not.toHaveBeenCalled();
    await act(async()=>latest.checkRegistration());
    expect(confirmed).toHaveBeenCalledTimes(1);expect(mockCreateMutateAsync).toHaveBeenCalledTimes(1);
    expect(staff.staffResponder).not.toHaveBeenCalled();
  });
  it('never converts a lost driver or conflicting record into an unstaffed success',async()=>{
    const confirmed=jest.fn();await openScoped(confirmed);
    act(()=>latest.deferDriver());act(()=>latest.selectDriver(driverId));
    expect(latest.assignLater).toBe(false);
    act(()=>latest.deferDriver());
    staff.getActiveStaffing.mockResolvedValueOnce({responder_id:driverId});
    await act(async()=>latest.handleSubmit({preventDefault(){}}));
    expect(confirmed).not.toHaveBeenCalled();expect(latest.unconfirmed.canFinish).toBe(false);
    expect(staff.staffResponder).not.toHaveBeenCalled();
  });
  it('requires an authorized base in Demo and refuses dispatcher deferral',async()=>{
    const run=async role=>{
      mockAuth.isAdmin.mockReturnValue(false);mockAuth.isOrgAdmin.mockReturnValue(role==='org_admin');
      mockAuth.orgId=orgId;mockAuth.profile={role,organization_id:orgId,hospital_ids:[hospital.id]};
      await renderController({isOpen:true,onClose:jest.fn(),mode:'create',stationId:role==='dispatcher'?hospital.id:null});
      expect(latest.canDeferDriver).toBe(false);act(()=>latest.deferDriver());
      expect(latest.assignLater).toBe(false);
    };
    await run('org_admin');await run('dispatcher');expect(mockCreateMutateAsync).not.toHaveBeenCalled();
  });
  it('rechecks the roster before any write and rejects a driver linked elsewhere',async()=>{
    const confirmed=jest.fn();await openScoped(confirmed);
    staff.getEligibleResponders.mockResolvedValue([{...driverRow,linked_ambulance_id:ambulance.id}]);
    await act(async()=>latest.handleSubmit({preventDefault(){}}));expect(mockCreateMutateAsync).not.toHaveBeenCalled();
    expect(latest.registrationError).toContain('no longer available');
  });
  it('recovers partial registration without inserting a second unit',async()=>{
    const confirmed=jest.fn();await openScoped(confirmed);
    staff.staffResponder.mockRejectedValueOnce(new Error('staffing failed'));
    await act(async()=>latest.handleSubmit({preventDefault(){}}));expect(confirmed).not.toHaveBeenCalled();
    expect(latest.unconfirmed.id).toBe(savedRecord.id);
    await act(async()=>latest.handleSubmit({preventDefault(){}}));expect(mockCreateMutateAsync).toHaveBeenCalledTimes(1);
    await act(async()=>latest.checkRegistration());expect(latest.unconfirmed.canFinish).toBe(true);
    await act(async()=>latest.finishRegistration());expect(confirmed).toHaveBeenCalledWith(expect.objectContaining({profile_id:driverId}));
    expect(mockCreateMutateAsync).toHaveBeenCalledTimes(1);
  });
  it('uncertain staffing response checks the committed row without another write',async()=>{
    const confirmed=jest.fn();await openScoped(confirmed);
    const real=staff.staffResponder.getMockImplementation();
    staff.staffResponder.mockImplementationOnce(async(...args)=>{await real(...args);throw new Error('network lost');});
    await act(async()=>latest.handleSubmit({preventDefault(){}}));expect(confirmed).not.toHaveBeenCalled();
    await act(async()=>latest.checkRegistration());expect(confirmed).toHaveBeenCalled();
    expect(staff.staffResponder).toHaveBeenCalledTimes(1);expect(mockCreateMutateAsync).toHaveBeenCalledTimes(1);
  });
  it('fails closed if exact station ownership does not match the operator',async()=>{
    const confirmed=jest.fn();getHospital.mockResolvedValue({...hospital,organization_id:'55555555-5555-4555-8555-555555555555'});
    await openScoped(confirmed);expect(latest.scopedStationReady).toBe(false);expect(latest.canSubmit).toBeFalsy();
    await act(async()=>latest.handleSubmit({preventDefault(){}}));
    expect(mockCreateMutateAsync).not.toHaveBeenCalled();expect(confirmed).not.toHaveBeenCalled();
  });
});
