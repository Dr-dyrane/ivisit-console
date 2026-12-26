import React from 'react';
import { ChevronRight, CircleDashed, Loader2, LockKeyhole } from 'lucide-react';
import { navigationIdentity } from '../../config/navigationIdentity';
import { GroupPanel, Hairline, ROW_IDENTITY_TONES, RowTrailingValue } from '../mobile/canon/GroupedList';
import { TapCard } from '../mobile/canon/Tap';

// One destination, one row. The detailed action supplies the intent and evidence;
// the glance item supplies the short label. Keep non-navigable access guidance.
export const normalizeTodayActions = ({ today = {}, glanceItems = [], rows = [] }) => {
  const actions = [];
  const seen = new Set();
  const append = candidate => {
    const key = candidate.path || candidate.id || candidate.label;
    if (!key || seen.has(key)) return;
    seen.add(key);
    const glance = candidate.path && glanceItems.find(item => item.path === candidate.path);
    actions.push({
      ...candidate,
      label: candidate.label || candidate.actionLabel || candidate.primaryAction || 'Open',
      meta: candidate.meta || candidate.value || glance?.value || null,
      trailingValue: candidate.trailingValue ?? (candidate.id === 'organizations' ? null : candidate.meta || candidate.value || glance?.value || null),
    });
  };
  // Give the main recommendation its priority, but use its matching action row
  // rather than repeating the same route or inventing a second action.
  if (today.path) append(rows.find(row => row.path === today.path) || today);
  rows.forEach(append);
  glanceItems.forEach(append);
  return actions;
};

export const DashboardPanel = ({ todayContext }) => {
  const context = todayContext || {};
  const loading = Boolean(context.loading) || !todayContext;
  const actions = normalizeTodayActions({
    today: context.today,
    glanceItems: context.glanceItems,
    rows: context.rows,
  });
  const [panelNotice, setPanelNotice] = React.useState('');
  const handlePanelAction = action => {
    if (action.disabled || !action.path || typeof context.onNavigate !== 'function') return;
    setPanelNotice(`Opening ${action.label.toLowerCase()}.`);
    context.onNavigate(action.path);
  };
  return (
    <div className="space-y-3 px-1" data-today-quick-actions>
      {context.hasError && <p className="px-2 text-xs text-muted-foreground" role="status">Today could not refresh.</p>}
      <GroupPanel label="Recommended actions" frosted={false} count={null}>
        {actions.map((action,index) => {
          const canOpen = Boolean(action.path && !action.disabled && typeof context.onNavigate === 'function');
          const opening = canOpen && context.routingPath === action.path;
          const identity = action.path ? navigationIdentity(action.path) : {icon: action.disabled ? LockKeyhole : CircleDashed, tone:'muted'};
          const Icon = identity.icon;
          const Row = canOpen ? TapCard : 'div';
          return <React.Fragment key={action.path || action.id || action.label}>
            {index>0 && <Hairline inset={56}/>}
            <Row {...(canOpen ? {onClick:()=>handlePanelAction(action), 'aria-label':action.label, 'data-interactive-row':true} : {})}
              data-state={opening?'opening':action.disabled?'unavailable':'idle'}
              className={`group flex min-h-[52px] w-full items-center gap-3 rounded-inner px-2 py-2.5 text-left ${canOpen?'transition-colors hover:bg-foreground/[0.05] dark:hover:bg-white/[0.06]':''}`}>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-icon ${ROW_IDENTITY_TONES[identity.tone]}`}>
                <Icon size={18} aria-hidden="true"/>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-medium text-foreground">{action.label}</span>
                {action.disabledReason && <span className="block break-words text-xs text-muted-foreground">{action.disabledReason}</span>}
              </span>
              {action.trailingValue != null && !action.disabledReason && <RowTrailingValue>{action.trailingValue}</RowTrailingValue>}
              {opening || action.loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true"/> :
                canOpen ? <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden="true"/> : null}
            </Row>
          </React.Fragment>;
        })}
        {!actions.length && <p className="px-4 py-5 text-center text-xs text-muted-foreground">{loading ? 'Loading Today…' : 'No actions right now.'}</p>}
      </GroupPanel>
      {panelNotice && <p className="px-1 text-xs font-medium text-muted-foreground" role="status" aria-live="polite">{panelNotice}</p>}
    </div>
  );
};
