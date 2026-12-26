import fs from 'fs';
import { SHEET_MATERIAL, FOCUSED_SHEET_MATERIAL, MOBILE_SHEET_MATERIAL, MOBILE_FOCUSED_SHEET_MATERIAL } from '../mobile/canon/constants';
const source = path => fs.readFileSync(`src/components/${path}`, 'utf8');
it('keeps one material vocabulary across modal, directory, rail, context, filter and notifications', () => {
  expect(MOBILE_SHEET_MATERIAL).toBe(SHEET_MATERIAL);
  expect(MOBILE_FOCUSED_SHEET_MATERIAL).toBe(FOCUSED_SHEET_MATERIAL);
  expect(source('ui/ModalShell.jsx')).toContain('focusedMaterial ? MOBILE_FOCUSED_SHEET_MATERIAL : MOBILE_SHEET_MATERIAL');
  expect(source('ui/ModalShell.jsx')).not.toContain('bg-card/90 backdrop-blur-2xl');
  expect(source('console/ActivitySheet.jsx')).toContain('rounded-t-sheet ${SHEET_MATERIAL}');
  expect(source('console/WorkspaceStage.jsx')).toContain('rounded-sheet ${SHEET_MATERIAL}');
  expect(source('navigation/ResponsiveSidebar.jsx')).toContain('MOBILE_SHEET_MATERIAL');
  expect(source('navigation/SmartHeader.jsx')).toContain('MOBILE_SHEET_MATERIAL');
  expect(source('common/FilterSheet.jsx')).toContain('${FOCUSED_SHEET_MATERIAL} px-2');
  expect(source('common/notification-center/NotificationCenterView.jsx')).toContain('rounded-card ${FOCUSED_SHEET_MATERIAL}');
});
