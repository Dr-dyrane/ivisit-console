'use client';

import { formatAddress } from '../address/addressModel';
import React, { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Building2, FileText, IdCard, Mail, MapPin, Phone, Plus, Trash2, Upload } from 'lucide-react';
import { DOCUMENT_RULES as ONBOARDING_DOCUMENT_RULES, evidenceValid, evidenceFileError, evidenceKey, evidenceGuidance, EVIDENCE_TYPES } from './onboardingEvidence';
import { WorkflowGroup, WorkflowRow, WorkflowProgress } from '../modals/hospital/HospitalWorkflowLayout';
import { useOnboarding } from '../../contexts/OnboardingContext';

const formatSize = (bytes) => bytes < 1024 * 1024
  ? `${Math.max(1,Math.round(bytes / 1024))} KB`
  : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
const typeIcons = { registration: FileText, license: BadgeCheck, identity: IdCard, other: FileText };

const SUMMARY_ROWS = [
  { key: 'organization', icon: Building2, label: 'Organization' },
  { key: 'type', icon: Building2, label: 'Type' },
  { key: 'email', icon: Mail, label: 'Contact' },
  { key: 'address', icon: MapPin, label: 'Address' },
  { key: 'phone', icon: Phone, label: 'Phone' },
  { key: 'registration', icon: FileText, label: 'Registration number' },
  { key: 'claim', icon: Building2, label: 'Facility claim' },
];

export const VerificationStep = ({ card = null }) => {
  const { formData, updateFormData, setStepValid, demo, correctionMode, goToStep } = useOnboarding();
  const inputRef = useRef(null);
  const [documentError, setDocumentError] = useState('');
  const [selectedType, setSelectedType] = useState(null);
  const guidance = evidenceGuidance(formData, correctionMode);
  const count = formData.documents.length;
  const [adding,setAdding] = useState(count===0);

  const documentsValid = evidenceValid(formData.documents);
  const isValid = formData.termsAccepted && documentsValid;

  useEffect(() => {
    setStepValid('review', isValid);
  }, [isValid, setStepValid]);

  const summaryValues = {
    organization: formData.organizationName,
    type: ({hospital:'Hospital',clinic:'Clinic',ambulance_service:'Ambulance'})[formData.organizationType] || '',
    email: formData.contactEmail,
    phone: formData.phone, registration: formData.registrationNumber,
    claim: formData.organizationMode==='existing' ? [formData.existingFacilityName || 'Selected listing',formData.existingFacilityAddress,formData.claimNote].filter(Boolean).join(' · ') : '',
    address: formatAddress(formData),
  };

  const handleFiles = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selected.length) return;
    if (!selectedType) { setDocumentError('Choose a document type first.'); return; }

    const next = [...formData.documents];
    const errors = new Set();
    for (const file of selected) {
      const error=evidenceFileError(file);
      if(error){errors.add(error);continue;}
      if(next.some(item=>evidenceKey(item.file)===evidenceKey(file))){errors.add('That file is already selected.');continue;}
      if(next.length>=ONBOARDING_DOCUMENT_RULES.maxDocuments){errors.add('Choose no more than 3 documents.');continue;}
      next.push({file,documentType:selectedType});
    }
    setDocumentError([...errors].join(' '));
    if(next.length!==formData.documents.length) { updateFormData({documents:next}); setSelectedType(null); setAdding(false); }
  };

  const updateDocumentType = (index, documentType) => {
    updateFormData({
      documents: formData.documents.map((item, itemIndex) => (
        itemIndex === index ? { ...item, documentType } : item
      )),
    });
  };

  const removeDocument = (index) => {
    updateFormData({ documents: formData.documents.filter((_, itemIndex) => itemIndex !== index) });
    setDocumentError('');
    if(count===1)setAdding(true);
  };

  return (
    <div className="space-y-6">
      {(!card || card === "summary") && <div className="space-y-2">
        {correctionMode && <div className="rounded-inner bg-amber-500/10 p-4 text-sm text-foreground">
          <p className="font-semibold">Requested changes</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">{formData.correctionReason || 'Add updated evidence for your existing registration. Contact support if the requested change is unclear.'}</p>
          <p className="mt-2 text-xs text-muted-foreground">This step resubmits documents. It does not change your organization details.</p>
        </div>}
        <WorkflowGroup family="action" iconRows>
          {SUMMARY_ROWS.filter(({key})=>Boolean(summaryValues[key])).map(({ key, icon: Icon, label }) => {
            const target = key==='type' ? [1,0] : key==='claim' ? [1,1] : key==='organization' ? (formData.organizationMode==='existing'?[2,2]:[1,1]) : key==='address' ? [2,1] : key==='registration' ? [2,2] : [2,0];
            return <WorkflowRow key={key} icon={Icon} label={label} detail={summaryValues[key]}
              tone={key==='organization'||key==='claim'?'primary':undefined} onClick={correctionMode?undefined:()=>{goToStep(target[0],target[1],true);}}/>;
          })}
        </WorkflowGroup>
      </div>}

      {card === "evidence-intro" && <section aria-label="Document guidance" className="space-y-4 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-icon bg-foreground/[0.06] text-foreground"><BadgeCheck className="h-7 w-7" aria-hidden="true" /></span>
        <div>
          <p className="text-base font-semibold">Start with one relevant document.</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">You can submit up to three. Choose documents that support this registration; the review team may request more evidence.</p>
        </div>
        <p className="text-xs text-muted-foreground">PDF, JPG or PNG · Up to 10 MB each</p>
      </section>}

      {(!card || card === "evidence") && <section aria-label="Verification documents" className="space-y-4">
        {count < ONBOARDING_DOCUMENT_RULES.maxDocuments && adding && <>
          {!selectedType && <div role="group" aria-label="Choose document type" className="space-y-1">
            {EVIDENCE_TYPES.map(({value,label})=>{
              const Icon = typeIcons[value];
              const selected=selectedType===value;
              return <button key={value} type="button" aria-label={label} aria-pressed={selected} onClick={()=>{setSelectedType(value);setDocumentError('');}}
                className={`flex min-h-14 w-full items-center gap-3 rounded-inner px-2 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selected?'bg-foreground/[0.075]':'hover:bg-foreground/[0.045]'}`}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-icon bg-foreground/[0.055] text-foreground"><Icon className="h-4 w-4" aria-hidden="true"/></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{label}</span><span className="block text-xs leading-5 text-muted-foreground">{guidance.examples[value]}</span></span>
                <span aria-hidden="true" className={`h-4 w-4 shrink-0 rounded-pill ${selected?'bg-foreground':'bg-foreground/[0.08]'}`} />
              </button>;
            })}
          </div>}
          {selectedType && <div className="flex items-center gap-3 rounded-inner bg-foreground/[0.045] p-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{EVIDENCE_TYPES.find(type=>type.value===selectedType)?.label}</p>
              <p className="mt-1 text-xs text-muted-foreground">{guidance.examples[selectedType]}</p>
            </div>
            <button type="button" onClick={()=>setSelectedType(null)} className="min-h-11 shrink-0 rounded-button px-2 text-xs font-semibold">Change</button>
          </div>}
          <button type="button" onClick={() => inputRef.current?.click()} disabled={!selectedType}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-button bg-foreground/[0.075] px-3 text-sm font-semibold hover:bg-foreground/[0.09] disabled:opacity-45">
            {count ? <Plus className="h-4 w-4" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />} Add file
          </button>
          {count>0 && <button type="button" onClick={()=>{setAdding(false);setSelectedType(null);setDocumentError('');}} className="mx-auto flex h-11 items-center justify-center rounded-button px-3 text-sm font-semibold text-muted-foreground hover:bg-foreground/[0.05]">Cancel add</button>}
        </>}
        {demo && count === 0 && <button type="button" onClick={() => { updateFormData({documents: [{file: new File(['%PDF-1.4\n% Demo only\n%%EOF'], 'sample-registration.pdf', {type: 'application/pdf'}), documentType: 'registration'}]}); setAdding(false); setSelectedType(null); }} className="mx-auto flex h-11 items-center justify-center rounded-button px-3 text-sm font-semibold text-muted-foreground hover:bg-foreground/[0.08]">Use sample</button>}
        <input ref={inputRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={handleFiles} className="sr-only" />

        <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground" role="status">
          <span>{count ? 'Documents selected' : 'At least one document required.'}</span>
          <span className="inline-flex items-center gap-3"><span className="tabular-nums">{count}/{ONBOARDING_DOCUMENT_RULES.maxDocuments} selected</span><WorkflowProgress variant="mini-donut" step={documentsValid?1:0} total={1} label="Required evidence selected"/></span>
        </div>
        {count > 0 && <div className="space-y-2">
          {formData.documents.map(({ file, documentType }, index) => {
            const Icon = typeIcons[documentType] || FileText;
            return <div key={`${file.name}-${file.lastModified}-${index}`} className="grid grid-cols-[36px_minmax(0,1fr)_44px] items-center gap-x-2 gap-y-1 rounded-inner bg-foreground/[0.035] p-2 dark:bg-white/[0.05] sm:grid-cols-[36px_minmax(0,1fr)_auto_44px]">
              <span className="flex h-9 w-9 flex-none items-center justify-center rounded-icon bg-foreground/[0.055] text-muted-foreground"><Icon className="h-4 w-4" aria-hidden="true" /></span>
              <div className="min-w-0">
                <p className="text-sm font-semibold">{EVIDENCE_TYPES.find(type=>type.value===documentType)?.label || 'Other evidence'}</p>
                <p title={file.name} className="relative whitespace-nowrap overflow-hidden text-xs text-muted-foreground [mask-image:linear-gradient(to_right,black_85%,transparent)]">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatSize(file.size)}</p>
              </div>
              <label className="sr-only" htmlFor={`document-type-${index}`}>Document type</label>
              <select id={`document-type-${index}`} value={documentType} onChange={(event) => updateDocumentType(index, event.target.value)}
                className="col-start-2 row-start-2 h-11 w-full min-w-0 rounded-button bg-background px-2 text-xs font-semibold sm:col-start-3 sm:row-start-1 sm:w-auto">
                {EVIDENCE_TYPES.map(({value,label})=><option key={value} value={value}>{label}</option>)}
              </select>
              <button type="button" onClick={() => removeDocument(index)} aria-label={`Remove ${file.name}`} className="col-start-3 row-start-1 flex h-11 w-11 flex-none items-center justify-center rounded-button text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:col-start-4"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
            </div>;
          })}
        </div>}
        {count > 0 && count < ONBOARDING_DOCUMENT_RULES.maxDocuments && !adding && <button type="button" onClick={()=>setAdding(true)} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-button bg-foreground/[0.055] px-3 text-sm font-semibold hover:bg-foreground/[0.09]"><Plus className="h-4 w-4" aria-hidden="true"/> Add another document</button>}
        {documentError && <p role="alert" className="text-xs font-medium text-destructive">{documentError}</p>}
      </section>}

      {(!card || card === "consent") && <>
      <div className="text-center">
        <p className="text-base font-semibold">{count} document{count===1?'':'s'} ready for review</p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Submission starts verification. It does not grant approval or activate patient-facing services.</p>
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-inner bg-foreground/[0.035] p-4 dark:bg-white/[0.05]">
        <input
          type="checkbox"
          checked={formData.termsAccepted}
          onChange={(event) => updateFormData({ termsAccepted: event.target.checked })}
          className="mt-0.5 h-4 w-4 accent-foreground"
        />
        <span className="text-sm leading-5 text-muted-foreground">
          I confirm these details are accurate and accept the{' '}
          <a href="https://www.ivisit.ng/terms" target="_blank" rel="noreferrer" className="font-semibold text-foreground underline underline-offset-4">terms</a>
          {' '}and{' '}
          <a href="https://www.ivisit.ng/privacy" target="_blank" rel="noreferrer" className="font-semibold text-foreground underline underline-offset-4">privacy policy</a>.
        </span>
      </label></>}
    </div>
  );
};

export default VerificationStep;
