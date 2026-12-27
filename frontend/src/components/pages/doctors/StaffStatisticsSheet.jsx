import React from 'react';
import { Stethoscope, Shield } from 'lucide-react';
import { getStaffStatusMeta } from './staffPageModel';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../../mobile/canon/WorkflowSheetNavigation';
import { GroupPanel, MetricRow } from '../../mobile/canon/GroupedList';
import { CopilotActionButton } from '../../../features/copilot';
import { createStaffStatisticsRequest } from '../../../features/copilot/staffApprovalEvidence';
const rows=['available','on_call','busy','off_duty'].map(key=>{const identity=getStaffStatusMeta(key);return [identity.label,key,identity.icon,identity.identityTone]});
export function StaffStatisticsSheet({open,onClose,stats,loading,error}) {
  if(!open)return null;
  const unavailable=Boolean(loading||error||!stats||stats.exactCounts!==true);
  const count=key=>unavailable?null:stats[key]??null;
  return <MobileDetailSheet isOpen onClose={onClose} title="Staff statistics" workflowActive onWorkflowClose={onClose}
    workflow={<><WorkflowSheetHeader title="Staff statistics"/><div className="space-y-4 pb-5" data-staff-statistics>
      <div className="px-2"><p className="text-xs text-muted-foreground">Staff in scope</p><p className="text-4xl font-semibold tabular-nums">{count('total')??'—'}</p>{unavailable&&<p role="status" className="text-xs text-muted-foreground">{loading?'Updating statistics…':'Statistics unavailable. Refresh the directory to try again.'}</p>}</div>
      <CopilotActionButton label="Explain these numbers" request={createStaffStatisticsRequest({stats,unavailable})} onBeforeOpen={onClose}/>
      <GroupPanel label="Availability" family="metric" frosted={false}>{rows.map(([label,key,icon,tone])=><MetricRow key={key} label={label} value={count(key)} icon={icon} tone={tone}/>)}</GroupPanel>
      <GroupPanel label="Other measures" family="metric" frosted={false}><MetricRow label="Specialty breakdown" value={null} icon={Stethoscope}/><MetricRow label="Verification" value={null} icon={Shield}/></GroupPanel>
    </div></>}/>;
}
