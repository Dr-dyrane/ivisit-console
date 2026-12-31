import React, { useState, useRef, useEffect } from 'react';
import { useNavigation } from '../../contexts/NavigationContext';
import { usePaneFocus, useTabletLayoutMode } from './useTabletLayoutMode';
import { useScrollEdgeFade } from '../../hooks/useScrollEdgeFade';
import { OPEN_DIALOG_GUARD_SELECTOR } from '../../hooks/useListKeyboardNav';
import { WorkflowSheetNavigationProvider } from '../mobile/canon/WorkflowSheetNavigation';

// The same mobile directory remains mounted across tablet breakpoints. A
// controller's default focus only opens the split rail, never a stacked view.
export const CanonicalDirectoryLayout = ({ name, pairedDirectory = false, initialRecordId = null, onRecordChange, records = [], focused, onFocus, renderDirectory, renderDetail, detailLocked=false, lockedRecord=null }) => {
  const mode = useTabletLayoutMode({ pairedDirectory });
  const { usesCompactNavigation } = useNavigation();
  const [chosenId, setChosenId] = useState(initialRecordId);
  const [detailCollapsed, setDetailCollapsed] = useState(false);
  const primaryRef = useRef(null);
  const detailRef = useRef(null);
  const lastRowRef = useRef(null);
  const chosen = records.find(record => record.id === chosenId);
  const record = detailLocked&&lockedRecord?lockedRecord:mode === 'split' ? (chosen || focused) : chosen;
  const showDetail = Boolean(record) && !detailCollapsed;
  usePaneFocus(mode, primaryRef, Boolean(initialRecordId));
  useScrollEdgeFade(primaryRef, true);
  useScrollEdgeFade(detailRef, showDetail);

  const selectRecord = record => {
    if (detailLocked || !record?.id) return;
    lastRowRef.current = record.id;
    setChosenId(record.id);
    onRecordChange?.(record.id);
    setDetailCollapsed(false);
    if (record.id !== focused?.id) onFocus?.(record.id);
  };
  const closeDetail = (collapse = false) => {
    if(detailLocked)return;
    if (collapse) lastRowRef.current = record?.id;
    else setChosenId(null);
    setDetailCollapsed(collapse);
    onRecordChange?.(null);
    requestAnimationFrame(() => {
      const row = [...(primaryRef.current?.querySelectorAll('[data-interactive-row]') || [])]
        .find(node => node.dataset.mobilePricingRow === lastRowRef.current || node.dataset.mobileAmbulanceRow === lastRowRef.current || node.dataset.mobileDoctorRow === lastRowRef.current || node.dataset.mobileApprovalRow === lastRowRef.current || node.dataset.mobileVisitRow === lastRowRef.current);
      const tabletRow=[...(primaryRef.current?.querySelectorAll('[data-tablet-record-row]')||[])].find(node=>node.dataset.tabletRecordRow===lastRowRef.current)?.querySelector('[data-tablet-row-trigger]');
      (row || tabletRow || primaryRef.current)?.focus();
    });
  };
  const handleKeyboard = event => {
    if (event.defaultPrevented || document.querySelector(OPEN_DIALOG_GUARD_SELECTOR)) return;
    const row = event.target.closest?.('[data-interactive-row]');
    if (!row || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    const rows = [...primaryRef.current.querySelectorAll('[data-interactive-row]')];
    const next = rows[Math.min(rows.length - 1, Math.max(0, rows.indexOf(row) + (event.key === 'ArrowDown' ? 1 : -1)))];
    if (next) { event.preventDefault(); next.focus(); next.scrollIntoView?.({block: 'nearest'}); }
  };
  // If filtering removes a previously selected item, never revive that stale
  // selection when a subsequent scope happens to contain it.
  useEffect(() => {
    if (!detailLocked && chosenId && !chosen) setChosenId(null);
  }, [chosenId, chosen, detailLocked]);

  return (
    <div className="tablet-canonical-layout" data-tablet-canonical-layout={mode} data-tablet-dock={usesCompactNavigation || undefined} data-tablet-detail-collapsed={detailCollapsed || undefined}>
      <section ref={primaryRef} data-scroll-edge-fade aria-label={name + ' directory'} data-tablet-primary-pane data-scroll-owner="primary" tabIndex={-1} onKeyDown={handleKeyboard} inert={detailLocked || mode === 'stacked' && showDetail} hidden={mode === 'stacked' && showDetail} className="min-w-0 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar">
        {renderDirectory(selectRecord, mode === 'split' && showDetail ? record?.id : null)}
      </section>
      <section aria-label={name + ' details'} data-tablet-detail-pane data-scroll-owner="detail" onKeyDown={event=>{if(event.key==='Escape'&&mode==='stacked'&&!event.defaultPrevented&&!document.querySelector(OPEN_DIALOG_GUARD_SELECTOR)){event.preventDefault();closeDetail();}}} inert={!showDetail} hidden={detailCollapsed || (mode === 'stacked' && !showDetail)} className="min-w-0 min-h-0 flex flex-col overflow-hidden">
        <div ref={detailRef} data-scroll-edge-fade data-tablet-canonical-workflow className="min-w-0 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar px-4 py-3">
          <WorkflowSheetNavigationProvider onClose={mode === 'stacked' ? () => closeDetail() : undefined} onCollapse={mode === 'split' && record ? () => closeDetail(true) : undefined} collapseDisabled={detailLocked} collapseAsClose={!usesCompactNavigation} collapseLabel={'Collapse ' + name.toLowerCase() + ' details'}>
            {renderDetail(record, { embedded: true, canvas: true })}
          </WorkflowSheetNavigationProvider>
        </div>
      </section>
    </div>
  );
};
