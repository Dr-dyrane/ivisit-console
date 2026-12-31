import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { HospitalLocationEditor } from './HospitalLocationEditor';
import { hospitalPhotoWriteEnabled, hospitalLocationWriteEnabled, replaceHospitalPhoto, validateHospitalPhoto } from '../../../services/hospitals/profileMediaLocation';
import { ChevronLeft, MapPin, Phone, BadgeCheck, Info, Hash, ExternalLink, Hospital, Layers, Activity, CircleDollarSign, Stethoscope, ListChecks, ClipboardList, Star, Clock, ShieldCheck } from 'lucide-react';
import { WorkflowTapButton as Button } from '../../mobile/canon/WorkflowTapButton';
import { ConsoleAtlasLayer } from '../../console/WorkspaceStage';
import { HospitalPatientPhoto } from './HospitalPatientPhoto';
import { RetirementRequestRow,HospitalRetirementRequestFlow } from './HospitalRetirementReview';
import { useVerificationEvidence, VerificationEvidenceDocuments } from '../../common/VerificationEvidenceDocuments';
import { useLiveEvidenceScope, LiveEvidenceUpload } from '../../common/LiveEvidenceUpload';
import { useDemoEvidenceScope, PostRegistrationEvidenceReview } from '../../common/PostRegistrationEvidenceReview';
import { HospitalOverview } from '../../modals/hospital/HospitalOverview';
import { HospitalERWaitFlow } from '../../modals/hospital/HospitalERWaitFlow';
import { RecoveredBedCapacityFlow as HospitalBedCapacityFlow, RecoveredBedWorkspace as HospitalBedWorkspace } from '../../modals/hospital/RecoveredBedManagement';
import { HospitalFleetEmbedded } from '../ambulances/HospitalFleetEmbedded';
import { HospitalPricingSection } from '../../modals/hospital/HospitalPricingSection';
import { buildInitialHospitalForm, projectHospitalAvailability } from '../../modals/hospital/hospitalModalModel';
import { useHospitalBedData } from '../../modals/hospital/useHospitalBedData';
import { useAuth } from '../../../contexts/AuthContext';
import { useNavigation } from '../../../contexts/NavigationContext';
import { useTabletLayoutMode } from '../../tablet/useTabletLayoutMode';
import { useModalChromeSuppression } from '../../../hooks/useModalChromeSuppression';
import { getMobileHospitalDetailModel, mapsHref } from '../../mobile/hospitals/mobileHospitalsModel';
import { WorkflowStepNavigationProvider, useWorkflowSheetNavigation } from '../../mobile/canon/WorkflowSheetNavigation';
import { facilityIdentity } from '../../../constants/recordIdentity';
import { getHospitalRailModel } from './hospitalPageModel';
import { HOSPITAL_PROVIDER_KIND_LABEL, HOSPITAL_PROVIDER_SOURCE_LABEL } from './hospitalPresentation';
import { WorkflowRow, WorkflowHeading, WorkflowGroup } from '../../modals/hospital/HospitalWorkflowLayout';

const FACILITY_DISCLOSURE = {
  name:null,
  type:null,
  emergency_level:null,
  price_range:null,
  specialties:null,
  features:null,
  address:null,
  phone:null,
  verified:'Review and change the facility’s verification status.',
};
const editDisclosure=(field,label)=>field?{description:FACILITY_DISCLOSURE[field],actionLabel:`Edit ${label.toLowerCase()}`}:undefined;
const displayFact = value => Array.isArray(value) ? value.filter(Boolean).join(', ') || 'Not reported' : value===null||value===undefined||value==='' ? 'Not reported' : String(value);

export const HospitalRecordWorkspace = ({ hospital, loadedHospitals=[], canManage, onClose, onEditFacility, initialSection="overview", intentSection=null, intentKey=null, embedded=false, onLockChange, onDismissLockChange, onRefresh, onOpenRequest, onSectionChange }) => {
  const retired = Boolean(hospital?.retired_at);
  canManage = canManage && !retired;
  const sheet=useWorkflowSheetNavigation();
  const {isAdmin,isOrgAdmin} = useAuth();
  const {isPhone,isTablet,isDesktop} = useNavigation();
  const tabletLayout = useTabletLayoutMode();
  const wide = !embedded&&(isDesktop || (isTablet && tabletLayout==='split'));
  const [requestedSection,setSection] = useState(initialSection);
  const section = retired && !["overview","information","location","system"].includes(requestedSection) ? "overview" : requestedSection;
  useLayoutEffect(()=>{onSectionChange?.(section);},[onSectionChange,section]);
  const evidence=useVerificationEvidence({organizationId:section==='system'&&(isAdmin?.()||isOrgAdmin?.())?hospital.organization_id:null,facilityId:hospital.id});
  const demoEvidence=useDemoEvidenceScope(hospital.organization_id,canManage&&['system','evidence-upload'].includes(section));
  const liveEvidence=useLiveEvidenceScope(hospital.organization_id,canManage&&hospital.verified===true&&hospital.verification_status==='verified'&&['system','evidence-upload'].includes(section));
  const [sampleEvidence,setSampleEvidence]=useState([]);
  const [sampleEvidenceDraft,setSampleEvidenceDraft]=useState(null);
  const appliedIntent=useRef(intentKey);
  const [saving,setSaving] = useState(false);
  const busyPhoto=useRef(false);
  const [photoDraft,setPhotoDraft]=useState(null);
  const [photoReady,setPhotoReady]=useState(false);
  const [photoConfirmed,setPhotoConfirmed]=useState(false);
  useEffect(()=>{if(!photoConfirmed)return;const timer=setTimeout(()=>setPhotoConfirmed(false),1400);return ()=>clearTimeout(timer);},[photoConfirmed]);
  useEffect(()=>()=>{if(photoDraft?.uri)URL.revokeObjectURL(photoDraft.uri);},[photoDraft?.uri]);
  const [confirmedProfile,setConfirmedProfile]=useState(null);
  const [confirmedInventory,setConfirmedInventory]=useState(null);
  const [bedPriceIntent,setBedPriceIntent]=useState(null);
  const [bedReturnCategory,setBedReturnCategory]=useState(null);
  const profileRecord=confirmedProfile?.id===hospital.id?{...hospital,...confirmedProfile}:hospital;
  const record=confirmedInventory?.id===hospital.id && !(hospital.updated_at>=confirmedInventory.updated_at)?{...profileRecord,...confirmedInventory}:profileRecord;
  useEffect(()=>{if(confirmedInventory?.id===hospital.id&&hospital.updated_at>=confirmedInventory.updated_at)setConfirmedInventory(null);},[hospital,confirmedInventory]);
  const acceptInventory=latest=>{if(latest.hospitalId!==hospital.id)return;setConfirmedInventory({id:latest.hospitalId,updated_at:latest.updatedAt,total_beds:latest.total,available_beds:latest.available,icu_beds_available:latest.icu,bed_availability:latest.bedAvailability});onRefresh?.();};
  useEffect(()=>{if(confirmedProfile&&hospital.id===confirmedProfile.id&&hospital.image===confirmedProfile.image&&hospital.address===confirmedProfile.address&&hospital.latitude===confirmedProfile.latitude&&hospital.longitude===confirmedProfile.longitude)setConfirmedProfile(null);},[hospital,confirmedProfile]);
  const acceptProfile=updated=>{const {id,address,latitude,longitude,coordinates,image,image_source,image_confidence,image_synced_at,image_attribution_text}=updated;setConfirmedProfile({id,address,latitude,longitude,coordinates,image,image_source,image_confidence,image_synced_at,image_attribution_text});onRefresh?.();};
  const changePhoto=file=>{
    if(!canManage||!hospitalPhotoWriteEnabled||busyPhoto.current)return;
    try{validateHospitalPhoto(file);const uri=URL.createObjectURL(file);setPhotoReady(false);setPhotoDraft({file,uri});setSection('photo-review');}
    catch(error){toast.error(error.message||'Choose a valid photo');}
  };
  const cancelPhoto=()=>{if(saving)return;setPhotoDraft(null);setPhotoReady(false);setSection('overview');};
  const confirmPhoto=async()=>{
    if(!canManage||!hospitalPhotoWriteEnabled||busyPhoto.current||!photoDraft||!photoReady)return;
    busyPhoto.current=true;setSaving(true);
    try{const updated=await replaceHospitalPhoto(record,photoDraft.file);acceptProfile(updated);setPhotoConfirmed(true);}
    catch(error){onRefresh?.();toast.error(error.message||'Photo could not be updated');}
    finally{busyPhoto.current=false;setSaving(false);setPhotoDraft(null);setPhotoReady(false);setSection('overview');}
  };
  const [acting,setActing] = useState(false);
  const [capacityLocked,setCapacityLocked]=useState(false);
  const [fleetLocked,setFleetLocked]=useState(false);
  const [fleetDismissLocked,setFleetDismissLocked]=useState(false);
  const [capacityReceipt,setCapacityReceipt]=useState(null);
  const [waitReceipt,setWaitReceipt]=useState(null);
  const [waitLocked,setWaitLocked]=useState(false);
  // Split pane retains its mounted record; a new scoped Copilot navigation
  // must still open the desired section. Consume each intent once, never
  // interrupt an active save, draft, capacity or fleet workflow.
  useEffect(()=>{
    if(!intentKey||appliedIntent.current===intentKey)return;
    appliedIntent.current=intentKey;
    if(!canManage||!['beds','pricing','fleet'].includes(intentSection)||saving||acting||capacityLocked||fleetLocked||fleetDismissLocked||waitLocked||photoDraft||['capacity','erwait','location-edit'].includes(section))return;
    setSection(intentSection);
  },[intentKey,intentSection,canManage,saving,acting,capacityLocked,fleetLocked,fleetDismissLocked,waitLocked,photoDraft,section]);

  useModalChromeSuppression(acting && !wide && !embedded);
  useEffect(()=>{onLockChange?.(saving||capacityLocked||fleetLocked||waitLocked||section==='erwait'||section==='capacity'||(section==='pricing'&&acting));return ()=>onLockChange?.(false);},[onLockChange,saving,section,acting,capacityLocked,fleetLocked,waitLocked]);
  useEffect(()=>{onDismissLockChange?.(saving||capacityLocked||fleetDismissLocked||waitLocked);return ()=>onDismissLockChange?.(false);},[onDismissLockChange,saving,capacityLocked,fleetDismissLocked,waitLocked]);
  const [dismissedActivityKey,setDismissedActivityKey] = useState(null);
  const formData=buildInitialHospitalForm(record);
  const availability=projectHospitalAvailability(formData);
  const facts=getMobileHospitalDetailModel(record);
  const metadata=getHospitalRailModel(record);
  const bedData=useHospitalBedData({hospitalId:hospital.id,isOpen:true,isView:section==='beds'});
  const back = () => {
    if (saving || acting || capacityLocked || fleetLocked || waitLocked) return;
    if (section==='photo-review') {cancelPhoto();return;}
    if (section==='capacity') {setSection('beds');return;} if(section==='pricing'&&bedPriceIntent){setBedPriceIntent(null);setSection('beds');return;}
    if (section==='evidence-upload'){setSection('system');return;}
    if (section==='location-edit') {setSection('location');return;}
    if (section==='overview') onClose();
    else {setBedReturnCategory(null);setBedPriceIntent(null);setSection('overview');}
  };
  const choose = value => {
    if(saving || (retired && !["overview","information","location","system"].includes(value)))return;
    if (['pricing','capacity','fleet','erwait'].includes(value) && !canManage) return;
    setActing(false); if(value==='beds')setBedReturnCategory(null); if(value==='pricing')setBedPriceIntent(null); setSection(value);
  };
  // Route departure unmounts this workspace. Closing it immediately beforehand
  // briefly re-registers the generic Hospitals header during lazy navigation,
  // which can win the shared header handoff. Keep the scoped record until exit.
  const openFleet=()=>{if(canManage)choose('fleet');};
  return <WorkflowStepNavigationProvider onBack={section==='overview'?null:back} backDisabled={saving}><div data-hospital-record-workspace className={embedded?"min-w-0 text-foreground":"relative min-h-[calc(100dvh-4rem)] text-foreground"}>
    {isDesktop && !embedded && <ConsoleAtlasLayer/>}
    <div className={embedded?"min-w-0 space-y-2":`relative z-10 mx-auto w-full max-w-[1280px] px-4 pt-5 ${acting && !wide ? 'pb-[calc(1rem+var(--safe-bottom))]' : 'pb-24 md:pb-10'} ${isPhone?'pt-3':'md:px-6'}`}>
      {!sheet && !acting && section!=='capacity' && section!=='erwait' && section!=='fleet' && <Button type="button" variant="ghost" onClick={back} disabled={saving} className="mb-3 h-11 gap-1 rounded-button px-2 text-muted-foreground"><ChevronLeft className="h-4 w-4"/>Back</Button>}
      {section==='overview' && <div data-hospital-overview className={`mx-auto max-w-xl space-y-2 ${wide ? "rounded-sheet bg-card px-5 py-4 shadow-e1" : ""}`}>
        <WorkflowHeading title={hospital.name || 'Hospital'} background={sheet?<HospitalPatientPhoto hospital={record} background onChangePhoto={canManage&&hospitalPhotoWriteEnabled?changePhoto:undefined} saving={saving} photoConfirmed={photoConfirmed}/>:undefined}/>
        {!sheet&&<HospitalPatientPhoto hospital={record} onChangePhoto={canManage&&hospitalPhotoWriteEnabled?changePhoto:undefined} saving={saving} photoConfirmed={photoConfirmed}/>}
        <HospitalOverview availability={availability} fleet={formData.ambulances_count} compactFacts={embedded?facts:null} hospital={record} canManage={canManage} onSelect={choose} onFleet={openFleet} hideHeading/>
        {canManage&&<RetirementRequestRow hospital={record} onOpen={()=>choose('retirement')}/>}
      </div>}
      {section==='photo-review'&&canManage&&photoDraft&&<div className="mx-auto max-w-xl space-y-4">
        <WorkflowHeading title="Review photo" subtitle={hospital.name} onBack={cancelPhoto} backDisabled={saving} background={sheet?<HospitalPatientPhoto hospital={record} background previewUri={photoDraft.uri} onPreviewStatus={ready=>{setPhotoReady(ready);if(!ready)toast.error("Could not open this photo");}} onChangePhoto={changePhoto} onConfirmPhoto={confirmPhoto} photoReady={photoReady} saving={saving}/>:undefined}/>
        {!sheet&&<HospitalPatientPhoto hospital={record} previewUri={photoDraft.uri} onPreviewStatus={ready=>{setPhotoReady(ready);if(!ready)toast.error("Could not open this photo");}} onChangePhoto={changePhoto} onConfirmPhoto={confirmPhoto} photoReady={photoReady} saving={saving}/>}
      </div>}
      {section==='beds' && <HospitalBedWorkspace hospital={formData} availability={availability} {...bedData} wide={wide} embedded={embedded} onActionChange={setActing} onOpenRequest={canManage?onOpenRequest:undefined} initialCategory={bedReturnCategory} onCategoryConfirmed={canManage?acceptInventory:undefined} onCategoryLock={setCapacityLocked} onConfigurePrice={canManage?category=>{setActing(false);setBedReturnCategory(category);setBedPriceIntent({family:"room",type:category});setSection("pricing");}:undefined} onConfigure={canManage?()=>{setCapacityReceipt(null);choose('capacity');}:undefined} onConfigureWait={canManage?()=>{setWaitReceipt(null);choose('erwait');}:undefined} waitReceipt={waitReceipt} onDismissWaitReceipt={()=>setWaitReceipt(null)} capacityReceipt={capacityReceipt} onDismissCapacityReceipt={()=>setCapacityReceipt(null)} dismissedKey={dismissedActivityKey} onDismiss={setDismissedActivityKey}/>}
      {section==='capacity'&&canManage&&<HospitalBedCapacityFlow key={hospital.id} hospital={hospital} onClose={()=>{setCapacityLocked(false);setSection('beds');}} onConfirmed={latest=>{setCapacityReceipt(latest);acceptInventory(latest);}} onLockChange={setCapacityLocked}/>}
      {section==='erwait'&&canManage&&<HospitalERWaitFlow hospital={hospital} onClose={()=>{setWaitLocked(false);setSection('beds');}} onConfirmed={latest=>{setWaitReceipt(latest);onRefresh?.();}} onLockChange={setWaitLocked}/>}
      {section==='fleet'&&canManage&&<HospitalFleetEmbedded hospital={hospital} onBack={()=>{if(!fleetLocked){setSection('overview');}}} onLockChange={setFleetLocked} onDismissLockChange={setFleetDismissLocked}/>}
      {section==='retirement'&&canManage&&<HospitalRetirementRequestFlow hospital={record} onClose={()=>setSection('overview')}/>}
        {section==='pricing' && canManage && <HospitalPricingSection key={hospital.id} hospitalId={hospital.id} initialPrice={bedPriceIntent} startOpen onSavingChange={setSaving} onEditingChange={setActing} workspace wide={wide} embedded={embedded}/>}
      {section==='information' && <div className="mx-auto max-w-xl space-y-4">
        <WorkflowHeading title="Facility details" subtitle={hospital.name}/>
        <WorkflowGroup iconRows>{[
          ['Hospital name',formData.name,'name'],['Tier',formData.type,'type'],['Trauma level',formData.emergency_level,'emergency_level'],
          ['Price range',formData.price_range,'price_range'],['Specialties',formData.specialties,'specialties'],['Features',formData.features,'features'],
        ].map(([label,value,field])=><WorkflowRow key={label} {...facilityIdentity[field]} label={label} valueOnRight detail={displayFact(value)} disclosure={editDisclosure(field,label)} onClick={canManage&&onEditFacility?()=>onEditFacility('details',field):undefined}/>)}</WorkflowGroup>
        <WorkflowGroup iconRows>{[
          ['Service types',formData.service_types,'service_types'],
          ['Rating',facts.rating>0?facts.rating.toFixed(1):'Not rated','rating'],
          ['Availability updated',facts.availabilityUpdated||'Not reported','availabilityUpdated'],
          ['Eligibility',facts.eligibility||'Not reported','eligibility'],
        ].map(([label,value,key])=><WorkflowRow key={label} {...facilityIdentity[key]} label={label} valueOnRight detail={displayFact(value)}/>)}</WorkflowGroup>
      </div>}
      {section==='location' && <div className="mx-auto max-w-xl space-y-4">
        <WorkflowHeading title="Location and contacts" subtitle={hospital.name}/>
        <WorkflowGroup iconRows>{[['Address',formData.address,'address'],['Phone',formData.phone,'phone']].map(([label,value,field])=><WorkflowRow key={label} label={label} valueOnRight detail={displayFact(value)} {...facilityIdentity[field]} disclosure={editDisclosure(field,label)} onClick={canManage&&onEditFacility&&field?()=>field==='address'&&hospitalLocationWriteEnabled?choose('location-edit'):onEditFacility('location',field):undefined}/>)}</WorkflowGroup>
        <WorkflowGroup iconRows><WorkflowRow {...facilityIdentity.status} label="Operational status" valueOnRight detail={retired?"Retired":displayFact(formData.status)}/></WorkflowGroup>
        <WorkflowGroup family="navigation" iconRows>{formData.address&&<WorkflowRow {...facilityIdentity.address} label="Copy address" copyValue={formData.address} copyLabel="Copy address"/>}<WorkflowRow {...facilityIdentity.maps} label="Open in Maps" detail={formData.address?undefined:'Address not reported'} onClick={formData.address?()=>window.open(mapsHref(record),'_blank','noopener,noreferrer'):undefined}/>{facts.phone&&<WorkflowRow {...facilityIdentity.call} label="Call facility" onClick={retired?undefined:()=>{window.location.href='tel:'+String(facts.phone).replace(/[\s-]/g,'');}}/>}</WorkflowGroup>
      </div>}
      {section==='location-edit'&&canManage&&hospitalLocationWriteEnabled&&<HospitalLocationEditor hospital={record} loadedHospitals={loadedHospitals} onBack={()=>setSection('location')} onSaved={acceptProfile} onSaving={setSaving} onUncertain={onRefresh}/>}
      {section==='evidence-upload'&&demoEvidence&&<PostRegistrationEvidenceReview key={hospital.id} scope={demoEvidence} facility={hospital} savedDraft={sampleEvidenceDraft?.hospitalId===hospital.id&&sampleEvidenceDraft?.actorId===demoEvidence.actorId?sampleEvidenceDraft.draft:null} onClose={draft=>{setSampleEvidenceDraft(draft?{hospitalId:hospital.id,actorId:demoEvidence.actorId,draft}:null);setSection('system');}} onReceipt={receipt=>setSampleEvidence(previous=>[...previous,...receipt.documents.map(doc=>({facilityId:receipt.facilityId,row:{id:doc.documentId,name:doc.originalName,type:doc.documentType,status:'Demo pending',canOpen:false}}))])}/>}
      {section==='evidence-upload'&&liveEvidence&&<LiveEvidenceUpload scope={liveEvidence} facility={hospital} onClose={()=>setSection('system')} onReceipt={()=>evidence.retry()}/>}
      {section==='system' && <div className="mx-auto max-w-xl space-y-4">
        <WorkflowHeading title="Record and verification" subtitle={hospital.name}/>
        <WorkflowGroup iconRows><WorkflowRow {...facilityIdentity.verified} label="Verification" valueOnRight detail={formData.verified?'Verified':metadata.verificationKey==='rejected'?'Rejected':metadata.verificationKey==='suspended'?'Suspended':'Not verified'} disclosure={editDisclosure('verified','verification')} onClick={canManage&&isAdmin?.()&&onEditFacility?()=>onEditFacility('system','verified'):undefined}/>
        <WorkflowRow {...facilityIdentity.id} label="Facility ID" valueOnRight detail={hospital.display_id||hospital.id||"Not reported"} copyValue={hospital.display_id||hospital.id} copyLabel="Copy facility ID"/></WorkflowGroup>
        <WorkflowGroup iconRows>
          {metadata.organizationId&&<WorkflowRow {...facilityIdentity.organization} label="Organization" valueOnRight detail={metadata.organizationName||'Unknown organization'}/>}
          {metadata.kindKey&&<WorkflowRow {...facilityIdentity.kind} label="Facility type" valueOnRight detail={HOSPITAL_PROVIDER_KIND_LABEL[metadata.kindKey]||metadata.kindKey.replace(/_/g,' ')}/>}
          {metadata.sourceKey&&<WorkflowRow {...facilityIdentity.source} label="Record source" valueOnRight detail={HOSPITAL_PROVIDER_SOURCE_LABEL[metadata.sourceKey]||metadata.sourceKey.replace(/_/g,' ')}/>}
          {metadata.demo&&<WorkflowRow {...facilityIdentity.source} label="Demo record" valueOnRight detail="Synthetic"/>}
          <WorkflowRow {...facilityIdentity.recordUpdated} label="Record updated" valueOnRight detail={metadata.recordUpdatedValue}/>
        </WorkflowGroup>
        <VerificationEvidenceDocuments organizationId={hospital.organization_id} facilityId={hospital.id} model={evidence} onAddEvidence={demoEvidence||liveEvidence?()=>choose('evidence-upload'):undefined} demoEvidence={Boolean(demoEvidence)} sampleRows={demoEvidence?sampleEvidence.filter(item=>item.facilityId===hospital.id).map(item=>item.row):[]}/>
      </div>}
    </div>
  </div></WorkflowStepNavigationProvider>;
};
