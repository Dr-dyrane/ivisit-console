import {validateStyleMin} from '@maplibre/maplibre-gl-style-spec';
import {buildProviderVectorStyle,OSM_VECTOR_SOURCE} from './providerVectorStyle';
import {PROVIDER_MAP_PALETTE} from '../../../constants/appMapStyles';

test.each(['light','dark'])('Shortbread %s style is valid and uses intentional vector hierarchy',theme=>{
  const style=buildProviderVectorStyle(theme);
  const errors=validateStyleMin(style);
  expect(errors.map(error=>error.message)).toEqual([]);
  expect(style.sources[OSM_VECTOR_SOURCE].url).toBe('https://vector.openstreetmap.org/shortbread_v1/tilejson.json');
  expect(style.sources[OSM_VECTOR_SOURCE].attribution).toContain('OpenStreetMap');
  expect(style.layers.find(layer=>layer.id==='land-background').paint['background-color']).toBe(PROVIDER_MAP_PALETTE[theme].base);
  expect(style.layers.find(layer=>layer.id==='water').paint['fill-color']).toBe(PROVIDER_MAP_PALETTE[theme].water);
  const symbols=style.layers.filter(layer=>layer.type==='symbol');
  expect(symbols.map(layer=>layer.id)).toEqual(['major-place-labels','suburb-labels','arterial-road-labels','local-road-labels']);
  expect(symbols.every(layer=>layer.layout['text-allow-overlap']===false)).toBe(true);
  expect(style.layers.find(layer=>layer.id==='local-road-labels').minzoom).toBeGreaterThan(style.layers.find(layer=>layer.id==='arterial-road-labels').minzoom);
});
