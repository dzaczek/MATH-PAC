import * as T from 'three';

const V = T.Vector3;
const { PI, sin, cos } = Math;
const steel = 0x203961,
  blue = 0x347caa,
  brass = 0xfda735,
  snow = 0xfff5dc,
  glow = 0xffdf7e;
const paint = [0xf74246, 0x04abc8, 0x9a52dc, 0xfa7234];
const hanger = 2.64,
  wheelRadius = 0.32;
const next = (i) => (i + 1) % 4;
const axis = new V(0, 1, 0);

// Assemble each type of hardware in a single draw call, even on moving cars.
function hardware(root) {
  const box = new T.BoxGeometry();
  const drum = new T.CylinderGeometry(1, 1, 1, 16);
  const lens = new T.SphereGeometry(1, 8, 6);
  const buckets = new Map([
    [box, []],
    [drum, []],
    [lens, []],
  ]);
  const part = (type, parent, x, y, z, w, h, d, color) => {
    const shape = new T.Object3D();
    shape.position.set(x, y, z);
    shape.scale.set(w, h, d);
    buckets.get(type).push({ parent, shape, color });
    return shape;
  };
  const beam = (parent, a, b, diameter, c) => {
    const m = a.clone().lerp(b, 0.5);
    const bar = part(
      drum,
      parent,
      m.x,
      m.y,
      m.z,
      diameter * 0.5,
      a.distanceTo(b) + 0.012,
      diameter * 0.5,
      c,
    );
    bar.quaternion.setFromUnitVectors(axis, b.clone().sub(a).normalize());
  };
  const batches = [];
  function finish() {
    for (const [geo, list] of buckets) {
      const mat =
        geo === lens ? new T.MeshBasicMaterial() : new T.MeshStandardMaterial({ roughness: 0.65 });
      const mesh = new T.InstancedMesh(geo, mat, list.length);
      const moving = [];
      list.forEach(({ parent, shape, color }, i) => {
        shape.updateMatrix();
        mesh.setColorAt(i, new T.Color(color));
        mesh.setMatrixAt(i, shape.matrix);
        if (parent) moving.push({ i, parent, local: shape.matrix });
      });
      // These batches span the whole circuit and move between four distant stations.
      mesh.frustumCulled = false;
      root.add(mesh);
      batches.push({ mesh, moving });
    }
  }
  const temp = new T.Matrix4();
  function update(lightsOnly = false) {
    for (const { mesh, moving } of batches) {
      if (lightsOnly && mesh.geometry !== lens) continue;
      for (const { i, parent, local } of moving)
        mesh.setMatrixAt(i, temp.multiplyMatrices(parent.matrixWorld, local));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return {
    box: (...args) => part(box, ...args),
    drum: (...args) => part(drum, ...args),
    light: (parent, x, y, z, r, c) => part(lens, parent, x, y, z, r, r, r, c),
    beam,
    finish,
    update,
  };
}

function cabin(b, color) {
  // Open-sided ski baskets with a clear view of the passenger from either side.
  const body = new T.Group(),
    wheel = new T.Group();
  body.add(wheel);
  wheel.position.y = hanger + wheelRadius;
  b.drum(body, 0, -0.8, 0, 1.42, 0.34, 1.14, steel);
  b.drum(body, 0, -0.65, 0, 1.51, 0.19, 1.2, color);
  b.drum(body, 0, -0.56, 0, 1.46, 0.06, 1.14, brass);
  b.drum(body, 0, -0.52, 0, 1.33, 0.04, 1.04, blue);
  for (const s of [-1, 1]) {
    b.box(body, 1.26 * s, -0.28, 0, 0.32, 0.52, 1.1, color);
    b.box(body, 1.26 * s, 0.01, 0, 0.36, 0.065, 1.14, snow);
    b.light(body, 1.42 * s, -0.27, 0, 0.115, glow);
    for (const k of [-1, 1]) {
      b.box(body, s * 1.03, -0.31, k * 0.65, 0.64, 0.48, 0.21, color).rotation.y = s * k * 0.62;
      b.beam(body, new V(s * 1.25, -0.46, k * 0.5), new V(s * 1.25, 1.24, k * 0.5), 0.104, steel);
      b.beam(body, new V(s * 1.25, 1.27, k * 0.5), new V(0, hanger - 0.1, 0), 0.115, blue);
      b.light(body, s * 1.25, 1.27, k * 0.5, 0.1, glow);
    }
    b.box(body, s * 1.25, 1.2, 0, 0.29, 0.19, 1.38, color);
    b.box(body, s * 1.25, 1.315, 0, 0.29, 0.065, 1.38, snow);
    b.box(body, 0, 1.24, s * 0.56, 2.52, 0.1, 0.11, color);
    b.box(body, 0, hanger + 0.055, s * 0.225, 0.135, 0.7, 0.095, steel);
    b.drum(wheel, 0, 0, s * 0.14, 0.33, 0.06, 0.33, brass).rotation.x = PI / 2;
    for (let i = 0; i < 3; i++)
      b.box(wheel, 0, 0, s * 0.178, 0.55, 0.06, 0.033, steel).rotation.z = (i * PI) / 3;
  }
  b.drum(wheel, 0, 0, 0, wheelRadius, 0.24, wheelRadius, steel).rotation.x = PI / 2;
  b.drum(wheel, 0, 0, 0, 0.12, 0.58, 0.12, snow).rotation.x = PI / 2;
  return { body, wheel, phase: 0 };
}

function station(b, p, tint) {
  const y = p.y - 0.6;
  b.drum(null, p.x, y - 0.32, p.z, 2.38, 0.67, 2.38, steel);
  b.drum(null, p.x, y + 0.032, p.z, 2.32, 0.043, 2.32, tint);
  b.drum(null, p.x, y + 0.054, p.z, 1.92, 0.04, 1.92, blue);
  const bulbs = new T.Group();
  bulbs.position.set(p.x, y + 0.08, p.z);
  bulbs.updateMatrixWorld(true);
  for (let j = 0; j < 20; j++) {
    const a = (2 * PI * j) / 20;
    b.light(bulbs, 2.11 * cos(a), 0, 2.11 * sin(a), 0.086, j % 2 ? glow : 0x9bfaff);
  }
  return bulbs;
}

// The mast sits off the path. A cantilever supports the cable from below,
// leaving the other side clear for the cabin's suspension frame.
function pylon(b, p, side, floor, tint) {
  const arm = side.clone().multiplyScalar(2.62);
  const x = p.x + arm.x,
    z = p.z + arm.z,
    y = p.y + hanger;
  const height = y - floor;
  b.drum(null, x, (floor + y) / 2, z, 0.2, height + 0.8, 0.2, steel);
  b.drum(null, x, floor + 0.29, z, 0.44, 0.74, 0.44, blue);
  for (let i = 0; i < 3; i++) {
    b.drum(null, x, y - 0.58 * i, z, 0.245, 0.31, 0.245, i === 1 ? snow : tint);
  }
  b.drum(null, x, y + 0.51, z, 0.3, 0.2, 0.3, snow);
  b.light(null, x, y + 0.71, z, 0.18, glow);
  const seat = new V(p.x, y - 0.12, p.z);
  b.beam(null, new V(x, y - 0.12, z), seat, 0.19, steel);
  b.beam(null, new V(x, y - 1.42, z), seat.clone().addScaledVector(side, 0.62), 0.135, brass);
  b.drum(null, p.x, y - 0.11, p.z, 0.23, 0.16, 0.23, brass);
}

// Both the cable mesh and each rider follow this same sampled polyline.
// Each span has two shallow hanging sections joined above a support tower.
function span(b, a, end, index) {
  const top = [0.37, 0.46, 0.54, 0.57][index];
  const crest = a.clone().lerp(end, top);
  crest.y += [7.8, 9, 12.5, 8.8][index];
  const outward = new V(end.z - a.z, 0, a.x - end.x).normalize();
  pylon(b, crest, outward, -5, brass);
  const points = [a],
    arc = [0];
  for (const [lo, hi] of [
    [a, crest],
    [crest, end],
  ]) {
    const steps = 20;
    for (let j = 1; j <= steps; j++) {
      const u = j / steps;
      const p = lo.clone().lerp(hi, u);
      p.y -= 2.2 * u * (1 - u);
      const prev = points.at(-1);
      const cable = new V(0, hanger, 0);
      b.beam(null, prev.clone().add(cable), p.clone().add(cable), 0.095, steel);
      points.push(p);
      arc.push(arc.at(-1) + prev.distanceTo(p));
    }
  }
  const length = arc.at(-1);
  const yaw = Math.atan2(a.z - end.z, end.x - a.x);
  return {
    yaw,
    length,
    at(d, p) {
      let i = 1;
      while (i < arc.length - 1 && arc[i] < d) i++;
      p.lerpVectors(points[i - 1], points[i], (d - arc[i - 1]) / (arc[i] - arc[i - 1]));
    },
  };
}

export function ridgeGondola(group) {
  const stops = [new V(-9, 0.6, 9), new V(-38, 7.6, -4), new V(-6, 18.6, -41), new V(38, 4.6, -4)];
  const b = hardware(group);
  const bulbs = stops.map((p, i) => station(b, p, paint[i]));
  const routes = stops.map((p, i) => {
    const side = [new V(0, 0, -1), new V(-1, 0, 0), new V(-0.3, 0, -0.96), new V(1, 0, 0)][i];
    pylon(b, p, side.normalize(), p.y - 0.6, paint[i]);
    return span(b, p, stops[next(i)], i);
  });
  const cars = paint.map((c) => cabin(b, c));
  b.finish();
  let from = -1,
    elapsed = 0,
    shift = 0;
  const origin = new V();
  function pose(u) {
    cars.forEach(({ body, wheel, phase }, i) => {
      const leg = (i + shift) % 4;
      const line = routes[leg];
      line.at(line.length * u, body.position);
      const turn = routes[next(leg)].yaw - line.yaw;
      body.rotation.y = line.yaw + Math.atan2(sin(turn), cos(turn)) * T.MathUtils.smoothstep(u, 0.91, 1);
      wheel.rotation.z = phase - (line.length * u) / wheelRadius;
      body.updateMatrixWorld(true);
    });
    b.update();
  }
  pose(0);
  const near = (p) =>
    stops.findIndex((q) => Math.abs(p.y - q.y) <= 1 && Math.hypot(p.x - q.x, p.z - q.z) <= 2.8);
  return {
    stops,
    near,
    get active() {
      return from >= 0;
    },
    get destination() {
      return from < 0 ? -1 : next(from);
    },
    start(p) {
      if (from >= 0) return false;
      from = near(p);
      if (from < 0) return false;
      elapsed = 0;
      origin.copy(p);
      return true;
    },
    move(p, dt) {
      if (from < 0) return;
      elapsed += dt;
      const duration = 3.35 + routes[from].length * 0.055;
      const u = T.MathUtils.smoothstep(elapsed, 0.27, duration);
      pose(u);
      p.lerpVectors(
        origin,
        cars[(from + 4 - shift) % 4].body.position,
        T.MathUtils.smoothstep(elapsed, 0, 0.27),
      );
      if (u === 1) {
        p.copy(stops[next(from)]);
        for (const car of cars) car.phase = car.wheel.rotation.z % (2 * PI);
        shift = next(shift);
        from = -1;
      }
    },
    cancel() {
      from = -1;
      pose(0);
    },
    tick(time, p) {
      const active = from >= 0 ? next(from) : near(p);
      bulbs.forEach((ring, i) => {
        ring.rotation.y = time * 0.42;
        ring.position.y = stops[i].y - 0.52 + (i === active ? 0.1 + 0.08 * sin(4 * time) : 0);
        ring.updateMatrixWorld(true);
      });
      if (from < 0) b.update(true);
    },
  };
}
