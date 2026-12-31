'use client';

import { ProgressiveAddress } from '../address/ProgressiveAddress';
import React, { useEffect, useState } from 'react';
import { Building2, Hash, Mail, Phone } from 'lucide-react';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { organizationAddressReady } from './organizationAddress';
import { canSearchOrganizationAddress, OrganizationAddressSearch } from './OrganizationAddressSearch';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Field = ({ id, icon: Icon, label, hideLabel = false, ...inputProps }) => (
  <label htmlFor={id} className="block">
    <span className={hideLabel ? "sr-only" : "mb-2 block text-sm font-medium text-muted-foreground"}>{label}</span>
    <span className="relative block rounded-inner bg-foreground/[0.045] transition-colors focus-within:bg-foreground/[0.07] dark:bg-white/[0.06] dark:focus-within:bg-white/[0.09]">
      <Icon className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input id={id} className="h-14 w-full rounded-inner bg-transparent pl-12 pr-4 text-base placeholder:text-muted-foreground/60" {...inputProps} />
    </span>
  </label>
);

export const OrganizationDetailsStep = ({ card = null }) => {
  const { formData, updateFormData, setStepValid } = useOnboarding();

  const [lookupOpen, setLookupOpen] = useState(false);
  const isValid = (
    formData.organizationName.trim().length >= 2
    && organizationAddressReady(formData)
    && emailPattern.test(formData.contactEmail.trim())
  );

  useEffect(() => {
    setStepValid('essentials', isValid);
  }, [isValid, setStepValid]);

  return (
    <div className="space-y-4">
      {(!card || card === 'registration') && formData.organizationMode === 'existing' && (
        <>
          <div className="rounded-inner bg-sky-500/10 px-4 py-3">
            <p className="text-[11px] font-semibold uppercase text-sky-800 dark:text-sky-200">Facility claim</p>
            <p className="mt-1 text-sm font-semibold">{formData.existingFacilityName}</p>
            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{formData.existingFacilityAddress}</p>
          </div>
          <Field
            id="organization-legal-name" maxLength={160}
            autoFocus
            icon={Building2}
            label="Organization legal name"
            type="text"
            value={formData.organizationName}
            onChange={(event) => updateFormData({ organizationName: event.target.value })}
            autoComplete="organization"
          />
        </>
      )}

      {(!card || card === "registration") && <Field
        id="registration-number" maxLength={80}
        icon={Hash}
        label="Registration number (optional)"
        hideLabel={card === "registration"}
        placeholder="Registration number (optional)"
        type="text"
        value={formData.registrationNumber}
        onChange={(event) => updateFormData({ registrationNumber: event.target.value })}
        autoComplete="off"
      />}

      {(!card || card === "contact") && <>
      <Field
        id="organization-email" maxLength={254}
        autoFocus
        icon={Mail}
        label="Organization email"
        hideLabel={card === "contact"}
        placeholder="Team email"
        type="email"
        value={formData.contactEmail}
        onChange={(event) => updateFormData({ contactEmail: event.target.value })}
        autoComplete="email"
      />

      <Field
        id="organization-phone" maxLength={40}
        icon={Phone}
        label="Organization phone (optional)"
        hideLabel={card === "contact"}
        placeholder="Phone (optional)"
        type="tel"
        value={formData.phone}
        onChange={(event) => updateFormData({ phone: event.target.value })}
        autoComplete="tel"
      />
      </>}

      {(!card || card === "location") && <>
      <ProgressiveAddress prefix="organization" organization entry={card === "location"} value={formData}
        onChange={(next, field) => {
          setLookupOpen(false);
          const { country, state, city, district, address } = next;
          // A legacy draft can acquire its first country without losing its text.
          updateFormData(field === 'country' && !formData.country
            ? { country, location: null }
            : { country, state, city, district, address, location: null });
        }}
        hideStreet={lookupOpen}
        beforeStreet={lookupOpen ? <OrganizationAddressSearch
          country={formData.country} geography={formData}
          onSelect={place => {
            updateFormData({ address: place.address, location: null });
            setLookupOpen(false);
          }}
          onManual={() => setLookupOpen(false)} /> :
          canSearchOrganizationAddress && <button type="button" className="min-h-11 text-sm font-medium underline underline-offset-4"
            onClick={() => setLookupOpen(true)}>Find an address</button>} />
      </>}

      {(!card || card === "registration") && formData.organizationMode === 'existing' && (
        <label htmlFor="facility-claim-note" className="block">
          <span className="mb-2 block text-sm font-medium text-muted-foreground">Ownership context (optional)</span>
          <textarea
            id="facility-claim-note"
            value={formData.claimNote}
            onChange={(event) => updateFormData({ claimNote: event.target.value.slice(0, 1000) })}
            placeholder="Your relationship to this facility"
            rows={3}
            className="w-full resize-none rounded-inner bg-foreground/[0.045] px-4 py-3 text-sm placeholder:text-muted-foreground/60 focus:bg-foreground/[0.07] dark:bg-white/[0.06]"
          />
        </label>
      )}
    </div>
  );
};

export default OrganizationDetailsStep;
