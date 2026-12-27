import * as T from 'three';
import { t } from './i18n.js';
const V = T.Vector3;
const { smoothstep } = T.MathUtils;
const blue = 0x143c65,
  gold = 0xffc438,
  white = 0xfffada;
const rainbow = [0xff4272, 0xff922c, 0xffde41, 0x55efba, 0x50caff, 0x9667ea];

function gardenFerry(root, part) {
  const boat = new T.Group();
  root.add(boat);
  for (let i = -3; i <= 3; i++) part(i * 0.38, 0.16, 0, 0.36, 0.25, 2.1, i % 2 ? 0xa64e22 : 0xd98632, boat);
  for (const s of [-1, 1]) {
    part(0, 0.31, s * 0.96, 2.71, 0.12, 0.17, gold, boat);
    part(6.7 * s, 0.14, -4, 1.3, 0.28, 2.8, 0x97562a);
    for (const z of [-5.3, -2.7]) {
      part(6.7 * s, 0.43, z, 0.19, 0.86, 0.19, blue);
      part(6.7 * s, 0.9, z, 0.26, 0.19, 0.26, gold);
    }
  }
  return {
    key: 'raft',
    icon: '🛶',
    duration: 3.1,
    stops: [new V(-6.7, 0.6, -4), new V(6.7, 0.6, -4)],
    pose(u, p) {
      boat.position.set((u - 0.5) * 9.4, 0.035 * Math.sin(u * 19), -4);
      if (p) p.copy(boat.position).y += 0.91;
    },
  };
}
function summitLift(root, part) {
  const deck = new T.Group();
  root.add(deck);
  part(0, -0.17, 0, 3.64, 0.34, 3.9, blue, deck);
  part(0, 0.02, 0, 3.57, 0.1, 3.86, 0x30d5e8, deck);
  for (const s of [-1, 1]) {
    part(s * 1.76, 3.35, -1.69, 0.2, 6.7, 0.25, blue);
    part(s * 1.7, 0.47, 0, 0.13, 0.98, 3.8, white, deck);
    part(s * 1.7, 1, 0, 0.16, 0.13, 3.8, gold, deck);
    for (const z of [-0.57, 0.57])
      part(s * 0.4, 0.09, z, 1.06, 0.08, 0.23, white, deck).rotation.y = -s * 0.69;
  }
  return {
    key: 'lift',
    icon: '🛗',
    duration: 2.4,
    stops: [new V(0, 0.6, 0.65), new V(0, 7.2, -3.7)],
    pose(u, p) {
      deck.position.y = 0.12 + 6.48 * u;
      if (p) p.set(0, deck.position.y + 0.67, 0);
    },
  };
}
function candySlide(part, flip) {
  const track = new T.CatmullRomCurve3(
    [
      [0, 6.55, 3.6],
      [0.6, 6.35, 5.3],
      [3.6, 5.1, 6.6],
      [7, 2.65, 5],
      [9.4, 0.95, 4.7],
      [12, 0.16, 5.1],
    ].map(([x, y, z]) => new V(x * flip, y, z)),
  );
  const points = track.getSpacedPoints(72);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      mid = a.clone().lerp(b, 0.5);
    const dir = b.clone().sub(a).normalize();
    const yaw = -Math.atan2(dir.z, dir.x),
      bank = Math.asin(dir.y);
    function plank(offset, height, w, h, tint) {
      part(
        mid.x + Math.sin(yaw) * offset,
        mid.y + height,
        mid.z + Math.cos(yaw) * offset,
        a.distanceTo(b) + 0.085,
        h,
        w,
        tint,
      ).rotation.set(0, yaw, bank, 'YXZ');
    }
    rainbow.forEach((color, j) => plank((j - 2.5) * 0.34, 0, 0.35, 0.15, color));
    for (const sign of [-1, 1]) plank(1.09 * sign, 0.14, 0.18, 0.44, white);
    if (i % 18 === 0 && mid.y > 1) part(mid.x, mid.y / 2 - 0.1, mid.z, 0.29, mid.y - 0.2, 0.29, 0xa84b77);
  }
  return {
    key: 'rainbowRide',
    icon: '🌈',
    duration: 2.1,
    oneWay: true,
    stops: [new V(0, 7.12, 2.5), new V(13 * flip, 0.6, 5)],
    pose(u, p) {
      if (p) {
        track.getPointAt(u, p);
        p.y += 0.67;
      }
    },
  };
}

// A ride starts only on an explicit action. Both ends are walkable, so these shortcuts
// can be ignored without losing a number or interrupting the main route.
export function makeRide(root, part, variant, flip) {
  const ride =
    variant === 0
      ? gardenFerry(root, part)
      : variant === 1
        ? summitLift(root, part)
        : candySlide(part, flip);
  let u = 0,
    trip = null;
  const near = (p) =>
    ride.stops.findIndex(
      (point, i) =>
        (!i || !ride.oneWay) &&
        Math.abs(point.y - p.y) < 1.1 &&
        Math.hypot(point.x - p.x, point.z - p.z) < 2.05,
    );
  ride.pose(0);
  return {
    get active() {
      return !!trip;
    },
    cancel() {
      if (!trip) return;
      u = trip.from;
      trip = null;
      ride.pose(u);
    },
    label(p) {
      return !trip && near(p) >= 0 ? ride.icon + ' ' + t(ride.key) : '';
    },
    start(p) {
      const from = near(p);
      if (from < 0 || trip) return false;
      trip = { from, origin: p.clone(), time: 0, waiting: Math.abs(u - from) * 1.3, initial: u };
      return true;
    },
    move(p, dt) {
      const { from, waiting, origin, initial } = trip;
      trip.time += dt;
      if (trip.time < waiting) {
        u = T.MathUtils.lerp(initial, from, smoothstep(trip.time, 0, waiting));
        ride.pose(u);
        return;
      }
      const time = trip.time - waiting;
      const progress = smoothstep(time, 0.28, ride.duration + 0.28);
      u = from ? 1 - progress : progress;
      ride.pose(u, p);
      p.lerp(origin, 1 - smoothstep(time, 0, 0.28));
      const exit = smoothstep(time, ride.duration + 0.28, ride.duration + 0.62);
      p.lerp(ride.stops[1 - from], exit);
      if (exit === 1) trip = null;
    },
  };
}
