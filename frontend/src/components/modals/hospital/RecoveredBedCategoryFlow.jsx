// Recovered mechanically from preserved V260 browser artifact (module 75473).
// Decision states, mutation guards, review, readback and recovery branches are retained.
import {useState,useRef,useEffect} from "react";
import {jsx,jsxs,Fragment} from 'react/jsx-runtime';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '../../ui/select';
import {WorkflowActions,WorkflowPrimary,WorkflowBack,WorkflowField,workflowFieldControlClass,WorkflowInput} from "./HospitalWorkflowLayout";
import {bedIdentity} from "../../../constants/recordIdentity";
import {bedCategoryLabel} from "./hospitalBedWorkspaceModel";
import {loadBedCapacity,parseCapacity,validateBedCategoryChange,checkBedCategory,changeBedCategory,readBedCategoryCounts,normalizeBedCategoryName,BUILTIN_BED_CATEGORIES} from "../../../services/hospitals/recoveredBedInventory";
import {objectSpread,RecoveredPropertyRow,RecoveredStepper} from "./recoveredBedViewHelpers";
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

