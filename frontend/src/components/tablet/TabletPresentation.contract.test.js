import fs from 'fs';
import path from 'path';

const read = (relativePath) => fs.readFileSync(path.resolve(__dirname, relativePath), 'utf8');

const routePresentations = [
  ['../pages/TodayHome.jsx', 'MobileToday'],
  ['../pages/GodModeMap.jsx', 'TabletMap'],
  ['../pages/analytics/AnalyticsPageView.jsx', 'TabletAnalytics'],
  ['../pages/hospitals/HospitalsPageView.jsx', 'MobileHospitals'],
  ['../pages/ambulances/AmbulancesPageView.jsx', 'CanonicalDirectoryLayout'],
  ['../pages/doctors/DoctorsPageView.jsx', 'CanonicalDirectoryLayout'],
  ['../pages/VisitsPage.jsx', 'TabletVisits'],
  ['../pages/EmergencyRequestsPage.jsx', 'MobileEmergency'],
  ['../pages/VerificationQueue.jsx', 'CanonicalDirectoryLayout'],
  ['../pages/UsersPage.jsx', 'TabletUsers'],
  ['../pages/organizations/OrganizationsPageView.jsx', 'TabletOrganizations'],
  ['../pages/settings/SettingsPageView.jsx', 'TabletSettings'],
  ['../pages/health-news/HealthNewsPageView.jsx', 'TabletHealthNews'],
  ['../pages/SupportTicketsPage.jsx', 'TabletSupport'],
  ['../pages/insurance/InsurancePageView.jsx', 'TabletInsurance'],
  ['../pages/subscriptions/SubscriptionManagementPageView.jsx', 'TabletSubscriptions'],
  ['../pages/WalletManagementPage.jsx', 'TabletWallet'],
  ['../pages/pricing/PricingManagementPageView.jsx', 'CanonicalDirectoryLayout'],
];

describe('dedicated tablet presentation ownership', () => {
  it.each(routePresentations)('%s explicitly forks to %s', (routePath, componentName) => {
    const source = read(routePath);

    expect(source).toContain('isPhone');
    expect(source).toContain('isTablet');
    expect(source).toContain(`<${componentName}`);
  });

  it('keeps tablet layout independent while sharing approved surface primitives', () => {
    const tabletFiles = fs.readdirSync(__dirname)
      .filter((fileName) => /^Tablet.*\.jsx$/.test(fileName));

    expect(tabletFiles.length).toBeGreaterThanOrEqual(routePresentations.length);

    tabletFiles.forEach((fileName) => {
      let source = read(`./${fileName}`)
        .replace("import { MobileKPIStrip } from '../mobile/MobileKPIStrip';", '')
        .replace("import { ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';", '')
        .replace("import { GROUP_PANEL_FLAT } from '../mobile/canon/GroupedList';", '')
        .replace("import { GROUP_PANEL_PAGE_CANVAS, GroupedList, RowTrailingValue } from '../mobile/canon/GroupedList';", '')
        // SearchRow is a shared control, not a phone page/layout.
        .replace("import { SearchRow } from '../mobile/canon/SearchRow';", '')
        .replace("import { visitWhen, getCompactVisitFields, getCompactVisitGroups } from '../mobile/visits/mobileVisitsModel';", '')
        .replace("import { MOBILE_REQUEST_KPIS } from '../mobile/requests/mobileEmergencyModel';", '')
        .replace(/<MobileKPIStrip\b/g, '<SharedKpiStrip');

      if (fileName === 'TabletSettings.jsx') {
        // The approved stacked tablet uses the shared Settings row content,
        // not the phone page shell; split layout retains its own detail rail.
        expect(source).toContain('<TabletPageShell');
        expect(source).toContain('<SettingsDetailRail');
        source = source
          .replace("import { MobileSettingsContent } from '../mobile/settings/MobileSettingsContent';", '')
          .replace("import { MobileSettingsSkeleton } from '../mobile/settings/MobileSettingsSkeleton';", '')
          .replace("import { getMobileSettingsProjection } from '../mobile/settings/mobileSettingsModel';", '')
          .replace(/<MobileSettings(Content|Skeleton)\b/g, '<SharedSettings$1');
      }
      if (fileName === 'TabletMap.jsx') {
        // Network compact record details are shared; the tablet still owns its canvas and shell.
        expect(source).toContain('<TabletPageShell mode="full">');
        expect(source).toContain('data-tablet-map');
        expect(source).toContain("network && selectedMarker && selectedMarker.type!=='hospital' && <MobileMapDetailSheet networkDetail");
        expect(source).toContain('selectedMarker={network ? null : selectedMarker}');
        source = source
          .replace("import { MobileMapDetailSheet } from '../mobile/mobile-map/MobileMapDetailSheet';", '')
          .replace(/<MobileMapDetailSheet\b/g, '<SharedMapDetailSheet');
      }
      expect(source).not.toMatch(/from\s+['"][^'"]*\/mobile(?:\/|['"])/);
      expect(source).not.toContain('MobilePageShell');
      expect(source).not.toMatch(/<Mobile[A-Z]/);
    });
  });

  it('keeps the phone shell free of tablet presentation APIs', () => {
    const source = read('../mobile/MobilePageShell.jsx');

    expect(source).not.toContain('tabletPane');
    expect(source).not.toContain('tabletLayout');
    expect(source).not.toContain('isTablet');
    expect(source).not.toContain('useNavigation');
    expect(source).toContain('data-compact-size="phone"');
  });

  it('gives tablet list and detail columns independent scroll ownership', () => {
    const shell = read('./TabletPageShell.jsx');

    expect(shell).toContain('data-tablet-primary-pane');
    expect(shell).toContain('data-scroll-owner="primary"');
    expect(shell).toContain('data-tablet-detail-pane');
    expect(shell).toContain('data-scroll-owner="detail"');
    expect(shell).toContain('sticky top-0');
    expect(shell).toContain('overflow-y-auto');
  });

  it('measures the split from effective content width through one shared signal (p4/p8)', () => {
    const shell = read('./TabletPageShell.jsx');
    const collection = read('./TabletCollectionPage.jsx');
    const hook = read('./useTabletLayoutMode.js');
    const breakpoints = read('../../config/breakpoints.js');
    const appShell = read('../../app/AppShell.jsx');

    // Shell AND collection derive the mode from the SAME hook -- they can
    // never disagree about split vs stacked.
    expect(shell).toContain("from './useTabletLayoutMode'");
    expect(collection).toContain("from './useTabletLayoutMode'");
    expect(hook).toContain('useNavigation');
    expect(hook).toContain('useLayout');
    expect(hook).toContain('getTabletSplitMode({ width, usesCompactNavigation, sidebarWidth, pairedDirectory, rootSize })');
    expect(read('../mobile/MobileEmergency.jsx')).toContain('useTabletLayoutMode({ pairedDirectory: true })');
    expect(read('../pages/hospitals/HospitalsPageView.jsx')).toContain('useTabletLayoutMode({ pairedDirectory: true })');

    // The chrome deduction mirrors AppShell's bleed padding formula. The
    // NavigationShell contract pins the AppShell side; this pin reds if either
    // side of the mirrored formula drifts.
    expect(appShell).toContain('sidebarWidth + (isBleedPage ? 20 : 48)');
    expect(breakpoints).toContain('(Number(sidebarWidth) || 0) + 20');
    expect(breakpoints).toContain('TABLET_SPLIT_MIN_EFFECTIVE_WIDTH = 896');

    // Hierarchy correction: the LIST is the flexible primary column, the
    // detail a capped secondary rail -- the old inverted ratio is banned.
    expect(shell).toContain('grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]');
    expect(shell).not.toContain('minmax(22rem,29rem)_minmax(18rem,1fr)');

    // Layout state is observable for gates and live checks.
    expect(shell).toContain('data-tablet-layout="split"');
    expect(shell).toContain('data-tablet-layout="stacked"');
    expect(shell).toContain('data-tablet-detail-open');
  });

  it('pushes the stacked detail with a back affordance and shared Escape arbitration (p4/p8)', () => {
    const shell = read('./TabletPageShell.jsx');
    const collection = read('./TabletCollectionPage.jsx');
    const keyboardNav = read('../../hooks/useListKeyboardNav.js');

    // Back affordance: 44px, labeled, focus-ringed (e1/e2 sweeps cover size/ring).
    expect(shell).toContain("detailBackLabel = 'Back to list'");
    expect(shell).toContain('aria-label={detailBackLabel}');
    expect(shell).toContain('data-tablet-detail-layer');
    // The covered list is inert while the detail layer is pushed.
    expect(shell).toContain('inert={Boolean(detailOpen)}');
    // Escape on the layer yields to open dialogs via the SAME guard selector
    // as the list keyboard nav -- one arbitration mechanism, two consumers.
    expect(shell).toContain('OPEN_DIALOG_GUARD_SELECTOR');
    expect(keyboardNav).toContain('export const OPEN_DIALOG_GUARD_SELECTOR');

    // The push is EDGE-TRIGGERED by row activation, never derived from
    // focusedId (wallet-style controllers auto-focus the first row on load).
    expect(collection).toContain('const [detailPushed, setDetailPushed] = useState(false)');
    expect(collection).toContain("detailOpen={layoutMode === 'stacked' && detailPushed}");
    expect(collection).toContain('onDetailClose={closeDetail}');
    // Focus restore targets the activated row's trigger, with the rows
    // viewport as the row-gone fallback.
    expect(collection).toContain('data-tablet-row-trigger');
    expect(collection).toContain('(rowTrigger || scrollRef.current)?.focus()');
  });

  it('keeps tablet KPI and selection grammar inside the tablet collection', () => {
    const collection = read('./TabletCollectionPage.jsx');

    expect(collection).toContain('onSelectAll');
    expect(collection).toContain("'indeterminate'");
    expect(collection).toContain('Select all visible records');
    expect(collection).toContain('role="checkbox"');
    expect(collection).toContain("aria-checked={indeterminate ? 'mixed' : selected}");
    expect(collection).not.toContain("from '../ui/checkbox'");
  });

  // ---- Tablet production-pass behavior gates (non-vacuous: each pins the
  // mechanism that fixes a verified defect; render-level behavior coverage
  // lives in TabletCollectionPage.test.jsx). ----

  const KPI_CONSUMERS = [
    './TabletVisits.jsx',
    './TabletAmbulances.jsx',
    './TabletHospitals.jsx',
    './TabletStaff.jsx',
    './TabletOrganizations.jsx',
    './TabletUsers.jsx',
    './TabletApprovals.jsx',
    './TabletSupport.jsx',
    './TabletHealthNews.jsx',
    './TabletInsurance.jsx',
    './TabletSubscriptions.jsx',
    './TabletPricing.jsx',
  ];

  it('selects KPI chips through the shared selectPrimaryKpis and toggles back to All (g1/g2)', () => {
    const collection = read('./TabletCollectionPage.jsx');

    expect(collection).toContain("import { selectPrimaryKpis } from '../console/KpiStrip'");
    expect(collection).toContain('selectPrimaryKpis({');
    expect(collection).not.toContain('slice(0, 3)');
    // Re-tapping the active non-All chip returns the scope to All (donor KpiStrip).
    expect(collection).toContain("onChange?.(active && option.id !== 'all' ? 'all' : option.id)");
  });

  it.each(KPI_CONSUMERS)('%s threads its domain pinned/importance KPI constants (g1)', (file) => {
    const source = read(file);
    expect(source).toContain('kpiPinnedIds={');
    expect(source).toContain('kpiImportance={');
    // No consumer pre-slices the option list; the strip owns selection.
    expect(source).not.toContain('.slice(0, 3)');
  });

  it('uses the shared full role-scoped KPI strip for Requests', () => {
    const source = read('../mobile/requests/MobileEmergencyList.jsx');
    const controller = read('../mobile/requests/useMobileEmergencyController.js');
    expect(controller).toContain('MOBILE_REQUEST_KPIS');
    expect(source).toContain('kpis={kpis}');
    expect(source).toContain('wrap={false}');
    expect(source).not.toContain('.slice(0, 3)');
    const page = read('../mobile/MobileEmergency.jsx');
    expect(page).toContain('data-tablet-request-layout={tabletMode}');
    expect(page).toContain('data-scroll-owner="primary"');
    expect(page).toContain('data-scroll-owner="detail"');
  });

  it('blocks tablet default and stale actions until an explicit request resolves in scope', () => {
    const page = read('../mobile/MobileEmergency.jsx');
    const controller = read('../pages/requests/useEmergencyRequestsController.js');
    expect(controller).toContain("const deepLinkPending = Boolean(deepLinkKey && !resolvedDeepLink)");
    expect(controller).toContain('!isPlaceholderData && requests.find');
    expect(controller).toContain('getEmergencyRequest(requestId)');
    expect(page).toContain('deepLinkTargetId && controller.activeRequest?.id !== deepLinkTargetId');
    expect(page).toContain('const detail = !detailBlocked && (');
    expect(page).toContain('incomingRequestId || linkUnconsumed || busy');
    expect(page).toContain('if (awaitingTarget || (adaptiveTablet && busy)) return;');
    expect(page).toContain('lastScopeIntent.current !== scopeIntentRevision');
    expect(page).toContain('if (userChangedScope) explicitId.current = null;');
    expect(page).toContain('if (explicitId.current) return;');
    expect(page).not.toContain('scopeChanged && explicitId.current');
    const query = read('../pages/requests/useEmergencyRequestsQueryState.js');
    expect(query.match(/setScopeIntentRevision\(revision => revision \+ 1\)/g)).toHaveLength(3);
  });

  it('debounces search through the lane-neutral useSearchDraft with an immediate clear-x (i2)', () => {
    const collection = read('./TabletCollectionPage.jsx');

    expect(collection).toContain("from '../../hooks/useSearchDraft'");
    expect(collection).toContain('useSearchDraft(searchValue');
    expect(collection).toContain('aria-label="Clear search"');
    // Blur-commit is gone; the debounce owns commits (Enter still commits via submit).
    expect(collection).not.toContain('onBlur={commit}');

    const hook = read('../../hooks/useSearchDraft.js');
    expect(hook).toContain('SEARCH_DEBOUNCE_MS = 300');
    expect(hook).toContain('}, SEARCH_DEBOUNCE_MS)');
    // The mobile canon consumes the SAME hook - one debounce mechanism, two lanes.
    expect(read('../mobile/canon/SearchRow.jsx')).toContain("from '../../../hooks/useSearchDraft'");
  });

  // Windowed feeds (Supabase range fetch) must present honest page controls;
  // a "Load more" that replaces rows is a lying label (i1). And the inverse:
  // grow-window feeds must NOT present "Page X of Y" Prev/Next -- Staff and
  // Ambulances shipped exactly that lie (their page models widen limit to
  // currentPage * itemsPerPage at offset 0 on compact surfaces) until the
  // 2026-07-11 adversarial review caught it.
  const WINDOWED_PAGES = [
    './TabletHospitals.jsx',
    './TabletOrganizations.jsx',
    './TabletUsers.jsx',
    './TabletApprovals.jsx',
    './TabletSupport.jsx',
    './TabletHealthNews.jsx',
  ];
  // TWO-SIDED semantic pin: each accumulating page's label is bound to the
  // accumulation recipe IN ITS DATA SOURCE, not to a prose comment (the comment
  // gate was vacuous -- refuted by review). If a controller stops accumulating,
  // the recipe pin reds; if a page swaps to Prev/Next over a grow-window, the
  // no-TabletPaginationFooter pin reds.
  const ACCUMULATING_PAGES = [
    ['./TabletInsurance.jsx', '../pages/insurance/useInsurancePageData.js', 'currentPage * itemsPerPage'],
    ['./TabletPricing.jsx', '../pages/pricing/pricingPageModel.js', 'currentPage * itemsPerPage'],
    ['./TabletSubscriptions.jsx', '../pages/subscriptions/useSubscriptionPageController.js', 'mobileVisibleSubscribers'],
    ['./TabletWallet.jsx', '../pages/wallet/useWalletPageController.js', 'setMobileLimit'],
    ['./TabletVisits.jsx', '../pages/visits/useVisitsDataSource.js', 'compact ? { start: 0, end: paginationRange.end }'],
    ['./TabletStaff.jsx', '../pages/doctors/staffPageModel.js', 'currentPage * itemsPerPage'],
    ['./TabletAmbulances.jsx', '../pages/ambulances/ambulancePageModel.js', 'currentPage * itemsPerPage'],
  ];

  it.each(WINDOWED_PAGES)('%s uses the accumulating directory footer (i1)', (file) => {
    const source = read(file);
    expect(source).toContain('<TabletPaginationFooter');
    expect(source).not.toContain('Load more');
    // Appending preserves the viewport; only a scope change resets it.
    expect(source).toContain('scrollResetKey={pagination?.accumulates ? pagination.scopeRevision : pagination?.currentPage}');
  });

  it.each(ACCUMULATING_PAGES)('%s keeps Load more only because its DATA SOURCE accumulates (i1)', (file, modelPath, recipe) => {
    const source = read(file);
    expect(source).toContain('Load more');
    // Never Prev/Next page numbers over an accumulating feed.
    expect(source).not.toContain('<TabletPaginationFooter');
    // No page-change scroll reset on an appending list (it would yank the user to the top).
    expect(source).not.toContain('scrollResetKey={pagination?.currentPage}');
    // 44px target + visible focus on the load-more control.
    expect(source).toContain('h-11 w-full rounded-button');
    expect(source).toContain('TABLET_FOCUS_RING');
    // The data source really accumulates -- the label is pinned to the recipe.
    expect(read(modelPath)).toContain(recipe);
  });

  it('forwards the checkbox mouse event so shift-range selection reaches useRowSelection (i3)', () => {
    const collection = read('./TabletCollectionPage.jsx');
    expect(collection).toContain('onSelectClick?.(event)');
    expect(collection).toContain('onSelectClick={onSelectClick}');

    const selectableConsumers = KPI_CONSUMERS.filter((file) => file !== './TabletHealthNews.jsx');
    [...selectableConsumers, './TabletWallet.jsx'].forEach((file) => {
      expect(read(file)).toContain('onSelectClick={');
    });
  });

  it('wires keyboard navigation and page-change scroll reset over the rows viewport (i4)', () => {
    const collection = read('./TabletCollectionPage.jsx');

    expect(collection).toContain("from '../../hooks/useListKeyboardNav'");
    expect(collection).toContain('useListKeyboardNav({');
    expect(collection).toContain("rowAttr: 'data-tablet-record-row'");
    expect(collection).toContain('onKeyDown={handleListKeyDown}');
    expect(collection).toContain('tabIndex={0}');
    expect(collection).toContain('useScrollResetOnPage(scrollRef, scrollResetKey)');
  });

  it('offers recovery from empty states and surfaces degraded refreshes (i5/i6)', () => {
    const collection = read('./TabletCollectionPage.jsx');

    // emptyAction slot + honest fallbacks derived from page state.
    expect(collection).toContain('emptyAction');
    expect(collection).toContain("{ label: 'Clear search', onClick: () => onSearchCommit('') }");
    expect(collection).toContain("{ label: 'Adjust filters', onClick: onOpenFilters }");
    // Degraded banner: error while rows exist is visible and retryable.
    expect(collection).toContain('error && records.length > 0');
    expect(collection).toContain('data-tablet-degraded');
    expect(collection).toContain('role="alert"');
  });

  it('gives the filter trigger three honest states with popup semantics (i7)', () => {
    const collection = read('./TabletCollectionPage.jsx');

    expect(collection).toContain('haspopup="dialog"');
    expect(collection).toContain('expanded={filterSheetOpen}');
    expect(collection).toContain("filterSheetOpen ? 'open' : (filtersActive ? 'filtered' : 'idle')");
    expect(collection).toContain('aria-haspopup={haspopup}');
    expect(collection).toContain('aria-expanded={expanded}');

    // The former conflators now separate open-state from filtered-state.
    ['./TabletUsers.jsx', './TabletApprovals.jsx', './TabletSupport.jsx', './TabletHealthNews.jsx'].forEach((file) => {
      const source = read(file);
      expect(source).toContain('filterSheetOpen={filterSheetOpen}');
      expect(source).not.toContain('filterSheetOpen ||');
    });
  });

  it('meets 44px targets on tablet interactive controls (e1)', () => {
    const collection = read('./TabletCollectionPage.jsx');

    // Icon buttons, KPI chips, row chevron, checkbox hit-slop, retry + empty CTAs.
    expect(collection).toContain('flex h-11 w-11 shrink-0 items-center justify-center rounded-icon transition-all active:scale-95');
    expect(collection).toContain('flex h-11 shrink-0 items-center gap-2 rounded-pill');
    // Checkbox: 16px visual box + 14px hit-slop pseudo-element = 44px target.
    expect(collection).toContain("before:absolute before:-inset-3.5 before:content-['']");
    expect(collection).not.toContain('h-9 w-9');
    expect(collection).not.toContain('h-10 w-10 shrink-0 items-center justify-center rounded-icon text-muted-foreground');

    const controls = read('./TabletCollectionControls.jsx');
    expect(controls).toContain('h-11');
    expect(controls).not.toContain('h-9');

    // MUTATION-RESISTANT sweep (the old single-line regex was proven vacuous by a
    // live mutation: reverting the wallet eye to h-7 w-7 passed 64/64). Parse every
    // <button ...> opening tag -- across newlines and template-literal classNames --
    // and flag any sub-44px h-*/w-* size unless the control carries a hit-slop
    // pseudo-element (before:-inset*) that restores the 44px target.
    fs.readdirSync(__dirname)
      .filter((fileName) => /^Tablet.*\.jsx$/.test(fileName))
      .forEach((fileName) => {
        const source = read(`./${fileName}`);
        const openingTags = source.match(/<button[\s\S]*?>/g) || [];
        openingTags.forEach((tag) => {
          const classMatch = tag.match(/className=\{?[`"]([\s\S]*?)[`"]\}?/);
          const cls = classMatch ? classMatch[1] : '';
          const subSize = /(?:^|[\s"'`])[hw]-(?:[1-9]|10)(?:[\s"'`]|$)/.test(cls);
          const hasHitSlop = cls.includes('before:-inset');
          expect({ file: fileName, tag: tag.replace(/\s+/g, ' ').slice(0, 90), sub44: subSize && !hasHitSlop })
            .toEqual({ file: fileName, tag: tag.replace(/\s+/g, ' ').slice(0, 90), sub44: false });
        });
      });
  });

  it('restores focus-visible rings on every tablet file that renders raw buttons (e2)', () => {
    const files = fs.readdirSync(__dirname).filter((fileName) => /^Tablet.*\.jsx$/.test(fileName));

    files.forEach((fileName) => {
      const source = read(`./${fileName}`);
      if (!source.includes('<button')) return;
      expect(`${fileName}: ${source.includes('TABLET_FOCUS_RING')}`).toBe(`${fileName}: true`);
    });

    const collection = read('./TabletCollectionPage.jsx');
    expect(collection).toContain("export const TABLET_FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2");
    // The checkbox composes the shared ring on its visual box.
    expect(collection).toMatch(/before:content-\[''\]\ \$\{TABLET_FOCUS_RING\}/);
  });

  it('announces refresh outcomes through a polite live region (e3)', () => {
    const collection = read('./TabletCollectionPage.jsx');

    expect(collection).toContain('aria-live="polite"');
    expect(collection).toContain('List updated');
    expect(collection).toContain('Refresh failed');
    // Falling edge of isFetching drives the announcement.
    expect(collection).toContain('wasFetchingRef.current && !isFetching');
  });

  it('uses the shared emergency lifecycle presentation in the tablet request list', () => {
    const source = read('../mobile/requests/MobileEmergencyList.jsx');
    expect(source).toContain("from '../../pages/requests/emergencyLifecyclePresentation'");
    expect(source).toContain('buildEmergencyLifecyclePresentation(request)');
    expect(source).toContain('requestStatusMarker(lifecycle.status.key)');
    expect(source).toContain('dataAttr = "data-mobile-request-row"');
    expect(source).toContain('fadeOverflow');
    expect(source).toContain('compactTrailing');
  });

  it.each([
    '../pages/health-news/HealthNewsDetailRail.jsx',
    '../pages/support/SupportDetailRail.jsx',
    '../pages/users/UsersDetailRail.jsx',
    '../pages/verification/ApprovalDetailRail.jsx',
  ])('%s supports an embedded tablet rail', (railPath) => {
    const source = read(railPath);

    expect(source).toContain('embedded = false');
    expect(source).toMatch(/<DetailRailShell embedded=\{embedded\}(?: canvas=\{canvas\})?>/);
  });

  it('adapts the canonical Today and Hospital surfaces rather than duplicating them', () => {
    const today = read('../pages/TodayHome.jsx');
    const hospitals = read('../pages/hospitals/HospitalsPageView.jsx');
    expect(today).toContain('return isPhone || isTablet');
    expect(today).toContain('adaptiveTablet: adaptiveView');
    expect(today).toContain('const adaptiveView = !isPhone');
    expect(today).not.toContain('<TabletToday');
    expect(hospitals).toContain('const compact=isPhone||isTablet');
    expect(hospitals).toContain('data-tablet-hospital-layout={tabletMode}');
    expect(hospitals).toContain('<HospitalRecordWorkspace');
    expect(hospitals).not.toContain('<TabletHospitals');
  });
  it('auto-opens only the visible scoped split-view hospital and keeps the detail vertical', () => {
    const hospitals = read('../pages/hospitals/HospitalsPageView.jsx');
    const directory = read('../mobile/MobileHospitals.jsx');
    expect(directory).toContain('controller.hospitalGroups[0]?.items[0]');
    expect(directory).toContain('!loading&&!controller.showTopSectionLoading&&!controller.isBuffering');
    expect(hospitals).toContain("tabletMode==='split'&&!detailCollapsed&&!recordOpen&&!editingRecord&&!explicitHospital");
    expect(hospitals).toContain("onClose={tabletMode==='stacked'?closeWorkflow:undefined}");
    expect(hospitals).toContain('activeHospitalId={isTablet&&tabletMode');
    expect(hospitals).toContain('data-tablet-detail-collapsed={detailCollapsed');
    expect(hospitals).toContain('setDetailCollapsed(false);return;');
    expect(hospitals).toContain('overflow-y-auto overflow-x-hidden');
    expect(hospitals).toContain('adaptiveTablet={isTablet}');
    expect(directory).toContain('!controller.refetching&&controller.settledRows&&!errorMessage');
    expect(hospitals).toContain('!pagination.hasNextPage&&!visibleRows.some');
    expect(hospitals).toContain("actions.handleModalClose();}");
  });

});
