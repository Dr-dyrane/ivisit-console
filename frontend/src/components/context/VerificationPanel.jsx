import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Users, Filter, BarChart3, Download, ChevronRight } from 'lucide-react';
import { GroupPanel, OverviewGroup, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { TapCard } from '../mobile/canon/Tap';
import { ApprovalCompactRow } from '../mobile/verification/ApprovalCompactRow';
import { afterPanelClose } from './afterQuickActionsClose';

const Action = ({ icon: Icon, label, tone = 'muted', onClick }) => (
  <TapCard onClick={onClick} aria-label={label} className="w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner hover:bg-foreground/[0.05]">
    <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES[tone]}`}><Icon size={18} aria-hidden="true" /></span>
    <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{label}</span>
    <ChevronRight data-row-chevron size={16} className="shrink-0 text-muted-foreground/60" aria-hidden="true"/>
  </TapCard>
);

export const VerificationPanel = ({ verificationContext }) => {
  const ref = React.useRef(null);
  const navigate = useNavigate();
  const context = verificationContext || {};
  const recent = Array.isArray(context.recent) ? context.recent : [];
  const loading = !verificationContext || context.loading;
  const handoff = action => afterPanelClose(ref.current?.closest('[role="dialog"]'), action);
  const dispatch = (name, detail) => handoff(() => window.dispatchEvent(new CustomEvent(name, { detail })));
  const queueType = context.queueType;
  return <div ref={ref} className="space-y-5 px-1" data-approval-quick-actions>
    <GroupPanel label="Approval actions" frosted={false} surface="canvas">
      {context.canApprove === true && <Action icon={Users} label="Manage providers" tone="primary" onClick={() => handoff(() => navigate('/users?role=provider'))} />}
      {verificationContext && <><Action icon={BarChart3} label="Statistics" onClick={() => dispatch('openAnalyticsModal', { type: 'user' })} /><Action icon={Filter} label="Filters" onClick={() => dispatch('openFilters')} /></>}
      {!verificationContext && <p role="status" aria-live="polite" className="px-2 py-4 text-sm text-muted-foreground">Loading approval actions.</p>}
      {context.canApprove === true && <div data-state="unavailable" aria-disabled="true" className="min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-muted-foreground"><span className="h-9 w-9 rounded-icon shrink-0 flex items-center justify-center bg-muted/34"><Download size={18} aria-hidden="true" /></span><span className="flex-1 text-sm">Export</span><span className="text-xs">Unavailable</span></div>}
    </GroupPanel>
    {recent.length > 0 && queueType ? <OverviewGroup label="Recent approvals" count={recent.length} items={recent} render={item => <ApprovalCompactRow item={item} queueType={queueType} onOpen={() => dispatch('openVisibleApprovalRecord', { id: item.id, queueType })} dataAttr="data-context-approval-row" />} /> :
      <GroupPanel label="Recent approvals" frosted={false}><p role="status" aria-live="polite" className="flex items-center gap-2 px-2 py-4 text-sm text-muted-foreground"><Shield size={18} aria-hidden="true" />{loading ? 'Loading approvals.' : 'No approvals in the current view.'}</p></GroupPanel>}
  </div>;
};
