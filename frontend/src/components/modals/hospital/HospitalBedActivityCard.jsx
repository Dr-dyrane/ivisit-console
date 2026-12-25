import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '../../ui/button';
import { formatHospitalDateTime } from './hospitalModalModel';
import { bedRequestIdentity } from '../../../constants/recordIdentity';
import { ROW_IDENTITY_TONES } from '../../mobile/canon/GroupedList';

const recentWindow = 24 * 60 * 60 * 1000;
const labels = {in_progress:'Reserved',accepted:'Accepted',arrived:'Arrived'};

// The existing exact-hospital reservation read is the only source. Do not
// infer inpatient admission, occupancy, or an event timestamp from status.
export function projectRecentBedActivity(rows, hospitalId, now = Date.now()) {
  if (!hospitalId || !Array.isArray(rows)) return null;
  const events = rows.flatMap(row => {
    if (row.hospital_id !== hospitalId || row.service_type !== 'bed' || !row.id ||
        !Object.prototype.hasOwnProperty.call(labels,row.status)) return [];
    const acknowledged = row.status === 'arrived' && row.patient_acknowledged_arrival_at;
    const timestamp = acknowledged || row.updated_at;
    const time = timestamp ? new Date(timestamp).getTime() : NaN;
    if (!Number.isFinite(time) || time > now || now - time > recentWindow) return [];
    return [{
      key:`${row.id}:${row.status}:${timestamp}`,
      title: acknowledged ? 'Arrival confirmed' : (bedRequestIdentity(row).category?bedRequestIdentity(row).label:'Bed request updated'),
      category:bedRequestIdentity(row).category,
      status: labels[row.status],
      timestamp,
      time,
    }];
  });
  return events.sort((a,b)=>b.time-a.time)[0] || null;
}

export function HospitalBedActivityCard({activity,onView,viewLabel="View reservations",dismissedKey,onDismiss,contextOnly=false}) {
  const [dismissed,setDismissed] = useState(null);
  const effectiveDismissal = onDismiss ? dismissedKey : dismissed;
  if (!activity || activity.key === effectiveDismissal) return null;
  const {icon:Identity,tone}=bedRequestIdentity({bed_type:activity.category});
  return (
    <div data-bed-activity-card className="mt-4 flex items-start gap-3 rounded-inner bg-emerald-500/10 p-3 text-foreground" role="status">
      <span data-bed-request-identity={activity.category || "bed"} className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES[tone]}`}><Identity size={18} aria-hidden="true"/></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{activity.title}</p>
        <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">{activity.status} · {formatHospitalDateTime(activity.timestamp)}</p>
        {!contextOnly && <Button type="button" variant="ghost" className="mt-1 min-h-11 font-normal text-emerald-700 dark:text-emerald-300" onClick={onView}>{viewLabel}</Button>}
      </div>
      {!contextOnly && <Button type="button" variant="ghost" className="min-h-11 min-w-11 shrink-0 px-0" aria-label="Dismiss update" onClick={()=>onDismiss ? onDismiss(activity.key) : setDismissed(activity.key)}>
        <X aria-hidden="true"/>
      </Button>}
    </div>
  );
}
