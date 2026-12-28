import { V } from './expedition.js';

// Plan view, one metre per cell. Bounds include the centre of the traveller.
// The same grid drives collisions, the parchment map and the falcon's route.
export const courts = [
  [-45, 52, 45, 111],
  [-42, -20, 42, 32],
  [-38, -102, 38, -46],
  [-83, -83, -38, -75],
  [-95, -88, -83, -70],
];
export const cellar = [94, -110, 174, -48];
export const bridge = [-5, 32, 5, 52];
export const stair = [-5, -46, 5, -20];
export const floor = (x, z) => (x >= cellar[0] ? -8 : Math.max(0, Math.min(12, ((-20 - z) * 12) / 26)));
export function at(x, z, lift = 0) {
  return new V(x, floor(x, z) + lift, z);
}
export const entries = [at(32, -65), at(103, -56)];
export const slotsAt = [
  [0, 90],
  [-34, 68],
  [27, 64],
  [-29, 8],
  [30, -8],
  [0, -57],
  [-89, -79],
  [27, -65],
  [159, -61],
  [111, -99],
];

const width = 280,
  size = width * 228;
const key = (x, z) => Math.round(x) + 100 + width * (Math.round(z) + 114);
const X = (i) => (i % width) - 100,
  Z = (i) => Math.floor(i / width) - 114;
const directions = [1, -1, width, -width];
export function castleRoute(blocks) {
  const grid = new Uint8Array(size),
    next = new Int32Array(size),
    queue = new Int32Array(size);
  const walkable = (x, z) => !!grid[key(x, z)];
  let destination = -1;
  function paint([l, t, r, b], value) {
    for (let z = Math.ceil(t); z <= b; z++)
      grid.fill(value, key(Math.ceil(l), z), key(Math.floor(r), z) + 1);
  }
  function rebuild(drawbridge, gate, treasury, boxZ) {
    grid.fill(0);
    for (const bounds of [...courts, cellar]) paint(bounds, 1);
    if (drawbridge) paint(bridge, 1);
    if (gate) paint(stair, 1);
    for (const { x, z, w, d } of blocks) {
      const u = w / 2 + 0.6,
        v = d / 2 + 0.6;
      paint([x - u, z - v, x + u, z + v], 0);
    }
    if (!treasury) paint([124, -80, 140, -78], 0);
    if (boxZ != null) paint([-1.8, boxZ - 1.6, 1.8, boxZ + 1.6], 0);
    destination = -1;
  }
  // Breadth-first search outward from the objective. Reuse it across frames
  // and manual detours until a mechanism moves or a new objective is chosen.
  function solve(end) {
    if (end === destination) return;
    next.fill(-1);
    destination = end;
    next[end] = end;
    queue[0] = end;
    let tail = 1;
    for (let i = 0; i < tail; i++) {
      const n = queue[i];
      for (const delta of directions) {
        const id = n + delta;
        if (!grid[id] || next[id] >= 0) continue;
        queue[tail++] = id;
        next[id] = n;
      }
    }
  }
  function clear(p, x, z) {
    const dx = x - p.x,
      dz = z - p.z;
    const steps = Math.ceil(Math.hypot(dx, dz) * 3);
    for (let j = 1; j <= steps; j++) {
      const a = p.x + (dx * j) / steps,
        b = p.z + (dz * j) / steps;
      if (
        !walkable(a, b) ||
        !walkable(Math.round(a), Math.floor(b)) ||
        !walkable(Math.floor(a), Math.round(b)) ||
        !walkable(Math.round(a), Math.ceil(b)) ||
        !walkable(Math.ceil(a), Math.round(b))
      )
        return false;
    }
    return true;
  }
  function waypoint(p, goal) {
    const end = key(goal.x, goal.z);
    solve(end);
    let id = key(p.x, p.z);
    if (next[id] < 0 || id === end || clear(p, goal.x, goal.z)) return goal;
    let nearest = next[id];
    for (let i = 0; i < 26 && id !== end; i++) {
      id = next[id];
      if ((i % 3 === 0 || id === end) && clear(p, X(id), Z(id))) nearest = id;
    }
    return nearest === end ? goal : at(X(nearest), Z(nearest));
  }
  return { walkable, rebuild, waypoint };
}
