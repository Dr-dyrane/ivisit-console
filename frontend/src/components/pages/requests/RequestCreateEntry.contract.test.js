import fs from 'fs';
const read = path => fs.readFileSync('src/components/' + path, 'utf8');

describe('Requests create entry and pickup canon', () => {
  test('authorized create moves into search row before filter on compact and desktop', () => {
    const page = read('pages/EmergencyRequestsPage.jsx');
    expect(page).toContain('const canCreate = currentUser.isAdmin() || currentUser.isOrgAdmin();');
    expect(page).toContain('canCreate ? (');
    expect(page).toContain('aria-label="Create new request"');
    expect(page.match(/createAction=\{createAction\}/g)).toHaveLength(2);
    expect(page).not.toContain('headerActions, null');
    expect(read('mobile/MobileEmergency.jsx')).toContain('createAction={createAction}');
    expect(read('mobile/requests/MobileEmergencyList.jsx')).toContain('scopeControl={createAction}');
    const search = read('mobile/canon/SearchRow.jsx');
    expect(search.indexOf('{scopeControl}')).toBeLessThan(search.indexOf('{onOpenFilters && ('));
    expect(read('pages/requests/RequestsDesktopWorkspace.jsx')).toContain('createAction={createAction}');
    expect(read('pages/requests/RequestsDesktopList.jsx')).toContain('preFilterSlot={createAction}');
    expect(read('pages/requests/useEmergencyRequestsController.js')).toContain('if (!currentUser.isAdmin() && !currentUser.isOrgAdmin()) return;');
    expect(read('pages/requests/useEmergencyRequestsChrome.js')).toContain("window.addEventListener('openEmergencyModal'");
  });
  test('pickup coordinates are derived through map or device, not raw entry or review output', () => {
    const fields = read('modals/emergency-request/EmergencyRequestFields.jsx');
    expect(fields).not.toMatch(/name="(?:latitude|longitude)"/);
    expect(fields).toContain('<RequestLocationField controller={controller} />');
    expect(fields).toContain('Confirm pickup location');
    const location = read('modals/emergency-request/RequestLocationField.jsx');
    expect(location).toContain('navigator.geolocation.getCurrentPosition');
    expect(location).toContain('place.location.lat(), place.location.lng()');
    expect(location).toContain('location: address, latitude: lat, longitude: lng');
    expect(location).toContain('setPickupNeedsConfirmation(true)');
    expect(location).not.toContain('coordinates manually');
    const view = read('modals/emergency-request/EmergencyRequestModalView.jsx');
    expect(view).toContain('Map location selected');
    expect(view).not.toContain("coordinates.latitude + ', '");
  });
});
