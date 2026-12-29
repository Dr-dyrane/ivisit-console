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
  expect(last('poi.business','all')).toBe('off');
  expect(styles.some(rule=>rule.featureType==='administrative.country'&&rule.elementType==='geometry.stroke'&&rule.stylers.some(styler=>styler.visibility==='on'))).toBe(true);
  expect(last('transit.station.airport','labels.text')).toBe('on');
  expect(last('poi.medical','labels.text')).toBe('on');
  expect(getColor(styles, 'road.local', 'geometry.stroke')).toBe(PROVIDER_MAP_PALETTE[theme].localStroke);
  expect(last('administrative','geometry.stroke')).toBe('off');
  expect(last('road','labels.icon')).toBe('off');
  expect(styles.find(rule=>rule.featureType==='road'&&rule.elementType==='labels.text.fill')).toBeTruthy();
});

test('neutral light and dark match the approved cartographic palette', () => {
  const keys = ['base', 'roadLocal', 'roadArterial', 'roadHighway', 'water', 'park', 'building', 'roadLabel', 'label'];
  expect(keys.map(key => PROVIDER_MAP_PALETTE.light[key])).toEqual(['#F6F6F6','#FFFFFF','#FFFFFF','#E8E8E8','#D4E4F7','#E6EFE8','#EFEFEF','#6B6B6B','#545454']);
  expect(keys.map(key => PROVIDER_MAP_PALETTE.dark[key])).toEqual(['#141414','#242424','#2E2E2E','#383838','#1B2836','#19241C','#1C1C1C','#8A8A8A','#A0A0A0']);
  for (const styles of Object.values(PROVIDER_MAP_STYLES)) expect(JSON.stringify(styles).length).toBeLessThan(4000);
});
