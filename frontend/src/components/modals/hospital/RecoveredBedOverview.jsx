// Recovered mechanically from preserved V260 browser artifact (module 75473).
// Decision states, mutation guards, review, readback and recovery branches are retained.
import {jsx,jsxs,Fragment} from 'react/jsx-runtime';
import {ConfirmedActionCard} from '../../console/ConfirmedActionCard';
import {WorkflowHeading,WorkflowBack,WorkflowGroup} from "./HospitalWorkflowLayout";
import {bedFactIdentity,bedIdentity} from "../../../constants/recordIdentity";
import {describeBedCategory} from "./hospitalBedWorkspaceModel";
import {HospitalBedActivityCard} from "./HospitalBedActivityCard";
import {objectSpread,RecoveredPropertyRow} from "./recoveredBedViewHelpers";
export const renderRecoveredBedOverview = ({l,A,_,C,j,w,V,z,L,u,H,v,$,oe,P,y,ne,se,s,d,c,r,ee,N,k}) => (0, jsxs)(Fragment, {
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
        })), $.map(e => {
          // Without the separate Add bed shortcut, make the existing authorized entry explicit.
          const setup = !L && v && e.id === 'all' && e.total === 0 && e.available === 0;
          return (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({
          label: "all" === e.id && v ? "Total capacity" : e.name,
          detail: setup ? "Set up capacity" : null == e.total ? void 0 : "".concat(e.total, " total"),
          value: setup ? undefined : null == e.total ? (0, describeBedCategory)(e) : null == e.available ? "Not reported" : "".concat(e.available, " available")
        }, (0, bedIdentity)(e.id)), {}, {
          onClick: !_ || u && !H ? "all" === e.id && v ? v : () => oe("category", e.id) : void 0
        }), e.id);
        }), P && (0, jsx)(RecoveredPropertyRow, (0, objectSpread)((0, objectSpread)({}, (0, bedIdentity)("standard")), {}, {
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
    });
