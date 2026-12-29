import { organizationAddressReady } from './organizationAddress';
import { evidenceValid, evidenceGuidance } from './onboardingEvidence';
// Presentation-only substeps. The four registration stages and the canonical
// submit/provisioning receivers stay unchanged; no card confers authority.
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const filled=(value,length=1)=>typeof value==='string'&&value.trim().length>=length;
export function onboardingCards(stage,data,correction=false) {
  const existing=data.organizationMode==='existing';
  const card=(id,title,detail,ready=true,centered=false)=>({id,title,detail,ready,centered});
  const guidance=evidenceGuidance(data,correction);
  switch(stage){
    case 'account': return [card('account','Create your administrator account','Use your work email or continue with Google.')];
    case 'organization': return [
      card('type','Tell us who you represent','Choose the kind of organization you manage.',Boolean(data.organizationType)),
      card('name','Find your organization','Register a new organization or find an existing facility.',existing?Boolean(data.existingFacilityId)&&['hospital','clinic'].includes(data.organizationType):filled(data.organizationName,2)),
    ];
    case 'essentials': return [
      card('contact','How can we reach your organization?','Use an email your care team can access.',emailPattern.test(String(data.contactEmail||'').trim())),
      card('location','Where is your organization?','Choose its country, then find or enter the address.',organizationAddressReady(data)),
      card('registration',existing?'Confirm the legal name':'Registration details',existing?'Confirm the legal name and add ownership context if you have it.':'Registration number is optional.',filled(data.organizationName,2)),
    ];
    case 'review': return [
      card('summary',correction?'Review the requested changes':'Review your registration','Check that the organization details are correct.'),
      card('evidence-intro',guidance.title,guidance.detail,true,true),
      card('evidence','Add verification documents','Choose the document type, then attach a file.',evidenceValid(data.documents)),
      card('consent',correction?'Submit requested changes':'Ready to submit?','Confirm your details and accept the terms.'),
    ];
    default:return [];
  }
}
