import React from 'react';
import {CopilotActionButton,createFleetStatisticsRequest} from '../../../features/copilot';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { WorkflowSheetHeader } from '../canon/WorkflowSheetNavigation';
import { GroupPanel,MetricRow } from '../canon/GroupedList';
import { getAmbulanceStatusIcon } from '../../../constants/ambulanceStatus';
export const exactFleetValue=(stats,key,unavailable)=>{const n=stats?.[key];return unavailable||stats?.exactCounts!==true||!((typeof n==='number'||typeof n==='string'&&n.trim()!=='')&&Number.isSafeInteger(Number(n))&&Number(n)>=0)?null:Number(n)};
export const FleetStatisticsSheet=({open,onClose,stats,loading,error})=>{
 if(!open)return null;const unavailable=loading||error||stats?.exactCounts!==true;
 const val=key=>exactFleetValue(stats,key,unavailable);
 const row=(label,key,status,tone,hint)=>({label,value:val(key),icon:getAmbulanceStatusIcon(status),tone,hint,'data-fleet-stat':key});
 const group=(label,rows)=><GroupPanel label={label} count={null} family="metric">{rows.map(item=><React.Fragment key={item.label}><MetricRow {...item}/></React.Fragment>)}</GroupPanel>;
 return <MobileDetailSheet isOpen onClose={onClose} title="Fleet statistics" workflowActive onWorkflowClose={onClose} workflow={<><WorkflowSheetHeader title="Fleet statistics"/><div className="space-y-5 pb-5" data-fleet-statistics><div className="px-2 pt-2"><p className="text-xs font-medium text-muted-foreground">Matching fleet · all statuses</p><p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-foreground" data-fleet-stat-total>{val('total')??'—'}</p>{unavailable&&<p className="mt-1 text-xs text-muted-foreground">{loading?'Updating statistics…':'Statistics unavailable. Refresh Ambulances to try again.'}</p>}</div><CopilotActionButton label="Explain these numbers" request={createFleetStatisticsRequest({values:Object.fromEntries(['total','available','busy','onRoute','returning','maintenance','offline','pendingApproval'].map(key=>[key,val(key)])),unavailable})} onBeforeOpen={onClose}/>{group('Fleet activity',[row('Available','available','available','success','Reported status, including unstaffed units'),row('Active','busy','dispatched','active','Includes en route'),row('En route','onRoute','en_route','warning'),row('Returning','returning','returning','muted')])}{group('Other statuses',[row('Service','maintenance','maintenance','warning'),row('Offline','offline','offline','muted'),row('Pending','pendingApproval','pending_approval','muted')])}</div></>}/>;
};