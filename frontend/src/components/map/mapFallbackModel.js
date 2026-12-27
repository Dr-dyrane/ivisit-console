// This is a relative-position preview, not a navigation chart. Group points
// that would collide rather than moving their coordinates to invent separation.
const clamp01 = (value) => Math.min(1, Math.max(0, value));
const projectAxis = (coordinate, min, max) => max === min
  ? 0.5 : clamp01((coordinate - min) / (max - min));
export const projectFallbackMarker = (marker, bounds) => ({
  x: projectAxis(marker.lng, bounds.minLng, bounds.maxLng),
  y: 1 - projectAxis(marker.lat, bounds.minLat, bounds.maxLat),
});

export const groupFallbackMarkers = (markers, bounds, width, height) => {
  const groups = [];
  for (const marker of markers) {
    const point = projectFallbackMarker(marker, bounds);
    const collisions = groups.filter(candidate => candidate.members.some(member => {
      const other = projectFallbackMarker(member, bounds);
      return Math.abs(point.x - other.x) * width < 110
        && Math.abs(point.y - other.y) * height < 68;
    }));
    if (collisions.length === 0) {
      groups.push({ id: marker.id, point, members: [marker] });
    } else {
      const [first, ...otherGroups] = collisions;
      first.members.push(marker);
      for (const other of otherGroups) {
        first.members.push(...other.members);
        groups.splice(groups.indexOf(other), 1);
      }
    }
  }
  return groups;
};

// A straight connection of two recorded endpoints is a preview, not a road
// route. Do not clamp an out-of-bounds endpoint into a false plotted position.
export function projectVisibleRouteSegments(routes, bounds) {
  return (routes || []).flatMap(route => {
    if (route.positions?.length !== 2) return [];
    const endpoints = route.positions.map(position => ({ lat: position?.[0], lng: position?.[1] }));
    if (endpoints.some(({lat,lng}) => !Number.isFinite(lat) || !Number.isFinite(lng)
      || lat < bounds.minLat || lat > bounds.maxLat || lng < bounds.minLng || lng > bounds.maxLng)) return [];
    return [{ id: route.id, points: endpoints.map(point => projectFallbackMarker(point, bounds)), dashed: route.dashed, color:route.color, opacity:route.opacity, weight:route.weight, dashGap:route.dashGap }];
  });
}
