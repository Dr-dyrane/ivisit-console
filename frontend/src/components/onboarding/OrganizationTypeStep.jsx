'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Ambulance, Building2, Check, ExternalLink, Hospital, Loader2, Search, Stethoscope } from 'lucide-react';
import { onboardingService } from '../../services/onboardingService';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { navigationIdentity } from '../../config/navigationIdentity';

const ORGANIZATION_TYPES = [
  { value: 'hospital', label: 'Hospital', icon: Hospital, path: '/hospitals', detail: 'Hospital or inpatient care' },
  { value: 'clinic', label: 'Clinic', icon: Stethoscope, path: '/doctors', detail: 'Outpatient or specialist care' },
  { value: 'ambulance_service', label: 'Ambulance', icon: Ambulance, path: '/ambulances', detail: 'Emergency medical transport' },
];

export const OrganizationTypeStep = ({ card = null }) => {
  const { formData, updateFormData, setStepValid } = useOnboarding();
  const [matches, setMatches] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchedQuery, setSearchedQuery] = useState('');
  const searchGeneration = useRef(0);

  const isExistingMode = formData.organizationMode === 'existing';
  const query = String(
    isExistingMode ? formData.facilitySearch : formData.organizationName,
  ).trim();
  const isClaimType = ['hospital', 'clinic'].includes(formData.organizationType);
  const isValid = isExistingMode
    ? isClaimType && Boolean(formData.existingFacilityId)
    : Boolean(formData.organizationType) && query.length >= 2;

  useEffect(() => {
    setStepValid('organization', isValid);
  }, [isValid, setStepValid]);

  // A name field is a draft, not a request trigger. The operator chooses
  // when a complete name/address is ready to search; slow typing never
  // sends partial terms or spends provider requests.
  useEffect(() => {
    searchGeneration.current += 1;
    setMatches([]);
    setSearching(false);
    setSearchError('');
    setSearchedQuery('');
    return () => { searchGeneration.current += 1; };
  }, [query, isExistingMode]);

  const runSearch = async () => {
    if (query.length < 3 || searching) return;
    const generation = ++searchGeneration.current;
    setMatches([]);
    setSearchError('');
    setSearching(true);
    setSearchedQuery('');
    try {
      const results = await onboardingService.searchFacilities(query);
      if (searchGeneration.current === generation) {
        setMatches(Array.isArray(results) ? results : []);
        setSearchedQuery(query);
      }
    } catch (error) {
      if (searchGeneration.current === generation) {
        setMatches([]);
        setSearchError('Could not search facilities. Try again.');
      }
    } finally {
      if (searchGeneration.current === generation) setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      {(!card || card === "type") && <div className="space-y-1" role="group" aria-label="Organization type">
        {ORGANIZATION_TYPES.map(({ value, label, icon: Icon, path, detail }) => {
          const selected = formData.organizationType === value;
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
              className={`flex min-h-16 w-full min-w-0 items-center gap-3 rounded-inner px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selected ? 'bg-foreground/[0.075]' : 'bg-foreground/[0.025] hover:bg-foreground/[0.055]'}`}
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-icon ${ROW_IDENTITY_TONES[navigationIdentity(path).tone]}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-foreground">{label}</span><span id={`organization-type-${value}-detail`} className="block text-xs leading-5 text-muted-foreground">{detail}</span></span>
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
            onClick={() => { if (formData.organizationMode === option.value) return; updateFormData({
              organizationMode: option.value,
              facilitySearch: '',
              existingFacilityId: null,
              existingFacilityName: '',
              existingFacilityAddress: '',
              ...(option.value === 'new' ? { claimNote: '' } : {}),
            }); }}
            className={`min-h-11 flex-1 rounded-button px-3 text-sm font-semibold transition-[background,color,box-shadow] disabled:cursor-not-allowed disabled:opacity-40 ${formData.organizationMode === option.value ? 'bg-foreground/[0.08] dark:bg-white/[0.10] text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="organization-name" className="mb-2 block text-sm font-medium text-muted-foreground">Organization or facility name</label>
        <div className="relative rounded-inner bg-foreground/[0.045] transition-colors focus-within:bg-foreground/[0.07] dark:bg-white/[0.06] dark:focus-within:bg-white/[0.09]">
          {searching ? (
            <Loader2 className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-muted-foreground" aria-hidden="true" />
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
            placeholder={isExistingMode ? 'Search by facility name or address' : 'Organization name'}
            className="h-14 w-full bg-transparent pl-12 pr-28 text-base placeholder:text-muted-foreground/60"
          />
          <button type="button" onClick={runSearch} disabled={query.length < 3 || searching}
            className="absolute right-2 top-1/2 flex h-10 -translate-y-1/2 items-center justify-center rounded-button bg-foreground/[0.06] px-3 text-xs font-semibold disabled:opacity-40"
            aria-label={isExistingMode ? 'Search facilities' : 'Check organization name'}>
            {searching ? 'Searching' : isExistingMode ? 'Search' : 'Check name'}
          </button>
        </div>
        <p className="mt-2 px-1 text-xs text-muted-foreground">
          {isExistingMode ? 'Enter the facility name or address, then search.' : 'Check for an existing listing, or continue to registration.'}
        </p>
        {searchError && <p role="alert" className="mt-2 px-1 text-xs font-medium text-destructive">{searchError}</p>}
      </div>

      {searchedQuery === query && query.length >= 3 && !searchError && (
        <div className="space-y-2" aria-live="polite">
          {matches.length > 0 ? matches.map((facility) => {
            const selected = formData.existingFacilityId === facility.id;
            const claimable = facility.claimable === true;
            const canSelect = isClaimType && claimable;
            const FacilityIcon = facility.provider_type === 'clinic' ? Stethoscope : Hospital;
            const statusLabel = claimable
              ? 'Available for review'
              : facility.ownership_state === 'owned'
                ? 'Already managed'
                : 'Review in progress';

            return (
            <button
              key={facility.id}
              type="button"
              disabled={!canSelect}
              aria-pressed={selected}
              onClick={() => updateFormData({
                organizationMode: 'existing',
                facilitySearch: query,
                existingFacilityId: facility.id,
                existingFacilityName: facility.name,
                existingFacilityAddress: facility.address,
                organizationType: facility.provider_type === 'clinic' ? 'clinic' : 'hospital',
              })}
              className={`flex w-full items-start gap-3 rounded-inner p-3 text-left transition-[background,box-shadow,transform] disabled:cursor-default ${selected ? 'bg-sky-500/10' : 'surface-card'} ${canSelect ? 'hover:bg-foreground/[0.06] active:scale-[0.995]' : ''}`}
            >
              <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-pill bg-foreground/[0.055] text-muted-foreground">
                <FacilityIcon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{facility.name}</p>
                <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">{facility.address}</p>
              </div>
              <span className={`rounded-pill px-2 py-1 text-[10px] font-semibold ${claimable ? 'bg-sky-500/10 text-sky-800 dark:text-sky-200' : 'bg-foreground/[0.055] text-muted-foreground'}`}>
                {selected ? 'Selected' : canSelect && !isExistingMode ? 'Request review' : statusLabel}
              </span>
            </button>
            );
          }) : !searching && isExistingMode ? (
            <p className="py-4 text-center text-sm text-muted-foreground">No matching facility found.</p>
          ) : null}
        </div>
      )}

      {isExistingMode && (
        <div className="rounded-inner bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-100">
          <p className="font-semibold">
            {formData.existingFacilityId ? 'Ownership review selected' : 'Existing access needs review'}
          </p>
          {formData.existingFacilityId && <p className="mt-1 font-medium">{formData.existingFacilityName} · {formData.existingFacilityAddress}</p>}
          <p className="mt-1 leading-5 opacity-80">
            {formData.existingFacilityId
              ? 'Continue with your organization details and evidence. Selection does not transfer or verify this facility.'
              : 'Select an unowned listing to submit evidence. Managed facilities require an invitation from their current administrator.'}
          </p>
          {!formData.existingFacilityId && (
            <a href="mailto:support@ivisit.ng" className="mt-3 inline-flex items-center gap-1.5 font-semibold underline underline-offset-4">
              Contact support <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      )}
      </>}
    </div>
  );
};

export default OrganizationTypeStep;
