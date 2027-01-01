import {saveHospitalRecord} from './saveHospitalRecord';
import {toast} from 'sonner';
import {createNotification,NotificationActions,NotificationTypes} from '../../../services/notificationService';

jest.mock('sonner',()=>({toast:{success:jest.fn(),error:jest.fn()}}));
jest.mock('../../../services/notificationService',()=>({
  createNotification:jest.fn(),
  NotificationActions:{UPDATED:'updated'},
  NotificationTypes:{HOSPITAL:'hospital'},
}));

const facility={id:'synthetic-facility-1',name:'Synthetic facility'};
const values={name:'Synthetic renamed facility',description:null};
const confirmed={...facility,...values};
let warn,error;
beforeEach(()=>{
  jest.clearAllMocks();
  createNotification.mockResolvedValue(undefined);
  warn=jest.spyOn(console,'warn').mockImplementation(()=>{});
  error=jest.spyOn(console,'error').mockImplementation(()=>{});
});
afterEach(()=>{warn.mockRestore();error.mockRestore();});
const expectNoReceipt=()=>{
  expect(toast.success).not.toHaveBeenCalled();
  expect(createNotification).not.toHaveBeenCalled();
  expect(toast.error).toHaveBeenCalledTimes(1);
};

test('requires a selected facility before invoking a mutation',async()=>{
  const mutate=jest.fn();
  await expect(saveHospitalRecord(null,values,mutate)).rejects.toThrow('Facility edit requires a selected facility');
  expect(mutate).not.toHaveBeenCalled();
  expectNoReceipt();
});
test('selected ID overrides a conflicting supplied ID, but conflicting evidence cannot confirm a receipt',async()=>{
  const mutate=jest.fn().mockResolvedValue(confirmed);
  await expect(saveHospitalRecord(facility,{...values,id:'foreign-id'},mutate)).rejects.toThrow('Facility update not confirmed');
  expect(mutate).toHaveBeenCalledTimes(1);
  expect(mutate).toHaveBeenCalledWith({...values,id:facility.id});
  expectNoReceipt();
});
test.each([null,{...confirmed,id:'different-id'},{...confirmed,name:facility.name}])('fails closed on missing or mismatched readback (%j)',async returned=>{
  const mutate=jest.fn().mockResolvedValue(returned);
  await expect(saveHospitalRecord(facility,values,mutate)).rejects.toThrow('Facility update not confirmed');
  expect(mutate).toHaveBeenCalledTimes(1);
  expectNoReceipt();
});
test('returns exact confirmed row and sends one notification only after readback',async()=>{
  const mutate=jest.fn().mockResolvedValue(confirmed);
  expect(await saveHospitalRecord(facility,values,mutate)).toBe(confirmed);
  expect(mutate).toHaveBeenCalledTimes(1);
  expect(mutate).toHaveBeenCalledWith({...values,id:facility.id});
  expect(createNotification).toHaveBeenCalledWith(NotificationTypes.HOSPITAL,NotificationActions.UPDATED,facility.id,{message:'Synthetic renamed facility has been updated'});
  expect(createNotification).toHaveBeenCalledTimes(1);
  expect(toast.success).toHaveBeenCalledTimes(1);
  expect(toast.error).not.toHaveBeenCalled();
});
test('notification failure does not turn a confirmed save into an error',async()=>{
  const mutate=jest.fn().mockResolvedValue(confirmed);
  createNotification.mockRejectedValueOnce(new Error('synthetic notification unavailable'));
  expect(await saveHospitalRecord(facility,values,mutate)).toBe(confirmed);
  expect(mutate).toHaveBeenCalledTimes(1);
  expect(createNotification).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledTimes(1);
  expect(toast.success).toHaveBeenCalledTimes(1);
  expect(toast.error).not.toHaveBeenCalled();
});
test('quiet receipt keeps confirmed return and notification without duplicate toast',async()=>{
  const mutate=jest.fn().mockResolvedValue(confirmed);
  expect(await saveHospitalRecord(facility,values,mutate,{quietReceipt:true})).toBe(confirmed);
  expect(createNotification).toHaveBeenCalledTimes(1);
  expect(toast.success).not.toHaveBeenCalled();
  expect(toast.error).not.toHaveBeenCalled();
});
test('receiver denial never retries or claims confirmation',async()=>{
  const mutate=jest.fn().mockRejectedValue(new Error('synthetic denied'));
  await expect(saveHospitalRecord(facility,values,mutate)).rejects.toThrow('synthetic denied');
  expect(mutate).toHaveBeenCalledTimes(1);
  expectNoReceipt();
});
