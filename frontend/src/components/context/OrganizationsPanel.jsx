import React from 'react';
import { Building2, AlertCircle, Wallet, BarChart3 } from 'lucide-react';
import { FinanceAction as Action } from './FinanceAction';
import { GroupPanel, MetricRow, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { formatOrganizationWalletForRow, getOrganizationIdentity, getOrganizationStateCount, getOrganizationVerificationMeta } from '../pages/organizations/organizationPageModel';

const ContextMetric=({icon:Icon,tone,label,value})=><div className="flex items-center gap-3 rounded-inner px-2 py-2">
  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-icon ${ROW_IDENTITY_TONES[tone]}`}><Icon className="h-4 w-4" aria-hidden="true"/></span>
  <span className="flex-1 text-sm font-medium">{label}</span><span className="text-sm font-semibold tabular-nums">{value??'—'}</span>
</div>;
export const OrganizationsPanel = ({ orgContext }) => {
  const loading=!orgContext||orgContext.loading;
  const stats=orgContext?.stats;
  const recent=orgContext?.recent||[];
  const count=id=>loading||orgContext?.errorMessage?null:getOrganizationStateCount({id,stats});
  return <div className="space-y-4">
    <GroupPanel label="Organization actions" count={null} surface="page"><Action icon={BarChart3} label="Stats" onClick={()=>window.dispatchEvent(new CustomEvent('openAnalyticsModal'))}/></GroupPanel>
    <GroupPanel label="Registry" count={null} family="metric">
      <ContextMetric label="Organizations" icon={Building2} tone="primary" value={count('all')}/>
      <ContextMetric label="Funded" icon={Wallet} tone="success" value={count('funded')}/>
      <ContextMetric label="Payout gap" icon={AlertCircle} tone="warning" value={count('payout_gap')}/>
    </GroupPanel>
    <GroupPanel label="Recent organizations" count={null} family="record">
      {recent.map(org=><MetricRow key={org.id} label={org.name||'Unnamed organization'} {...getOrganizationIdentity(org)}
        hint={getOrganizationVerificationMeta(org).label} value={formatOrganizationWalletForRow(org)}/>)}
      {!recent.length&&<p className="px-2 py-4 text-xs text-muted-foreground">{loading?'Loading organizations…':'No organizations in the current view.'}</p>}
    </GroupPanel>
  </div>;
};
