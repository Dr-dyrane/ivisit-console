import React, {useEffect, useState} from 'react';
import {Building2} from 'lucide-react';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {SearchRow} from '../../mobile/canon/SearchRow';
import {FacilityPriceEditor} from './FacilityPriceEditor';
import {Button} from '../../ui/button';
import {WorkflowGroup, WorkflowHeading, WorkflowPrimary, WorkflowRow} from '../../modals/hospital/HospitalWorkflowLayout';
import {listPricingFacilities} from '../../../services/pricing/facilityPricing';

// A facility is selected explicitly before any editor or mutation is reachable.
export function FacilityPricingWorkflow({entry, onClose, onConfirmed}) {
  const [facilityId, setFacilityId] = useState(entry.facilityId || null);
  const [request, setRequest] = useState({search:'', page:0});
  const [settled, setSettled] = useState(null);
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const result = settled?.request === request && settled.retry === retry ? settled : null;
  const rows = (result || settled)?.data?.rows || [];

  useEffect(() => {
    if (facilityId) return;
    let active = true;
    listPricingFacilities(request).then(
      data => { if (active) setSettled({request, retry, data}); },
      () => { if (active) setSettled({request, retry, error:true}); }
    );
    return () => { active = false; };
  }, [facilityId, request, retry]);

  const close = () => { if (!saving) onClose(); };
  const changeSearch = search => setRequest(previous => previous.search === search
    ? previous : {search, page:0});
  const changePage = page => setRequest({search:request.search, page});
  const workflow = facilityId
    ? <FacilityPriceEditor key={facilityId} hospitalId={facilityId} onBack={() => setFacilityId(null)} onSavingChange={setSaving} onConfirmed={onConfirmed} />
    : <div className="flex min-w-0 flex-col gap-4">
      <WorkflowHeading title="Select a facility"/>
      <SearchRow
        placeholder="e.g. Northside Hospital"
        searchAriaLabel="Search facilities"
        search={request.search}
        onSearchCommit={changeSearch}
      />
      <div aria-busy={!result} aria-label="Facility results">
        {result?.error
          ? <div className="space-y-3"><p role="alert">Facilities could not be loaded.</p><WorkflowPrimary onClick={() => setRetry(value => value + 1)}>Retry</WorkflowPrimary></div>
          : rows.length > 0
            ? <WorkflowGroup family="record" iconRows>
                {rows.map(row => <WorkflowRow key={row.id} label={row.name}
                  detail={[row.address, row.display_id].filter(Boolean).join(' · ') || undefined}
                  icon={Building2} disabled={!result} onClick={() => setFacilityId(row.id)} />)}
              </WorkflowGroup>
            : !result
              ? <p role="status">Loading facilities…</p>
              : <p role="status">{request.search.trim() ? 'No matching facilities.' : 'No facilities are available in your scope.'}</p>}
      </div>
      {result?.data && (request.page > 0 || result.data.hasMore) &&
        <nav aria-label="Facility result pages" className="flex flex-wrap items-center gap-2">
          {request.page > 0 && <Button type="button" variant="ghost" onClick={() => changePage(request.page - 1)}>Previous</Button>}
          <span className="text-xs text-muted-foreground">Page {request.page + 1}</span>
          {result.data.hasMore && <Button type="button" variant="ghost" onClick={() => changePage(request.page + 1)}>Next</Button>}
        </nav>}
    </div>;
  return <MobileDetailSheet isOpen onClose={close} title="Add price" workflowActive mobileStack workflowCloseDisabled={saving} onWorkflowClose={close} workflow={workflow}/>;
}
