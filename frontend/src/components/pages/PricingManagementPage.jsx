import React,{useCallback,useState} from 'react';
import {toast} from 'sonner';
import {FacilityPricingWorkflow} from './pricing/FacilityPricingWorkflow';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { PricingManagementPageView } from './pricing/PricingManagementPageView';
import { usePricingPageChrome } from './pricing/usePricingPageChrome';
import { usePricingPageController } from './pricing/usePricingPageController';
import { usePricingRouteBridge } from './pricing/usePricingRouteBridge';

export const PricingManagementPage = () => {
  const { profile, isAdmin, isOrgAdmin, isProvider, isDriver } = useAuth();
  const { isPhone, isTablet, isMobile } = useNavigation();
  const controller = usePricingPageController({
    profile,
    admin: isAdmin(),
    orgAdmin: isOrgAdmin(),
    provider: isProvider(),
    driver: isDriver(),
    isMobile,
  });

  const [facilityEntry,setFacilityEntry]=useState(null);
  const openFacilityPricing=useCallback((row=null)=>{
    if(!controller.canSelectPricing)return;
    const facilityId=row?.hospital_id||row?.hospitalId||null;
    setFacilityEntry({facilityId});
  },[controller.canSelectPricing]);
  const onOpenFacilityPricing=controller.canSelectPricing?openFacilityPricing:null;
  usePricingRouteBridge({
    pricingRouteContext: controller.pricingRouteContext,
    showPricingCommandUnavailable: controller.showPricingCommandUnavailable,
    openFacilityPricing:onOpenFacilityPricing,
    handleOpenPricingStats: controller.handleOpenPricingStats,
  });

  const chrome = usePricingPageChrome({
    roleKind: controller.roleKind,
    analyticsModalOpen: controller.analyticsModalOpen,
    handleOpenPricingStats: controller.handleOpenPricingStats,
  });

  const confirmPrice=row=>{
    toast.success(row?.removed?'Price removed.':'Price saved.');
    if(row?.removed)controller.setFocused(null);
    else if(row?.id)controller.setFocused(row.id);
    if(controller.kpiFilter==='global'||controller.searchTerm||controller.pagination.currentPage>1){controller.setDesktopFilters({search:'',family:'all',kpiFilter:'all'});controller.pagination.resetPagination();}
    else controller.fetchPricing();
  };
  return (
    <>
    <PricingManagementPageView
      onPriceConfirmed={confirmPrice}
      onOpenAdd={onOpenFacilityPricing}
      controller={controller}
      chrome={chrome}
      isPhone={isPhone}
      isTablet={isTablet}
      isMobile={isMobile}
    />
    {facilityEntry&&controller.canSelectPricing&&<FacilityPricingWorkflow entry={facilityEntry} onClose={()=>setFacilityEntry(null)} onConfirmed={row=>{setFacilityEntry(null);confirmPrice(row);}}/>}
    </>
  );
};

export { PricingDesktopWorkspace } from './pricing/PricingDesktopWorkspace';
export { PricingManagementPageView } from './pricing/PricingManagementPageView';
