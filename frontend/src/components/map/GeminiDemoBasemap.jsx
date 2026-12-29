import React, { memo, useMemo } from 'react';
import { MAP_THEMES } from '../../demo/geminiSchematicMapArt';
import { DEMO_MAP_ROADS, DEMO_MAP_LAND_USE, DEMO_MAP_EXTENT, DEMO_MAP_SNAPSHOT } from '../../demo/osm/lagosDemoMap';

const tier = highway => {
  if (/^(motorway|trunk)/.test(highway)) return 'expressway';
  if (/^primary/.test(highway)) return 'primary';
  if (/^(secondary|tertiary)/.test(highway)) return 'secondary';
  return 'local';
};
const drawOrder=['local','secondary','primary','expressway'];
const strokeWidth={local:[2.6,1.65],secondary:[4.6,3.2],primary:[7.7,5.4],expressway:[10,7.4]};
const usePalette=theme=>MAP_THEMES[theme==='dark'?'dark':'light'];
export function GeminiDemoBackdrop({theme}) {
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{backgroundColor:usePalette(theme).land}}/>;
}

// Same projection as projectFallbackMarker, without clamping offscreen art.
// The SVG viewport clips the real data; empty coverage is never invented.
export const projectOsm = ([lat,lng], bounds) => [
  (lng-bounds.minLng)/(bounds.maxLng-bounds.minLng)*100,
  (bounds.maxLat-lat)/(bounds.maxLat-bounds.minLat)*100,
];
const points=(coordinates,bounds)=>coordinates.map(pair=>projectOsm(pair,bounds).map(value=>value.toFixed(3)).join(',')).join(' ');
const preparedRoads=drawOrder.flatMap(rank=>DEMO_MAP_ROADS.filter(road=>tier(road.k)===rank).map(road=>({...road,rank})));

export const GeminiDemoBasemap = memo(function GeminiDemoBasemap({theme,bounds,focus=false}) {
  const pal=usePalette(theme);
  const data=useMemo(()=>({
    roads:preparedRoads.map(road=>({id:road.id,rank:road.rank,points:points(road.p,bounds)})),
    geography:DEMO_MAP_LAND_USE.map(way=>({id:way.id,k:way.k,points:points(way.p,bounds)})),
    extent:points([[DEMO_MAP_EXTENT.south,DEMO_MAP_EXTENT.west],[DEMO_MAP_EXTENT.north,DEMO_MAP_EXTENT.west],
      [DEMO_MAP_EXTENT.north,DEMO_MAP_EXTENT.east],[DEMO_MAP_EXTENT.south,DEMO_MAP_EXTENT.east]],bounds),
  }),[bounds]);
  return <svg data-gemini-native-basemap data-map-data-source="openstreetmap" data-osm-snapshot={DEMO_MAP_SNAPSHOT}
    data-osm-road-count={data.roads.length} data-corridor-focus={focus || undefined} aria-hidden="true"
    className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" >
    <polygon points={data.extent} fill={pal.land}/>
    <g opacity={focus?.78:1} strokeLinejoin="round" strokeLinecap="round">
      {data.geography.map(way=>way.k==='waterway'
        ? <polyline key={way.id} points={way.points} fill="none" stroke={pal.waterLine} strokeWidth="3" vectorEffect="non-scaling-stroke"/>
        : <polygon key={way.id} points={way.points} fill={way.k==='park'?pal.park:pal.water}/>)}
      {[0,1].map(pass=>data.roads.map(road=><polyline key={`${pass}:${road.id}`} points={road.points}
        fill="none" opacity={road.rank==='local'?.62:1}
        stroke={(pass?pal.roadFill:pal.roadCasing)[road.rank]} strokeWidth={strokeWidth[road.rank][pass]}
        vectorEffect="non-scaling-stroke"/>))}
    </g>
  </svg>;
});
