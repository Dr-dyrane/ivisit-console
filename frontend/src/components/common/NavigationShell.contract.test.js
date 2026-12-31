import fs from 'fs';
import { getMobileNavigationItems, MOBILE_NAV_CHROME } from '../../config/mobileNavigation';
import { getConsoleModuleRailItems } from '../../config/consoleModuleRail';
import { NAV_CONFIG, getAccessibleNav, getMobileMenuNavigation } from '../../config/navigation';
import { readIslandNavigationImplementation } from '../../test/sourceEstates';

describe('Navigation shell contract', () => {
  const appSource = () => [
    fs.readFileSync('src/App.js', 'utf8'),
    fs.readFileSync('src/app/AppShell.jsx', 'utf8'),
  ].join('\n');
  const islandSource = () => readIslandNavigationImplementation();
  const railSource = () => fs.readFileSync('src/components/common/ConsoleModuleRail.jsx', 'utf8');
  const mobileMenuSource = () => fs.readFileSync('src/components/navigation/MobileNavMenu.jsx', 'utf8');
  const bottomBarSource = () => [
    fs.readFileSync('src/components/navigation/DynamicBottomBar.jsx', 'utf8'),
    fs.readFileSync('src/config/mobileRouteActions.js', 'utf8'),
  ].join('\n');
  const routeActionOwnershipSource = () => fs.readFileSync('src/config/routeActionOwnership.js', 'utf8');
  const smartHeaderSource = () => fs.readFileSync('src/components/navigation/SmartHeader.jsx', 'utf8');
  const layoutSource = () => fs.readFileSync('src/contexts/LayoutContext.jsx', 'utf8');
  const supportHookSource = () => fs.readFileSync('src/hooks/useSupportTickets.js', 'utf8');
  const hardgateSource = () => fs.readFileSync('scripts/check-ui-surface-hardgate.js', 'utf8');

  it('keeps wide tablet and desktop shells owning one left navigation surface', () => {
    const app = appSource();
    const dock = fs.readFileSync('src/components/navigation/PhoneDock.jsx','utf8');
    const header = smartHeaderSource();
    const hardgate = hardgateSource();

    expect(app).not.toContain('<IslandNavigation />');
    expect(app).toContain('<SmartHeader />');
    expect(app).toContain('id="main-content"');
    expect(app).toContain('<ContextPanelShell />');
    expect(app).toContain('<SmartFooter />');
    expect(app).toContain('{!isTablet && !pageShellConfig?.hideFab && <ContextAwareFAB />}');
    expect(app).toContain('<DynamicBottomBar />');
    expect(app).toContain('<ConsoleStartupOverlay disabled={hideNav} />');
    expect(app).not.toContain('<GlobalFinancialModals />');
    expect(app).not.toContain('import { GlobalFinancialModals }');
    expect(app).toContain('const isBleedPage = !hideNav && pageShellConfig?.bleed;');
    expect(app).toContain('className={(hideNav || isBleedPage || usesCompactNavigation) ? "" : "md:p-6"}');
    expect(app).toContain('paddingTop: (hideNav || usesCompactNavigation) ? 0');
    expect(app).toContain("paddingBottom: hideNav || compactChrome ? 0 : 'calc(16px + var(--safe-bottom))'");
    expect(header).toContain('!usesCompactNavigation && <PhoneDock');
    expect(header).toContain('vertical onOpenMenu');
    expect(dock).toContain('data-desktop-dock={vertical?');
    expect(dock).toContain("aria-label={vertical?'Primary desktop':'Primary mobile'}");
    expect(dock).toContain("aria-current={active?'page':undefined}");
    expect(dock).toContain('aria-label="Open account menu"');
    expect(dock).toContain('aria-expanded={menuOpen}');
    expect(dock).not.toContain('hover-glow');
    expect(header).toContain('getStablePhoneItems(profile?.role,profile?.provider_type,allowed)');
    expect(header).toContain('const allowed=path=>checkRouteAccess(path,profile,can);');
    expect(hardgate).toContain('src/components/common/IslandNavigation.jsx');
  });

  it('keeps visible navigation group labels simple and role-readable', () => {
    const adminNav = getAccessibleNav({ role: 'admin' });
    const providerNav = getAccessibleNav({ role: 'provider' });

    expect(NAV_CONFIG.ops.label).toBe('Care');
    expect(NAV_CONFIG.mgmt.label).toBe('Admin');
    expect(NAV_CONFIG.finance.label).toBe('Payments');
    expect(NAV_CONFIG.user.label).toBe('Account');

    expect(adminNav.ops.label).toBe('Care');
    expect(adminNav.mgmt.label).toBe('Admin');
    expect(adminNav.finance.label).toBe('Payments');
    expect(providerNav.ops.label).toBe('Care');
    expect(providerNav.mgmt.label).toBe('Admin');

    expect([
      NAV_CONFIG.ops.label,
      NAV_CONFIG.mgmt.label,
      NAV_CONFIG.finance.label,
      NAV_CONFIG.user.label,
    ]).not.toEqual(expect.arrayContaining(['Operations', 'Management', 'Finance']));
  });

  it('keeps LayoutContext as the route shell state owner', () => {
    const layout = layoutSource();

    expect(layout).toContain('const [headerConfig, setHeaderConfig] = useState');
    expect(layout).toContain('const [footerConfig, setFooterConfig] = useState');
    expect(layout).toContain('const [pageShellConfig, setPageShellConfig] = useState({ bleed: false, hideFab: false });');
    expect(layout).toContain('const openContextPanel = useCallback(() =>');
    expect(layout).toContain('const closeContextPanel = useCallback(() =>');
    expect(layout).toContain('setIsContextPanelOpen(false);');
    expect(layout).toContain('[location.pathname]');
    expect(layout).toContain("window.addEventListener('modal-opened', handleModalOpen)");
    expect(layout).toContain('export const usePageShell = ({ bleed = false, hideFab = false } = {}) =>');
    expect(layout).toContain('setPageShellConfig({ bleed, hideFab });');
    expect(layout).toContain('setPageShellConfig({ bleed: false, hideFab: false });');
  });

  it('keeps sidebar layout controls accessible without private dialog chrome', () => {
    const island = islandSource();

    expect(island).toContain("import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../ui/dialog';");
    expect(island).toContain('aria-haspopup="dialog"');
    expect(island).toContain('aria-expanded={configOpen}');
    expect(island).toContain('style={{ borderWidth: 0 }}');
    expect(island).toContain('<DialogDescription className="sr-only">');
    expect(island).toContain('Choose how the desktop sidebar opens and stays visible.');
    expect(island).toContain('aria-pressed={sidebarMode === item.id}');
    expect(island).toContain('aria-label="Toggle theme"');
  });

  it('keeps Today and Requests using the shared route module rail, not private page sidebars', () => {
    const rail = railSource();
    const hardgate = hardgateSource();

    expect(getConsoleModuleRailItems('admin').map((item) => item.label)).toEqual([
      'Today',
      'Requests',
      'Roster',
      'Payments',
      'Help',
    ]);
    expect(getConsoleModuleRailItems('sponsor').map((item) => item.label)).toEqual([
      'Today',
      'Stats',
    ]);
    expect(rail).toContain('aria-current={isActive ? \'page\' : undefined}');
    expect(rail).toContain('data-console-rail={id}');
    expect(rail).toContain('data-state={isOpening ? \'opening\' : \'idle\'}');
    expect(hardgate).toContain('src/components/common/ConsoleModuleRail.jsx');
    expect(hardgate).toContain('src/config/consoleModuleRail.js');
  });

  it('keeps mobile navigation split between bottom island and avatar sheet', () => {
    const mobileMenu = mobileMenuSource();
    const bottomBar = bottomBarSource();
    const smartHeader = smartHeaderSource();
    const hardgate = hardgateSource();

    expect(MOBILE_NAV_CHROME).toEqual({
      overflowOwner: 'avatar',
      bottomMenuButton: false,
      contextualFab: 'page-action',
    });
    // Today, Hospitals, Requests fixed + morph slot last (Map at rest); Settings lives in the avatar sheet.
    expect(getMobileNavigationItems('admin').map((item) => item.label)).toEqual(['Today', 'Hospitals', 'Requests', 'Map']);
    expect(getMobileNavigationItems('provider').map((item) => item.label)).toEqual(['Today', 'Requests', 'Visits', 'Settings']);
    // Responder providers (provider_type driver/paramedic/ambulance*) swap Visits for Map.
    expect(getMobileNavigationItems('provider', 'driver').map((item) => item.label)).toEqual(['Today', 'Requests', 'Map', 'Settings']);
    expect(getMobileNavigationItems('admin', undefined, '/subscriptions').map((item) => item.label))
      .toEqual(['Today', 'Hospitals', 'Requests', 'Subscribers']);
    expect(getMobileNavigationItems('org_admin', undefined, '/pricing').map((item) => item.label))
      .toEqual(['Today', 'Hospitals', 'Requests', 'Pricing']);
    expect(getMobileNavigationItems('org_admin', undefined, '/wallet').map((item) => item.label))
      .toEqual(['Today', 'Hospitals', 'Requests', 'Payments']);
    expect(getMobileNavigationItems('admin', undefined, '/insurance').map((item) => item.label))
      .toEqual(['Today', 'Hospitals', 'Requests', 'Insurance']);
    expect(getAccessibleNav({ role: 'admin' }).main.map((item) => item.label))
      .toEqual(['Today', 'Live Map', 'Stats']);
    expect(getAccessibleNav({ role: 'sponsor' }).main.map((item) => item.label))
      .toEqual(['Today', 'Stats']);
    expect(getAccessibleNav({ role: 'viewer' }).main.map((item) => item.label))
      .toEqual(['Today']);
    expect(mobileMenu).toContain("const [activeTab, setActiveTab] = useState(initialTab)");
    expect(getMobileMenuNavigation(getAccessibleNav({role:'org_admin'})).primary.map(item=>item.label)).toEqual(['Today','Hospitals','Requests','Live Map','Stats','Roster']);
    expect(mobileMenu).toContain('data-mobile-primary-navigation');
    expect(mobileMenu).toContain('aria-label="Primary pages"');
    expect(mobileMenu).toContain('{menuNavigation.primary.map((item,index) => renderLink(item,index))}');
    expect(mobileMenu).toContain("aria-current={active ? 'page' : undefined}");
    expect(mobileMenu).toContain('aria-label="More destinations"');
    expect(mobileMenu).toContain('menuNavigation.more.map((item,index) => renderLink(item,index))');
    expect(mobileMenu).toContain('aria-label="Show quick actions"');
    expect(mobileMenu).toContain('Quick Actions');
    expect(mobileMenu).toContain('<ContextPanel embeddedMenu />');
    expect(mobileMenu).not.toContain('Context</button>');
    expect(mobileMenu).not.toContain('Page Actions');
    expect(smartHeader).toContain('aria-label="Open account menu"');
    expect(smartHeader).toContain('aria-haspopup="dialog"');
    expect(smartHeader).toContain('aria-controls="quick-actions-panel"');
    expect(smartHeader).toContain("data-state={isContextPanelOpen ? 'open' : 'closed'}");
    expect(fs.readFileSync('src/components/navigation/PageBackControl.jsx', 'utf8')).toContain("if (pathname.startsWith('/verification')) return 'Approvals';");
    expect(fs.readFileSync('src/components/navigation/PageBackControl.jsx', 'utf8')).not.toContain("if (pathname.startsWith('/verification')) return 'Verification';");
    expect(fs.readFileSync('src/components/navigation/PageBackControl.jsx', 'utf8')).toContain("if (pathname.startsWith('/subscriptions')) return 'Email Subscribers';");
    expect(smartHeader).toContain('<ConsoleMenuSheet open={menuOpen} onOpenChange={setMenuOpen}');
    expect(smartHeader).toContain('initialTab={compactStack ? "context" : "menu"}');
    expect(smartHeader).toContain('useRouteIvi={compactStack}');
    expect(smartHeader).not.toContain('MenuIcon');
    expect(smartHeader).not.toContain('Hamburger');
    // provider_type is the second arg so responder providers get the driver slate.
    expect(bottomBar).toContain('getStablePhoneItems(userRole,profile?.provider_type,allowed)');
    expect(fs.readFileSync('src/components/navigation/PhoneDock.jsx','utf8')).toContain("aria-current={active?'page':undefined}");
    expect(fs.readFileSync('src/components/navigation/PhoneDock.jsx','utf8')).toContain("data-state={active?'active':'idle'}");
    expect(bottomBar).toContain('getRouteOwnedMobileAction(location.pathname, profile, pageAction, can)');
    expect(bottomBar).not.toContain('<DynamicBottomAction');
    expect(hardgate).toContain('src/components/navigation/MobileNavMenu.jsx');
    expect(hardgate).toContain('src/components/navigation/DynamicBottomBar.jsx');
    expect(hardgate).toContain('src/config/mobileNavigation.js');
    expect(hardgate).toContain('src/config/mobileRouteActions.js');
  });

  it('lets menu records scroll behind pinned translucent chrome with measured resting clearance', () => {
    const menu = mobileMenuSource();
    const css = fs.readFileSync('src/app/mobileShell.css', 'utf8');
    expect(menu).toContain('data-menu-scrollport className="absolute inset-0');
    expect(menu).toContain('data-menu-pinned="top" className="absolute');
    expect(menu).toContain('data-menu-pinned="bottom" className="absolute');
    expect(menu).toContain('resize?.observe(header)');
    expect(menu).toContain('resize?.observe(footer)');
    expect(css).toContain('padding-block-start: var(--menu-header-clearance, 120px)');
    expect(css).toContain('padding-block-end: calc(var(--menu-footer-clearance, 126px) + 16px)');
    expect(css).toContain('[data-menu-pinned]::before');
    expect(css).toContain('backdrop-filter: blur(4px)');
    expect(css).toContain('--menu-glass-tint: hsl(var(--background) / .48)');
    expect(css).toContain('background: linear-gradient(to bottom, var(--menu-glass-tint), var(--menu-glass-tint) 28%, transparent 100%)');
    expect(css).toContain('calc(100% - 42px), transparent');
    expect(css).toContain('prefers-reduced-transparency: reduce');
  });

  it('keeps Today and Requests route actions from duplicating global FABs', () => {
    const fab = fs.readFileSync('src/components/navigation/ContextAwareFAB.jsx', 'utf8');
    const bottomBar = bottomBarSource();
    const routeOwnership = routeActionOwnershipSource();

    expect(routeOwnership).toContain("pathname === '/'");
    expect(routeOwnership).toContain("'/emergencies'");
    expect(fab).toContain('const routeOwnsAction = routeOwnsShellAction(location.pathname)');
    expect(fab).toContain('const hideFab = Boolean(pageShellConfig?.hideFab) || routeOwnsAction');
    expect(fab).toContain('if (usesCompactNavigation || isContextPanelOpen || hideFab) return null;');

    expect(bottomBar).toContain('const routeOwnsAction = routeOwnsShellAction(location.pathname);');
    expect(bottomBar).toContain('phoneRouteActionRequested');
    // Route-owned actions may open a locally hosted modal (routeModal) — the config
    // is resolved first, then wrapped when it declares `modal` (Today-home FAB parity).
    expect(bottomBar).toContain('const routeOwnedActionConfig = getRouteOwnedMobileAction(location.pathname, profile, pageAction, can);');
    expect(bottomBar).toContain('compact={usesCompactNavigation}');
    expect(bottomBar).toContain("if (pathname.startsWith('/emergencies') && canReach('/emergencies'))");
    expect(bottomBar).toContain("label: 'New request'");
    expect(bottomBar).toContain("action: dispatchWindowEvent('openEmergencyModal')");
    expect(bottomBar).toContain("if (pathname === '/')");
    expect(bottomBar).toContain('pageActionMatchesRoute(pageAction, pathname)');
  });

  it('keeps global support actions command-only until the route owns support data', () => {
    const fab = fs.readFileSync('src/components/navigation/ContextAwareFAB.jsx', 'utf8');
    const bottomBar = bottomBarSource();
    const supportHook = supportHookSource();

    expect(supportHook).toContain('autoFetch = true');
    expect(supportHook).toContain('autoSubscribe = true');
    expect(supportHook).toContain('quiet = false');
    expect(supportHook).toContain('const [loading, setLoading] = useState(Boolean(autoFetch));');
    expect(supportHook).toContain('if (!autoFetch) {');
    expect(supportHook).toContain('if (!autoSubscribe) return undefined;');
    expect(supportHook).toContain('quiet: Boolean(quiet || filter?.quiet)');

    expect(fab).toContain('useSupportTickets({ autoFetch: false, autoSubscribe: false, quiet: true })');
    expect(bottomBar).not.toContain('useSupportTickets(');
    expect(bottomBar).toContain("dispatchWindowEvent('openSupportTicketModal')");
    expect(fab).not.toContain('useSupportTickets()');
    expect(bottomBar).not.toContain('useSupportTickets()');
  });
});
