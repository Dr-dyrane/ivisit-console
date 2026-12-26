// Recovered mechanically from preserved V260 browser artifact (module 75473).
// Decision states, mutation guards, review, readback and recovery branches are retained.
import {useState,useRef,useEffect,createElement} from 'react';
import {jsx,jsxs,Fragment} from 'react/jsx-runtime';
import {ChevronLeft,Trash2} from 'lucide-react';
import {Button} from '../../ui/button';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '../../ui/select';
import {useWorkflowSheetNavigation} from '../../mobile/canon/WorkflowSheetNavigation';
import {ConfirmedActionCard} from '../../console/ConfirmedActionCard';
import {WorkflowHeading,WorkflowActions,WorkflowPrimary,WorkflowBack,WorkflowProgress,WorkflowRow,WorkflowNumberStepper,WorkflowField,workflowFieldControlClass,WorkflowInput,WorkflowGroup,WorkFlowPanel,HospitalWorkflowLayout} from './HospitalWorkflowLayout';
import {bedFactIdentity,bedIdentity,bedRequestIdentity,rateIdentity} from '../../../constants/recordIdentity';
import {bedCategoryLabel,projectBedCategories,reservationBedCategory,describeBedCategory} from './hospitalBedWorkspaceModel';
import {loadBedCapacity,isInitialBedInventory,validateCapacityChange,parseCapacity,checkBedCapacity,changeBedCapacity,validateBedCategoryChange,checkBedCategory,changeBedCategory,readBedCategoryCounts,normalizeBedCategoryName,BUILTIN_BED_CATEGORIES,isBedCategoryInventoryEnabled} from '../../../services/hospitals/recoveredBedInventory';
import {loadFacilityPricing} from '../../../services/pricing/facilityPricing';
import {formatPricingAmountWithUnit} from '../../pages/pricing/pricingPageModel';
import {projectRecentBedActivity,HospitalBedActivityCard} from './HospitalBedActivityCard';
import {formatHospitalDateTime} from './hospitalModalModel';
const objectSpread=(target,...sources)=>Object.assign(target,...sources);
const RecoveredPropertyRow=({value,detail,...props})=>jsx(WorkflowRow,{...props,detail, trailingValue:value});
const RecoveredStepper=({onValueChange,max,...props})=>jsx(WorkflowNumberStepper,{...props,max:max??2147483647,onChange:e=>onValueChange(e.target.value)});
const display=value=>value==null?'Not reported':String(value);
export function RecoveredBedCapacityFlow(e) {
  var t, a;
  let {
    hospital: l,
    onClose: s,
    onConfirmed: o,
    onLockChange: r
  } = e;
  const d = (0, useWorkflowSheetNavigation)(),
    [c, u] = (0, useState)("loading"),
    [p, h] = (0, useState)(null),
    [m, v] = (0, useState)(""),
    [g, f] = (0, useState)(""),
    [x, b] = (0, useState)("0"),
    [y, j] = (0, useState)(null),
    [w, A] = (0, useState)(""),
    [C, N] = (0, useState)(!1),
    [k, _] = (0, useState)(!1),
    S = (0, useRef)(!0),
    E = (0, useRef)(!1),
    F = null === l || void 0 === l ? void 0 : l.id,
    R = async () => {
      u("loading"), A("");
      try {
        const e = await (0, loadBedCapacity)(F);
        if (!S.current) return;
        h(e), _(!1), f(""), b("0"), v("Not reported" === display(e.total) ? "" : String(e.total)), u("change");
      } catch (e) {
        S.current && (A(e.message), u("load-error"));
      }
    };
  (0, useEffect)(() => (S.current = !0, R(), () => {
    S.current = !1;
  }), [F]);
  const O = (0, useRef)(r);
  O.current = r, (0, useEffect)(() => {
    var e;
    return null === (e = O.current) || void 0 === e || e.call(O, C || "uncertain" === c), () => {
      var e;
      return null === (e = O.current) || void 0 === e ? void 0 : e.call(O, !1);
    };
  }, [C, c]);
  const P = (0, isInitialBedInventory)(p),
    I = P ? g : void 0,
    L = P && null !== p && void 0 !== p && p.categoryInventorySupported ? x : void 0,
    T = (0, validateCapacityChange)(p, m, I, L),
    K = !!p && null !== (0, parseCapacity)(m) && (0, parseCapacity)(m) < p.total,
    D = e => {
      v(e), _(!1);
    },
    M = P ? 0 : Number.isInteger(null === p || void 0 === p ? void 0 : p.activeCommitments) ? Math.min(p.total, p.available + p.activeCommitments) : null !== (t = null === p || void 0 === p ? void 0 : p.total) && void 0 !== t ? t : 0,
    B = () => "review" === c ? u("change") : null === s || void 0 === s ? void 0 : s(),
    H = async function () {
      let e = arguments.length > 0 && void 0 !== arguments[0] && arguments[0];
      if (!E.current) {
        E.current = !0, N(!0), A("");
        try {
          const t = await (e ? checkBedCapacity : changeBedCapacity)((0, objectSpread)((0, objectSpread)({
            snapshot: p,
            next: m
          }, P ? (0, objectSpread)({
            initialAvailable: g
          }, void 0 !== L ? {
            initialIcu: L
          } : {}) : {}), K ? {
            confirmedInventory: k
          } : {}));
          if (!S.current) return;
          j(t.latest), t.confirmed ? (u("result"), null === o || void 0 === o || o(t.latest)) : (u("uncertain"), A("The latest capacity does not match the requested total. No further write was sent."));
        } catch (t) {
          if (!S.current) return;
          !e && ["stale_capacity", "invalid_capacity", "facility_denied", "facility_required"].includes(t.code) ? (u("stale"), A(t.message)) : (u("uncertain"), A(t.message || "The save could not be confirmed."));
        } finally {
          E.current = !1, S.current && N(!1);
        }
      }
    },
    U = "review" === c ? "Review capacity change" : "result" === c ? "Capacity saved" : "uncertain" === c ? "Check capacity" : "Configure total beds";
  return (0, jsxs)("section", {
    "data-bed-capacity-flow": !0,
    className: "flex min-w-0 flex-col gap-3",
    children: [!d && "result" !== c && "uncertain" !== c && (0, jsxs)(Button, {
      type: "button",
      variant: "ghost",
      onClick: B,
      disabled: C,
      "aria-label": "Back to previous step",
      className: "h-11 self-start gap-1 rounded-button px-2 text-muted-foreground",
      children: [(0, jsx)(ChevronLeft, {
        className: "h-4 w-4"
      }), "Back"]
    }), (0, jsx)(WorkflowHeading, {
      compact: !["loading", "load-error", "stale"].includes(c),
      onBack: ["result", "uncertain"].includes(c) ? null : B,
      backDisabled: C,
      closeDisabled: C || "uncertain" === c,
      title: U,
      subtitle: null === l || void 0 === l ? void 0 : l.name
    }), "loading" === c && (0, jsx)("p", {
      role: "status",
      className: "text-sm text-muted-foreground",
      children: "Checking current capacity\u2026"
    }), ["load-error", "stale"].includes(c) && (0, jsxs)(Fragment, {
      children: [(0, jsx)("p", {
        role: "alert",
        className: "rounded-inner bg-amber-500/10 p-3 text-sm",
        children: w
      }), (0, jsxs)(WorkflowActions, {
        children: [(0, jsx)(WorkflowPrimary, {
          onClick: R,
          children: "Reload capacity"
        }), (0, jsx)(WorkflowBack, {
          onClick: s,
          children: "Close"
        })]
      })]
    }), "change" === c && p && (0, jsxs)(Fragment, {
      children: [(0, jsx)(WorkflowProgress, {
        step: 1,
        total: 2,
        label: "Capacity \xb7 1 of 2"
      }), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.total), {}, {
        label: "Current total",
        value: display(p.total)
      })), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.available), {}, {
        label: "Reported available",
        value: display(p.available)
      })), (0, jsx)(RecoveredStepper, {
        focusOnEntry: !0,
        label: "New total beds",
        id: "new-total-beds",
        min: M,
        value: m,
        onValueChange: D,
        "aria-describedby": "capacity-guidance"
      }), P && (0, jsx)(RecoveredStepper, {
        label: "Available beds",
        id: "initial-available-beds",
        max: (0, parseCapacity)(m),
        value: g,
        onValueChange: f,
        disabled: !p.initialInventorySupported,
        "aria-describedby": "capacity-guidance"
      }), void 0 !== L && (0, jsx)(RecoveredStepper, {
        label: "ICU beds available (included above)",
        id: "initial-icu-beds",
        max: (0, parseCapacity)(g),
        value: x,
        onValueChange: b,
        disabled: C
      }), (0, jsx)("p", {
        id: "capacity-guidance",
        className: "text-xs text-muted-foreground",
        children: P ? void 0 !== L ? "Count beds that are free now." : "Count general beds that are free now." : "Increasing capacity does not make beds available. Only remove beds that are free of patient commitments."
      }), T && (P || m !== String(p.total)) && (0, jsx)("p", {
        role: "alert",
        className: "text-sm text-muted-foreground",
        children: T
      }), (0, jsx)(WorkflowActions, {
        children: (0, jsx)(WorkflowPrimary, {
          disabled: !!T,
          onClick: () => u("review"),
          children: "Review"
        })
      })]
    }), "review" === c && p && (0, jsxs)(Fragment, {
      children: [(0, jsx)(WorkflowProgress, {
        step: 2,
        total: 2,
        label: "Capacity \xb7 2 of 2"
      }), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.total), {}, {
        label: "Current total",
        value: display(p.total)
      })), (0, jsx)(RecoveredStepper, {
        label: "New total beds",
        id: "new-total-beds",
        min: M,
        value: m,
        onValueChange: D,
        disabled: C
      }), (0, jsxs)("p", {
        className: "text-xs text-muted-foreground",
        children: [p.total, " \u2192 ", null !== (a = (0, parseCapacity)(m)) && void 0 !== a ? a : "\u2014"]
      }), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.available), {}, {
        label: "Reported available",
        value: null == p.available ? "Not reported" : "".concat(p.available, " at review")
      })), P && (0, jsx)(RecoveredStepper, {
        label: "Available beds",
        id: "initial-available-beds",
        max: (0, parseCapacity)(m),
        value: g,
        onValueChange: f,
        disabled: C
      }), void 0 !== L && (0, jsx)(RecoveredStepper, {
        label: "ICU beds available (included above)",
        id: "initial-icu-beds",
        max: (0, parseCapacity)(g),
        value: x,
        onValueChange: b,
        disabled: C
      }), void 0 !== L && (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.available), {}, {
        label: "Standard beds available",
        value: display(null !== (0, parseCapacity)(g) && null !== (0, parseCapacity)(x) ? Math.max(0, (0, parseCapacity)(g) - (0, parseCapacity)(x)) : null)
      })), (0, jsx)("p", {
        className: "text-xs text-muted-foreground",
        children: P ? "Confirm the beds currently available." : "Only total capacity changes. Reservations and availability remain unchanged."
      }), T && (0, jsx)("p", {
        role: "alert",
        className: "text-sm text-muted-foreground",
        children: T
      }), K && Number.isInteger(p.activeCommitments) && (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.reservations), {}, {
        label: "Active reservations",
        value: String(p.activeCommitments)
      })), K && !T && (0, jsxs)("label", {
        className: "flex min-h-11 gap-3 rounded-inner bg-amber-500/10 p-3 text-sm",
        children: [(0, jsx)("input", {
          type: "checkbox",
          checked: k,
          onChange: e => _(e.target.checked),
          disabled: C,
          className: "h-5 w-5 shrink-0 accent-current"
        }), (0, jsx)("span", {
          children: "No occupied or reserved beds are being removed."
        })]
      }), (0, jsx)(WorkflowActions, {
        children: (0, jsx)(WorkflowPrimary, {
          disabled: C || !!T || K && !k,
          onClick: () => H(),
          children: C ? "Saving\u2026" : "Confirm capacity"
        })
      })]
    }), "uncertain" === c && (0, jsxs)(Fragment, {
      children: [(0, jsxs)("p", {
        role: "alert",
        className: "rounded-inner bg-amber-500/10 p-3 text-sm",
        children: [w, " Check again without resubmitting."]
      }), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.total), {}, {
        label: "Requested total",
        value: display((0, parseCapacity)(m))
      })), y && (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.total), {}, {
        label: "Latest reported total",
        value: display(y.total)
      })), (0, jsxs)(WorkflowActions, {
        children: [(0, jsx)(WorkflowPrimary, {
          disabled: C,
          onClick: () => H(!0),
          children: C ? "Checking\u2026" : "Check current capacity"
        }), (0, jsx)(WorkflowBack, {
          disabled: C,
          onClick: s,
          children: "Close without another save"
        })]
      })]
    }), "result" === c && y && (0, jsxs)(Fragment, {
      children: [(0, jsx)(ConfirmedActionCard, {
        title: P ? "Initial inventory confirmed." : "New total confirmed.",
        detail: P ? "Total and available beds saved." : "Capacity updated successfully."
      }), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.total), {}, {
        label: "Total beds",
        value: display(y.total)
      })), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.available), {}, {
        label: "Latest reported available",
        value: display(y.available)
      })), void 0 !== L && (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.available), {}, {
        label: "ICU available",
        value: display(y.icu)
      })), (0, jsx)(WorkflowActions, {
        children: (0, jsx)(WorkflowPrimary, {
          onClick: s,
          children: "Done"
        })
      })]
    })]
  });
}

export function RecoveredBedRetirementFlow(e) {
  var t;
  let {
    hospitalId: a,
    category: l,
    onClose: s,
    onConfirmed: o,
    onLockChange: r
  } = e;
  const [d, c] = (0, useState)(null),
    [u, p] = (0, useState)("loading"),
    [h, m] = (0, useState)(""),
    v = (0, useRef)(!1),
    g = (0, useRef)(!0),
    f = (0, useRef)(r);
  f.current = r;
  const x = async () => {
    p("loading"), m("");
    try {
      const e = await (0, loadBedCapacity)(a);
      g.current && (c(e), p("review"));
    } catch (e) {
      g.current && (m(e.message), p("error"));
    }
  };
  (0, useEffect)(() => (g.current = !0, x(), () => {
    g.current = !1;
  }), [a, l]), (0, useEffect)(() => {
    var e;
    return null === (e = f.current) || void 0 === e || e.call(f, "saving" === u || "uncertain" === u), () => {
      var e;
      return null === (e = f.current) || void 0 === e ? void 0 : e.call(f, !1);
    };
  }, [u]);
  const b = (0, validateBedCategoryChange)(d, l, 0, {
      retire: !0
    }),
    y = async function () {
      let e = arguments.length > 0 && void 0 !== arguments[0] && arguments[0];
      if (!v.current) {
        v.current = !0, p("saving"), m("");
        try {
          const i = await (e ? checkBedCategory : changeBedCategory)({
            snapshot: d,
            category: l,
            next: 0,
            retire: !0
          });
          if (!g.current) return;
          var t, a;
          if (i.confirmed) return void o(i.latest, l, null !== (t = null === (a = (0, readBedCategoryCounts)(d)) || void 0 === a ? void 0 : a.get(l)) && void 0 !== t ? t : 0);
          m("Removal could not be confirmed."), p("uncertain");
        } catch (i) {
          g.current && (m(i.message), p(!e && ["stale_capacity", "invalid_capacity", "facility_denied", "retirement_blocked"].includes(i.code) ? "error" : "uncertain"));
        } finally {
          v.current = !1;
        }
      }
    };
  if ("loading" === u || "saving" === u) return (0, jsx)("p", {
    role: "status",
    className: "text-sm text-muted-foreground",
    children: "loading" === u ? "Checking availability\u2026" : "Checking removal\u2026"
  });
  if ("error" === u) return (0, jsxs)(Fragment, {
    children: [(0, jsx)("p", {
      role: "alert",
      className: "text-sm text-muted-foreground",
      children: h
    }), (0, jsxs)(WorkflowActions, {
      children: [(0, jsx)(WorkflowPrimary, {
        onClick: x,
        children: "Review again"
      }), (0, jsx)(WorkflowBack, {
        onClick: s,
        children: "Cancel"
      })]
    })]
  });
  if ("uncertain" === u) return (0, jsxs)(Fragment, {
    children: [(0, jsxs)("p", {
      role: "alert",
      className: "text-sm text-muted-foreground",
      children: [h, " Check before trying again."]
    }), (0, jsxs)(WorkflowActions, {
      children: [(0, jsx)(WorkflowPrimary, {
        onClick: () => y(!0),
        children: "Check removal"
      }), (0, jsx)(WorkflowBack, {
        onClick: s,
        children: "Close"
      })]
    })]
  });
  const j = null === (t = (0, readBedCategoryCounts)(d)) || void 0 === t ? void 0 : t.get(l);
  return (0, jsxs)(Fragment, {
    children: [(0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, (0, bedIdentity)(l)), {}, {
      label: (0, bedCategoryLabel)(l),
      value: void 0 === j ? "Not reported" : j + " available"
    })), (0, jsxs)("p", {
      className: "px-2 text-sm text-muted-foreground",
      children: [j > 0 ? "Move " + j + " available " + (1 === j ? "bed" : "beds") + " to Standard and remove this type." : "Remove this bed type.", " Existing records and total capacity stay unchanged."]
    }), b && (0, jsx)("p", {
      role: "alert",
      className: "text-sm text-muted-foreground",
      children: b
    }), (0, jsxs)(WorkflowActions, {
      children: [(0, jsx)(WorkflowPrimary, {
        disabled: Boolean(b),
        onClick: () => y(),
        children: "Confirm removal"
      }), (0, jsx)(WorkflowBack, {
        onClick: s,
        children: "Cancel"
      })]
    })]
  });
}

export function RecoveredBedCategoryFlow(e) {
  var t, a, l, s, o;
  let {
    hospitalId: r,
    category: d,
    adding: c = !1,
    onClose: u,
    onConfirmed: p,
    onLockChange: h
  } = e;
  const [m, v] = (0, useState)(null),
    [g, f] = (0, useState)("loading"),
    [x, b] = (0, useState)(d || ""),
    [y, j] = (0, useState)(""),
    [w, A] = (0, useState)(""),
    [C, N] = (0, useState)(null),
    [k, _] = (0, useState)(""),
    S = (0, useRef)(!0),
    E = (0, useRef)(!1),
    F = async () => {
      f("loading"), _("");
      try {
        var e, t;
        const a = await (0, loadBedCapacity)(r);
        if (!S.current) return;
        v(a), j(c ? "0" : String(null !== (e = null === (t = (0, readBedCategoryCounts)(a)) || void 0 === t ? void 0 : t.get(d)) && void 0 !== e ? e : "")), f("edit");
      } catch (a) {
        S.current && (_(a.message), f("load-error"));
      }
    };
  (0, useEffect)(() => (S.current = !0, F(), () => {
    S.current = !1;
  }), [r, d, c]);
  const R = (0, useRef)(h);
  R.current = h, (0, useEffect)(() => {
    var e;
    return null === (e = R.current) || void 0 === e || e.call(R, "saving" === g || "uncertain" === g), () => {
      var e;
      return null === (e = R.current) || void 0 === e ? void 0 : e.call(R, !1);
    };
  }, [g]);
  const O = (0, normalizeBedCategoryName)(x),
    P = (0, readBedCategoryCounts)(m),
    I = [...(P || [])].filter(e => {
      let [t, a] = e;
      return t !== O && a > 0;
    }),
    L = Number.isInteger(null === m || void 0 === m ? void 0 : m.total) && Number.isInteger(null === m || void 0 === m ? void 0 : m.available) && Number.isInteger(null === m || void 0 === m ? void 0 : m.activeCommitments) ? Math.max(0, m.total - m.available - m.activeCommitments) : null,
    T = "__newly_free__",
    K = [...I.map(e => {
      let [t] = e;
      return t;
    }), ...(L > 0 ? [T] : [])],
    D = K.includes(C) ? C : null !== (t = null === (a = I.find(e => {
      let [t] = e;
      return "standard" === t;
    }) || I[0]) || void 0 === a ? void 0 : a[0]) && void 0 !== t ? t : L > 0 ? T : "",
    M = c && (0, parseCapacity)(y) > 0 && D && D !== T ? D : void 0,
    B = (0, validateBedCategoryChange)(m, O, y, {
      adding: c,
      fromCategory: M
    }),
    H = async function () {
      let e = arguments.length > 0 && void 0 !== arguments[0] && arguments[0];
      if (!E.current) {
        E.current = !0, f("saving"), _("");
        try {
          const t = await (e ? checkBedCategory : changeBedCategory)((0, objectSpread)({
            snapshot: m,
            category: O,
            next: y,
            adding: c
          }, void 0 !== M ? {
            fromCategory: M
          } : {}));
          if (!S.current) return;
          if (!t.confirmed) return _("The requested count could not be confirmed."), void f("uncertain");
          p(t.latest, O);
        } catch (t) {
          S.current && (_(t.message), f(!e && ["stale_capacity", "invalid_capacity", "facility_denied"].includes(t.code) ? "load-error" : "uncertain"));
        } finally {
          E.current = !1;
        }
      }
    };
  if ("loading" === g) return (0, jsx)("p", {
    role: "status",
    className: "text-sm text-muted-foreground",
    children: "Checking availability\u2026"
  });
  if ("load-error" === g) return (0, jsxs)(Fragment, {
    children: [(0, jsx)("p", {
      role: "alert",
      className: "text-sm text-muted-foreground",
      children: k
    }), (0, jsxs)(WorkflowActions, {
      children: [(0, jsx)(WorkflowPrimary, {
        onClick: F,
        children: "Reload availability"
      }), (0, jsx)(WorkflowBack, {
        onClick: u,
        children: "Cancel"
      })]
    })]
  });
  if ("uncertain" === g) return (0, jsxs)(Fragment, {
    children: [(0, jsxs)("p", {
      role: "alert",
      className: "rounded-inner bg-amber-500/10 p-3 text-sm",
      children: [k, " Check the current count without saving again."]
    }), (0, jsxs)(WorkflowActions, {
      children: [(0, jsx)(WorkflowPrimary, {
        onClick: () => H(!0),
        children: "Check availability"
      }), (0, jsx)(WorkflowBack, {
        onClick: u,
        children: "Close without another save"
      })]
    })]
  });
  if ("saving" === g) return (0, jsx)("p", {
    role: "status",
    className: "text-sm text-muted-foreground",
    children: "Checking saved availability\u2026"
  });
  const U = BUILTIN_BED_CATEGORIES.filter(e => !(null !== P && void 0 !== P && P.has(e))),
    V = B && (!c || Boolean(x)),
    z = Boolean(O),
    q = (0, parseCapacity)(y),
    W = c ? D === T ? L : D ? null === P || void 0 === P ? void 0 : P.get(D) : 0 : null == L ? null : L + (null !== (l = null === P || void 0 === P ? void 0 : P.get(O)) && void 0 !== l ? l : 0),
    Y = D === T ? "".concat(L, " more can be made available.") : D ? "".concat(null !== (s = null === P || void 0 === P ? void 0 : P.get(D)) && void 0 !== s ? s : 0, " free to move.") : "No beds free to move.";
  return (0, jsxs)(Fragment, {
    children: [c && (0, jsxs)(Fragment, {
      children: [(0, jsx)(WorkflowField, {
        label: "Bed type",
        htmlFor: "bed-type-select",
        children: (0, jsxs)(Select, {
          value: w,
          onValueChange: e => {
            A(e), b("custom" === e ? "" : e), N(null);
          },
          disabled: "review" === g,
          children: [(0, jsx)(SelectTrigger, {
            id: "bed-type-select",
            "aria-label": "Bed type",
            className: workflowFieldControlClass,
            children: (0, jsx)(SelectValue, {
              placeholder: "Choose a type"
            })
          }), (0, jsxs)(SelectContent, {
            children: [U.map(e => (0, jsx)(SelectItem, {
              value: e,
              children: (0, bedCategoryLabel)(e)
            }, e)), (0, jsx)(SelectItem, {
              value: "custom",
              children: "Custom type"
            })]
          })]
        })
      }), "custom" === w && (0, jsx)(WorkflowInput, {
        label: "Custom bed type",
        id: "new-bed-type",
        value: x,
        onChange: e => b(e.target.value),
        placeholder: "Enter bed type",
        disabled: "review" === g
      })]
    }), !c && (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, (0, bedIdentity)(O)), {}, {
      label: (0, bedCategoryLabel)(O),
      value: "".concat(null !== (o = null === P || void 0 === P ? void 0 : P.get(O)) && void 0 !== o ? o : "Not reported", " available now")
    })), (!c || z) && (0, jsx)(RecoveredStepper, {
      label: "Available beds",
      id: "category-available-beds",
      max: W,
      value: y,
      onValueChange: e => {
        j(e), "review" === g && f("edit");
      }
    }), c && z && q > 0 && K.length > 0 && (0, jsx)(WorkflowField, {
      label: "Source of available beds",
      htmlFor: "bed-allocation-source",
      children: (0, jsxs)(Select, {
        value: D,
        onValueChange: N,
        disabled: "review" === g,
        children: [(0, jsx)(SelectTrigger, {
          id: "bed-allocation-source",
          "aria-label": "Source of available beds",
          className: workflowFieldControlClass,
          children: (0, jsx)(SelectValue, {
            placeholder: "Choose source"
          })
        }), (0, jsxs)(SelectContent, {
          children: [I.map(e => {
            let [t, a] = e;
            return (0, jsxs)(SelectItem, {
              value: t,
              children: ["Move from ", (0, bedCategoryLabel)(t), " (", a, " free)"]
            }, t);
          }), L > 0 && (0, jsx)(SelectItem, {
            value: T,
            children: "Newly free beds"
          })]
        })]
      })
    }), c && z && (0, jsx)("p", {
      className: "px-2 text-xs text-muted-foreground",
      children: "review" === g && 0 === q ? "Add this type with no available beds." : "review" === g && M ? "Move ".concat(q, " free ").concat(1 === q ? "bed" : "beds", " from ").concat((0, bedCategoryLabel)(M), ". Total availability stays the same.") : "review" === g ? "Report ".concat(q, " newly free ").concat(1 === q ? "bed" : "beds", ". Total capacity stays the same.") : 0 === q ? "Leave at zero to add the type only." : Y
    }), !c && (0, jsx)("p", {
      className: "px-2 text-xs text-muted-foreground",
      children: "Report only beds free now. Existing reservations stay unchanged."
    }), V && (0, jsx)("p", {
      role: "alert",
      className: "text-sm text-muted-foreground",
      children: B
    }), (0, jsxs)(WorkflowActions, {
      children: [(0, jsx)(WorkflowPrimary, {
        disabled: !!B,
        onClick: () => "review" === g ? H() : f("review"),
        children: "review" === g ? "Confirm availability" : "Review availability"
      }), (0, jsx)(WorkflowBack, {
        onClick: () => "review" === g ? f("edit") : u(),
        children: "review" === g ? "Edit" : "Cancel"
      })]
    })]
  });
}

export const RecoveredBedWorkspace = e => {
  var t, a;
  let {
    hospital: l,
    availability: s,
    activeReservations: o,
    loadingReservations: r,
    reservationError: d,
    loadBedData: c,
    wide: u,
    embedded: p = !1,
    onActionChange: h,
    onOpenRequest: m,
    onConfigure: v,
    initialCategory: g = null,
    onConfigurePrice: f,
    onCategoryConfirmed: x,
    onCategoryLock: b,
    onConfigureWait: y,
    waitReceipt: j,
    onDismissWaitReceipt: w,
    capacityReceipt: A,
    onDismissCapacityReceipt: C,
    dismissedKey: N,
    onDismiss: k
  } = e;
  const [_, S] = (0, useState)(g ? "category" : null),
    [E, F] = (0, useState)(g),
    [R, O] = (0, useState)(null),
    [P, I] = (0, useState)(!1),
    [L, T] = (0, useState)(!1),
    [K, D] = (0, useState)(!1),
    [M, B] = (0, useState)(!1),
    [H, U] = (0, useState)(!1),
    [V, z] = (0, useState)(null),
    [q, W] = (0, useState)(null);
  (0, useEffect)(() => {
    let e = !0;
    return W(null), f && E && "all" !== E && (0, loadFacilityPricing)(l.id).then(t => {
      e && W([...t.rows, ...(t.configurable || [])]);
    }).catch(() => {
      e && W([]);
    }), () => {
      e = !1;
    };
  }, [l.id, E, Boolean(f)]), (0, useEffect)(() => {
    g && (null === h || void 0 === h || h(!0));
  }, []);
  const Y = null === q || void 0 === q ? void 0 : q.find(e => "room" === e.family && e.type === E),
    Z = null !== (t = null !== (a = null === Y || void 0 === Y ? void 0 : Y.snapshotAmount) && void 0 !== a ? a : null === Y || void 0 === Y ? void 0 : Y.amount) && void 0 !== t ? t : null === Y || void 0 === Y ? void 0 : Y.fallbackAmount,
    Q = null == Z ? "Price not set" : (0, formatPricingAmountWithUnit)((0, objectSpread)((0, objectSpread)({}, Y), {}, {
      amount: Z,
      currency: "USD"
    }));
  (0, useEffect)(() => {
    let e = !0;
    return I(!1), T(!1), D(!1), v && x && (0, isBedCategoryInventoryEnabled)() && (0, loadBedCapacity)(l.id).then(t => {
      if (e) {
        const e = (0, isInitialBedInventory)(t);
        I(!0 === t.categoryInventorySupported && !e), D(!0 === t.categoryRetirementSupported && !e), T(e && !0 === t.initialInventorySupported && !0 === t.categoryInventorySupported);
      }
    }).catch(() => {}), () => {
      e = !1;
    };
  }, [l.id, l.total_beds, Boolean(v), Boolean(x)]);
  const G = e => {
      U(e), null === b || void 0 === b || b(e);
    },
    $ = (0, projectBedCategories)(s, l.icu_beds_available, l.bed_availability),
    J = $.find(e => e.id === E),
    X = o.filter(e => (null === e || void 0 === e ? void 0 : e.hospital_id) === l.id && "bed" === e.service_type && ["in_progress", "accepted", "arrived"].includes(e.status)),
    ee = r || d ? null : (0, projectRecentBedActivity)(X, l.id),
    te = E && "all" !== E ? X.filter(e => (0, reservationBedCategory)(e) === E) : X,
    ie = e => r ? "Loading\u2026" : d ? "Unavailable" : e.length ? "".concat(e.length, " active") : "None",
    ne = ie(X),
    se = l.last_availability_update ? (0, formatHospitalDateTime)(l.last_availability_update) : "Not reported",
    oe = function (e) {
      let t = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : null;
      H || (B(!1), O(null), F(t), S(e), null === h || void 0 === h || h(!0));
    },
    re = (0, jsxs)(Fragment, {
      children: [(0, jsx)(WorkflowHeading, {
        title: "Beds",
        subtitle: l.name
      }), A && !_ && (0, jsx)(ConfirmedActionCard, {
        title: "Capacity updated",
        detail: "".concat(A.total, " total beds \xb7 ").concat(A.available, " reported available at confirmation"),
        onDismiss: C,
        dismissLabel: "Dismiss capacity update",
        animate: !1
      }), j && !_ && (0, jsx)(ConfirmedActionCard, {
        title: "ER wait updated",
        detail: "".concat(j.minutes, " min"),
        onDismiss: w,
        animate: !1
      }), V && !_ && (0, jsx)(ConfirmedActionCard, {
        title: V.title || "Availability updated",
        detail: V.detail || V,
        onDismiss: () => z(null),
        animate: !1
      }), (0, jsxs)(WorkflowGroup, {
        iconRows: !0,
        children: [L && (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, (0, bedIdentity)("standard")), {}, {
          label: "Add bed",
          detail: "Set up capacity first",
          addAction: !0,
          onClick: !_ || u && !H ? v : void 0
        })), $.map(e => (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({
          label: "all" === e.id && v ? "Total capacity" : e.name,
          detail: null == e.total ? void 0 : "".concat(e.total, " total"),
          value: null == e.total ? (0, describeBedCategory)(e) : null == e.available ? "Not reported" : "".concat(e.available, " available")
        }, (0, bedIdentity)(e.id)), {}, {
          onClick: !_ || u && !H ? "all" === e.id && v ? v : () => oe("category", e.id) : void 0
        }), e.id)), P && (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, (0, bedIdentity)("standard")), {}, {
          label: "Add bed",
          addAction: !0,
          onClick: !_ || u && !H ? () => oe("add-category") : void 0
        }))]
      }), (0, jsxs)(WorkflowGroup, {
        iconRows: !0,
        children: [(0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.wait), {}, {
          label: "ER wait",
          value: null == l.emergency_wait_time_minutes ? "Not reported" : "".concat(l.emergency_wait_time_minutes, " min"),
          onClick: !_ && y ? y : void 0
        })), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.reservations), {}, {
          label: "Reservations",
          value: ne,
          onClick: !_ || u && !H ? () => oe("reservations") : void 0
        }))]
      }), (0, jsxs)("p", {
        className: "px-2 text-xs font-normal text-muted-foreground",
        children: ["Last reported: ", se]
      }), s.inconsistent && (0, jsx)("p", {
        role: "alert",
        className: "rounded-inner bg-amber-500/10 p-3 text-sm",
        children: "Bed counts disagree. Check availability before booking."
      }), d && (0, jsxs)("div", {
        role: "alert",
        className: "space-y-2 rounded-inner bg-amber-500/10 p-3 text-sm",
        children: [d, (0, jsx)(WorkflowBack, {
          onClick: c,
          disabled: r,
          children: "Retry"
        })]
      }), ee && (0, jsx)(HospitalBedActivityCard, {
        activity: ee,
        contextOnly: Boolean(_),
        onView: () => oe("activity"),
        viewLabel: "View activity",
        dismissedKey: N,
        onDismiss: k
      })]
    }),
    ue = (0, jsxs)("div", {
      className: "space-y-2",
      children: [(0, jsx)("h3", {
        className: "text-sm font-medium",
        children: "Active reservations"
      }), r ? (0, jsx)("p", {
        role: "status",
        className: "text-sm text-muted-foreground",
        children: "Loading reservations\u2026"
      }) : d ? (0, jsx)("p", {
        role: "alert",
        className: "text-sm text-muted-foreground",
        children: "Couldn\u2019t load reservations. Go back to retry."
      }) : 0 === te.length ? (0, jsx)("p", {
        className: "text-sm text-muted-foreground",
        children: "No active bed reservations"
      }) : (0, jsx)(WorkflowGroup, {
        iconRows: !0,
        children: te.map(e => (0, createElement)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, (0, bedRequestIdentity)(e)), {}, {
          key: e.id,
          label: (0, bedRequestIdentity)(e).label,
          detail: "".concat(e.display_id || "Request ID not reported", " \xb7 ").concat(e.status_display || "Status not reported", " \xb7 ").concat((0, formatHospitalDateTime)(e.reserved_at)),
          onClick: m && e.id ? () => m(e.id) : void 0
        })))
      }), (0, jsx)("p", {
        className: "text-xs text-muted-foreground",
        children: m ? "Open a reservation to view its request." : "Patient details are in Requests."
      })]
    }),
    pe = () => {
      O(_), S("reservations");
    },
    he = () => {
      G(!1), B(!1);
    },
    me = function (e, t) {
      var a, i;
      let l = arguments.length > 2 && void 0 !== arguments[2] && arguments[2],
        n = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : 0;
      null === x || void 0 === x || x(e), null === c || void 0 === c || c(), z(l ? {
        title: "".concat((0, bedCategoryLabel)(t), " removed"),
        detail: n > 0 ? "".concat(n, " ").concat(1 === n ? "bed" : "beds", " moved to Standard") : "Total capacity unchanged"
      } : "".concat(null !== (a = null === (i = (0, readBedCategoryCounts)(e)) || void 0 === i ? void 0 : i.get(t)) && void 0 !== a ? a : "Updated", " available \xb7 ").concat(t.replace(/_/g, " "))), G(!1), B(!1), S(null), F(null), null === h || void 0 === h || h(!1);
    },
    ve = "category" === _ && M ? he : "reservations" === _ && R ? () => {
      S(R), O(null);
    } : () => {
      H || (B(!1), O(null), F(null), S(null), null === h || void 0 === h || h(!1));
    },
    ge = _ && (0, jsxs)(WorkFlowPanel, {
      wide: u,
      embedded: p,
      onBack: H ? void 0 : ve,
      backDisabled: H,
      stepKey: "".concat(_, ":").concat(E || ""),
      children: ["add-category" === _ && (0, jsxs)(Fragment, {
        children: [(0, jsx)(WorkflowHeading, {
          title: "Add bed",
          subtitle: l.name
        }), (0, jsx)(RecoveredBedCategoryFlow, {
          hospitalId: l.id,
          adding: !0,
          onClose: () => {
            G(!1), S(null), F(null), null === h || void 0 === h || h(!1);
          },
          onConfirmed: me,
          onLockChange: G
        })]
      }), "category" === _ && J && (0, jsxs)(Fragment, {
        children: [(0, jsx)(WorkflowHeading, {
          title: J.name,
          subtitle: l.name
        }), "retire" === M ? (0, jsx)(RecoveredBedRetirementFlow, {
          hospitalId: l.id,
          category: J.id,
          onClose: he,
          onConfirmed: (e, t, a) => me(e, t, !0, a),
          onLockChange: G
        }) : M ? (0, jsx)(RecoveredBedCategoryFlow, {
          hospitalId: l.id,
          category: J.id,
          onClose: he,
          onConfirmed: me,
          onLockChange: G
        }) : (0, jsxs)(Fragment, {
          children: [(0, jsxs)(WorkflowGroup, {
            iconRows: !0,
            children: [(0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.available), {}, {
              label: "Available",
              value: display(J.available),
              onClick: P && "all" !== J.id ? () => B(!0) : void 0
            })), "all" !== J.id && f && (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, (0, rateIdentity)({
              family: "room",
              type: E
            })), {}, {
              label: "Price",
              value: null === q ? "Loading\u2026" : Y ? Q : "Price unavailable",
              onClick: Y ? () => f(J.id) : void 0
            })), null !== J.total && (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.total), {}, {
              label: "Total capacity",
              value: display(J.total)
            })), null !== J.unavailable && (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.unavailable), {}, {
              label: "Not available",
              value: display(J.unavailable)
            })), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.reported), {}, {
              label: "Last reported",
              value: se
            })), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.reservations), {}, {
              label: "Reservations",
              value: ie(te),
              onClick: pe
            }))]
          }), K && "all" !== J.id && !["standard", "icu"].includes(J.id) && (0, jsx)(WorkflowGroup, {
            iconRows: !0,
            children: (0, jsx)(RecoveredPropertyRow, {
              icon: Trash2,
              tone: "danger",
              label: "Remove bed type",
              detail: te.length ? "Active reservations" : void 0,
              onClick: te.length || r || d ? void 0 : () => B("retire")
            })
          }), null !== J.unavailable && (0, jsx)("p", {
            className: "px-2 text-xs text-muted-foreground",
            children: "Unavailable does not mean occupied."
          })]
        })]
      }), "activity" === _ && (0, jsxs)(Fragment, {
        children: [(0, jsx)(WorkflowHeading, {
          title: "Recent bed request update",
          subtitle: l.name
        }), ee ? (0, jsxs)(WorkflowGroup, {
          iconRows: !0,
          children: [(0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, (0, bedRequestIdentity)({
            bed_type: ee.category
          })), {}, {
            label: ee.title,
            detail: ee.status
          })), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.reported), {}, {
            label: "Reported",
            value: (0, formatHospitalDateTime)(ee.timestamp)
          })), (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.available), {}, {
            label: "Current availability",
            value: null === s.available ? "Not reported" : "".concat(s.available, " available")
          }))]
        }) : (0, jsx)("p", {
          className: "text-sm text-muted-foreground",
          children: "Update unavailable."
        }), (0, jsx)("p", {
          className: "text-xs text-muted-foreground",
          children: "A request update does not confirm admission."
        }), (0, jsx)(WorkflowGroup, {
          iconRows: !0,
          children: (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, bedFactIdentity.reservations), {}, {
            label: "Reservations",
            value: ne,
            onClick: pe
          }))
        })]
      }), "reservations" === _ && (0, jsxs)(Fragment, {
        children: [(0, jsx)(WorkflowHeading, {
          title: "Reservations",
          subtitle: J && "all" !== J.id ? J.name : l.name
        }), ue, (0, jsx)(WorkflowActions, {
          children: (0, jsx)(WorkflowPrimary, {
            onClick: ve,
            children: "Done"
          })
        })]
      })]
    });
  return (0, jsx)(HospitalWorkflowLayout, {
    wide: u,
    overview: re,
    panel: ge
  });
};
