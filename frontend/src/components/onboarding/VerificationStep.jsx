'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Building2, FileText, Mail, MapPin, Phone, Plus, Trash2, Upload } from 'lucide-react';
import { DOCUMENT_RULES as ONBOARDING_DOCUMENT_RULES, evidenceValid, evidenceFileError, evidenceKey } from './onboardingEvidence';
import { WorkflowGroup, WorkflowRow } from '../modals/hospital/HospitalWorkflowLayout';
import { useOnboarding } from '../../contexts/OnboardingContext';

const formatSize = (bytes) => `${Math.max(bytes / (1024 * 1024), 0.01).toFixed(1)} MB`;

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
    address: [formData.address, formData.city, formData.state].filter(Boolean).join(', '),
  };

  const handleFiles = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selected.length) return;

    const next = [...formData.documents];
    const errors = new Set();
    for (const file of selected) {
      const error=evidenceFileError(file);
      if(error){errors.add(error);continue;}
      if(next.some(item=>evidenceKey(item.file)===evidenceKey(file))){errors.add('That file is already selected.');continue;}
      if(next.length>=ONBOARDING_DOCUMENT_RULES.maxDocuments){errors.add('Choose no more than 3 documents.');continue;}
      next.push({file,documentType:next.length===0?'registration':'license'});
    }
    setDocumentError([...errors].join(' '));
    if(next.length!==formData.documents.length) updateFormData({documents:next});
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

      {(!card || card === "evidence") && <section aria-labelledby="verification-documents-title">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 id="verification-documents-title" className="text-sm font-semibold">Documents</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {demo ? "Practice with a sample file." : "Up to 3 files."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={formData.documents.length >= ONBOARDING_DOCUMENT_RULES.maxDocuments}
            className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-button bg-foreground/[0.055] px-3 text-sm font-semibold hover:bg-foreground/[0.09] disabled:opacity-45"
          >
            {formData.documents.length ? <Plus className="h-4 w-4" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
            Add file
          </button>
        </div>
          {demo && formData.documents.length === 0 && <button type="button" onClick={() => updateFormData({documents: [{file: new File(['%PDF-1.4\n% Demo only\n%%EOF'], 'sample-registration.pdf', {type: 'application/pdf'}), documentType: 'registration'}]})} className="h-11 shrink-0 rounded-button px-3 text-sm font-semibold text-muted-foreground hover:bg-foreground/[0.08]">Use sample</button>}
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={handleFiles}
            className="sr-only"
          />

        {formData.documents.length > 0 && (
          <div className="mt-3 space-y-2">
            {formData.documents.map(({ file, documentType }, index) => (
              <div key={`${file.name}-${file.lastModified}-${index}`} className="grid grid-cols-[36px_minmax(0,1fr)_44px] items-center gap-x-3 gap-y-2 rounded-inner bg-foreground/[0.035] p-3 dark:bg-white/[0.05] sm:grid-cols-[36px_minmax(0,1fr)_auto_44px]">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-icon bg-background text-muted-foreground shadow-e1">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="break-all text-sm font-semibold">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{formatSize(file.size)}</p>
                </div>
                <label className="sr-only" htmlFor={`document-type-${index}`}>Document type</label>
                <select
                  id={`document-type-${index}`}
                  value={documentType}
                  onChange={(event) => updateDocumentType(index, event.target.value)}
                  className="col-start-2 row-start-2 h-11 w-full min-w-0 rounded-button bg-background px-2 text-xs font-semibold shadow-e1 sm:col-start-3 sm:row-start-1 sm:w-auto"
                >
                  <option value="registration">Registration</option>
                  <option value="license">License</option>
                  <option value="identity">Identity</option>
                  <option value="other">Other</option>
                </select>
                <button type="button" onClick={() => removeDocument(index)} aria-label={`Remove ${file.name}`} className="col-start-3 row-start-1 flex h-11 w-11 flex-none items-center justify-center rounded-button text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:col-start-4">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
        {documentError && <p role="alert" className="mt-2 text-xs font-medium text-destructive">{documentError}</p>}
        {!formData.documents.length && (
          <p className="mt-2 text-xs font-medium text-amber-800 dark:text-amber-200">
            At least one document required.
          </p>
        )}
      </section>}

      {(!card || card === "consent") && <label className="flex cursor-pointer items-start gap-3 rounded-inner bg-foreground/[0.035] p-4 dark:bg-white/[0.05]">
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
      </label>}
    </div>
  );
};

export default VerificationStep;
