import React from 'react';
import {
  CalendarClock, ChevronLeft,
  CheckCircle,
  CircleSlash,
  Clock3,
  Loader2,
  Play,
  RotateCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { ModalShell } from '../../ui/ModalShell';
import {WorkflowGroup, WorkflowRow} from '../../modals/hospital/HospitalWorkflowLayout';
import {ROW_IDENTITY_TONES} from '../../mobile/canon/GroupedList';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { formatVisitInFacilityTimezone } from '../../../services/visits/normalization';
import { useScheduledVisitActions } from './useScheduledVisitActions';

const ACTION_ICON = {
  reschedule: RotateCw,
  cancel: CircleSlash,
  start: Play,
  complete: CheckCircle,
  no_show: Clock3,
};

export const ScheduledVisitActionBody = ({
  onClose,
  visit,
  roleKind,
  profileId,
  actionsEnabled,
  onChanged,
  onPendingChange,
}) => {
  const actions = useScheduledVisitActions({
    visit,
    roleKind,
    profileId,
    actionsEnabled,
    onSuccess: async (result, action) => {
      await onChanged?.(result);
      toast.success(action === 'no_show' ? 'Visit marked no-show' : `Visit ${action} accepted`);
      onClose?.();
    },
  });
  React.useEffect(()=>{onPendingChange?.(Boolean(actions.pendingAction)); return ()=>onPendingChange?.(false);},[actions.pendingAction,onPendingChange]);
  if (!visit) return null;
  const selected = actions.capabilities.find((action) => action.id === actions.selectedAction);

  return (
      <div className="space-y-4 px-4 pb-5 md:px-6">
        {!selected && <WorkflowGroup iconRows family="navigation">
          {actions.capabilities.map((action) => {
            const Icon = ACTION_ICON[action.id] || CalendarClock;
            const active = actions.selectedAction === action.id;
            return (
              <WorkflowRow key={action.id} label={action.label} detail={action.reason || (active?'Selected':undefined)} icon={Icon} tone={action.tone==='destructive'?'danger':action.tone==='warning'?'warning':'primary'} disabled={!action.enabled||Boolean(actions.pendingAction)} onClick={()=>actions.chooseAction(action)}/>
            );
          })}
        </WorkflowGroup>}

        {actions.capabilities.length === 0 && (
          <div className="bg-muted/28 px-4 py-5 text-center text-sm text-muted-foreground">
            No visit changes are available right now.
          </div>
        )}

        {selected && (
          <div className="space-y-3 surface-group rounded-inner p-3">
            <button type="button" onClick={actions.clearAction} disabled={Boolean(actions.pendingAction)} className="flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground"><ChevronLeft className="h-4 w-4"/> Appointment actions</button>
            <p className="text-sm font-semibold">Confirm {selected.label.toLowerCase()}</p>
            {actions.selectedAction === 'reschedule' && (
              <div className="space-y-2">
                <label htmlFor="scheduled-visit-new-time" className="text-xs font-semibold text-muted-foreground">New facility-local start</label>
                <Input
                  id="scheduled-visit-new-time"
                  autoFocus
                  type="datetime-local"
                  step="900"
                  value={actions.localStart}
                  onChange={(event) => actions.setLocalStart(event.target.value)}
                  disabled={Boolean(actions.pendingAction)}
                  className="h-11 rounded-button surface-group"
                />
                <p className="text-xs text-muted-foreground">{visit.scheduledTimezone || visit.facility?.timezone || 'Timezone unavailable'}</p>
              </div>
            )}
            <div className="space-y-2">
              <label htmlFor="scheduled-visit-reason" className="text-xs font-semibold text-muted-foreground">Reason (optional)</label>
              <textarea
                id="scheduled-visit-reason"
                autoFocus={actions.selectedAction!=='reschedule'}
                value={actions.reason}
                onChange={(event) => actions.setReason(event.target.value.slice(0, 500))}
                disabled={Boolean(actions.pendingAction)}
                rows={3}
                className="w-full resize-none rounded-button surface-group px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-foreground/20"
              />
            </div>
            {actions.error && <p className="bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive" role="alert">{actions.error}</p>}
            <Button
              onClick={actions.submit}
              disabled={Boolean(actions.pendingAction) || (actions.selectedAction === 'reschedule' && !actions.localStart)}
              className={`h-11 w-full rounded-button ${selected.tone === 'destructive' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : 'bg-foreground text-background'}`}
            >
              {actions.pendingAction ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
              {actions.pendingAction ? 'Submitting...' : `Confirm ${selected.label.toLowerCase()}`}
            </Button>
          </div>
        )}

        <div className="text-xs text-muted-foreground" role="status" aria-live="polite">
          {actions.pendingAction ? 'Checking this visit change...' : 'Available changes depend on the visit status and scheduled time.'}
        </div>
      </div>

  );
};

export const ScheduledVisitActionSheet = ({isOpen,onClose,visit,...rest}) => {
  const [pending,setPending]=React.useState(false);
  if(!visit)return null;
  return <ModalShell isOpen={isOpen} onClose={pending?()=>{}:onClose} title="Scheduled visit actions" subtitle={formatVisitInFacilityTimezone(visit)} size="sm"><ScheduledVisitActionBody visit={visit} onClose={onClose} onPendingChange={setPending} {...rest}/></ModalShell>;
};
export default ScheduledVisitActionSheet;
