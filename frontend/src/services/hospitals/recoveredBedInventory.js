// Restored from verified V260 module 26854. The production contract is still
// server-capability gated and rechecks counts/commitments before any mutation.
// This is an editable recovery reference until integrated and reverified.
import {initialApprovalRequired,CAPACITY_REVIEW_VERSION,canReviewCapacity,capacityReview,sameCapacityReview,confirmedCapacityReceipt,isCapacityReviewBlocked} from './bedCapacityReview';
import {supabase,demoPreviewEnabled} from '../../lib/supabase';
import {getCurrentUser} from '../authService';
import {withAudit} from '../supabaseHelpers';
const a={A:(target,...sources)=>Object.assign(target,...sources)};
const o={ND:supabase};
const n={HW:getCurrentUser};
const r={qU:withAudit};
const l = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  d = 2147483647,
  s = "bed-category-inventory-v1",
  c = "bed-category-retirement-v1",
  u = "initial-bed-inventory-v1",
  isBedCategoryInventoryEnabled = () => !0,
  isInitialBedInventory = e => "hospital" === (null === e || void 0 === e ? void 0 : e.providerType) && "manual_seed" === (null === e || void 0 === e ? void 0 : e.providerSource) && Boolean(null === e || void 0 === e ? void 0 : e.organizationId) && 0 === (null === e || void 0 === e ? void 0 : e.total) && 0 === (null === e || void 0 === e ? void 0 : e.available) && 0 === (null === e || void 0 === e ? void 0 : e.icu),
  p = ["in_progress", "accepted", "arrived"],
  m = (e, t) => Object.assign(new Error(t), {
    code: e
  }),
  parseCapacity = e => {
    const t = String(null !== e && void 0 !== e ? e : "").trim();
    if (!/^\d{1,10}$/.test(t)) return null;
    const i = Number(t);
    return Number.isSafeInteger(i) && i <= d ? i : null;
  },
  y = e => "number" === typeof e && Number.isInteger(e) && e >= 0 && e <= d;
function validateCapacityChange(e, t, i, a) {
  if (e?.capacityReviewSupported===null) return "Capacity review support could not be verified. Reload before saving.";
  if (!e || !y(e.total) || !y(e.available) || !y(e.icu) || e.total < e.available || e.available < e.icu) return "The bed counts are missing or do not agree. Check them before changing capacity.";
  if (isInitialBedInventory(e) && e.approvalRequired) return "Platform approval is required before setting up beds for this hospital.";
  const o = parseCapacity(t);
  if (null === o) return "Enter a whole number of zero or more.";
  if (o === e.total) return "Enter a different total.";
  if (isInitialBedInventory(e)) {
    if (!e.initialInventorySupported) return "Initial availability cannot be updated right now.";
    const t = parseCapacity(i);
    if (null === t || t > o) return "Enter the actual number of available beds, from zero to the new total.";
    if (void 0 !== a && (!e.initialInventorySupported || null === parseCapacity(a) || parseCapacity(a) > t)) return "Enter the ICU beds included in the available count, from zero to the available total.";
    if (!e.updatedAt || 0 !== e.activeCommitments || 0 !== e.commitmentCount || !e.bedAvailability) return "The current bed counts could not be checked. Reload before saving.";
  } else if (void 0 !== i || void 0 !== a) return "Initial availability is only for an unconfigured hospital.";
  if (o < e.total) {
    if (!y(e.activeCommitments) || !Number.isInteger(e.commitmentCount) || "string" !== typeof e.commitmentsKey) return "Active reservations could not be verified. Reload before reducing capacity.";
    const t = e.available + e.activeCommitments;
    if (t > e.total) return "Available and reserved beds do not agree. Check the counts before reducing capacity.";
    if (o < t) return "The total must be at least ".concat(t, " to keep available beds and active reservations intact.");
  }
  return null;
}
const g = {
  activeCommitments: null,
  commitmentCount: null,
  commitmentsKey: null
};
async function loadBedCapacity(e) {
  var t, i;
  if (!l.test(e || "")) throw m("facility_required", "Select a hospital first.");
  const r = await (0, n.HW)({
    force: !0,
    quiet: !0
  });
  if (null === r || void 0 === r || !r.id || (d = r.role, !["admin", "org_admin"].includes(d)) || "org_admin" === r.role && !r.organization_id) throw m("facility_denied", "You do not have permission to configure this hospital.");
  var d;
  let h = o.ND.from("hospitals").select("id,name,organization_id,total_beds,available_beds,icu_beds_available,updated_at,provider_type,provider_source,bed_availability,status,verified,verification_status,management_activation_pending,emergency_eligible,booking_eligible,dispatch_eligible").eq("id", e);
  "org_admin" === r.role && (h = h.eq("organization_id", r.organization_id));
  const {
    data: _,
    error: w
  } = await h.single();
  if (w || !_ || _.id !== e || "org_admin" === r.role && _.organization_id !== r.organization_id) throw m("facility_denied", "The hospital could not be verified.");
  const A = await async function (e) {
      try {
        const {
          data: t,
          count: i,
          error: a
        } = await o.ND.from("emergency_requests").select("id,hospital_id,service_type,status,bed_count", {
          count: "exact"
        }).eq("hospital_id", e).eq("service_type", "bed").in("status", p).limit(1e3);
        if (a || !Array.isArray(t) || !Number.isInteger(i) || i !== t.length) return g;
        const n = new Set(),
          r = [];
        let l = 0;
        for (const o of t) {
          if (!o.id || n.has(o.id) || o.hospital_id !== e || "bed" !== o.service_type || !p.includes(o.status)) return g;
          n.add(o.id);
          const t = null === o.bed_count || void 0 === o.bed_count || "" === String(o.bed_count).trim() ? 1 : parseCapacity(o.bed_count);
          if (!y(t) || t < 1) return g;
          l += t, r.push([o.id, o.status, t]);
        }
        return y(l) ? (r.sort((e, t) => e[0].localeCompare(t[0])), {
          activeCommitments: l,
          commitmentCount: i,
          commitmentsKey: JSON.stringify(r)
        }) : g;
      } catch (t) {
        return g;
      }
    }(e),
    I = (0, a.A)((0, a.A)({
      hospitalId: _.id,
      name: _.name,
      organizationId: null !== (t = _.organization_id) && void 0 !== t ? t : null
    }, A), {}, {
      actorId: r.id,
      role: r.role,
      total: _.total_beds,
      available: _.available_beds,
      icu: _.icu_beds_available,
      updatedAt: null !== (i = _.updated_at) && void 0 !== i ? i : null,
      providerType: _.provider_type,
      providerSource: _.provider_source,
      approvalRequired: initialApprovalRequired(_),
      offline: _.status === 'offline',
      bookingEligible: _.booking_eligible,
      dispatchEligible: _.dispatch_eligible,
      bedAvailability: _.bed_availability
    });
  if (isBedCategoryInventoryEnabled()) {
    const e = await (async () => {
      if (!isBedCategoryInventoryEnabled()) return {};
      try {
        const {
          data: e,
          error: t
        } = await o.ND.rpc("get_console_identity_projection");
        return t ? null : (null === e || void 0 === e ? void 0 : e.capabilities) || {};
      } catch (e) {
        return null;
      }
    })();
    I.capacityReviewSupported = e===null?null:e.bedCapacityReview===CAPACITY_REVIEW_VERSION, I.categoryInventorySupported = e?.bedCategoryInventory === s, I.categoryRetirementSupported = I.categoryInventorySupported && e?.bedCategoryRetirement === c, isInitialBedInventory(I) && (I.initialInventorySupported = e?.initialBedInventory === u);
  } else isInitialBedInventory(I) && (I.initialInventorySupported = !1);
  return I;
}
const w = (e, t) => ["hospitalId", "organizationId", "actorId", "role"].every(i => e[i] === t[i]),
  A = (e, t, i) => w(e, t) && ["total", "available", "icu", "updatedAt", "approvalRequired", "offline", "bookingEligible", "dispatchEligible"].every(i => e[i] === t[i]) && (!i || ["activeCommitments", "commitmentCount", "commitmentsKey"].every(i => e[i] === t[i]));
async function checkBedCapacity(e) {
  var t, i, a;
  let {
    snapshot: o,
    next: n,
    initialAvailable: r,
    initialIcu: l
  } = e;
  const d = await loadBedCapacity(o.hospitalId);
  if (!w(o, d)) throw m("facility_changed", "The hospital or your permissions changed.");
  const s = parseCapacity(n),
    c = s < o.total,
    u = y(d.total) && y(d.available) && y(d.icu) && d.total >= d.available && d.available >= d.icu,
    v = !c || y(d.activeCommitments) && d.total >= d.available + d.activeCommitments,
    p = !isInitialBedInventory(o) || d.available === parseCapacity(r) && d.icu === (void 0 === l ? 0 : parseCapacity(l)) && d.bedAvailability?.icu === d.icu && (null === (t = d.bedAvailability) || void 0 === t ? void 0 : t.standard) === d.available - d.icu && (null === (i = d.bedAvailability) || void 0 === i ? void 0 : i.available) === d.available && (null === (a = d.bedAvailability) || void 0 === a ? void 0 : a.total) === d.total;
  const stayedOffline = !isInitialBedInventory(o) || !o.offline ||
    (d.offline && !d.approvalRequired && d.bookingEligible === false && d.dispatchEligible === false);
  return {
    confirmed: stayedOffline && d.total === s && u && v && p && !validateCapacityChange(o, n, r, l),
    latest: d
  };
}
async function changeBedCapacity(e) {
  let {
    snapshot: t,
    next: i,
    confirmedInventory: n = !1,
    initialAvailable: l,
    initialIcu: d
  } = e;
  const s = validateCapacityChange(t, i, l, d);
  if (s) throw m("invalid_capacity", s);
  const c = parseCapacity(i),
    v = c < t.total;
  if (v && !0 !== n) throw m("inventory_confirmation_required", "Confirm that no occupied, reserved or committed bed is removed before reducing capacity.");
  let p;
  try {
    p = await loadBedCapacity(t.hospitalId);
  } catch (w) {
    throw m("stale_capacity", "Current hospital counts could not be verified. Reload before saving.");
  }
  const y = isInitialBedInventory(t);
  if (!A(t, p, v) || !sameCapacityReview(t,p) || validateCapacityChange(p, i, l, d) || y && JSON.stringify(t.bedAvailability) !== JSON.stringify(p.bedAvailability)) throw m("stale_capacity", "The bed counts or reservations changed. Reload and review the latest counts.");
  const g = y ? (0, a.A)((0, a.A)({
    total_beds: c,
    available_beds: parseCapacity(l)
  }, void 0 !== d ? {
    icu_beds_available: parseCapacity(d)
  } : {}), {}, {
    initial_bed_inventory: {
      version: u,
      expected_updated_at: t.updatedAt,
      expected_bed_availability: t.bedAvailability
    }
  }) : {
    total_beds: c
  };
  if (!y && p.capacityReviewSupported) {
    if (!canReviewCapacity(t)) throw m("stale_capacity","The current bed inventory could not be verified. Reload before saving.");
    g.bed_capacity_review=capacityReview(t,n);
  }
  if (y && !p.initialInventorySupported) throw m("invalid_capacity", "Initial availability cannot be updated right now.");
  try {
    return {
      confirmed: !0,
      latest: await (0, r.qU)("hospital.update", "hospital", async () => {
        const {
          data: e,
          error: i
        } = await o.ND.rpc("update_hospital_by_admin", {
          target_hospital_id: t.hospitalId,
          payload: g
        });
        if (isCapacityReviewBlocked(i)) throw m("stale_capacity","Bed inventory or access changed. Reload and review the latest counts.");
        if (!y && p.capacityReviewSupported && (e?.bedCapacityReview!==CAPACITY_REVIEW_VERSION || !confirmedCapacityReceipt(e,t,c))) throw m("unknown_receipt","Reviewed capacity receipt was not confirmed.");
        if (y && !demoPreviewEnabled && !confirmedCapacityReceipt(e,t,c,parseCapacity(l),d===undefined?0:parseCapacity(d))) throw m("unknown_receipt","Initial capacity receipt was not confirmed.");
        if (i || !0 !== (null === e || void 0 === e ? void 0 : e.success) || (null === e || void 0 === e ? void 0 : e.id) !== t.hospitalId || y && (null === e || void 0 === e ? void 0 : e.initialBedInventory) !== u) throw m("unknown_receipt", "Save was not confirmed.");
        const n = await checkBedCapacity({
          snapshot: t,
          next: c,
          initialAvailable: l,
          initialIcu: d
        });
        if (!n.confirmed) throw m("unknown_receipt", "Saved capacity could not be confirmed.");
        return (0, a.A)((0, a.A)({}, n.latest), {}, {
          id: t.hospitalId
        });
      }, (0, a.A)({
        hospital_id: t.hospitalId,
        fields: y ? ["total_beds", "available_beds"] : ["total_beds"]
      }, v ? {
        inventory_confirmed: !0,
        previous_total: t.total,
        requested_total: c,
        reported_available: t.available,
        active_commitments: t.activeCommitments
      } : {}))
    };
  } catch (w) {
    if (w?.code==="stale_capacity") throw w;
    throw m("save_unconfirmed", "The save could not be confirmed. Check the current capacity before making another change.");
  }
}
const N = new Set(["available", "total", "occupied", "capacity", "utilization", "last_updated", "updated_at", "timestamp", "all", "peds", "general", "ward", "shared", "standard_bed", "vip", "private_room", "suite", "critical", "critical_care", "intensive_care", "__proto__", "constructor", "prototype"]),
  BUILTIN_BED_CATEGORIES = ["standard", "icu", "private", "maternity", "pediatric", "isolation"],
  normalizeBedCategoryName = e => String(null !== e && void 0 !== e ? e : "").trim().toLowerCase().replace(/\s+/g, "_"),
  z = e => "string" === typeof e && /^[a-z][a-z0-9_]{0,39}$/.test(e) && !N.has(e),
  R = e => {
    if (e && "object" === typeof e && !Array.isArray(e)) {
      for (const t of ["available", "count", "beds", "units", "value"]) {
        const i = R(e[t]);
        if (null !== i) return i;
      }
      return null;
    }
    return parseCapacity(e);
  },
  E = e => ({
    general: "standard",
    ward: "standard",
    shared: "standard",
    standard_bed: "standard",
    vip: "private",
    private_room: "private",
    suite: "private",
    critical: "icu",
    critical_care: "icu",
    intensive_care: "icu",
    peds: "pediatric"
  })[e] || e;
function readBedCategoryCounts(e) {
  const t = null === e || void 0 === e ? void 0 : e.bedAvailability;
  if (!t || "object" !== typeof t || Array.isArray(t) || !y(e.available) || !y(e.icu) || !y(e.total)) return null;
  const i = new Map();
  for (const [a, o] of Object.entries(t)) {
    const e = E(a.trim().toLowerCase());
    if (["available", "total", "occupied", "capacity", "utilization", "last_updated", "updated_at", "timestamp"].includes(e)) continue;
    const t = R(o);
    if (null !== t) {
      if (!z(e) || i.has(e)) return null;
      i.set(e, t);
    }
  }
  return i.has("icu") || i.set("icu", e.icu), i.has("standard") || i.set("standard", e.available - [...i.values()].reduce((e, t) => e + t, 0)), [...i.values()].every(y) && i.get("icu") === e.icu && [...i.values()].reduce((e, t) => e + t, 0) === e.available ? i : null;
}
const O = e => null === e || "object" !== typeof e ? JSON.stringify(e) : Array.isArray(e) ? "[" + e.map(O).join(",") + "]" : "{" + Object.keys(e).sort().map(t => JSON.stringify(t) + ":" + O(e[t])).join(",") + "}";
function validateBedCategoryChange(e, t, i) {
  var a;
  let {
    adding: o = !1,
    fromCategory: n,
    retire: r = !1
  } = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : {};
  if (null === e || void 0 === e || !e.categoryInventorySupported) return "Bed availability editing is not available yet.";
  if (isInitialBedInventory(e)) return "Configure total capacity first.";
  if (r && (!e.categoryRetirementSupported || o || void 0 !== n || ["standard", "icu"].includes(t))) return "This bed type cannot be removed.";
  if (!z(t)) return "Choose a bed type or enter a unique name using letters, numbers and spaces.";
  const l = readBedCategoryCounts(e);
  if (!l || !e.updatedAt || !y(e.activeCommitments)) return "The bed counts or reservations could not be checked. Reload before saving.";
  if (o && l.has(t)) return "This bed type already exists.";
  if (!o && !l.has(t)) return "This bed type does not exist.";
  const d = parseCapacity(i);
  if (null === d) return "Enter a whole number of zero or more.";
  if (r) return 0 === d && Object.keys(e.bedAvailability).some(e => E(e.trim().toLowerCase()) === t) ? null : "This bed type cannot be removed.";
  if (!o && d === l.get(t)) return "Enter a different available count.";
  const s = d - (null !== (a = l.get(t)) && void 0 !== a ? a : 0);
  return void 0 !== n && (!z(n) || n === t || !l.has(n) || s <= 0 || s > l.get(n)) ? "Choose a different source with enough available beds." : e.available + (void 0 === n ? s : 0) + e.activeCommitments > e.total ? "Available and reserved beds cannot exceed total capacity." : null;
}
async function checkBedCategory(e) {
  var t;
  let {
    snapshot: i,
    category: a,
    next: o,
    adding: n = !1,
    fromCategory: r,
    retire: l = !1
  } = e;
  const d = await loadBedCapacity(i.hospitalId);
  if (!w(i, d)) throw m("facility_changed", "The hospital or your permissions changed.");
  const s = readBedCategoryCounts(i),
    c = readBedCategoryCounts(d),
    u = parseCapacity(o);
  var v;
  s && (l ? (s.set("standard", s.get("standard") + s.get(a)), s.delete(a)) : (void 0 !== r && s.set(r, s.get(r) - (u - (null !== (v = s.get(a)) && void 0 !== v ? v : 0))), s.set(a, u)));
  return {
    confirmed: !validateBedCategoryChange(i, a, o, {
      adding: n,
      fromCategory: r,
      retire: l
    }) && d.total === i.total && (!l || !Object.keys(null !== (t = d.bedAvailability) && void 0 !== t ? t : {}).some(e => E(e.trim().toLowerCase()) === a) && d.available === i.available && d.icu === i.icu) && !!s && !!c && O(Object.fromEntries(s)) === O(Object.fromEntries(c)),
    latest: d
  };
}
async function changeBedCategory(e) {
  let {
    snapshot: t,
    category: i,
    next: n,
    adding: l = !1,
    fromCategory: d,
    retire: u = !1
  } = e;
  const v = validateBedCategoryChange(t, i, n, {
    adding: l,
    fromCategory: d,
    retire: u
  });
  if (v) throw m("invalid_capacity", v);
  let b;
  try {
    b = await loadBedCapacity(t.hospitalId);
  } catch (y) {
    throw m("stale_capacity", "Current hospital counts could not be verified. Reload before saving.");
  }
  if (!A(t, b, !0) || O(t.bedAvailability) !== O(b.bedAvailability) || validateBedCategoryChange(b, i, n, {
    adding: l,
    fromCategory: d,
    retire: u
  })) throw m("stale_capacity", "The bed counts changed. Reload and review the latest counts.");
  const p = {
    bed_category_inventory: (0, a.A)((0, a.A)({
      version: s,
      expected_updated_at: t.updatedAt,
      expected_bed_availability: t.bedAvailability,
      category: i,
      available: parseCapacity(n)
    }, void 0 !== d ? {
      from_category: d
    } : {}), u ? {
      retire: !0
    } : {})
  };
  try {
    return await (0, r.qU)("hospital.update", "hospital", async () => {
      var e, a;
      const {
        data: r,
        error: v
      } = await o.ND.rpc("update_hospital_by_admin", {
        target_hospital_id: t.hospitalId,
        payload: p
      });
      if (u && null !== v && void 0 !== v && null !== (e = v.message) && void 0 !== e && e.includes("BED_CATEGORY_HAS_OUTSTANDING_REQUESTS")) throw m("retirement_blocked", "This bed type has outstanding requests. Resolve them before removing it.");
      if (u && null !== v && void 0 !== v && null !== (a = v.message) && void 0 !== a && a.includes("BED_CATEGORY_PRICE_REVIEW_REQUIRED")) throw m("retirement_blocked", "Review and save its price before removing this bed type.");
      if (v || !0 !== (null === r || void 0 === r ? void 0 : r.success) || (null === r || void 0 === r ? void 0 : r.id) !== t.hospitalId || (null === r || void 0 === r ? void 0 : r.bedCategoryInventory) !== s || u && (null === r || void 0 === r ? void 0 : r.bedCategoryRetirement) !== c) throw m("unknown_receipt", "Save was not confirmed.");
      const b = await checkBedCategory({
        snapshot: t,
        category: i,
        next: n,
        adding: l,
        fromCategory: d,
        retire: u
      });
      if (!b.confirmed) throw m("unknown_receipt", "Saved availability could not be confirmed.");
      return b;
    }, {
      hospital_id: t.hospitalId,
      fields: ["bed_availability"],
      category: i
    });
  } catch (h) {
    if ("retirement_blocked" === h.code) throw h;
    throw m("save_unconfirmed", "The save could not be confirmed. Check current availability before making another change.");
  }
}
export { normalizeBedCategoryName, readBedCategoryCounts, changeBedCategory, loadBedCapacity, changeBedCapacity, parseCapacity, isInitialBedInventory, checkBedCapacity, validateCapacityChange, validateBedCategoryChange, isBedCategoryInventoryEnabled, BUILTIN_BED_CATEGORIES, checkBedCategory };
