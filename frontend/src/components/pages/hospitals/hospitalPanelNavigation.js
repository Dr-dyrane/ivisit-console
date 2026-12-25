export const OPEN_SCOPED_HOSPITAL_FROM_PANEL='openScopedHospitalFromPanel';

// The current route owns the only accepted receiver. The context panel passes
// identity, never a record, and closes only after a matching route acknowledges.
export function requestScopedHospitalOpen(hospitalId,target=window){
  if(typeof hospitalId!=='string'||!hospitalId)return false;
  const event=new CustomEvent(OPEN_SCOPED_HOSPITAL_FROM_PANEL,{detail:{hospitalId},cancelable:true});
  return target.dispatchEvent(event)===false;
}

export function openScopedHospitalFromPanel(event,{hospitals,locked=false,loading=false,onOpen}){
  const id=event?.detail?.hospitalId;
  if(locked||loading||!event?.cancelable||typeof id!=='string'||!Array.isArray(hospitals)||typeof onOpen!=='function')return false;
  const hospital=hospitals.find(row=>row?.id===id);
  if(!hospital||onOpen(hospital)===false)return false;
  event.preventDefault();
  return true;
}
