import { supabase } from '../../lib/supabase';
import { isValidUUID } from '../../lib/utils';
import { getCurrentUser } from '../authService';
import { withAudit } from '../supabaseHelpers';
import {
  SUPPORT_TICKET_CREATE_FIELDS,
  SUPPORT_TICKET_UPDATE_FIELDS,
  TABLE_NAME,
} from './constants';
import {
  normalizeSupportTicketEnum,
  pickAllowedSupportTicketFields,
} from './normalization';
import { getSupportTicket } from './queries';
import {canSubmitSupportRequest,supportPrincipalKey,supportSubmissionError,validateSupportDraft,supportReceiptMatches} from './submission';

export async function createSupportTicket(input, submission) {
  const strict=Boolean(submission);
  let attempted=false;
  try {
    if(strict){validateSupportDraft(input);if(!submission.isCurrent()||!canSubmitSupportRequest(submission.actor))throw supportSubmissionError('SUPPORT_NOT_SENT');}
    const user = await getCurrentUser(strict?{force:true,quiet:true}:undefined);
    if(strict&&(!submission.isCurrent()||!canSubmitSupportRequest(user)||supportPrincipalKey(user)!==supportPrincipalKey(submission.actor)))throw supportSubmissionError('SUPPORT_NOT_SENT');
    const payload = pickAllowedSupportTicketFields(input, SUPPORT_TICKET_CREATE_FIELDS);
    payload.user_id = payload.user_id || user?.id || null;
    payload.organization_id = payload.organization_id || user?.organization_id || null;
    payload.subject = (payload.subject || '').trim();
    payload.message = (payload.message || '').trim();
    payload.category = normalizeSupportTicketEnum('category', payload.category, 'general');
    payload.priority = normalizeSupportTicketEnum('priority', payload.priority, 'normal');
    payload.assigned_to = payload.assigned_to || null;
    payload.status = normalizeSupportTicketEnum('status', payload.status, 'open');

    if (!payload.subject) throw new Error('Support ticket subject is required');
    if (!payload.message) throw new Error('Support ticket message is required');

    return await withAudit('support_ticket.create','support_ticket',async()=>{
      if(strict&&!submission.isCurrent())throw supportSubmissionError('SUPPORT_NOT_SENT');
      attempted=true;
      try{
        const result=await supabase.from(TABLE_NAME).insert([payload]).select().single();
        if(result.error)throw result.error;
        if(strict&&!supportReceiptMatches(result.data,submission.actor,payload))throw supportSubmissionError('SUPPORT_UNCERTAIN');
        return result.data;
      }catch(error){
        // Audit logs include error.message. Never let a receiver error echo
        // the request body for a confirmed support submission.
        if(strict)throw supportSubmissionError('SUPPORT_UNCERTAIN');
        throw error;
      }
    },{category:payload.category,priority:payload.priority});
  } catch (error) {
    if(strict)throw supportSubmissionError(attempted?'SUPPORT_UNCERTAIN':'SUPPORT_NOT_SENT');
    console.error('Error creating support ticket:', error);
    throw error;
  }
}
export async function updateSupportTicket(ticketId, input) {
  try {
    const payload = pickAllowedSupportTicketFields(input, SUPPORT_TICKET_UPDATE_FIELDS);

    if (Object.prototype.hasOwnProperty.call(payload, 'subject')) {
      payload.subject = (payload.subject || '').trim();
      if (!payload.subject) {
        throw new Error('Support ticket subject cannot be empty');
      }
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'message')) {
      payload.message = (payload.message || '').trim();
      if (!payload.message) {
        throw new Error('Support ticket message cannot be empty');
      }
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'category')) {
      payload.category = normalizeSupportTicketEnum('category', payload.category);
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'priority')) {
      payload.priority = normalizeSupportTicketEnum('priority', payload.priority);
    }

    if (Object.keys(payload).length === 0) {
      return getSupportTicket(ticketId);
    }

    payload.updated_at = new Date().toISOString();

    const data = await withAudit(
      'support_ticket.update',
      'support_ticket',
      async () => {
        const result = await supabase
          .from(TABLE_NAME)
          .update(payload)
          .eq('id', ticketId)
          .select()
          .single();
        if (result.error) throw result.error;
        return result.data;
      },
      { ticket_id: ticketId, fields: Object.keys(payload) }
    );

    return data;
  } catch (error) {
    console.error(`Error updating support ticket ${ticketId}:`, error);
    throw error;
  }
}

export async function deleteSupportTicket(ticketId) {
  try {
    const deletedTicket = await withAudit(
      'support_ticket.delete',
      'support_ticket',
      async () => {
        const { data, error } = await supabase
          .from(TABLE_NAME)
          .delete()
          .eq('id', ticketId)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data?.id) {
          throw new Error(
            'Support ticket was not deleted. It may no longer exist or be available to this account.'
          );
        }
        return data;
      },
      { ticket_id: ticketId }
    );

    return deletedTicket;
  } catch (error) {
    console.error(`Error deleting support ticket ${ticketId}:`, error);
    throw error;
  }
}

export async function updateTicketStatus(ticketId, status) {
  try {
    const normalizedStatus = normalizeSupportTicketEnum('status', status);
    const data = await withAudit(
      'support_ticket.status',
      'support_ticket',
      async () => {
        const result = await supabase
          .from(TABLE_NAME)
          .update({
            status: normalizedStatus,
            updated_at: new Date().toISOString(),
          })
          .eq('id', ticketId)
          .select()
          .single();
        if (result.error) throw result.error;
        return result.data;
      },
      { ticket_id: ticketId, status: normalizedStatus }
    );

    return data;
  } catch (error) {
    console.error(`Error updating ticket status ${ticketId}:`, error);
    throw error;
  }
}

export async function assignTicket(ticketId, assignedTo) {
  try {
    // Console self-assignment uses the existing ordinary CRUD policy for a
    // platform admin. Never treat a caller-supplied profile as authority.
    const actor = await getCurrentUser({ force: true, quiet: true });
    if (actor?.role !== 'admin' || actor.id !== assignedTo ||
        !isValidUUID(ticketId) || !isValidUUID(assignedTo)) {
      throw new Error('Assignment is unavailable for this request');
    }
    const data = await withAudit(
      'support_ticket.assign',
      'support_ticket',
      async () => {
        // Include the decision preconditions in the same existing update. A
        // concurrent assignment or resolution must not be overwritten by a
        // stale open sheet, nor become an implicit reopen/reassignment.
        const result = await supabase
          .from(TABLE_NAME)
          .update({
            assigned_to: assignedTo,
            status: 'in_progress',
            updated_at: new Date().toISOString(),
          })
          .eq('id', ticketId)
          .eq('status', 'open')
          .is('assigned_to', null)
          .select()
          .maybeSingle();
        if (result.error) throw result.error;
        if (result.data?.id !== ticketId || result.data?.assigned_to !== assignedTo ||
            result.data?.status !== 'in_progress') {
          throw new Error('Assignment could not be confirmed. Refresh the request and check its current status.');
        }
        return result.data;
      },
      { ticket_id: ticketId, assigned_to: assignedTo }
    );

    return data;
  } catch (error) {
    console.error(`Error assigning ticket ${ticketId}:`, error);
    throw error;
  }
}
