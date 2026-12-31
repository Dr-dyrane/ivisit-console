import React from 'react';
import { Stethoscope, Plus, Filter, BarChart3, CalendarClock, ChevronRight } from 'lucide-react';
import { GroupPanel, OverviewGroup, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { TapCard } from '../mobile/canon/Tap';
import { MobileStaffRow } from '../mobile/doctors/MobileDoctorsView';
import { afterPanelClose } from './afterQuickActionsClose';

const Action = ({ icon: Icon, label, tone = 'muted', onClick }) => (
  <TapCard onClick={onClick} aria-label={label} className="w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner hover:bg-foreground/[0.05]">
    <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES[tone]}`}><Icon size={18} aria-hidden="true" /></span>
    <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{label}</span>
    <ChevronRight data-row-chevron size={16} className="shrink-0 text-muted-foreground/60" aria-hidden="true"/>
  </TapCard>
);

export const DoctorsPanel = ({ staffContext }) => {
  const ref = React.useRef(null);
  const context = staffContext || {};
  const recent = Array.isArray(context.recent) ? context.recent : [];
  const loading = !staffContext || context.loading;
  const handoff = action => afterPanelClose(ref.current?.closest('[role="dialog"]'), action);
  const dispatch = (name, detail) => handoff(() => window.dispatchEvent(new CustomEvent(name, { detail })));
  return <div ref={ref} className="space-y-5 px-1" data-staff-quick-actions>
    <GroupPanel label="Roster actions" frosted={false} surface="canvas">
      {context.canManage === true && <Action icon={Plus} tone="success" label="Add doctor" onClick={() => dispatch('openDoctorModal')} />}
      {context.canManageSchedules === true && <Action icon={CalendarClock} tone="primary" label="Schedules" onClick={() => dispatch('openStaffSchedules')} />}
      {staffContext && <><Action icon={BarChart3} label="Statistics" onClick={() => dispatch('openAnalyticsModal')} /><Action icon={Filter} label="Filters" onClick={() => dispatch('openFilters')} /></>}
      {!staffContext && <p role="status" aria-live="polite" className="px-2 py-4 text-sm text-muted-foreground">Loading roster actions.</p>}
    </GroupPanel>
    {recent.length > 0 ? <OverviewGroup label="Recent doctors" count={recent.length} items={recent} render={doctor => <MobileStaffRow doctor={doctor} onOpen={() => dispatch('openVisibleStaffRecord', { id: doctor.id })} />} /> :
      <GroupPanel label="Recent doctors" frosted={false}><p role="status" aria-live="polite" className="flex items-center gap-2 px-2 py-4 text-sm text-muted-foreground"><Stethoscope size={18} aria-hidden="true" />{loading ? 'Loading doctors.' : 'No doctors in this view.'}</p></GroupPanel>}
  </div>;
};
