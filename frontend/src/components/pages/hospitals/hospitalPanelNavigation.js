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

// The phone directory owns its record selection and can restore that exact row
// independently of a dialog's late autofocus capture. Do not select a different
// record if filters removed the source row. Tablet's existing scroll return is
// unchanged because it does not supply phoneRowId.
export function restoreHospitalDirectoryReturn({port,top,phoneRowId}) {
  if(!port?.isConnected)return;
  port.scrollTo({top,behavior:'instant'});
  if(!phoneRowId)return;
  const row=Array.from(port.querySelectorAll('[data-mobile-hospital-row]'))
    .find(node=>node.dataset.mobileHospitalRow===phoneRowId);
  if(row&&!row.disabled&&!row.closest('[hidden],[inert]'))row.focus({preventScroll:true});
}
