// Recovered mechanically from preserved V260 browser artifact (module 75473).
// Decision states, mutation guards, review, readback and recovery branches are retained.
import {useState,useRef,useEffect} from "react";
import {jsx,jsxs,Fragment} from 'react/jsx-runtime';
import {WorkflowActions,WorkflowPrimary,WorkflowBack} from "./HospitalWorkflowLayout";
import {bedIdentity} from "../../../constants/recordIdentity";
import {bedCategoryLabel} from "./hospitalBedWorkspaceModel";
import {loadBedCapacity,validateBedCategoryChange,checkBedCategory,changeBedCategory,readBedCategoryCounts} from "../../../services/hospitals/recoveredBedInventory";
import {objectSpread,RecoveredPropertyRow} from "./recoveredBedViewHelpers";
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

