import * as T from 'three';
import { trainModel } from './journeys.js';
const V = T.Vector3;
const blue = 0x19baff,
  gold = 0xffba24,
  steel = 0x32405c;
const letters = 'ABCD';

export function railwayLoop(root, part, variant) {
  const x = [25, 27, 24][variant],
    z = [17, 16, 18][variant];
  const stops = [new V(0, 0, z), new V(x, 0, 0), new V(0, 0, -z), new V(-x, 0, 0)];
  const levers = [];
  const stations = stops.map((p, i) => {
    const outward = p.clone().normalize(),
      along = new V(outward.z, 0, -outward.x);
    function block(a, y, b, w, h, d, color) {
      // Recess the station canopy so the locomotive remains visible from the path.
      const m = p
        .clone()
        .addScaledVector(along, a)
        .addScaledVector(outward, b >= 2.7 ? b + 1.65 : b);
      part(m.x, y, m.z, w, h, d, color).rotation.y = (i * Math.PI) / 2;
    }
    block(0, 0.1, -2.62, 9, 0.2, 2.76, 0xecc899);
    block(0, 0.24, -1.47, 9, 0.08, 0.23, gold);
    for (const a of [-3.6, 3.6]) {
      block(a, 1.48, 2.7, 0.26, 2.96, 0.26, steel);
      block(a, 2.76, 2.7, 0.47, 0.54, 0.47, 0xfff284);
    }
    block(0, 0.12, 1.99, 8.5, 0.24, 1.86, 0xecc899);
    block(0, 0.35, 2.8, 8.5, 0.7, 2.9, 0xc86442);
    block(0, 2.02, 3.6, 6, 2.7, 0.41, 0xffe6aa);
    for (const a of [-2, 0, 2]) block(a, 1.85, 3.37, 1.33, 1.6, 0.18, 0x245581);
    for (let n = -4; n <= 4; n++) block(n, 3.43, 2.9, 0.99, 0.24, 3.55, n % 2 ? 0xfff5e6 : 0xdf4143);
    const lever = new T.Group();
    lever.position.copy(p).addScaledVector(along, 4.8).addScaledVector(outward, 2);
    lever.rotation.order = 'YXZ';
    lever.rotation.y = (i * Math.PI) / 2;
    root.add(lever);
    block(4.8, 0.22, 2, 0.95, 0.44, 0.95, steel);
    part(0, 0.82, 0, 0.14, 1.64, 0.14, steel, lever);
    const knob = part(0, 1.63, 0, 0.54, 0.54, 0.54, gold, lever);
    levers.push({ lever, knob });
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#182951';
    ctx.beginPath();
    ctx.arc(48, 48, 45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffcb53';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = 'white';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(letters[i], 48, 71);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const label = new T.Sprite(new T.SpriteMaterial({ map }));
    label.position.copy(p).addScaledVector(outward, 4.45);
    label.position.y = 4.75;
    label.scale.setScalar(2);
    root.add(label);
    return p.clone().addScaledVector(outward, -2.75);
  });
  // Each pair of stops shares a straight approach. The outer track takes the scenic route.
  const routes = stops.map((p, i) => {
    const end = stops[(i + 1) % 4],
      signX = Math.sign(p.x || end.x),
      signZ = Math.sign(p.z || end.z);
    const toward = (a, b) => a.clone().addScaledVector(b.clone().normalize(), 4);
    return [-1, 1].map((side) => {
      const outer = side > 0;
      const bend = new V(signX * x * (outer ? 0.94 : 0.62), 0, signZ * z * (outer ? 1.12 : 0.72));
      if (variant === 1 && outer) bend.x += signX * 2;
      const curve = new T.CatmullRomCurve3([p, toward(p, end), bend, toward(end, p), end]);
      const length = curve.getLength(),
        steps = Math.ceil(length / 0.83);
      // The gold branch climbs a viaduct. Keep the station throats level on both ends.
      const rise = outer ? [3.5, 4.6, 3.8][variant] : 0;
      const height = (u) => rise * Math.sin(Math.PI * T.MathUtils.clamp((u - 0.14) / 0.72, 0, 1)) ** 2;
      const points = curve.getSpacedPoints(steps);
      points.forEach((v, j) => (v.y = height(j / steps)));
      for (let j = 0; j < steps; j++) {
        const a = points[j],
          b = points[j + 1],
          mid = a.clone().lerp(b, 0.5);
        const dir = b.clone().sub(a).normalize(),
          angle = -Math.atan2(dir.z, dir.x);
        const segment = (offset, y, w, h, d, color) => {
          const piece = part(mid.x - dir.z * offset, mid.y + y, mid.z + dir.x * offset, w, h, d, color);
          piece.rotation.set(0, angle, Math.asin(dir.y), 'YXZ');
        };
        if (mid.y > 0.18) {
          segment(0, -0.17, 1.06, 0.37, 2.38, steel);
          if (j % 5 === 0)
            part(mid.x, mid.y / 2 - 0.09, mid.z, 0.72, mid.y, 1.42, 0x966449).rotation.y = angle;
          for (const s of [-1, 1]) {
            segment(s * 1.14, 0.65, 1.03, 0.12, 0.12, gold);
            if (j % 2 === 0) segment(s * 1.14, 0.28, 0.13, 0.8, 0.13, steel);
          }
        }
        // Offset the two ballast layers slightly where tracks converge.
        segment(0, outer ? 0.024 : 0.018, 1.08, 0.04, 2.13, 0x746976);
        segment(0, outer ? 0.075 : 0.068, 0.28, 0.085, 2.03, 0x94593c);
        for (const s of [-1, 1]) {
          segment(s * 0.66, outer ? 0.159 : 0.151, 0.97, 0.112, 0.111, 0xd4e1f4);
          if (j > 6 && j < steps - 7) segment(s * 1.04, 0.071, 1, 0.05, 0.12, outer ? gold : blue);
        }
      }
      return { curve, length, points, height };
    });
  });
  const engine = new T.Group();
  root.add(engine);
  const { cars, animate } = trainModel(root, engine, part, true);
  let stop = 0,
    selected = 1,
    track = routes[0][1],
    previous = routes[3][1],
    distance = 0,
    wait = 7;
  let aboard = false,
    request = -1,
    leave = false,
    travel = 0,
    elapsed = 0;
  function pose() {
    cars.forEach((car, i) => {
      const s = distance - 3.1 * i;
      const line = s < 0 ? previous : track;
      const u = (s < 0 ? 1 : 0) + s / line.length;
      car.position.copy(line.curve.getPointAt(u));
      car.position.y = 0.21 + line.height(u);
      const tangent = line.curve.getTangentAt(u);
      const pitch = Math.atan2(line.height(u + 0.002) - line.height(u - 0.002), line.length * 0.004);
      car.rotation.set(0, -Math.atan2(tangent.z, tangent.x), pitch, 'YXZ');
    });
    animate(travel, elapsed * 1.4);
  }
  pose();
  const near = (p) => stations.findIndex((q) => Math.hypot(p.x - q.x, p.z - q.z) < 4.2 && p.y < 2.1);
  function board() {
    aboard = true;
    request = -1;
    leave = false;
    wait = 3.5;
  }
  function exit(p) {
    aboard = false;
    leave = false;
    p.copy(stations[stop]);
    p.y = 0.8;
    wait = 4;
  }
  function use(p) {
    if (aboard) {
      if (wait > 0) exit(p);
      else leave = !leave;
    } else {
      const i = near(p);
      if (i < 0) return;
      if (wait > 0 && i === stop) board();
      else request = request === i ? -1 : i;
    }
  }
  function move(p, dt) {
    elapsed += dt;
    for (const { lever, knob } of levers) {
      lever.rotation.z = T.MathUtils.damp(lever.rotation.z, selected ? 0.57 : -0.57, 9, dt);
      knob.material.color.setHex(selected ? gold : blue);
    }
    if (request >= 0 && near(p) !== request) request = -1;
    if (wait > 0) {
      wait = Math.max(0, wait - dt);
      if (request >= 0) wait = 0;
      if (!wait) track = routes[stop][selected];
    }
    if (!wait) {
      const speed =
        request >= 0 ? 32 : Math.min(10, 3 + distance * 1.6, 3 + (track.length - distance) * 1.6);
      const step = Math.min(track.length - distance, speed * dt);
      distance += step;
      travel += step;
      if (distance >= track.length) {
        previous = track;
        distance = 0;
        stop = (stop + 1) % 4;
        track = routes[stop][selected];
        wait = aboard ? 4 : 2.4;
        if (request === stop) board();
        if (leave) exit(p);
      }
    }
    pose();
    if (aboard) {
      p.copy(cars[1].position);
      p.y += 2.68;
    }
  }
  return {
    routes,
    stations,
    near,
    move,
    use,
    engine,
    cancel() {
      aboard = false;
      leave = false;
      request = -1;
    },
    setTrack(sign) {
      if (wait) selected = sign === -1 ? 0 : 1;
    },
    get aboard() {
      return aboard;
    },
    get waiting() {
      return wait > 0;
    },
    get gold() {
      return !!selected;
    },
    get stop() {
      return stop;
    },
    get calling() {
      return request >= 0;
    },
    get leaving() {
      return leave;
    },
    get destination() {
      return letters[(stop + 1) % 4];
    },
  };
}
