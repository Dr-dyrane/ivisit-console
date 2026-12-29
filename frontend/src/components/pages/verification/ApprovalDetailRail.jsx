import { CopilotActionButton } from '../../../features/copilot';
import { createApprovalRecordRequest } from '../../../features/copilot/staffApprovalEvidence';
import React from 'react';
import {Building2, ChevronRight, Clock, FileCheck, FileText, Shield} from 'lucide-react';
import { WorkflowSheetHeader } from '../../mobile/canon/WorkflowSheetNavigation';
import { DetailRailShell } from '../../console/WorkspaceStage';
import { Shimmer } from '../../console/primitives';
import { WorkflowGroup, WorkflowRow, WorkflowPrimary } from '../../modals/hospital/HospitalWorkflowLayout';
import {HospitalVerificationBadge} from '../../mobile/hospitals/HospitalVerificationBadge';
import { ProfileIdentityHero } from '../../ui/ProfileIdentityHero';
import { getAvatarFallback } from '../../../lib/avatarUtils';
import {getApprovalLabel,getApprovalToneClass} from '../../../constants/verificationStatus';
import {formatAppliedDate,getApprovalProjection,getFacilityReviewGates,getFacilityStatusPresentation} from './verificationQueueModel';

const ApprovalRailSkeleton = ({ embedded = false, canvas = true }) => (
  <DetailRailShell embedded={embedded} canvas={canvas}>
    <div className="mb-5 flex items-start justify-between gap-4">
      <div className="space-y-3">
        <Shimmer className="h-6 w-36 rounded-inner" />
        <Shimmer className="h-6 w-24 rounded-pill" />
      </div>
      <Shimmer className="h-9 w-9 rounded-pill" />
    </div>
    <div className="mb-5 flex items-center gap-4">
      <Shimmer className="h-14 w-14 shrink-0 rounded-pill" />
      <div className="min-w-0 flex-1 space-y-2">
        <Shimmer className="h-5 w-2/3 rounded-inner" />
        <Shimmer className="h-4 w-1/2 rounded-inner" />
      </div>
    </div>
    <div className="space-y-2">
      {[0, 1, 2, 3].map((index) => (
        <Shimmer key={index} className="h-[52px] w-full rounded-inner" />
      ))}
    </div>
  </DetailRailShell>
);

const ApprovalRailEmpty = ({ hasFilter, embedded = false, canvas = true }) => (
  <DetailRailShell embedded={embedded} canvas={canvas}>
    <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
      <FileCheck className="mb-4 h-10 w-10 text-muted-foreground/60" />
      <h2 className="text-xl font-semibold">No application selected</h2>
      <p className="mt-2 max-w-[260px] text-sm text-muted-foreground">
        {hasFilter
          ? 'Applications that match your filters will appear here.'
          : 'Select an application to review its details here.'}
      </p>
    </div>
  </DetailRailShell>
);

export const ApprovalDetailRail = ({item,queueType,canApprove,loading,hasFilter,onOpen,embedded=false,canvas=true})=>{
 if(loading)return <ApprovalRailSkeleton embedded={embedded}/>;
 if(!item)return <ApprovalRailEmpty hasFilter={hasFilter} embedded={embedded}/>;
 const projection=getApprovalProjection(item,queueType),isProviders=queueType==='providers';
 const gates=isProviders?null:getFacilityReviewGates(item);
 const status=isProviders?getApprovalLabel(projection.statusKey):getFacilityStatusPresentation(item.verification_status)?.label||'Not recorded';
 return <DetailRailShell embedded={embedded} canvas={canvas}>
   {canvas&&<WorkflowSheetHeader title="Application details"/>}
   <div data-approval-rail-overview className="space-y-4">
    {isProviders?<ProfileIdentityHero centered name={projection.primary} eyebrow={projection.meta} avatar={projection.avatarUrl} initials={getAvatarFallback(item)} statusPill={{label:status,className:getApprovalToneClass(projection.statusKey)}}/>:<div className="flex flex-col items-center text-center gap-2 px-2 py-2">
     <span className="relative flex h-20 w-20 items-center justify-center rounded-pill bg-sky-500/10 text-sky-700 dark:text-sky-200"><Building2 className="h-9 w-9"/><HospitalVerificationBadge verified={item.verified===true&&item.verification_status==='verified'} className="absolute -bottom-1 -right-1 h-7 w-7"/></span>
     <p className="eyebrow">{projection.meta}</p><h3 className="text-xl font-semibold break-words">{projection.primary}</h3><span className={`rounded-pill px-2.5 py-1 text-xs font-semibold ${getApprovalToneClass(projection.statusKey)}`}>{status}</span>
    </div>}
    <WorkflowGroup family="record">
      <WorkflowRow icon={Clock} label="Applied" trailingValue={formatAppliedDate(item.created_at)} metaValue/>
      {isProviders?<WorkflowRow icon={Shield} label="BVN verification" trailingValue={item.bvn_verified?'Verified':'Pending review'}/>:<WorkflowRow icon={Shield} label="Evidence readiness" trailingValue={gates.canApproveFacility?'Ready':'Review required'}/>}
    </WorkflowGroup>
    {!isProviders&&<WorkflowGroup family="record"><WorkflowRow icon={FileText} label="Verification evidence" trailingValue={gates.verificationDocuments.length}/></WorkflowGroup>}
    <CopilotActionButton label="Explain review status" request={createApprovalRecordRequest({queueType,status,canApprove})}/>
    <WorkflowPrimary onClick={()=>onOpen(item)}><span className="flex w-full items-center justify-between gap-2">{canApprove&&projection.statusKey==='pending'?'Review application':'View application'}<ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true"/></span></WorkflowPrimary>
   </div>
 </DetailRailShell>;
};
