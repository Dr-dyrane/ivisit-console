// Per mounted leg. No shared location history, persistent provider cache or GPS writes.
const RAD = Math.PI / 180;
const METRES = 6371000 * RAD;
const vector = (point, origin) => [
  ((point.lng - origin.lng + 540) % 360 - 180) * METRES * Math.cos(origin.lat * RAD),
  (point.lat - origin.lat) * METRES,
];

export const validPoint = p => Number.isFinite(p?.lat) && Math.abs(p.lat) <= 90
  && Number.isFinite(p?.lng) && Math.abs(p.lng) <= 180;
export const separation = (a,b) => Math.hypot(...vector(a,b));

// Local tangent-plane distance to segments, not vertices. Never snaps a marker.
export function nearRoad(point, path, radius) {
  if (!path?.length) return false;
  let [x,y] = vector(path[0],point);
  for (let i=1; i<path.length; i++) {
    const [u,v] = vector(path[i],point);
    const dx=u-x, dy=v-y;
    const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy || 1)));
    if (Math.hypot(x+t*dx,y+t*dy) <= radius) return true;
    x=u;
    y=v;
  }
  return false;
}

export function shouldSolve({last, next, now, busy, failures, deviated, liveUntil}) {
  // Planned legs have no lease. Do not refresh an active leg from a fix
  // that expired while the driver was in an external navigation app.
  if (liveUntil > 0 && liveUntil <= now) return false;
  if (!last) return true;
  const age = now-last.at;
  const change = separation(next.end,last.end);
  // A changed leg is keyed separately. Coalesce small position corrections,
  // without changing the displayed pickup or sending rounded coordinates.
  // Never pile up requests while a destination is being edited. The old
  // line clears immediately and the next check uses the latest exact fix.
  if (busy) return false;
  if (change >= 20 && !failures) return age >= 5000;
  const moved = separation(next.start,last.start) >= 35;
  if (failures) {
    const delay = Math.min(120000, 15000 * 2 ** Math.min(3,failures-1));
    return age >= delay && (failures <= 2 || moved || change > 0);
  }
  if ((change > 0 || last.needsRoad) && age >= 15000) return true;
  if (deviated && age >= 10000) return true;
  return (moved && age >= 30000) || (now < liveUntil && age >= 90000);
}
