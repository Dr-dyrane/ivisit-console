'use client';

import { SpatialDestinationGlyph } from '../console/SpatialDestinationGlyph';
import '../console/spatialGlyphMaterial.css';
import React, { useEffect, useRef, useState } from 'react';
import { Ambulance, Building2, Check, ChevronRight, Hospital, Loader2, Search, Stethoscope } from 'lucide-react';
import { onboardingService } from '../../services/onboardingService';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { MobileListRow, OverviewGroup, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { navigationIdentity } from '../../config/navigationIdentity';

const ORGANIZATION_TYPES = [
  { value: 'hospital', label: 'Hospital', icon: Hospital, path: '/hospitals', detail: 'Hospital or inpatient care' },
  { value: 'clinic', label: 'Clinic', icon: Stethoscope, path: '/doctors', detail: 'Outpatient or specialist care' },
  { value: 'ambulance_service', label: 'Ambulance service', icon: Ambulance, path: '/ambulances', detail: 'Emergency medical transport' },
];

const normalizeName = value => String(value || '').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
const FacilityLookupRow = ({ facility, selected = false, readOnly = false, onSelect }) => {
  const clinic = facility.provider_type === 'clinic';
  const Icon = clinic ? Stethoscope : Hospital;
  return <MobileListRow item={facility} dataAttr="data-onboarding-facility-row" icon={Icon}
    orbClass={ROW_IDENTITY_TONES[navigationIdentity(clinic?'/doctors':'/hospitals').tone]}
    title={facility.name} meta={facility.address} fadeOverflow roomy titleClassName="!text-sm"
    showStatusRail={false} current={selected} inlineDetail disabled={readOnly || selected}
    trailing={selected?<Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden="true"/>:null}
    ariaLabel={[facility.name,facility.address,selected?'Selected':readOnly?(facility.ownership_state==='owned'?'Already claimed':'Unavailable'):null].filter(Boolean).join(', ')}
    onOpen={onSelect}/>;
};

export const OrganizationTypeStep = ({ card = null, onContinue }) => {
  const { formData, updateFormData, setStepValid } = useOnboarding();
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const searchGeneration = useRef(0);

  const isExistingMode = formData.organizationMode === 'existing';
  const query = String(
    isExistingMode ? formData.facilitySearch : formData.organizationName,
  ).trim();
  const isClaimType = ['hospital', 'clinic'].includes(formData.organizationType);
  let lookup = {};
  try { lookup = JSON.parse(formData.facilityLookup || '{}') || {}; } catch {}
  const saved = Object.prototype.hasOwnProperty.call(lookup,normalizeName(query)) ? lookup[normalizeName(query)] : null;
  const matches = Array.isArray(saved?.matches) ? saved.matches : [];
  // This is display-only feedback, never proof of ownership or permission.
  const completedSearch = !searching && !searchError && !!saved && query.length >= 3;
  const exact = completedSearch ? matches.filter(facility => normalizeName(facility.name) === normalizeName(query)) : [];
  const available = completedSearch && isClaimType ? matches.filter(facility => facility.claimable === true) : [];
  const claimed = exact.filter(facility => facility.claimable !== true);
  const exactAvailable = exact.some(facility => facility.claimable === true);
  const blockedName = completedSearch && (claimed.length > 0 || exactAvailable);
  const isValid = isExistingMode
    ? isClaimType && Boolean(formData.existingFacilityId)
    : Boolean(formData.organizationType) && query.length >= 2 && !searching && !blockedName && !searchError;

  useEffect(() => {
    setStepValid('organization', isValid);
  }, [isValid, setStepValid]);

  // A name field is a draft, not a request trigger. The operator chooses
  // when a complete name/address is ready to search; slow typing never
  // sends partial terms or spends provider requests.
  useEffect(() => {
    searchGeneration.current += 1;
    setSearching(false);
    setSearchError('');
    return () => { searchGeneration.current += 1; };
  }, [query, isExistingMode]);

  const runSearch = async () => {
    if (query.length < 3 || searching) return;
    const generation = ++searchGeneration.current;
    setSearchError('');
    setSearching(true);
    try {
      const results = await onboardingService.searchFacilities(query);
      if (searchGeneration.current === generation) {
        const safeResults = (Array.isArray(results) ? results : []).slice(0,100).map(f=>({
          id:f.id,name:f.name,address:f.address,provider_type:f.provider_type,
          claimable:f.claimable === true,ownership_state:f.ownership_state,
        }));
        const entries=Object.entries(lookup).filter(([key])=>key!==normalizeName(query)).slice(-4);
        updateFormData({facilityLookup:JSON.stringify(Object.fromEntries([...entries,[normalizeName(query),{matches:safeResults}]]))});
      }
    } catch (error) {
      if (searchGeneration.current === generation) {
        setSearchError('Could not search facilities. Try again.');
      }
    } finally {
      if (searchGeneration.current === generation) setSearching(false);
    }
  };

  return (
    <div className={card === "name" ? "space-y-4" : "space-y-6"}>
      {(!card || card === "type") && <div data-onboarding-type-group className="flex flex-col px-3 py-1.5" role="group" aria-label="Organization type">
        {ORGANIZATION_TYPES.map(({ value, label, icon: Icon, path, detail }) => {
          const selected = formData.organizationType === value;
          const tone = navigationIdentity(path).tone;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                if (selected) return;
                updateFormData({
                organizationType: value,
                ...(value === 'ambulance_service' || formData.organizationMode === 'existing'
                  ? {
                    organizationMode: 'new',
                    facilitySearch: '',
                    existingFacilityId: null,
                    existingFacilityName: '',
                    existingFacilityAddress: '',
                    claimNote: '',
                    ...(formData.organizationMode === 'existing' ? { organizationName: '' } : {}),
                  }
                  : {}),
              }); }}
              aria-label={label}
              aria-describedby={`organization-type-${value}-detail`}
              className="flex min-h-16 w-full min-w-0 items-center gap-3 rounded-inner bg-transparent px-2 py-2.5 text-left transition-colors hover:bg-foreground/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span data-spatial-material-tone={tone} className={`flex h-10 w-10 shrink-0 items-center justify-center ${ROW_IDENTITY_TONES[tone]}`} style={{background: 'transparent'}}><SpatialDestinationGlyph path={value === 'clinic' ? 'clinic' : path} fallback={Icon} size={40} /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-foreground">{label}</span><span id={`organization-type-${value}-detail`} className="sr-only">{detail}</span></span>
              <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-pill ${selected ? 'bg-foreground text-background' : 'bg-foreground/[0.06]'}`}>{selected && <Check className="h-3.5 w-3.5" />}</span>
            </button>
          );
        })}
      </div>}

      {(!card || card === "name") && <>
      <div className="flex gap-1 rounded-inner surface-card p-1" aria-label="Registration mode">
        {[
          { value: 'new', label: 'Register new' },
          { value: 'existing', label: 'Already listed' },
        ].map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={formData.organizationMode === option.value}
            disabled={option.value === 'existing' && formData.organizationType === 'ambulance_service'}
            onClick={() => { if (formData.organizationMode !== option.value) updateFormData({ organizationMode: option.value }); }}
            className={`min-h-11 flex-1 rounded-button px-3 text-sm font-semibold transition-[background,color,box-shadow] disabled:cursor-not-allowed disabled:opacity-40 ${formData.organizationMode === option.value ? 'bg-foreground/[0.08] dark:bg-white/[0.10] text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="organization-name" className={card === "name" ? "sr-only" : "mb-2 block text-sm font-medium text-muted-foreground"}>Organization or facility name</label>
        <div className="relative rounded-inner bg-foreground/[0.045] transition-colors focus-within:bg-foreground/[0.07] dark:bg-white/[0.06] dark:focus-within:bg-white/[0.09]">
          {searching ? (
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" role="status" aria-label="Searching facilities"><Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" /></span>
          ) : isExistingMode ? (
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          ) : (
            <Building2 className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          )}
          <input
            id="organization-name"
            autoFocus
            maxLength={isExistingMode?80:160}
            type="text"
            value={isExistingMode ? formData.facilitySearch : formData.organizationName}
            onChange={(event) => {
              if (event.target.value.trim() !== query) searchGeneration.current += 1;
              updateFormData(isExistingMode
              ? {
                facilitySearch: event.target.value,
                existingFacilityId: null,
                existingFacilityName: '',
                existingFacilityAddress: '',
              }
              : { organizationName: event.target.value });
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent?.isComposing) {
                event.preventDefault();
                void runSearch();
              }
            }}
            placeholder={isExistingMode ? 'Name or address' : ({hospital:'Hospital name', clinic:'Clinic name', ambulance_service:'Ambulance service name'}[formData.organizationType] || 'Organization name')}
            className="h-14 w-full rounded-inner bg-transparent pl-12 pr-28 text-base placeholder:text-muted-foreground/60"
          />
          <button type="button" onClick={runSearch} disabled={query.length < 3 || searching}
            className="absolute right-2 top-1/2 flex h-10 -translate-y-1/2 items-center justify-center rounded-button bg-foreground/[0.06] px-3 text-xs font-semibold disabled:opacity-40"
            aria-label={isExistingMode ? 'Search facilities' : 'Check organization name'}>
            {searching ? 'Searching' : isExistingMode ? 'Search' : 'Check name'}
          </button>
        </div>
        <p className="mt-2 px-1 text-xs text-muted-foreground">
          {isExistingMode ? 'Search existing listings.' : 'Check name is optional.'}
        </p>
        {searchError && <p role="alert" className="mt-2 px-1 text-xs font-medium text-destructive">{searchError}</p>}
      </div>

      {isExistingMode && formData.existingFacilityId ? (
        <OverviewGroup surface="page" label="Selected facility" frosted={false} items={[{id:formData.existingFacilityId,name:formData.existingFacilityName,address:formData.existingFacilityAddress,provider_type:formData.organizationType}]}
          render={facility=><FacilityLookupRow facility={facility} selected/>}/>
      ) : completedSearch && <div className="space-y-3" aria-live="polite">
        {available.length>0 && <OverviewGroup surface="page" label="Available" count={available.length} items={available} frosted={false}
          render={facility=><FacilityLookupRow facility={facility} onSelect={()=>updateFormData({
            organizationMode:'existing',facilitySearch:query,existingFacilityId:facility.id,
            existingFacilityName:facility.name,existingFacilityAddress:facility.address,
            organizationType:facility.provider_type==='clinic'?'clinic':'hospital',
          })}/>}/>}
        {claimed.length>0 && <div role="alert" className="space-y-1 rounded-inner bg-amber-500/10 p-2">
          {claimed.map(facility=><FacilityLookupRow key={facility.id} facility={facility} readOnly/>)}
          <p className="px-2 pb-2 text-xs font-medium text-amber-800 dark:text-amber-200">{claimed.some(f=>f.ownership_state==='owned')?(`${formData.organizationType==='clinic'?'Clinic':'Hospital'} already claimed.`):'Ownership review in progress.'}</p>
        </div>}
        {!available.length && !claimed.length && isExistingMode && <p className="py-2 text-sm text-muted-foreground">No available facilities found.</p>}
        {!isExistingMode && !blockedName && <button type="button" onClick={onContinue} disabled={!isValid || !onContinue}
          className="flex min-h-11 w-full items-center gap-2 rounded-inner px-2 text-left text-sm font-medium text-emerald-700 transition-colors hover:bg-foreground/[0.045] focus-visible:ring-2 focus-visible:ring-ring dark:text-emerald-200">
          <Check size={16} className="shrink-0" aria-hidden="true"/><span className="min-w-0 flex-1">No exact listing found. Continue</span><ChevronRight size={18} className="shrink-0" aria-hidden="true"/>
        </button>}
        {!isExistingMode && exactAvailable && <p className="px-1 text-xs text-muted-foreground">Select the matching facility to continue.</p>}
      </div>}
      </>}
    </div>
  );
};

export default OrganizationTypeStep;
