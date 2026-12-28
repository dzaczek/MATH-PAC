import * as T from 'three';
import { V, group, kit, glow } from './expedition.js';
import { height, point } from './swiss-map.js';
import { reduced } from './camera.js';

const steel = 0x223650,
  cream = 0xfff3d9,
  brass = 0xffb52b,
  up = new V(0, 1, 0);

// The local +Z axis points down the line. The seats follow the slope and bank.
function carriage(root, color, lead) {
  const car = group(root),
    { piece, bake } = kit(car);
  piece('box', steel, 0, 0.3, 0, 1.65, 0.19, 2.38);
  piece('box', color, 0, 0.5, 0, 1.88, 0.28, 2.14);
  piece('box', 0x36587a, 0, 0.68, 0, 1.42, 0.14, 1.56);
  piece('box', steel, 0, 0.94, -0.75, 1.44, 0.68, 0.22, 0, -0.16);
  piece('box', color, 0, 0.79, 0.88, 1.8, 0.51, 0.46, 0, -0.25);
  piece('box', brass, 0, 1.07, 0.82, 1.82, 0.08, 0.43);
  for (const s of [-1, 1]) {
    piece('box', color, s * 0.86, 0.76, 0, 0.19, 0.48, 1.98);
    piece('box', cream, s * 0.86, 1.02, 0, 0.21, 0.09, 2);
    piece('box', cream, s * 0.96, 0.73, 0, 0.03, 0.41, 0.14);
    piece('box', cream, s * 0.96, 0.73, 0, 0.03, 0.14, 0.41);
    if (lead) piece('log', glow(0xffed85), s * 0.57, 0.77, 1.13, 0.28, 0.09, 0.28, 0, Math.PI / 2);
    for (const z of [-0.71, 0.71]) {
      piece('log', steel, s * 0.73, 0.31, z, 0.46, 0.23, 0.46, Math.PI / 2);
      piece('log', brass, s * 0.87, 0.31, z, 0.23, 0.08, 0.23, Math.PI / 2);
    }
  }
  bake();
  return car;
}

// An upright, lightly banked frame stays continuous even through the inflections
// of the S bends (a Frenet normal would flip sides there).
function railway(points) {
  const curve = new T.CatmullRomCurve3(points, true);
  curve.arcLengthDivisions = 32 * points.length;
  const length = curve.getLength();
  const at = (distance) => curve.getPointAt(T.MathUtils.euclideanModulo(distance, length) / length);
  function pose(distance) {
    const p = at(distance),
      a = at(distance - 2),
      b = at(distance + 2);
    const forward = b.clone().sub(a).normalize();
    const right = new V().crossVectors(up, forward).normalize();
    const bend = a.add(b).addScaledVector(p, -2).dot(right);
    right.applyAxisAngle(forward, T.MathUtils.clamp(-bend * 1.25, -0.5, 0.5));
    const normal = new V().crossVectors(forward, right);
    const rotation = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(right, normal, forward),
    );
    return { p, forward, right, normal, rotation };
  }
  return { length, at, pose, distance: (i) => curve.getLengths()[32 * i] };
}

function viaduct(k, frame, ground, color) {
  const { p, forward } = frame;
  const side = new V().crossVectors(up, forward).normalize();
  const top = p.clone().addScaledVector(up, -0.6);
  const height = top.y - ground(p.x, p.z);
  if (height < 0.2) return;
  const levels = Math.ceil(height / 6.5);
  let a, b;
  for (let i = 0; i <= levels; i++) {
    const center = top.clone().addScaledVector(up, (-(height + 0.65) * i) / levels);
    const span = 0.94 + (Math.min(height * 0.06, 2.4) * i) / levels;
    const c = center.clone().addScaledVector(side, -span),
      d = center.clone().addScaledVector(side, span);
    k.beam(c, d, i ? 0.2 : 0.43, i ? steel : color, 'box');
    if (i) {
      k.beam(a, c, 0.35, steel, 'box');
      k.beam(b, d, 0.35, steel, 'box');
      k.beam(a, d, 0.15, color, 'box');
      k.beam(b, c, 0.15, color, 'box');
    }
    a = c;
    b = d;
  }
}

function layRails(k, line, clearance) {
  const { color } = line;
  const count = Math.ceil(line.length / 1.5);
  let prev = line.pose(0);
  for (let i = 1; i <= count; i++) {
    const frame = line.pose((i * line.length) / count);
    const { p, normal, rotation, right } = frame;
    for (const s of [-0.73, 0.73]) {
      const rail = k.beam(
        prev.p.clone().addScaledVector(prev.right, s),
        p.clone().addScaledVector(right, s),
        0.16,
        color,
        'box',
      );
      rail.scale.y += 0.045;
    }
    const center = p.clone().addScaledVector(normal, -0.18);
    k.piece('box', i % 5 ? cream : brass, center.x, center.y, center.z, 2.1, 0.19, 0.23).quaternion.copy(
      rotation,
    );
    const spine = k.beam(
      prev.p.clone().addScaledVector(prev.normal, -0.4),
      p.clone().addScaledVector(normal, -0.4),
      0.42,
      steel,
      'box',
    );
    spine.scale.y += 0.08;
    // Keep the village entrance and lower rails clear under bridges.
    const entrance = p.z > 128 && Math.abs(p.x) < 5;
    const crossing = clearance.get(key(p.x, p.z)) < p.y - 5;
    if (i % 11 === 0 && !entrance && !crossing) viaduct(k, frame, height, color);
    prev = frame;
  }
}

const key = (x, z) => Math.round(x) * 10000 + Math.round(z);
function markTrack(line, clearance) {
  for (let i = 0; i < line.length; i += 1.2) {
    const p = line.at(i);
    for (let x = Math.round(p.x) - 4; x <= Math.round(p.x) + 4; x++)
      for (let z = Math.round(p.z) - 4; z <= Math.round(p.z) + 4; z++)
        clearance.set(key(x, z), Math.min(clearance.get(key(x, z)) ?? Infinity, p.y));
  }
}

// x, z, height above ground. Two-coordinate entries are boarding platforms.
const redRoute = [
  [11, 135],
  [6.8, 140.6, 1.95],
  [3, 151, 13],
  [-10, 157, 31],
  [-34, 149, 43],
  [-48, 155, 44],
  [-53, 168, 41],
  [-47, 181, 35],
  [-34, 187, 29],
  [-21, 181, 23],
  [-15, 168, 18],
  [-21, 155, 13],
  [-34, 149, 10],
  [-60, 148, 5],
  [-77, 137, 9],
  [-81, 119, 1.95],
  [-81, 112],
  [-81, 105, 1.95],
  [-87, 80, 18],
  [-82, 58, 33],
  [-67, 42, 37],
  [-63, 20, 13],
  [-77, 6, 6],
  [-102, 10, 7],
  [-119, 31, 16],
  [-146, 49, 22],
  [-165, 35, 12],
  [-166, 17, 1.95],
  [-166, 10],
  [-166, 3, 1.95],
  [-177, -20, 17],
  [-192, -45, 37],
  [-183, -69, 25],
  [-155, -71, 9],
  [-140, -53, 8],
  [-122, -55, 19],
  [-111, -80, 23],
  [-124, -101, 10],
  [-128, -116, 1.95],
  [-128, -123],
  [-128, -130, 1.95],
  [-120, -153, 16],
  [-90, -175, 32],
  [-53, -177, 36],
  [-31, -149, 13],
  [-36, -119, 12],
  [-65, -104, 21],
  [-83, -81, 32],
  [-62, -56, 48],
  [-35, -43, 37],
  [-19, -18, 11],
  [-26, 6, 6],
  [-48, 22, 17],
  [-46, 44, 23],
  [-13, 60, 8],
  [15, 80, 12],
  [32, 104, 17],
  [26, 119, 9],
  [15.2, 129.4, 1.95],
];
const blueRoute = [
  [36, 127],
  [43, 127, 1.95],
  [56, 141, 10],
  [79, 163, 27],
  [123, 168, 39],
  [143, 144, 14],
  [128, 113, 6],
  [102, 97, 13],
  [89, 79, 22],
  [96, 60, 10],
  [118, 64, 7],
  [135, 90, 17],
  [166, 95, 11],
  [173, 72, 1.95],
  [173, 65],
  [173, 58, 1.95],
  [184, 33, 23],
  [171, 9, 38],
  [146, 2, 26],
  [135, -17, 9],
  [151, -33, 6],
  [156, -47, 1.95],
  [156, -54],
  [156, -61, 1.95],
  [171, -83, 9],
  [189, -108, 34],
  [181, -141, 42],
  [156, -157, 25],
  [136, -147, 18],
  [130, -127, 23],
  [140, -112, 37],
  [159, -114, 59],
  [168, -132, 74],
  [150, -161, 79],
  [120, -177, 51],
  [91, -164, 13],
  [83, -152, 1.95],
  [83, -145],
  [83, -138, 1.95],
  [91, -122, 10],
  [107, -98, 38],
  [100, -66, 46],
  [67, -39, 33],
  [49, -18, 32],
  [56, 2, 26],
  [76, 9, 21],
  [92, -1, 16],
  [91, -21, 12],
  [70, -33, 7],
  [44, -22, 7],
  [29, 14, 19],
  [53, 44, 32],
  [79, 48, 8],
  [83, 20, 5],
  [64, 17, 6],
  [34, 48, 12],
  [22, 73, 28],
  [39, 97, 10],
  [44, 114, 4],
  [32, 119, 2],
];

function station(k, frame, color) {
  const { p, rotation } = frame;
  const box = (x, y, z, w, h, d, c) => {
    const at = new V(x, y, z).applyQuaternion(rotation).add(p);
    k.piece('box', c, at.x, at.y, at.z, w, h, d).quaternion.copy(rotation);
  };
  for (const s of [-1, 1]) {
    box(s * 2.35, -1.08, 0, 2.38, 1.88, 9, 0x985442);
    box(s * 2.35, -0.09, 0, 2.38, 0.2, 9, cream);
    box(s * 1.35, 0.025, 0, 0.17, 0.08, 9, brass);
    box(s * 3, 2, -3.15, 0.42, 4.4, 0.42, steel);
    box(s * 3, 3.8, -3.15, 0.83, 0.62, 0.83, brass);
    box(s * 3, 3, 1.58, 0.48, 0.43, 0.48, glow(0xffedac));
    box(s * 3, 1.62, 1.58, 0.28, 3.56, 0.28, steel);
    box(s * 3, 0.11, 3.15, 0.77, 0.23, 0.77, color);
  }
  // Side flags and canopies leave the chase camera a clear path at any zoom.
  for (const s of [-1, 1]) {
    box(s * 3, 3.55, -0.8, 2.28, 0.25, 5.8, color);
    for (let i = 0; i < 5; i++) box(s * 3, 3.58, -3.15 + 1.15 * i, 2.31, 0.27, 0.39, cream);
    box(s * 3, 4.95, -3.15, 1.71, 1.71, 0.32, 0xe5233b);
    for (const face of [-1, 1]) {
      box(s * 3, 4.95, -3.15 + face * 0.17, 0.38, 1.22, 0.06, cream);
      box(s * 3, 4.95, -3.15 + face * 0.17, 1.22, 0.38, 0.06, cream);
    }
  }
}

export function swissCoaster(root) {
  const k = kit(root, 100),
    stops = [],
    clearance = new Map();
  const lines = [
    { data: redRoute, kind: 'red', icon: '🔴', color: 0xee2940 },
    { data: blueRoute, kind: 'blue', icon: '🔵', color: 0x147bf4 },
  ].map(({ data, kind, icon, color }) => {
    const line = railway(data.map(([x, z, h = 1.42]) => point(x, z, h)));
    markTrack(line, clearance);
    const cars = Array.from({ length: 4 }, (_, i) => carriage(root, color, i === 0));
    const stations = [];
    data.forEach(([x, z, h], i) => {
      if (h !== undefined) return;
      const distance = line.distance(i);
      station(k, line.pose(distance), color);
      const stop = { x, z, icon, kind, distance };
      stations.push(stop);
      stops.push(stop);
    });
    function positionTrain(distance) {
      const front = line.pose(distance);
      cars.forEach((car, i) => {
        const frame = i ? line.pose(distance - i * 2.43) : front;
        car.position.copy(frame.p);
        car.quaternion.copy(frame.rotation);
      });
      return front;
    }
    positionTrain(0);
    return { ...line, kind, stations, positionTrain, color };
  });
  for (const line of lines) layRails(k, line, clearance);
  k.bake();
  let active = null,
    distance = 0,
    end = 0,
    speed = 0,
    front;
  function cancel(p) {
    if (!active) return;
    // Step clear of the platform but stay in range for the next departure.
    const offset =
      distance === end || active.stations.some((stop) => Math.abs(stop.distance - distance) < 5)
        ? 4.45
        : 2.55;
    p.x = front.p.x + front.right.x * offset;
    p.z = front.p.z + front.right.z * offset;
    p.y = height(p.x, p.z) + 0.6;
    active = null;
  }
  function update(p) {
    front = active.positionTrain(distance);
    p.copy(front.p).addScaledVector(front.normal, 1.29);
  }
  return {
    stops,
    tracks: lines.map(({ kind, length, at }) => ({
      kind,
      points: Array.from({ length: Math.ceil(length / 5) }, (_, i) => at(i * 5)),
    })),
    nearTrack: (x, z) => clearance.has(key(x, z)),
    near: (p) => stops.find((s) => Math.hypot(s.x - p.x, s.z - p.z) < 5) ?? null,
    get active() {
      return active?.kind;
    },
    start(stop, p) {
      active = lines.find((line) => line.kind === stop.kind);
      distance = stop.distance;
      end = active.stations.find((s) => s.distance > distance)?.distance ?? active.length;
      speed = 0;
      update(p);
    },
    cancel,
    move(p, d, jump, dt) {
      const slope = front.forward.y;
      const limit = Math.min((reduced ? 14 : 22) - 10 * slope, Math.sqrt((end - distance) * 28) + 1);
      speed = T.MathUtils.clamp(limit, speed - 16 * dt, speed + 10 * dt);
      distance = Math.min(end, distance + speed * dt);
      update(p);
      if (distance >= end) cancel(p);
    },
    tick() {},
    frame(camera, p, zoom) {
      const behind = active.at(distance - 7.5 * zoom);
      const ahead = active.at(distance + 5);
      const focus = front.p.clone();
      // Lift the view on steep climbs and look slightly past the lead car.
      const rise = T.MathUtils.smoothstep(focus.y - behind.y, 0, 6 * zoom);
      const shoulder = new V().subVectors(focus, behind).cross(up).normalize();
      camera.position
        .copy(behind)
        .addScaledVector(up, (4.3 + 2.6 * rise) * zoom)
        .addScaledVector(shoulder, 1.2);
      camera.lookAt(focus.lerp(ahead, 0.34 - 0.19 * rise).addScaledVector(up, 1.53));
    },
  };
}
