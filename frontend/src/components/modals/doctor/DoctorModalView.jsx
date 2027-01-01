import React, { useEffect, useState } from 'react';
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
  UserRound,
} from 'lucide-react';

import { staffSpecialtyChoices, staffSpecialtyIdentity } from '../../../constants/staffSpecialtyIdentity';
import { ROW_IDENTITY_TONES } from '../../mobile/canon/GroupedList';
import { CopilotActionButton } from '../../../features/copilot';
import { createStaffRecordRequest } from '../../../features/copilot/staffApprovalEvidence';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Textarea } from '../../ui/textarea';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { WorkflowHeading, WorkflowGroup, WorkflowRow, WorkflowPrimary, WorkflowProgress, WorkflowField, workflowFieldControlClass } from '../hospital/HospitalWorkflowLayout';
import { Popover, PopoverContent, PopoverTrigger } from '../../ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../../ui/command';
import { ProfileIdentityHero } from '../../ui/ProfileIdentityHero';
import { getStaffProjection,formatJoinedDate,getInitials } from '../../pages/doctors/staffPageModel';

const fieldClassName = workflowFieldControlClass;

export const DoctorModalView = ({
  canManageStaff,
  canChangeAvailability, changeAvailability,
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
  title,
  updateField, editingField, setEditingField, doctor, onSchedule, embedded, specialtyRows,
}) => {
  const [detailGroup,setDetailGroup]=useState(null);
  const [createStep,setCreateStep]=useState(1);
  const [selectedAvailability,setSelectedAvailability]=useState(null);
  useEffect(()=>{setDetailGroup(null);setCreateStep(1);setSelectedAvailability(null);},[isOpen,doctor?.id]);
  const editable = (name) => canManageStaff && !facilityOutOfScope && !(isProfileLinked && ['name','email','phone'].includes(name));
  const fieldProps = (name) => editable(name) ? {onClick:()=>setEditingField(name)} : {};
  const requiredFields=['name','specialization','email','hospital_id'];
  const show = name => isCreate ? (createStep===1 ? requiredFields.includes(name) : createStep===2 && !requiredFields.includes(name)) : editingField===name;
  const canAdvance=canManageStaff&&!saving&&!facilityOutOfScope&&!loadingFacilities&&!facilityError&&Boolean(formData.hospital_id&&formData.name?.trim()&&formData.specialization?.trim()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(formData.email).trim()));
  const validExperience=formData.experience===''||(Number.isInteger(Number(formData.experience))&&Number(formData.experience)>=0);
  const submit=event=>{
    if(isCreate&&createStep<3){event.preventDefault();if(createStep===1?canAdvance:validExperience)setCreateStep(step=>step+1);return;}
    return handleSubmit(event);
  };
  const heading=isCreate?['Add doctor','Additional details','Review new doctor'][createStep-1]:isView?({contact:'Contact and identity',professional:'Professional details',activity:'Activity',details:'View details',availability:'Availability'}[detailGroup]||'Doctor details'):`Edit ${({name:'name',specialization:'specialty',email:'email',phone:'phone',license_number:'license',experience:'experience',about:'notes'})[editingField]||'staff'}`;
  const back=isCreate?(createStep>1?()=>setCreateStep(step=>step-1):undefined):!isView?()=>setEditingField(null):detailGroup?()=>setDetailGroup(['details','availability'].includes(detailGroup)?null:'details'):undefined;
  const projection = doctor ? getStaffProjection(doctor) : null;
  const workflow = <form onSubmit={submit} className="min-w-0 space-y-3" data-staff-workflow-stage={isCreate?'create-'+createStep:isView?detailGroup||'summary':'edit'}>
      <WorkflowHeading title={heading} onBack={back} backDisabled={saving}/>
      {isCreate&&<WorkflowProgress step={createStep} total={3}/>}
      {isView ? <>
        {!detailGroup&&<>
        <ProfileIdentityHero centered name={formData.name || 'Doctor'} avatar={projection?.avatar} initials={getInitials(formData.name)} eyebrow={formData.specialization || undefined} statusPill={status}/>
        <WorkflowGroup iconRows family="record">
          <WorkflowRow icon={Building2} label="Facility" detail={facilityName} valueOnRight/>
        </WorkflowGroup>
        <WorkflowGroup iconRows family="navigation"><WorkflowRow icon={FileText} label="View details" onClick={()=>setDetailGroup('details')}/></WorkflowGroup>
        {canManageStaff && isProfileLinked && <WorkflowGroup family="field">
          <WorkflowRow icon={Clock} label="Availability" detail={status.label} valueOnRight {...(canChangeAvailability ? {onClick:()=>{setSelectedAvailability(null);setDetailGroup('availability');}} : {})}/>
        </WorkflowGroup>}
        {onSchedule && <WorkflowGroup family="field"><WorkflowRow icon={CalendarClock} label="Schedule" onClick={()=>{closeModal(false);onSchedule(doctor);}}/></WorkflowGroup>}
        <CopilotActionButton label="Explain staff status" request={createStaffRecordRequest({status:status.label,canManage:canManageStaff&&!facilityOutOfScope,canSchedule:!!onSchedule})} onBeforeOpen={embedded?undefined:()=>closeModal(false)}/>
        {!canManageStaff&&<p className="text-xs text-muted-foreground px-2">You can view staff, but not edit them.</p>}
        </>}
        {detailGroup==='availability'&&<>
          <p className="px-2 text-sm text-muted-foreground">Shifts set hours; availability controls readiness. Resolve active care and booked visits before going off duty.</p>
          <WorkflowGroup family="field">
            {[['available','Available'],['on_call','On call'],['off_duty','Off duty']].map(([value,label])=>(
              <WorkflowRow key={value} icon={selectedAvailability===value?CheckCircle2:Clock} label={label}
                detail={selectedAvailability===value?'Selected':doctor?.status===value?'Current':undefined} valueOnRight directAction
                onClick={()=>{if(!saving)setSelectedAvailability(value);}}/>
            ))}
          </WorkflowGroup>
          <WorkflowPrimary type="button" disabled={saving||!selectedAvailability||!canChangeAvailability}
            onClick={async()=>{if(await changeAvailability(selectedAvailability)){setDetailGroup(null);setSelectedAvailability(null);}}}>
            {saving?'Saving':'Save availability'}
          </WorkflowPrimary>
        </>}
        {detailGroup==='details'&&<>
        <WorkflowGroup iconRows family="field">
          <WorkflowRow icon={UserRound} label="Full name" detail={formData.name||'Not set'} valueOnRight {...fieldProps('name')}/>
          <WorkflowRow {...staffSpecialtyIdentity(formData.specialization)} label="Specialty" detail={formData.specialization||'Not set'} valueOnRight {...fieldProps('specialization')}/>
          <WorkflowRow icon={Building2} label="Facility" detail={facilityName} valueOnRight/>
        </WorkflowGroup>
        <WorkflowGroup iconRows family="field">
          <WorkflowRow icon={Mail} label="Contact and identity" onClick={()=>setDetailGroup('contact')}/>
          <WorkflowRow icon={Award} label="Professional details" onClick={()=>setDetailGroup('professional')}/>
          <WorkflowRow icon={Clock} label="Activity" onClick={()=>setDetailGroup('activity')}/>
        </WorkflowGroup>
        </>}
        {detailGroup==='contact'&&<>
          {isProfileLinked&&<p className="px-2 text-xs text-muted-foreground">Synced from the linked account. Name, email and phone are read-only here.</p>}
          <WorkflowGroup iconRows family="field">
          <WorkflowRow icon={Mail} label="Email" detail={formData.email||'Not set'} valueOnRight {...fieldProps('email')}/>
          <WorkflowRow icon={Phone} label="Phone" detail={formData.phone||'Not set'} valueOnRight {...fieldProps('phone')}/>
          {doctor?.id&&<WorkflowRow icon={IdCard} label="Doctor ID" detail={doctor.id} copyValue={doctor.id}/>}
        </WorkflowGroup></>}
        {detailGroup==='professional'&&<WorkflowGroup iconRows family="field">
          <WorkflowRow icon={IdCard} label="License" detail={formData.license_number||'Not set'} valueOnRight {...fieldProps('license_number')}/>
          <WorkflowRow icon={Clock} label="Experience" detail={formData.experience!==''?`${formData.experience} years`:'Not set'} valueOnRight {...fieldProps('experience')}/>
          <WorkflowRow icon={Layers} label="Department" detail={formData.department||'Not set'} valueOnRight/>
          <WorkflowRow icon={Banknote} label="Consultation fee" detail={formData.consultation_fee||'Not set'} valueOnRight/>
          <WorkflowRow icon={FileText} label="Notes" detail={formData.about||'Not set'} {...fieldProps('about')}/>
        </WorkflowGroup>}
        {detailGroup==='activity'&&projection && <WorkflowGroup iconRows family="field">
          <WorkflowRow icon={Clock} label="Joined" detail={formatJoinedDate(projection.joined)} valueOnRight metaValue/>
          {projection.updatedAgo&&<WorkflowRow icon={Clock} label="Updated" detail={projection.updatedAgo} valueOnRight metaValue/>}
          {projection.caseCount!=null&&<WorkflowRow icon={UserRound} label="Active cases" detail={String(projection.caseCount)} valueOnRight/>}
          {projection.caseload&&<WorkflowRow icon={UserRound} label="Caseload / capacity" detail={projection.caseload} valueOnRight/>}
          {projection.ratingChip&&<WorkflowRow icon={Award} label="Rating" detail={projection.ratingChip} valueOnRight/>}
        </WorkflowGroup>}
      </> : isCreate&&createStep===3 ? (
        <section aria-label="Review new doctor" className="space-y-3">
          <WorkflowGroup iconRows family="field">
            <WorkflowRow icon={UserRound} label="Full name" detail={formData.name} valueOnRight/>
            <WorkflowRow {...staffSpecialtyIdentity(formData.specialization)} label="Specialty" detail={formData.specialization} valueOnRight/>
            <WorkflowRow icon={Building2} label="Facility" detail={facilityName} valueOnRight/>
            <WorkflowRow icon={Mail} label="Email" detail={formData.email} valueOnRight/>
          </WorkflowGroup>
          <WorkflowGroup iconRows family="field">
            {formData.phone&&<WorkflowRow icon={Phone} label="Phone" detail={formData.phone} valueOnRight/>}
            {formData.license_number&&<WorkflowRow icon={IdCard} label="License" detail={formData.license_number} valueOnRight/>}
            {formData.experience!==''&&<WorkflowRow icon={Clock} label="Experience" detail={formData.experience+' years'} valueOnRight/>}
            {formData.about&&<WorkflowRow icon={FileText} label="Notes" detail={formData.about}/>}
            <WorkflowRow icon={CheckCircle2} label="Status" detail={status.label} valueOnRight/>
          </WorkflowGroup>
          <p className="px-2 text-xs text-muted-foreground">Roster only. No account or access granted.</p>
        </section>
      ) : (
              <div className="grid gap-3">
                {!isProfileLinked && (
                  <Field visible={show('name')} label="Full name" htmlFor="doctor-full-name">
                    <Input
                      id="doctor-full-name"
                      autoFocus={isCreate?createStep===1:editingField==='name'}
                      value={formData.name}
                      onChange={(event) => updateField('name', event.target.value)}
                      required
                      placeholder="Name"
                      className={`${fieldClassName} w-full min-w-0 text-base md:text-sm`}
                    />
                  </Field>
                )}

                <Field visible={show('specialization')} label="Specialty" htmlFor="doctor-specialty">
                  <StaffSpecialtyPicker value={formData.specialization} original={doctor?.specialization} rows={specialtyRows} disabled={saving} onChange={value=>updateField('specialization',value)} openOnEntry={!isCreate&&editingField==='specialization'}/>
                </Field>

                {!isProfileLinked && (
                  <Field visible={show('email')} label="Email" htmlFor="doctor-email">
                    <Input
                      id="doctor-email"
                      autoFocus={!isCreate&&editingField==='email'}
                      type="email"
                      value={formData.email}
                      onChange={(event) => updateField('email', event.target.value)}
                      required
                      placeholder="name@example.com"
                      className={`${fieldClassName} w-full min-w-0 text-base md:text-sm`}
                    />
                  </Field>
                )}

                {!isProfileLinked && (
                  <Field visible={show('phone')} label="Phone" htmlFor="doctor-phone">
                    <Input
                      id="doctor-phone"
                      autoFocus={isCreate?createStep===2:editingField==='phone'}
                      type="tel"
                      value={formData.phone}
                      onChange={(event) => updateField('phone', event.target.value)}
                      placeholder="Phone"
                      className={`${fieldClassName} w-full min-w-0 text-base md:text-sm`}
                    />
                  </Field>
                )}

                {isCreate && (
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
                )}


                <Field visible={show('license_number')} label="License" htmlFor="doctor-license">
                  <Input
                    id="doctor-license"
                    autoFocus={isCreate?createStep===2&&isProfileLinked:editingField==='license_number'}
                    value={formData.license_number}
                    onChange={(event) => updateField('license_number', event.target.value)}
                    placeholder="License"
                    className={`${fieldClassName} w-full min-w-0 text-base md:text-sm`}
                  />
                </Field>

                <Field visible={show('experience')} label="Experience" htmlFor="doctor-experience">
                  <Input
                    id="doctor-experience"
                    autoFocus={!isCreate&&editingField==='experience'}
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    style={{ colorScheme: 'inherit' }}
                    value={formData.experience}
                    onChange={(event) => updateField('experience', event.target.value)}
                    placeholder="Years"
                    className={`${fieldClassName} w-full min-w-0 text-base md:text-sm`}
                  />
                </Field>

                <Field visible={show('about')} label="Notes" htmlFor="doctor-notes">
                  <Textarea
                    id="doctor-notes"
                    autoFocus={!isCreate&&editingField==='about'}
                    value={formData.about}
                    onChange={(event) => updateField('about', event.target.value)}
                    placeholder="Short note"
                    className={`${fieldClassName} w-full min-w-0 min-h-[96px] resize-none py-3 text-base md:text-sm`}
                  />
                </Field>
              </div>
      )}
      {!isView && <WorkflowPrimary type="submit" disabled={saving||!canManageStaff||facilityOutOfScope||(isCreate&&(createStep===1?!canAdvance:createStep===2?!validExperience:!canAdvance||!validExperience))}>
          {saving?<Loader2 className="mr-2 h-4 w-4 animate-spin"/>:null}{saving?'Saving':isCreate?createStep<3?'Continue':'Add doctor':'Save changes'}
        </WorkflowPrimary>}
      </form>;
  if (embedded) return workflow;
  return <MobileDetailSheet isOpen={isOpen} onClose={()=>closeModal(false)} title={isCreate?'Add doctor':title} workflowActive mobileStack={isCreate} workflowCloseDisabled={saving} onWorkflowClose={()=>closeModal(false)} workflow={workflow}/>;
};

// Filter only the already-authorized facility options; selection preserves the
// UUID used by the existing write receiver, never the typed search string.
export const StaffSpecialtyPicker = ({value,original,rows,disabled,onChange,openOnEntry=false}) => {
  const [open,setOpen]=useState(openOnEntry);
  const options=staffSpecialtyChoices(original,rows);
  const current=staffSpecialtyIdentity(value);
  const CurrentIcon=current.icon;
  return <Popover open={open} onOpenChange={setOpen} modal>
    <PopoverTrigger asChild><button id="doctor-specialty" type="button" aria-label="Specialty" aria-expanded={open} aria-haspopup="dialog" disabled={disabled} className={`${fieldClassName} flex w-full items-center gap-2 text-left`}>
      {value&&<span className={`h-8 w-8 rounded-pill flex items-center justify-center shrink-0 ${ROW_IDENTITY_TONES[current.tone]}`}><CurrentIcon className="h-4 w-4" aria-hidden="true"/></span>}
      <span className="flex-1 min-w-0 truncate">{value||'Select specialty'}</span><ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground"/>
    </button></PopoverTrigger>
    <PopoverContent align="start" collisionPadding={12} aria-label="Choose specialty" className="z-[450] w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-24px)] max-h-[var(--radix-popover-content-available-height)] overflow-hidden bg-popover p-1">
      <Command><CommandInput aria-label="Search specialties" placeholder="Search specialties" className="text-base md:text-sm"/><CommandList className="max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-3.5rem))]">
        <CommandEmpty>No matching specialty.</CommandEmpty><CommandGroup>{options.map(option=>{const Icon=option.icon;return <CommandItem key={option.value} value={option.value} onSelect={()=>{onChange(option.value);setOpen(false)}} className="min-h-11 gap-2"><span className={`h-8 w-8 shrink-0 flex items-center justify-center rounded-pill ${ROW_IDENTITY_TONES[option.tone]}`}><Icon className="h-4 w-4" aria-hidden="true"/></span><span className="flex-1 min-w-0 break-words">{option.label}</span>{value===option.value&&<Check aria-label="Current specialty"/>}</CommandItem>})}</CommandGroup>
      </CommandList></Command>
    </PopoverContent>
  </Popover>;
};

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

const Field = ({ visible=true, label, htmlFor, children }) => visible ? (
  <WorkflowField label={label} htmlFor={htmlFor}>{children}</WorkflowField>
):null;

export default DoctorModalView;
