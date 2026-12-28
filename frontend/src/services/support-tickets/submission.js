import {SUPPORT_TICKET_CATEGORIES,SUPPORT_TICKET_PRIORITIES} from './constants';

export const canSubmitSupportRequest = profile => Boolean(profile?.id && profile.is_active!==false && ['admin','org_admin','provider'].includes(profile.role));
export const supportPrincipalKey = profile => JSON.stringify([profile?.id||null,profile?.role||null,profile?.organization_id||null,profile?.is_active!==false]);
export const supportSubmissionActor = profile => ({id:profile?.id,role:profile?.role,organization_id:profile?.organization_id||null});

export function supportSubmissionError(code) {
  const message=code==='SUPPORT_NOT_SENT'?'Request was not sent. Check your access and try again.':'Submission could not be confirmed. Check Support before creating another request.';
  return Object.assign(new Error(message),{code});
}
export function validateSupportDraft(input) {
  if(!input||Object.keys(input).some(key=>!['subject','message','category','priority'].includes(key)))throw supportSubmissionError('SUPPORT_NOT_SENT');
  const subject=typeof input.subject==='string'?input.subject.trim():'';
  const message=typeof input.message==='string'?input.message.trim():'';
  if(!subject||!message||subject.length>160||message.length>4000||
    !SUPPORT_TICKET_CATEGORIES.includes(input.category)||!SUPPORT_TICKET_PRIORITIES.includes(input.priority))throw supportSubmissionError('SUPPORT_NOT_SENT');
  return {subject,message,category:input.category,priority:input.priority};
}
export function supportReceiptMatches(receipt, actor, draft) {
  return Boolean(receipt?.id && /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(receipt.id) &&
    receipt.user_id===actor.id && (receipt.organization_id||null)===(actor.organization_id||null) &&
    receipt.status==='open' && receipt.assigned_to===null &&
    ['subject','message','category','priority'].every(key=>receipt[key]===draft[key]));
}
