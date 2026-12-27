import React from 'react';
import { AlertTriangle, Clock, Shield, ShieldCheck } from 'lucide-react';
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

const getStatusIcon = (status) => {
  switch (normalizeInsuranceStatus(status)) {
    case 'active':
      return ShieldCheck;
    case 'pending':
      return Clock;
    case 'expired':
      return AlertTriangle;
    default:
      return Shield;
  }
};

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

  return (
    <MobileListRow
      item={policy}
      dataAttr="data-mobile-insurance-row"
      onOpen={onOpen}
      ariaLabel={[title, qualifier, vital?.pill?.label || status, policy.verified === true ? 'Verified' : null, coverage ? coverage + ' coverage' : null].filter(Boolean).join(', ')}
      roomy
      titleClassName="!text-sm"
      showStatusRail={false}
      fadeOverflow
      orbClass={getMobileInsuranceOrbClass(status)}
      icon={getStatusIcon(status)}
      title={title}
      meta={[qualifier, policy.verified === true && coverage ? 'Verified' : null].filter(Boolean).join(' · ') || null}
      trailing={<RowTrailingValue primary={Boolean(coverage)} label={coverage ? coverage + ' coverage' : undefined}>{coverage || (policy.verified === true ? 'Verified' : null)}</RowTrailingValue>}
      selectable={selectionActive}
      selected={selected}
      selectionMode={selectionMode}
      onToggleSelect={onToggleSelect}
      onLongPress={onLongPress}
    />
  );
};
