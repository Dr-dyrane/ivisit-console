import fs from 'fs';
import path from 'path';
import {keyboardInset} from './useShellKeyboardViewport';
import {resolveCompactChromeHidden} from '../contexts/LayoutContext';

const read=file=>fs.readFileSync(path.join(process.cwd(),file),'utf8');
test('compact scrolling reveals navigation when reversing direction rather than requiring a return to top',()=>{
 expect(resolveCompactChromeHidden(300,250,false)).toBe(true);
 expect(resolveCompactChromeHidden(275,300,true)).toBe(false);
 expect(resolveCompactChromeHidden(278,275,false)).toBe(false);
 expect(resolveCompactChromeHidden(0,275,true)).toBe(false);
});
test('keyboard overlap is applied only while editing and not during pinch zoom',()=>{
 expect(keyboardInset({height:500,offsetTop:20,scale:1},800,true)).toBe(280);
 expect(keyboardInset({height:500,offsetTop:20,scale:2},800,true)).toBe(0);
 expect(keyboardInset({height:500,offsetTop:20,scale:1},800,false)).toBe(0);
});
test('one edge-to-edge scrollport with overlay chrome, central clearance and zoom support',()=>{
 const shell=read('src/app/AppShell.jsx'),css=read('src/app/mobileShell.css'),header=read('src/components/navigation/SmartHeader.jsx'),dock=read('src/components/navigation/DynamicBottomBar.jsx');
 expect(shell).toContain('data-compact-scrollport');expect(shell).toContain('data-compact-scroll-content');expect(shell).toContain("location.pathname==='/map'");
 expect(css).toContain('padding-block: var(--shell-top-clearance) var(--shell-bottom-clearance)');expect(css).toContain('background: transparent');expect(css).toContain('[data-compact-header]::before');expect(css).toContain('--shell-keyboard-inset');
 expect(header).toContain('data-compact-header');expect(dock).toContain('data-compact-dock-content');expect(read('public/index.html')).not.toMatch(/user-scalable=0|maximum-scale=1/);
 expect(header).toContain('h-[44px] w-[44px]');expect(css).toContain('min-width: 44px');expect(css).toContain('min-height: 56px');expect(css).toContain('width: 52px; height: 52px');expect(dock).toContain('<PhoneDock');expect(read('src/components/navigation/PhoneDock.jsx')).toContain('data-dock-indicator');
 expect(read('src/components/ui/ModalShell.jsx')).toContain('MOBILE_SHEET_SCRIM');
 // Approved Atlas sheet is opaque, with a dim backdrop rather than a blurred second surface.
 const constants=read('src/components/mobile/canon/constants.js');
 expect(constants).toContain('export const MOBILE_SHEET_SCRIM = "bg-black/[0.28] backdrop-blur-none dark:bg-black/[0.28]"');
 expect(constants).toContain('export const SHEET_MATERIAL = "bg-background console-sheet-canvas backdrop-blur-none shadow-none"');
});

test('compact glass stays edge-to-edge while the account and search controls use the safe-area plus page gutter',()=>{
 const css=read('src/app/mobileShell.css'),header=read('src/components/navigation/SmartHeader.jsx');
 expect(header).toContain('data-compact-header-content');
 expect(css).toContain('padding-inline: 0 !important');
 expect(css).toContain('padding-inline-start: calc(16px + var(--safe-left, 0px))');
 expect(css).toContain('padding-inline-end: calc(16px + var(--safe-right, 0px))');
});

test('phone and tablet use the same role-aware icon-only dock identities',()=>{
 const dock=read('src/components/navigation/DynamicBottomBar.jsx'),shared=read('src/components/navigation/PhoneDock.jsx');
 expect(dock).toContain('<PhoneDock');
 expect(dock).toContain('tablet={!isPhone}');
 expect(dock).not.toContain('<DynamicBottomAction');
 expect(shared).toContain('navigationIdentity(item.path).icon');
 expect(shared).toContain('hasDockGlyph(item.id)?<DockGlyph id={item.id}/>');
 expect(shared).toContain("path:'/search'");
 expect(shared).toContain("path:'/notifications'");
 expect(shared).not.toContain('compact-dock-label');
 expect(shared).toContain('side={vertical?"right":"top"}');
 expect(shared).toContain('<TooltipContent side={side} sideOffset={10}>');
 expect(shared).not.toContain('title={vertical?undefined:item.label}');
});

test('compact stack routes hide the dock and do not reserve its clearance',()=>{
 const dock=read('src/components/navigation/DynamicBottomBar.jsx');
 expect(dock).toContain('const showDock=isStablePhoneRoot(location.pathname,profile?.role,profile?.provider_type,allowed)');
 expect(dock).not.toContain('!isPhone||isStablePhoneRoot');
 expect(read('src/app/AppShell.jsx')).toContain('data-compact-stack={compactStack?true:undefined}');
 expect(read('src/app/mobileShell.css')).toContain('[data-compact-stack="true"] { --shell-bottom-clearance: calc(16px + var(--safe-bottom, 0px)); }');
});

test('tablet dock adapts size but shares the same material and centered position',()=>{
 const css=read('src/app/mobileShell.css'),dock=read('src/components/navigation/DynamicBottomBar.jsx'),shared=read('src/components/navigation/PhoneDock.jsx');
 expect(dock).toContain('justify-center');
 expect(shared).toContain('compact-dock-island chrome-glass phone-five-dock');
 expect(css).toContain('.tablet-five-dock');
 expect(css).toContain('.phone-five-dock');
});

test('dock palette uses quiet patient-app gray and brand rather than copper or black',()=>{
 const css=read('src/app/mobileShell.css'),dock=read('src/components/navigation/DynamicBottomBar.jsx');
 const palette=css.split('.compact-dock-tab {')[1];
 expect(palette).toContain('color: hsl(var(--muted-foreground))');
 expect(palette).toContain('color: hsl(var(--primary))');
 expect(palette).toContain('hsl(var(--secondary)) 52%, hsl(var(--foreground))');
 expect(palette).not.toContain('var(--spark-ink)');
 expect(dock).not.toContain('rgb(56 189 248)');
});

 test('Today canvas is a stationary shell sibling, independent of content expansion',()=>{
 const shell=read('src/app/AppShell.jsx'),today=read('src/components/mobile/MobileToday.jsx'),atlas=read('src/app/TodayCanvas.jsx'),css=read('src/app/mobileShell.css');
 expect(shell.indexOf('<MobileTodayAtlasLayer today={todayCanvas} />')).toBeLessThan(shell.indexOf('<main'));
 expect(shell).toContain("!hideNav&&location.pathname==='/'");
 expect(today).not.toContain('<MobileTodayAtlasLayer />');
 expect(atlas).toContain('data-today-canvas');
 expect(atlas).toContain('data-console-canvas');
 expect(shell).toContain('!hideNav && <MobileTodayAtlasLayer today={todayCanvas} />');
 expect(shell).toContain('!hideNav ? "bg-transparent"');
 expect(atlas).not.toContain('backgroundSize:');
 expect(atlas).toContain("background: 'var(--canvas-wash-image)'");
 expect(atlas).not.toMatch(/todayAtmosphere|today-atmosphere-wash|radial-gradient|linear-gradient/);
 expect(atlas).not.toMatch(/background:\s*today\s*\?/);
 expect(require('node:fs').existsSync('src/app/todayAtmosphere.css')).toBe(false);
 const theme=read('src/index.css');
 expect(theme.match(/--canvas-wash-image:/g)).toHaveLength(2);
 expect(theme.match(/--canvas-ground-image:/g)).toHaveLength(2);
 expect(read('src/index.css')).toContain('[data-shared-canvas] .console-atlas-ground');
 expect(css).toContain('[data-today-foreground] { background: transparent; }');
 });

test('compact card lanes are capped independently of the viewport canvas',()=>{
 const css=read('src/app/mobileShell.css');
 expect(css).toContain('--compact-content-max: 40rem');
 expect(css).toContain('[data-hospital-content-frame],\n[data-request-content-frame],');
 expect(css).toContain('[data-today-content-frame]');
 expect(css).toContain('max-width: var(--compact-content-max); margin-inline: auto');
 expect(css).toContain('max-width: 1180px; padding: 0;');
});

test('tablet Today centers the complete short foreground and grows without clipping',()=>{
 const css=read('src/app/mobileShell.css');
 expect(css).toContain('[data-tablet-shell] [data-mobile-page-content]:has(> [data-today-content-frame])');
 expect(css).toContain('flex: none; width: 100%; margin-block: auto');
});

test('tablet utilities share the readable content lane and the compact Copilot sheet is bounded',()=>{
 const css=read('src/app/mobileShell.css');
 const utility=read('src/components/navigation/MobileUtilityPages.jsx');
 expect(utility).toContain('data-utility-page="search"');
 expect(utility).toContain('data-utility-page="notifications"');
 expect(css).toContain('[data-app-shell] [data-utility-page]');
 expect(css).toContain('body:has([data-tablet-shell]) [data-modal-shell]:has([data-copilot-mobile-body])');
});

test('desktop Hospital stage fits the usable viewport and constrains detail scrolling',()=>{
 const css=read('src/app/mobileShell.css');
 const stage=read('src/components/console/WorkspaceStage.jsx');
 expect(stage).toContain('data-workspace-stage={activePath === "/hospitals"');
 expect(css).toContain('--hospital-stage-height: calc(100dvh - 5rem');
 expect(css).toContain(':is([data-workspace-stage="hospitals"],[data-workspace-stage="requests"],[data-workspace-stage="pricing"],[data-workspace-stage="ambulances"],[data-workspace-stage="staff"],[data-workspace-stage="visits"],[data-workspace-stage="approvals"]) [data-console-surface="rail"]');
 expect(css).toContain('[data-detail-rail-body]:has([data-desktop-hospital-workflow])');
});

test('phone filter rails bleed to the safe edges without wrapping or changing touch selection',()=>{
 const css=read('src/app/mobileShell.css'),strip=read('src/components/mobile/MobileKPIStrip.jsx'),cooldown=read('src/components/mobile/useScrollCooldown.js');
 expect(css).toContain('--compact-canvas-gutter: 12px');
 expect(css).toContain('[data-kpi-strip][data-kpi-wrap="false"] [data-kpi-scroll-rail]');
 expect(css).toContain('[data-kpi-strip], [data-kpi-scroll-rail] { padding-inline: 0; }');
 expect(css).toContain('[data-kpi-scroll-rail] { scroll-padding-inline-start: 0; }');
 expect(strip).not.toContain('w-full px-4 py-3 shadow-none');
 expect(css).not.toContain('padding-inline-start: var(--compact-canvas-gutter)');
 expect(css).toContain('@media (hover: hover) and (pointer: fine)');
 expect(strip).toContain('event.detail !== 0 && isScrollCooldownActive()');
 expect(cooldown).toContain('isScrollCooldownActive: () => scrollTimerRef.current !== null');
 expect(read('src/components/mobile/MobileHospitals.jsx')).toContain('wrap={false}');
});


test('split tablet hospital uses one outer gutter and matching pane gap, without double padding',()=>{
 const css=read('src/app/mobileShell.css');
 const split='.tablet-hospital-layout[data-tablet-hospital-layout="split"]:not([data-tablet-detail-collapsed])';
 expect(css).toContain(split+' {\n  --tablet-hospital-gutter: clamp(12px, calc(10vw - 78px), 26px);\n  gap: var(--tablet-hospital-gutter);\n  padding-inline: var(--tablet-hospital-gutter);');
 expect(css).toContain(split+' [data-hospital-content-frame] > [data-mobile-canvas-gutter]');
 expect(css).toContain(split+' [data-tablet-hospital-footer] {\n  padding-inline: 0;');
});

test('split tablet and desktop hospital photo controls compensate for the hero bleed',()=>{
 const css=read('src/app/mobileShell.css');
 expect(css).toContain('.tablet-hospital-layout[data-tablet-hospital-layout="split"]:not([data-tablet-detail-collapsed])\n  [data-workflow-artwork-layer] [data-photo-phase],');
 expect(css).toContain('[data-desktop-hospital-workflow]\n  [data-workflow-artwork-layer] [data-photo-phase]');
 expect(css).toContain('[data-workflow-artwork-layer] [data-photo-phase] {\n  inset-inline-end: calc(1.25rem + 1.5rem);');
});

test('vertical and horizontal dock share the supplied material token',()=>{
 const css=read('src/app/mobileShell.css');
 expect(css).toContain('.phone-five-dock:not(.desktop-vertical-dock)');
 expect(css).toContain('.desktop-vertical-dock {\n  background: var(--ds-surface-dock);');
});

test('hospital, requests, pricing and ambulances share the compact lane gutter and single-row KPI rail at every breakpoint',()=>{
 const css=read('src/app/mobileShell.css');
 expect(css).toContain('[data-app-shell] [data-mobile-canvas-gutter] { padding-inline: var(--compact-canvas-gutter); }');
 expect(css).toContain('[data-kpi-strip], [data-kpi-scroll-rail] { padding-inline: 0; }');
 expect(css).toContain('[data-hospital-content-frame],\n[data-request-content-frame],');
 for (const file of ['src/components/mobile/MobileHospitals.jsx','src/components/mobile/requests/MobileEmergencyList.jsx','src/components/pages/hospitals/HospitalsDesktopWorkspace.jsx','src/components/pages/requests/RequestsDesktopWorkspace.jsx','src/components/mobile/MobilePricing.jsx','src/components/pages/pricing/PricingDesktopWorkspace.jsx','src/components/mobile/MobileAmbulances.jsx','src/components/pages/ambulances/AmbulancesDesktopWorkspace.jsx']) {
   expect(read(file)).toContain('wrap={false}');
 }
 expect(css).toContain(':is([data-workspace-stage="hospitals"],[data-workspace-stage="requests"],[data-workspace-stage="pricing"],[data-workspace-stage="ambulances"],[data-workspace-stage="staff"],[data-workspace-stage="visits"],[data-workspace-stage="approvals"]) [data-signal-panel="compact"],\n:is([data-workspace-stage="hospitals"],[data-workspace-stage="requests"],[data-workspace-stage="pricing"],[data-workspace-stage="ambulances"],[data-workspace-stage="staff"],[data-workspace-stage="visits"],[data-workspace-stage="approvals"]) [data-kpi-strip] {\n  padding-inline: 0;');
});
