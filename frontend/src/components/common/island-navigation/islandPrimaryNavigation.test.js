import {getAccessibleNav} from '../../../config/navigation';
import {projectIslandNavigation} from './islandNavigationModel';
import {resolveSidebarPreference} from '../../../contexts/LayoutContext';

describe('primary destinations and layout',()=>{
  test('only the approved roles receive their existing care paths in the primary rail',()=>{
    const nav=getAccessibleNav({role:'org_admin'});
    const shown=projectIslandNavigation(nav);
    expect(shown.main.map(i=>i.label)).toEqual(['Today','Hospitals','Requests','Live Map','Stats','Roster']);
    expect(shown.more.map(i=>i.label)).toEqual(expect.arrayContaining(['Visits','Ambulances']));
    expect(shown.more.some(i=>shown.main.some(main=>main.path===i.path))).toBe(false);
    expect(nav.ops.items.some(i=>i.path==='/hospitals')).toBe(true);
  });
  test('sponsor and viewer are quiet; dispatcher is not given hospital actions',()=>{
    const intro=role=>projectIslandNavigation(getAccessibleNav({role})).main.map(i=>i.label);
    expect(intro('sponsor')).toEqual(['Today','Stats']);
    expect(intro('viewer')).toEqual(['Today']);
    expect(intro('dispatcher')).toContain('Requests');
    expect(intro('dispatcher')).not.toContain('Hospitals');
  });
  test('labels retain the existing smart default without discarding saved layout preferences',()=>{
    expect(resolveSidebarPreference(null)).toBe('smart');
    expect(resolveSidebarPreference('garbage')).toBe('smart');
    expect(resolveSidebarPreference('smart')).toBe('smart');
    expect(resolveSidebarPreference('collapsed')).toBe('collapsed');
  });
});
