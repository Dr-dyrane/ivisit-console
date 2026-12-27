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
