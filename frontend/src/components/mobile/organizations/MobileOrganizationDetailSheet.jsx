import React, {useState} from 'react';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { WorkflowSheetHeader } from '../canon/WorkflowSheetNavigation';
import { OrganizationIdentityCard, OrganizationOverview, OrganizationSection, organizationDetailLabels } from '../../pages/organizations/OrganizationFacts';

export const MobileOrganizationDetailSheet = ({organization,onClose}) => {
  const [section,setSection] = useState(null);
  if(!organization)return null;
  return <MobileDetailSheet isOpen onClose={onClose} title="Organization" compactSummary
    summaryWorkflow workflowActive={Boolean(section)} onWorkflowClose={onClose}
    workflow={section?<><WorkflowSheetHeader title={organizationDetailLabels[section]} onBack={()=>setSection(null)}/><OrganizationSection organization={organization} section={section} privateFields/></>:null}>
    <OrganizationIdentityCard organization={organization}/>
    <OrganizationOverview organization={organization} onOpenSection={setSection} onBeforeCopilot={onClose}/>
  </MobileDetailSheet>;
};
