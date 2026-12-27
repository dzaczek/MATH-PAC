import * as T from 'three';
const V = T.Vector3;
const { sin, PI } = Math;

// All coordinates are at ground height. The renderer and the collision surfaces
// share these exact curves, including the ends embedded in each island.
export const islands = [
  [0, 0, 7, 5.2],
  [-3, 1, -4, 3.8],
  [4, 2, -12, 3.6],
  [7, 6, -21, 4],
  [-2, 7, -28, 4.2],
  [-10, 10, -39, 4.4],
  [-3, 12, -48, 3.7],
  [6, 13, -55, 4.4],
  [3, 1, -77, 4.2],
  [-5, 1, -83, 5],
].map(([x, y, z, r]) => ({ x, y, z, r }));

export const routes = [
  'bridge',
  'steps',
  'spring',
  'bridge',
  'lift',
  'steps',
  'bridge',
  'slide',
  'bridge',
].map((type, i) => {
  const a = islands[i],
    b = islands[i + 1];
  const dir = new V(b.x - a.x, 0, b.z - a.z).normalize();
  const start = new V(a.x, a.y, a.z).addScaledVector(dir, a.r - 0.6);
  const end = new V(b.x, b.y, b.z).addScaledVector(dir, 0.6 - b.r);
  const length = Math.hypot(end.x - start.x, end.z - start.z);
  function point(t) {
    const p = start.clone().lerp(end, t);
    if (type === 'bridge') p.y -= 0.26 * sin(PI * t);
    if (type === 'steps') p.y = a.y + ((b.y - a.y) * Math.min(3, Math.floor(t * 3) + 1)) / 4;
    if (type === 'spring') p.y += 4.3 * sin(PI * t);
    if (type === 'lift') p.y += 1.55 * sin(PI * t);
    if (type === 'slide') {
      p.x += 4.3 * sin(2 * PI * t) * sin(PI * t);
      p.y = a.y + (b.y - a.y) * t * t * (3 - 2 * t);
    }
    return p;
  }
  return { type, start, end, dir, length, point };
});

export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function ground(p) {
  let y = -Infinity;
  for (const island of islands) if (flat(p, island) <= island.r + 0.07) y = Math.max(y, island.y);
  for (const path of routes) {
    if (path.type !== 'bridge' && path.type !== 'steps') continue;
    const dx = p.x - path.start.x,
      dz = p.z - path.start.z;
    const t = (dx * path.dir.x + dz * path.dir.z) / path.length;
    if (t < 0 || t > 1 || Math.abs(dx * path.dir.z - dz * path.dir.x) > 1.65) continue;
    y = Math.max(y, path.point(t).y);
  }
  return y;
}
