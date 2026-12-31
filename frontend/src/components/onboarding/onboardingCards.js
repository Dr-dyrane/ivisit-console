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
  const organizationNameTitle = { hospital:'Find your hospital', clinic:'Find your clinic', ambulance_service:'Name your ambulance service' }[data.organizationType] || 'Find your organization';
  const organizationNoun = {hospital:'hospital', clinic:'clinic', ambulance_service:'ambulance service'}[data.organizationType] || 'organization';
  const selectedName = (existing ? data.existingFacilityName : data.organizationName)?.trim();
  const organizationNameDetail = data.organizationType === 'ambulance_service' ? 'Let’s get your team set up.' : 'You might already be on iVisit.';
  switch(stage){
    case 'account': return [card('account','Create your admin account','Use your work email or continue with Google.')];
    case 'organization': return [
      card('type','What type of organization?','Choose the kind of organization you manage.',Boolean(data.organizationType)),
      card('name',organizationNameTitle,organizationNameDetail,existing?Boolean(data.existingFacilityId)&&['hospital','clinic'].includes(data.organizationType):filled(data.organizationName,2)),
    ];
    case 'essentials': return [
      card('contact',`How can we reach your ${organizationNoun}?`,selectedName || 'Use an email your care team can access.',emailPattern.test(String(data.contactEmail||'').trim())),
      card('location',`Where is your ${organizationNoun}?`,selectedName || 'Choose a country.',organizationAddressReady(data)),
      card('registration',existing?'Confirm the legal name':'Registration details',existing?'Confirm the legal name and add ownership context if you have it.':(selectedName || 'Registration number is optional.'),filled(data.organizationName,2)),
    ];
    case 'review': return [
      card('summary',correction?'Review the requested changes':'Review your registration',correction?'Check the requested changes.':'Select any detail to make changes.'),
      card('evidence-intro',guidance.title,guidance.detail,true,true),
      card('evidence','Add documents','Choose a document type.',evidenceValid(data.documents)),
      card('consent',correction?'Submit requested changes':'Ready to submit?',correction?'We’ll review your changes first.':'We’ll review it before you go live.'),
    ];
    default:return [];
  }
}
