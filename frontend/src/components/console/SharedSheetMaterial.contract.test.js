import fs from 'fs';
import { SHEET_MATERIAL, FOCUSED_SHEET_MATERIAL, MOBILE_SHEET_MATERIAL, MOBILE_FOCUSED_SHEET_MATERIAL } from '../mobile/canon/constants';
const source = path => fs.readFileSync(`src/components/${path}`, 'utf8');
it('keeps one material vocabulary across modal, directory, rail, context, filter and notifications', () => {
  expect(MOBILE_SHEET_MATERIAL).toBe(SHEET_MATERIAL);
  expect(SHEET_MATERIAL).toContain("console-sheet-canvas");
  expect(FOCUSED_SHEET_MATERIAL).toBe(SHEET_MATERIAL);
  expect(SHEET_MATERIAL).not.toMatch(/bg-background\//);
  expect(MOBILE_FOCUSED_SHEET_MATERIAL).toBe(FOCUSED_SHEET_MATERIAL);
  expect(source('ui/ModalShell.jsx')).toContain('focusedMaterial ? MOBILE_FOCUSED_SHEET_MATERIAL : MOBILE_SHEET_MATERIAL');
  expect(source('ui/ModalShell.jsx')).not.toContain('bg-card/90 backdrop-blur-2xl');
  expect(source('console/ActivitySheet.jsx')).toContain('rounded-t-sheet ${SHEET_MATERIAL}');
  expect(source('console/WorkspaceStage.jsx')).toContain('rounded-sheet ${SHEET_MATERIAL}');
  expect(source('navigation/ResponsiveSidebar.jsx')).toContain('MOBILE_SHEET_MATERIAL');
  // Header delegates the material surface to the shared account menu.
  expect(source('navigation/SmartHeader.jsx')).toContain('<ConsoleMenuSheet open={menuOpen} onOpenChange={setMenuOpen}');
  expect(source('navigation/ConsoleMenuSheet.jsx')).toContain('${SHARED_MENU_SHEET_WIDTH} p-0 ${MOBILE_SHEET_MATERIAL} rounded-r-sheet overflow-hidden');
  expect(source('common/FilterSheet.jsx')).toContain('${FOCUSED_SHEET_MATERIAL} px-2');
  expect(source('common/notification-center/NotificationCenterView.jsx')).toContain('rounded-card ${FOCUSED_SHEET_MATERIAL}');
});

it('keeps picker record groups distinct from editable field groups', () => {
  const pricing = source('pages/pricing/FacilityPricingWorkflow.jsx');
  expect(pricing).toMatch(/<WorkflowGroup family="record" iconRows>\s*\{rows\.map\(row => <WorkflowRow key=\{row.id\}/);
  expect(pricing).toContain('disabled={!result} onClick={() => setFacilityId(row.id)}');
  expect(source('pages/pricing/FacilityPriceEditor.jsx')).toContain('<WorkflowGroup family="record" iconRows>{availableNewPrices(snapshot).map');
  expect(source('pages/hospitals/HospitalCreateSheet.jsx')).toContain('<WorkflowGroup family="record" iconRows>{search.rows.map');
  expect(source('pages/hospitals/HospitalLocationEditor.jsx')).toContain('<WorkflowGroup family="record" iconRows>{results.map');
  expect(source('pages/ambulances/HospitalFleetWorkspace.jsx')).toContain('<WorkflowGroup family="record" iconRows>{units.map');
  const retirement = source('pages/hospitals/HospitalRetirementLiveReview.jsx');
  expect(retirement).toContain('<OverviewGroup surface="page" label="Retirement requests"');
  expect(retirement).toContain('<MobileListRow');
  expect(retirement).not.toContain('<WorkflowGroup family="record">{queue.items.map');
});

it('routes prominent headings through one shared display token regardless of signal layout', () => {
  const panel = source('console/SignalPanel.jsx');
  const css = fs.readFileSync('src/index.css', 'utf8');
  expect(panel).toContain('console-display-heading');
  expect(panel).toContain('className={DESKTOP_DISPLAY_HEADLINE}');
  expect(source('mobile/canon/MobileHero.jsx')).toContain('prominent ? COMPACT_DISPLAY_HEADLINE');
  expect(source('mobile/MobilePricing.jsx')).toMatch(/<DirectoryDisclosure headline=\{showLoading\?'Loading pricing':signal.headline\}/);
  expect(source('console/DirectoryDisclosure.jsx')).toContain('hospital-expressive-heading ${COMPACT_DISPLAY_HEADLINE}');
  expect(css).toContain('.console-display-heading {\n  font-size: clamp(1.875rem, 9.74vw, var(--ds-text-display));');
  expect(css).toContain('font-weight: var(--ds-weight-bold);');
});
