import React,{useState} from 'react';
import { Building2 } from 'lucide-react';
import { DetailRailShell } from '../../console/WorkspaceStage';
import { Shimmer } from '../../console/primitives';
import { WorkflowHeading } from '../../modals/hospital/HospitalWorkflowLayout';
import { WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';
import { OrganizationOverview, OrganizationSection, organizationDetailLabels } from './OrganizationFacts';
import { getOrganizationIdentity, getOrganizationVerificationMeta } from './organizationPageModel';

const RailFacts=({organization,onView})=>{
  const [section,setSection]=useState(null);
  const identity=getOrganizationIdentity(organization);
  const verification=getOrganizationVerificationMeta(organization);
  return section?<><WorkflowRow icon={identity.icon} label="Back to overview" onClick={()=>setSection(null)}/><WorkflowHeading title={organizationDetailLabels[section]}/><OrganizationSection organization={organization} section={section}/></>:<>
    <div className="px-2 pb-4">
      <WorkflowHeading title={organization.name || 'Unnamed organization'}/>
      <p className="text-sm text-muted-foreground">{verification.label}</p>
    </div>
    <OrganizationOverview organization={organization} onOpenSection={setSection}/>
    <WorkflowRow icon={identity.icon} label="Open full details" onClick={()=>onView(organization)}/>
  </>;
};
export const OrganizationDetailRail=({organization,loading,hasFilter,onView,embedded=false})=>(
  <DetailRailShell embedded={embedded}>
    {loading&&!organization?<Shimmer className="h-32 rounded-modal"/>:organization?<RailFacts key={organization.id} organization={organization} onView={onView}/>:<div className="flex min-h-[360px] flex-col items-center justify-center text-center">
      <Building2 className="mb-4 h-10 w-10 text-muted-foreground/60"/>
      <h2 className="text-xl font-semibold">No organization selected</h2>
      <p className="mt-2 text-sm text-muted-foreground">{hasFilter ? 'Organizations that match your filters will appear here.' : 'Select an organization to see its details here.'}</p>
    </div>}
  </DetailRailShell>
);
