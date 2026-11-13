import { juzRanges } from './progress';
import { locations } from './locations';

// Access depends on every preceding verse, never on a percentage or the last verse opened.
export function cityAccess(read: ReadonlySet<number>) {
  let precedingComplete = true;
  return locations.map((location, index) => {
    const { from, to } = juzRanges[index];
    let count = 0;
    for (let id = from; id <= to; id++) if (read.has(id)) count++;
    const open = precedingComplete;
    const complete = count === to - from + 1;
    precedingComplete = precedingComplete && complete;
    return { ...location, number: index + 1, open, complete, read: count, total: to - from + 1 };
  });
}

export type WalkingPosition = { x: number; z: number };
export const worldBounds = { x: 546, z: 288 };
export const regionRadius = 25;
const samples = Array.from({ length: 901 }, (_, i) => {
  const t = i / 900;
  return { x: -450 + 900 * t, z: Math.sin(t * Math.PI * 2.25 - 0.8) * 165 };
});
const distances = [0];
for (let i = 1; i < samples.length; i++)
  distances.push(
    distances[i - 1] + Math.hypot(samples[i].x - samples[i - 1].x, samples[i].z - samples[i - 1].z),
  );
const centers = locations.map((_, index) => {
  const distance = (distances.at(-1)! * index) / 29;
  const end = Math.max(
    1,
    distances.findIndex((value) => value >= distance),
  );
  const fraction = (distance - distances[end - 1]) / (distances[end] - distances[end - 1]);
  return {
    x: samples[end - 1].x + (samples[end].x - samples[end - 1].x) * fraction,
    z: samples[end - 1].z + (samples[end].z - samples[end - 1].z) * fraction,
  };
});
export const cityCenter = (index: number) => centers[index];
export const destinationPoint = { x: centers[29].x, z: centers[29].z - 6 };
export function routeDistance(position: WalkingPosition) {
  let distance = Infinity;
  for (let i = 1; i < centers.length; i++) {
    const a = centers[i - 1],
      b = centers[i],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const t = Math.max(
      0,
      Math.min(1, ((position.x - a.x) * dx + (position.z - a.z) * dz) / (dx * dx + dz * dz)),
    );
    distance = Math.min(distance, Math.hypot(position.x - a.x - t * dx, position.z - a.z - t * dz));
  }
  return distance;
}
const nearestCity = (position: WalkingPosition) =>
  centers.reduce(
    (best, center, i) =>
      Math.hypot(center.x - position.x, center.z - position.z) <
      Math.hypot(centers[best].x - position.x, centers[best].z - position.z)
        ? i
        : best,
    0,
  );
export function standingCity(position: WalkingPosition, openCities: number) {
  const index = nearestCity(position),
    center = cityCenter(index);
  return index < openCities &&
    Math.hypot(center.x - position.x, center.z - position.z) <= regionRadius + 3
    ? index
    : -1;
}
export function canWalk(position: WalkingPosition, openCities: number) {
  if (!Number.isFinite(position.x) || !Number.isFinite(position.z)) return false;
  const angle = Math.atan2(-position.z / worldBounds.z, position.x / worldBounds.x);
  const coast = 1 + Math.sin(angle * 5 + 0.5) * 0.045 + Math.cos(angle * 9) * 0.025;
  if (Math.hypot(position.x / worldBounds.x, position.z / worldBounds.z) > coast - 0.015)
    return false;
  const nearest = nearestCity(position);
  if (nearest >= openCities) return false;
  const center = cityCenter(nearest);
  if (Math.hypot(position.x - center.x, position.z - center.z) <= regionRadius) return true;
  for (let i = 1; i < openCities; i++) {
    const a = cityCenter(i - 1),
      b = cityCenter(i);
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const t = Math.max(
      0,
      Math.min(1, ((position.x - a.x) * dx + (position.z - a.z) * dz) / (dx * dx + dz * dz)),
    );
    if (Math.hypot(position.x - a.x - t * dx, position.z - a.z - t * dz) <= 9) return true;
  }
  return false;
}
export function walk(
  position: WalkingPosition,
  dx: number,
  dz: number,
  seconds: number,
  openCities: number,
) {
  const dt = Number.isFinite(seconds) ? Math.max(0, Math.min(seconds, 0.08)) : 0;
  const magnitude = Math.hypot(dx, dz);
  if (!Number.isFinite(magnitude) || magnitude === 0) return position;
  const step = (4.5 * dt) / Math.max(1, magnitude);
  const next = { ...position };
  const x = next.x + dx * step;
  if (canWalk({ ...next, x }, openCities)) next.x = x;
  const z = next.z + dz * step;
  if (canWalk({ ...next, z }, openCities)) next.z = z;
  return next;
}
