/**
 * Facility Verification Service
 * 
 * @description
 * Handles verification of facilities (hospitals, clinics, etc.) that register
 * through onboarding. Uses hospitals.verification_status column.
 * 
 * Verification Flow:
 * 1. Facility registers via onboarding -> verification_status = 'pending'
 * 2. Admin reviews in Approvals -> approves/rejects
 * 3. Status updates to 'verified' or 'rejected'
 * 
 * @see migrations/20260202180000_id_beautification_system.sql
 */

import { supabase } from '../lib/supabase';
import { getCurrentUser } from './authService';
import { isAdmin, AuthorizationError, logAuthorizationEvent, handleServiceError } from './rbacPatterns';
import { getDisplayIds } from './displayIdService';

import { verificationReadScope, applyVerificationReadScope, verifiedCount } from './verificationReadScope';

const TABLE_NAME = 'hospitals';

export async function getOnboardingCorrectionDraft(organizationId) {
    const [{ data: organization, error: organizationError }, { data: claims, error: claimsError }] =
        await Promise.all([
            supabase
                .from('organizations')
                .select('id,name,organization_type,registration_number,contact_email,contact_phone,address,city,state,rejection_reason,created_by')
                .eq('id', organizationId)
                .single(),
            supabase
                .from('organization_facility_claims')
                .select('id,facility_id,status,claim_note,review_note,created_at')
                .eq('organization_id', organizationId)
                .order('created_at', { ascending: true })
                .limit(1),
        ]);
    if (organizationError) throw organizationError;
    if (claimsError) throw claimsError;

    return {
        organization,
        claim: claims?.[0] || null,
    };
}

const facilityRead = (query, scope, filters = {}) => applyVerificationReadScope(query, scope, {
    search: filters.search, searchColumns: ['name', 'address'], createdAt: filters.created_at,
});

const readFacilityVerificationStats = async ({ scope, filters = {}, recentPendingSince = null } = {}) => {
    const base = () => facilityRead(supabase.from(TABLE_NAME).select('id', { count: 'exact', head: true }), scope, filters);
    const queries = [
        base(), base().eq('verification_status', 'pending'),
        base().eq('verification_status', 'verified'), base().eq('verification_status', 'rejected'),
    ];
    if (recentPendingSince) queries.push(base().eq('verification_status', 'pending').gte('created_at', recentPendingSince));
    const results = await Promise.all(queries);
    const counts = results.map(result => result.error ? null : verifiedCount(result.count));
    return { total: counts[0], pending: counts[1], verified: counts[2], approved: counts[2], rejected: counts[3],
        ...(recentPendingSince ? { recentPending: counts[4] } : {}) };
};

export const selectFacilityReviewClaims = (facilities, claims) => {
    const owners = new Map(facilities.map((facility) => [facility.id, facility.organization_id]));
    const active = new Set(['pending', 'changes_requested', 'approved']);
    const selected = new Map();
    for (const claim of claims) {
        if (!owners.has(claim.facility_id)) continue;
        const owner = owners.get(claim.facility_id);
        // Never attach another organization's terminal claim to an owned dossier.
        if (owner && claim.organization_id !== owner) continue;
        const prior = selected.get(claim.facility_id);
        if (!prior || (active.has(claim.status) && !active.has(prior.status))) {
            selected.set(claim.facility_id, claim);
        }
    }
    return selected;
};
const enrichOnboardingReview = async (facilities = []) => {
    if (!facilities.length) return facilities;

    const facilityIds = facilities.map((facility) => facility.id);
    const { data: claims, error: claimsError } = await supabase
        .from('organization_facility_claims')
        .select('*')
        .in('facility_id', facilityIds)
        .order('created_at', { ascending: false });
    if (claimsError) throw claimsError;

    const claimByFacility = selectFacilityReviewClaims(facilities, claims || []);

    const organizationIds = [...new Set(facilities
        .map((facility) => (
            facility.organization_id || claimByFacility.get(facility.id)?.organization_id
        ))
        .filter(Boolean))];

    if (!organizationIds.length) {
        return facilities.map((facility) => ({
            ...facility,
            onboarding_organization: null,
            facility_claim: claimByFacility.get(facility.id) || null,
            verification_documents: [],
        }));
    }

    const [{ data: organizations, error: organizationsError }, { data: evidence, error: evidenceError }] =
        await Promise.all([
            supabase
                .from('organizations')
                .select('id, display_id, name, organization_type, registration_number, contact_email, contact_phone, address, city, state, verification_status, rejection_reason, verified_at, verified_by, created_at, updated_at')
                .in('id', organizationIds),
            supabase
                .from('organization_verification_documents')
                .select('id, organization_id, facility_id, facility_claim_id, document_type, original_name, mime_type, size_bytes, review_status, reviewed_at, reviewed_by, rejection_reason, created_at')
                .in('organization_id', organizationIds)
                .order('created_at', { ascending: true }),
        ]);

    if (organizationsError) throw organizationsError;
    if (evidenceError) throw evidenceError;

    const organizationById = new Map((organizations || []).map((organization) => [organization.id, organization]));
    return facilities.map((facility) => {
        const claim = claimByFacility.get(facility.id) || null;
        const organizationId = facility.organization_id || claim?.organization_id || null;
        return {
            ...facility,
            onboarding_organization: organizationById.get(organizationId) || null,
            facility_claim: claim,
            verification_documents: (evidence || []).filter((document) => (
                document.organization_id === organizationId
                && (
                    document.facility_id === facility.id
                    || document.facility_claim_id === claim?.id
                )
            )),
        };
    });
};

/**
 * Get facility verification queue
 * @param {Object} filters - status, search, page, limit
 * @returns {Promise<Object>} Queue data with pagination
 */
export async function getOrgVerificationQueue(filters = {}) {
    try {
        const user = await getCurrentUser();
        const role = user?.role || 'viewer';

        // Admin and org_admin can read Approvals. Mutations stay admin-only.
        if (!['admin', 'org_admin'].includes(role)) {
            throw new AuthorizationError(
                'Admin or Org Admin access required for facility approvals',
                'org_verification',
                'getQueue'
            );
        }

        const scope = verificationReadScope(user,filters.organizationId);
        if (!scope) throw new AuthorizationError('Approval scope unavailable', 'org_verification', 'getQueue');
        const {
            status = 'pending', // pending, verified, rejected, all
            search = '',
            page = 1,
            limit = 12,
            orderBy = 'created_at',
            orderDirection = 'asc' // Show oldest first for pending
        } = filters;

        // Build query
        let query = facilityRead(supabase.from(TABLE_NAME).select('*', { count: 'exact' }), scope, filters);

        // Apply status filter. UI says approved; storage uses verified.
        const normalizedStatus = status === 'approved' ? 'verified' : status;
        if (normalizedStatus !== 'all') {
            query = query.eq('verification_status', normalizedStatus);
        }


        // Apply ordering
        query = query.order(orderBy, { ascending: orderDirection === 'asc' });

        // Apply pagination
        const offset = (page - 1) * limit;
        query = query.range(offset, offset + limit - 1);

        const { data, error, count } = await query;
        if (error) throw error;

        // Enrich with display IDs (ORG-XXXXXX)
        let enrichedData = await enrichOnboardingReview(data || []);
        if (enrichedData.length > 0) {
            const orgIds = enrichedData.map(org => org.id);
            const displayIds = await getDisplayIds(orgIds, { quiet: filters.quiet });
            enrichedData = enrichedData.map(org => ({
                ...org,
                display_id: displayIds.get(org.id) || null
            }));
        }

        if (verifiedCount(count) === null) throw new Error('Approval queue count unavailable');
        const stats = await readFacilityVerificationStats({ scope, filters });

        logAuthorizationEvent('org_verification', 'getQueue', null, true);

        return {
            data: enrichedData,
            stats,
            pagination: {
                page,
                limit,
                total: count || 0,
                totalPages: Math.ceil((count || 0) / limit)
            }
        };

    } catch (error) {
        return handleServiceError(error, 'org_verification', 'getQueue');
    }
}

/**
 * Verify or reject a facility
 * @param {string} hospitalId - Facility/Hospital ID
 * @param {boolean} approved - true = verify, false = reject
 * @param {string} notes - Optional admin notes
 * @returns {Promise<Object>} Updated organization
 */
export async function verifyOrganization(hospitalId, approved, notes = '') {
    try {
        // Admin check
        const adminCheck = await isAdmin();
        if (!adminCheck) {
            throw new AuthorizationError(
                'Admin access required for organization verification',
                'org_verification',
                'verify'
            );
        }

        // Get org info for audit
        const { data: org, error: fetchError } = await supabase
            .from(TABLE_NAME)
            .select('name, address, type')
            .eq('id', hospitalId)
            .maybeSingle();

        if (fetchError) throw fetchError;
        if (!org) throw new Error('Facility not found');

        // Update verification status via SECURITY DEFINER RPC (hospitals has no
        // direct write RLS policy; a raw .update() is silently denied). Reuses the
        // update_hospital_by_admin RPC, which now preserves arrays on omitted keys
        // (COALESCE), so no client-side array merge is needed.
        const newStatus = approved ? 'verified' : 'rejected';
        const payload = {
            verification_status: newStatus,
            verified: approved // Keep boolean in sync
        };
        const { data: rpcResult, error } = await supabase.rpc('update_hospital_by_admin', {
            target_hospital_id: hospitalId,
            payload
        });

        if (error) throw error;
        if (rpcResult && rpcResult.success === false) {
            throw new Error(rpcResult.error || 'Facility verification failed');
        }

        // Re-read the updated row so callers keep receiving the facility object
        // (the RPC returns { success, id }, not the full row).
        const { data, error: readError } = await supabase
            .from(TABLE_NAME)
            .select()
            .eq('id', hospitalId)
            .maybeSingle();

        if (readError) throw readError;

        logAuthorizationEvent(
            'org_verification',
            'verify',
            hospitalId,
            true,
            `${approved ? 'Approved' : 'Rejected'} facility: ${org.name}${notes ? ` - ${notes}` : ''}`
        );

        return data;

    } catch (error) {
        return handleServiceError(error, 'org_verification', 'verify');
    }
}

/**
 * Platform-only, on-demand private document view. Listing stays metadata-only.
 * Canonical Storage RLS authorizes the signed request, not the UI gate.
 */
export async function getPrivateVerificationDocumentUrl(documentId, facilityId) {
    const unavailable = () => new Error('Document could not be opened.');
    if (!(await isAdmin()) || !documentId || !facilityId) {
        throw new Error('Platform admin access required to view verification evidence.');
    }
    const { data: document, error: documentError } = await supabase
        .from('organization_verification_documents')
        .select('id,organization_id,facility_id,facility_claim_id,uploaded_by,storage_path')
        .eq('id', documentId)
        .maybeSingle();
    if (documentError || !document?.organization_id || !document?.uploaded_by || !document?.storage_path) throw unavailable();

    // Re-prove the requested dossier with persisted ownership/claim fields.
    if (document.facility_claim_id) {
        const { data: claim, error: claimError } = await supabase
            .from('organization_facility_claims')
            .select('id,facility_id,organization_id')
            .eq('id', document.facility_claim_id)
            .maybeSingle();
        if (claimError || claim?.facility_id !== facilityId
            || claim.organization_id !== document.organization_id
            || (document.facility_id && document.facility_id !== facilityId)) throw unavailable();
    } else {
        if (document.facility_id !== facilityId) throw unavailable();
        const { data: facility, error: facilityError } = await supabase
            .from(TABLE_NAME)
            .select('id,organization_id')
            .eq('id', facilityId)
            .maybeSingle();
        if (facilityError || facility?.organization_id !== document.organization_id) throw unavailable();
    }
    const storagePath = document.storage_path;
    if (!storagePath.startsWith('onboarding/' + document.uploaded_by + '/')
        || storagePath.includes('..') || !/\.(pdf|jpe?g|png)$/i.test(storagePath)) throw unavailable();
    // Keep the short-lived URL out of React state, telemetry, logs and the queue.
    const { data, error } = await supabase.storage.from('documents').createSignedUrl(storagePath, 60);
    if (error || !data?.signedUrl) throw unavailable();
    try {
        const url = new URL(data.signedUrl);
        const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
        if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) throw unavailable();
        return url.href;
    } catch {
        throw unavailable();
    }
}
export async function reviewOrganizationEvidence(documentId, decision, note = '', expected = null) {
    const actor = await getCurrentUser({force:true, quiet:true});
    const expectedStatus = {accept:'accepted',approve:'accepted',reject:'rejected',request_changes:'changes_requested'}[decision];
    if (actor?.role !== 'admin' || !actor.id || !documentId || !expectedStatus)
        throw new Error('Platform admin and a valid evidence decision are required.');
    const reviewed = expected?.document;
    const keys = ['id','organization_id','facility_id','facility_claim_id','review_status','reviewed_at','reviewed_by','rejection_reason'];
    if (!reviewed || reviewed.id !== documentId || !reviewed.organization_id || !reviewed.review_status
        || !keys.every(key => Object.prototype.hasOwnProperty.call(reviewed,key) && reviewed[key] !== undefined))
        throw new Error('EVIDENCE_REVIEW_REFRESH_REQUIRED: reopen evidence review.');
    const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
    if (sessionError || (expected.actorId && expected.actorId !== actor.id) || sessionData?.session?.user?.id !== actor.id)
        throw new Error('Evidence review unavailable.');
    const revision = Object.fromEntries(keys.map(key => [key,reviewed[key]]));
    const normalizedNote = typeof note === 'string' ? note.trim() || null : null;
    const { data, error } = await supabase.rpc('review_organization_verification_document_checked', {
        p_document_id: documentId,
        p_decision: decision,
        p_note: normalizedNote,
        p_expected_revision: revision,
    });
    if (error) throw error;
    if (data?.success !== true || data.documentId !== documentId || data.status !== expectedStatus
        || data.reviewedBy !== actor.id || !data.reviewedAt || data.organizationId !== reviewed.organization_id
        || data.facilityId !== reviewed.facility_id || data.facilityClaimId !== reviewed.facility_claim_id
        || data.rejectionReason !== (expectedStatus === 'accepted' ? null : normalizedNote))
        throw new Error('Evidence review was not reflected.');
    return data;
}

export async function reviewFacilityClaim(claimId, decision, note = '', reviewed = null) {
    // December additional-claim path retains its existing canonical receiver.
    // Never route an absent, unknown or initial record to that legacy path.
    if (!reviewed || reviewed.id !== claimId || typeof reviewed.additional_facility_claim !== 'boolean')
        throw new Error('CLAIM_REVIEW_REFRESH_REQUIRED: reopen claim review.');
    if (reviewed.additional_facility_claim === true) {
        const { data, error } = await supabase.rpc('review_console_facility_claim', {
            p_claim_id: claimId, p_decision: decision, p_note: note || null,
        });
        if (error) throw error;
        if (!data?.success) throw new Error('Facility claim review was not reflected.');
        return data;
    }
    const actor = await getCurrentUser({force:true, quiet:true});
    const status = {approve:'approved',reject:'rejected',request_changes:'changes_requested'}[decision];
    if (actor?.role !== 'admin' || !actor.id || !status) throw new Error('Platform admin and a valid claim decision are required.');
    const keys=['id','organization_id','facility_id','submitted_by','additional_facility_claim','status','claim_note','review_note','reviewed_at','reviewed_by','updated_at'];
    if (!reviewed.organization_id || !reviewed.facility_id || !reviewed.submitted_by || !reviewed.updated_at || !reviewed.status
        || !keys.every(key=>Object.prototype.hasOwnProperty.call(reviewed,key) && reviewed[key] !== undefined))
        throw new Error('CLAIM_REVIEW_REFRESH_REQUIRED: reopen claim review.');
    const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
    if (sessionError || sessionData?.session?.user?.id!==actor.id) throw new Error('Facility claim review unavailable.');
    const revision=Object.fromEntries(keys.map(key=>[key,reviewed[key]]));
    const normalizedNote=typeof note==='string'?note.trim()||null:null;
    const {data,error}=await supabase.rpc('review_initial_facility_claim_checked',{
        p_claim_id:claimId,p_decision:decision,p_note:normalizedNote,p_expected_revision:revision,
    });
    if(error)throw error;
    if(data?.success!==true || data.claimId!==claimId || data.organizationId!==reviewed.organization_id
       || data.facilityId!==reviewed.facility_id || data.status!==status || data.reviewedBy!==actor.id
       || !data.reviewedAt || !data.updatedAt || data.reviewNote!==normalizedNote
       || data.facilityOwnershipLinked!==(status==='approved'))
        throw new Error('Facility claim review was not reflected.');
    return data;
}

export async function reviewOnboardingOrganization(organizationId, decision, note = '', reviewed = null) {
    const actor = await getCurrentUser({force:true, quiet:true});
    const status = { approve: 'verified', reject: 'rejected', request_changes: 'changes_requested' }[decision];
    if (actor?.role !== 'admin' || !actor.id || !status) throw new Error('Platform admin and a valid organization decision are required.');
    const revisionKeys = ['id', 'updated_at', 'verification_status', 'verified_at', 'verified_by', 'rejection_reason'];
    if (!reviewed || reviewed.id !== organizationId || !reviewed.updated_at || !reviewed.verification_status
        || !revisionKeys.every(key => Object.prototype.hasOwnProperty.call(reviewed, key) && reviewed[key] !== undefined))
        throw new Error('ORGANIZATION_REVIEW_REFRESH_REQUIRED: reopen review.');
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || sessionData?.session?.user?.id !== actor.id) throw new Error('Organization review unavailable.');
    const revision = Object.fromEntries(revisionKeys.map(key => [key, reviewed[key]]));
    const expectedNote = typeof note === 'string' ? note.trim() || null : null;
    const { data, error } = await supabase.rpc('review_console_organization_checked', {
        p_organization_id: organizationId,
        p_decision: decision,
        p_note: expectedNote,
        p_expected_revision: revision,
    });
    if (error) throw error;
    if (data?.success !== true || data.organizationId !== organizationId || data.status !== status || !data.updatedAt
        || (status === 'verified'
            ? !data.verifiedAt || data.verifiedBy !== actor.id || data.rejectionReason !== null
            : data.verifiedAt !== null || data.verifiedBy !== null || data.rejectionReason !== expectedNote))
        throw new Error('Organization review was not reflected.');
    return data;
}

/**
 * Get facility verification stats
 * @returns {Promise<Object>} Stats object
 */
export async function getOrgVerificationStats() {
    try {
        const adminCheck = await isAdmin();
        if (!adminCheck) {
            throw new AuthorizationError(
                'Admin access required for verification stats',
                'org_verification',
                'getStats'
            );
        }

        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const scope = verificationReadScope(await getCurrentUser());
        if (!scope) throw new AuthorizationError('Approval scope unavailable', 'org_verification', 'getStats');
        const stats = await readFacilityVerificationStats({
            scope, recentPendingSince: weekAgo.toISOString(),
        });

        logAuthorizationEvent('org_verification', 'getStats', null, true);
        return stats;

    } catch (error) {
        return handleServiceError(error, 'org_verification', 'getStats');
    }
}

/**
 * Subscribe to facility verification queue updates
 * @param {Function} callback - Callback for updates
 * @returns {Function} Unsubscribe function
 */
export function subscribeToOrgVerificationQueue(callback) {
    const channel = supabase
        .channel('org_verification_queue')
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: TABLE_NAME,
                filter: 'verification_status=eq.pending'
            },
            (payload) => {
                if (payload.new) {
                    callback(payload.new, payload.eventType);
                }
            }
        )
        .subscribe();

    return () => supabase.removeChannel(channel);
}

// Dedicated request-only retirement projection, never the facility verification
// receiver or an ownership claim. It remains disabled until App staging parity.
export { listHospitalRetirementReviews, resolveHospitalRetirementReview } from './hospitals/retirementReview';
