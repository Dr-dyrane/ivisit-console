import { supabase } from '../../lib/supabase';
import { applyAuthFilter, getCurrentUser } from '../authService';
import { applyVisitPageFilters, applyGenericVisitSourceScope, sanitizeVisitSearchTerm } from './pageProjection';
import { searchScheduledVisitRows } from './scheduledQueries';
import { scheduledCareRelease } from '../../config/scheduledCareRelease';

const VISIT_SEARCH_SELECT = 'id,display_id,hospital_name,doctor_name,type,date,updated_at,status';
const excludedProviders = new Set(['driver','paramedic','ambulance','ambulance_service']);
const allowedRole = actor => actor && ['admin','org_admin','provider'].includes(actor.role) &&
  !(actor.role === 'provider' && excludedProviders.has(actor.provider_type));

// Search is a directory locator only: no patient join, contact, clinical,
// payment, or request payload. The canonical detail route resolves authority.
export async function searchVisitRows(term, requestedLimit=50) {
  const search = sanitizeVisitSearchTerm(term);
  if (search.length < 2) return [];
  const actor = await getCurrentUser({quiet:true});
  if (!allowedRole(actor)) return [];
  if (actor.role === 'org_admin' && (!actor.organization_id || !Array.isArray(actor.hospital_ids) || !actor.hospital_ids.length)) return [];
  const limit = Math.max(1, Math.min(50, Number(requestedLimit) || 50));
  let query = supabase.from('visits').select(VISIT_SEARCH_SELECT);
  query = applyAuthFilter(query, actor, { userIdField:'user_id',orgIdField:'hospital_id',providerIdField:'doctor_name',resourceType:'visit' });
  query = applyGenericVisitSourceScope(query);
  query = applyVisitPageFilters(query, {search});
  const generic = query.order('updated_at',{ascending:false}).order('id',{ascending:true}).limit(limit);
  const scheduled = scheduledCareRelease.scheduledVisitReads ? searchScheduledVisitRows(search,limit) : Promise.resolve([]);
  const [{data,error}, scheduledRows] = await Promise.all([generic, scheduled]);
  if (error) throw error;
  const historyRows = (data||[]).map(row=>({...row, sourceKind:'visit_history'}));
  // Fair bounded disclosure of both sources, without fabricating a cross-lane
  // clinical priority or letting a full history page hide all appointments.
  const rows=[];
  for(let index=0;index<Math.max(historyRows.length,scheduledRows.length)&&rows.length<limit;index++){
    if(historyRows[index]) rows.push(historyRows[index]);
    if(scheduledRows[index]&&rows.length<limit) rows.push(scheduledRows[index]);
  }
  return rows;
}
