import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import React from 'react';
import { Eye, Trash2, UserPlus } from 'lucide-react';
import { FadingText } from '../../ui/FadingText';
import { WorkflowGroup, WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';
import { ROW_IDENTITY_TONES } from '../../mobile/canon/GroupedList';
import { CopilotActionButton, createSupportTicketGuidanceRequest } from '../../../features/copilot';
import { getSupportCompactIdentity, getSupportAssigneeLabel } from './supportTicketsModel';

// A single decision surface for the rail and the compact record sheet.
// Full evidence and editable fields belong one level deeper.
export const SupportRequestOverview = ({record,canAssign=false,canManage=false,assignPending=false,deletePending=false,onDetails,onAssign,onDelete,onBeforeCopilot,faqs=[]}) => {
  const identity=getSupportCompactIdentity(record||{});
  const CategoryIcon=identity.category.icon,Marker=identity.marker;
  return <div className="space-y-3" data-support-overview>
    <section className="surface-card rounded-card p-4">
      <div className="flex items-center gap-3">
        <span className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-pill identity-orb ${ROW_IDENTITY_TONES[identity.category.tone]}`}>
          <SpatialRecordGlyph kind="support" icon={CategoryIcon} size={38}/>
          <span data-orb-status={identity.markerKey} title={identity.markerLabel} aria-label={identity.markerLabel} role="img" className={`identity-orb-marker absolute -bottom-px -right-px flex h-[17px] w-[17px] items-center justify-center rounded-pill ${ROW_IDENTITY_TONES[identity.markerTone]}`}><Marker size={11} strokeWidth={2.7}/></span>
        </span>
        <div className="min-w-0">
          <FadingText as="h3" title={record?.subject||'Untitled request'} className="text-lg font-semibold">{record?.subject||'Untitled request'}</FadingText>
          <FadingText as="p" className="text-xs text-muted-foreground">{identity.status}{identity.elevatedPriority?` · ${identity.elevatedPriority}`:''}{record?.assigned_to?` · ${getSupportAssigneeLabel(record)}`:''}</FadingText>
        </div>
      </div>
    </section>
    <WorkflowGroup iconRows family="action">
      <WorkflowRow icon={Eye} label="View details" onClick={onDetails}/>
    </WorkflowGroup>
    <WorkflowGroup iconRows family="action">
      {canAssign&&onAssign&&!record?.assigned_to&&record?.status==='open'&&<WorkflowRow icon={UserPlus} label="Assign to me" disabled={assignPending} onClick={onAssign}/>}
      {canManage&&onDelete&&<WorkflowRow icon={Trash2} tone="danger" label="Delete request" disabled={deletePending} onClick={onDelete}/>}
    </WorkflowGroup>
    {record?.id&&<CopilotActionButton label="Review with Copilot" compact request={createSupportTicketGuidanceRequest({ticket:record,faqs})} onBeforeOpen={onBeforeCopilot}/>}
  </div>;
};
