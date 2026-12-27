import React,{useState} from 'react';
import {CalendarClock,Clock,Hospital,Stethoscope,Siren,Hash,Phone,Info,Star,Banknote,GraduationCap,CheckCircle} from 'lucide-react';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {WorkflowGroup,WorkflowRow} from '../../modals/hospital/HospitalWorkflowLayout';
import {WorkflowSheetHeader,useWorkflowSheetNavigation} from '../../mobile/canon/WorkflowSheetNavigation';
import {getPatientInitials} from '../../../utils/patientUtils';
import {visitRowProjection} from '../../../utils/visitRowProjection';
import {formatVisitInFacilityTimezone} from '../../../services/visits/normalization';
import {formatRequestDayTime} from '../../../utils/requestDisplay';
import {getScheduledClinicalWindow,getVisitRatingEvidence,getVisitTipEvidence,getVisitCareTeamMeta,getVisitPatientContact,getVisitRecordUpdatedRelative} from './visitEvidencePresentation';
import {getScheduledVisitActionCapabilities} from './useScheduledVisitActions';
import {ScheduledVisitActionBody} from './ScheduledVisitActionSheet';
import {CopilotActionButton} from '../../../features/copilot';
import {createVisitRecordRequest} from './visitCopilot';
import {visitStatusPillClass} from './visitPageModel';

export function VisitRecordSheet({visit,onClose,roleKind,profileId,actionsEnabled,onChanged,initialManage=false,onOpenRequest,embedded=false}){
 const navigation=useWorkflowSheetNavigation();
 const [stage,setStage]=useState(initialManage?'manage':'summary');
 const [pending,setPending]=useState(false);
 const [receipt,setReceipt]=useState(null);
 if(!visit)return null;
 const row=visitRowProjection(visit);
 const scheduled=visit.sourceKind==='scheduled_visit';
 const capabilities=getScheduledVisitActionCapabilities({visit,roleKind,profileId,actionsEnabled});
 const window=getScheduledClinicalWindow(visit);
 const meta=getVisitCareTeamMeta(visit);
 const stamp=scheduled?formatVisitInFacilityTimezone(visit):formatRequestDayTime(visit.date||visit.created_at);
 const changed=async(result)=>{
   const refreshed=await onChanged?.(result);
   setReceipt(refreshed?'Visit change accepted. Record refreshed.':'Visit change accepted. Refresh to confirm the latest details.');
   setStage('summary');
 };
 const onBack=()=>setStage('summary');
 const close=()=>{if(!pending)(embedded?(navigation?.onClose||navigation?.onCollapse):onClose)?.();};
 const facts=[
 ['Reference',visit.display_id||visit.id,Hash],['Patient contact',getVisitPatientContact(visit),Phone],
 ['Specialty',meta.specialty,GraduationCap],['Responder contact',meta.contact,Phone],
 ['Clinical window',window,CalendarClock],['Last updated',getVisitRecordUpdatedRelative(visit),Clock],
 ['Rating',getVisitRatingEvidence(visit)?.lineValue,Star],['Tip',getVisitTipEvidence(visit)?.lineValue,Banknote]
 ].filter(([,value])=>value!=null&&value!=='');
 return <MobileDetailSheet isOpen embedded={embedded} onClose={close} onCollapse={embedded&&navigation?.onCollapse?close:undefined} collapseAsClose={navigation?.collapseAsClose} collapseLabel={navigation?.collapseLabel} title={row.patientName} eyebrow={scheduled?'Appointment':'Visit details'} profileHero profileCentered compactSummary avatarUrl={row.patientAvatar} avatarInitials={getPatientInitials(row.patientName)} icon={scheduled?CalendarClock:row.careTeam.kind==='responder'?Siren:Stethoscope}
 statusPill={{label:row.statusLabel,className:visitStatusPillClass[row.statusKey==='no_show'?'cancelled':row.statusKey]}}
 summaryWorkflow workflowActive={stage!=='summary'} workflowCloseDisabled={pending} onWorkflowClose={close} workflow={
 stage==='manage'?<><WorkflowSheetHeader title="Manage appointment" onBack={pending?undefined:onBack}/><ScheduledVisitActionBody visit={visit} roleKind={roleKind} profileId={profileId} actionsEnabled={actionsEnabled} onChanged={changed} onPendingChange={setPending}/></>:
 stage==='details'?<><WorkflowSheetHeader title="Record information" onBack={onBack}/><WorkflowGroup iconRows>{facts.map(([label,value,icon])=><WorkflowRow key={label} label={label} detail={String(value)} icon={icon} summary valueOnRight copyValue={label==='Reference'?String(value):undefined}/>)}</WorkflowGroup></>:null}>
 <div className="space-y-3 pb-4" data-visit-record-summary>
 {receipt&&<p role="status" className="flex items-center gap-2 rounded-inner bg-emerald-500/10 p-3 text-sm"><CheckCircle size={16}/>{receipt}</p>}
 <WorkflowGroup iconRows family="record">
 <WorkflowRow label="Facility" detail={row.primary} icon={Hospital} summary valueOnRight/>
 <WorkflowRow label={row.careTeam.detailLabel} detail={row.careTeam.name} icon={row.careTeam.kind==='responder'?Siren:Stethoscope} summary valueOnRight/>
 <WorkflowRow label={scheduled?'Appointment':'Visit time'} detail={stamp} icon={CalendarClock} summary valueOnRight/>
 <WorkflowRow label="Care type" detail={row.serviceType} icon={Stethoscope} summary valueOnRight/>
 </WorkflowGroup>
 <WorkflowGroup iconRows family="navigation">
 {capabilities.length>0&&<WorkflowRow label="Manage appointment" icon={CalendarClock} tone="primary" onClick={()=>setStage('manage')}/>}
 {visit.request_id&&<WorkflowRow label="Linked request" icon={Siren} onClick={()=>onOpenRequest?.(visit.request_id)}/>}
 <WorkflowRow label="Record information" icon={Info} onClick={()=>setStage('details')}/>
 </WorkflowGroup>
 <CopilotActionButton label="Explain visit lifecycle" request={createVisitRecordRequest({source:visit.sourceKind,status:row.statusLabel,careMode:scheduled?row.serviceType:'History',capabilities})} onBeforeOpen={embedded?undefined:onClose}/>
 </div>
 </MobileDetailSheet>;
}
