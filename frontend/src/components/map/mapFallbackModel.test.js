import { groupFallbackMarkers, projectFallbackMarker, projectVisibleRouteSegments } from './mapFallbackModel';

const bounds = { minLat: 0, maxLat: 1, minLng: 0, maxLng: 1 };
test('groups overlapping points without jittering their real coordinate projection', () => {
  const a = { id: 'a', lat: 0.5, lng: 0.5 };
  const b = { id: 'b', lat: 0.5, lng: 0.5 };
  const far = { id: 'far', lat: 1, lng: 1 };
  const groups = groupFallbackMarkers([a, b, far], bounds, 300, 500);
  expect(groups).toEqual([
    { id: 'a', point: { x: 0.5, y: 0.5 }, members: [a, b] },
    { id: 'far', point: { x: 1, y: 0 }, members: [far] },
  ]);
  expect(projectFallbackMarker(b, bounds)).toEqual({x: 0.5, y: 0.5});
});

test('uses the actual available preview width rather than simulated offsets', () => {
  const markers = [{ id: 'a', lat: .5, lng: .2 }, { id: 'b', lat: .5, lng: .4 }];
  expect(groupFallbackMarkers(markers, bounds, 320, 400)).toHaveLength(1);
  expect(groupFallbackMarkers(markers, bounds, 1280, 400)).toHaveLength(2);
});


test('a bridging marker merges previously separate nearby groups', () => {
  const a = { id: 'a', lat: 0.5, lng: 0.1 };
  const c = { id: 'c', lat: 0.5, lng: 0.5 };
  const b = { id: 'b', lat: 0.5, lng: 0.3 };
  expect(groupFallbackMarkers([a,c,b], bounds, 500, 400)).toEqual([
    { id: 'a', point: { x: 0.1, y: 0.5 }, members: [a,b,c] },
  ]);
  expect(projectFallbackMarker(a, { minLat: .5, maxLat: .5, minLng: .1, maxLng: .1 })).toEqual({x: .5,y: .5});
});

test('limited-map connections require actual finite in-bounds endpoints and never invent a road route', () => {
  const routes = [
    {id:'visible',positions:[[.2,.3],[.8,.9]],dashed:true},
    {id:'outside',positions:[[.2,.3],[.8,1.9]]},
    {id:'missing',positions:[[null,.3],[.8,.9]]},
  ];
  expect(projectVisibleRouteSegments(routes,bounds)).toEqual([{id:'visible',points:[{x:.3,y:.8},{x:.9,y:1-.8}],dashed:true}]);
});
