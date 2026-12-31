import React from 'react';
import { WorkflowField, WorkflowInput } from '../ui/workflow-field';
import {
  countries, isCountry, regionName, localityReady, regionReady, updateAddress,
  streetLine, formatAddress, addressReady,
} from './addressModel';

export function ProgressiveAddress({
  prefix, value, onChange, original, organization = false, disabled = false,
  beforeStreet, hideStreet = false, focus = false, lockCountry = false, entry = false,
}) {
  const validCountry = isCountry(value.country);
  const local = localityReady(value, organization);
  const region = regionName(value.country);
  const change = (field, text) => onChange(updateAddress(value, field, text), field);
  const input = (field, label, complete, max = 80) => (
    <WorkflowInput id={prefix + '-' + field} label={label} hideLabel={entry} disabled={disabled}
      autoComplete={complete} value={value[field] || ''} maxLength={max}
      onChange={event => change(field, event.target.value)} />
  );
  const length = (organization ? streetLine(value) : formatAddress(value)).length;
  return <div className="min-w-0 space-y-2" data-address-editor={prefix} data-address-entry={entry ? "" : undefined}>
    {original && <p className="break-words text-sm text-muted-foreground">Current address · {original}</p>}
    <WorkflowField label="Country or territory" htmlFor={prefix + '-country'} hideLabel={entry}>
      <select id={prefix + '-country'} value={validCountry ? value.country : ''}
        autoComplete="country" autoFocus={focus && !lockCountry} disabled={disabled || lockCountry}
        className="h-11 w-full min-w-0 truncate bg-transparent text-base focus-visible:outline-primary"
        onChange={event => change('country', event.target.value)}>
        <option value="">Choose a country</option>
        {countries.map(item => <option className="bg-background" key={item.code} value={item.code}>{item.label}</option>)}
      </select>
    </WorkflowField>
    {validCountry && <>
      {!value.noRegion && input('state', region, 'address-level1')}
      {!organization && (!value.state || value.noRegion) &&
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4" checked={Boolean(value.noRegion)} disabled={disabled}
            onChange={event => change('noRegion', event.target.checked)} />No region applies
        </label>}
      {organization && !regionReady(value, true) &&
        <p className="px-3 text-xs text-muted-foreground">Registration requires a real region of at least two characters.</p>}
      {regionReady(value, organization) && input('city', 'City or locality', 'address-level2')}
      {local && <>
        {input('district', value.country === 'NG' ? 'LGA or area (optional)' : 'District or area (optional)', 'address-level3')}
        {beforeStreet}
        {!hideStreet && <>
          {input('address', 'Street address', 'address-line1', 240)}
          {value.address?.trim() && !organization && <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {input('unit', 'Building or unit (optional)', 'address-line2')}
            {input('postal', 'Postal code (optional)', 'postal-code', 24)}
          </div>}
          {length > 240 && <p role="alert" className="text-sm text-destructive">Shorten the address by {length - 240} characters.</p>}
          {organization && value.address && value.address.trim().length < 4 &&
            <p className="text-xs text-muted-foreground">Enter at least four characters for the street.</p>}
          {!organization && addressReady(value) && <p className="break-words px-3 text-sm text-muted-foreground">{formatAddress(value)}</p>}
        </>}
      </>}
    </>}
  </div>;
}
