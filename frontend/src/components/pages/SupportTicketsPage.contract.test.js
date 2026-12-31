import fs from 'fs';
import { routeOwnsShellAction } from '../../config/routeActionOwnership';
import { execFileSync } from 'child_process';
import { getAccessibleNav } from '../../config/navigation';
import { getProtectedRoutesForRole, getRouteProtection } from '../../config/routes';
import { getPageDataStartupDomainsForRole, routeOwnsStartupDomains } from '../../config/pageDataAccess';
import { readAnalyticsModalImplementation } from '../../test/sourceEstates';

describe('SupportTicketsPage canonical source contract', () => {
  const pageSource = () => fs.readFileSync('src/components/pages/SupportTicketsPage.jsx', 'utf8');
  const mobileSource = () => fs.readFileSync('src/components/mobile/MobileSupportTickets.jsx', 'utf8');
  const modelSource = () => fs.readFileSync('src/components/pages/support/supportTicketsModel.js', 'utf8');
  const controllerSource = () => fs.readFileSync('src/components/pages/support/useSupportTicketsPageController.js', 'utf8');
  const commandsSource = () => fs.readFileSync('src/components/pages/support/useSupportTicketCommands.js', 'utf8');
  const desktopWorkspaceSource = () => fs.readFileSync('src/components/pages/support/SupportDesktopWorkspace.jsx', 'utf8');
  const ticketListSource = () => fs.readFileSync('src/components/pages/support/SupportTicketList.jsx', 'utf8');
  const detailRailSource = () => fs.readFileSync('src/components/pages/support/SupportDetailRail.jsx', 'utf8');
  const desktopSource = () => [
    desktopWorkspaceSource(),
    ticketListSource(),
    detailRailSource(),
  ].join('\n');
  const modalsSource = () => fs.readFileSync('src/components/pages/support/SupportPageModals.jsx', 'utf8');
  const mobileModelSource = () => fs.readFileSync('src/components/mobile/support/mobileSupportModel.js', 'utf8');
  const mobileControllerSource = () => fs.readFileSync('src/components/mobile/support/useMobileSupportTicketsController.js', 'utf8');
  const mobileViewSource = () => fs.readFileSync('src/components/mobile/support/MobileSupportTicketsView.jsx', 'utf8');
  const pageEstateSource = () => [
    pageSource(),
    modelSource(),
    controllerSource(),
    commandsSource(),
    desktopSource(),
    modalsSource(),
  ].join('\n');
  const mobileEstateSource = () => [
    mobileSource(),
    mobileModelSource(),
    mobileControllerSource(),
    mobileViewSource(),
  ].join('\n');
  const panelSource = () => fs.readFileSync('src/components/context/SupportTicketsPanel.jsx', 'utf8');
  const contextPanelSource = () => fs.readFileSync('src/components/navigation/ContextPanel.jsx', 'utf8');
  const modalSource = () => fs.readFileSync('src/components/modals/SupportTicketModal.jsx', 'utf8');
  const serviceSource = () => [
    fs.readFileSync('src/services/supportTicketsService.js', 'utf8'),
    ...fs.readdirSync('src/services/support-tickets')
      .filter((name) => name.endsWith('.js') && !name.endsWith('.test.js'))
      .sort()
      .map((name) => fs.readFileSync(`src/services/support-tickets/${name}`, 'utf8')),
  ].join('\n');
  // S3 React Query migration (mirrors DoctorsPage/HospitalsPage): the page reads via
  // useSupportTicketsQuery and writes via useSupportTicketsMutations. These readers let
  // the conversion assertions point at the relocated data layer.
  const queryHookSource = () => fs.readFileSync('src/hooks/useSupportTicketsQuery.js', 'utf8');
  const mutationsHookSource = () => fs.readFileSync('src/hooks/useSupportTicketsMutations.js', 'utf8');
  const gateSource = () => fs.readFileSync('docs/planning/PAGE_REVAMP_GATE.md', 'utf8');
  const hardgateSource = () => fs.readFileSync('scripts/check-ui-surface-hardgate.js', 'utf8');
  const bottomBarSource = () => [
    fs.readFileSync('src/components/navigation/DynamicBottomBar.jsx', 'utf8'),
    fs.readFileSync('src/config/mobileRouteActions.js', 'utf8'),
  ].join('\n');
  // Preservation baseline: the console revamp landed on top of f31f29f; checkpoint commits advanced HEAD past it, so old-behavior proofs read this baseline commit, not the moving HEAD ref. See docs/planning/PAGE_REVAMP_GATE.md "Preservation Baseline Re-Anchor - 2026-07-07".
  const PRESERVATION_BASELINE = 'f31f29f';
  const MODULARIZATION_BASELINE = '4d1de70a';
  const headSource = (path) => execFileSync('git', ['show', `${PRESERVATION_BASELINE}:${path}`], {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024,
  });
  const modularizationBaselineSource = (path) => execFileSync('git', ['show', `${MODULARIZATION_BASELINE}:${path}`], {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024,
  });
  const literalAttributeValues = (source, attribute) => (
    [...source.matchAll(new RegExp(`${attribute}="([^"]*)"`, 'g'))]
      .map((match) => match[1])
      .sort()
  );

  it('keeps Support provider-accessible while excluding sponsor routes', () => {
    expect(getRouteProtection('/support-tickets')).toEqual({
      minRole: 'provider',
      resource: 'support',
      title: 'Support',
      excludedRoles: ['sponsor'],
    });

    expect(getProtectedRoutesForRole('provider')).toContain('/support-tickets');
    expect(getProtectedRoutesForRole('org_admin')).toContain('/support-tickets');
    expect(getProtectedRoutesForRole('admin')).toContain('/support-tickets');
    expect(getProtectedRoutesForRole('sponsor')).not.toContain('/support-tickets');
    expect(getProtectedRoutesForRole('viewer')).not.toContain('/support-tickets');

    expect(getAccessibleNav({ role: 'provider' }).mgmt.items.find((item) => item.path === '/support-tickets')?.label)
      .toBe('Support');
    expect(getAccessibleNav({ role: 'sponsor' }).mgmt)
      .toBeNull();
  });

  it('anchors the Support ledger to old Git-backed behavior', () => {
    const oldPage = headSource('frontend/src/components/pages/SupportTicketsPage.jsx');
    const oldService = headSource('frontend/src/services/supportTicketsService.js');
    const gate = gateSource();

    expect(oldPage).toContain('useSupportTickets');
    expect(oldPage).toContain('usePageFooter');
    expect(oldPage).toContain("useViewMode('support-tickets-page', 'grid')");
    expect(oldPage).toContain('<ViewToggle value={viewMode} onChange={setViewMode} />');
    expect(oldPage).toContain("viewMode === 'grid'");
    expect(oldPage).toContain("viewMode === 'list'");
    expect(oldPage).toContain("viewMode === 'table'");
    expect(oldPage).toContain('<FilterSheet');
    expect(oldPage).toContain('<AnalyticsModal');
    expect(oldPage).toContain('<SupportTicketModal');
    expect(oldPage).toContain('<ConfirmationModal');
    expect(oldPage).toContain('<BulkActionBar');
    expect(oldPage).toContain('<SupportTicketListView');
    expect(oldPage).toContain('<SupportTicketTableView');
    expect(oldPage).toContain('<MobileSupportTickets');
    expect(oldPage).toContain('<PaginationControls');
    expect(oldPage).toContain('handleDelete');
    expect(oldPage).toContain('handleAssign');
    expect(oldPage).toContain('selectedIds');
    expect(oldPage).toContain('openSupportTicketModal');

    expect(oldService).toContain("const TABLE_NAME = 'support_tickets'");
    expect(oldService).toContain('export async function getSupportTickets(filter = {})');
    expect(oldService).toContain('export async function createSupportTicket(input)');
    expect(oldService).toContain('export async function updateSupportTicket(ticketId, input)');
    expect(oldService).toContain('export async function deleteSupportTicket(ticketId)');
    expect(oldService).toContain('export async function updateTicketStatus(ticketId, status)');
    expect(oldService).toContain('export async function assignTicket(ticketId, assignedTo)');
    expect(oldService).toContain('export function subscribeToSupportTickets(callback)');

    expect(gate).toContain('HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/SupportTicketsPage.jsx`');
    expect(gate).toContain('Support preservation ledger');
  });

  it('keeps PAGE-02 split into route, model, controller, and presentation owners', () => {
    const page = pageSource();
    const model = modelSource();
    const controller = controllerSource();
    const commands = commandsSource();
    const desktop = desktopSource();
    const modals = modalsSource();
    const mobile = mobileSource();
    const mobileModel = mobileModelSource();
    const mobileController = mobileControllerSource();
    const mobileView = mobileViewSource();

    expect(page.split('\n').length).toBeLessThan(350);
    expect(page).toContain("from './support/supportTicketsModel'");
    expect(page).toContain("from './support/useSupportTicketsPageController'");
    expect(page).toContain("from './support/SupportDesktopWorkspace'");
    expect(page).toContain("from './support/SupportPageModals'");
    expect(page).not.toContain("from '../../services/");
    expect(page).not.toContain('useSupportTicketsQuery(');
    expect(page).not.toContain(".channel('support_tickets_page_changes')");

    expect(model).toContain('export const buildSupportQueryFilter');
    expect(model).toContain('export const buildSupportAnalytics');
    expect(model).not.toContain("from 'react'");
    expect(model).not.toContain('useState(');
    expect(controller).toContain('useSupportTicketsQuery(queryFilter)');
    expect(controller).toContain(".channel('support_tickets_page_changes')");
    expect(controller).toContain('useRowSelection(ticketRows)');
    expect(controller).toContain('useFocusedRecord(\'support\', ticketRows)');
    expect(controller).toContain('useSupportTicketCommands({');
    expect(commands).toContain('export const useSupportTicketCommands');
    expect(commands).toContain('useSupportTicketsMutations({');
    expect(commands).toContain('const deletePendingRef = useRef(false);');
    expect(commands).toContain('const assignPendingRef = useRef(false);');
    expect(desktop).toContain('export const SupportDesktopWorkspace');
    expect(desktop).toContain('export const SupportTicketList');
    expect(desktop).toContain('export const SupportDetailRail');
    expect(desktop).toContain('<WorkspaceStage');
    expect(desktop).toContain('<SortableColumnHeader');
    expect(modals).toContain('export const SupportPageModals');

    expect(mobile.split('\n').length).toBeLessThan(300);
    expect(mobile).toContain('export const MobileSupportTickets');
    expect(mobile).toContain('createMobileSupportAccumulator');
    expect(mobile).toContain('reconcileMobileSupportAccumulator');
    expect(mobile).toContain('pruneSupportTicketIdsFromCache');
    expect(mobile).toContain('useSkeletonWarmup()');
    expect(mobile).toContain('<DirectoryDisclosure');
    expect(mobile).toContain('<SearchRow');
    expect(mobile).toContain('<OverviewGroup');
    expect(mobile).toContain('<SkeletonGroupPanel');
    expect(mobile).toContain('<UpdatingPillRow');
    expect(mobile).toContain('animatePageLoad={false}');
    expect(mobileModel).not.toContain("from 'react'");
    expect(mobileController).toContain('export const useMobileSupportTicketsController');
    expect(mobileController).toContain('accumulatorRef');
    expect(mobileView).toContain('export const MobileSupportAtlasLayer');
    expect(mobileView).toContain('export const MobileSupportTicketRow');
    expect(mobileView).toContain('export const MobileSupportNotices');
    expect(mobileView).not.toContain('export const MobileSupportTicketDetailSheet');
    expect(mobile).toContain('onOpen={onView}');

    [
      page,
      model,
      controller,
      commands,
      desktopWorkspaceSource(),
      ticketListSource(),
      detailRailSource(),
      modals,
      mobile,
      mobileModel,
      mobileController,
      mobileView,
    ].forEach((source) => expect(source.split('\n').length).toBeLessThan(500));

    execFileSync('node', [
      'scripts/check-ui-surface-hardgate.js',
      'src/components/pages/SupportTicketsPage.jsx',
      'src/components/pages/support/SupportDesktopWorkspace.jsx',
      'src/components/pages/support/SupportTicketList.jsx',
      'src/components/pages/support/SupportDetailRail.jsx',
      'src/components/pages/support/SupportPageModals.jsx',
      'src/components/mobile/MobileSupportTickets.jsx',
      'src/components/mobile/support/MobileSupportTicketsView.jsx',
    ], { encoding: 'utf8' });
  });

  it('preserves desktop and mobile rendered class, test-id, and literal aria contracts', () => {
    const oldPage = modularizationBaselineSource('frontend/src/components/pages/SupportTicketsPage.jsx');
    const oldMobile = modularizationBaselineSource('frontend/src/components/mobile/MobileSupportTickets.jsx');
    const currentPage = pageEstateSource();
    const currentMobile = mobileEstateSource();

    // Desktop read-surfacing additions (schema adoption 2026-07-16, ADOPT-24/48):
    // the assignee subline under the status pill and the "open Nd" age subline
    // under the Updated date. This allowlist keeps the pin fail-closed BOTH
    // ways: any baseline drop still reds, and any UNlisted new literal
    // attribute reds until it is reviewed here. Mobile permits the shared atlas ground
    // and the deliberate move of the full message to the Details sheet.
    const DESKTOP_ADOPTION_ADDITIONS = {
      className: [
        'px-3 shrink-0', // Shared Hospital directory disclosure gutter.
        'h-11 gap-2 rounded-pill surface-control px-3 text-xs font-medium',
        'h-4 w-4',
        'mt-1 truncate text-[11px] font-medium text-muted-foreground',
        'text-[11px] font-medium text-muted-foreground/70',
      ],
      'data-testid': [],
      'aria-label': ['New ticket', 'Support stats'],
    };

    // One directory trigger replaces the navbar, empty list and unselected rail buttons.
    const retiredTicketClasses = [
      'rounded-pill bg-foreground px-5 font-semibold text-background transition-all hover:bg-foreground/90 active:scale-95',
      'mt-5 h-11 rounded-button bg-foreground px-5 text-sm font-semibold text-background transition-all hover:bg-foreground/90 active:scale-95',
    ];
    const LEGACY_NAVBAR_FILL = 'h-9 rounded-pill bg-foreground px-4 text-[12px] font-semibold text-background shadow-e2-strong transition-all hover:scale-[1.02] hover:bg-foreground/90 active:scale-95';
    expect(currentPage).toMatch(/<DirectoryAddButton\s+aria-label="New ticket"[\s\S]*?onClick=\{handleCreate\}/);
    expect(pageSource().match(/createAction=\{createAction\}/g)).toHaveLength(3);
    expect(ticketListSource() + detailRailSource()).not.toContain('New ticket');
    expect(detailRailSource()).toContain('Select a support request</h2>');
    expect(detailRailSource()).not.toContain('Select a request to see its details here.');
    const sharedButton = fs.readFileSync('src/components/ui/button.jsx', 'utf8');
    expect(sharedButton).toContain('navbar: "h-9 rounded-pill surface-control');
    ['className', 'data-testid', 'aria-label'].forEach((attribute) => {
      // Founder compact-decision correction: retire only the former populated
      // rail's exact literals and the approved duplicate empty-state paragraph.
      // The remaining skeleton, directory and shell stay pinned.
      const oldRail=execFileSync('git',['show','153fde8d:frontend/src/components/pages/support/SupportDetailRail.jsx'],{encoding:'utf8'});
      const removed=literalAttributeValues(oldRail.slice(0,oldRail.indexOf('export const SupportDetailRail')),attribute)
        .concat(literalAttributeValues(oldRail.slice(oldRail.indexOf('  const statusMeta =')),attribute));
      const baseline=literalAttributeValues(oldPage,attribute)
        .filter(value=>attribute!=='className'||(value!==LEGACY_NAVBAR_FILL&&value!=='mt-1 text-sm leading-6 text-muted-foreground'));
      if (attribute === 'className') {
        removed.push(...retiredTicketClasses, ...Array(3).fill('mr-2 h-4 w-4'), 'mt-2 max-w-[260px] text-sm text-muted-foreground');
      }
      const expected=[...baseline,...DESKTOP_ADOPTION_ADDITIONS[attribute]];
      removed.forEach(value=>{const index=expected.indexOf(value);if(index>=0)expected.splice(index,1);});
      expect(literalAttributeValues(currentPage, attribute))
        .toEqual(expected.sort());
      const progressiveMessageClasses = [
        'h-3.5 w-3.5',
        'mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground/70',
        'rounded-inner surface-card p-3 text-xs leading-5 text-muted-foreground',
        // Obsolete duplicate mobile detail/action layout moved to shared CRUD.
        'flex gap-2 pt-1',
        'flex h-11 flex-1 items-center justify-center gap-2 rounded-button bg-destructive/10 text-sm font-semibold text-destructive transition-transform active:scale-[0.96] hover:bg-destructive/20',
        'flex h-11 flex-1 items-center justify-center gap-2 rounded-button bg-foreground/[0.06] text-sm font-semibold text-foreground transition-all active:scale-[0.96] hover:bg-foreground/10 dark:bg-white/[0.08]',
        'h-4 w-4',
      ];
      expect(literalAttributeValues(currentMobile, attribute))
        .toEqual(literalAttributeValues(oldMobile, attribute).concat(attribute === 'className' ? ['px-4'] : [])
          .filter(value => attribute !== 'className' || !progressiveMessageClasses.includes(value))
          .map(value =>
            attribute === 'className' && value === 'pointer-events-none absolute inset-0 overflow-hidden bg-background'
              ? value + ' console-atlas-ground' : value).sort());
    });
  });

  it('locks Support to the shared shell and route-owned data model', () => {
    const page = pageEstateSource();
    const service = serviceSource();
    const contextPanel = contextPanelSource();
    const bottomBar = bottomBarSource();
    const gate = gateSource();

    expect(gate).toContain('### Page 10 Admission - Support');
    expect(gate).toContain('Support at `/support-tickets` is admitted under the Today/Requests canon for this page only.');
    expect(gate).toContain('`supportTicketsService.js` now exposes `getSupportTicketsPage()` as the route projection owner');
    expect(gate).toContain('Single delete, bulk delete, and provider self-assign are restored on the active Support surface');
    expect(gate).toContain('Status transition remains service inventory only.');
    expect(gate).toContain('Support right-panel route-context proof, 2026-07-06:');
    expect(gate).toContain('`SupportTicketsPage.jsx` publishes a page-owned `supportPanelContext`');
    expect(gate).toContain('`ContextPanel.jsx` requests that context through `requestSupportTicketsRouteContext`');
    expect(gate).toContain('`SupportTicketsPanel.jsx` now consumes `supportContext`, not direct Supabase or `PageDataContext`');
    expect(gate).toContain('`cmd /c npm run check:ui-hardgate` for 74 files');

    // S3 React Query migration (mirrors DoctorsPage/HospitalsPage): the route
    // projection now flows through useSupportTicketsQuery; create/update write via
    // useSupportTicketsMutations; realtime invalidates the ['support'] cache. The
    // imperative fetch-dedup loop (fetchRequestRef/requestId) and the
    // list/stats/loading/error useState setters are gone, but every governance guard
    // below is preserved.
    expect(page).toContain('useSupportTicketsQuery(queryFilter)');
    // Schema adoption 2026-07-16: statsFilter is built from the SHEET filters
    // (pre-KPI). For status KPIs this is byte-equivalent to the old
    // getSupportStatsFilters(routeFilters) (the KPI only injected status, which
    // getSupportStatsFilters strips); for the new Urgent chip it keeps the
    // KPI-injected priority OUT of the stats so every chip keeps its
    // cross-scope count.
    expect(page).toContain('statsFilter: getSupportStatsFilters(sheetFilters)');
    expect(page).toContain('stats: supportStats');
    expect(page).toContain('createTicketMutation.mutateAsync(args[0])');
    expect(page).toContain('updateTicketMutation.mutateAsync({ id: args[0], ...args[1] })');
    expect(page).toContain(".channel('support_tickets_page_changes')");
    expect(page).toContain("queryClient.invalidateQueries({ queryKey: ['support'] })");
    expect(page).toContain('supabase.removeChannel(channel)');
    expect(page).toContain('const supportError = queryError');
    expect(page).toContain('setTotalCount(count || 0)');
    expect(page).not.toContain('fetchRequestRef');
    expect(page).not.toContain('setTickets(');
    expect(page).not.toContain('setSupportStats(');
    expect(page).not.toContain('setSupportError(');
    expect(page).not.toContain('getSupportTicketsPage({');
    expect(queryHookSource()).toContain('readDirectoryPrefix(getSupportTicketsPage,{ ...filter, abortSignal: signal })');
    expect(queryHookSource()).toContain("queryKey: ['support', filter]");
    expect(queryHookSource()).toContain("queryClient.invalidateQueries({ queryKey: ['support'] }, options)");
    expect(mutationsHookSource()).toContain('applyOptimisticUpsert');
    expect(page).toContain('const location = useLocation();');
    expect(page).toContain('const navigate = useNavigate();');
    expect(page).toContain("usePageFooter(null, 'status', false)");
    expect(page).toContain('usePageShell({ bleed: true, hideFab: true })');
    // DS composition (mirrors DoctorsPage/UsersPage): Support now COMPOSES the shared
    // console workspace grammar instead of the bespoke SupportSignalPanel/SupportActivitySheet/
    // SupportDetailRail look-alikes. WorkspaceStage -> SignalPanel/KpiStrip -> one ActivitySheet
    // with exactly one SortableColumnHeader (TIME-only sort) -> DetailRailShell/RailInsetHero rail.
    // PaginationControls now lives INSIDE the ActivitySheet DS component, not the page.
    expect(page).toContain('<WorkspaceStage');
    expect(page).toContain('<DirectoryDisclosure');
    expect(page).toContain('<MobileKPIStrip');
    expect(page).toContain('<ActivitySheet');
    expect(page).toContain('<SortableColumnHeader');
    expect(page).toContain('<DetailRailShell');
    expect(page).toContain('<SupportRequestOverview');
    expect(page).toContain('useListKeyboardNav');
    expect(page).toContain('useScrollResetOnPage');
    expect(page).toContain('useRowSelection');
    expect(page).toContain("params.get('add') === 'true'");
    expect(page).toContain("params.get('new') === 'true'");
    expect(page).toContain("params.delete('from')");
    expect(page).toContain("navigate({");
    expect(page).toContain('}, { replace: true });');
    expect(page).toContain('const supportPanelContext = useMemo(() => ({');
    expect(page).toContain('supportTicketsRouteContextUpdated');
    expect(page).toContain('requestSupportTicketsRouteContext');
    expect(page).not.toContain('if (isAdmin) {');
    // Restored capabilities (single delete, bulk delete, provider self-assign):
    // the page imports the destructive/assign service calls, renders the confirm +
    // bulk-action surfaces, and tracks row selection. The status-transition
    // mutation stays service-inventory only and is still absent here.
    expect(page).toContain('<BulkActionBar');
    expect(page).toContain('<ConfirmationModal');
    expect(page).toContain('deleteSupportTicket');
    expect(page).toContain('assignTicket');
    expect(page).not.toContain('updateTicketStatus');
    expect(page).toContain('selectedIds');

    expect(service).toContain('export async function getSupportTicketsPage(filter = {})');
    expect(service).toContain('function applySupportTicketScope(query, user)');
    expect(service).toContain('async function getSupportTicketExactCount');
    expect(service).toContain('export async function getSupportTicketsPageStats');
    expect(service).toContain('throw error;');

    expect(routeOwnsStartupDomains('/support-tickets')).toBe(true);
    expect(getPageDataStartupDomainsForRole('provider', '/support-tickets')).toEqual([]);
    expect(getPageDataStartupDomainsForRole('org_admin', '/support-tickets')).toEqual([]);
    expect(getPageDataStartupDomainsForRole('admin', '/support-tickets')).toEqual([]);

    expect(contextPanel).toContain('const [supportTicketsRouteContext, setSupportTicketsRouteContext] = React.useState(null);');
    expect(contextPanel).toContain('supportTicketsRouteContextUpdated');
    expect(contextPanel).toContain('requestSupportTicketsRouteContext');
    expect(contextPanel).toContain('<SupportTicketsPanel supportContext={supportTicketsRouteContext} />');
    expect(contextPanel).not.toContain('<SupportTicketsPanel\n        supportTicketsData={supportTicketsData}');

    expect(routeOwnsShellAction('/support-tickets')).toBe(true);
    expect(bottomBar).toContain("pathname.startsWith('/support-tickets')");
    expect(bottomBar).toContain("label: 'New ticket'");
    expect(bottomBar).toContain("action: dispatchWindowEvent('openSupportTicketModal')");
  });

  it('blocks unsafe Support actions from the active UI while keeping service inventory explicit', () => {
    const page = pageEstateSource();
    const modal = modalSource();
    const service = serviceSource();
    const createFields = service.slice(
      service.indexOf('const SUPPORT_TICKET_CREATE_FIELDS'),
      service.indexOf('const SUPPORT_TICKET_UPDATE_FIELDS')
    );
    const updateFields = service.slice(
      service.indexOf('const SUPPORT_TICKET_UPDATE_FIELDS'),
      service.indexOf('const SUPPORT_TICKET_SORT_FIELDS')
    );

    expect(service).toContain('export async function deleteSupportTicket(ticketId)');
    expect(service).toContain(".select('id')");
    expect(service).toContain('.maybeSingle()');
    expect(service).toContain('if (!data?.id)');
    expect(service).toContain('return deletedTicket;');
    expect(service).toContain('export async function updateTicketStatus(ticketId, status)');
    expect(service).toContain('export async function assignTicket(ticketId, assignedTo)');

    expect(createFields).toContain("'subject'");
    expect(createFields).toContain("'message'");
    expect(createFields).toContain("'category'");
    expect(createFields).toContain("'priority'");
    expect(createFields).not.toContain("'user_id'");
    expect(createFields).not.toContain("'organization_id'");
    expect(createFields).not.toContain("'status'");
    expect(createFields).not.toContain("'assigned_to'");

    expect(updateFields).toContain("'subject'");
    expect(updateFields).toContain("'message'");
    expect(updateFields).toContain("'category'");
    expect(updateFields).toContain("'priority'");
    expect(updateFields).not.toContain("'user_id'");
    expect(updateFields).not.toContain("'organization_id'");
    expect(updateFields).not.toContain("'status'");
    expect(updateFields).not.toContain("'assigned_to'");

    // Restored: single delete, bulk delete, and provider self-assign handlers are
    // wired on the active surface. The service-inventory guardrails below (create/
    // update field allowlists excluding status/assigned_to, modal shape) still hold.
    expect(page).toContain('handleDelete');
    expect(page).toContain('handleAssign');
    expect(page).toContain('handleBulkDelete');
    expect(modal).toContain('MobileDetailSheet');
    expect(modal).not.toContain('className="fixed inset-0');
    expect(modal).not.toContain('name="status"');
    expect(modal).not.toContain('name="assigned_to"');
    expect(modal).toContain('canAssign&&onAssign&&!record?.assigned_to');
  });

  it('guards destructive and assignment commands while one layer owns save errors', () => {
    const page = pageEstateSource();
    const modal = modalSource();
    const saveHandler = page.slice(
      page.indexOf('const handleSave = useCallback'),
      page.indexOf('const closeConfirmation = useCallback')
    );

    expect(page).toContain('const deletePendingRef = useRef(false);');
    expect(page).toContain('const assignPendingRef = useRef(false);');
    expect(page).toContain('if (deletePendingRef.current) return;');
    expect(page).toContain('if (assignPendingRef.current) return;');
    expect(page).toContain('isLoading={deletePending}');
    expect(page).toContain('disabled={assignPending}');
    expect(page).toContain('disabled={deletePending}');
    expect(saveHandler).not.toContain('handleApiError');
    expect(modal).toContain("handleApiError(error,isCreate?'create':'update')");
  });

  it('tombstones only receiver-confirmed deletes across every mobile page and Support cache', () => {
    const page = pageEstateSource();
    const commands = commandsSource();
    const mobile = mobileEstateSource();
    const singleDelete = commands.slice(
      commands.indexOf('const handleDelete = useCallback'),
      commands.indexOf('const handleBulkDelete = useCallback')
    );
    const bulkDelete = commands.slice(
      commands.indexOf('const handleBulkDelete = useCallback'),
      commands.indexOf('const canAssign = canManageSupport')
    );

    expect(page).toContain('const [confirmedDeletedTicketIds, setConfirmedDeletedTicketIds] = useState([]);');
    expect(page).toContain('recordConfirmedTicketDeletion');
    expect(page).toContain("{ queryKey: ['support'] }");
    expect(page).toContain('pruneSupportTicketIdsFromCache(cache, confirmedDeletedTicketIds)');
    expect(page).toContain('currentPage={pagination.currentPage}');
    expect(page).toContain('confirmedDeletedTicketIds={confirmedDeletedTicketIds}');
    expect(singleDelete.indexOf('recordConfirmedTicketDeletion')).toBeGreaterThan(singleDelete.indexOf('mutateAsync(ticket.id)'));
    expect(bulkDelete.indexOf('recordConfirmedTicketDeletion')).toBeGreaterThan(bulkDelete.indexOf('mutateAsync(id)'));

    expect(mobile).toContain('createMobileSupportAccumulator');
    expect(mobile).toContain('reconcileMobileSupportAccumulator');
    expect(mobile).toContain('lastSourceByPage: new Map()');
    expect(mobile).toContain('deletedIds: new Set()');
    expect(mobile).toContain('store.pages.set(normalizedPage');
    expect(mobile).toContain('store.deletedIds.has(id)');
    expect(mobile).toContain('confirmedDeletedTicketIds = EMPTY_TICKET_IDS');
  });

  it('surfaces resolved names, the urgent count, and open-age as READ-ONLY schema adoption (ADOPT-24/25/47/48)', () => {
    const model = modelSource();
    const controller = controllerSource();
    const rail = detailRailSource();
    const list = ticketListSource();
    const service = serviceSource();

    // ADOPT-24/25 projection boundary: the page read batches ONE profiles read
    // and ONE organizations read for the landed window (organizations->wallets
    // JS-map donor pattern) and maps names onto the normalized rows. Read-only:
    // no write service function changed (asserted below by the untouched
    // fail-closed pins).
    expect(service).toContain("supabase.from('profiles').select('id, full_name, first_name, last_name, email').in('id', profileIds)");
    expect(service).toContain("supabase.from('organizations').select('id, name').in('id', organizationIds)");
    expect(service).toContain('attachSupportTicketNames(normalizedTickets, nameMaps)');
    // Non-fatal resolution: unresolved names stay null, the page still loads.
    expect(service).toContain('Error resolving support ticket names:');

    // Honest labels: null resolution renders Unknown/Unassigned, never a
    // fabricated name; the bindings reach both the rail and the list row.
    expect(model).toContain("'Unassigned'");
    expect(model).toContain("'Unknown assignee'");
    expect(model).toContain("'Unknown requester'");
    expect(rail).toContain("onDetails={()=>onView(ticket,'details')}");
    expect(modalSource()).toContain('trailingValue={getSupportRequesterLabel(record)}');
    expect(modalSource()).toContain('trailingValue={getSupportAssigneeLabel(record)}');
    expect(modalSource()).toContain("trailingValue={record.organization_name||'Unknown organization'}");
    expect(list).toContain('getSupportAssigneeLabel(ticket)');
    expect(list).toContain('{assigneeLabel}');

    // ADOPT-24 read-only assignment scope: 'me' maps to the whitelisted
    // assigned_to eq filter with the signed-in profile id; nothing writes.
    expect(model).toContain("{ value: 'me', label: 'Assigned to me' }");
    expect(model).toContain("assignedScope === 'me' && viewerId");
    expect(controller).toContain('viewerId: profile?.id || null');

    // ADOPT-47: the urgent count the stats projection ALREADY computed is
    // surfaced through the KPI-chip grammar, and the chip scopes by
    // priority=urgent -- never by an invented status enum (the status
    // normalizer fails hard on unknown values).
    expect(model).toContain("countKey: 'urgent'");
    expect(model).toContain("kpiFilter === 'urgent'");
    expect(model).toContain("{ priority: 'urgent' }");

    // ADOPT-48: created age display ("open 6d") on the list row and the rail
    // Created line. The page keeps its ONE sortable Time header (Updated) --
    // the estate law forbids a second SortableColumnHeader, so created_at
    // stays a display, not a second sort trigger.
    expect(model).toContain('export const getSupportOpenAge');
    expect(list).toContain('getSupportOpenAge(ticket)');
    expect(list).toContain('{openAge}');
    // Created age is still available after the intentional details disclosure.
    expect(modalSource()).toContain('getSupportOpenAge(record||{})');
    expect(modalSource()).toContain('trailingValue={createdValue}');
    expect((list.match(/<SortableColumnHeader/g) || []).length).toBe(1);
  });

  it('renders a route-owned FAQ reference tile from the dormant support_faqs read (ADOPT-61)', () => {
    const controller = controllerSource();
    const model = modelSource();
    const panel = panelSource();
    const faqService = fs.readFileSync('src/services/supportFaqsService.js', 'utf8');

    // The previously dormant read-only service is now called by the route
    // controller -- and ONLY the read. The FAQ read is its own isolated query
    // (non-fatal enrichment): an RLS-blocked support_faqs read renders the
    // tile's unavailable state and can never kill the ticket queue read.
    expect(controller).toContain("import { getSupportFAQs } from '../../../services/supportFaqsService';");
    expect(controller).toContain("queryKey: ['supportFaqs', 'reference', SUPPORT_FAQ_TILE_LIMIT]");
    expect(controller).toContain('getSupportFAQs({ limit: SUPPORT_FAQ_TILE_LIMIT })');
    expect(controller).toContain('buildSupportFaqTile(supportFaqsQuery.data)');
    expect(controller).toContain("errorMessage: supportFaqsQuery.error ? 'FAQs could not load.' : null");
    expect(controller).toContain('useSupportTicketsQuery(queryFilter)');
    // Whole-object pass-through canon: the tile rides the page's published
    // panel context; ContextPanel already forwards the WHOLE object.
    expect(controller).toContain('faqs: supportFaqContext,');
    // FAQ authoring stays absent from every console surface (fail-closed).
    ['createSupportFAQ', 'updateSupportFAQ', 'deleteSupportFAQ'].forEach((writeFn) => {
      expect(controller).not.toContain(writeFn);
      expect(panel).not.toContain(writeFn);
    });

    // Honest-null projection at the model boundary: rows without a usable
    // question drop; empty answer/category strings become null, never ''.
    expect(model).toContain('export const buildSupportFaqTile');
    expect(model).toContain("typeof row.question === 'string' && row.question.trim()");
    expect(model).toContain("typeof row.answer === 'string' && row.answer.trim() ? row.answer.trim() : null");

    // The panel renders the tile from the published context ONLY -- no second
    // fetch path -- as question rows with collapsed answers, an honest empty
    // state, and the load-failure state.
    expect(panel).toContain('const faqTile = context.faqs || null;');
    expect(panel).toContain('FAQ reference');
    expect(panel).toContain('No FAQs published yet.');
    expect(panel).toContain('No answer recorded.');
    expect(panel).toContain('aria-expanded={expanded}');
    expect(panel).toContain('setOpenFaqId(expanded ? null : faq.id)');
    expect(panel).not.toContain('getSupportFAQs');
    expect(panel).not.toContain('supportFaqsService');
    expect(panel).not.toContain("from('support_faqs')");

    // The consumed read stays the rank-ordered support_faqs projection.
    expect(faqService).toContain("const TABLE_NAME = 'support_faqs'");
    expect(faqService).toContain(".order('rank', { ascending: true })");
  });

  it('labels Support analytics as a visible-page projection without fake high or timing values', () => {
    const page = pageEstateSource();
    const analyticsModal = readAnalyticsModalImplementation();

    expect(page).toContain('buildSupportAnalytics(supportStats, ticketRows)');
    expect(page).toContain("averageResolutionScope: 'visible_page'");
    expect(page).toContain("distributionScope: 'visible_page'");
    expect(page).toContain('byPriority[priority] = (byPriority[priority] || 0) + 1;');
    expect(page).not.toContain('high: safeStats.urgent');
    expect(page).not.toContain('averageResolutionTime: 0');
    expect(analyticsModal).toContain("type === 'support'");
    expect(analyticsModal).toContain("'Avg on page'");
    expect(analyticsModal).toContain("'High on page'");
  });

  it('recomposes mobile Support to the canon LIST while preserving f31f29f affordances', () => {
    const mobile = mobileEstateSource();
    const oldMobile = headSource('frontend/src/components/mobile/MobileSupportTickets.jsx');

    // Preservation baseline (f31f29f): the affordances that MUST survive the rebuild are
    // proven to have existed on the old mobile surface. The rebuild keeps every working
    // affordance and drops only the by-design regressions (fake live metrics, bulk select).
    expect(oldMobile).toContain('PullToRefresh');
    expect(oldMobile).toContain('useLoadMoreControl');
    expect(oldMobile).toContain('MobileKPIStrip');
    expect(oldMobile).toContain('onOpenFilters');
    expect(oldMobile).toContain('onViewAnalytics');
    expect(oldMobile).toContain('onAssign');
    expect(oldMobile).toContain('onDelete');
    expect(oldMobile).toContain('Trash2');
    // Baseline carried the by-design regressions this rebuild removes: fake live metrics
    // (billboard + glance rail + 'LIVE' deltas) and mobile bulk selection.
    expect(oldMobile).toContain('MobileFeaturedMetric');
    expect(oldMobile).toContain('MobileSecondaryMetricRail');
    expect(oldMobile).toContain('LIVE');
    expect(oldMobile).toContain('selectedIds');

    // Canon LIST composition (mirrors MobileUsers exactly): heading + KPI strip + canon
    // SearchRow + grouped panel + group-shaped skeleton + warm-up + Updating pill on the
    // REAL refetch signal (isFetching) + page-keyed load-more accumulator, all mount-motion-free.
    expect(mobile).toContain('DirectoryDisclosure');
    expect(mobile).toContain('SearchRow');
    expect(mobile).toContain('OverviewGroup');
    expect(mobile).toContain('SkeletonGroupPanel');
    expect(mobile).toContain('useSkeletonWarmup');
    expect(mobile).toContain('UpdatingPill');
    expect(mobile).toContain('MobileListRow');
    expect(mobile).toContain('resolveAdaptiveGroups');
    expect(mobile).toContain('animatePageLoad={false}');
    expect(mobile).toContain('isFetching');
    expect(mobile).toContain('accumulatorRef');

    // Preserved working affordances: search/filter/analytics triggers, pull-to-refresh,
    // load-more, and the KPI status axis.
    expect(mobile).toContain('PullToRefresh');
    expect(mobile).toContain('useLoadMoreControl');
    expect(mobile).toContain('MobileKPIStrip');
    expect(mobile).toContain('onOpenFilters');
    expect(mobile).toContain('onViewAnalytics');
    // Directly enter the role-gated shared CRUD sheet from the canonical row.
    const modal = modalSource();
    expect(mobile).toContain('onOpen={onView}');
    expect(mobile).not.toContain('<MobileDetailSheet');
    expect(modal).toContain('<MobileDetailSheet');
    expect(modal).toContain('label="Message"');
    expect(modal).toContain('label="Edit subject"');
    expect(modal).toContain('canAssign&&onAssign');
    const overview=fs.readFileSync('src/components/pages/support/SupportRequestOverview.jsx','utf8');
    expect(overview).toContain('canManage&&onDelete');
    expect(overview).toContain('Trash2');

    // By-design drops: no inline accordion, no fake live metrics, no dashboard furniture,
    // no mobile bulk selection, and off the floating MobileMetricRow cards.
    expect(mobile).not.toContain('expandedContent');
    expect(mobile).not.toContain('isExpanded');
    expect(mobile).not.toContain('onExpand');
    expect(mobile).not.toContain('chartData');
    expect(mobile).not.toContain("trend: 'LIVE'");
    expect(mobile).not.toContain('LIVE');
    expect(mobile).not.toContain('selectedIds');
    expect(mobile).not.toContain('MobileFeaturedMetric');
    expect(mobile).not.toContain('MobileSecondaryMetricRail');
    expect(mobile).not.toContain('MobileMetricRow');
  });

  it('keeps the Support right panel route-owned and hardgate-clean', () => {
    const panel = panelSource();
    const contextPanel = contextPanelSource();

    expect(panel).toContain('export const SupportTicketsPanel = ({ supportContext }) =>');
    expect(panel).toContain('Support overview');
    expect(panel).toContain('Current route scope');
    expect(panel).toContain('Panel actions');
    expect(panel).toContain('Current list');
    expect(panel).toContain('openSupportTicketModal');
    expect(panel).toContain('openFilters');
    expect(panel).toContain('openAnalyticsModal');
    expect(panel).toContain('Support statistics are unavailable for this role.');
    expect(panel).not.toContain("from('support_tickets')");
    expect(panel).not.toContain('supportTicketsData');
    expect(panel).not.toContain('Card');
    expect(panel).not.toContain('Badge');
    expect(panel).not.toContain('Using Mock Data');
    expect(panel).not.toContain('Quick Actions');
    expect(panel).not.toContain('Recent Tickets');
    expect(panel).not.toContain('Export');
    expect(panel).not.toContain('Preview');
    expect(panel).not.toContain('Search support');
    expect(contextPanel).not.toContain('supportTicketsData,');

    execFileSync('node', [
      'scripts/check-ui-surface-hardgate.js',
      'src/components/context/SupportTicketsPanel.jsx',
    ], { encoding: 'utf8' });
  });

  it('keeps Support inside the default active hardgate set', () => {
    const hardgate = hardgateSource();
    const gate = gateSource();

    expect(hardgate).toContain('src/components/pages/SupportTicketsPage.jsx');
    expect(hardgate).toContain('src/components/mobile/MobileSupportTickets.jsx');
    expect(hardgate).toContain('src/components/context/SupportTicketsPanel.jsx');
    expect(hardgate).toContain('src/components/modals/SupportTicketModal.jsx');
    expect(gate).toContain('Rendered Browser/IAB proof reused one local dev server on `http://localhost:3000`.');
    expect(gate).toContain('support-page10-desktop-1280x900-2026-07-03.png');
    expect(gate).toContain('support-page10-mobile-390x844-2026-07-03.png');
  });
});
