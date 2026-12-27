import React, { useState } from 'react';
import {
  Award,
  Check,
  ChevronDown,
  Banknote,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  IdCard,
  Layers,
  Loader2,
  Mail,
  Phone,
  Stethoscope,
  UserRound,
} from 'lucide-react';

import { Button } from '../../ui/button';
import { Label } from '../../ui/label';
import { ModalShell } from '../../ui/ModalShell';
import { Popover, PopoverContent, PopoverTrigger } from '../../ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../../ui/command';
import { getInitials } from './doctorModalModel';

const fieldClassName = 'h-11 w-full rounded-inner bg-background/[0.72] px-4 text-sm font-medium text-foreground shadow-[inset_0_1px_0_hsl(var(--foreground)/0.04),0_12px_28px_rgb(0_0_0/0.06)] transition-[background,box-shadow,transform] placeholder:text-muted-foreground/60 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus:bg-background/[0.84] focus:shadow-[0_0_0_3px_hsl(var(--primary)/0.16),0_18px_38px_rgb(0_0_0/0.10)] dark:bg-white/[0.07] dark:focus:bg-white/[0.09]';

export const DoctorModalView = ({
  canManageStaff,
  closeModal,
  facilities,
  facilityError,
  facilitiesPartial,
  facilityName,
  facilityOutOfScope,
  formData,
  handleSubmit,
  isAdminRole,
  isCreate,
  isOpen,
  isProfileLinked,
  isView,
  loadingFacilities,
  saving,
  selectedFacilityIsInScope,
  status,
  subtitle,
  title,
  updateField,
}) => (
  <ModalShell
    isOpen={isOpen}
    onClose={() => closeModal(false)}
    title={title}
    subtitle={subtitle}
    icon={<Stethoscope className="h-5 w-5 text-sky-600 dark:text-sky-200" />}
    badge={(
      <span className={`rounded-pill px-3 py-1 text-[11px] font-semibold ${status.className}`}>
        {status.label}
      </span>
    )}
    size="lg"
    managed
    className="bg-background shadow-[0_28px_90px_rgb(0_0_0/0.24)] backdrop-blur-2xl dark:bg-background"
  >
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 pt-1 md:p-6 md:pt-2">
        <div className="grid gap-3 md:grid-cols-[220px_minmax(0,1fr)]">
          <section className="rounded-card bg-muted/22 p-4 shadow-[0_18px_54px_rgb(0_0_0/0.10)] md:p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-pill bg-sky-500/14 text-lg font-semibold text-sky-700 dark:bg-sky-300/18 dark:text-sky-100">
                {getInitials(formData.name)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-foreground">
                  {formData.name || 'New staff'}
                </span>
                <span className="mt-1 block truncate text-xs text-muted-foreground">
                  {formData.specialization || 'Specialty not set'}
                </span>
              </span>
            </div>

            <div className="mt-5 space-y-2">
              <SummaryItem icon={Building2} label="Facility" value={facilityName} />
              <SummaryItem icon={IdCard} label="License" value={formData.license_number || 'Not set'} />
              <SummaryItem icon={Clock} label="Experience" value={formData.experience ? `${formData.experience} years` : 'Not set'} />
            </div>

            {!canManageStaff && !isView && (
              <div className="mt-4 rounded-inner bg-muted/30 p-3 text-xs font-medium text-muted-foreground">
                This role can view staff but cannot change records.
              </div>
            )}
          </section>

          <section className="rounded-card bg-background/58 p-4 shadow-[0_18px_54px_rgb(0_0_0/0.10)] dark:bg-white/[0.045] md:p-5">
            {isView ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <ReadOnlyItem icon={UserRound} label="Name" value={formData.name} />
                <ReadOnlyItem icon={Award} label="Specialty" value={formData.specialization} />
                <ReadOnlyItem icon={Mail} label="Email" value={formData.email} />
                <ReadOnlyItem icon={Phone} label="Phone" value={formData.phone} />
                <ReadOnlyItem icon={Building2} label="Facility" value={facilityName} />
                <ReadOnlyItem icon={CheckCircle2} label="Status" value={status.label} />
                <ReadOnlyItem icon={IdCard} label="License" value={formData.license_number} />
                <ReadOnlyItem icon={Layers} label="Department" value={formData.department} />
                <ReadOnlyItem icon={Banknote} label="Consultation fee" value={formData.consultation_fee} />
                <ReadOnlyItem icon={FileText} label="Notes" value={formData.about} wide />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {isProfileLinked ? (
                  <ReadOnlyItem
                    icon={UserRound}
                    label="Full name"
                    value={formData.name}
                    hint="Synced from the linked account"
                  />
                ) : (
                  <Field label="Full name" htmlFor="doctor-full-name">
                    <input
                      id="doctor-full-name"
                      value={formData.name}
                      onChange={(event) => updateField('name', event.target.value)}
                      required
                      placeholder="Name"
                      className={fieldClassName}
                    />
                  </Field>
                )}

                <Field label="Specialty" htmlFor="doctor-specialty">
                  <input
                    id="doctor-specialty"
                    value={formData.specialization}
                    onChange={(event) => updateField('specialization', event.target.value)}
                    required
                    placeholder="Primary care"
                    className={fieldClassName}
                  />
                </Field>

                {isProfileLinked ? (
                  <ReadOnlyItem
                    icon={Mail}
                    label="Email"
                    value={formData.email}
                    hint="Synced from the linked account"
                  />
                ) : (
                  <Field label="Email" htmlFor="doctor-email">
                    <input
                      id="doctor-email"
                      type="email"
                      value={formData.email}
                      onChange={(event) => updateField('email', event.target.value)}
                      required
                      placeholder="name@example.com"
                      className={fieldClassName}
                    />
                  </Field>
                )}

                {isProfileLinked ? (
                  <ReadOnlyItem
                    icon={Phone}
                    label="Phone"
                    value={formData.phone}
                    hint="Synced from the linked account"
                  />
                ) : (
                  <Field label="Phone" htmlFor="doctor-phone">
                    <input
                      id="doctor-phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(event) => updateField('phone', event.target.value)}
                      placeholder="Phone"
                      className={fieldClassName}
                    />
                  </Field>
                )}

                {isCreate ? (
                <Field label="Facility" htmlFor="doctor-facility">
                  <StaffFacilityPicker
                    value={selectedFacilityIsInScope ? formData.hospital_id : ''}
                    choices={[
                      ...facilities,
                      ...(isAdminRole && formData.hospital_id && !facilities.some((facility) => facility.id === formData.hospital_id)
                        ? [{ id: formData.hospital_id, name: facilityName }] : []),
                    ]}
                    disabled={loadingFacilities || Boolean(facilityError) || !canManageStaff}
                    loading={loadingFacilities}
                    onChange={(value) => updateField('hospital_id', value)}
                  />
                  {facilitiesPartial && (
                    <p className="text-xs text-muted-foreground">Search the loaded facilities. Results may be partial.</p>
                  )}
                  {facilityError && (
                    <span className="mt-2 block text-xs font-medium text-amber-700 dark:text-amber-100">
                      {facilityError}
                    </span>
                  )}
                  {facilityOutOfScope && (
                    <span className="mt-2 block text-xs font-medium text-amber-700 dark:text-amber-100" role="alert">
                      This facility is outside your organization. Select an authorized facility before saving.
                    </span>
                  )}
                </Field>
                ) : (
                  <ReadOnlyItem icon={Building2} label="Facility" value={facilityName} hint="Reassignment requires a separate authorized workflow" />
                )}

                <ReadOnlyItem
                  icon={CheckCircle2}
                  label="Status"
                  value={status.label}
                  hint={isCreate
                    ? 'New staff starts available for assignment'
                    : 'Managed by the authorized availability workflow'}
                />

                <Field label="License" htmlFor="doctor-license">
                  <input
                    id="doctor-license"
                    value={formData.license_number}
                    onChange={(event) => updateField('license_number', event.target.value)}
                    placeholder="License"
                    className={fieldClassName}
                  />
                </Field>

                <Field label="Experience" htmlFor="doctor-experience">
                  <input
                    id="doctor-experience"
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    style={{ colorScheme: 'inherit' }}
                    value={formData.experience}
                    onChange={(event) => updateField('experience', event.target.value)}
                    placeholder="Years"
                    className={fieldClassName}
                  />
                </Field>

                {/* Display-only (ADOPT-43): department is service-writable but has
                    no console input; buildStaffPayload omits it entirely, so saves
                    never touch the stored value. */}
                <ReadOnlyItem
                  icon={Layers}
                  label="Department"
                  value={formData.department}
                  hint="Read-only in this form"
                />

                {/* Display-only: the stored fee round-trips through the payload
                    unchanged; an editable input here would be a new write surface. */}
                <ReadOnlyItem
                  icon={Banknote}
                  label="Consultation fee"
                  value={formData.consultation_fee}
                  hint="Read-only in this form"
                />

                <Field label="Notes" htmlFor="doctor-notes" wide>
                  <textarea
                    id="doctor-notes"
                    value={formData.about}
                    onChange={(event) => updateField('about', event.target.value)}
                    placeholder="Short note"
                    className={`${fieldClassName} min-h-[96px] resize-none py-3`}
                  />
                </Field>
              </div>
            )}
          </section>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-3 bg-background/62 p-4 shadow-[0_-18px_54px_rgb(0_0_0/0.08)] backdrop-blur-xl md:p-5">
        <Button
          type="button"
          variant="ghost"
          onClick={() => closeModal(false)}
          disabled={saving}
          className="h-11 rounded-button px-6 font-semibold transition-transform active:scale-[0.98]"
        >
          {isView ? 'Close' : 'Cancel'}
        </Button>

        {!isView && (
          <Button
            type="submit"
            disabled={saving || !canManageStaff || facilityOutOfScope}
            className="h-11 rounded-button bg-sky-600 px-7 font-semibold text-white shadow-[0_16px_36px_rgb(14_165_233/0.28)] transition-transform hover:bg-sky-500 active:scale-[0.98] disabled:opacity-60"
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {saving ? 'Saving' : isCreate ? 'Add staff' : 'Save changes'}
          </Button>
        )}
      </div>
    </form>
  </ModalShell>
);

// Filter only the already-authorized facility options; selection preserves the
// UUID used by the existing write receiver, never the typed search string.
export const StaffFacilityPicker = ({ value, choices, loading, disabled, onChange }) => {
  const [open, setOpen] = useState(false);
  const selected = choices.find((facility) => facility.id === value);
  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          id="doctor-facility"
          type="button"
          aria-label="Facility"
          aria-expanded={open}
          aria-haspopup="dialog"
          disabled={disabled}
          className={`${fieldClassName} flex items-center justify-between gap-2 text-left`}
        >
          <span className="min-w-0 truncate">{loading ? 'Loading facilities' : selected?.name || 'Select facility'}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={12}
        aria-label="Choose facility"
        className="z-[450] w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-24px)] max-h-[var(--radix-popover-content-available-height)] overflow-hidden bg-popover p-1"
      >
        <Command>
          <CommandInput aria-label="Search facilities" placeholder="Search by facility name" />
          <CommandList className="max-h-[min(16rem,calc(var(--radix-popover-content-available-height)-3.5rem))]">
            <CommandEmpty>No matching facilities.</CommandEmpty>
            <CommandGroup>
              {choices.map((facility) => (
                <CommandItem
                  key={facility.id}
                  value={facility.id}
                  keywords={[facility.name || 'Unnamed facility']}
                  onSelect={() => { onChange(facility.id); setOpen(false); }}
                  className="min-h-10"
                >
                  <span className="min-w-0 break-words flex-1">{facility.name || 'Unnamed facility'}</span>
                  {value === facility.id && <Check aria-label="Current facility" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

const Field = ({ label, htmlFor, children, wide = false }) => (
  <div className={`space-y-2 ${wide ? 'sm:col-span-2' : ''}`}>
    <Label htmlFor={htmlFor} className="ml-1 text-[11px] font-semibold text-muted-foreground">
      {label}
    </Label>
    {children}
  </div>
);

const SummaryItem = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-3 rounded-inner bg-background/48 p-3 dark:bg-white/[0.045]">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-icon bg-muted/28 text-muted-foreground">
      <Icon className="h-4 w-4" />
    </span>
    <span className="min-w-0">
      <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </span>
      <span className="mt-1 block truncate text-sm font-semibold text-foreground">
        {value || 'Not set'}
      </span>
    </span>
  </div>
);

const ReadOnlyItem = ({ icon: Icon, label, value, hint, wide = false }) => (
  <div className={`rounded-inner bg-muted/22 p-4 shadow-[0_12px_34px_rgb(0_0_0/0.07)] ${wide ? 'sm:col-span-2' : ''}`}>
    <div className="flex items-center gap-2 text-muted-foreground">
      <Icon className="h-4 w-4" />
      <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">
        {label}
      </span>
    </div>
    <p className="mt-2 text-sm font-semibold text-foreground">
      {value || 'Not set'}
    </p>
    {hint && (
      <p className="mt-1 text-xs text-muted-foreground">
        {hint}
      </p>
    )}
  </div>
);

export default DoctorModalView;
