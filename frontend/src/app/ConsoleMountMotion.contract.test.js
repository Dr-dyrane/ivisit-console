import fs from 'fs';
import path from 'path';

const source = (name) => fs.readFileSync(path.join(process.cwd(), 'src', name), 'utf8');

describe('console data loading motion contract', () => {
  test('persistent shell uses final geometry directly and never projects route size', () => {
    const shell = source('app/AppShell.jsx');
    expect(shell).toContain('data-shell-content');
    expect(shell).not.toMatch(/<motion\.|\blayout\s*\n|animate=\{|transition-all/);
    expect(shell).toContain('paddingLeft: hideNav || usesCompactNavigation ? 0 : sidebarWidth + (isBleedPage ? 20 : 48)');
    expect(shell).toContain('paddingRight: (hideNav || usesCompactNavigation || isBleedPage) ? 0 : 48');
    const config = source('contexts/LayoutContext.jsx').split('export const usePageShell')[1];
    expect(config).toContain('useLayoutEffect(() => {');
  });

  test('data rows stay put while press and purposeful sheet motion remain', () => {
    expect(source('components/mobile/canon/GroupedList.jsx')).toContain('layoutMotion = false');
    expect(source('components/console/ActivitySheet.jsx')).toContain('layout={false}');
    expect(source('components/mobile/MobilePageShell.jsx')).toContain('animatePageLoad = false');
    expect(source('components/mobile/canon/Tap.jsx')).toContain('whileTap={reduceMotion ? undefined : mobileMotion.press.card}');
    const modal = source('components/ui/ModalShell.jsx');
    expect(modal).toContain('useReducedMotion');
    expect(modal).toContain('<motion.div');
  });

  test('reachable legacy Home grid and its data cards do not stage or stretch on mount', () => {
    for (const file of ['LegacyBentoGrid', 'LegacyBentoLoadingView', 'LegacyBentoCards', 'LegacyBentoOperationsCards', 'LegacyBentoRoleCards']) {
      const body = source('components/pages/bento/' + file + '.jsx');
      expect(body).not.toMatch(/\blayout\s*(?:\n|className)|initial=\{\{\s*opacity:\s*0/);
    }
  });
});
