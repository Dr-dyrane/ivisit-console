/**
 * Emergency Response Service
 * Handles scoped dispatch and response coordination
 * Bridges app requests with console response actions
 */

import { supabase, demoPreviewEnabled } from '../lib/supabase';
import { getCurrentUser } from './authService';
import { getAmbulance } from './ambulancesService';
import { getEmergencyActionState } from '../utils/emergencyActions';
import {getEmergencyRequest,getCurrentResponderAssignment} from './emergency/detailProjection';
import {acceptEmergencyRequest} from './emergency/lifecycleCommands';
import {listIviDispatchRequests} from './emergency/listQueries';
import {isValidUUID} from '../lib/utils';
import { extractCoordinatePair } from '../utils/emergencyRequestMapper';
import { throwIfQueryAborted } from './queryAbort';

const DISPATCH_RADIUS_KM = 50;
const DISPATCH_CANDIDATE_LIMIT = 50;

const normalizeType = (value) => String(value || '').trim().toLowerCase();

const getActorHospitalIds = (actor) => new Set(
  Array.isArray(actor?.hospital_ids) ? actor.hospital_ids.filter(Boolean) : []
);

const assertDispatchRequestScope = (actor, emergencyDetails) => {
  if (actor?.role === 'admin') return;
  if (!['org_admin', 'dispatcher'].includes(actor?.role)) {
    throw new Error('This role cannot dispatch emergency requests.');
  }
  const hospitalIds = getActorHospitalIds(actor);
  const ownsFacility = Boolean(
    emergencyDetails?.hospital_id && hospitalIds.has(emergencyDetails.hospital_id)
  );
  const ownsDispatch = Boolean(
    actor?.organization_id
    && emergencyDetails?.dispatch_organization_id === actor.organization_id
  );
  if (!ownsFacility && !ownsDispatch) {
    throw new Error('This request is outside your dispatch organization.');
  }
};

const ambulanceIsWithinActorScope = (ambulance, actor) => {
  if (actor?.role === 'admin') return true;
  if (!['org_admin', 'dispatcher'].includes(actor?.role) || !actor?.organization_id) return false;

  const hospitalIds = getActorHospitalIds(actor);
  if (ambulance?.organization_id) {
    return ambulance.organization_id === actor.organization_id;
  }
  return Boolean(ambulance?.hospital_id && hospitalIds.has(ambulance.hospital_id));
};

const getDispatchErrorMessage = (result, fallback) => {
  const code = String(result?.code || '').toUpperCase();
  if (code === 'NO_AMBULANCE_AVAILABLE' || code === 'AMBULANCE_UNAVAILABLE') {
    return 'No eligible ambulance is currently available.';
  }
  if (code === 'AMBULANCE_NOT_READY' || code === 'RESPONDER_NOT_READY') {
    return 'No staffed ambulance with fresh location is ready for this request.';
  }
  if (code === 'PAYMENT_NOT_CONFIRMED') {
    return 'Payment must be confirmed before a responder offer can be sent.';
  }
  if (code === 'RESPONDER_PREVIOUSLY_RELEASED') {
    return 'That responder has already been released from this request.';
  }
  if (code === 'REQUEST_TERMINAL' || code === 'INVALID_TRANSITION') {
    return 'This request changed state and is no longer ready for that action.';
  }
  return fallback;
};

const DISPATCH_PUBLIC_MESSAGES = [
  /^Authentication required$/,
  /^This role cannot dispatch/,
  /^This request changed state/,
  /^This request is outside your dispatch organization\.$/,
  /^No eligible ambulance/,
  /^No staffed ambulance/,
  /^Payment must be confirmed/,
  /^That responder has already been released/,
  /^A valid request location/,
  /^Ambulance matching is temporarily unavailable\.$/,
  /^The request could not be dispatched\.$/,
  /^The bed request could not be accepted\.$/,
];

const getPublicDispatchError = (error) => {
  const message = String(error?.message || '');
  return DISPATCH_PUBLIC_MESSAGES.some((pattern) => pattern.test(message))
    ? error
    : new Error('Request dispatch is temporarily unavailable.');
};

/**
 * Dispatch through the canonical receiver after selecting the nearest
 * RLS-visible available ambulance. Client-generated ETA, hospital, doctor, and
 * bed assignments are never presented as backend truth.
 */
export async function dispatchEmergency(emergencyId, emergencyDetails) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Authentication required');
    const actionState = getEmergencyActionState(emergencyDetails);
    if (!actionState.canDispatch) {
      throw new Error('This request changed state and is not ready to dispatch.');
    }

    const serviceType = String(
      emergencyDetails?.service_type ||
      emergencyDetails?.serviceType ||
      emergencyDetails?.emergency_type ||
      'ambulance'
    ).toLowerCase();
    const isBedFlow = serviceType === 'bed';
    const targetHospital = emergencyDetails?.hospital_id
      ? {
          id: emergencyDetails.hospital_id,
          name: emergencyDetails.hospital_name || null,
        }
      : null;

    assertDispatchRequestScope(user, emergencyDetails);

    if (isBedFlow && !targetHospital?.id) {
      throw new Error('Assign a facility before accepting this bed request.');
    }

    // Dispatch through the canonical RPC boundary.
    let dispatchedEmergency = null;
    let assignedAmbulance = null;
    let assignment = null;
    if (isBedFlow) {
      const { data: updateResult, error } = await supabase.rpc('console_accept_bed_emergency', {
        p_request_id: emergencyId,
        p_hospital_id: targetHospital?.id || null,
        p_bed_number: emergencyDetails?.bed_number || null,
      });
      if (error) throw error;
      if (!updateResult?.success || !updateResult?.request) {
        throw new Error(getDispatchErrorMessage(updateResult, 'The bed request could not be accepted.'));
      }
      dispatchedEmergency = updateResult.request;
    } else {
      assignedAmbulance = await findNearestAvailableAmbulance(
        emergencyId,
        emergencyDetails,
        user
      );

      const { data: dispatchResult, error } = await supabase.rpc('console_dispatch_emergency', {
        p_request_id: emergencyId,
        p_ambulance_id: assignedAmbulance.id,
        p_hospital_id: targetHospital?.id || null,
        p_hospital_name: targetHospital?.name || null,
        p_bed_number: emergencyDetails?.bed_number || null,
      });

      if (error) throw error;
      if (!dispatchResult?.success) {
        throw new Error(getDispatchErrorMessage(dispatchResult, 'The request could not be dispatched.'));
      }
      dispatchedEmergency = dispatchResult.request || null;
      assignment = {
        id: dispatchResult.assignment_id || null,
        status: dispatchResult.assignment_status || 'offered',
        responderId: dispatchResult.responder_id || null,
        ambulanceId: dispatchResult.ambulance_id || assignedAmbulance.id,
        offerExpiresAt: dispatchResult.offer_expires_at || null,
      };
    }

    return {
      success: true,
      outcome: isBedFlow ? 'bed_accepted' : 'offer_sent',
      awaitingResponder: !isBedFlow && assignment?.status === 'offered',
      emergency: dispatchedEmergency,
      assignment,
      assignments: {
        ambulance: assignedAmbulance,
        hospital: targetHospital,
        doctor: null,
        bed: emergencyDetails?.bed_number
          ? { bedNumber: emergencyDetails.bed_number, hospitalId: targetHospital?.id || null }
          : null,
      }
    };

  } catch (error) {
    console.error('Emergency dispatch failed:', error);
    throw getPublicDispatchError(error);
  }
}

async function findNearestAvailableAmbulance(emergencyId, emergencyDetails, actor, {check=()=>{},strictProof=false}={}) {
  check();
  const coordinates = extractCoordinatePair(
    emergencyDetails?.patient_location,
    emergencyDetails?.pickup_location,
    emergencyDetails?.location
  );
  if (!coordinates) {
    throw new Error('A valid request location is required before automatic dispatch.');
  }

  const { data, error } = await supabase.rpc('nearby_ambulances', {
    user_lat: coordinates.lat,
    user_lng: coordinates.lng,
    radius_km: DISPATCH_RADIUS_KM,
  });
  check();
  if (error) {
    console.error('Nearest ambulance lookup failed:', error);
    throw new Error('Ambulance matching is temporarily unavailable.');
  }

  if(strictProof&&!Array.isArray(data))throw new Error('Ambulance matching is temporarily unavailable.');
  const nearbyCandidates = (data || []).slice(0, DISPATCH_CANDIDATE_LIMIT);
  let incomplete=false;
  for (const candidate of nearbyCandidates) {
    check();
    if(strictProof&&!isValidUUID(candidate?.id)){incomplete=true;continue;}
    const ambulance = await getAmbulance(candidate.id);
    check();
    if(strictProof&&(!ambulance||ambulance.id!==candidate.id)){incomplete=true;continue;}
    if (!ambulance || normalizeType(ambulance.status) !== 'available') continue;
    if (!ambulanceIsWithinActorScope(ambulance, actor)) continue;

    const { data: readiness, error: readinessError } = await supabase.rpc(
      'get_ambulance_dispatch_readiness',
      {
        p_ambulance_id: ambulance.id,
        p_request_id: emergencyId,
      },
    );
    check();
    if (readinessError) {
      incomplete=true;
      console.warn('Ambulance readiness check failed:', readinessError);
      continue;
    }
    // Type aliases are part of the server readiness contract (for example,
    // advanced/ALS and critical/CCT). Do not maintain a second client matcher.
    if(strictProof&&typeof readiness?.ready!=='boolean'){incomplete=true;continue;}
    if (!readiness?.ready) continue;

    return {
      ...ambulance,
      dispatch_readiness: readiness,
      distance_km: Number.isFinite(Number(candidate.distance)) ? Number(candidate.distance) : null,
    };
  }

  if(strictProof&&(incomplete||data.length>DISPATCH_CANDIDATE_LIMIT))throw new Error('Ambulance matching is temporarily unavailable.');
  const noMatch=new Error(`No eligible ambulance is available within ${DISPATCH_RADIUS_KM} km.`);
  noMatch.code='NO_ELIGIBLE_AMBULANCE';
  throw noMatch;
}

/**
 * Publish assignment-bound telemetry through the canonical responder command.
 */
export async function reportResponderTelemetry({
  ambulanceId,
  requestId = null,
  assignmentId = null,
  sequence,
  observedAt,
  location,
  heading = null,
  accuracyMeters = null,
} = {}) {
  try {
    if (!ambulanceId || !Number.isInteger(sequence) || sequence <= 0 || !observedAt || !location) {
      throw new Error('Complete responder telemetry context is required.');
    }
    if (Boolean(requestId) !== Boolean(assignmentId)) {
      throw new Error('Request and assignment must be reported together.');
    }

    const { data: commandResult, error } = await supabase.rpc('report_responder_telemetry', {
      p_payload: {
        ambulance_id: ambulanceId,
        request_id: requestId,
        assignment_id: assignmentId,
        sequence,
        observed_at: observedAt,
        location,
        heading,
        accuracy_meters: accuracyMeters,
      },
    });

    if (error) throw error;
    if (!commandResult?.success) {
      throw new Error(commandResult?.error || 'Responder location update failed');
    }

    return commandResult;
  } catch (error) {
    console.error('Failed to report responder telemetry:', error);
    throw error;
  }
}

export async function getResponderTelemetryState(requestId) {
  const { data, error } = await supabase.rpc('get_responder_telemetry_state', {
    p_request_id: requestId,
  });
  if (error) throw error;
  if (!data?.success) throw new Error(data?.error || 'Responder telemetry is unavailable');
  return data;
}

export async function updateResponderLocation(context) {
  if (!context || typeof context !== 'object' || Array.isArray(context)) {
    throw new Error('Responder location now requires ambulance, request, assignment, and sequence context.');
  }
  return reportResponderTelemetry(context);
}

/**
 * Complete emergency response
 */
export async function completeEmergency(emergencyId, emergencyDetails = null) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Authentication required');
    if (emergencyDetails && !getEmergencyActionState(emergencyDetails).canComplete) {
      throw new Error('This request changed state and is not ready to complete.');
    }
    const serviceType = normalizeType(emergencyDetails?.service_type);
    if (serviceType === 'ambulance' && user.role !== 'provider') {
      throw new Error('The assigned responder must complete an ambulance request.');
    }
    if (
      serviceType === 'ambulance'
      && (!emergencyDetails?.responder_id || emergencyDetails.responder_id !== user.id)
    ) {
      throw new Error('Only the assigned responder can complete this request.');
    }

    const receiver = serviceType === 'ambulance'
      ? 'responder_complete_emergency'
      : 'console_complete_emergency';
    const { data, error } = await supabase.rpc(receiver, {
      p_request_id: emergencyId
    });
    if (error) throw error;
    if (!data?.success) throw new Error(data?.error || 'Emergency completion failed');

    return { success: true, emergency: data?.request || null };
  } catch (error) {
    console.error('Failed to complete emergency:', error);
    const message = String(error?.message || '');
    if (/^This request changed state/.test(message)) throw error;
    if (/^The assigned responder/.test(message)) throw error;
    if (/^Only the assigned responder/.test(message)) throw error;
    throw new Error('Request completion is temporarily unavailable.');
  }
}

// Ivi's execution lane is explicitly isolated Demo until hosted authorization
// and real-device review have passed. A model cannot supply IDs or confirm.
export const canOfferIviDispatch=profile=>Boolean(demoPreviewEnabled&&profile?.id&&profile.is_active!==false&&
  ['admin','org_admin','dispatcher'].includes(profile.role)&&(profile.role==='admin'||profile.organization_id));
const safeLabel=value=>typeof value==='string'&&/^[A-Za-z0-9 -]{1,48}$/.test(value)?value:null;
const sameIviActor=(user,scope)=>canOfferIviDispatch(user)&&user.id===scope?.id&&user.role===scope?.role&&
  (user.organization_id||null)===(scope?.organization_id||null)&&
  (user.role==='admin'||Array.isArray(user.hospital_ids));
const assertIviReady=(user,scope,request)=>{
  if(!sameIviActor(user,scope))throw new Error('Dispatch access changed.');
  if(!request||request.service_type!=='ambulance'||request.status!=='in_progress'||
     !['paid','completed'].includes(request.payment_status)||request.current_responder_assignment_id||request.ambulance_id||
     !getEmergencyActionState(request).canDispatch)throw new Error('Request is no longer ready for a responder offer.');
  assertDispatchRequestScope(user,request);
};
export async function listIviOfferRequests(scope,abortSignal){
  if(!canOfferIviDispatch(scope))return {availability:'denied'};
  return listIviDispatchRequests({expectedScope:scope,abortSignal});
}
export async function prepareIviResponderOffer(scope,requestId,{signal,isCurrent=()=>true}={}){
  const check=()=>{throwIfQueryAborted(signal);if(!isCurrent())throw new DOMException('Stopped','AbortError');};
  check();
  if(!canOfferIviDispatch(scope)||!isValidUUID(requestId))throw new Error('Dispatch access unavailable.');
  const user=await getCurrentUser({force:true,quiet:true});
  check();
  if(!sameIviActor(user,scope))throw new Error('Dispatch access changed.');
  const request=await getEmergencyRequest(requestId);
  check();
  if(request?.id!==requestId)throw new Error('Selected request no longer matches.');
  assertIviReady(user,scope,request);
  // The request read can outlive a principal or facility change. Reauthorize
  // before exposing even the first candidate lookup, not only before mutation.
  const refreshedActor=await getCurrentUser({force:true,quiet:true});
  check();
  assertIviReady(refreshedActor,scope,request);
  let candidate;
  try{candidate=await findNearestAvailableAmbulance(requestId,request,refreshedActor,{check,strictProof:true});}
  catch(error){check();if(error.code==='NO_ELIGIBLE_AMBULANCE')return {availability:'no_match',requestId};throw error;}
  check();
  if(!isValidUUID(candidate.id))throw new Error('Ambulance identity unavailable.');
  return {requestId,requestLabel:safeLabel(request.display_id)||'Ambulance request',
    ambulanceId:candidate.id,ambulanceLabel:safeLabel(candidate.call_sign)||safeLabel(candidate.display_id)||'Ready ambulance',
    type:safeLabel(candidate.type)||null,distanceKm:Number.isFinite(candidate.distance_km)?candidate.distance_km:null,
    checkedAt:new Date().toISOString()};
}
export async function confirmIviResponderOffer(scope,draft,{isCurrent=()=>false}={}){
  // Draft data is selected locally; revalidate candidate and principal before
  // letting the canonical atomic dispatch receiver claim the unit.
  if(!isCurrent()||!draft||!canOfferIviDispatch(scope))return {outcome:'not_sent'};
  let fresh;
  try{fresh=await prepareIviResponderOffer(scope,draft.requestId,{isCurrent});}catch{return {outcome:'not_sent'};}
  if(!isCurrent()||fresh.ambulanceId!==draft.ambulanceId)return {outcome:'changed'};
  const user=await getCurrentUser({force:true,quiet:true});
  if(!isCurrent()||!sameIviActor(user,scope))return {outcome:'not_sent'};
  let receipt;
  try{receipt=await acceptEmergencyRequest(fresh.requestId,fresh.ambulanceId);}catch{return {outcome:'uncertain'};}
  try{
    const current=await getEmergencyRequest(fresh.requestId);
    if(!receipt?.current_responder_assignment_id||current?.ambulance_id!==fresh.ambulanceId||
      current.current_responder_assignment_id!==receipt.current_responder_assignment_id)return {outcome:'uncertain'};
    const assignment=await getCurrentResponderAssignment(current);
    if(assignment?.id!==receipt.current_responder_assignment_id||!['offered','accepted','arrived','completed'].includes(assignment.status))return {outcome:'uncertain'};
    return {outcome:'confirmed',assignmentStatus:assignment.status,requestId:fresh.requestId,requestLabel:fresh.requestLabel,ambulanceLabel:fresh.ambulanceLabel};
  }catch{return {outcome:'uncertain'};}
}
