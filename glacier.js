import * as T from 'three';
import { t } from './i18n.js';
const { PI, sin, cos } = Math;
const V = T.Vector3;
const snow = 0xfffbef,
  blue = 0x284487,
  ice = 0x5ddff9,
  gold = 0xffb52c,
  scarlet = 0xe83755;

export function iceRidge({ group, part, mesh, terrace, tree, pad, flip }) {
  const stops = [
    { point: new V(-10 * flip, 0.6, 12), name: 'ridgeBase', icon: '🚡' },
    { point: new V(-46 * flip, 0.6, 8), name: 'ridgeFort', icon: '🏰' },
    { point: new V(0, 0.6, -35), name: 'ridgeSpace', icon: '🔭' },
    { point: new V(46 * flip, 0.6, 8), name: 'ridgeLake', icon: '💎' },
  ];
  // Walkable stairs up to the ramparts, with a second route via the springs.
  for (let i = 0; i < 4; i++) terrace(-46, 4 - i * 3, 6, 3, 1.35 * (i + 1), i % 2 ? snow : ice);
  terrace(-46, -11, 19, 9, 5.4);
  for (const x of [-54, -38]) {
    for (const z of [-14, -8]) {
      terrace(x, z, 3.8, 3.8, 7.2, ice);
      const px = x * flip;
      mesh(new T.ConeGeometry(2.85, 4, 8), blue, px, 9.2, z);
      part(px, 11.8, z, 0.11, 2, 0.11, gold);
      part(px + 0.82, 12.35, z, 1.6, 0.85, 0.14, scarlet);
      for (const s of [-1, 1]) part(px + s * 0.8, 6, z + 1.93, 0.48, 1.1, 0.12, blue);
    }
    pad(x, 1);
  }
  for (let j = -5; j <= 5; j++) part((-46 + j * 1.35) * flip, 5.94, -15, 0.82, 1.1, 0.72, ice);
  for (let j = -2; j <= 2; j++) part((-46 + j * 2.35) * flip, 3, -6.45, 0.76, 2.7, 0.12, blue);
  // Frozen lagoon with faceted geodes and a sequence of arches.
  const lake = mesh(new T.CylinderGeometry(11, 11, 0.05, 48), 0x51c4ec, 46 * flip, 0.02, -7);
  lake.scale.z = 1.28;
  for (let i = 0; i < 5; i++) {
    const z = 2 - i * 4;
    for (const s of [-1, 1]) {
      const x = 46 * flip + 4.4 * s;
      part(x, 1.8, z, 1, 3.6, 1.2, ice);
      part(x - s * 0.72, 4.3, z, 0.96, 2.73, 1.18, snow).rotation.z = s * 0.62;
      part(x, 2.6, z, 1.18, 0.4, 1.37, gold);
    }
    part(46 * flip, 5.35, z, 6.6, 0.7, 1.28, ice);
    part(46 * flip, 5.8, z, 6.8, 0.26, 1.37, snow);
  }
  for (let i = 0; i < 42; i++) {
    const a = PI * 0.72 + (4.8 * i) / 41,
      h = 2 + 5 * cos(31 * i) ** 2;
    const gem = mesh(
      new T.OctahedronGeometry(1),
      [0x43c9eb, 0x9272ed, 0x81ffdc][i % 3],
      46 * flip + 11 * cos(a),
      h * 0.29,
      -7 + 14 * sin(a),
    );
    gem.scale.set(1.48, h * 0.78, 1.48);
    gem.rotation.z = 0.38 * cos(i);
    gem.material.flatShading = true;
  }
  // Observatory on the north ridge, telescope pointing up above the trees.
  terrace(0, -43, 15, 9, 1.5);
  terrace(0, -37.5, 6, 2, 0.74);
  const dome = mesh(new T.SphereGeometry(3.9, 24, 12, 0, PI * 2, 0, PI / 2), blue, 0, 1.5, -44);
  const scope = new T.Group();
  dome.add(scope);
  scope.rotation.z = -0.92;
  for (const [y, r, h, c] of [
    [4.5, 1.15, 5, snow],
    [6.8, 1.32, 0.56, gold],
    [7.15, 0.97, 0.18, 0x175c88],
    [3.6, 1.2, 0.3, scarlet],
  ])
    mesh(new T.CylinderGeometry(r, r, h, 18), c, 0, y, 0, scope);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const x = s * (12 + 2.25 * i);
      tree(x, -45 + 5 * sin(7 * i), 0.86 + 0.44 * cos(4 * i));
      tree(x, 43 + 3 * cos(5 * i), 1 + 0.45 * cos(i));
      if (i < 14) tree(s * (60 + 2 * sin(7 * i)), i * 4 - 29, 1 + 0.3 * sin(i));
    }
    // Southern snow park, two paths of ascending steps with launch pads.
    for (let j = 0; j < 5; j++)
      terrace(s * (9 + j * 4), 33 + sin(j * 2) * 2, 4, 4, 1.41 * (1 + j), j % 2 ? ice : snow);
    pad(s * 25, 27);
    for (let j = 0; j < 7; j++) {
      const x = s * (31 + j * 4.5);
      tree(x, 32 + 4 * sin(j), 1.2);
      part(x, 1, 36, 1.1, 2, 1.1, blue);
      part(x, 2.3, 36, 1.4, 0.74, 1.4, gold);
    }
  }
  // Snow paths between the railway and the cable car, with paired trail markers.
  for (const s of [-1, 1]) {
    part(39 * s, 0.018, 8, 14, 0.034, 3, 0xa0def4);
    for (let i = 0; i < 5; i++) {
      const x = s * (33 + i * 2.9);
      part(x, 0.06, 8, 1.45, 0.05, 0.22, snow);
      for (const z of [6.18, 9.82]) {
        part(x, 0.52, z, 0.23, 1.06, 0.22, blue);
        part(x, 1.08, z, 0.4, 0.32, 0.4, gold);
        part(x, 1.3, z, 0.43, 0.14, 0.43, snow);
      }
    }
    for (let j = 0; j < 7; j++) {
      tree(s * (8 + 3 * j), -30 + 1.6 * cos(j * 2.6), 1.2 + 0.34 * cos(j * 4));
      tree(s * (36 + 3 * j), 19 + 2 * sin(8 * j), 1.4 + 0.3 * sin(7 * j));
    }
    for (let j = 0; j < 4; j++) {
      const x = s * (21 + 9 * j),
        z = -37 + 3 * cos(j);
      part(x, 1.44, z, 5, 2.9, 4, 0xab5541);
      part(x, 1.05, z + 2, 1.16, 2.1, 0.12, blue);
      for (const k of [-1, 1]) {
        part(x + 1.6 * k, 1.54, z + 2, 0.84, 0.87, 0.13, gold);
        part(x + 1.5 * k, 3.56, z, 3.7, 0.53, 5.2, blue).rotation.z = -k * 0.48;
        part(x + 1.5 * k, 3.88, z, 3.7, 0.23, 5.2, snow).rotation.z = -k * 0.48;
      }
      part(x + 1.9, 4.14, z, 0.73, 1.8, 0.78, scarlet);
    }
  }
  part(0, 0.016, -29, 3.5, 0.03, 11, 0xa0def4);
  for (let i = 0; i < 5; i++) part(0, 0.04, -24 - i * 2.2, 0.22, 0.036, 1.26, snow);
  // One cable circuit with walk-off platforms. Use the same height profile for car and cable.
  function sample(i, u) {
    const p = stops[i].point.clone().lerp(stops[(i + 1) % stops.length].point, u);
    p.y += 1.02 + 11.5 * sin(PI * u);
    return p;
  }
  const cars = stops.map(({ point: p }, i) => {
    for (const s of [-1, 1]) {
      part(p.x + 2.1 * s, 2.22, p.z, 0.28, 4.44, 0.32, blue);
      part(p.x + 2.1 * s, 4.56, p.z, 0.6, 0.51, 0.6, gold);
    }
    part(p.x, 4.16, p.z, 4.6, 0.46, 0.54, blue);
    part(p.x, 0.055, p.z, 4.6, 0.11, 3.5, 0xf5b35a);
    for (let j = 0; j < 40; j++) {
      const a = sample(i, j / 40),
        b = sample(i, (j + 1) / 40),
        mid = a.clone().lerp(b, 0.5),
        v = b.sub(a);
      part(mid.x, mid.y + 2.55, mid.z, v.length() + 0.045, 0.11, 0.11, blue).rotation.set(
        0,
        -Math.atan2(v.z, v.x),
        Math.asin(v.normalize().y),
        'YXZ',
      );
    }
    const car = new T.Group();
    group.add(car);
    part(0, -0.8, 0, 2.9, 0.45, 2.35, scarlet, car);
    for (const s of [-1, 1]) {
      part(1.34 * s, 1.38, 0, 0.32, 0.23, 2.43, scarlet, car);
      part(1.34 * s, 1.52, 0, 0.32, 0.1, 2.43, snow, car);
      part(0, 1.38, s * 1.1, 2.8, 0.2, 0.17, scarlet, car);
      part(s * 0.67, 1.97, 0, 0.12, 1.82, 0.15, blue, car).rotation.z = s * 0.87;
    }
    for (const s of [-1, 1]) {
      part(1.32 * s, -0.28, 0, 0.21, 0.65, 2.35, gold, car);
      for (const k of [-1, 1]) part(1.32 * s, 0.41, k, 0.14, 1.8, 0.14, blue, car);
    }
    car.position.copy(sample(i, 0));
    return car;
  });
  let from = -1,
    elapsed = 0;
  const near = (p) => stops.findIndex(({ point }) => p.distanceTo(point) < 2.4);
  const next = (i) => stops[(i + 1) % stops.length];
  const places = stops
    .slice(1)
    .map(({ point, icon, name }) => ({
      point: point.clone().add(new V(0, 0, name === 'ridgeSpace' ? -4 : -15)),
      icon,
      name,
      seen: false,
    }));
  function cancel() {
    if (from >= 0) cars.forEach((car, i) => car.position.copy(sample(i, 0)));
    from = -1;
  }
  return {
    stops,
    places,
    get active() {
      return from >= 0;
    },
    label(p) {
      const i = near(p);
      return i < 0 || from >= 0 ? '' : '🚡 ' + t(next(i).name);
    },
    start(p) {
      const i = near(p);
      if (i < 0 || from >= 0) return false;
      from = i;
      elapsed = 0;
      return true;
    },
    cancel,
    ride(p, dt) {
      elapsed += dt;
      const u = T.MathUtils.smoothstep(elapsed, 0, 6.4);
      const car = cars[from];
      cars.forEach((c, i) => c.position.copy(sample(i, u)));
      p.copy(car.position);
      if (u === 1) {
        p.copy(next(from).point);
        p.z += 1.76;
        cancel();
      }
    },
    visit(p) {
      const place = places.find((q) => !q.seen && Math.hypot(p.x - q.point.x, p.z - q.point.z) < 3.7);
      if (place) place.seen = true;
      return !!place;
    },
    guide(p) {
      if (from >= 0) return '🚡 ' + t(next(from).name);
      const q = places.find((q) => Math.hypot(p.x - q.point.x, p.z - q.point.z) < 11);
      return q
        ? q.icon +
            ' ' +
            t(q.name) +
            '  ·  ⭐ ' +
            places.filter((q) => q.seen).length +
            ' / ' +
            places.length
        : '';
    },
    tick(time) {
      scope.rotation.y = time * 0.2;
      dome.rotation.y = sin(0.4 * time) * 0.55;
    },
  };
}
