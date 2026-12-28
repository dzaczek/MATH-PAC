import * as T from 'three';
import { blocks } from './blocks.js';
import { t } from './i18n.js';
import { reduced } from './camera.js';
const V = T.Vector3;
const { sin, cos, PI } = Math;
const { clamp, smoothstep } = T.MathUtils;
const blue = 0x203856,
  gold = 0xffc549,
  cream = 0xfff0ce;
const sideways = (p) => new T.Vector2(p.x, -p.y);

function fixture(root, position) {
  const group = new T.Group();
  group.position.copy(position);
  root.add(group);
  return { group, ...blocks(group) };
}

function pine(box, x, y, z, h) {
  box(x, y + h * 0.24, z, 0.46, h * 0.56, 0.46, 0x71412e);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.68 - 0.14 * i);
    box(
      x,
      y + h * (0.47 + i * 0.22),
      z,
      w,
      0.34 * h,
      w,
      i === 2 ? 0xf8fdff : i === 1 ? 0x2cc584 : 0x15836a,
    ).rotation.y = i * 0.4;
  }
}

// Sweep a cross-section along a route, sharing the same samples at every
// join. Flat colour bands remain crisp on turns without overlapping planks.
function sweep(root, path, sections, profile) {
  const vertices = [],
    colors = [];
  let previous;
  for (let i = 0; i <= sections; i++) {
    const p = path.getPointAt(i / sections),
      v = path.getTangentAt(i / sections);
    const across = new V(-v.z, 0, v.x).normalize();
    const row = profile.map(([x, y]) =>
      p
        .clone()
        .addScaledVector(across, x)
        .setY(p.y + y),
    );
    if (previous) {
      for (let j = 0; j < row.length - 1; j++) {
        const color = profile[j][2],
          swatch = new T.Color(typeof color === 'function' ? color(i - 1) : color);
        for (const pt of [previous[j], previous[j + 1], row[j], previous[j + 1], row[j + 1], row[j]]) {
          vertices.push(pt.x, pt.y, pt.z);
          colors.push(swatch.r, swatch.g, swatch.b);
        }
      }
    }
    previous = row;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  root.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })));
}

function spiral(root, box, top, side) {
  const centre = top.x + side * 3;
  const points = [new V(top.x, top.y, -1.7)];
  for (let i = 0; i < 10; i++) {
    const a = (PI * i) / 20;
    points.push(new V(centre - side * 3 * cos(a), top.y, -3.5 - 3 * sin(a)));
  }
  for (let i = 0; i <= 200; i++) {
    const u = i / 200,
      a = 3.55 * PI * u;
    points.push(new V(centre + side * 8.5 * sin(a), top.y * (1 - smoothstep(u, 0, 1)), -15 + 8.5 * cos(a)));
  }
  const path = new T.CatmullRomCurve3(points);
  const stripes = [0xff5875, 0xff983a, 0xffdc37, 0x5bcf75, 0x41bcef, 0xa46df2];
  const purple = 0x9844c3;
  sweep(root, path, 240, [
    [-1.97, -0.34, purple],
    [-1.97, 0.74, cream],
    [-1.66, 0.74, purple],
    [-1.66, 0, (i) => stripes[Math.floor(i / 7) % 6]],
    [1.66, 0, purple],
    [1.66, 0.74, cream],
    [1.97, 0.74, purple],
    [1.97, -0.34, 0x723298],
    [-1.97, -0.34],
  ]);
  // Cantilever from the inside to keep the lower turn clear.
  for (const p of path.getSpacedPoints(17)) {
    if (p.z > -7 || p.y < 2) continue;
    const support = p.clone().lerp(new V(centre, p.y, -15), 0.5);
    box(support.x, p.y / 2 - 1, support.z, 0.68, p.y + 1.4, 0.68, 0x665076);
    box((p.x + support.x) / 2, p.y - 0.72, (p.z + support.z) / 2, 4.6, 0.76, 0.76, gold).rotation.y =
      -Math.atan2(p.z - support.z, p.x - support.x);
  }
  return path;
}

export function buildSummit(root, box, level, count) {
  const side = level % 2 ? 1 : -1;
  const landings = Array.from(
    { length: 11 },
    (_, i) => new V(side * (6 - Math.abs(3 - (i % 6)) * 4), 2.5 * i, 0),
  );
  const spawn = landings[0].clone().setY(0.6),
    slots = landings.slice(1);
  box(0, -2.25, -5, 130, 3, 118, 0x91cf6e);
  for (const [i, p] of landings.entries()) {
    const color = i % 3 === 0 ? 0xffba39 : 0xd98657;
    box(p.x, p.y - 0.5, 0, 3.86, 0.8, 3.4, color);
    box(p.x, p.y - 0.2, 0, 3.98, 0.4, 3.56, i >= 7 ? 0xf0fbff : 0x91e061);
    for (const s of [-1, 1]) {
      box(p.x + s, p.y - 0.53, 1.71, 0.42, 0.3, 0.16, cream);
      box(p.x + s * 1.65, p.y - 0.5, 0, 0.21, 1, 3.65, 0x764939);
    }
    if (i === 0) {
      box(p.x + side * 1.52, p.y + 1.5, -1.34, 0.12, 3, 0.12, blue);
      box(p.x + side * 2.35, p.y + 2.55, -1.34, 1.57, 0.96, 0.16, 0xfc4867);
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const h = 12 + 11 * sin(i * 1.2 + level);
      const x = s * (24 + (i % 4) * 4),
        z = -i * 4;
      box(x, h / 2 - 2, z, 7, h + 2, 7, 0x847595);
      box(x, h - 1, z, 7.3, 0.8, 7.3, h > 16 ? 0xf6ffff : 0x9fe366);
      pine(box, x, h - 0.75, z, 3 + 1.9 * cos(i));
    }
    for (let i = 0; i < 5; i++) pine(box, s * (8 + i * 2), -0.78, -3 + (i % 3), 6 + 3 * sin(i));
  }
  for (let i = 0; i < 24; i++) {
    const x = -46 + 4 * i,
      h = 21 + 12 * sin(i * 7 + level);
    for (let j = 0; j < 4; j++)
      box(
        x,
        h * (1 - j * 0.2) - h * 0.11,
        -36 - (i % 4) * 3,
        3 + 4 * j,
        h * 0.22,
        6,
        j ? 0x858abb : 0xf9ffff,
      );
    box(x, h * 0.24 - 1, -37 - (i % 4) * 3, 16, h * 0.43 + 4, 7, 0x858abb);
  }
  const balloons = [];
  for (let i = 0; i < 5; i++) {
    const { group, part, finish } = fixture(root, new V(i % 2 ? 21 : -21, 5 + 6 * i, -6 - (i % 3) * 5));
    const color = i % 2 ? 0xf85442 : 0x4abef4;
    for (let j = -2; j <= 2; j++) {
      const w = 4.2 - Math.abs(j) * 0.82;
      part(0, j, 0, w, 1.02, w, j === 0 ? cream : color);
    }
    part(0, -4, 0, 1.5, 1.2, 1.5, 0xb67542);
    for (const s of [-1, 1]) part(s * 0.59, -3, 0, 0.11, 1.6, 0.11, blue);
    finish();
    balloons.push(group);
  }

  const path = spiral(root, box, slots[9], side);
  const exitPoint = path.getPointAt(1).setY(1.2);
  box(exitPoint.x, -0.52, exitPoint.z, 6, 1, 6, 0xffbd36);
  const safe = spawn.clone();
  let vy = 0,
    ground = 0,
    ride = 0,
    delay = 0;
  const duration = 8;
  function reset() {
    ground = count();
    vy = 0;
    ride = 0;
    delay = 0.12;
    safe.copy(landings[ground]);
    safe.y += 0.6;
  }
  return {
    spawn,
    slots,
    exitPoint,
    project: sideways,
    finishPath: path.getSpacedPoints(72),
    reset,
    get airborne() {
      return ground < 0 && count() < 10;
    },
    get riding() {
      return count() === 10 && ride < duration;
    },
    animate(time) {
      balloons.forEach((g, i) => {
        g.position.y = 5 + i * 6 + sin(time * 0.8 + i) * 1.4;
      });
    },
    reached(n) {
      safe.copy(landings[n]);
      safe.y += 0.6;
    },
    move(p, d, jump, dt, hold) {
      if (count() === 10) {
        ride = Math.min(ride + dt, duration);
        const u = smoothstep(ride, 0, duration);
        const ahead = path.getPointAt(u);
        ahead.y += 0.6;
        p.lerp(ahead, Math.min(1, dt * 11 + smoothstep(ride, 0.15, 0.4)));
        return false;
      }
      delay -= dt;
      if (ground >= 0 && (jump || (hold && delay <= 0))) {
        vy = 12;
        ground = -1;
      }
      const prev = p.y;
      p.x = clamp(p.x + d.x, -8.25, 8.25);
      vy -= 26 * dt;
      p.y += vy * dt;
      if (vy <= 0) {
        const hit = landings.findIndex(
          (v) => Math.abs(p.x - v.x) <= 2 && prev >= v.y + 0.599 && p.y <= v.y + 0.6,
        );
        if (hit >= 0) {
          p.y = landings[hit].y + 0.6;
          if (ground !== hit) delay = 0.16;
          ground = hit;
          vy = 0;
        } else ground = -1;
      }
      if (p.y < safe.y - 3.5 || p.y < -0.3) {
        p.copy(safe);
        reset();
      }
      return ground >= 0;
    },
    camera(p, aspect) {
      const look = p.clone().add(new V(0, 2.1, 0));
      const back = new V(0, 2.3, clamp(14 / aspect, 16, 36));
      look.x += clamp((slots[count()]?.x ?? p.x) - p.x, -3, 3) * 0.37;
      if (count() === 10) {
        const u = smoothstep(ride, 0, duration);
        const forward = path.getTangentAt(u);
        const blend = smoothstep(ride, 0, 1);
        look.lerp(p.clone().addScaledVector(forward, reduced ? 0 : 2), blend);
        back.lerp(reduced ? new V(0, 9, 5) : new V(-forward.x * 7, 8, -forward.z * 7), blend);
      }
      return { look, back };
    },
  };
}

function gate(root, box, z, color) {
  for (const s of [-1, 1]) {
    const x = s * 7;
    box(x, 3.8, z, 3.8, 7.6, 4, 0x89769b);
    box(x, 7.68, z, 4.35, 0.72, 4.5, cream);
    for (let i = 0; i < 4; i++) {
      const w = 4.5 - i * 1.1;
      box(x, 8.35 + i * 0.62, z, w, 0.73, w, color);
    }
    box(x, 11.38, z, 0.14, 2.4, 0.14, blue);
    box(x + 0.97, 12, z, 1.9, 1, 0.17, color);
    for (let i = 0; i < 3; i++) {
      box(x, 1.32 + i * 2.35, z + 2, 1.24, 1.72, 0.24, cream);
      box(x, 1.35 + i * 2.35, z + 2.14, 0.86, 1.28, 0.19, blue);
      box(x, 1.35 + i * 2.35, z + 2.24, 0.15, 1.28, 0.13, gold);
    }
  }
  const { group, part, finish } = fixture(root, new V(0, 0, z));
  for (let i = -5; i <= 5; i++) {
    part(i, 2.4, 0, 0.98, 4.8, 0.46, i % 2 ? 0xa35b36 : 0xc16e39);
    part(i, 5, 0, 0.99, 0.42, 0.55, cream);
    if (i % 2 === 0) part(i, 5.55, 0, 0.78, 0.85, 0.67, color);
    for (const y of [0.65, 4.1]) part(i, y, 0.35, 0.21, 0.21, 0.22, gold);
  }
  for (const y of [0.65, 4.1]) part(0, y, 0.27, 11, 0.4, 0.18, blue);
  part(0, 2.6, 0.33, 1.26, 1.88, 0.21, gold);
  part(0, 2.6, 0.48, 0.77, 1.42, 0.16, 0x723e2f);
  part(0, 2.11, 0.6, 2, 1.67, 0.28, gold);
  part(0, 2.2, 0.82, 0.53, 0.53, 0.18, blue);
  part(0, 1.85, 0.82, 0.2, 0.6, 0.18, blue);
  finish();
  return group;
}

export function buildFort(root, box, level, count) {
  const spawn = new V(0, 0.6, 1);
  const x = [-3.1, 3.4, 0, 3.5, -3.3, 0, -3.3, 3.5, 0, 0];
  const slots = x.map((n, i) => new V((level % 2 ? -1 : 1) * n, 0, -7 * (i + 1)));
  const exitPoint = new V(0, 1.38, -78);
  const doors = [-24.5, -45.5, -66.5];
  const gates = doors.map((z, i) => gate(root, box, z, [0xce365e, 0x1eafc6, 0x623abb][i]));
  box(0, -2.1, -40, 170, 2.9, 180, 0x42c8ee);
  box(0, -1.2, -39, 18, 2.2, 90, 0x82758a);
  for (let i = 0; i < 44; i++) {
    const z = 4 - i * 2;
    for (let j = -4; j <= 4; j++) {
      box(j * 2, -0.18, z, 1.98, 0.36, 1.98, (i + j) % 2 ? 0xd4c9ba : 0xe9d9c2);
    }
    for (const s of [-1, 1]) {
      box(s * 8, 0.6, z, 1.9, 1.5, 2, 0xa591a6);
      if (i % 2 === 0) box(s * 8, 1.71, z, 2, 0.81, 2, cream);
      if (i % 4 === 0) {
        const h = 7 + 5 * cos(i + level);
        box(s * 19, h / 2 - 2, z, 7, h + 2, 7, 0xa4726f);
        box(s * 19, h - 1, z, 7, 0.6, 7, 0x73c762);
        pine(box, s * 19, h - 0.7, z, 3.7);
      }
    }
  }
  // Cut a single curved carpet with two continuous golden borders.
  const carpet = new T.CatmullRomCurve3([spawn, ...slots, exitPoint].map((v) => new V(v.x, 0.055, v.z)));
  sweep(root, carpet, 120, [
    [-1.4, 0, gold],
    [-1.21, 0, 0xbc2550],
    [1.21, 0, gold],
    [1.4, 0],
  ]);
  const flames = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const z = -i * 7 - 1;
      box(s * 5.8, 0.55, z, 1.23, 1.1, 1.23, blue);
      box(s * 5.8, 1.2, z, 1.4, 0.25, 1.4, gold);
      const flame = new T.Mesh(
        new T.OctahedronGeometry(0.63),
        new T.MeshStandardMaterial({ color: 0xffb837, emissive: 0xff7432 }),
      );
      flame.position.set(s * 5.8, 1.85, z);
      root.add(flame);
      flames.push(flame);
    }
    for (let i = 0; i < 6; i++) {
      const x = s * (i * 5.8 + 3),
        h = 10 + 6 * cos(i * 4);
      box(x, h / 2, -89, 5.7, h, 7, 0xa193b6);
      for (let j = 0; j < 4; j++) box(x, h + 0.5 + j, -89, 6 - 1.5 * j, 1.1, 7 - 1.5 * j, 0x7842bf);
    }
  }
  let solved = 0,
    speed = 0;
  const puzzles = ['lock', 'treasure', 'torch'];
  return {
    spawn,
    slots,
    exitPoint,
    project: (p) => new T.Vector2(p.x, p.z),
    reset() {
      speed = 0;
    },
    get airborne() {
      return speed !== 0;
    },
    get checkpoint() {
      return count() >= (solved + 1) * 3 ? puzzles[solved] : null;
    },
    unlock() {
      solved++;
    },
    animate(time, dt) {
      for (let i = 0; i < solved; i++) {
        const gate = gates[i];
        gate.position.y = Math.max(-6.3, gate.position.y - 10 * dt);
      }
      flames.forEach((f, i) => {
        f.scale.y = 0.8 + 0.42 * sin(time * 6 + i);
        f.rotation.y = time * 2;
      });
    },
    move(p, d, jump, dt) {
      if (jump && p.y <= 0.61) speed = 8;
      speed -= 22 * dt;
      p.y = Math.max(0.6, p.y + speed * dt);
      if (p.y <= 0.6) speed = 0;
      p.x = clamp(p.x + d.x, -4.75, 4.75);
      const barrier = gates.find((g) => g.position.y > -6);
      p.z = clamp(p.z + d.z, barrier ? barrier.position.z + 1 : -81, 3);
      return true;
    },
    camera(p, aspect) {
      const look = new V(p.x * 0.64, 0.6, p.z - 3.9);
      const distance = clamp(10 / aspect, 13, 26);
      return { look, back: new V(0, distance * 0.82, distance * 0.79) };
    },
    hint() {
      return t('nextNum', level * 10 + count() + 1);
    },
  };
}
