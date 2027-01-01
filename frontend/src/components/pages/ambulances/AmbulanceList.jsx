import React from 'react';
import { Ambulance, ChevronRight } from 'lucide-react';
import { Button } from '../../ui/button';
import { Checkbox } from '../../ui/checkbox';
import { ListRowShell, SortableColumnHeader } from '../../console/ActivitySheet';
import { StatusPill } from '../../console/primitives';
import { TableTimestamp } from '../../console/TableTimestamp';
import { classifyAmbulanceType, fleetIdentityArtwork } from '../../mobile/ambulances/AmbulanceClassificationGlyph';
import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import { FadingText } from '../../ui/FadingText';
import {
  getFleetStatus,
  getAmbulanceStatusLabel,
  getAmbulanceStatusToneClass,
  getAmbulanceStatusIcon,
} from '../../../constants/ambulanceStatus';
import { getAmbulanceStation, getAmbulanceVehicle } from './ambulancePageModel';
import { AMBULANCE_GRID_COLS, AMBULANCE_GRID_COLS_SELECT } from './ambulancePresentation';

export const AmbulanceAvatar = ({ size = 'h-9 w-9', iconSize = 'h-4 w-4', status, type }) => (
  <span className={`flex ${size} shrink-0 items-center justify-center rounded-pill spatial-identity ${status?getAmbulanceStatusToneClass(status):'text-muted-foreground'}`} style={{background:"transparent"}} role="img" aria-label={classifyAmbulanceType(type).label}>
    <SpatialRecordGlyph kind="ambulance" icon={Ambulance} size={size.includes("h-16")?56:size.includes("h-14")?50:34} assetOverride={fleetIdentityArtwork(type)}/>
  </span>
);

export const AmbulanceListHeader = ({
  sortConfig,
  onSort,
  selectable = false,
  allSelected = false,
  someSelected = false,
  onSelectAll,
}) => (
  <div className={`grid ${selectable ? AMBULANCE_GRID_COLS_SELECT : AMBULANCE_GRID_COLS} items-center gap-2 px-4 pb-3 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground`}>
    {selectable && (
      <Checkbox
        checked={someSelected ? 'indeterminate' : allSelected}
        onCheckedChange={onSelectAll}
        onClick={(event) => event.stopPropagation()}
        aria-label={allSelected ? 'Clear selection' : 'Select all units'}
        className="h-4 w-4"
      />
    )}
    <span>Unit</span>
    <span>Status</span>
    <span>Station</span>
    <span>Vehicle</span>
    <SortableColumnHeader
      label="Updated"
      sortKey="updated_at"
      sortConfig={sortConfig}
      onSort={onSort}
    />
    <span className="justify-self-end text-right">Action</span>
  </div>
);

export const AmbulanceRow = ({
  ambulance,
  selected,
  onFocus,
  onView,
  onEdit,
  canManageFleet,
  activeActionFeedback,
  selectable = false,
  checked = false,
  onToggleSelect,
  onSelectClick,
}) => {
  const status = getFleetStatus(ambulance);
  const StatusIcon = getAmbulanceStatusIcon(status);
  const callSign = ambulance.call_sign || 'Unknown unit';
  const station = getAmbulanceStation(ambulance);
  const vehicle = getAmbulanceVehicle(ambulance);
  // Driver identity on the row subline (ADOPT-22): only a RESOLVED name joins
  // the type -- an unassigned or unresolved driver renders nothing here (the
  // rail carries the honest Unassigned/truncated-UUID state).
  const unitSubline = `${ambulance.type || 'Standard'}${ambulance.driver_name ? ` \u00B7 ${ambulance.driver_name}` : ''}`;
  const viewOpening = activeActionFeedback === `view-${ambulance.id}`;

  return (
    <ListRowShell
      grouped minHeight="min-h-[72px]"
      id={ambulance.id}
      dataAttrName="data-ambulance-row"
      gridCols={selectable ? AMBULANCE_GRID_COLS_SELECT : AMBULANCE_GRID_COLS}
      selected={selected}
      onFocus={onFocus}
      onOpen={() => onView(ambulance)}
    >
      {selectable && (
        <Checkbox
          checked={checked}
          onCheckedChange={(value) => onToggleSelect?.(ambulance.id, value)}
          onClick={(event) => {
            onSelectClick?.(event);
            event.stopPropagation();
          }}
          aria-label={checked ? `Deselect ${callSign}` : `Select ${callSign}`}
          className="h-4 w-4"
        />
      )}

      <span className="flex min-w-0 items-center gap-3">
        <AmbulanceAvatar status={status} type={ambulance.type}/>
        <span className="min-w-0">
          <FadingText className="block text-sm font-semibold text-foreground" title={callSign}>{callSign}</FadingText>
          <FadingText className="block text-xs text-muted-foreground" title={unitSubline}>{unitSubline}</FadingText>
        </span>
      </span>

      <span>
        <StatusPill
          compact
          icon={StatusIcon}
          label={getAmbulanceStatusLabel(status, ambulance)}
          className={getAmbulanceStatusToneClass(status)}
        />
      </span>

      <span className="truncate text-sm text-muted-foreground" title={station}>{station}</span>
      <span className="truncate text-sm tabular-nums text-foreground/85" title={vehicle}>{vehicle}</span>
      <TableTimestamp value={ambulance.updated_at} prefix="ambulance"/>

      <span className="flex items-center justify-end gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={(event) => {
            event.stopPropagation();
            onView(ambulance);
          }}
          className={`h-8 w-8 rounded-button p-0 text-muted-foreground transition-all hover:bg-foreground/10 hover:text-foreground active:scale-95 ${viewOpening ? 'scale-95 bg-foreground/10 text-foreground' : ''}`}
          aria-label={`View details for ${callSign}`}
          aria-busy={viewOpening}
          data-state={viewOpening ? 'opening' : 'idle'}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true"/>
        </Button>

      </span>
    </ListRowShell>
  );
};
