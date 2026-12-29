import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MapFallback} from './MapFallback';
import {GeminiDemoBasemap,projectOsm} from './GeminiDemoBasemap';
import {projectFallbackMarker} from './mapFallbackModel';
import {getDemoOsmBounds,getMappedDemoRide,DEMO_MAP_ROADS,DEMO_MAP_SNAPSHOT} from '../../demo/osm/lagosDemoMap';
import {getSimulationFrame} from './useSimulatedRide';

test('native fallback renders the attributed OSM excerpt only in a non-private Demo', () => {
  expect(renderToStaticMarkup(<MapFallback />)).not.toContain('data-map-data-source="openstreetmap"');
  expect(renderToStaticMarkup(<MapFallback demoBasemap privateLocation />)).not.toContain('data-map-data-source="openstreetmap"');
  const demo = renderToStaticMarkup(<MapFallback demoBasemap />);
  expect(demo).toContain('data-map-data-source="openstreetmap"');
  expect(demo).toContain('https://www.openstreetmap.org/copyright');
  expect(demo).not.toContain('data-corridor-focus');
});

test('OSM geometry is real, source-identified and uses the native projected coordinates', () => {
  const bounds=getDemoOsmBounds(393,852);
  const geo={lat:6.52,lng:3.386};
  const marker=projectFallbackMarker(geo,bounds);
  const road=projectOsm([geo.lat,geo.lng],bounds);
  expect(road[0]).toBeCloseTo(marker.x*100,8);
  expect(road[1]).toBeCloseTo(marker.y*100,8);
  expect(DEMO_MAP_ROADS.length).toBeGreaterThan(1000);
  expect(DEMO_MAP_SNAPSHOT).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  const markup=renderToStaticMarkup(<GeminiDemoBasemap bounds={bounds} focus theme="dark" />);
  expect(markup).toContain('data-corridor-focus');
  expect(markup).not.toMatch(/(emergency gate|entrance|trauma bay)/i);
});

test('fixed practice journey stays on real road coordinates and holds on GPS delay',()=>{
 const target={lat:6.5244,lng:3.3792},path=getMappedDemoRide(target);
 expect(path.length).toBeGreaterThan(100);
 expect(getMappedDemoRide({lat:1,lng:2})).toBeNull();
 expect(getSimulationFrame(0,target,path).point).toEqual(path[0]);
 const held=getSimulationFrame(7,target,path);
 expect(getSimulationFrame(8,target,path)).toMatchObject({point:held.point,minutesRemaining:null,distanceRemaining:null});
 expect(getSimulationFrame(24,target,path)).toMatchObject({point:path.at(-1),positions:[],signal:'Practice route complete'});
 // Every leg of the sampled practice route is present in the original OSM road data.
 const segments=new Set(DEMO_MAP_ROADS.flatMap(r=>r.p.slice(1).flatMap((point,i)=>[`${r.p[i]}|${point}`,`${point}|${r.p[i]}`])));
 expect(path.slice(1).every((point,i)=>segments.has(`${path[i].lat},${path[i].lng}|${point.lat},${point.lng}`))).toBe(true);
});
