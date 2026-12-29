// This is a relative-position preview, not a navigation chart. Group points
// that would collide rather than moving their coordinates to invent separation.
const clamp01 = (value) => Math.min(1, Math.max(0, value));
const projectAxis = (coordinate, min, max) => max === min
  ? 0.5 : clamp01((coordinate - min) / (max - min));
export const projectFallbackMarker = (marker, bounds) => ({
  x: projectAxis(marker.lng, bounds.minLng, bounds.maxLng),
  y: 1 - projectAxis(marker.lat, bounds.minLat, bounds.maxLat),
});

// Keep the recorded group and the moving route endpoint at their projected
// coordinates. Only the replay button can move, with a leader to its point.
// Pins are 44 px, labels at most 104 px and cluster stacks up to 91 px.
const addReplayTarget = (groups, marker, bounds, width, height) => {
  const point = projectFallbackMarker(marker, bounds);
  const target = { id: marker.id, point, members: [marker] };
  const clearance = (44 + 104) / 2 + 8;
  const row = groups.filter(group => Math.abs(group.point.y - point.y) * height < 90);
  const x = point.x * width;
  const clear = center => row.every(group => Math.abs(group.point.x * width - center) >= clearance);
  if (clear(x)) {
    groups.push(target);
    return;
  }

  const slots = row.flatMap(group => [group.point.x * width - clearance, group.point.x * width + clearance]);
  const choice = slots.filter(center => center >= 22 && center <= width - 22 && clear(center))
    .sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
  if (choice !== undefined) {
    groups.push({ ...target, offsetX: choice - x });
    return;
  }

  // No separate hit area fits. Offer the unit in the nearest chooser.
  const nearest = row.reduce((a, b) =>
    Math.abs(a.point.x - point.x) <= Math.abs(b.point.x - point.x) ? a : b);
  nearest.members.push(marker);
};

export const groupFallbackMarkers = (markers, bounds, width, height) => {
  const groups = [];
  for (const marker of markers) {
    if (marker.data?.simulatedVehicle) continue;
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
  for (const marker of markers) {
    if (marker.data?.simulatedVehicle) addReplayTarget(groups, marker, bounds, width, height);
  }
  return groups;
};

// A straight connection of two recorded endpoints is a preview, not a road
// route. Do not clamp an out-of-bounds endpoint into a false plotted position.
export function projectVisibleRouteSegments(routes, bounds) {
  return (routes || []).flatMap(route => {
    const positions=route.positions;
    if (!positions||positions.length<2||(!route.simulated&&positions.length!==2)) return [];
    const endpoints = positions.map(position => ({ lat: position?.[0], lng: position?.[1] }));
    if (endpoints.some(({lat,lng}) => !Number.isFinite(lat) || !Number.isFinite(lng)
      || lat < bounds.minLat || lat > bounds.maxLat || lng < bounds.minLng || lng > bounds.maxLng)) return [];
    return [{ id: route.id, ...(route.simulated?{simulated:true}:{}), points: endpoints.map(point => projectFallbackMarker(point, bounds)), dashed: route.dashed, color:route.color, opacity:route.opacity, weight:route.weight, dashGap:route.dashGap }];
  });
}
