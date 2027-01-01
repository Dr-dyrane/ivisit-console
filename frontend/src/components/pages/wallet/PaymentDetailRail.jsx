import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import React from 'react';
import { FileText, Info } from 'lucide-react';
import { DetailRailShell } from '../../console/WorkspaceStage';
import { InfoDisclosure } from '../../console/InfoDisclosure';
import { StatusPill } from '../../console/primitives';
import { walletRecordProjection, WalletRecordOverview, WalletRecordEvidence, WalletRecordCopilot } from './WalletRecordOverview';

export const PaymentDetailRail = ({
  entry, entryKind, loading, wallet, onOpenReceipt, formatCurrency, embedded = false,
}) => {
  const p = entry ? walletRecordProjection({ item: entry, kind: entryKind, wallet, formatCurrency }) : null;
  return (
    <DetailRailShell embedded={embedded}>
      {loading ? <div className="space-y-3" aria-label="Loading payment details">
        {[0, 1, 2].map(n => <div key={n} className="h-14 animate-pulse rounded-card bg-muted/25"/>)}
      </div> : p ? (
        <div className="space-y-3" data-wallet-record-rail>
          <div className="flex items-center gap-3">
            <span className={`identity-orb flex h-12 w-12 shrink-0 items-center justify-center rounded-pill ${p.orbClass}`}><span className="relative inline-flex"><SpatialRecordGlyph kind={p.isLedger ? 'wallet' : 'payment'} icon={p.icon} size={40}/><p.icon size={14} strokeWidth={3} className="absolute left-0 top-0 text-current bg-background rounded-pill" aria-hidden="true"/></span></span>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold tracking-tight break-words">{p.title}</h2>
              <StatusPill label={p.statusLabel} className={p.tone}/>
            </div>
          </div>
          <WalletRecordOverview projection={p}/>
          <InfoDisclosure key={entry.id} label={p.isLedger ? 'Details' : 'Receipt'} icon={FileText} groupedContent lazy>
            <WalletRecordEvidence projection={p}/>
            <WalletRecordCopilot item={entry} kind={entryKind}/>
          </InfoDisclosure>
        </div>
      ) : <div className="flex min-h-[180px] flex-col items-center justify-center rounded-card surface-card p-6 text-center">
        <Info className="mb-3 h-8 w-8 text-muted-foreground"/>
        <p className="text-sm font-semibold">No record selected</p>
        <p className="mt-1 text-xs text-muted-foreground">Choose a row to see its details.</p>
      </div>}
    </DetailRailShell>
  );
};
