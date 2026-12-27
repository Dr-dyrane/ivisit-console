import React, {useState} from 'react';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { WorkflowSheetHeader } from '../canon/WorkflowSheetNavigation';
import { OrganizationOverview, OrganizationSection, organizationDetailLabels } from '../../pages/organizations/OrganizationFacts';
import { getOrganizationIdentity, getOrganizationVerificationMeta } from '../../pages/organizations/organizationPageModel';

export const MobileOrganizationDetailSheet = ({organization,onClose}) => {
  const [section,setSection] = useState(null);
  if(!organization)return null;
  const identity=getOrganizationIdentity(organization);
  const verification=getOrganizationVerificationMeta(organization);
  return <MobileDetailSheet isOpen onClose={onClose} title={organization.name || 'Organization details'}
    icon={identity.icon} statusPill={{label:verification.label,className:verification.tone}}
    summaryWorkflow workflowActive={Boolean(section)} onWorkflowClose={onClose}
    workflow={section?<><WorkflowSheetHeader title={organizationDetailLabels[section]} onBack={()=>setSection(null)}/><OrganizationSection organization={organization} section={section} privateFields/></>:null}>
    <OrganizationOverview organization={organization} onOpenSection={setSection} onBeforeCopilot={onClose}/>
  </MobileDetailSheet>;
};
