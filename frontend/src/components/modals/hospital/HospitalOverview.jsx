import { bedIdentity, facilityIdentity, fleetIdentity } from '../../../constants/recordIdentity';
import { WorkflowGroup, WorkflowRow } from './HospitalWorkflowLayout';

export const HospitalOverview = ({availability, fleet, canManage, onSelect, onFleet,hideHeading=false,hospital=null}) => {
  const beds = availability.available == null ? 'Not reported' : `${availability.available} available`;
  const rows = [
    {id:'beds',label:'Bed availability',value:beds,...bedIdentity('all'),action:()=>onSelect('beds')},
    canManage && {id:'fleet',label:'Ambulances',value:fleet == null ? 'Not reported' : String(fleet),...fleetIdentity.unit,action:onFleet},
    canManage && {id:'pricing',label:'Services and pricing',...facilityIdentity.price_range,action:()=>onSelect('pricing')},
    {id:'information',label:'Facility details',...facilityIdentity.name,action:()=>onSelect('information')},
    {id:'location',label:'Location and contacts',...facilityIdentity.address,action:()=>onSelect('location')},
    {id:'system',label:'Record and verification',value:hospital ? (hospital.verified?'Verified':'Not verified') : null,...facilityIdentity.verified,action:()=>onSelect('system')},
  ].filter(Boolean);
  return (
    <div className="mx-auto max-w-xl space-y-3">
      {!hideHeading && <h3 className="text-lg font-medium">Hospital workspace</h3>}
      <WorkflowGroup iconRows>{rows.map(({id,label,value,icon,tone,action})=><WorkflowRow key={id} label={label} detail={value} valueOnRight icon={icon} tone={tone} onClick={action}/>)}</WorkflowGroup>
    </div>
  );
};
