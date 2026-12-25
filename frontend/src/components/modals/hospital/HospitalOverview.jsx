import { bedIdentity, facilityIdentity, fleetIdentity } from '../../../constants/recordIdentity';
import { WorkflowGroup, WorkflowRow } from './HospitalWorkflowLayout';

export const HospitalOverview = ({availability, fleet, canManage, onSelect, onFleet,hideHeading=false,compactFacts=null,hospital=null}) => {
  const beds = availability.available === null ? 'Availability not reported' :
    availability.total === null ? `${availability.available} available` :
    `${availability.available} available · ${availability.total} total`;
  const rows = [
    {id:'beds',label:'Bed availability',detail:[beds,compactFacts?.icuBeds!=null&&Number.isFinite(compactFacts.icuBeds)?compactFacts.icuBeds+' ICU available':null,compactFacts?.waitValue?compactFacts.waitValue+' wait':null].filter(Boolean).join(' · '),...bedIdentity('all'),action:()=>onSelect('beds')},
    canManage && {id:'fleet',label:'Ambulances',detail:fleet === null ? 'Fleet count not reported' : `${fleet} reported`,...fleetIdentity.unit,action:onFleet},
    canManage && {id:'pricing',label:'Services and pricing',detail:'View and manage hospital rates',...facilityIdentity.price_range,action:()=>onSelect('pricing')},
    {id:'information',label:'Facility details',detail:compactFacts?.specialties?.length?compactFacts.specialties.slice(0,2).join(' · '):'Name, tier and services',...facilityIdentity.name,action:()=>onSelect('information')},
    {id:'location',label:'Location and contacts',detail:hospital?.address||'Address, phone and location',...facilityIdentity.address,action:()=>onSelect('location')},
    {id:'system',label:'Record and verification',detail:compactFacts?(hospital?.verified?'Verified partner':'Not verified'):'Facility registration and verification',...facilityIdentity.verified,action:()=>onSelect('system')},
  ].filter(Boolean);
  return (
    <div className="mx-auto max-w-xl space-y-3">
      {!hideHeading && <h3 className="text-lg font-medium">Hospital workspace</h3>}
      <WorkflowGroup iconRows>{rows.map(({id,label,detail,icon,tone,action})=><WorkflowRow key={id} label={label} detail={detail} icon={icon} tone={tone} onClick={action}/>)}</WorkflowGroup>
    </div>
  );
};
