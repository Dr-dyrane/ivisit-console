import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import React from 'react';
import { Check, X, Shield } from 'lucide-react';
import { MobileListRow } from '../canon';
import { RowTrailingValue } from '../canon/GroupedList';
import {
  formatInsurancePlanType,
  normalizeInsuranceStatus,
} from '../../pages/insurance/insurancePageModel';
import {
  getMobileInsuranceOrbClass,
  getMobileInsuranceVital,
} from './mobileInsuranceModel';


export const MobileInsuranceRow = ({
  policy,
  onOpen,
  selectionActive,
  selected,
  selectionMode,
  onToggleSelect,
  onLongPress,
}) => {
  const status = normalizeInsuranceStatus(policy.status);
  const vital = getMobileInsuranceVital(status);
  const planType = formatInsurancePlanType(policy);
  const providerLabel = policy.provider_name || null;
  const title = policy.policy_holder_name || policy.policy_number || providerLabel || 'Unnamed policy';
  const coverageNumber = policy.coverage_percentage == null || policy.coverage_percentage === '' ? NaN : Number(policy.coverage_percentage);
  const coverage = Number.isFinite(coverageNumber) && coverageNumber >= 0 && coverageNumber <= 100 ? `${coverageNumber}%` : null;
  const qualifier = providerLabel !== title ? (providerLabel || planType || null) : (planType || null);
  const verification = policy.verified === true ? 'Verified' : policy.verified === false ? 'Not verified' : null;

  return (
    <MobileListRow
      item={policy}
      dataAttr="data-mobile-insurance-row"
      onOpen={onOpen}
      ariaLabel={[title, qualifier, vital?.pill?.label || status, verification, coverage ? coverage + ' coverage' : null].filter(Boolean).join(', ')}
      roomy
      titleClassName="!text-sm"
      showStatusRail={false}
      fadeOverflow
      orbClass={getMobileInsuranceOrbClass(status)}
      icon={() => <SpatialRecordGlyph kind="insurance" icon={Shield} size={38} />} spatialIdentity
      orbMarker={verification ? {status:policy.verified ? "verified" : "unverified",label:verification,icon:policy.verified ? <Check size={11} strokeWidth={2.7}/> : <X size={11} strokeWidth={2.7}/>,className:policy.verified ? "text-emerald-700 dark:text-emerald-200 bg-inherit" : "text-muted-foreground bg-inherit"} : null}
      title={title}
      meta={qualifier}
      trailing={<RowTrailingValue primary={Boolean(coverage)} label={coverage ? coverage + ' coverage' : undefined}>{coverage}</RowTrailingValue>}
      selectable={selectionActive}
      selected={selected}
      selectionMode={selectionMode}
      onToggleSelect={onToggleSelect}
      onLongPress={onLongPress}
    />
  );
};
