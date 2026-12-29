import { ProgressiveAddress } from '../address/ProgressiveAddress';
import { addressReady, formatAddress } from '../address/addressModel';
import { hospitalStatusIdentity } from '../../constants/hospitalStatusIdentity';
import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hospital, Loader2, ChevronRight, ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { WorkflowInput, WorkflowField } from '../ui/workflow-field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { ModalShell } from '../ui/ModalShell';
import { DetailRailShell,DetailRailActions } from '../console/WorkspaceStage';
import { CopyChip } from '../console/primitives';
import { ConfirmedActionCard } from '../console/ConfirmedActionCard';
import { HospitalOverview } from './hospital/HospitalOverview';
import { useWorkflowSheetNavigation } from '../mobile/canon/WorkflowSheetNavigation';
import { WorkflowHeading } from './hospital/HospitalWorkflowLayout';
import { HospitalPricingSection } from './hospital/HospitalPricingSection';
import { HospitalCapacitySection } from './hospital/HospitalCapacitySection';
import {
  HospitalFacilityDetailsSection,
  HospitalLocationSection,
  HospitalSystemSection,
} from './hospital/HospitalDetailsSections';
import {
  buildHospitalSavePayload,
  buildHospitalMetadataChanges,
  HOSPITAL_METADATA_LABELS,
  HOSPITAL_FIELD_CLASS,
  HOSPITAL_SELECT_CONTENT_CLASS,
  isHospitalEditField,
  buildInitialHospitalForm,
  HOSPITAL_FORM_ID,
  projectHospitalAvailability,
} from './hospital/hospitalModalModel';
import { useHospitalBedData } from './hospital/useHospitalBedData';
export { buildHospitalSavePayload } from './hospital/hospitalModalModel';

const FACILITY_HINTS = {name:'e.g. Northside Hospital', address:'Street address, city', phone:'e.g. +1 555 010 0123', emergency_level:'e.g. Level II', price_range:'Enter price range', specialties:'e.g. Cardiology, pediatrics', features:'e.g. Pharmacy, laboratory'};
const HospitalInlineShell=({isOpen,onClose,hideClose,title,subtitle,icon,badge,footer,children,embeddedTablet})=>isOpen?<DetailRailShell embedded={embeddedTablet} footer={footer||<Button variant="ghost" onClick={onClose} disabled={hideClose} className="h-12 w-full rounded-button text-foreground">Cancel</Button>}>
  <div className="mb-3 flex items-start gap-3">{icon}<div className="min-w-0 flex-1"><h2 className="text-lg font-medium break-words">{title}</h2><div className="text-sm text-muted-foreground">{subtitle}</div>{badge}</div></div>
  {children}
</DetailRailShell>:null;
const HospitalSheetInlineShell=({isOpen,onClose,hideClose,title,subtitle,icon,badge,footer,children,stepBack,stepBackDisabled,scopedField})=>isOpen?<div data-hospital-sheet-edit className="min-w-0">
  {!scopedField&&<div className="mb-3 flex items-start gap-3">{icon}<div className="min-w-0 flex-1"><h2 className="text-lg font-medium break-words">{title}</h2><div className="text-sm text-muted-foreground">{subtitle}</div>{badge}</div></div>}
  {stepBack&&<Button type="button" variant="ghost" onClick={stepBack} disabled={stepBackDisabled} className="mb-2 h-11 gap-1 rounded-button px-0 text-foreground"><ChevronLeft className="h-4 w-4" aria-hidden="true"/>Back</Button>}
  {children}<DetailRailActions>{footer||<Button variant="ghost" onClick={onClose} disabled={hideClose} className="h-12 w-full rounded-button text-foreground">Back</Button>}</DetailRailActions>
</div>:null;

// Create mode stays unavailable until the backend exposes a proved insert
// receiver. This modal therefore owns view and edit behavior only.
export const HospitalModal = ({ isOpen, onClose, hospital, mode, onSave, inline=false, embeddedTablet=false, inlineSheet=false, initialEditStage='choose', initialField=null }) => {
  const sheetNavigation=useWorkflowSheetNavigation();
  const isView = mode === 'view' || Boolean(hospital?.retired_at);
  const navigate = useNavigate();
  const { isAdmin, isOrgAdmin } = useAuth();
  const canManageVerification = Boolean(isAdmin?.());
  const hospitalId = hospital?.id;
  const [formData, setFormData] = useState(() => buildInitialHospitalForm(hospital));
  const [loading, setLoading] = useState(false);
  const allowedInitial=['details','location'].includes(initialEditStage)||(initialEditStage==='system'&&canManageVerification)?initialEditStage:'choose';
  const field = isHospitalEditField(initialEditStage,initialField,canManageVerification) ? initialField : null;
  const initialStage=field?'field':allowedInitial;
  const [addressDraft, setAddressDraft] = useState(null);
  const addressIncomplete = addressDraft && !addressReady(addressDraft);
  const [editStage,setEditStage] = useState(initialStage);
  const [editOrigin,setEditOrigin] = useState('details');
  const [unconfirmed,setUnconfirmed] = useState(false);
  const [reviewError,setReviewError] = useState('');
  const baseline = useRef(buildInitialHospitalForm(hospital));
  const saveLock = useRef(false);
  const [showImage, setShowImage] = useState(false);
  const [section, setSection] = useState('overview');
  const [priceSaving, setPriceSaving] = useState(false);
  const [priceEditing, setPriceEditing] = useState(false);
  const canManageHospital = !hospital?.retired_at && Boolean(isAdmin?.() || isOrgAdmin?.());
  const {
    activeReservations,
    loadBedData,
    loadingReservations,
    reservationError,
  } = useHospitalBedData({ hospitalId, isOpen, isView: isView && section === 'beds' });

  useEffect(() => {
    const next = buildInitialHospitalForm(hospital);
    baseline.current = next; setAddressDraft(null);
    setFormData(next); setEditStage(initialStage); setUnconfirmed(false); setReviewError('');
    // Preserve an in-progress draft when a same-record refresh changes the object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitalId, mode, isOpen, initialStage, field]);
  useEffect(() => { if (isView) setFormData(buildInitialHospitalForm(hospital)); }, [hospital,isView]);

  const availability = projectHospitalAvailability(formData);
  useEffect(() => { setSection('overview'); setPriceEditing(false); }, [hospitalId, isOpen, mode]);
  const openFleet = () => {
    if (!hospitalId || !canManageHospital) return;
    onClose();
    navigate('/ambulances', {state:{hospitalId}});
  };


  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    const numericFields = new Set([
      'rating',
      'available_beds',
      'icu_beds_available',
      'total_beds',
      'ambulances_count',
      'emergency_wait_time_minutes',
      'latitude',
      'longitude',
    ]);
    setFormData((current) => ({
      ...current,
      [name]: type === 'checkbox'
        ? checked
        : numericFields.has(name)
          ? (value === '' ? 0 : Number(value))
          : value,
    }));
  };

  const addressFields = <ProgressiveAddress prefix="metadata" original={baseline.current?.address}
    value={addressDraft || {}} disabled={loading || editStage === 'review'}
    onChange={next => {
      setAddressDraft(next);
      setFormData(current => ({...current, address: addressReady(next) ? formatAddress(next) : baseline.current.address}));
    }} />;
  const proposedChanges = buildHospitalMetadataChanges(baseline.current, formData, canManageVerification);
  const changes = field ? Object.fromEntries(Object.entries(proposedChanges).filter(([key])=>key===field)) : proposedChanges;
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (addressIncomplete || isView || !canManageHospital || saveLock.current || unconfirmed || editStage==='confirmed') return;
    setReviewError('');
    if (!Object.keys(changes).length) { setReviewError('No changes to save.'); return; }
    if (('name' in changes && !changes.name) || ('address' in changes && !changes.address)) {
      setReviewError('Hospital name and address cannot be empty.'); return;
    }
    if (editStage !== 'review') { setEditOrigin(editStage); setEditStage('review'); return; }
    const latest = buildInitialHospitalForm(hospital);
    if (Object.keys(changes).some(key => JSON.stringify(latest[key])!==JSON.stringify(baseline.current[key]))) {
      setReviewError('This facility changed. Close and review its latest details before saving.'); setUnconfirmed(true); return;
    }
    if (!onSave) {
      console.error('HospitalModal: onSave prop is required but was not provided');
      toast.error('Changes could not be saved. Reload the page and try again.');
      return;
    }
    saveLock.current = true;
    setLoading(true);

    try {
      const accepted = await onSave(buildHospitalSavePayload(changes, canManageVerification));
      if (accepted === false) throw new Error('Update could not be confirmed');
      if(field) setEditStage('confirmed');
      else onClose();
    } catch (error) {
      console.error('Error saving hospital:', error);
      setUnconfirmed(true); setReviewError('The change could not be confirmed. Close and check the facility before trying again.');
    } finally {
      saveLock.current = false; setLoading(false);
    }
  };

  const stepBack = () => {
    if (isView) return section !== 'overview' ? setSection('overview') : onClose();
    if (unconfirmed) return onClose();
    if (editStage === 'review') return setEditStage(editOrigin);
    if (allowedInitial !== 'choose') return onClose();
    // Incomplete edits already project the baseline address into formData.
    if (editStage === 'location' && addressIncomplete) setAddressDraft(null);
    setEditStage('choose');
  };
  const sheetFieldStep=inlineSheet&&!isView&&field&&['field','review'].includes(editStage)&&!unconfirmed;
  const Shell=inlineSheet?HospitalSheetInlineShell:inline?HospitalInlineShell:ModalShell;
  return (
    <Shell
      embeddedTablet={embeddedTablet}
      scopedField={Boolean(field&&inlineSheet)}
      stepBack={sheetFieldStep&&!sheetNavigation?stepBack:undefined}
      stepBackDisabled={loading||priceSaving}
      isOpen={isOpen}
      onClose={() => { if (!loading && !priceSaving) onClose(); }}
      hideClose={loading || priceSaving}
      title={formData.name || 'Facility record'}
      subtitle={hospital?.display_id ? (
        <span className="inline-flex min-w-0 items-center gap-1">
          {formData.type && <span className="truncate">{formData.type}</span>}
          {formData.type && <span aria-hidden="true">&middot;</span>}
          <span className="truncate font-mono text-[11px] font-medium tracking-wide" title={hospital.display_id}>
            {hospital.display_id}
          </span>
          <CopyChip value={hospital.display_id} label="Copy record ID" />
        </span>
      ) : formData.type}
      icon={<Hospital className="h-5 w-5 text-blue-500 md:h-6 md:w-6" />}
      badge={(
        <Badge className={`rounded-pill px-3 py-0.5 text-xs font-semibold uppercase tracking-wider ${hospitalStatusIdentity(formData.status).pill}`}>
          {formData.status || 'Not reported'}
        </Badge>
      )}
      size="lg"
      footer={editStage==='confirmed' ? <Button onClick={onClose} className="h-12 w-full rounded-button bg-foreground text-background">Done</Button> : (isView && (section === 'overview' || (section === 'pricing' && priceEditing))) || (!isView && editStage === 'choose') ? null : (
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          {!sheetFieldStep&&<Button
            type="button"
            variant="ghost"
            onClick={stepBack}
            className="h-12 rounded-button bg-muted/60 px-8 font-normal text-foreground hover:bg-foreground/[0.06] hover:text-foreground active:scale-[0.96]"
            disabled={loading || priceSaving}
          >
            {isView ? (section === 'overview' ? 'Close' : 'Back') : unconfirmed ? 'Close' : 'Back'}
          </Button>}
          {!isView && !unconfirmed && (
            <Button
              type="submit"
              form={HOSPITAL_FORM_ID}
              disabled={loading || addressIncomplete || !canManageHospital || !Object.keys(changes).length}
              className="h-12 w-full rounded-button bg-foreground px-10 font-medium text-background shadow-none active:scale-[0.96] hover:bg-foreground/90"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {loading ? 'Saving...' : editStage==='review' ? 'Save changes' : 'Continue'}
            </Button>
          )}
        </div>
      )}
    >
      <div className={inline||inlineSheet?"space-y-4 py-2":"space-y-6 p-2 pt-2 md:p-8 md:pt-2"}>
        <form id={HOSPITAL_FORM_ID} onSubmit={handleSubmit} className="space-y-6">
          {isView && section === 'overview' && (
            <HospitalOverview availability={availability} fleet={formData.ambulances_count}
              hospital={hospital} canManage={canManageHospital} onSelect={setSection} onFleet={openFleet} />
          )}
          {isView && section === 'beds' && <HospitalCapacitySection
            activeReservations={activeReservations}
            availability={availability}
            formData={formData}
            isView={isView}
            loadBedData={loadBedData}
            loadingReservations={loadingReservations}
            reservationError={reservationError}
          />}
          {isView && section === 'pricing' && isOpen && hospitalId && canManageHospital && (
            <HospitalPricingSection key={hospitalId} hospitalId={hospitalId} startOpen onSavingChange={setPriceSaving} onEditingChange={setPriceEditing} />
          )}
          {!isView && editStage === 'choose' && (
            <section className="mx-auto max-w-xl space-y-3">
              <h3 className="text-lg font-medium">What would you like to change?</h3>
              {[['details','Facility details'],['location','Location and contact'],...(canManageVerification ? [['system','Partner verification']] : [])].map(([key,label])=>(
                <Button key={key} type="button" variant="ghost" onClick={()=>setEditStage(key)} className="surface-card h-auto min-h-14 w-full justify-between rounded-card px-4 py-3 text-left font-normal hover:bg-foreground/10 hover:text-foreground">{label}<ChevronRight aria-hidden="true"/></Button>
              ))}
            </section>
          )}
          {!isView && editStage==='review' && !field && (
            <section className="mx-auto max-w-xl space-y-3 rounded-card bg-muted/24 p-4">
              <h3 className="text-lg font-medium">Review facility changes</h3>
              {Object.entries(changes).map(([key,value])=>{
                const display = v => Array.isArray(v) ? v.join(', ') || 'Not set' : typeof v==='boolean' ? v?'Yes':'No' : v || 'Not set';
                return <div key={key} className="space-y-1 rounded-inner bg-background/60 p-3"><p className="text-sm font-medium">{HOSPITAL_METADATA_LABELS[key]}</p><p className="text-xs text-muted-foreground">Was: {display(baseline.current[key])}</p><p className="text-sm">Now: {display(value)}</p></div>
              })}
            </section>
          )}
          {!isView && ['field','review'].includes(editStage) && field && (
            <section className="space-y-3">
              <WorkflowHeading compact onBack={sheetFieldStep?stepBack:null} backDisabled={loading||priceSaving} closeDisabled={loading||unconfirmed} title={`${editStage==='review'?'Review':'Change'} ${HOSPITAL_METADATA_LABELS[field].toLowerCase()}`} subtitle={formData.name || hospital?.name}/>
              {editStage==='review'&&<p className="text-sm text-muted-foreground">Current: {Array.isArray(baseline.current[field])?baseline.current[field].join(', ')||'Not set':typeof baseline.current[field]==='boolean'?baseline.current[field]?'Yes':'No':baseline.current[field]||'Not set'}</p>}

              {field==='type'?(
                <WorkflowField label={HOSPITAL_METADATA_LABELS[field]} htmlFor={field}><Select value={formData.type} onValueChange={value=>setFormData(current=>({...current,type:value}))}>
                  <SelectTrigger id={field} className={`${HOSPITAL_FIELD_CLASS} h-12 font-normal`}><SelectValue placeholder="Select a tier"/></SelectTrigger>
                  <SelectContent className={HOSPITAL_SELECT_CONTENT_CLASS}><SelectItem value="premium">Premium</SelectItem><SelectItem value="standard">Standard</SelectItem><SelectItem value="basic">Basic</SelectItem></SelectContent>
                </Select></WorkflowField>
              ):field==='verified'?(
                <label className="surface-card flex min-h-14 items-center gap-3 rounded-card px-4 py-3"><input id={field} type="checkbox" name={field} checked={formData.verified} onChange={handleChange} className="h-5 w-5 accent-primary"/>Verified partner</label>
              ):field==='address'?(
                editStage==='review' ? <p className="break-words">{formData.address}</p> : addressFields
              ):(
                <WorkflowInput focusOnEntry={editStage==="field"} label={HOSPITAL_METADATA_LABELS[field]} placeholder={FACILITY_HINTS[field]} id={field} name={field} type={field==='phone'?'tel':'text'} value={Array.isArray(formData[field])?formData[field].join(', '):formData[field]||''} onChange={event=>['specialties','features'].includes(field)?setFormData(current=>({...current,[field]:event.target.value.split(',').map(value=>value.trim())})):handleChange(event)} />
              )}
              {['specialties','features'].includes(field)&&<p className="text-xs text-muted-foreground">Separate each item with a comma.</p>}
              {editStage==='review'&&<p className="text-xs text-muted-foreground">Only this field will be changed.</p>}
            </section>
          )}
          {!isView&&editStage==='confirmed'&&field&&<><WorkflowHeading compact title="Saved" subtitle={formData.name} onBack={null}/><ConfirmedActionCard title={HOSPITAL_METADATA_LABELS[field]+' updated'} detail="The saved change was confirmed."/></>}
          {((!isView && editStage==='details') || (isView && section==='information')) &&
          <HospitalFacilityDetailsSection
            formData={formData}
            handleChange={handleChange}
            isView={isView}
            setFormData={setFormData}
          />}
          {((!isView && editStage==='location') || (isView && section==='information')) &&
          <HospitalLocationSection addressFields={addressFields}
            formData={formData}
            handleChange={handleChange}
            isView={isView}
          />}
          {((!isView && editStage==='system') || (isView && section==='information')) &&
          <HospitalSystemSection
            canManageVerification={canManageVerification}
            formData={formData}
            handleChange={handleChange}
            hospital={hospital}
            isView={isView}
            setShowImage={setShowImage}
            showImage={showImage}
          />}
          {reviewError && <p role="alert" className="rounded-inner bg-muted/30 p-3 text-sm text-muted-foreground">{reviewError}</p>}
        </form>
      </div>
    </Shell>
  );
};
