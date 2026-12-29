// Ivi uses the same read, validation and receipt owners as the Beds workspace.
// The guarded category/initial contracts are only proved in the isolated Demo;
// total capacity has no revision CAS in the maintained App RPC. Do not expose
// this new conversational writer in a live session until those gates are proved.
import {demoPreviewEnabled} from '../../lib/supabase';
import {getCurrentUser} from '../authService';
import {loadValidatedProfile} from '../../contexts/auth/authIdentityProjection';
import {getHospital} from './queries';
import {
  loadBedCapacity, changeBedCapacity, changeBedCategory, isInitialBedInventory,
  validateCapacityChange, validateBedCategoryChange, readBedCategoryCounts, parseCapacity,
} from './recoveredBedInventory';

const ids = profile => profile?.organization_scope?.state==='ready' &&
  profile.organization_scope.organizationId===profile.organization_id &&
  Array.isArray(profile.organization_scope.facilityIds) ?
  [...new Set(profile.organization_scope.facilityIds.filter(id=>typeof id==='string'&&id))].sort() : [];
const blocked = message => Object.assign(new Error(message),{outcome:'blocked'});
const uncertain = () => Object.assign(new Error('The change could not be verified. Check Beds before making another change.'),{outcome:'uncertain'});
export const canOfferIviBedCapacity = profile => Boolean(demoPreviewEnabled &&
  profile?.id && profile.role==='org_admin' && profile.is_active!==false &&
  profile.organization_id && ids(profile).length);
export const bedScopeKey = profile => JSON.stringify([profile?.id,profile?.role,profile?.organization_id,profile?.is_active,ids(profile)]);
async function assertActor(profile,facilityId) {
  if(!canOfferIviBedCapacity(profile))throw blocked('Bed changes are unavailable in this role or environment.');
  const actor=await getCurrentUser({force:true,quiet:true});
  if(!actor || actor.id!==profile.id || actor.role!==profile.role || actor.organization_id!==profile.organization_id ||
    !Array.isArray(actor.hospital_ids) || facilityId&&!actor.hospital_ids.includes(facilityId))throw blocked('Your facility access changed. Start a new conversation.');
  const fresh=await loadValidatedProfile(actor.id);
  if(!canOfferIviBedCapacity(fresh)||bedScopeKey(fresh)!==bedScopeKey(profile)||
    facilityId&&(!ids(profile).includes(facilityId)||!ids(fresh).includes(facilityId)))throw blocked('Your facility access changed. Start a new conversation.');
  return ids(fresh).filter(id=>actor.hospital_ids.includes(id));
}
export async function loadIviBedFacilities(profile){
  const allowed=await assertActor(profile);
  if(allowed.length>100)throw blocked('This facility list is too large for chat. Open Hospitals to select a facility.');
  const rows=await Promise.all(allowed.map(id=>getHospital(id,{organizationId:profile.organization_id})));
  await assertActor(profile);
  return rows.filter(row=>row&&allowed.includes(row.id)&&row.organization_id===profile.organization_id&&row.provider_type==='hospital')
    .map(({id,name,display_id})=>({id,name,display_id}));
}
export async function loadIviBedSnapshot(profile,facilityId){
  await assertActor(profile,facilityId);
  const snapshot=await loadBedCapacity(facilityId);
  await assertActor(profile,facilityId);
  if(snapshot.hospitalId!==facilityId||snapshot.actorId!==profile.id||snapshot.role!==profile.role||
    snapshot.organizationId!==profile.organization_id||snapshot.providerType!=='hospital')throw blocked('This hospital is no longer in your authorized scope.');
  return snapshot;
}
const canonical=value=>value&&typeof value==='object'&&!Array.isArray(value)
  ? Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
const revisionFields=['hospitalId','name','organizationId','actorId','role','providerType','providerSource','updatedAt','total','available','icu','commitmentsKey','commitmentCount','activeCommitments','bedAvailability','initialInventorySupported','categoryInventorySupported'];
const sameReview=(a,b)=>revisionFields.every(key=>JSON.stringify(canonical(a[key]))===JSON.stringify(canonical(b[key])));
export function validateIviBedDraft(snapshot,draft){
  if(!snapshot?.updatedAt||!draft||!Number.isInteger(snapshot.activeCommitments)||
    !Number.isInteger(snapshot.commitmentCount)||typeof snapshot.commitmentsKey!=='string')return 'Current bed inventory or active reservations could not be verified.';
  if(parseCapacity(draft.next)===null)return 'Enter a whole number of zero or more.';
  if(draft.kind==='total'){
    const initial=isInitialBedInventory(snapshot);
    if(initial&&(parseCapacity(draft.initialAvailable)===null||parseCapacity(draft.initialIcu)===null))return 'Enter the available and ICU counts included in the new total.';
    if(!initial&&(draft.initialAvailable!==undefined||draft.initialIcu!==undefined))return 'Initial availability can only be entered for an unconfigured hospital.';
    return validateCapacityChange(snapshot,draft.next,draft.initialAvailable,draft.initialIcu);
  }
  if(draft.kind==='category'){
    const counts=readBedCategoryCounts(snapshot);
    if(!counts||!counts.has(draft.category))return 'Choose an existing bed type. Adding, transferring or retiring bed types requires the manual Beds workflow.';
    return validateBedCategoryChange(snapshot,draft.category,draft.next);
  }
  return 'Choose total capacity or a specific bed type.';
}
export async function confirmIviBedChange({profile,snapshot,draft,confirmed,confirmedInventory,isCurrent=()=>true}){
  if(confirmed!==true||!isCurrent())throw blocked('Review and confirm the proposed change first.');
  if(!canOfferIviBedCapacity(profile))throw blocked('Bed changes are unavailable in this role or environment.');
  const problem=validateIviBedDraft(snapshot,draft);
  if(problem)throw blocked(problem);
  if(draft.kind==='total'&&parseCapacity(draft.next)<snapshot.total&&confirmedInventory!==true)
    throw blocked('Confirm that no occupied, reserved or committed bed is removed.');
  // Refresh the exact record, role, facility scope, counts and commitments.
  // The canonical receiver subsequently repeats its own preflight.
  let fresh;
  try {fresh=await loadIviBedSnapshot(profile,snapshot.hospitalId);}
  catch(e){throw blocked(e?.outcome==='blocked'?e.message:'Could not verify current bed inventory. Reload before saving.');}
  if(!sameReview(snapshot,fresh)||validateIviBedDraft(fresh,draft)||!isCurrent())throw blocked('Bed inventory or your access changed. Reload and review a new proposal.');
  let result;
  try {
    result=draft.kind==='total'
      ? await changeBedCapacity({snapshot:fresh,next:draft.next,confirmedInventory,
        ...(isInitialBedInventory(fresh)?{initialAvailable:draft.initialAvailable,initialIcu:draft.initialIcu}:{})})
      : await changeBedCategory({snapshot:fresh,category:draft.category,next:draft.next});
    if(!result?.confirmed||!result.latest||result.latest.hospitalId!==snapshot.hospitalId)throw uncertain();
  }catch(e){
    if(['stale_capacity','invalid_capacity','inventory_confirmation_required','facility_denied'].includes(e?.code))throw blocked(e.message);
    throw uncertain();
  }
  const target=draft.kind==='total'?result.latest.total:readBedCategoryCounts(result.latest)?.get(draft.category);
  const initial=isInitialBedInventory(fresh);
  if(target!==parseCapacity(draft.next)||!isCurrent()||draft.kind==='total'&&
    (result.latest.available!==(initial?parseCapacity(draft.initialAvailable):fresh.available)||
      result.latest.icu!==(initial?parseCapacity(draft.initialIcu):fresh.icu)))throw uncertain();
  try{await assertActor(profile,snapshot.hospitalId);}catch{throw uncertain();}
  return result.latest;
}
