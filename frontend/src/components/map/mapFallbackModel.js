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
