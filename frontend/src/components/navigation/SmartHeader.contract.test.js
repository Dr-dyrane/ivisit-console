import fs from 'fs';

describe('SmartHeader shell chrome contract', () => {
  const source = () => fs.readFileSync('src/components/navigation/SmartHeader.jsx', 'utf8');
  const hardgateSource = () => fs.readFileSync('scripts/check-ui-surface-hardgate.js', 'utf8');

  it('keeps the mobile account sheet as the canonical menu trigger', () => {
    const header = source();

    expect(header).toContain('data-modal-chrome="true"');
    expect(header).toContain("window.addEventListener('closeMobileMenu', handleClose)");
    expect(header).toContain("window.addEventListener('openMobileMenu', handleOpen)");
    expect(header).toContain('aria-label="Open account menu"');
    expect(header).toContain('aria-expanded={menuOpen}');
    expect(header).toContain('aria-haspopup="dialog"');
    const sharedMenu=fs.readFileSync('src/components/navigation/ConsoleMenuSheet.jsx','utf8');
    const map=fs.readFileSync('src/app/StandaloneMapScreen.jsx','utf8');
    expect(header).toContain('<ConsoleMenuSheet open={menuOpen} onOpenChange={setMenuOpen}');
    expect(map).toContain('<ConsoleMenuSheet open={!inactive&&menuOpen} onOpenChange={setMenuOpen} trigger={');
    expect(map).not.toContain('DropdownMenu');
    expect(sharedMenu).toContain('<SheetTitle className="sr-only">Navigation</SheetTitle>');
    expect(sharedMenu).toContain('<SheetDescription className="sr-only">');
    expect(sharedMenu).toContain('MobileNavMenu onClose={() => onOpenChange(false)}');
    expect(header).toContain('const { isPhone, isTablet, usesCompactNavigation } = useNavigation();');
    expect(header).toContain('isTablet && !sharedTabletPage && headerConfig.title');
    expect(header).toContain('{headerConfig.title}');
    expect(header).not.toContain("import { Search, Menu");
    expect(header).not.toContain('bottomMenuButton');
  });

  it('opens Quick Actions from one trailing avatar on compact stack pages', () => {
    const header = source();
    expect(header).toContain('const compactStack=usesCompactNavigation&&secondary;');
    expect(header).toContain('{isHome ? accountButton : backButton}');
    expect(header).toContain('{!isHome && accountButton}');
    expect(header).toContain('initialTab={compactStack ? "context" : "menu"}');
    expect(header).not.toContain('aria-label="Ask Ivi"');
  });

  it('keeps shared header actions stateful, quiet, and in the active hardgate', () => {
    const header = source();
    const hardgate = hardgateSource();
    const back = fs.readFileSync("src/components/navigation/PageBackControl.jsx", "utf8");

    expect(header).toContain('const HeaderDivider = () => (');
    expect((header.match(/<HeaderDivider \/>/g) || []).length).toBe(1);
    expect(header).toContain("navigate('/search');");
    expect(header).toContain("!usesCompactNavigation && <PhoneDock");
    expect(header).toContain("vertical onOpenMenu");
    expect(header).not.toContain('<QuickSearch');
    expect(header).not.toContain('<NotificationCenter');
    expect(header).toContain('aria-expanded={isContextPanelOpen}');
    expect(header).toContain('aria-controls="quick-actions-panel"');
    expect(header).toContain("data-state={isContextPanelOpen ? 'open' : 'closed'}");
    expect(header).toContain("'bg-foreground/[0.10] dark:bg-white/[0.12] text-foreground'");
    expect(header).toContain("'surface-control text-muted-foreground hover:text-foreground'");
    expect(header).not.toContain("'bg-primary/20 text-primary shadow-inner'");
    expect(header).toContain('<TooltipProvider delayDuration={300}>');
    expect(header).toContain('<TooltipContent side="bottom">');
    expect(header).toContain('{isContextPanelOpen ? "Close quick actions panel" : "Quick Actions"}');
    expect(back).toContain("if (pathname.startsWith('/emergencies')) return 'Requests';");
    expect(back).toContain("if (pathname.startsWith('/doctors')) return 'Roster';");
    expect(back).toContain("if (pathname.startsWith('/verification')) return 'Approvals';");
    expect(back).not.toContain("if (pathname.startsWith('/verification')) return 'Verification';");
    expect(back).toContain("if (pathname.startsWith('/wallet')) return 'Payments';");
    expect(header).not.toContain('w-px');
    expect(header).not.toContain('h-px');
    expect(header).not.toContain('border-0');
    expect(header).not.toContain('bg-border');
    expect(header).not.toContain('glass-card');
    expect(header).not.toContain('hover-glow');
    expect(hardgate).toContain('src/components/navigation/SmartHeader.jsx');
  });
});

test('account orb keeps shared avatar fallbacks and theme-paired lens material',()=>{
 const header=fs.readFileSync('src/components/navigation/SmartHeader.jsx','utf8');
 const css=fs.readFileSync('src/app/mobileShell.css','utf8');
 const orb=fs.readFileSync('src/components/navigation/AccountOrb.jsx','utf8');
 expect(header).toContain('<AccountOrb profile={profile} user={user} />');
 expect(orb).toContain('header-account-orb relative');
 expect(orb).toContain('hasAvatar ? getAvatarUrl(profile, user) : null');
 expect(orb).toContain('<AvatarImage src={avatarUrl}');
 expect(orb).toContain('<AvatarFallback className="header-account-orb-initial');
 expect(css).toContain('.dark .header-account-orb {');
 expect(css).toContain('radial-gradient(circle at 31% 24%');
 expect(css).toContain('mask-image: radial-gradient(circle at center');
 expect(css).toContain('.header-account-orb-face:has(.header-account-orb-image)::after');
});

test('all responsive headers reuse one leading icon-only back control', () => {
 const header = fs.readFileSync('src/components/navigation/SmartHeader.jsx','utf8');
 const back=fs.readFileSync("src/components/navigation/PageBackControl.jsx","utf8");
 const map=fs.readFileSync("src/app/StandaloneMapScreen.jsx","utf8");
 expect(back.match(/aria-label="Go back"/g)).toHaveLength(1);
 expect(header).toContain("<PageBackControl");
 expect(map).toContain("<PageBackControl");
 expect(map).not.toContain("app-map-back chrome-glass");
 expect(header).toContain('{isHome ? accountButton : backButton}');
 expect(header).toContain('{backButton}');
 expect(header).toContain('data-desktop-back-slot className="absolute left-4 top-2.5 flex items-center"');
 expect(header).toContain('desktopStack?("absolute left-1/2 -translate-x-1/2');
 expect(back).toContain('<PageBackGlyph className="shrink-0"'); expect(back).toContain('data-page-back-glyph="true"'); expect(back).not.toContain('{label}');
 expect(back).toContain("safePrevious ? navigate(-1) : navigate('/')");
 expect(back).toContain("useRouteBackHistory()");
 expect(header).not.toContain("isDesktop?'right-3':'left-3'");
});

// A second entry point must reuse the verified Settings receiver and not become a new auth path.
test('shared left menu exposes the role-gated demo switch beneath More', () => {
  const fs = require('fs');
  const menu = fs.readFileSync('src/components/navigation/MobileNavMenu.jsx', 'utf8');
  const sheet = fs.readFileSync('src/components/navigation/ConsoleMenuSheet.jsx', 'utf8');
  expect(menu.indexOf('Switch to Demo')).toBeGreaterThan(menu.indexOf('More destinations'));
  expect(sheet).toContain('demo.liveEntryAvailable || demo.hostedDemoEnabled ? switchToDemo : undefined');
  expect(sheet).toContain('const demo = useDemoModeSwitch()');
  expect(sheet).toContain('demo.onClick()');
  expect(menu).toContain("demoSwitchActive ? 'Exit Demo' : 'Switch to Demo'");
});
