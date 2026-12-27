import * as T from 'three';
import { blocks } from './blocks.js';

const { sin, cos, hypot, PI } = Math;
const { smoothstep, clamp } = T.MathUtils;
const V = T.Vector3;
const snowy = 0xeaf9ff,
  slate = 0x304472,
  mint = 0x63ffe1,
  amber = 0xffbc40,
  cherry = 0xfa3858;
const height = (x, z) => {
  const a = Math.abs(x);
  const village = 9 * smoothstep(z, 23, 35) * (1 - smoothstep(a, 18, 33));
  const shelf = 1 - smoothstep(hypot(a - 48, z + 4), 12, 20);
  const summit = 18 * (1 - smoothstep(hypot(x, z + 45), 10, 26));
  const foothills = (1 - smoothstep(hypot(a - 29, z + 24), 4, 13)) * 4 * smoothstep(-z, 18, 24);
  const drift =
    smoothstep(Math.max(a - 31, Math.abs(z) - 22), 0, 11) *
    (0.68 + 0.52 * sin(0.26 * x) * cos(0.22 * z) + 0.47 * cos(0.42 * x + z * 0.18));
  return Math.max(village, shelf * (x < 0 ? 7 : 4), summit, foothills, drift);
};

// Render and sample the same triangles: even the steeper approaches meet the snow exactly.
export function snowSurface(group) {
  const W = 132,
    D = 108,
    dx = 2 * W + 1,
    rows = D * 2 + 1;
  const heights = new Float32Array(dx * rows);
  const positions = [],
    colors = [],
    indices = [];
  const tint = new T.Color(),
    light = new T.Color(0xe4f6ff),
    blue = new T.Color(0x86b9ee),
    rock = new T.Color(0x435f9c);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < dx; i++) {
      const x = (i - W) * 0.5,
        z = (j - D) * 0.5,
        k = j * dx + i;
      const h = (heights[k] = height(x, z));
      positions.push(x, h, z);
      const slope = hypot(height(x + 0.5, z) - height(x - 0.5, z), height(x, z + 0.5) - height(x, z - 0.5));
      const shade =
        0.2 +
        0.09 * cos(x * 0.67 + z * 0.25) +
        0.12 * sin(z * 1.35 + x * 0.2) +
        0.18 * sin(x * 0.38) * cos(z * 0.38);
      tint
        .copy(light)
        .lerp(blue, clamp(shade, 0, 0.7))
        .lerp(rock, smoothstep(slope, 0.48, 1.35));
      if (h === 0 && Math.hypot(x * 0.75, z) < 10)
        tint.lerp(new T.Color(0x4abde3), 0.52 + 0.08 * cos(x * 2 + z));
      colors.push(tint.r, tint.g, tint.b);
      if (i && j) indices.push(k - dx - 1, k - 1, k - dx, k - dx, k - 1, k);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const terrain = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  terrain.receiveShadow = true;
  group.add(terrain);
  function ground(x, z) {
    const u = clamp(x * 2 + W, 0, dx - 1.00001),
      v = clamp(z * 2 + D, 0, rows - 1.00001);
    const i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j,
      k = i + j * dx;
    if (a + b <= 1) return heights[k] * (1 - a - b) + heights[k + 1] * a + heights[k + dx] * b;
    return heights[k + 1] * (1 - b) + heights[k + dx] * (1 - a) + heights[k + dx + 1] * (a + b - 1);
  }
  const { part, finish } = blocks(group);
  for (const s of [-1, 1]) {
    for (let i = -54; i <= 54; i++) {
      const y = ground(s * 66, i);
      part(s * 65.6, (y - 6) / 2, i, 1.1, y + 5.9, 1.03, slate);
    }
    for (let i = -66; i <= 66; i++) {
      const y = ground(i, 54 * s);
      part(i, (y - 6) / 2, 53.6 * s, 1.03, y + 5.9, 1.1, slate);
      if (i % 3 === 0) part(i, y + 0.06, 53.3 * s, 0.35, 0.55, 0.44, 0xacecff);
    }
    // Mountain beacons along the start and the winding alpine trail.
    for (const [x, z] of [
      [3, 34],
      [4.4, 29],
      [6, 24],
      [4, 7],
      [6, -8],
      [13, -24],
      [11, -30],
      [9, -36],
    ]) {
      const h = ground(x * s, z);
      part(x * s, h + 0.76, z, 0.27, 1.52, 0.27, slate);
      part(x * s, h + 1.6, z, 0.43, 0.48, 0.43, amber);
      part(x * s, h + 1.93, z, 0.52, 0.2, 0.52, snowy);
    }
    for (let j = 0; j < 6; j++) {
      const x = s * (2.25 + 0.3 * sin(j)),
        z = 36 + j * 1.28;
      part(x, 9.038, z, 0.21, 0.08, 0.72, 0x86c9ee).rotation.y = -s * 0.18;
    }
  }
  finish();
  return ground;
}

// A transparent ribbon driven by the very spline used for the sled.
function flume(group, waypoints, width, colors, ground) {
  const curve = new T.CatmullRomCurve3(waypoints.map((v) => new V(...v)));
  const { part, finish } = blocks(group);
  const steps = Math.ceil(curve.getLength() / 0.48);
  const points = curve.getSpacedPoints(steps);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      mid = a.clone().lerp(b, 0.5),
      v = b.clone().sub(a);
    const len = v.length();
    v.normalize();
    const yaw = -Math.atan2(v.z, v.x),
      pitch = Math.asin(v.y);
    function rib(side, h, w, thick, c, extra = 0.14) {
      part(mid.x - v.z * side, mid.y + h, mid.z + v.x * side, len + extra, thick, w, c).rotation.set(
        0,
        yaw,
        pitch,
        'YXZ',
      );
    }
    rib(0, -0.17, width, 0.31, colors[0]);
    for (const s of [-1, 1]) {
      rib(s * width * 0.5, 0.07, 0.17, 0.56, colors[1]);
      rib(s * width * 0.5, 0.4, 0.19, 0.12, i % 12 < 6 ? colors[2] : snowy);
      rib(s * width * 0.32, 0.006, 0.062, 0.025, snowy);
    }
    if (i % 19 === 0) {
      const base = ground(mid.x, mid.z);
      if (mid.y - base > 1.5 && (Math.abs(mid.x) > 6 || mid.z < 10 || mid.z > 24)) {
        part(mid.x, (mid.y + base) / 2 - 0.2, mid.z, 0.5, mid.y - base, 0.5, slate);
        rib(0, -0.42, width + 0.3, 0.23, slate);
      }
    }
  }
  finish();
  return curve;
}
export function ridgeRides(group, ground) {
  const first = flume(
    group,
    [
      [0, 9.08, 34],
      [0, 9.2, 31],
      [-1.85, 8.6, 26],
      [-2.65, 7, 22],
      [0, 5.95, 17],
      [2, 3.8, 13],
      [1.1, 1.14, 10],
      [0, 0.09, 8],
    ],
    3.35,
    [0x45cce9, 0x2071c9, amber],
    ground,
  );
  const spiral = flume(
    group,
    [
      [0, 18.16, -43],
      [5, 18.3, -43],
      [11, 18, -45],
      [19, 16.9, -49],
      [29, 15.7, -47],
      [34, 14.4, -40],
      [31, 13.4, -33],
      [23, 12.4, -31],
      [17, 11.4, -36],
      [18, 10.2, -43],
      [26, 9, -45],
      [34, 8.5, -39],
      [37, 7.8, -30],
      [34, 6.6, -25],
      [28, 4.1, -24],
    ],
    3.1,
    [0x94f8ed, 0x246cc9, 0xff5587],
    ground,
  );
  const sled = new T.Group();
  group.add(sled);
  const { part, finish } = blocks(sled);
  for (const s of [-1, 1]) {
    part(0.53 * s, 0.095, 0, 0.13, 0.15, 2.4, slate);
    part(0.53 * s, 0.27, -1.23, 0.14, 0.15, 0.57, slate).rotation.x = 0.78;
    for (const z of [-0.68, 0.68]) part(0.53 * s, 0.23, z, 0.13, 0.31, 0.16, amber);
    part(0.62 * s, 0.44, 0, 0.13, 0.22, 1.98, cherry);
  }
  for (let i = -2; i <= 2; i++) part(0.23 * i, 0.36, 0, 0.214, 0.16, 1.9, i % 2 ? cherry : 0xff8250);
  finish();
  sled.visible = false;
  const launch = new V(-18, ground(-18, 5), 5);
  const landing = new V(-47, 7, 4.5);
  const spring = new T.Group();
  group.add(spring);
  spring.position.copy(launch);
  for (const [r, h, y, c] of [
    [1.63, 0.32, 0.16, slate],
    [1.3, 0.28, 0.4, amber],
    [1.07, 0.06, 0.57, cherry],
  ]) {
    const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 12), new T.MeshStandardMaterial({ color: c }));
    m.position.y = y;
    spring.add(m);
  }
  const launchers = blocks(spring);
  for (const s of [-1, 1]) launchers.part(0, 0.63, s * 0.32, 0.15, 0.06, 0.87, snowy).rotation.y = s * 0.75;
  launchers.finish();
  const lift = new T.Group();
  group.add(lift);
  const bottom = new V(0, ground(0, -23), -23),
    top = new V(0, 18, -35);
  const deck = blocks(lift);
  deck.part(0, -0.16, 0, 3.7, 0.32, 3.3, slate);
  deck.part(0, 0.035, 0, 3.6, 0.12, 3.2, 0x23cac5);
  for (const s of [-1, 1]) {
    deck.part(1.7 * s, 0.54, 0, 0.1, 0.11, 3.14, amber);
    for (const z of [-1.46, 1.46]) deck.part(1.7 * s, 0.28, z, 0.12, 0.6, 0.12, snowy);
    deck.part(s * 0.34, 0.132, 0, 0.95, 0.07, 0.23, snowy).rotation.y = -s * 0.69;
  }
  deck.finish();
  lift.position.copy(bottom);
  const supports = blocks(group);
  for (const s of [-1, 1]) {
    supports.part(2.2 * s, 10, -23, 0.35, 20, 0.36, slate);
    supports.part(2.2 * s, 20, -23, 0.55, 0.7, 0.56, amber);
  }
  supports.finish();
  let active = null,
    elapsed = 0,
    origin = new V(),
    duration = 0;
  function start(kind, p) {
    active = kind;
    elapsed = 0;
    origin.copy(p);
    duration = { sled: 3.5, spiral: 7, spring: 2.1, lift: 4.6 }[kind];
    sled.visible = kind === 'sled' || kind === 'spiral';
  }
  function cancel() {
    active = null;
    sled.visible = false;
    lift.position.copy(bottom);
  }
  function move(p, dt) {
    elapsed += dt;
    const u = clamp(elapsed / duration, 0, 1);
    const t = smoothstep(u, 0, 1);
    if (sled.visible) {
      const curve = active === 'sled' ? first : spiral;
      const progress = u * 0.48 + t * 0.52;
      const v = curve.getTangentAt(progress);
      sled.position.copy(curve.getPointAt(progress));
      sled.rotation.set(Math.asin(v.y), Math.atan2(-v.x, -v.z), 0, 'YXZ');
      p.copy(sled.position);
      p.y += 1.02;
      p.lerp(origin, 1 - smoothstep(u, 0, 0.11));
    } else if (active === 'spring') {
      p.lerpVectors(origin, landing, t);
      p.y += sin(PI * u) * 12 + t * 0.6;
    } else {
      lift.position.copy(bottom);
      lift.position.y += smoothstep(u, 0, 0.64) * 18;
      lift.position.z += (top.z - bottom.z) * smoothstep(u, 0.64, 1);
      p.copy(lift.position);
      p.y += 0.72;
      p.lerp(origin, 1 - smoothstep(u, 0, 0.12));
    }
    if (u === 1) {
      cancel();
      p.y = ground(p.x, p.z) + 0.6;
    }
  }
  return {
    start,
    cancel,
    move,
    launch,
    bottom,
    get active() {
      return active;
    },
  };
}
