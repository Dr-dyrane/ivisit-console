import { SpatialRecordGlyph } from '../console/SpatialRecordGlyph';
import React from 'react';
import { ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';

// Entity (not person) identity: the same glyph and state tones as the directory.
export const FinanceRecordOverview = ({icon: Icon, kind, name, context, tone='muted', state, marker, children}) => (
  <div data-finance-record-identity className="flex flex-col items-center gap-2 px-2 py-1 text-center">
    <span className={`relative flex h-20 w-20 items-center justify-center rounded-pill identity-orb ${ROW_IDENTITY_TONES[tone] || ROW_IDENTITY_TONES.muted}`}>
      {kind?<SpatialRecordGlyph kind={kind} icon={Icon} size={56}/>:<Icon className="h-9 w-9" aria-hidden="true"/>}
      {marker && <span title={marker.label} role="img" aria-label={marker.label} className={`identity-orb-marker absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-pill ${marker.className || ''}`}>{marker.icon}</span>}
    </span>
    {context && <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{context}</p>}
    <h3 className="w-full text-xl font-semibold leading-tight text-foreground [overflow-wrap:anywhere]">{name}</h3>
    <div className="flex flex-wrap items-center justify-center gap-2">
      {state && <span className={`rounded-pill px-2.5 py-1 text-[11px] font-semibold ${state.className || ROW_IDENTITY_TONES.muted}`}>{state.label}</span>}
      {children}
    </div>
  </div>
);
