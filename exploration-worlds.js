import * as T from 'three';
import { blocks } from './blocks.js';
import { t } from './i18n.js';
import { reduced } from './camera.js';
const V = T.Vector3;
const { sin, cos, PI } = Math;
const { clamp, damp, smoothstep } = T.MathUtils;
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

export function buildReef(root, box, level, count) {
  const spawn = new V(0, 0.6, 0);
  const slots = Array.from(
    { length: 10 },
    (_, i) => new V(7.5 * (i + 1), 4.4 * sin(i * 1.52 + level * 0.65), 0),
  );
  const exitPoint = new V(82, 1, 0);
  box(40, -15.1, -9, 148, 14, 25, 0xd39763);
  box(40, -8.7, -9, 150, 1.3, 25, 0xffd57a);
  box(40, 11.5, -12, 150, 0.4, 32, 0x68ffff);

  // Sand shelves, sea fans, tube sponges and stands of kelp behind the swimming lane.
  for (let i = 0; i < 78; i++) {
    const x = i * 1.4 - 12,
      z = -3 - 2 * (i % 4),
      h = 1.6 + 1.1 * sin(i * 1.47);
    box(x, -8 + h / 2, z, 2, h, 3, 0xd19372);
    box(x, -8 + h, z, 2.1, 0.38, 3.2, 0xffd38b);
    if (i % 3 === 0) {
      const stalk = [0xfa625b, 0xeb4cb4, 0xff922c][(i % 7) % 3];
      box(x, h - 7, z, 0.3, 2, 0.3, stalk);
      for (const s of [-1, 1]) {
        box(x + s * 0.5, h - 6.7, z, 1.3, 0.28, 0.32, stalk).rotation.z = s * 0.58;
        box(x + s, h - 5.7, z, 0.3, 1.45, 0.32, stalk);
        box(x + s, h - 5, z, 0.36, 0.25, 0.36, cream);
      }
    } else
      for (let j = 0; j < 3; j++) {
        const tall = 1.2 + 1.1 * sin(i + j);
        box(
          x + 0.48 * j,
          h - 8 + tall / 2,
          z,
          0.36,
          tall,
          0.45,
          i % 3 === 1 ? 0x0dc497 : 0x9b59ce,
        ).rotation.z = 0.15 * cos(i + j);
        box(x + 0.48 * j, h - 8 + tall, z, 0.44, 0.28, 0.46, i % 3 === 1 ? 0xa9ee5c : 0xed8aff);
      }
    const ridge = 7 + 6 * sin(8 * i);
    box(x, -10 + ridge * 0.5, -16, 3, ridge + 2, 4, 0x226c9d);
    box(x, 10.8, -1 - (i % 6), 1 + sin(i) + 2, 0.09, 0.43, 0xc1fffd);
  }
  for (const x of [17, 55]) {
    for (let i = 0; i < 5; i++)
      box(x, -5 + i * 0.55, -9, 10 + i * 1.2, 0.51, 4, i % 2 ? 0xa55530 : 0xca8251);
    box(x, -2.36, -9, 17, 0.32, 4.4, gold);
    for (let i = -2; i <= 2; i++) box(x + 2.6 * i, -3.3, -6.9, 0.8, 0.71, 0.12, blue);
    box(x, 1.6, -9, 0.45, 8, 0.42, 0x743c31).rotation.z = -0.12;
    box(x + 1.4, 2, -9, 6, 4.4, 0.28, cream).rotation.z = -0.12;
    box(x + 1.65, 4.8, -9, 3, 1, 0.29, 0xf43e52);
  }

  // Beams from the surface fade out before the seafloor.
  const beams = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v; void main(){float a=1.-abs(v.x*2.-1.);gl_FragColor=vec4(.47,.95,1.,.26*v.y*a*a);}',
    }),
    32,
  );
  for (let i = 0; i < 32; i++) {
    const shaft = new T.Object3D();
    shaft.position.set(i * 3.7 - 12 + sin(i * 4), 1.2, -6);
    shaft.scale.set(3.9 + cos(i) * 2, 20, 1);
    shaft.rotation.z = -0.42;
    shaft.updateMatrix();
    beams.setMatrixAt(i, shaft.matrix);
  }
  root.add(beams);
  const shoals = [];
  for (let s = 0; s < 7; s++) {
    const { group, part, finish } = fixture(root, new V(0, 0, -4));
    for (let i = 0; i < 4; i++) {
      const x = i * 1.9,
        y = sin(i * 4);
      const color = [0xff7830, 0xe8397b, 0xffdc47][s % 3];
      part(x, y, 0, 1.25, 0.78, 0.62, color);
      part(x - 0.23, y, 0.01, 0.27, 0.87, 0.68, cream);
      part(x - 0.87, y, 0, 0.54, 0.54, 0.32, color).rotation.z = PI / 4;
      part(x + 0.37, y + 0.1, 0, 0.15, 0.18, 0.7, blue);
      part(x - 0.15, y + 0.43, 0, 0.4, 0.32, 0.15, color).rotation.z = PI / 4;
    }
    finish();
    shoals.push(group);
  }
  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshStandardMaterial({ color: 0xb8fdff, transparent: true, opacity: 0.46, depthWrite: false }),
    140,
  );
  bubbles.frustumCulled = false;
  root.add(bubbles);
  const m = new T.Matrix4(),
    v = new V();
  return {
    spawn,
    slots,
    exitPoint,
    project: sideways,
    animate(time) {
      shoals.forEach((g, i) => {
        const angle = i + time * 0.36;
        g.position.set(i * 14 + sin(angle) * 6, 3 * cos(i * 4) + sin(time + i), -4.8);
        g.rotation.y = cos(angle) > 0 ? 0 : PI;
      });
      for (let i = 0; i < bubbles.count; i++) {
        const r = 0.05 + 0.035 * (i % 5);
        bubbles.setMatrixAt(
          i,
          m
            .makeScale(r, r, r)
            .setPosition(
              7.5 * (i % 11) + 2.4 + 0.49 * sin(time * 1.8 + i * 12),
              ((i * 3.79 + time * (1.9 + 0.3 * (i % 4))) % 18) - 8,
              -1.7,
            ),
        );
      }
      bubbles.instanceMatrix.needsUpdate = true;
    },
    camera(p, aspect) {
      const target = slots[count()] ?? exitPoint;
      const look = p.clone().lerp(target, 0.28);
      look.x = clamp(look.x, p.x - 3, p.x + 3);
      return { look, back: new V(0, 0, clamp(17 / aspect, 17, 45)) };
    },
    move(p, d, jump, dt, hold) {
      v.x = damp(v.x, d.x / dt, 11, dt);
      v.y = damp(v.y, hold ? 7.5 : -d.z / dt, 11, dt);
      if (jump) v.y = 7.5;
      p.addScaledVector(v, dt);
      p.x = clamp(p.x, -2, 85);
      p.y = clamp(p.y, -6.7, 8.2);
      return true;
    },
    reset() {
      v.setScalar(0);
    },
  };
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
