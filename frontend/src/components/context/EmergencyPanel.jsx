import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, ChevronRight, ClipboardCheck, Filter } from 'lucide-react';
import { GroupPanel, Hairline, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { TapCard } from '../mobile/canon/Tap';
import { requestIdentity } from '../../constants/recordIdentity';
import { MobileRequestRow } from '../mobile/requests/MobileEmergencyList';

const closePanel = () => {
  window.dispatchEvent(new CustomEvent('closeMobileMenu'));
  window.dispatchEvent(new CustomEvent('closeContextPanel'));
};

// Close the chooser before its destination takes the modal chrome lock. Radix
// leaves its exiting dialog mounted through the transition; opening a workflow
// while that lock is live can leave a visible header permanently aria-hidden.
const pendingHandoffs = new WeakSet();
const afterPanelClose = (chooser, action) => {
  if (!chooser?.isConnected || typeof MutationObserver !== 'function') {
    closePanel();
    action();
    return;
  }
  if (pendingHandoffs.has(chooser)) return;
  pendingHandoffs.add(chooser);
  const href = window.location.href;
  let timeout;
  const observer = new MutationObserver(() => {
    if (chooser.isConnected) return;
    observer.disconnect();
    window.clearTimeout(timeout);
    // The DOM removal and the dialog's passive cleanup must both settle
    // before the new surface snapshots chrome visibility.
    window.requestAnimationFrame(() => {
      if (window.location.href === href) action();
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
  // Never dispatch a stale command if its chooser failed to dismiss.
  timeout = window.setTimeout(() => {
    observer.disconnect();
    pendingHandoffs.delete(chooser);
  }, 2500);
  closePanel();
};

// The Requests route publishes only its authorized current page. This panel
// is a shortcut, not a second dashboard or independent query.
export const EmergencyPanel = ({ requestContext }) => {
  const navigate = useNavigate();
  const panelRef = React.useRef(null);
  const context = requestContext || {};
  const loading = !requestContext || Boolean(context.loading);
  const recent = loading || context.errorMessage || !Array.isArray(context.recent) ? [] : context.recent.filter(request=>request?.id).slice(0, 4);
  const total = context.count ?? recent.length;
  const canCreate = context.canCreate === true;
  const handoff = action => afterPanelClose(panelRef.current?.closest('[role="dialog"]'), action);
  const handleCreateRequest = () => {
    if (canCreate) handoff(() => window.dispatchEvent(new CustomEvent('openEmergencyModal')));
  };
  const handleOpenFilters = () => handoff(() => window.dispatchEvent(new CustomEvent('openFilters')));
  const handleOpenAnalytics = () => handoff(() => window.dispatchEvent(new CustomEvent('openAnalyticsModal')));
  const handleOpenRecent = (request) => {
    if (!recent.some(row => row.id === request?.id && row.id)) return;
    // Exact route identity is resolved by the mounted Requests controller and
    // its existing scope checks; the panel never sends a patient record.
    handoff(() => navigate('/emergencies?id=' + encodeURIComponent(request.id)));
  };
  const actions = [
    canCreate && { label: 'New request', icon: requestIdentity.review.icon, tone: requestIdentity.review.tone, onClick: handleCreateRequest },
    { label: 'Stats', icon: BarChart3, tone: 'muted', onClick: handleOpenAnalytics, disabled: !context.stats },
    { label: 'Filters', icon: Filter, tone: 'muted', onClick: handleOpenFilters, disabled: !requestContext },
  ].filter(Boolean);
  const actionRow = ({ label, icon: Icon, tone = 'muted', disabled, onClick }) => (
    <TapCard aria-label={label} disabled={disabled} onClick={onClick} className="w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner transition-colors enabled:hover:bg-foreground/[0.05] disabled:opacity-45">
      <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES[tone]}`}><Icon size={18} aria-hidden="true"/></span>
      <span className="min-w-0 flex-1 text-sm font-medium text-foreground break-words">{label}</span>
      <ChevronRight size={16} className="shrink-0 text-muted-foreground/60" aria-hidden="true"/>
    </TapCard>
  );
  return (
    <div ref={panelRef} className="space-y-5 px-1" data-request-quick-actions>
      <GroupPanel label="Request actions" frosted={false}>
        {actions.map((action,index)=><React.Fragment key={action.label}>{index>0&&<Hairline inset={56}/>} {actionRow(action)}</React.Fragment>)}
      </GroupPanel>
      {context.errorMessage && <p className="px-1 text-xs text-muted-foreground" role="status" aria-live="polite">Requests could not refresh. Retry from the list.</p>}
      <GroupPanel label="Requests in this view" count={loading||context.errorMessage?undefined:total} frosted={false}>
        {recent.map((request,index)=><React.Fragment key={request.id}>{index>0&&<Hairline inset={56}/>}
          <MobileRequestRow request={request} onOpen={handleOpenRecent} dataAttr="data-request-panel-row"/>
        </React.Fragment>)}
        {!recent.length&&<p className="px-2 py-4 text-sm text-muted-foreground">{loading?'Loading requests.':context.errorMessage?'Requests unavailable.':'No requests in the current view.'}</p>}
        {!loading&&!context.errorMessage&&total>recent.length&&<><Hairline inset={0}/>{actionRow({label:'View list',icon:ClipboardCheck,onClick:closePanel})}</>}
      </GroupPanel>
    </div>
  );
};
