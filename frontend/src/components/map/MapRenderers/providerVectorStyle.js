// OSMF Shortbread v1 is a best-effort public vector service (no SLA).
// Only request tiles for the current viewport, never bulk/prefetch/offline.
// https://operations.osmfoundation.org/policies/vector/
// Same palette as our Google basemap; clinical entities are independent
// authorized Leaflet overlays and never sent as vector source data.
import { PROVIDER_MAP_PALETTE } from '../../../constants/appMapStyles';

export const OSM_VECTOR_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
export const OSM_VECTOR_SOURCE = 'ivisit-shortbread';
const inKinds = kinds => ['in', ['get', 'kind'], ['literal', kinds]];
const widthAt = (a,b,c) => ['interpolate',['exponential',1.5],['zoom'],7,a,12,b,17,c];
const roadLine = (id, kinds, color, width, minzoom=5) => ({
  id, type:'line', source:OSM_VECTOR_SOURCE, 'source-layer':'streets', minzoom,
  filter:inKinds(kinds), layout:{'line-cap':'round','line-join':'round'},
  paint:{'line-color':color,'line-width':width},
});
const fill = (id,layer,color,filter,minzoom) => ({
  id,type:'fill',source:OSM_VECTOR_SOURCE,'source-layer':layer,
  ...(filter?{filter}:{}),...(minzoom?{minzoom}:{}),paint:{'fill-color':color},
});

export const buildProviderVectorStyle = theme => {
  const color = PROVIDER_MAP_PALETTE[theme === 'dark' ? 'dark' : 'light'];
  const local=['residential','unclassified','living_street','service','pedestrian'];
  const arterial=['tertiary','secondary','primary'];
  const highways=['trunk','motorway'];
  const name=['coalesce',['get','name'],['get','name_en'],''];
  const label = (id,sourceLayer,kinds,minzoom,textSize,placement='point') => ({
    id,type:'symbol',source:OSM_VECTOR_SOURCE,'source-layer':sourceLayer,minzoom,
    filter:['all',inKinds(kinds),['!=',name,'']],
    layout:{'symbol-placement':placement,'text-field':name,'text-font':['noto_sans_regular'],
      'text-size':textSize,'text-padding':8,'text-allow-overlap':false,
      ...(placement==='line'?{'symbol-spacing':440,'text-max-angle':30}:{'text-max-width':12})},
    paint:{'text-color':placement==='line'?(theme==='dark'?'#A8A8A8':color.roadLabel):color.label,'text-halo-color':color.labelStroke,'text-halo-width':1.25},
  });
  return {
    version:8,
    name:'iVisit calm provider map',
    glyphs:'https://vector.openstreetmap.org/styles/shortbread/fonts/{fontstack}/{range}.pbf',
    sources:{[OSM_VECTOR_SOURCE]:{
      type:'vector',url:'https://vector.openstreetmap.org/shortbread_v1/tilejson.json',
      attribution:OSM_VECTOR_ATTRIBUTION,
    }},
    layers:[
      {id:'land-background',type:'background',paint:{'background-color':color.base}},
      fill('green-space','land',color.park,inKinds(['park','garden','forest','grass','grassland','meadow','recreation_ground','village_green','scrub']),7),
      fill('ocean','ocean',color.water),
      fill('water','water_polygons',color.water),
      {id:'waterways',type:'line',source:OSM_VECTOR_SOURCE,'source-layer':'water_lines',minzoom:11,paint:{'line-color':color.water,'line-width':widthAt(.1,1,4)}},
      fill('buildings','buildings',color.building,null,14),
      {id:'boundaries',type:'line',source:OSM_VECTOR_SOURCE,'source-layer':'boundaries',maxzoom:10,paint:{'line-color':color.boundary,'line-width':.8,'line-dasharray':[3,2]}},
      roadLine('local-casing',local,color.localStroke,widthAt(.15,1.3,8),12),
      roadLine('arterial-casing',arterial,color.arterialStroke,widthAt(.9,3,11),8),
      roadLine('highway-casing',highways,color.highwayStroke,widthAt(1.2,4,14)),
      roadLine('local-road',local,color.roadLocal,widthAt(.1,.75,6),12),
      roadLine('arterial-road',arterial,color.roadArterial,widthAt(.45,2,9),8),
      roadLine('highway-road',highways,color.roadHighway,widthAt(.8,3,12)),
      label('major-place-labels','place_labels',['capital','state_capital','city','town'],5,13),
      label('suburb-labels','place_labels',['suburb','village'],12,11),
      label('arterial-road-labels','street_labels',[...arterial,...highways],12,11,'line'),
      label('local-road-labels','street_labels',local,16,10,'line'),
      // No POI icons, commercial points, buildings text or neighbourhood
      // labels. Only sparse labels on recognizable places and usable roads.
    ],
  };
};
