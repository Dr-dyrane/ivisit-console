import { getStoredLocationLabel } from './useReadableLocation';
test('treats only readable stored addresses as labels', () => {
  expect(getStoredLocationLabel('12 Marina Rd, Lagos')).toBe('12 Marina Rd, Lagos');
  for (const raw of ['6.5244, 3.3792','POINT(3.3792 6.5244)','GPS Coordinates','Location shared','0101000020E6100000','']) {
    expect(getStoredLocationLabel(raw)).toBeNull();
  }
});
