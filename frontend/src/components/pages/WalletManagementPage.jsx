import React, { useMemo, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { usePageFooter, usePageHeader, usePageShell } from '../../contexts/LayoutContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { MobileWallet } from '../mobile/MobileWallet';
import { TabletWallet } from '../tablet/TabletWallet';
import { FinanceStatisticsSheet as AnalyticsModal } from '../mobile/FinanceStatisticsSheet';
import { FilterSheet } from '../common/FilterSheet';
import { SEOHead } from '../common/SEOHead';
import { PaymentReceiptDialog } from './wallet/PaymentReceiptDialog';
import { PaymentsDesktopWorkspace } from './wallet/PaymentsDesktopWorkspace';
import { createWalletFilters } from './wallet/walletPageModel';
import { useWalletPageController } from './wallet/useWalletPageController';
import { useWalletReceiptHandoff } from './wallet/useWalletReceiptHandoff';
import { OrganizationPayoutReview } from './wallet/OrganizationPayoutReview';
import { canReviewOrganizationPayout } from './wallet/payoutReviewModel';

// Compatibility contract: the desktop workspace owns useRowSelection(activeItems)
// and BulkActionBar while this route remains the public WalletManagementPage export.
export const WalletManagementPage = () => {
  const { user, profile, isAdmin, isOrgAdmin, isIsolatedDemo } = useAuth();
  const admin = isAdmin();
  const orgAdmin = isOrgAdmin();
  // Financial presentation state (including selected receipts) belongs to the
  // authenticated actor and organization. A scope switch never reuses the
  // previous actor's cached data, filters or open detail sheet.
  if (!user?.id || (!admin && !orgAdmin)) return null;
  const scopeKey = [user.id, admin ? 'admin' : 'org_admin', profile?.organization_id || 'none', isIsolatedDemo === true ? 'demo' : 'live'].join(':');
  return <ScopedWalletManagementPage key={scopeKey} user={user} profile={profile} admin={admin} orgAdmin={orgAdmin} demo={isIsolatedDemo === true}/>;
};
const ScopedWalletManagementPage = ({ user, profile, admin, orgAdmin, demo }) => {
  const [payoutOpen,setPayoutOpen] = useState(false);
  const payoutReview = canReviewOrganizationPayout({demo,admin,orgAdmin,actorId:user.id,organizationId:profile?.organization_id});
  const onOpenPayout = payoutReview ? () => setPayoutOpen(true) : undefined;
  const { isPhone, isTablet, isMobile } = useNavigation();
  const controller = useWalletPageController({
    profile,
    isAdmin: admin,
    isOrgAdmin: orgAdmin,
    isMobile,
  });

  useWalletReceiptHandoff({
    actorId: user?.id,
    allowed: admin || orgAdmin,
    setActiveTab: controller.setActiveTab,
    setSelectedPayment: controller.setSelectedPayment,
  });

  const headerActions = useMemo(() => (
    <span className="hidden md:inline-flex items-center rounded-pill bg-card/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
      {admin ? 'Platform admin' : 'Hospital admin'}
    </span>
  ), [admin]);

  usePageHeader('Payments', headerActions);
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });
  const sharedDialogs = (
    <>
      {payoutReview && <OrganizationPayoutReview open={payoutOpen} onClose={()=>setPayoutOpen(false)} organizationId={profile.organization_id} wallet={controller.wallet} readState={controller.readState} formatCurrency={controller.formatCurrency}/>}
      <PaymentReceiptDialog
        payment={controller.selectedPayment}
        organizationScoped={orgAdmin}
        onClose={() => controller.setSelectedPayment(null)}
        formatCurrency={controller.formatCurrency}
        formatPaymentMethod={controller.formatPaymentMethod}
        formatPaymentDescription={controller.formatPaymentDescription}
      />

      <AnalyticsModal
        open={controller.analyticsModalOpen}
        onClose={() => controller.setAnalyticsModalOpen(false)}
        type="payments"
        analytics={controller.loadedAnalytics}
        blocked={controller.loading || controller.isFetching || (controller.canReadLedger && controller.readState?.ledger !== "ready") || controller.readState?.payments !== "ready"}
      />

      <FilterSheet workflowPresentation={true}
        isOpen={controller.filterSheetOpen}
        onOpenChange={controller.setFilterSheetOpen}
        filterSchema={controller.filterSchema}
        onApply={controller.applyFilters}
        initialValues={controller.activeFilters}
        resetValues={createWalletFilters()[controller.activeTab]}
        resetLabel="Clear"
        title={controller.activeTab === 'ledger' ? 'Transaction filters' : 'Payment filters'}
        viewToggle={null}
        isMobile={isMobile}
      />
    </>
  );

  if (isPhone) {
    return (
      <>
        <SEOHead title="Payments" description="Review balance and payment activity." />
        <MobileWallet
          loading={controller.loading}
          isFetching={controller.isFetching && !controller.mobileLoadingMore}
          errorMessage={controller.loadError}
          hasLoaded={controller.hasLoaded}
          wallet={controller.wallet}
          readState={controller.readState}
          financeMetrics={controller.financeMetrics}
          financeMetricsStale={controller.financeMetricsStale}
          ledger={controller.ledger}
          payments={controller.payments}
          activeTab={controller.activeTab}
          canReadLedger={controller.canReadLedger}
          setActiveTab={controller.setActiveTab}
          search={controller.search}
          onSearchCommit={controller.setSearch}
          filters={controller.activeFilters}
          onOpenFilters={() => controller.setFilterSheetOpen(true)}
          filterSheetOpen={controller.filterSheetOpen}
          onClearFilters={controller.clearFilters}
          onOpenStats={() => controller.setAnalyticsModalOpen(true)}
          statsOpen={controller.analyticsModalOpen}
          onRefresh={controller.fetchData}
          hasMore={Boolean(controller.hasMore[controller.activeTab])}
          isLoadingMore={controller.mobileLoadingMore}
          onLoadMore={controller.handleMobileLoadMore}
          onOpenPayment={controller.setSelectedPayment}
          onOpenPayout={onOpenPayout}
          formatCurrency={controller.formatCurrency}
        />
        {sharedDialogs}
      </>
    );
  }

  if (isTablet) {
    return (
      <>
        <SEOHead title="Payments" description="Review balance, cards, and payment activity." />
        <TabletWallet controller={controller} onOpenPayout={onOpenPayout} />
        {sharedDialogs}
      </>
    );
  }

  return (
    <div className="min-h-[calc(100dvh-3rem)]">
      <SEOHead title="Payments" description="Review balance, cards, and payment activity." />
      <PaymentsDesktopWorkspace
        loading={controller.loading}
        wallet={controller.wallet}
        ledger={controller.ledger}
        payments={controller.payments}
        paymentMethods={controller.paymentMethods}
        readState={controller.readState}
        financeMetrics={controller.financeMetrics}
        financeMetricsStale={controller.financeMetricsStale}
        loadError={controller.loadError}
        hasLoaded={controller.hasLoaded}
        isFetching={controller.isFetching}
        roleKind={admin ? 'admin' : 'org_admin'}
        activeTab={controller.activeTab}
        setActiveTab={controller.setActiveTab}
        fetchData={controller.fetchData}
        onPaymentOpen={controller.setSelectedPayment}
        onOpenPayout={onOpenPayout}
        formatCurrency={controller.formatCurrency}
        formatPaymentMethod={controller.formatPaymentMethod}
        formatPaymentDescription={controller.formatPaymentDescription}
        search={controller.search}
        onSearchCommit={controller.setSearch}
        filters={controller.activeFilters}
        filterSheetOpen={controller.filterSheetOpen}
        onOpenFilters={() => controller.setFilterSheetOpen(true)}
      />
      {sharedDialogs}
    </div>
  );
};

export { PaymentReceiptDialog } from './wallet/PaymentReceiptDialog';
export { PaymentsDesktopWorkspace } from './wallet/PaymentsDesktopWorkspace';
