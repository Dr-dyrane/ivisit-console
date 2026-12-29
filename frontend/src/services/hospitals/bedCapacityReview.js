export const CAPACITY_REVIEW_VERSION='bed-capacity-review-v1';
const count=n=>Number.isInteger(n)&&n>=0;
export const canReviewCapacity=snapshot=>Boolean(snapshot?.updatedAt&&count(snapshot.total)&&count(snapshot.available)&&count(snapshot.icu)&&
  (snapshot.bedAvailability===null||snapshot.bedAvailability&&typeof snapshot.bedAvailability==='object'&&!Array.isArray(snapshot.bedAvailability)));
export const capacityReview=(snapshot,confirmedInventory=false)=>({
  version:CAPACITY_REVIEW_VERSION,expected_updated_at:snapshot.updatedAt,
  expected_total_beds:snapshot.total,expected_available_beds:snapshot.available,expected_icu_beds_available:snapshot.icu,
  expected_bed_availability:snapshot.bedAvailability,confirmed_inventory:confirmedInventory===true,
});
export const sameCapacityReview=(a,b)=>a.capacityReviewSupported===b.capacityReviewSupported&&
  (!a.capacityReviewSupported||JSON.stringify(canonical(a.bedAvailability))===JSON.stringify(canonical(b.bedAvailability)));
const canonical=value=>value&&typeof value==='object'&&!Array.isArray(value)
  ? Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
export const confirmedCapacityReceipt=(receipt,snapshot,next,initialAvailable,initialIcu)=>Boolean(receipt?.capacity&&
  receipt.capacity.total_beds===next&&receipt.capacity.available_beds===(initialAvailable??snapshot.available)&&
  receipt.capacity.icu_beds_available===(initialIcu??snapshot.icu)&&receipt.capacity.updated_at);
export const isCapacityReviewBlocked=error=>/BED_CAPACITY_REVIEW_(?:STALE|INVALID|REQUIRED)|BED_CAPACITY_ACCESS_CHANGED|BED_CAPACITY_INVENTORY_CONFIRMATION_REQUIRED|INITIAL_BED_INVENTORY_(?:NOT_BLANK|HAS_RESERVATIONS|APPROVAL_REQUIRED|INVALID)/.test(String(error?.message||''));

// Inventory setup is not approval or operational activation.
export const pendingOfflineInventory = hospital =>
  hospital.management_activation_pending === true &&
  hospital.status === 'offline' &&
  hospital.verified === false &&
  hospital.verification_status === 'pending' &&
  hospital.emergency_eligible === false &&
  hospital.booking_eligible === false &&
  hospital.dispatch_eligible === false;

export const initialApprovalRequired = hospital =>
  hospital.management_activation_pending === true ? !pendingOfflineInventory(hospital) :
  (hospital.status === 'offline' && (
    hospital.management_activation_pending !== false || hospital.verified !== true ||
    hospital.verification_status !== 'verified' || hospital.booking_eligible !== false ||
    hospital.dispatch_eligible !== false
  ));
