import React, { useState } from 'react';
import {ConfirmedActionCard} from '../../console/ConfirmedActionCard';
import { HospitalBedActivityCard, projectRecentBedActivity } from './HospitalBedActivityCard';
import { projectBedCategories, describeBedCategory, reservationBedCategory } from './hospitalBedWorkspaceModel';
import { bedIdentity, bedFactIdentity, bedRequestIdentity } from '../../../constants/recordIdentity';
import { formatHospitalDateTime } from './hospitalModalModel';
import { HospitalWorkflowLayout, WorkflowActions, WorkFlowPanel, WorkflowBack, WorkflowHeading, WorkflowPrimary, WorkflowRow, WorkflowGroup } from './HospitalWorkflowLayout';

const reported = (value) => value === null || value === undefined ? 'Not reported' : String(value);

export const HospitalBedWorkspace = ({ hospital, availability, activeReservations, loadingReservations, reservationError, loadBedData, wide, embedded=false, onActionChange, onConfigure, onConfigureWait, waitReceipt, onDismissWaitReceipt, capacityReceipt, onDismissCapacityReceipt, dismissedKey, onDismiss }) => {
  const [action,setAction] = useState(null);
  const [category,setCategory] = useState(null);
  const [reservationParent,setReservationParent] = useState(null);

  const categories = projectBedCategories(availability,hospital.icu_beds_available,hospital.bed_availability);
  const selected = categories.find(row=>row.id===category);
  // Scope the visible projection even if the reservation query returns a bad row.
  const rows = activeReservations.filter(row=>row?.hospital_id===hospital.id && row.service_type==='bed' && ['in_progress','accepted','arrived'].includes(row.status));
  const recent = !loadingReservations && !reservationError ? projectRecentBedActivity(rows,hospital.id) : null;
  const visibleReservations = category && category!=='all' ? rows.filter(row=>reservationBedCategory(row)===category) : rows;
  const reservationCount = list => loadingReservations ? 'Loading…' : reservationError ? 'Unavailable' : list.length ? `${list.length} shown` : 'No active reservations';
  const count=reservationCount(rows);
  const time = hospital.last_availability_update ? formatHospitalDateTime(hospital.last_availability_update) : 'Not reported';
  const open = (next, id = null) => { setReservationParent(null); setCategory(id); setAction(next); onActionChange?.(true); };
  const close = () => { setReservationParent(null); setCategory(null); setAction(null); onActionChange?.(false); };
  const overview = <>
    <WorkflowHeading title="Beds" subtitle={hospital.name}/>
    {capacityReceipt && !action && <ConfirmedActionCard title="Capacity updated" detail={`${capacityReceipt.total} total beds · ${capacityReceipt.available} reported available at confirmation`} onDismiss={onDismissCapacityReceipt} dismissLabel="Dismiss capacity update" animate={false}/>}
    {waitReceipt && !action && <ConfirmedActionCard title="ER wait updated" detail={`${waitReceipt.minutes} min`} onDismiss={onDismissWaitReceipt} animate={false}/>}
    <WorkflowGroup family="record" iconRows>{categories.map(row=><WorkflowRow key={row.id} label={row.name} detail={describeBedCategory(row)} {...bedIdentity(row.id)} onClick={action && !wide ? undefined : ()=>open('category',row.id)}/>)}</WorkflowGroup>
    <WorkflowGroup iconRows><WorkflowRow {...bedFactIdentity.wait} label="ER wait" valueOnRight detail={hospital.emergency_wait_time_minutes==null?'Not reported':`${hospital.emergency_wait_time_minutes} min`} onClick={!action&&onConfigureWait?onConfigureWait:undefined}/>
    <WorkflowRow {...bedFactIdentity.reservations} label="Reservations" valueOnRight detail={count} onClick={action && !wide ? undefined : ()=>open('reservations')}/></WorkflowGroup>
    {availability.total === 0 && availability.available === 0 && <p className="px-2 text-xs text-muted-foreground">No beds configured.</p>}
    <p className="px-2 text-xs font-normal text-muted-foreground">Last reported: {time}</p>
    {availability.inconsistent && <p role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">Bed counts disagree. Check availability before booking.</p>}
    {reservationError && <div role="alert" className="space-y-2 rounded-inner bg-amber-500/10 p-3 text-sm">{reservationError}<WorkflowBack onClick={loadBedData} disabled={loadingReservations}>Retry</WorkflowBack></div>}
    {recent && <HospitalBedActivityCard activity={recent} contextOnly={Boolean(action)} onView={()=>open('activity')} viewLabel="View activity" dismissedKey={dismissedKey} onDismiss={onDismiss}/>}
    {!action && onConfigure && <WorkflowActions><WorkflowPrimary onClick={onConfigure}>Configure capacity</WorkflowPrimary></WorkflowActions>}

  </>;
  const reservations = <div className="space-y-2">
    <h3 className="text-sm font-medium">Active reservations</h3>
    {loadingReservations ? <p role="status" className="text-sm text-muted-foreground">Loading reservations…</p> :
      reservationError ? <p role="alert" className="text-sm text-muted-foreground">Couldn’t load reservations. Go back to retry.</p> :
        visibleReservations.length===0 ? <p className="text-sm text-muted-foreground">No active bed reservations</p> :
          <WorkflowGroup family="record" iconRows>{visibleReservations.map(row=><WorkflowRow {...bedRequestIdentity(row)} key={row.id} label={bedRequestIdentity(row).label} detail={`${row.display_id || 'Request ID not reported'} · ${row.status_display || 'Status not reported'} · ${formatHospitalDateTime(row.reserved_at)}`}/>)}</WorkflowGroup>}
    <p className="text-xs text-muted-foreground">Patient details are in Requests.</p>
  </div>;
  const openReservations = () => { setReservationParent(action); setAction('reservations'); };
  const stepBack = action==='reservations' && reservationParent ? ()=>{setAction(reservationParent);setReservationParent(null);} : close;
  const panel = action && <WorkFlowPanel wide={wide} embedded={embedded} onBack={stepBack} stepKey={`${action}:${category || ""}`}>
    {action==='category' && selected && <>
      <WorkflowHeading title={selected.name} subtitle={hospital.name}/>
      <WorkflowGroup iconRows>
        <WorkflowRow {...bedFactIdentity.available} label="Available" valueOnRight detail={reported(selected.available)}/>
        <WorkflowRow {...bedFactIdentity.total} label="Total capacity" valueOnRight detail={reported(selected.total)}/>
        <WorkflowRow {...bedFactIdentity.unavailable} label="Not available" valueOnRight detail={reported(selected.unavailable)}/>
        <WorkflowRow {...bedFactIdentity.reported} label="Last reported" valueOnRight detail={time}/>
      </WorkflowGroup>
      <WorkflowGroup iconRows><WorkflowRow {...bedFactIdentity.reservations} label="Reservations" valueOnRight detail={reservationCount(visibleReservations)} onClick={openReservations}/></WorkflowGroup>
      {selected.unavailable!==null && <p className="px-2 text-xs text-muted-foreground">Unavailable does not mean occupied.</p>}
    </>}
    {action==='activity' && <>
      <WorkflowHeading title="Recent bed request update" subtitle={hospital.name}/>
      {recent ? <WorkflowGroup iconRows><WorkflowRow {...bedRequestIdentity({bed_type:recent.category})} label={recent.title} detail={recent.status}/><WorkflowRow {...bedFactIdentity.reported} label="Reported" valueOnRight detail={formatHospitalDateTime(recent.timestamp)}/><WorkflowRow {...bedFactIdentity.available} label="Current availability" valueOnRight detail={availability.available===null?'Not reported':`${availability.available} available`}/></WorkflowGroup> :
        <p className="text-sm text-muted-foreground">Update unavailable.</p>}
      <p className="text-xs text-muted-foreground">A request update does not confirm admission.</p>
      <WorkflowGroup iconRows><WorkflowRow {...bedFactIdentity.reservations} label="Reservations" valueOnRight detail={count} onClick={openReservations}/></WorkflowGroup>
    </>}
    {action==='reservations' && <>
      <WorkflowHeading title="Reservations" subtitle={selected && selected.id!=='all' ? selected.name : hospital.name}/>
      {reservations}
      <WorkflowActions><WorkflowPrimary onClick={stepBack}>Done</WorkflowPrimary></WorkflowActions>
    </>}
  </WorkFlowPanel>;
  return <HospitalWorkflowLayout wide={wide} overview={overview} panel={panel}/>;
};
