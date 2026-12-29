import React from 'react';
import { Ambulance, BadgeCheck, Bed, Circle, Hospital, Shield, Clock, AlertCircle } from 'lucide-react';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { WorkflowSheetHeader } from '../canon/WorkflowSheetNavigation';
import { GroupPanel, MetricRow } from '../canon/GroupedList';
import { getHospitalMobileStats } from './hospitalMobileStatsModel';
import { CopilotActionButton, createHospitalStatisticsRequest } from '../../../features/copilot';

const valueText=value=>value===null?'—':String(value);
const StatGroup=({label,rows})=><GroupPanel label={label} count={null} family="metric">
  {rows.map(({label,value,icon:Icon,tone='muted',hint})=><React.Fragment key={label}>

    <MetricRow data-hospital-stat={label} {...{label,value,icon:Icon,tone,hint}}/>
  </React.Fragment>)}
</GroupPanel>;

export const HospitalStatisticsSheet=({open,onClose,stats,hospitals,profile,loading=false,error=false})=>{
  const model=getHospitalMobileStats(stats,hospitals);
  const showUnknown=loading||error;
  const value=key=>showUnknown?null:model[key];
  const capacityHint=metric=>metric.reported!==model.visibleCount?`${metric.reported} of ${model.visibleCount} reporting`:null;
  if(!open)return null;
  return <MobileDetailSheet isOpen onClose={onClose} title="Hospital statistics" workflowActive onWorkflowClose={onClose}
    workflow={<>
      <WorkflowSheetHeader title="Hospital statistics" subtitle="Current snapshot"/>
      <div className="space-y-5 pb-5" data-hospital-statistics>
        <div className="px-2 pt-2">
          <p className="text-xs font-medium text-muted-foreground">Matching hospitals · all statuses</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-foreground" data-hospital-stats-total>{valueText(value('total'))}</p>
          {showUnknown&&<p className="mt-1 text-xs text-muted-foreground">{loading?'Updating statistics…':'Statistics unavailable. Try refreshing the hospital list.'}</p>}
        </div>
        <CopilotActionButton label="Explain these numbers" request={createHospitalStatisticsRequest({model,unavailable:showUnknown,profile})} onBeforeOpen={onClose}/>
        <StatGroup label="Operational status" rows={[
          {label:'Available',value:value('available'),icon:Hospital,tone:'success'},
          {label:'Busy',value:value('busy'),icon:Clock,tone:'warning'},
          {label:'Full',value:value('full'),icon:AlertCircle,tone:'danger'},
          ...(model.other>0?[{label:'Other status',value:value('other'),icon:Circle}]:[]),
        ]}/>
        <p className="px-2 text-xs text-muted-foreground">Status is independent of bed counts. Busy facilities may still report available beds.</p>
        <StatGroup label="Listed hospitals" rows={[
          {label:'Available beds',value:showUnknown?null:model.beds.value,icon:Bed,tone:'warning',hint:capacityHint(model.beds)},
          {label:'Reported ambulances',value:showUnknown?null:model.fleet.value,icon:Ambulance,tone:'primary',hint:capacityHint(model.fleet)}
        ]}/>
        <StatGroup label="Verification" rows={[
          {label:'Verified',value:value('verified'),icon:BadgeCheck,tone:'success'},
          {label:'Not verified',value:value('notVerified'),icon:Shield}
        ]}/>
      </div>
    </>}/>;
};
