// Recovered mechanically from preserved V260 browser artifact (module 75473).
// Decision states, mutation guards, review, readback and recovery branches are retained.
import {revealDisclosure} from "../../../utils/revealDisclosure";
import {useState,useRef,useEffect,useLayoutEffect} from "react";
import {jsx,jsxs,Fragment} from 'react/jsx-runtime';
import {ChevronLeft} from "lucide-react";
import {Button} from '../../ui/button';
import {useWorkflowSheetNavigation} from '../../mobile/canon/WorkflowSheetNavigation';
import {ConfirmedActionCard} from '../../console/ConfirmedActionCard';
import {WorkflowHeading,WorkflowActions,WorkflowPrimary,WorkflowBack,WorkflowProgress} from "./HospitalWorkflowLayout";
import {bedFactIdentity} from "../../../constants/recordIdentity";
import {loadBedCapacity,isInitialBedInventory,validateCapacityChange,parseCapacity,checkBedCapacity,changeBedCapacity} from "../../../services/hospitals/recoveredBedInventory";
import {objectSpread,RecoveredPropertyRow,RecoveredStepper,display} from './recoveredBedViewHelpers';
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
    L = P && null !== p && void 0 !== p && p.initialInventorySupported ? x : void 0,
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
  const flow = useRef(null);
  const summary = p && (0, jsx)("p", {
    className: "text-sm",
    children: "Current total " + display(p.total) + " · Reported available " + display(p.available)
  });
  const warning = T && (c === "review" || (c === "change" && (P || m !== String(p.total))));
  useLayoutEffect(() => {
    if (c !== "review") return;
    const heading = (d?.headerHost || flow.current)?.querySelector('[data-visual-role="workflow-title"]');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    }
    flow.current?.scrollIntoView?.({block:"start", container:"nearest"});
  }, [c, d?.headerHost]);
  useLayoutEffect(() => {
    if (c !== "change" && c !== "review") return;
    // The initial form has several fields. Keep its focused input in view while counts are incomplete.
    const target = warning && !P ? '[role="alert"]' : '#new-total-beds';
    if (!P || flow.current?.querySelector(target) === document.activeElement) {
      revealDisclosure(flow.current?.querySelector(target));
    }
  }, [c, warning, P, T]);
  return (0, jsxs)("section", {
    ref: flow,
    "data-bed-capacity-flow": !0,
    className: "flex min-w-0 flex-col gap-2",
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
      }), summary, (0, jsx)(RecoveredStepper, {
        focusOnEntry: !0,
        label: "New total beds",
        id: "new-total-beds",
        min: M,
        value: m,
        onValueChange: D,
        "aria-invalid": !P && warning ? true : undefined,
        "aria-describedby": !P && warning ? "capacity-guidance capacity-warning" : "capacity-guidance"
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
      }), warning && (0, jsx)("p", {
        id: "capacity-warning",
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
      }), summary, (0, jsx)(RecoveredStepper, {
        label: "New total beds",
        id: "new-total-beds",
        min: M,
        value: m,
        onValueChange: D,
        "aria-invalid": !P && warning ? true : undefined,
        "aria-describedby": !P && warning ? "capacity-warning" : undefined,
        disabled: C
      }), (0, jsxs)("p", {
        className: "text-xs text-muted-foreground",
        children: [p.total, " \u2192 ", null !== (a = (0, parseCapacity)(m)) && void 0 !== a ? a : "\u2014"]
      }), P && (0, jsx)(RecoveredStepper, {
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
        id: "capacity-warning",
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

