import React, { useState } from 'react';
import {
  Award, CalendarClock,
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

import { CopilotActionButton } from '../../../features/copilot';
import { createStaffRecordRequest } from '../../../features/copilot/staffApprovalEvidence';
import { Button } from '../../ui/button';
import { Label } from '../../ui/label';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { WorkflowHeading, WorkflowGroup, WorkflowRow, WorkflowPrimary, workflowFieldControlClass } from '../hospital/HospitalWorkflowLayout';
import { Popover, PopoverContent, PopoverTrigger } from '../../ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../../ui/command';
import { getStaffProjection,formatJoinedDate } from '../../pages/doctors/staffPageModel';

const fieldClassName = workflowFieldControlClass;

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
  updateField, editingField, setEditingField, doctor, onSchedule, embedded,
}) => {
  const editable = (name) => canManageStaff && !facilityOutOfScope && !(isProfileLinked && ['name','email','phone'].includes(name));
  const fieldProps = (name) => editable(name) ? {onClick:()=>setEditingField(name)} : {};
  const show = (name) => isCreate || editingField===name;
  const projection = doctor ? getStaffProjection(doctor) : null;
  const workflow = <form onSubmit={handleSubmit} className="min-w-0 space-y-3">
      <WorkflowHeading title={isCreate?'Add staff':isView?'Staff details':`Edit ${({name:'name',specialization:'specialty',email:'email',phone:'phone',license_number:'license',experience:'experience',about:'notes'})[editingField]||'staff'}`} onBack={!isCreate&&!isView?()=>setEditingField(null):undefined} backDisabled={saving}/>
      {isView ? <>
        <div className="surface-card rounded-card p-4 flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-pill identity-orb bg-sky-500/12 text-sky-700 dark:text-sky-200"><Stethoscope className="h-7 w-7"/></span>
          <div className="min-w-0"><h3 className="text-lg font-semibold text-foreground break-words">{formData.name || 'Staff member'}</h3><p className="text-xs text-muted-foreground">{subtitle}</p><span className={`mt-2 inline-flex rounded-pill px-2 py-1 text-xs font-medium ${status.className}`}>{status.label}</span></div>
        </div>
        <WorkflowGroup iconRows family="field">
          <WorkflowRow icon={UserRound} label="Full name" detail={formData.name||'Not set'} valueOnRight {...fieldProps('name')}/>
          <WorkflowRow icon={Award} label="Specialty" detail={formData.specialization||'Not set'} valueOnRight {...fieldProps('specialization')}/>
          <WorkflowRow icon={Building2} label="Facility" detail={facilityName} valueOnRight/>
          <WorkflowRow icon={CheckCircle2} label="Status" detail={status.label} valueOnRight/>
        </WorkflowGroup>
        <WorkflowGroup iconRows family="field">
          <WorkflowRow icon={Mail} label="Email" detail={formData.email||'Not set'} valueOnRight {...fieldProps('email')}/>
          <WorkflowRow icon={Phone} label="Phone" detail={formData.phone||'Not set'} valueOnRight {...fieldProps('phone')}/>
          <WorkflowRow icon={IdCard} label="License" detail={formData.license_number||'Not set'} valueOnRight {...fieldProps('license_number')}/>
          <WorkflowRow icon={Clock} label="Experience" detail={formData.experience!==''?`${formData.experience} years`:'Not set'} valueOnRight {...fieldProps('experience')}/>
          <WorkflowRow icon={Layers} label="Department" detail={formData.department||'Not set'} valueOnRight/>
          <WorkflowRow icon={Banknote} label="Consultation fee" detail={formData.consultation_fee||'Not set'} valueOnRight/>
          <WorkflowRow icon={FileText} label="Notes" detail={formData.about||'Not set'} {...fieldProps('about')}/>
          {doctor?.id&&<WorkflowRow icon={IdCard} label="Staff ID" detail={doctor.id} copyValue={doctor.id}/>}
        </WorkflowGroup>
        {projection && <WorkflowGroup iconRows family="field">
          <WorkflowRow icon={Clock} label="Joined" detail={formatJoinedDate(projection.joined)} valueOnRight metaValue/>
          {projection.updatedAgo&&<WorkflowRow icon={Clock} label="Updated" detail={projection.updatedAgo} valueOnRight metaValue/>}
          {projection.caseload&&<WorkflowRow icon={UserRound} label="Caseload" detail={projection.caseload} valueOnRight/>}
          {projection.ratingChip&&<WorkflowRow icon={Award} label="Rating" detail={projection.ratingChip} valueOnRight/>}
        </WorkflowGroup>}
        <CopilotActionButton label="Explain staff status" request={createStaffRecordRequest({status:status.label,canManage:canManageStaff&&!facilityOutOfScope,canSchedule:!!onSchedule})} onBeforeOpen={embedded?undefined:()=>closeModal(false)}/>
        {onSchedule && <WorkflowGroup family="action"><WorkflowRow icon={CalendarClock} label="Schedule" directAction onClick={()=>{closeModal(false);onSchedule(doctor);}}/></WorkflowGroup>}
        {!canManageStaff&&<p className="text-xs text-muted-foreground px-2">This role can view staff but cannot change records.</p>}
      </>      : (
              <div className="surface-card rounded-card p-4 grid gap-4">
                {isProfileLinked ? (
                  <ReadOnlyItem visible={isCreate}
                    icon={UserRound}
                    label="Full name"
                    value={formData.name}
                    hint="Synced from the linked account"
                  />
                ) : (
                  <Field visible={show('name')} label="Full name" htmlFor="doctor-full-name">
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

                <Field visible={show('specialization')} label="Specialty" htmlFor="doctor-specialty">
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
                  <ReadOnlyItem visible={isCreate}
                    icon={Mail}
                    label="Email"
                    value={formData.email}
                    hint="Synced from the linked account"
                  />
                ) : (
                  <Field visible={show('email')} label="Email" htmlFor="doctor-email">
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
                  <ReadOnlyItem visible={isCreate}
                    icon={Phone}
                    label="Phone"
                    value={formData.phone}
                    hint="Synced from the linked account"
                  />
                ) : (
                  <Field visible={show('phone')} label="Phone" htmlFor="doctor-phone">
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
                <Field visible={show('hospital_id')} label="Facility" htmlFor="doctor-facility">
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
                  <ReadOnlyItem visible={isCreate} icon={Building2} label="Facility" value={facilityName} hint="Reassignment requires a separate authorized workflow" />
                )}

                <ReadOnlyItem visible={isCreate}
                  icon={CheckCircle2}
                  label="Status"
                  value={status.label}
                  hint={isCreate
                    ? 'New staff starts available for assignment'
                    : 'Managed by the authorized availability workflow'}
                />

                <Field visible={show('license_number')} label="License" htmlFor="doctor-license">
                  <input
                    id="doctor-license"
                    value={formData.license_number}
                    onChange={(event) => updateField('license_number', event.target.value)}
                    placeholder="License"
                    className={fieldClassName}
                  />
                </Field>

                <Field visible={show('experience')} label="Experience" htmlFor="doctor-experience">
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
                <ReadOnlyItem visible={isCreate}
                  icon={Layers}
                  label="Department"
                  value={formData.department}
                  hint="Read-only in this form"
                />

                {/* Display-only: the stored fee round-trips through the payload
                    unchanged; an editable input here would be a new write surface. */}
                <ReadOnlyItem visible={isCreate}
                  icon={Banknote}
                  label="Consultation fee"
                  value={formData.consultation_fee}
                  hint="Read-only in this form"
                />

                <Field visible={show('about')} label="Notes" htmlFor="doctor-notes" wide>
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
      {!isView && <WorkflowPrimary type="submit" disabled={saving||!canManageStaff||facilityOutOfScope}>
          {saving?<Loader2 className="mr-2 h-4 w-4 animate-spin"/>:null}{saving?'Saving':isCreate?'Add staff':'Save changes'}
        </WorkflowPrimary>}
      </form>;
  if (embedded) return workflow;
  return <MobileDetailSheet isOpen={isOpen} onClose={()=>closeModal(false)} title={isCreate?'Add staff':title} workflowActive workflowCloseDisabled={saving} onWorkflowClose={()=>closeModal(false)} workflow={workflow}/>;
};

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

const Field = ({ visible=true, label, htmlFor, children, wide = false }) => visible ? (
  <div className={`space-y-2 ${wide ? 'sm:col-span-2' : ''}`}>
    <Label htmlFor={htmlFor} className="ml-1 text-[11px] font-semibold text-muted-foreground">
      {label}
    </Label>
    {children}
  </div>
):null;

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

const ReadOnlyItem = ({ visible=true, icon: Icon, label, value, hint, wide = false }) => visible ? (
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
):null;

export default DoctorModalView;
