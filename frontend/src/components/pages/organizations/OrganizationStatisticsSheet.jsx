import React from 'react';
import { Building2, Wallet, AlertCircle } from 'lucide-react';
import { CopilotActionButton } from '../../../features/copilot';
import { COPILOT_ACTION_IDS } from '../../../features/copilot/model/copilotContracts';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../../mobile/canon/WorkflowSheetNavigation';
import { GroupPanel, MetricRow } from '../../mobile/canon/GroupedList';
import { getOrganizationStateCount } from './organizationPageModel';
export const OrganizationStatisticsSheet=({open,onClose,stats,loading,error})=>{
  if(!open)return null;
  const count=id=>loading||error?null:getOrganizationStateCount({id,stats});
  const copilotRequest={actionId:COPILOT_ACTION_IDS.ORGANIZATION_EXPLAIN_READINESS,context:{organization:{
    heading:'Organization statistics',evidence:[
      {label:'Registry',value:count('all')??'Unavailable'},
      {label:'Funded',value:count('funded')??'Unavailable',description:'Operational organizations with positive balance'},
      {label:'Payout gap',value:count('payout_gap')??'Unavailable',description:'Operational organizations without positive balance; not a verification or dispatch readiness measure'},
    ]}}};
  return <MobileDetailSheet isOpen onClose={onClose} title="Organization statistics" workflowActive onWorkflowClose={onClose}
    workflow={<><WorkflowSheetHeader title="Organization statistics" subtitle="Current snapshot"/><div className="space-y-5 pb-5" data-organization-statistics>
      <div className="px-2 pt-2"><p className="text-xs font-medium text-muted-foreground">Matching organizations · all statuses</p><p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-foreground">{count('all')??'—'}</p></div>
      {(loading||error)&&<p role="status" className="text-xs text-muted-foreground">{loading?'Updating statistics…':'Statistics unavailable. Refresh the registry.'}</p>}
      <CopilotActionButton label="Explain these numbers" request={copilotRequest} onBeforeOpen={onClose}/>
      <GroupPanel label="Payout position" family="metric" count={null}>
        <MetricRow label="Funded" icon={Wallet} tone="success" value={count('funded')}/>
        <MetricRow label="Payout gap" icon={AlertCircle} tone="warning" value={count('payout_gap')}/>
        {Number.isSafeInteger(stats?.demo)&&<MetricRow label="Demo coverage" icon={Building2} tone="primary" value={loading||error?null:stats.demo}/>}
      </GroupPanel>
    </div></>}/>;
};
