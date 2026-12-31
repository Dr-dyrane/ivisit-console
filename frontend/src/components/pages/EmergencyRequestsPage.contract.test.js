import fs from 'fs';
import { getAccessibleNav } from '../../config/navigation';
import { getProtectedRoutesForRole, getRouteProtection } from '../../config/routes';
import {
  readAnalyticsModalImplementation,
  readPageDataImplementation,
  readSourceEstate,
} from '../../test/sourceEstates';

const readSourceFiles = (paths) => paths
  .map((filePath) => fs.readFileSync(filePath, 'utf8'))
  .join('\n');

const REQUESTS_PAGE_FILES = [
  'src/components/pages/EmergencyRequestsPage.jsx',
  'src/components/pages/requests/requestPageModel.js',
  'src/components/pages/requests/emergencyLifecyclePresentation.js',
  'src/components/pages/requests/useEmergencyRequestsController.js',
  'src/components/pages/requests/useEmergencyRequestsQueryState.js',
  'src/components/pages/requests/useEmergencyRequestsRealtime.js',
  'src/components/pages/requests/useEmergencyRequestsChrome.js',
  'src/components/pages/requests/useEmergencyRequestCommands.js',
  'src/components/pages/requests/RequestsDesktopWorkspace.jsx',
  'src/components/pages/requests/RequestsDesktopList.jsx',
  'src/components/pages/requests/RequestDetailRail.jsx',
];

const REQUESTS_MOBILE_FILES = [
  'src/components/mobile/MobileEmergency.jsx',
  'src/components/mobile/requests/mobileEmergencyModel.js',
  'src/components/mobile/requests/useMobileEmergencyController.js',
  'src/components/mobile/requests/MobileEmergencyList.jsx',
  'src/components/mobile/requests/MobileEmergencyDetailSheet.jsx',
];

const readRequestsPageSource = () => readSourceFiles(REQUESTS_PAGE_FILES);
const readRequestsMobileSource = () => readSourceFiles(REQUESTS_MOBILE_FILES);
const readRequestsRouteSource = () => readSourceFiles([
  'src/app/AppRoutes.jsx',
  'src/app/appRouteMetadata.js',
]);
const readEmergencyServiceSource = () => readSourceEstate({
  files: ['src/services/emergencyService.js'],
  directories: ['src/services/emergency'],
});
const readEmergencyRequestModalSource = () => readSourceEstate({
  files: ['src/components/modals/EmergencyRequestModal.jsx'],
  directories: ['src/components/modals/emergency-request'],
});

describe('EmergencyRequestsPage service ownership contract', () => {
  it('keeps Requests production modules small and split at explicit ownership boundaries', () => {
    const facadeSource = fs.readFileSync('src/components/pages/EmergencyRequestsPage.jsx', 'utf8');
    const workspaceSource = fs.readFileSync('src/components/pages/requests/RequestsDesktopWorkspace.jsx', 'utf8');
    const controllerSource = fs.readFileSync('src/components/pages/requests/useEmergencyRequestsController.js', 'utf8');

    expect(facadeSource).toContain("from './requests/useEmergencyRequestsController'");
    expect(facadeSource).toContain("from './requests/RequestsDesktopWorkspace'");
    expect(workspaceSource).toContain("from './RequestsDesktopList'");
    expect(workspaceSource).toContain("from './RequestDetailRail'");
    expect(controllerSource).toContain("from './useEmergencyRequestsQueryState'");
    expect(controllerSource).toContain("from './useEmergencyRequestsRealtime'");
    expect(controllerSource).toContain("from './useEmergencyRequestsChrome'");
    expect(controllerSource).toContain("from './useEmergencyRequestCommands'");

    [...REQUESTS_PAGE_FILES, ...REQUESTS_MOBILE_FILES].forEach((filePath) => {
      const lineCount = fs.readFileSync(filePath, 'utf8').split(/\r?\n/).length;
      expect(lineCount).toBeLessThanOrEqual(500);
    });
  });

  it('keeps Requests list/count/payment reads owned by emergencyService', () => {
    const pageSource = readRequestsPageSource();
    const serviceSource = readEmergencyServiceSource();
    const queryHookSource = fs.readFileSync('src/hooks/useEmergencyQuery.js', 'utf8');

    // S3 migration: the route-owned page read now flows through useEmergencyQuery,
    // the only caller of the service projection. The page reads the ['emergency']
    // cache, never the raw table, and never invokes the service read directly.
    expect(pageSource).toContain('useEmergencyQuery(queryFilter');
    expect(queryHookSource).toContain('getEmergencyRequestsPage({ ...filter, abortSignal: signal })');
    expect(pageSource).not.toContain('getEmergencyRequestsPage({');
    expect(pageSource).not.toContain("supabase.from('emergency_requests')");
    expect(pageSource).not.toContain("supabase.from('payments')");
    expect(pageSource).not.toContain('applyAuthFilter(query');
    expect(pageSource).not.toContain('usePageData');
    expect(pageSource).not.toContain('emergencyData?.stats');
    expect(pageSource).toContain('const [requestStats, setRequestStats] = useState(null)');
    expect(pageSource).toContain('setRequestStats(stats || null)');
    expect(pageSource).toContain('statistics={requestStats}');
    expect(pageSource).toContain('stats={requestStats}');
    expect(pageSource).toContain('stats={requestStats}');
    expect(pageSource).not.toContain('stats={requestStats || {');

    expect(serviceSource).toContain('export async function getEmergencyRequestsPage');
    expect(serviceSource).toContain('export async function getEmergencyRequestsPageStats');
    expect(serviceSource).toContain('async function getEmergencyPageExactCount');
    expect(serviceSource).toContain("supabase.from(TABLE_NAME).select('*', { count: 'exact', head: true })");
    expect(serviceSource).toContain(".from('payments')");
    expect(serviceSource).toContain('applyEmergencyRequestScope');
    expect(serviceSource).toContain('normalizeEmergencyRequestRow');
  });

  it('keeps Requests filters, exact counts, sort, and pagination service-owned', () => {
    const pageSource = readRequestsPageSource();
    const serviceSource = readEmergencyServiceSource();

    expect(pageSource).toContain('const buildRequestsServiceFilter = (filters = {}) =>');
    expect(pageSource).toContain('status: filters.status');
    expect(pageSource).toContain('search: filters.search');
    expect(pageSource).toContain('date_from: dateRange.start ?');
    expect(pageSource).toContain('date_to: dateRange.end ?');
    expect(pageSource).toContain('...buildRequestsServiceFilter(filters)');
    expect(pageSource).toContain('useEmergencyQuery(queryFilter, { enabled: authReady })');
    expect(pageSource).toContain('kpiFilter: selectedKpiFilter,');
    expect(pageSource).toContain('limit: pagination.itemsPerPage');
    expect(pageSource).toContain('offset: pagination.paginationRange.start');
    expect(pageSource).toContain('sortKey: sortConfig.key');
    expect(pageSource).toContain('sortDirection: sortConfig.direction');
    // Sort UI: clickable column headers toggle setSortConfig (VisitsPage/HospitalsPage
    // idiom), feeding the sortKey/sortDirection plumbing above into the service filter.
    // The header/sheet/count-row/pagination anatomy composes from the console DS
    // (locked in ConsoleDesignSystem.contract.test.js); the page wires the domain:
    // TIME-only sort key + the shared pagination store.
    expect(pageSource).toContain('const handleSort = useCallback((key) =>');
    expect(pageSource).toContain('setSortConfig((current) => ({');
    expect(pageSource).toContain("import { ActivitySheet, SheetToolbar, SortableColumnHeader, ListRowShell } from '../../console/ActivitySheet';");
    expect(pageSource).toContain("import { getFilterTriggerState } from '../../console/ActivitySheet';");
    expect(pageSource).toContain('<SortableColumnHeader label="Activity" className="ml-auto" sortKey="updated_at" sortConfig={sortConfig} onSort={onSort} />');
    expect(pageSource).toContain('onSort={handleSort}');
    expect(pageSource).toContain('setRequestTotalCount(count || 0);');
    expect(pageSource).toContain('<ActivitySheet');
    expect(pageSource).toContain('itemNoun="requests"');
    expect(pageSource).toContain('pagination={pagination}');
    expect(pageSource).toContain('Number(pagination.totalCount) === 0');
    expect(pageSource).not.toContain('setTotalCount(data.length');
    expect(pageSource).not.toContain('setTotalCount(normalizedRows.length');
    expect(pageSource).not.toContain('pagination.setTotalCount(requests.length');

    expect(serviceSource).toContain('async function getEmergencyPageExactCount(filter = {}, user, abortSignal) {');
    expect(serviceSource).toContain("supabase.from(TABLE_NAME).select('*', { count: 'exact', head: true })");
    expect(serviceSource).toContain('query = applyEmergencyRequestScope(query, user);');
    expect(serviceSource).toContain('query = applyEmergencyListFilters(query, filter);');
    expect(serviceSource).toContain('if (Array.isArray(filter.status)) {');
    expect(serviceSource).toContain('if (filter.status.length > 0) {');
    expect(serviceSource.indexOf('if (filter.status.length > 0) {'))
      .toBeGreaterThan(serviceSource.indexOf('if (Array.isArray(filter.status)) {'));
    expect(serviceSource).not.toContain("if (Array.isArray(filter.status) && filter.status.length > 0) {\n    query = query.in('status', filter.status);\n  } else if (filter.status) {");
    expect(serviceSource).toContain('query = applyEmergencyKpiFilter(query, filter.kpiFilter);');
    expect(serviceSource).toContain("if (kpiFilter === 'booking') return query.eq('service_type', 'booking');");
    expect(serviceSource).toContain('const countPromise = getEmergencyPageExactCount(filter, user, abortSignal);');
    expect(serviceSource).toContain('const statsPromise = getEmergencyRequestsPageStats(statsFilter, user, true, abortSignal);');
    expect(serviceSource).toContain("const sortKey = EMERGENCY_REQUEST_SORT_FIELDS.has(filter.sortKey) ? filter.sortKey : 'updated_at';");
    expect(serviceSource).toContain("dataQuery = dataQuery.order(sortKey, { ascending: filter.sortDirection === 'asc', nullsFirst: false }).order('id', { ascending: true });");
    expect(serviceSource).toContain('const limit = Number(filter.limit);');
    expect(serviceSource).toContain('const offset = Number(filter.offset) || 0;');
    expect(serviceSource).toContain('dataQuery = dataQuery.range(offset, offset + limit - 1);');
    expect(serviceSource).not.toContain('.limit(1000)');
  });

  it('opens Quick Search request deep links through the scoped single-record owner', () => {
    const pageSource = readRequestsPageSource();
    const searchSource = fs.readFileSync('src/services/searchService.js', 'utf8');

    expect(searchSource).toContain('path: `/emergencies?id=${e.id}`');
    expect(pageSource).toContain("new URLSearchParams(location.search).get('id')");
    expect(pageSource).toContain('getEmergencyRequest(requestId)');
    expect(pageSource).toContain("request.id === requestId || request.display_id === requestId");
    expect(pageSource).toContain("toast.info('Request is unavailable in your current scope.')");
    expect(pageSource).not.toContain('deep-link excluded by decision:');
  });

  it('refreshes request details from canonical row truth instead of the opening prop', () => {
    const modalSource = fs.readFileSync('src/components/modals/EmergencyDetailsModal.jsx', 'utf8');
    const serviceSource = readEmergencyServiceSource();

    expect(modalSource).toContain('const projection = await getEmergencyDetailProjection(targetRequestId);');
    expect(modalSource).toContain('setDetailRequest(projection.request);');
    expect(modalSource).toContain('buildEmergencyRenderProjection(activeRequest');
    expect(modalSource).toContain('const sequence = ++refreshSequenceRef.current;');
    expect(modalSource).toContain('latestRequestPropRef.current !== request ||');
    expect(modalSource).toContain('activeRequestIdRef.current !== requestId ||');
    expect(modalSource).toContain('detailOpenRef.current !== isOpen');
    expect(modalSource).toContain('refreshSequenceRef.current += 1;');
    expect(modalSource).toContain('activeRequestId: activeRequestIdRef.current');
    expect(modalSource).toContain('if (!isCurrentRefresh()) return null;');
    expect(modalSource.indexOf('if (!isCurrentRefresh()) return null;'))
      .toBeLessThan(modalSource.indexOf('setPaymentData(projection.latestPayment || null);'));
    expect(modalSource.indexOf('if (!isCurrentRefresh()) return null;'))
      .toBeLessThan(modalSource.indexOf('setVisitOutcome(projection.visitOutcome || null);'));
    expect(modalSource).not.toContain('getEmergencyDetailProjection(request.id, request)');
    expect(serviceSource).toContain('const request = await getEmergencyRequest(requestId);');
    expect(serviceSource).not.toContain('initialRequest?.id === requestId');
  });

  it('surfaces schema cost breakdown and responder telemetry freshness read-only (ADOPT-04/05)', () => {
    const mapperSource = fs.readFileSync('src/utils/emergencyRequestMapper.js', 'utf8');
    const detailsModalSource = fs.readFileSync('src/components/modals/EmergencyDetailsModal.jsx', 'utf8');
    const sectionsSource = fs.readFileSync('src/components/modals/EmergencyDetailsSections.jsx', 'utf8');
    const pageSource = readRequestsPageSource();

    // ADOPT-04: base_cost/distance_surcharge/urgency_surcharge (emergency_requests)
    // plus payments.ivisit_fee_amount normalize into paymentDisplay.breakdown, and
    // the cash approval tile renders that projection field next to the untouched total.
    expect(mapperSource).toContain("['base_cost', 'Base cost']");
    expect(mapperSource).toContain("['distance_surcharge', 'Distance surcharge']");
    expect(mapperSource).toContain("['urgency_surcharge', 'Urgency surcharge']");
    expect(mapperSource).toContain('paymentRecord?.ivisit_fee_amount');
    expect(mapperSource).toContain('breakdown: buildCostBreakdownLines(row, paymentRecord, currency)');
    expect(detailsModalSource).toContain('{renderProjection.paymentDisplay.amountLabel}');
    expect(detailsModalSource).toContain('requestIdentity.payment} label="Recorded payment total"');
    expect(detailsModalSource).toContain('>Recorded payment total</p>');
    expect(detailsModalSource).not.toContain('Fee amount');
    expect(detailsModalSource).toContain('<CostBreakdownLines breakdown={renderProjection.paymentDisplay.breakdown} />');
    expect(sectionsSource).toContain('export const CostBreakdownLines = ({ breakdown }) =>');
    expect(sectionsSource).toContain('if (!Array.isArray(breakdown) || breakdown.length === 0) return null;');
    expect(sectionsSource).toContain('{line.label}');
    expect(sectionsSource).toContain('{line.amountLabel}');

    // ADOPT-05: responder_location_observed_at / responder_location_accuracy_meters
    // bind through the normalized responderDisplay path onto the detail rail and the
    // Assigned Care section. Null telemetry renders as absent -- never fake freshness.
    expect(mapperSource).toContain("const observedAt = row?.responder_location_observed_at;");
    expect(mapperSource).toContain('if (!observedAt) return null;');
    expect(mapperSource).toContain('row?.responder_location_accuracy_meters');
    expect(mapperSource).toContain('locationFreshness: buildResponderLocationFreshness(row)');
    expect(readRequestsMobileSource()).toContain('isAmbulanceService && projection.responderDisplay.hasResponder && projection.responderDisplay.locationFreshness && {');
    expect(readRequestsMobileSource()).toContain("label: 'Responder location', valueOnRight: true, value: projection.responderDisplay.locationFreshness.label");
    expect(sectionsSource).toContain('{responder.hasResponder && responder.locationFreshness && (');
    expect(sectionsSource).toContain('label="Location Updated" value={responder.locationFreshness.label}');

    // Read-surfacing only: the write payload allowlists gained no new columns.
    const payloadSource = fs.readFileSync('src/services/emergency/payloadNormalization.js', 'utf8');
    for (const column of ['base_cost', 'distance_surcharge', 'urgency_surcharge', 'ivisit_fee_amount', 'responder_location_observed_at', 'responder_location_accuracy_meters']) {
      expect(payloadSource).not.toContain(column);
    }
  });

  it('surfaces assignment timeline, status distribution, bed count, and destination read-only (ADOPT-21/31/32)', () => {
    const serviceSource = readEmergencyServiceSource();
    const sectionsSource = fs.readFileSync('src/components/modals/EmergencyDetailsSections.jsx', 'utf8');
    const mapperSource = fs.readFileSync('src/utils/emergencyRequestMapper.js', 'utf8');
    const pageSource = readRequestsPageSource();
    const analyticsModalSource = readAnalyticsModalImplementation();

    // ADOPT-21: current_responder_assignment_id resolves through a read-only
    // single-row fetch into emergency_responder_assignments. The timeline
    // section renders only landed rows; the respond-by window only reads
    // while the offer is still open (DriverAssignmentCard donor parity).
    expect(serviceSource).toContain('export async function getCurrentResponderAssignment');
    expect(serviceSource).toContain(".from('emergency_responder_assignments')");
    expect(serviceSource).toContain("'id,status,offered_at,offer_expires_at,accepted_at,arrived_at,completed_at,ended_at,decline_reason'");
    expect(sectionsSource).toContain('export const AssignmentTimelineSection = ({ request })');
    expect(sectionsSource).toContain('if (!assignment) return null;');
    expect(sectionsSource).toContain("assignment.status === 'offered'");
    expect(sectionsSource).toContain('formatOfferExpiry(assignment.offer_expires_at)');
    expect(sectionsSource).toContain('{assignment.accepted_at && <DetailRow label="Accepted"');
    expect(sectionsSource).toContain('{assignment.arrived_at && <DetailRow label="Arrived"');
    expect(sectionsSource).toContain('{assignment.decline_reason && <DetailRow label="Decline Reason"');
    expect(sectionsSource).toContain('<AssignmentTimelineSection request={request} />');
    // No new realtime channels: the section refetches only when the id changes.
    expect(sectionsSource).not.toContain('.channel(');
    expect(sectionsSource).not.toContain('postgres_changes');

    // ADOPT-31: the AnalyticsModal Status phase reads analytics.byStatus
    // (details-phase fallback chain); Requests feeds it from the SAME exact
    // server counts the stats read already fetches. emergency_requests has no
    // priority column, so no byPriority distribution is fabricated -- the
    // Priority phase keeps its honest empty state.
    expect(analyticsModalSource).toContain('analytics.byCategory || analytics.byStatus');
    expect(serviceSource).toContain('byStatus: {');
    expect(serviceSource).toContain('pending_approval: pending,');
    expect(serviceSource).toContain('in_progress: inProgress,');
    expect(serviceSource).not.toContain('byPriority');

    // ADOPT-32: bed_count is raw text (empty stays absent -- never a
    // fabricated zero) and the Destination line renders only recorded
    // destination_location truth, never an echoed hospital name.
    expect(mapperSource).toContain('destinationDisplay: buildDestinationDisplay(row)');
    expect(mapperSource).toContain("bedCount: toCleanString(row?.bed_count) || null");
    expect(readRequestsMobileSource()).toContain('projection.destinationDisplay.hasDestination && {');
    expect(readRequestsMobileSource()).toContain("label: 'Destination'");
    expect(readRequestsMobileSource()).toContain("label: 'Bed count', valueOnRight: true, value: projection.serviceDisplay.bedCount");

    // Read-surfacing only: the write payload allowlists gained no new columns.
    const payloadSource = fs.readFileSync('src/services/emergency/payloadNormalization.js', 'utf8');
    for (const column of ['offer_expires_at', 'decline_reason', 'accepted_at', 'arrived_at', 'bed_count', 'current_responder_assignment_id']) {
      expect(payloadSource).not.toContain(column);
    }
  });

  it('keeps legacy Requests density views out of the active route renderer', () => {
    const pageSource = readRequestsPageSource();
    const mobileSource = readRequestsMobileSource();
    const activeRequestsSource = `${pageSource}\n${mobileSource}`;

    expect(pageSource).toContain('export const RequestsDesktopWorkspace = (');
    // Signal panel + KPI strip compose from the console DS (this page is the donor);
    // the page keeps its domain maps (signal copy, tone classes, options, counts).
    expect(pageSource).toContain('<DirectoryDisclosure headline={signal.headline} lead={signal}');
    expect(pageSource).toContain('<MobileKPIStrip');
    expect(pageSource).toContain('<RequestRow');
    expect(pageSource).toContain('<RequestDetailRail');
    expect(pageSource).toContain('viewToggle={null}');
    // Mobile Requests now renders the iOS-Settings grouped list (recency panels) via the
    // mobile canon kit (GroupedList/MobileListRow own the recency grouping + row anatomy;
    // recipes are locked in MobileCanonKit.contract.test.js) instead of the flat feed.
    expect(mobileSource).toContain("from './canon/GroupedList'");
    expect(mobileSource).toContain('dataAttr = "data-mobile-request-row"');

    expect(activeRequestsSource).not.toContain('EmergencyRequestListView');
    expect(activeRequestsSource).not.toContain('EmergencyRequestTableView');
    expect(activeRequestsSource).not.toContain('useViewMode');
    expect(activeRequestsSource).not.toContain('setViewMode');
    expect(activeRequestsSource).not.toContain('ViewToggle');
  });

  it('keeps Requests out of private shell chrome', () => {
    const pageSource = readRequestsPageSource();
    const mobileSource = readRequestsMobileSource();
    const activeRequestsSource = `${pageSource}\n${mobileSource}`;
    const forbiddenShellOwners = [
      'SmartHeader',
      'ResponsiveSidebar',
      'IslandNavigation',
      'DynamicBottomBar',
      'ContextAwareFAB',
      'NotificationCenter',
      'MobileNavMenu',
      'ContextPanelShell',
      'SmartFooter',
    ];

    forbiddenShellOwners.forEach((owner) => {
      expect(activeRequestsSource).not.toContain(owner);
    });

    expect(pageSource).toContain("import { usePageFooter, usePageHeader, usePageShell } from '../../contexts/LayoutContext';");
    // The stage owns the atlas + wayfinding dock now (console DS WorkspaceStage
    // renders ConsoleModuleRail); the page stopped importing the rail directly.
    expect(pageSource).toContain("import { WorkspaceStage } from '../../console/WorkspaceStage';");
    expect(pageSource).toContain("import { DetailRailShell } from '../../console/WorkspaceStage';");
    expect(pageSource).toContain("import { useWayfindingNav } from '../../console/WorkspaceStage';");
    expect(pageSource).toContain("import { FilterSheet } from '../common/FilterSheet';");
    expect(pageSource).not.toContain("import { ModalShell } from '../ui/ModalShell';");
    expect(pageSource).toContain('export const RequestDetailRail = ({');
    expect(mobileSource).toContain('dataAttr = "data-mobile-request-row"');
    expect(pageSource).toContain('usePageHeader(');
    expect(pageSource).toContain("'Requests',");
    expect(pageSource).toContain("usePageFooter(null, 'status', false);");
    expect(pageSource).toContain('usePageShell({ bleed: true, hideFab: true });');
  });

  it('keeps Requests realtime and route event side effects scoped and cleaned up', () => {
    const pageSource = readRequestsPageSource();
    const addListeners = pageSource.match(/window\.addEventListener\('/g) || [];
    const removeListeners = pageSource.match(/window\.removeEventListener\('/g) || [];

    // S3 migration: the manual useState/requestSeqRef/withTimeout fetch loop is gone.
    // The page reads via React Query; the realtime channel invalidates the cache.
    expect(pageSource).not.toContain('requestSeqRef');
    expect(pageSource).not.toContain('const fetchRequests = useCallback(async () => {');
    expect(pageSource).not.toContain('isTransientRequestRefreshError');
    expect(pageSource).not.toContain("console.error('Error fetching requests:', error);");
    expect(pageSource).toContain('useEmergencyQuery(queryFilter, { enabled: authReady })');
    expect(pageSource).toContain('const fetchRequests = refetch;');

    expect(pageSource).toContain(".channel('emergency_requests_page_changes')");
    expect(pageSource).toContain("table: 'emergency_requests' }, () => {");
    expect(pageSource).toContain("table: 'payments' }, () => {");
    expect(pageSource).toContain("queryClient.invalidateQueries({ queryKey: ['emergency'] })");
    expect(pageSource).toContain('.subscribe();');
    expect(pageSource).toContain('supabase.removeChannel(channel);');

    expect(addListeners).toHaveLength(4);
    expect(removeListeners).toHaveLength(4);
    expect(pageSource).toContain('const requestPanelContext = useMemo(() => ({');
    expect(pageSource).toContain("window.dispatchEvent(new CustomEvent('emergencyRouteContextUpdated', {");
    expect(pageSource).toContain("window.addEventListener('requestEmergencyRouteContext', publishEmergencyRouteContext);");
    expect(pageSource).toContain("window.removeEventListener('requestEmergencyRouteContext', publishEmergencyRouteContext);");
    expect(pageSource).toContain("window.addEventListener('openEmergencyModal', handleOpenModal);");
    expect(pageSource).toContain("window.addEventListener('openFilters', handleOpenFilters);");
    expect(pageSource).toContain("window.addEventListener('openAnalyticsModal', handleOpenAnalytics);");
    expect(pageSource).toContain("window.removeEventListener('openEmergencyModal', handleOpenModal);");
    expect(pageSource).toContain("window.removeEventListener('openFilters', handleOpenFilters);");
    expect(pageSource).toContain("window.removeEventListener('openAnalyticsModal', handleOpenAnalytics);");
    expect(pageSource).not.toContain("window.addEventListener('resize'");
    expect(pageSource).not.toContain("window.addEventListener('scroll'");
  });

  it('keeps Requests loading, error, empty, selected, and mobile states distinct', () => {
    const pageSource = readRequestsPageSource();
    const mobileSource = readRequestsMobileSource();

    // Count-row copy ('Loading requests' / 'One moment') renders through the DS
    // ActivitySheet from itemNoun="requests"; the skeleton rows are the shared
    // SkeletonRows primitive (both locked in ConsoleDesignSystem.contract.test.js).
    expect(pageSource).toContain('itemNoun="requests"');
    expect(fs.readFileSync('src/components/console/ActivitySheet.jsx', 'utf8')).toContain("'One moment'");
    expect(pageSource).toContain('{loading && <SkeletonRows />}');
    expect(pageSource).toContain('<RequestLoadErrorState message={loadError} onRetry={onRetry} />');
    expect(pageSource).toContain('<RequestLoadNotice message={loadError} onRetry={onRetry} />');
    expect(pageSource).toContain('Number(pagination.totalCount) === 0');
    expect(pageSource).toContain('No matching requests');
    expect(pageSource).toContain('Change filters');
    expect(pageSource).toContain('import { Shimmer }');
    expect(pageSource).toContain('EmptyState, SkeletonRows');
    expect(pageSource).toContain("from '../../console/primitives';");
    expect(pageSource).toContain('const RequestLoadErrorState = ({ message, onRetry }) => (');
    expect(pageSource).toContain('const RequestLoadNotice = ({ message, onRetry }) => (');
    // KPI chip selected/idle + aria-pressed anatomy is locked once in the DS
    // KpiStrip; the row keeps its own selected/idle truth in the page.
    expect(pageSource).toContain('dataAttr="data-request-kpi"');
    expect(fs.readFileSync('src/components/console/ActivitySheet.jsx', 'utf8')).toContain("data-state={selected ? 'selected' : 'idle'}");
    expect(fs.readFileSync('src/components/console/ActivitySheet.jsx', 'utf8')).toContain('aria-pressed={selected}');
    expect(pageSource).toContain('data-state={filterTriggerState}');
    expect(pageSource).toContain('aria-expanded={filterSheetOpen}');

    expect(mobileSource).toContain('<PullToRefresh onRefresh={onRefresh}>');
    // Skeleton-first on EVERY mount: the canon warm-up hook (400ms recipe locked in
    // MobileCanonKit.contract.test.js) guarantees the skeleton shows on cached bottom-nav
    // navigation too (not just refresh), so content never assembles top-to-bottom. When it
    // clears, the group-shaped skeleton is REPLACED in place. The scaffold itself stays
    // SHARED: Requests adopts the same skeleton and compact row identity as Hospital.
    expect(mobileSource).toContain("from './canon/Loading'");
    expect(mobileSource).toContain('const warmingUp = useSkeletonWarmup();');
    expect(mobileSource).toContain('const showSkeleton = warmingUp || (isPlaceholderData && currentPage === 1) || (loading && displayItems.length === 0);');
    expect(mobileSource).toContain('<SearchRow placeholder="Search ID or facility"');
    expect(mobileSource).toContain('{showSkeleton ? <SkeletonGroupPanel rows={6} /> : groupedList}');
    expect(mobileSource).toContain('MobileListLoadMore armed={armed} onRequest={requestLoad} labelTone="plain"');
    expect(mobileSource).toContain('label="Requests did not load"');
    expect(mobileSource).toContain('label="No requests found"');
    expect(mobileSource).toContain("activeKpi={kpiFilter || 'pending'}");
    expect(mobileSource).toContain('<DirectoryDisclosure');
    expect(mobileSource).toContain('orbMarker={{');
    expect(mobileSource).toContain('summaryWorkflow');
    expect(mobileSource).toContain('summaryActions={<>');
    expect(mobileSource).toContain('<WorkflowGroup iconRows>');
    expect(mobileSource).toContain('secondaryLabel="Details"');
    expect(mobileSource).toContain('inlineMode="history"');
    expect(mobileSource).toContain('inlineMode="review"');
    expect(mobileSource).toContain('statsOpen={analyticsOpen}');
    expect(mobileSource).toContain('hasFilter={hasMobileRequestFilters(filters)}');
    expect(pageSource).toContain('workflowPresentation={true}');
    expect(mobileSource).toContain('<MobileDetailSheet');
    // Map owns the close affordance for hosted details; standalone Requests retains
    // the explicit callback and guarded default dismissal.
    expect(mobileSource).toContain('onClose={hostScroll ? undefined : onClose || (() => {if(!actionBusy)setActiveRequestId(null);})}');
  });

  it('uses the approved Hospital workflow components across all phone request states', () => {
    const page = fs.readFileSync('src/components/pages/EmergencyRequestsPage.jsx', 'utf8');
    const stats = fs.readFileSync('src/components/mobile/requests/RequestStatisticsSheet.jsx', 'utf8');
    const confirm = fs.readFileSync('src/components/mobile/requests/RequestConfirmationSheet.jsx', 'utf8');
    const create = fs.readFileSync('src/components/modals/emergency-request/EmergencyRequestModalView.jsx', 'utf8');
    const review = fs.readFileSync('src/components/modals/EmergencyDetailsModal.jsx', 'utf8');
    const facts = fs.readFileSync('src/components/modals/EmergencyDetailsSections.jsx', 'utf8');
    expect(page).toContain('const RequestConfirmation = RequestConfirmationSheet;');
    expect(page).toContain('<RequestStatisticsSheet');
    expect(page).not.toContain('<AnalyticsModal');
    expect(page).toContain('incomingRequestId={!deepLinkPending && isDetailsModalOpen');
    expect(page).toContain('deepLinkTargetId={deepLinkTargetId}');
    expect(page).not.toContain('<EmergencyDetailsModal');
    expect(stats).toContain('<MetricRow');
    expect(stats).toContain('<WorkflowSheetHeader');
    expect(confirm).toContain('<WorkflowSheetHeader');
    expect(confirm).toContain('<WorkflowPrimary');
    expect(create).toContain('<MobileDetailSheet');
    expect(create).toContain('<WorkflowActions>');
    expect(review).toContain('<WorkflowSheetHeader');
    expect(review).toContain('onBack={onBack}');
    expect(review).toContain('<WorkflowPrimary');
    expect(facts).toContain('<WorkflowGroup');
    expect(facts).toContain('<WorkflowRow');
  });

  it('keeps Requests UI language simple and interaction-safe', () => {
    const pageSource = readRequestsPageSource();
    const mobileSource = readRequestsMobileSource();
    const listSource = fs.readFileSync('src/components/views/EmergencyRequestListView.jsx', 'utf8');
    const tableSource = fs.readFileSync('src/components/views/EmergencyRequestTableView.jsx', 'utf8');
    const hardgateSource = fs.readFileSync('scripts/check-ui-surface-hardgate.js', 'utf8');
    const fabSource = fs.readFileSync('src/components/navigation/ContextAwareFAB.jsx', 'utf8');
    const bottomBarSource = [
      fs.readFileSync('src/components/navigation/DynamicBottomBar.jsx', 'utf8'),
      fs.readFileSync('src/config/mobileRouteActions.js', 'utf8'),
    ].join('\n');
    const railSource = fs.readFileSync('src/config/consoleModuleRail.js', 'utf8');
    const railComponentSource = fs.readFileSync('src/components/common/ConsoleModuleRail.jsx', 'utf8');
    const mobileMenuSource = fs.readFileSync('src/components/navigation/MobileNavMenu.jsx', 'utf8');
    const routeActionOwnershipSource = fs.readFileSync('src/config/routeActionOwnership.js', 'utf8');
    const smartHeaderSource = fs.readFileSync('src/components/navigation/SmartHeader.jsx', 'utf8');
    const filterSheetSource = fs.readFileSync('src/components/common/FilterSheet.jsx', 'utf8');
    const analyticsModalSource = readAnalyticsModalImplementation();
    const installPromptSource = fs.readFileSync('src/components/pwa/InstallPrompt.jsx', 'utf8');
    const contextPanelSource = fs.readFileSync('src/components/navigation/ContextPanel.jsx', 'utf8');
    const emergencyPanelSource = fs.readFileSync('src/components/context/EmergencyPanel.jsx', 'utf8');
    const activeRequestsSource = `${pageSource}\n${mobileSource}`;
    const allRequestsSource = `${activeRequestsSource}\n${listSource}\n${tableSource}`;

    expect(activeRequestsSource).toContain("'Requests'");
    expect(pageSource).toContain('<SEOHead title="Requests"');
    expect(activeRequestsSource).not.toContain('Emergency Logs');
    expect(activeRequestsSource).not.toContain('Emergency Requests');
    expect(activeRequestsSource).not.toContain('NEW REQUEST');
    expect(activeRequestsSource).not.toContain('Live Buffer');
    expect(activeRequestsSource).not.toContain('growthData');
    expect(activeRequestsSource).not.toMatch(/\bmission\b/i);
    expect(activeRequestsSource.replaceAll('surface-control','')).not.toMatch(/\bcontrol\b/i);
    expect(pageSource).toContain('Number(pagination.totalCount) === 0');
    expect(pageSource).toContain('No matching requests');
    expect(pageSource).toContain('Change filters');
    // 'Loading requests' / 'One moment' come from the DS ActivitySheet count row
    // via itemNoun="requests" (locked in ConsoleDesignSystem.contract.test.js).
    expect(pageSource).toContain('itemNoun="requests"');
    expect(pageSource).toContain('export const EMPTY_REQUEST_FILTERS = Object.freeze({');
    expect(pageSource).toContain('export const buildRequestsServiceFilter = (filters = {}) =>');
    expect(pageSource).toContain('date_from: dateRange.start');
    expect(pageSource).toContain('date_to: dateRange.end');
    // getFilterTriggerState is DS-owned now (ActivitySheet); the page imports it
    // for the header trigger and the DS toolbar computes its own state from props.
    expect(pageSource).toContain("import { ActivitySheet, SheetToolbar, SortableColumnHeader, ListRowShell } from '../../console/ActivitySheet';");
    expect(pageSource).toContain("import { getFilterTriggerState } from '../../console/ActivitySheet';");
    expect(pageSource).toContain('const filterTriggerState = getFilterTriggerState({ isOpen: filterSheetOpen, hasFilter });');
    expect(pageSource).toContain("data-state={isEmergencyModalOpen ? 'open' : 'idle'}");
    expect(pageSource).toContain('aria-expanded={isEmergencyModalOpen}');
    expect(pageSource).toContain('data-state={filterTriggerState}');
    expect(pageSource).toContain('aria-haspopup="dialog"');
    expect(pageSource).toContain('aria-expanded={filterSheetOpen}');
    // loadError is derived from the React Query error object now (no setLoadError state).
    expect(pageSource).toContain('const loadError = queryError ?');
    expect(pageSource).not.toContain('setLoadError(');
    expect(pageSource).toContain('resetValues={EMPTY_REQUEST_FILTERS}');
    expect(pageSource).toContain('resetLabel="Clear"');
    expect(pageSource).toContain('<RequestLoadErrorState message={loadError} onRetry={onRetry} />');
    expect(pageSource).toContain('<RequestLoadNotice message={loadError} onRetry={onRetry} />');
    expect(mobileSource).toContain('loadError,');
    expect(mobileSource).toContain('Requests did not load');
    expect(mobileSource).toContain('onRecover={onRetry}');
    expect(mobileSource).toContain('export const hasMobileRequestFilters = (filters = {}) => Boolean(');
    expect(mobileSource).toContain('filterSheetOpen = false,');
    expect(mobileSource).toContain('analyticsOpen = false,');
    expect(filterSheetSource).toContain('resetValues = null');
    expect(filterSheetSource).toContain('resetLabel = \'Reset\'');
    expect(filterSheetSource).toContain('const filterBackdropTransition = { duration: 0.18');
    expect(filterSheetSource).toContain('const filterSheetTransition = { duration: 0.22');
    expect(filterSheetSource).toContain('if (!isOpen) return null;');
    expect(filterSheetSource).toContain('key="filter-sheet-backdrop"');
    expect(filterSheetSource).toContain('key="filter-sheet-shell"');
    expect(filterSheetSource).toContain('transition={filterBackdropTransition}');
    expect(filterSheetSource).toContain('transition={filterSheetTransition}');
    expect(filterSheetSource).not.toContain("transition={{ type: 'spring', stiffness: 300, damping: 30 }}\n            role=\"dialog\"");
    expect(filterSheetSource).toContain('aria-labelledby={titleId}');
    expect(filterSheetSource).toContain('aria-describedby={descriptionId}');
    expect(filterSheetSource).toContain('data-filter-sheet-shell="true"');
    expect(filterSheetSource).toContain('htmlFor={startDateId}');
    expect(filterSheetSource).toContain('htmlFor={endDateId}');
    expect(filterSheetSource).toContain('Start date');
    expect(filterSheetSource).toContain('End date');
    expect(filterSheetSource).toContain('grid max-h-[min(68dvh,620px)] grid-cols-2');
    expect(filterSheetSource).toContain('space-y-6 max-h-[58dvh]');
    expect(filterSheetSource).toContain('bg-foreground text-background');
    expect(filterSheetSource).not.toContain('bg-primary hover:bg-primary/90');
    expect(filterSheetSource).toContain('hover:bg-foreground hover:text-background');
    expect(filterSheetSource).not.toContain('hover:bg-primary hover:text-primary-foreground');
    expect(filterSheetSource).toContain('setFilters(normalizeValues(resetValues || initialValues))');
    expect(analyticsModalSource).toContain("import { ModalShell } from '../../ui/ModalShell';");
    expect(analyticsModalSource).toContain('<ModalShell');
    expect(analyticsModalSource).toContain('title="Statistics"');
    expect(analyticsModalSource).toContain('subtitle={displayType}');
    expect(analyticsModalSource).toContain('footer={footer}');
    expect(analyticsModalSource).toContain('Statistics');
    expect(analyticsModalSource).toContain("emergency: [\n    { id: 'summary', label: 'Summary' }");
    expect(analyticsModalSource).toContain('const formatMinutes = (value, total) => {');
    expect(analyticsModalSource).toContain("if (!hasRows || !Number.isFinite(parsed)) return 'No data';");
    expect(analyticsModalSource).toContain("label: 'Avg response'");
    expect(analyticsModalSource).toContain("label: 'Needs review'");
    expect(analyticsModalSource).toContain("{isFirst ? 'Close' : 'Previous'}");
    expect(analyticsModalSource).toContain('Next');
    expect(analyticsModalSource).not.toContain('Analytic Engine');
    expect(analyticsModalSource).not.toContain('Response Pulse');
    expect(analyticsModalSource).not.toContain('Priority Heat');
    expect(analyticsModalSource).not.toContain('Status Flow');
    expect(analyticsModalSource).not.toContain('Health Index');
    expect(analyticsModalSource).not.toContain('In-Flow');
    expect(analyticsModalSource).not.toContain('Signal processing');
    expect(analyticsModalSource).not.toContain('No segments detected');
    expect(analyticsModalSource).not.toContain('avgResponseTime || 12');
    expect(analyticsModalSource).not.toContain('bg-primary');
    expect(analyticsModalSource).not.toContain('text-primary');
    expect(analyticsModalSource).not.toContain('var(--primary');
    expect(analyticsModalSource).not.toContain('fixed inset-0');
    expect(analyticsModalSource).not.toContain('role="dialog"');
    expect(analyticsModalSource).not.toContain('aria-modal="true"');
    expect(installPromptSource).toContain('hasBlockingSurface');
    expect(installPromptSource).toContain('[role="dialog"][aria-modal="true"], [data-filter-sheet-shell="true"], [data-modal-shell="true"]');
    expect(installPromptSource).toContain('isVisible && !hasBlockingSurface');
    expect(installPromptSource).toContain('bottom-24 left-4 right-4');
    expect(installPromptSource).toContain('md:bottom-4');
    expect(pageSource).toContain('const [kpiFilter, setKpiFilterState] = useState(initialKpi);');
    expect(pageSource).toContain('const selectedKpiFilter = useMemo(');
    expect(pageSource).toContain('kpiFilter || getDefaultRequestKpi(requestStats)');
    expect(pageSource).toContain('useEmergencyMutations({');
    expect(pageSource).not.toContain("applyOptimisticStatus(cache, variables.id, 'accepted')");
    expect(pageSource).not.toContain("applyOptimisticStatus(cache, variables.id, 'completed')");
    expect(pageSource).not.toContain("applyOptimisticStatus(cache, variables.id, 'cancelled')");
    expect(pageSource).toContain('usePageShell({ bleed: true, hideFab: true })');
    expect(pageSource).toContain("usePageFooter(null, 'status', false)");
    // The atlas layer + module rail render inside the DS WorkspaceStage
    // (ConsoleAtlasLayer is this page's own recipe, extracted verbatim);
    // wayfinding press feedback comes from the shared useWayfindingNav.
    expect(pageSource).toContain('<WorkspaceStage');
    expect(pageSource).toContain('activePath="/emergencies"');
    expect(pageSource).toContain('moduleRailItems={moduleRailItems}');
    expect(pageSource).toContain('getConsoleModuleRailItems(roleKind)');
    expect(pageSource).toContain('const { routingPath, handleRailNavigate } = useWayfindingNav();');
    expect(pageSource).toContain('routingPath={routingPath}');
    expect(railSource).toContain("admin: ['today', 'requests', 'staff', 'payments', 'help']");
    expect(railComponentSource).toContain('aria-current={isActive ? \'page\' : undefined}');
    expect(pageSource).toContain('<DirectoryDisclosure headline={signal.headline} lead={signal}');
    expect(pageSource).toContain('getRequestDirectorySignal({ stats, kpiFilter, loadError, loading, filters })');
    expect(pageSource).toContain('return normalizeRequestCount(stats?.pending, rowCount);');
    expect(pageSource).toContain("id: 'active'");
    expect(pageSource).toContain("label: 'Active'");
    expect(pageSource).toContain('isActiveEmergencyStatus(request.status)');
    expect(pageSource).toContain('return normalizeRequestCount(stats?.active, rowCount);');
    expect(pageSource).toContain("headline: count > 0 ? `${count} active request");
    expect(pageSource).toContain('getDefaultRequestKpi');
    expect(pageSource).toContain("if (pending > 0) return 'pending';");
    expect(pageSource).toContain("if (active > 0) return 'active';");
    expect(pageSource).toContain('kpiFilter: selectedKpiFilter');
    expect(pageSource).toContain("request.service_type === 'booking'");
    expect(pageSource).toContain("label: 'Booking'");
    expect(pageSource).not.toContain('critical_care');
    expect(pageSource).not.toContain("label: 'Critical care'");
    expect(pageSource).not.toContain("priority === 'critical'");
    expect(pageSource).not.toContain('requests.length > 0 ? rowCount : normalizeCount(stats?.pending, rowCount)');
    // Chip anatomy (data-state selected/idle, aria-pressed, aria-label) is locked
    // once in the DS KpiStrip; the page pins its domain wiring: pool pins,
    // importance, the 'pending' default, and the zero-pending emerald override.
    expect(pageSource).toContain('dataAttr="data-request-kpi"');
    expect(pageSource).toContain('MOBILE_REQUEST_KPIS');
    expect(pageSource).toContain('onKpiClick={setKpiFilter}');
    expect(pageSource).toContain("activeKpi={kpiFilter || 'pending'}");
    expect(pageSource).toContain('animateOnMount={false}');
    expect(pageSource).toContain('dataAttrName="data-request-row"');
    expect(fs.readFileSync('src/components/console/ActivitySheet.jsx', 'utf8')).toContain("data-state={selected ? 'selected' : 'idle'}");
    expect(fs.readFileSync('src/components/console/ActivitySheet.jsx', 'utf8')).toContain('aria-pressed={selected}');
    expect(pageSource).toContain("tone: hasPending ? 'danger' : 'clear'");
    expect(pageSource).toContain("label: hasPending ? 'Needs attention' : 'Clear'");
    expect(pageSource).toContain('export const getRequestAvatarClass = (request) =>');
    expect(pageSource).toContain('const rowAvatarClass = getMobileRequestAvatarClass(request);');
    expect(pageSource).toContain('const StatusIcon = requestStatusMarker(lifecycle.status.key);');
    expect(pageSource).toContain('bg-emerald-500/10 text-emerald-700');
    expect(pageSource).toContain('bg-amber-500/10 text-amber-700');
    expect(pageSource).toContain('bg-cyan-500/10 text-cyan-700');
    expect(pageSource).toContain('bg-sky-500/10 text-sky-700');
    expect(pageSource).not.toContain('bg-success/14 text-success');
    expect(pageSource).not.toContain('bg-warning/14 text-warning');
    expect(pageSource).not.toContain('bg-info/14 text-info');
    expect(pageSource).not.toContain('bg-primary/14 text-primary');
    expect(pageSource).not.toContain('bg-primary text-white');
    expect(pageSource).not.toContain('bg-warning text-background');
    expect(pageSource).toContain('hover:bg-foreground/10 hover:text-foreground');
    // Neutral-shadow law (DS adoption): the header filter dot keeps the sky fill
    // but lost its colored glow -- the documented self-debt (Visits precedent).
    expect(pageSource).toContain('h-2 w-2 rounded-pill bg-sky-500');
    expect(pageSource).not.toContain('shadow-[0_0_24px_rgba(14,165,233,0.55)]');
    expect(pageSource).not.toContain('hover:bg-primary/10 hover:text-primary');
    expect(pageSource).not.toContain('bg-primary shadow-[0_0_24px_hsl(var(--primary)');
    expect(pageSource).not.toContain('rounded-full bg-destructive/16 text-lg font-semibold text-destructive');
    // Stage + activity-sheet surfaces live in the DS files now (this page is the
    // donor); the detail rail shell stays page-local for its mobile bottom margin
    // (mb-[calc(13rem+var(--safe-bottom))]) the DS DetailRailShell does not carry.
    const workspaceStageSource = fs.readFileSync('src/components/console/WorkspaceStage.jsx', 'utf8');
    const activitySheetSource = fs.readFileSync('src/components/console/ActivitySheet.jsx', 'utf8');
    expect(workspaceStageSource).toContain('min-h-[calc(100dvh-3rem)] overflow-hidden bg-background text-foreground');
    expect(workspaceStageSource).toContain('lg:h-[calc(100dvh-3rem)]');
    expect(activitySheetSource).toContain('rounded-t-sheet ${SHEET_MATERIAL}');
    expect(activitySheetSource).toContain('mx-auto mb-3 h-1.5 w-[42px]');
    expect(pageSource).toContain('<ActivitySheet canvas');
    expect(pageSource).toContain('overflow-y-auto overflow-x-hidden overscroll-contain');
    expect(pageSource).not.toContain('rounded-t-[44px] bg-card/68');
    expect(pageSource).not.toContain('overflow-y-auto rounded-[30px]');
    expect(pageSource).toContain('<DetailRailShell canvas>');
    expect(pageSource).toContain('<MobileEmergencyDetailSheet');
    expect(pageSource).toContain('initialFocusedDetails={initialFocusedDetails}');
    expect(pageSource).toContain('useMobileEmergencyController({');
    expect(pageSource).toContain('export const REQUEST_RAIL_PRIMARY_ACTION_CLASS = {');
    expect(activeRequestsSource).not.toContain('opacity-0 group-hover:opacity-100');
    expect(activeRequestsSource).not.toContain('group-hover:opacity-100');
    expect(activeRequestsSource).not.toContain('hover:opacity');
    expect(pageSource).toContain('const lifecycle = buildEmergencyLifecyclePresentation(request);');
    expect(mobileSource).toContain('primaryAction.label');
    expect(mobileSource).toContain('onInlineConfirm: command=>runInlineDispatch');
    expect(mobileSource).toContain('data-request-command-pending');
    expect(pageSource).not.toContain('primaryHandler?.(request)');
    expect(pageSource).not.toContain('<RequestRailShell');
    expect(readRequestsMobileSource()).toContain('lifecycle.actions.cancel.available');
    expect(pageSource).not.toContain('<RailActionButton icon={Send} label="Dispatch"');
    expect(pageSource).not.toContain('<RailActionButton icon={CheckCheck} label="Complete"');
    expect(pageSource).toContain("ariaLabel={`${selected ? 'Selected' : 'Open'} ${patientName}, ${lifecycle.status.label}");
    expect(pageSource).not.toContain('aria-label={`Select ${patientName}`}');
    expect(pageSource).not.toContain('container mx-auto');
    expect(pageSource).not.toContain('inset_0_1px');
    expect(mobileSource).toContain('return countMobileRequestValue(statistics?.pending, rowCount);');
    expect(mobileSource).toContain("id: 'active'");
    expect(mobileSource).toContain("label: 'Active'");
    expect(mobileSource).toContain('return countMobileRequestValue(statistics?.active, rowCount);');
    expect(mobileSource).toContain('return countMobileRequestValue(statistics?.booking, rowCount);');
    expect(mobileSource).not.toContain("label: 'Critical care'");
    expect(mobileSource).not.toContain('emergencies.length > 0 ? rowCount : countNumber(statistics?.pending, rowCount)');
    expect(mobileSource).toContain('export const getMobileRequestAvatarClass = (request) =>');
    expect(mobileSource).toContain('const avatarClass = getMobileRequestAvatarClass(request);');
    expect(fs.readFileSync('src/constants/vitalTracks.js', 'utf8')).toContain('bg-emerald-500/10 text-emerald-700');
    expect(fs.readFileSync('src/constants/vitalTracks.js', 'utf8')).toContain('text-amber-700');
    expect(fs.readFileSync('src/constants/vitalTracks.js', 'utf8')).toContain('bg-cyan-500/10 text-cyan-700');
    expect(fs.readFileSync('src/constants/vitalTracks.js', 'utf8')).toContain('bg-sky-500/10 text-sky-700');
    expect(mobileSource).not.toContain('bg-success/14 text-success');
    expect(mobileSource).not.toContain('bg-warning/14 text-warning');
    expect(mobileSource).not.toContain('bg-info/14 text-info');
    expect(mobileSource).not.toContain('bg-primary/14 text-primary');
    expect(fs.readFileSync('src/components/mobile/canon/SearchRow.jsx', 'utf8')).toContain('feedbackColor="hsl(var(--foreground))"');
    expect(fs.readFileSync('src/components/mobile/canon/SearchRow.jsx', 'utf8')).toContain('hover:bg-foreground/10 hover:text-foreground');
    expect(mobileSource).not.toContain("color: 'hsl(var(--primary))'");
    expect(mobileSource).not.toContain('hover:bg-primary/10 hover:text-primary');
    expect(mobileSource).not.toContain('MobileRequestsAtlasLayer');
    expect(mobileSource).not.toContain('console-atlas-ground');
    expect(mobileSource).toContain('relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 pt-8 text-foreground');
    expect(mobileSource).toContain('MobileKPIStrip');
    expect(mobileSource).toContain('kpis={kpis}');
    expect(mobileSource).toContain("activeKpi={kpiFilter || 'pending'}");
    expect(mobileSource).toContain('<DirectoryDisclosure');
    expect(mobileSource).toContain('orbMarker={{');
    expect(mobileSource).toContain('summaryWorkflow');
    expect(mobileSource).toContain('statsOpen={analyticsOpen}');
    expect(mobileSource).toContain('hasFilter={hasMobileRequestFilters(filters)}');
    expect(pageSource).toContain('workflowPresentation={true}');
    expect(mobileSource).toContain("onKpiClick={(id) => setKpiFilter?.(id)}");
    expect(mobileSource).toContain('dataAttr = "data-mobile-request-row"');
    // Phone and tablet reuse the same grouped rows and scoped detail controller.
    // Tablet only changes the surface placement.
    expect(mobileSource).toContain('onOpen={handleOpenRequest}');
    expect(mobileSource).toContain('const handleOpenRequest = (request) => {');
    expect(mobileSource).toContain('setActiveRequestId(request.id);');
    expect(mobileSource).not.toContain('onFocusRequest');
    expect(pageSource).toContain('adaptiveTablet={isTablet}');
    expect(pageSource).not.toContain('<TabletEmergency');
    expect(mobileSource).toContain('<GroupedList');
    expect(mobileSource).toContain('hairlineInset={52}');
    expect(fs.readFileSync('src/components/mobile/canon/GroupedList.jsx', 'utf8')).toContain('rounded-inner surface-group surface-page-elevation backdrop-blur-xl');
    expect(fs.readFileSync('src/components/mobile/canon/GroupedList.jsx', 'utf8')).toContain('h-px bg-[hsl(var(--muted-foreground)/0.08)] ml-[62px]');
    expect(fs.readFileSync('src/components/mobile/canon/SearchRow.jsx', 'utf8')).toContain('aria-haspopup="dialog"');
    // Heading (title + honest count line) renders through DirectoryDisclosure;
    // its quiet summary and Find controls share the approved Hospital stage.
    expect(mobileSource).toContain('<DirectoryDisclosure');
    expect(mobileSource).toContain('headline={lead.headline}');
    expect(mobileSource).toContain('heading={(controls) => (');
    expect(mobileSource).not.toContain('rounded-t-sheet bg-card/78');
    expect(mobileSource).toContain("from '../console/DirectoryDisclosure'");
    // The page-owned receiver supplies normalized islands to the shared detail sheet,
    // which owns the canonical rounded-button tile presentation.
    expect(mobileSource).toContain('<MobileDetailSheet');
    expect(mobileSource).toContain('summaryFacts.map');
    expect(mobileSource).toContain('secondaryIslands={[');
    expect(mobileSource).not.toContain('rounded-t-[44px] bg-card/78');
    expect(mobileSource).not.toContain('rounded-[28px]');
    expect(mobileSource).not.toContain('mx-auto mb-3 h-1.5 w-[42px]');
    expect(mobileSource).toContain('MobileListLoadMore armed={armed} onRequest={requestLoad} labelTone="plain"');
    expect(mobileSource).not.toContain('overflow-x-auto');
    expect(routeActionOwnershipSource).toContain("pathname === '/'");
    for (const prefix of ['/emergencies', '/verification', '/map', '/wallet']) {
      expect(routeActionOwnershipSource).toContain(`'${prefix}'`);
    }
    expect(fabSource).toContain('const routeOwnsAction = routeOwnsShellAction(location.pathname)');
    expect(fabSource).toContain('const hideFab = Boolean(pageShellConfig?.hideFab)');
    expect(fabSource).toContain('if (usesCompactNavigation || isContextPanelOpen || hideFab) return null;');
    expect(fabSource.indexOf('if (usesCompactNavigation || isContextPanelOpen || hideFab) return null;'))
      .toBeLessThan(fabSource.indexOf('useSupportTickets({ autoFetch: false, autoSubscribe: false, quiet: true })'));
    expect(bottomBarSource).toContain("pathname === '/'");
    expect(bottomBarSource).toContain("pathname.startsWith('/emergencies')");
    expect(bottomBarSource).toContain("pathname.startsWith('/verification')");
    expect(bottomBarSource).not.toContain('<DynamicBottomAction');
    expect(bottomBarSource).toContain('getRouteOwnedMobileAction(location.pathname, profile, pageAction, can)');
    expect(bottomBarSource).toContain("pathname.startsWith('/emergencies') && canReach('/emergencies')");
    expect(bottomBarSource).toContain("label: 'New request'");
    expect(bottomBarSource).toContain("action: dispatchWindowEvent('openEmergencyModal')");
    expect(mobileMenuSource).toContain('const routeOwnsMobileAction = routeOwnsShellAction(location.pathname)');
    expect(mobileMenuSource).toContain('!routeOwnsMobileAction');
    expect(mobileMenuSource).not.toContain('Page Actions');
    expect(fs.readFileSync('src/components/navigation/PageBackControl.jsx', 'utf8')).toContain("if (pathname.startsWith('/emergencies')) return 'Requests';");
    expect(bottomBarSource).toContain('phoneRouteActionRequested');
    expect(bottomBarSource).not.toContain('useSupportTickets(');

    expect(allRequestsSource).not.toContain('window.prompt');
    expect(allRequestsSource).not.toContain('window.confirm');
    expect(allRequestsSource).not.toMatch(/\bprompt\s*\(/);
    expect(allRequestsSource).not.toMatch(/\bconfirm\s*\(/);
    expect(pageSource).not.toContain('setRetryModal({');
    expect(pageSource).not.toContain('selectedId: methods[defaultIndex]?.id || methods[0]?.id');
    expect(pageSource).not.toContain('name="paymentMethod"');
    expect(pageSource).toContain('handleRetryPaymentUnavailable');
    expect(pageSource).toContain("setCompleteModal({ open: true, request, onInlineConfirm });");
    expect(pageSource).toContain('title="Mark request complete"');
    expect(pageSource).toContain('return executeComplete(completeModal.request);');
    expect(pageSource).not.toContain('processCashPayment');

    expect(hardgateSource).toContain('src/components/pages/EmergencyRequestsPage.jsx');
    expect(hardgateSource).toContain('src/components/mobile/MobileEmergency.jsx');
    expect(hardgateSource).toContain('src/components/context/EmergencyPanel.jsx');
    expect(hardgateSource).toContain('src/components/modals/EmergencyDetailsModal.jsx');
    expect(hardgateSource).toContain('src/components/modals/EmergencyRequestModal.jsx');
    expect(contextPanelSource).toContain('const [emergencyRouteContext, setEmergencyRouteContext] = React.useState(null);');
    expect(contextPanelSource).toContain("window.addEventListener('emergencyRouteContextUpdated', handleEmergencyRouteContext);");
    expect(contextPanelSource).toContain("window.dispatchEvent(new CustomEvent('requestEmergencyRouteContext'));");
    expect(contextPanelSource).toContain('<EmergencyPanel requestContext={emergencyRouteContext} />');
    expect(contextPanelSource).not.toContain('emergencyData={emergencyData}');
    expect(emergencyPanelSource).toContain('export const EmergencyPanel = ({ requestContext }) =>');
    expect(emergencyPanelSource).toContain('data-request-quick-actions');
    expect(emergencyPanelSource).toContain('GroupPanel label="Request actions"');
    expect(emergencyPanelSource).not.toContain('Requests overview');
    expect(emergencyPanelSource).not.toContain('Current route scope');
    expect(emergencyPanelSource).toContain('MobileRequestRow');
    expect(emergencyPanelSource).not.toContain('serviceTone =');
    expect(emergencyPanelSource).not.toContain('Critical care');
    expect(emergencyPanelSource).not.toContain('critical_care');
    expect(emergencyPanelSource).toContain('GroupPanel label="Requests in this view"');
    expect(emergencyPanelSource).toContain('<MobileRequestRow request={request} onOpen={handleOpenRecent}');
    expect(emergencyPanelSource).toContain('role="status" aria-live="polite"');
    expect(emergencyPanelSource).toContain("window.dispatchEvent(new CustomEvent('openEmergencyModal'))");
    expect(emergencyPanelSource).toContain("window.dispatchEvent(new CustomEvent('openFilters'))");
    expect(emergencyPanelSource).toContain("window.dispatchEvent(new CustomEvent('openAnalyticsModal'))");
    expect(emergencyPanelSource).not.toContain('usePageData');
    expect(emergencyPanelSource).not.toContain('Using Mock Data');
    expect(emergencyPanelSource).not.toContain('Live Status');
    expect(emergencyPanelSource).not.toContain('Quick Actions');
    expect(emergencyPanelSource).not.toContain('Clear runway');
  });

  it('keeps Requests provider-owned and sponsor-excluded across route and nav contracts', () => {
    const routeSource = readRequestsRouteSource();

    expect(routeSource).toContain("emergencies: lazyNamedPage(() => import('../components/pages/EmergencyRequestsPage'), 'EmergencyRequestsPage')");
    expect(routeSource).toContain("{ id: 'emergencies', path: '/emergencies', minRole: 'provider', additionalRoles: ['dispatcher'] }");
    expect(routeSource).toContain('if (minRole || additionalRoles) {');
    expect(routeSource).toContain("<ProtectedRoute minRole={minRole || 'viewer'} additionalRoles={additionalRoles}>");

    expect(getRouteProtection('/emergencies')).toEqual({
      minRole: 'provider',
      resource: 'emergency_requests',
      title: 'Requests',
      excludedRoles: ['sponsor'],
      additionalRoles: ['dispatcher'],
    });

    expect(getProtectedRoutesForRole('admin')).toContain('/emergencies');
    expect(getProtectedRoutesForRole('org_admin')).toContain('/emergencies');
    expect(getProtectedRoutesForRole('provider')).toContain('/emergencies');
    expect(getProtectedRoutesForRole('dispatcher')).toContain('/emergencies');
    expect(getProtectedRoutesForRole('sponsor')).not.toContain('/emergencies');
    expect(getProtectedRoutesForRole('viewer')).not.toContain('/emergencies');

    expect(getAccessibleNav({ role: 'provider' }).ops.items.map((item) => item.path)).toContain('/emergencies');
    expect(getAccessibleNav({ role: 'sponsor' }).ops).toBeNull();
  });

  it('keeps Requests actions tied to explicit receivers, including phone cancellation', () => {
    const pageSource = readRequestsPageSource();
    const mobileSource = readRequestsMobileSource();
    const detailsModalSource = fs.readFileSync('src/components/modals/EmergencyDetailsModal.jsx', 'utf8');
    const requestModalSource = readEmergencyRequestModalSource();
    const actionSource = fs.readFileSync('src/utils/emergencyActions.js', 'utf8');
    const responseServiceSource = fs.readFileSync('src/services/emergencyResponseService.js', 'utf8');
    const emergencyServiceSource = readEmergencyServiceSource();
    const profilesServiceSource = fs.readFileSync('src/services/profilesService.js', 'utf8');

    // Dispatch/complete/cancel now route through useEmergencyMutations.mutateAsync,
    // whose mutationFn is the SAME reused RPC service fn (never bypassed).
    expect(pageSource).toContain('dispatchEmergency(id, request)');
    expect(pageSource).toContain('dispatchMutateAsync({ id: request.id, request })');
    expect(pageSource).toContain('completeEmergency(id, request)');
    expect(pageSource).toContain('completeMutateAsync({ id: request.id, request })');
    expect(pageSource).not.toContain('retryPaymentWithDifferentMethod(');
    expect(pageSource).toContain('canCreate: currentUser.isAdmin() || currentUser.isOrgAdmin(),');
    expect(pageSource).toContain('canManageRequests={currentUser.canOperateDispatch()}');
    expect(pageSource).toContain('canOperateDispatch()');
    expect(pageSource).toContain('assignment.responderId === clean(userId)');
    expect(pageSource).toContain('if (!actionState.canDispatch)');
    expect(pageSource).toContain('This request is no longer ready for this action.');
    expect(pageSource).toContain("'Accepting bed request...' : 'Sending responder offer...'");
    expect(pageSource).toContain("toast.success('Bed request accepted', { id: 'dispatch' });");
    expect(pageSource).toContain("toast.success('Responder offer sent', { id: 'dispatch' });");
    expect(pageSource).toContain("toast.info('Awaiting responder acceptance'");
    expect(pageSource).not.toContain("toast.success('Request dispatched'");
    expect(pageSource).toContain("toast.error(message || 'Failed to dispatch request', { id: 'dispatch' });");
    expect(pageSource).toContain('setCompleteModal({ open: true, request, onInlineConfirm });');
    expect(pageSource).toContain('await completeMutateAsync({ id: request.id, request });');
    expect(pageSource).toContain("toast.success('Request completed');");
    expect(pageSource).toContain("toast.error(error?.message || 'Failed to complete request');");
    expect(pageSource).not.toContain('walletService.checkCashEligibility');
    expect(pageSource).not.toContain('request.organization_id || request.hospital_id');
    expect(pageSource).toContain("toast.info('Cash settlement is not ready here yet'");
    expect(pageSource).toContain('Open Finance to manage this payment.');
    expect(pageSource).toContain('const handleRetryPaymentUnavailable = useCallback(() => {');
    expect(pageSource).toContain("toast.info('Payment retry unavailable'");
    expect(pageSource).not.toContain('title="Select payment method"');
    expect(pageSource).not.toContain('executeRetryPayment');
    expect(pageSource).not.toContain('onRetryPayment={handleRetryPayment}');
    expect(pageSource).toContain('cancelEmergencyRequest(id, reason)');
    expect(pageSource).toContain("cancelMutateAsync({ id: request.id, reason: 'cancelled_from_console' })");
    expect(pageSource).toContain('getLifecyclePresentation(request, { cancel: true })');
    expect(readRequestsMobileSource()).toContain('lifecycle.actions.cancel.available');
    // Desktop bulk cancel: admin-gated multi-select routed through the SAME reused cancel
    // path (cancelMutateAsync in a loop), confirmed via the shared ConfirmationModal.
    // No parallel cancel service call is introduced.
    expect(pageSource).toContain("import { BulkActionBar } from '../common/BulkActionBar';");
    expect(pageSource).toContain("import { useRowSelection } from '../../../hooks/useRowSelection';");
    expect(pageSource).toContain('} = useRowSelection(requests);');
    expect(pageSource).toContain('const executeBulkCancel = useCallback');
    expect(pageSource).toContain('<BulkActionBar selectedCount={selectedIds.length} onClear={clearSelection}>');
    expect(pageSource).toContain('selectable={currentUser.isAdmin()}');
    expect(pageSource).not.toContain(".from('emergency_requests').update");
    expect(pageSource).not.toContain(".from(TABLE_NAME).update");
    expect(pageSource).not.toContain('fixed inset-0');
    expect(pageSource).not.toContain('Close payment retry');

    expect(detailsModalSource).toContain("import { ModalShell } from '../ui/ModalShell';");
    expect(detailsModalSource).toContain('<ModalShell');
    expect(detailsModalSource).toContain('title={modalTitle}');
    expect(detailsModalSource).toContain('subtitle={modalSubtitle}');
    expect(detailsModalSource).toContain('const formatRequestTitle = (value) =>');
    expect(detailsModalSource).toContain('return `${label.charAt(0).toUpperCase()}${label.slice(1)} request`;');
    expect(detailsModalSource).toContain('onClose={() => onClose(false)}');
    expect(detailsModalSource).toContain("'Cash approved. Awaiting responder assignment.'");
    expect(detailsModalSource).toContain("'Cash approved. A responder is assigned.'");
    expect(detailsModalSource).toContain('Approve cash');
    expect(detailsModalSource).toContain('Ambulance assigned');
    expect(detailsModalSource).not.toContain('Approve & Dispatch');
    expect(detailsModalSource).not.toContain('Auto-dispatched from mobile app');
    expect(detailsModalSource).not.toContain('fixed inset-0');
    expect(detailsModalSource).not.toContain('role="dialog"');
    expect(detailsModalSource).not.toContain('aria-modal="true"');
    expect(detailsModalSource).not.toMatch(/\bborder(?:-| |")/);

    expect(requestModalSource).toContain("import { ModalShell } from '../../ui/ModalShell';");
    expect(requestModalSource).toContain('<ModalShell');
    expect(requestModalSource).toContain('title={modalTitle}');
    expect(requestModalSource).toContain('subtitle={modalSubtitle}');
    expect(requestModalSource).toContain('const STATUS_SHORT_LABELS = {');
    expect(requestModalSource).toContain('<RequestStatusBar presentation={lifecyclePresentation} />');
    expect(requestModalSource).toContain('aria-label="Request lifecycle"');
    expect(requestModalSource).not.toContain('onClick={isEdit ? () => setFormData');
    expect(requestModalSource).toContain('form={formId}');
    expect(requestModalSource).toContain("'New request'");
    expect(requestModalSource).toContain("'Create request'");
    expect(requestModalSource).not.toContain('fixed inset-0');
    expect(requestModalSource).not.toContain('role="dialog"');
    expect(requestModalSource).not.toContain('aria-modal="true"');
    expect(requestModalSource).not.toContain('Dispatch Unit');
    expect(requestModalSource).not.toContain('NEW EMERGENCY');
    expect(requestModalSource).not.toContain('Incident dispatch');
    expect(requestModalSource).toContain('getEmergencyPatientOptions()');
    expect(requestModalSource).toContain('getEmergencyCreateFacilityOptions()');
    expect(requestModalSource).toContain("Facility{facilityRequired ? ' (required)' : ''}");
    expect(requestModalSource).toContain('hospital_id: value');
    expect(requestModalSource).toContain('patient_location: hasLatitude ? { lat: latitude, lng: longitude } : undefined');
    expect(requestModalSource).toContain('incident_type: submitData.emergency_type || undefined');
    expect(requestModalSource).toContain('<SelectItem value="ambulance">Ambulance</SelectItem>');
    expect(requestModalSource).not.toContain('service_type: value || prev.service_type');
    expect(requestModalSource).not.toContain(".from('profiles')");
    expect(profilesServiceSource).toContain('export async function getEmergencyPatientOptions()');
    expect(profilesServiceSource).toContain(".select('id, username, full_name, phone, image_uri, avatar_url', { count: 'exact' })");
    expect(profilesServiceSource).toContain(".eq('role', 'patient')");
    expect(requestModalSource).not.toMatch(/\bborder(?:-| |")/);

    expect(responseServiceSource).toContain("supabase.rpc('console_dispatch_emergency'");
    expect(responseServiceSource).toContain("supabase.rpc('nearby_ambulances'");
    expect(responseServiceSource).toContain("'responder_complete_emergency'");
    expect(responseServiceSource).toContain("'console_complete_emergency'");
    expect(responseServiceSource).toContain('ambulanceIsWithinActorScope(ambulance, actor)');
    expect(responseServiceSource).toContain("throw new Error('Only the assigned responder can complete this request.')");
    expect(responseServiceSource).not.toContain('Math.random');
    expect(emergencyServiceSource).toContain("supabase.rpc('console_cancel_emergency'");
    expect(emergencyServiceSource).not.toContain("supabase.rpc('retry_payment_with_different_method'");
    expect(emergencyServiceSource).toContain('const SUPPORTED_CONSOLE_SERVICE_TYPES = new Set');
    expect(emergencyServiceSource).toContain('async function requireScopedCreateFacility(input, user)');
    expect(emergencyServiceSource).toContain(".eq('organization_id', user.organization_id)");
    expect(emergencyServiceSource).toContain('patient_location: normalizedPatientLocation || fallbackPayload?.patient_location');
    expect(emergencyServiceSource).toContain('throw new Error(EMERGENCY_PAYMENT_RETRY_UNAVAILABLE_REASON)');
    expect(actionSource).toContain('const canCancel = !isTerminal');
    expect(actionSource).toContain('canDispatch,');
    expect(actionSource).toContain('canComplete,');
    expect(actionSource).toContain('canRetryPayment,');
    expect(actionSource).toContain('canProcessCash: false');
    expect(actionSource).toContain('canCancel,');

    // Phone cancellation uses the shared lifecycle gate and hands the current row to
    // the page-owned handleDelete/ConfirmationModal flow. It owns no write path.
    expect(mobileSource).toContain('buildEmergencyLifecyclePresentation(activeRequest, {');
    expect(mobileSource).toContain("dispatch: typeof onDispatch === 'function'");
    expect(mobileSource).toContain("cancel: typeof onCancel === 'function'");
    expect(mobileSource).toContain('lifecycle.actions.cancel.available');
    expect(mobileSource).toContain("onClick={confirmThen(onCancel,'cancel')}");
    expect(mobileSource).toContain('{...requestIdentity.cancel}');
    expect(mobileSource).not.toContain('cancelEmergencyRequest(');
    expect(pageSource).toContain('onCancel={handleDelete}');
    expect(pageSource).toContain('isLoading={cancelPending}');
  });

  it('keeps the open phone request as an id resolved from the current collection', () => {
    const mobileSource = readRequestsMobileSource();

    expect(mobileSource).toContain('const [activeRequestId, setActiveRequestId] = useState(null);');
    expect(mobileSource).toContain('accumulatorRef.current.find((request) => request.id === activeRequestId)');
    expect(mobileSource).toContain('setActiveRequestId(request.id)');
    expect(mobileSource).not.toContain('const [activeRequest, setActiveRequest] = useState(null);');
  });

  it('keeps closed request modals from preloading requester profiles', () => {
    const modalSource = readEmergencyRequestModalSource();

    expect(modalSource).toContain('if (!isOpen || isView) return undefined;');
    expect(modalSource.indexOf('if (!isOpen || isView) return undefined;'))
      .toBeLessThan(modalSource.indexOf('getEmergencyPatientOptions()'));
    expect(modalSource).toContain('[isOpen, isView]');
  });

  it('keeps legacy Requests density views free of decorative chrome tokens', () => {
    const listSource = fs.readFileSync('src/components/views/EmergencyRequestListView.jsx', 'utf8');
    const tableSource = fs.readFileSync('src/components/views/EmergencyRequestTableView.jsx', 'utf8');
    const chromeTokens = [
      'glass-card',
      'hover-glow',
      'hover-lift',
      'blur-xl',
      'blur-2xl',
      'backdrop-blur',
      'shadow-2xl',
      'shadow-xl',
      'shadow-premium',
      'rounded-2xl',
      'rounded-3xl',
      'rounded-full',
      'rounded-xl',
      'geo-sharp',
      'squircle-lg',
      'squircle-sm',
      'squircle-xs',
      'border-0',
      'border-white',
    ];

    for (const token of chromeTokens) {
      expect(listSource).not.toContain(token);
      expect(tableSource).not.toContain(token);
    }
  });

  it('reads Requests via useEmergencyQuery and keeps terminal writes server-confirmed', () => {
    const pageSource = readRequestsPageSource();
    const queryHookSource = fs.readFileSync('src/hooks/useEmergencyQuery.js', 'utf8');
    const mutationsHookSource = fs.readFileSync('src/hooks/useEmergencyMutations.js', 'utf8');
    const pageDataSource = readPageDataImplementation();

    // Read path: a single ['emergency', filter] React Query store, no parallel list state.
    expect(pageSource).toContain("import { useEmergencyQuery } from '../../../hooks/useEmergencyQuery';");
    expect(pageSource).toContain('useEmergencyQuery(queryFilter, { enabled: authReady })');
    expect(pageSource).not.toContain('const [requests, setRequests]');
    expect(pageSource).not.toContain('getEmergencyRequestsPage({');
    expect(queryHookSource).toContain("queryKey: ['emergency', filter]");
    expect(queryHookSource).toContain('getEmergencyRequestsPage({ ...filter, abortSignal: signal })');
    expect(queryHookSource).toContain("queryClient.invalidateQueries({ queryKey: ['emergency'] }, options)");

    // Write path: mutations wrap the existing RPC services. Terminal states remain
    // pending until backend confirmation, then onSettled invalidates ['emergency'].
    expect(pageSource).toContain("import { useEmergencyMutations } from '../../../hooks/useEmergencyMutations';");
    expect(pageSource).not.toContain('applyOptimistic:');
    expect(pageSource).toContain('dispatchMutateAsync(');
    expect(pageSource).toContain('completeMutateAsync(');
    expect(pageSource).toContain('cancelMutateAsync(');
    expect(mutationsHookSource).toContain("export const EMERGENCY_KEY_ROOT = ['emergency'];");
    expect(mutationsHookSource).toContain('export function applyOptimisticStatus(');
    expect(mutationsHookSource).toContain('queryClient.cancelQueries({ queryKey: EMERGENCY_KEY_ROOT })');
    expect(mutationsHookSource).toContain('queryClient.setQueryData(context.listKey, context.previous)');

    // Gating: illegal transitions stay non-renderable via the L4 action state
    // (getEmergencyActionState -> canTransition).
    expect(pageSource).toContain('const actionState = getEmergencyActionState(request);');
    expect(pageSource).toContain('if (!actionState.canDispatch)');
    expect(pageSource).not.toContain('if (!actionState.canRetryPayment)');
    expect(pageSource).toContain('const handleRetryPaymentUnavailable = useCallback(() => {');

    // PageDataContext emergency realtime now invalidates the cache; dashboards keep
    // their slice hydration via fetchEmergencyData on mount.
    expect(pageDataSource).toContain("queryClient.invalidateQueries({ queryKey: ['emergency'] })");
    expect(pageDataSource).toContain('const fetchEmergencyData = useCallback(');
  });

  it('keeps request statistics and cancel feedback honest under partial or pending state', () => {
    const pageSource = readRequestsPageSource();

    expect(pageSource).toContain("toast.info('Statistics unavailable'");
    expect(pageSource).toContain('are a preview, not complete statistics.');
    expect(pageSource).toContain('onViewAnalytics={handleOpenAnalytics}');
    expect(pageSource).toContain('stats={requestStats}');
    expect(pageSource).not.toContain('stats={requestStats || {');
    expect(pageSource).toContain('cancelPending: cancelMutation.isPending');
    expect(pageSource).toContain('isLoading={cancelPending}');
  });
});

test('linked request history never fabricates clinical authorship from privacy-limited visit rows',()=>{
  const source=fs.readFileSync('src/components/modals/EmergencyDetailsModal.jsx','utf8');
  expect(source).toContain('Linked visit');
  expect(source).toContain('Clinical outcome is not available in this view.');
  expect(source).toContain('navigate(`/visits?view=${visitOutcome.id}`)');
  expect(source).not.toContain('Attending Physician');
  expect(source).not.toContain('visitOutcome.summary');
  expect(source).toContain('activeRequest.cancelled_at');
});

it('does not claim missing terminal clinical records when scope and absence are indistinguishable', () => {
  const modal = require('fs').readFileSync(require('path').resolve(__dirname, '../modals/EmergencyDetailsModal.jsx'), 'utf8');
  expect(modal).toContain('No linked visit is available in your current scope.');
  expect(modal).not.toContain('No linked visit found');
  expect(modal).not.toContain('This emergency is terminal, but no linked visit record was found.');
});
