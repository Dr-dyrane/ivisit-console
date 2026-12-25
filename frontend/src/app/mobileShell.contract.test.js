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
 expect(header).toContain('w-[44px] h-[44px]');expect(css).toContain('min-width: 44px');expect(css).toContain('min-height: 56px');expect(css).toContain('width: 52px; height: 52px');expect(dock).toContain('data-dock-indicator');expect(dock).toContain('compact-dock-label');
 expect(read('src/components/ui/ModalShell.jsx')).toContain('MOBILE_SHEET_SCRIM');
 expect(read('src/components/mobile/canon/constants.js')).toContain('bg-black/[0.28] backdrop-blur-[1px]');
});

test('compact glass stays edge-to-edge while the account and search controls use the safe-area plus page gutter',()=>{
 const css=read('src/app/mobileShell.css'),header=read('src/components/navigation/SmartHeader.jsx');
 expect(header).toContain('data-compact-header-content');
 expect(css).toContain('padding-inline: 0 !important');
 expect(css).toContain('padding-inline-start: calc(16px + var(--safe-left, 0px))');
 expect(css).toContain('padding-inline-end: calc(16px + var(--safe-right, 0px))');
});

test('compact dock uses filled theme-paired glyphs, not outline icons, on all destinations',()=>{
 const glyph=read('src/components/navigation/DockGlyph.jsx'),dock=read('src/components/navigation/DynamicBottomBar.jsx'),css=read('src/app/mobileShell.css');
 expect(dock).toContain('<DockGlyph id={item.id}/>');
 expect(glyph).toContain('fill="currentColor" stroke="none"');
 for(const id of ['today','emergencies','map','statistics','settings','hospitals','ambulances','staff','visits','approvals','payments','insurance','users','organizations','news','support','subscriptions','pricing']) expect(glyph).toContain(id+':');
 expect(css).toContain('width: 24px; height: 24px');
 expect(css).toContain('gap: 1px');
 expect(css).toContain('background: hsl(var(--foreground) / .09)');
});

test('dock has larger flexible proportions, smaller labels and a single real glass material',()=>{
 const css=read('src/app/mobileShell.css'),dock=read('src/components/navigation/DynamicBottomBar.jsx');
 expect(dock).toContain('compact-dock-island chrome-glass"');
 expect(css).toContain('width: calc(var(--dock-slots) * 82px + 8px)');
 expect(css).toContain('font-size: 10px');
 expect(css.split('[data-compact-dock-wash] {')[1]).not.toContain('backdrop-filter:');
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
