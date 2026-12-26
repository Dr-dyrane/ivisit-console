// Recovered mechanically from preserved V260 browser artifact (module 75473).
// Decision states, mutation guards, review, readback and recovery branches are retained.
import {useState,useEffect,createElement} from "react";
import {jsx,jsxs,Fragment} from 'react/jsx-runtime';
import {Trash2} from "lucide-react";
import {WorkflowHeading,WorkflowActions,WorkflowPrimary,WorkflowGroup,WorkFlowPanel,HospitalWorkflowLayout} from "./HospitalWorkflowLayout";
import {bedFactIdentity,bedRequestIdentity,rateIdentity} from "../../../constants/recordIdentity";
import {bedCategoryLabel,projectBedCategories,reservationBedCategory} from "./hospitalBedWorkspaceModel";
import {loadBedCapacity,isInitialBedInventory,readBedCategoryCounts,isBedCategoryInventoryEnabled} from "../../../services/hospitals/recoveredBedInventory";
import {loadFacilityPricing} from '../../../services/pricing/facilityPricing';
import {formatPricingAmountWithUnit} from '../../pages/pricing/pricingPageModel';
import {projectRecentBedActivity} from "./HospitalBedActivityCard";
import {formatHospitalDateTime} from './hospitalModalModel';
import {objectSpread,RecoveredPropertyRow,display} from "./recoveredBedViewHelpers";
import {RecoveredBedCategoryFlow} from './RecoveredBedCategoryFlow';
import {RecoveredBedRetirementFlow} from './RecoveredBedRetirementFlow';
import {renderRecoveredBedOverview} from './RecoveredBedOverview';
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
    re = renderRecoveredBedOverview({l,A,_,C,j,w,V,z,L,u,H,v,$,oe,P,y,ne,se,s,d,c,r,ee,N,k}),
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
