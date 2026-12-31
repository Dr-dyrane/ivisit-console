import React from 'react';
import { BadgeDollarSign } from 'lucide-react';
import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import { getPricingScopeLabel, getPricingRateIdentity, getPricingSourceIdentity } from '../../pages/pricing/pricingPageModel';
import { RowTrailingValue, ROW_IDENTITY_TONES } from '../canon/GroupedList';
import {
  OverviewGroup,
  MobileListRow,
  SkeletonGroupList,
} from '../canon';
import {
  MobileListEmpty,
  MobileListEnd,
  MobileListLoadMore,
  MobileListLoadingMore,
} from '../MobileListStates';
import {
  formatMobilePricingValue,
  getMobilePricingTitle,
  getMobilePricingFamily,
} from './mobilePricingModel';

// Keep the decorative component identity stable during row refreshes.
const spatialIconByType = new Map();
const getSpatialIcon = (Icon) => {
  if (!spatialIconByType.has(Icon)) {
    spatialIconByType.set(Icon, ({size}) => <SpatialRecordGlyph kind="pricing" icon={Icon} size={size}/>);
  }
  return spatialIconByType.get(Icon);
};

export const MobilePricingList = ({
  groups,
  showLoading,
  selectionEnabled,
  selectedIdSet,
  selectionMode,
  onSelect,
  onOpen,
  activeRecordId, inlineDetail=false,
  observerTarget,
  isLoadingMore,
  displayItems,
  loading,
  hasMore,
  armed,
  requestLoad,
  errorMessage,
  searchTerm,
  hasFilter,
  onRefresh,
  onResetFilters,
}) => (
  <>
    <div className="mt-3 space-y-[18px]">
      {showLoading ? (
        <SkeletonGroupList groups={2} rowsPerGroup={[3, 2]} trailing="pill" />
      ) : groups.map((group) => (
        <OverviewGroup surface="page" key={group.key} label={group.label} count={group.items.length} items={group.items} frosted hairlineInset={62} isPinned={item=>item.id===activeRecordId||selectedIdSet.has(item.id)} render={item=>{
            const rate = getPricingRateIdentity(item);
            const source = getPricingSourceIdentity(item);
            const SourceIcon = source.icon;
            const title = getMobilePricingTitle(item);
            const value = formatMobilePricingValue(item);
            const scope = getPricingScopeLabel(item);
            return (
                <MobileListRow
                  item={item}
                  dataAttr="data-mobile-pricing-row"
                  onOpen={onOpen}
                  current={activeRecordId===item.id} inlineDetail={inlineDetail}
                  roomy
                  fadeOverflow
                  titleClassName="!text-sm"
                  showStatusRail={false}
                  ariaLabel={[title, getMobilePricingFamily(item) === 'room' ? 'Room rate' : 'Care service', scope, value].join(', ')}
                  orbClass={ROW_IDENTITY_TONES[rate.tone]}
                  icon={getSpatialIcon(rate.icon)}
                  iconSize={38}
                  spatialIdentity
                  title={title}
                  orbMarker={source.id === "facility" ? { status: source.id, label:source.label, icon:<SourceIcon size={11} strokeWidth={2.7} /> } : undefined}
                  trailing={<RowTrailingValue primary label={value}>{value}</RowTrailingValue>}
                  selectable={selectionEnabled}
                  selected={selectedIdSet.has(item.id)}
                  selectionMode={selectionMode}
                  onToggleSelect={(selectedItem) => onSelect?.(
                    selectedItem.id,
                    !selectedIdSet.has(selectedItem.id),
                  )}
                  onLongPress={(selectedItem) => onSelect?.(selectedItem.id, true)}
                />
            );
          }}/>
      ))}
    </div>

    <div
      ref={observerTarget}
      className="min-h-[64px] flex flex-col items-center justify-center gap-2"
    >
      {isLoadingMore && displayItems.length > 0 && <MobileListLoadingMore />}
      {!loading && !isLoadingMore && hasMore && (
        <MobileListLoadMore armed={armed} onRequest={requestLoad} labelTone="plain" />
      )}
      {!loading && !hasMore && displayItems.length > 0 && (
        <MobileListEnd label="End of pricing list" />
      )}
    </div>

    {!showLoading && displayItems.length === 0 && (
      <MobileListEmpty
        icon={BadgeDollarSign}
        label={errorMessage ? 'Pricing did not load' : 'No pricing rules found'}
        reason={errorMessage ? 'error' : searchTerm ? 'search' : hasFilter ? 'filtered' : 'empty'}
        hint={errorMessage || (searchTerm
          ? `No pricing matches "${searchTerm}".`
          : hasFilter
            ? 'Reset filters to view all pricing rules.'
            : 'Pricing rules for this scope will appear here.')}
        onRecover={errorMessage ? onRefresh : hasFilter ? onResetFilters : undefined}
        recoverLabel={errorMessage
          ? 'Try Again'
          : searchTerm
            ? 'Clear Search'
            : hasFilter
              ? 'Reset Filters'
              : undefined}
        labelTone="plain"
      />
    )}
  </>
);
