import { APP_MAP_STYLES, PROVIDER_MAP_STYLES, PROVIDER_MAP_PALETTE } from './appMapStyles';

const getColor = (styles, feature, element) =>
  styles.find(rule => rule.featureType === feature && rule.elementType === element)
    ?.stylers.find(styler => styler.color)?.color;

describe('provider cartography', () => {
  test.each(['light', 'dark'])('uses the founder map geographic palette in %s without changing the patient donor', theme => {
    const styles = PROVIDER_MAP_STYLES[theme];
    const palette = PROVIDER_MAP_PALETTE[theme];
    expect(getColor(styles, 'water', 'geometry')).toBe(palette.water);
    expect(getColor(styles, 'poi.park', 'geometry')).toBe(palette.park);
    expect(getColor(styles, 'landscape.man_made', 'geometry.fill')).toBe(palette.building);
    expect(getColor(styles, 'road.local', 'geometry.fill')).toBe(palette.roadLocal);
    expect(getColor(styles, 'road.arterial', 'geometry.fill')).toBe(palette.roadArterial);
    expect(getColor(styles, 'road', 'labels.text.fill')).toBe(palette.roadLabel);
    expect(APP_MAP_STYLES[theme]).not.toEqual(styles);
  });
});

test.each(['light', 'dark'])('provider %s suppresses decorative map noise while keeping medical and street labels', theme => {
  const styles = PROVIDER_MAP_STYLES[theme];
  const last = (feature, element) => styles.filter(rule => rule.featureType === feature && rule.elementType === element).at(-1)?.stylers.at(-1)?.visibility;
  expect(last('poi','labels')).toBe('off');
  expect(last('poi.medical','labels.text')).toBe('on');
  expect(last('road.local','geometry.stroke')).toBe('off');
  expect(last('administrative','geometry.stroke')).toBe('off');
  expect(last('road','labels.icon')).toBe('off');
  expect(styles.find(rule=>rule.featureType==='road'&&rule.elementType==='labels.text.fill')).toBeTruthy();
});
