import { railway, wings } from './journeys.js';
import { speedway } from './speedways.js';
import { airway } from './airways.js';
import * as T from 'three';

// Cuts separate the numbered route into districts without breaking existing rides.
const cuts = [
  [3, 4],
  [2, 6, 1],
  [4],
  [2, 4],
  [3, 7, 2],
  [2],
  [4, 7, 1],
  [5, 3, 1],
  [3, 6, 5],
  [4, 8],
  [3, 6, 1],
];
const kinds = [
  'river',
  'grove',
  'crane',
  'tunnel',
  'chute',
  'mail',
  'fan',
  'flight',
  'loops',
  'frost',
  'train',
  'wings',
];
const first = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export function extendRoute(nodes, theme, cycle, options = cuts[theme]) {
  const index = (cycle + Math.floor(cycle / 3)) % options.length;
  const stops = [options[index]];
  if ([1, 4, 6].includes(theme) || (cycle >= 1 && (cycle + theme) % 3 !== 0)) {
    const extra = options.find((i) => Math.abs(i - stops[0]) >= 3);
    if (extra !== undefined) stops.push(extra);
  }
  let previous;
  return stops
    .sort((a, b) => a - b)
    .map((i, j) => {
      const a = nodes[i],
        b = nodes[i + 1];
      let kind = kinds[(first[theme] + cycle * 5 + j) % kinds.length];
      if (theme === 1 && cycle === 0 && j === 1) kind = 'train';
      if (theme === 6 && cycle === 0 && j === 1) kind = 'wings';
      if (theme === 5 && cycle % 2 === 1) kind = 'flight';
      if (theme === 4 && j === 1) kind = previous === 'frost' ? 'loops' : 'frost';
      if (kind === 'grove' && [2, 3, 5, 7].includes(theme)) kind = theme === 3 ? 'river' : 'crane';
      if (kind === previous) kind = kind === 'river' ? 'crane' : 'river';
      previous = kind;
      const axis = a.x === b.x ? 'z' : 'x';
      const sign = Math.sign(b[axis] - a[axis]);
      const approach = kind === 'grove' ? 0 : 30;
      const extraLength =
        { train: 54, wings: 63, river: 81, flight: 54, loops: 63, frost: 54, chute: 27 }[kind] ?? 0;
      const gap = approach + extraLength + [27, 36, 45][(cycle + theme + j + Math.floor(cycle / 4)) % 3];
      const boundary = b[axis];
      for (const n of nodes) {
        const after = n.i < 10 ? n.i > i : (n[axis] - boundary) * sign >= 0;
        if (after) n[axis] += sign * gap;
      }
      // A broad, walkable forest floor joins two districts at the same elevation.
      const drop = { train: 0, grove: 0, river: 9, chute: 14, fan: -8, loops: 16, frost: 12 }[kind];
      if (drop !== undefined) {
        const diff = b.y - a.y + drop;
        for (const n of nodes) {
          const after = n.i < 10 ? n.i > i : (n[axis] - b[axis]) * sign >= 0;
          if (after && diff < 0) n.y -= diff;
          if (!after && diff > 0) n.y += diff;
        }
      }
      return { a, b, kind, approach };
    });
}

const up = new T.Vector3(0, 1, 0);
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
export function crossing({ a, b, kind, approach }, group, surfaces, obstacles) {
  const dir = new T.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
  const side = dir.clone().cross(up);
  const start = new T.Vector3(a.x, a.y, a.z).addScaledVector(dir, approach + (dir.x ? a.w : a.d) / 2);
  const end = new T.Vector3(b.x, b.y, b.z).addScaledVector(dir, -(dir.x ? b.w : b.d) / 2);
  const length = end.clone().sub(start).dot(dir);
  const root = new T.Group();
  root.name = kind;
  root.position.copy(start);
  root.rotation.y = Math.atan2(-dir.z, dir.x);
  group.add(root);
  // Local X follows the route. Z points to the right of the route.
  const cube = new T.BoxGeometry(),
    stone = new T.DodecahedronGeometry(0.5);
  const materials = new Map();
  function part(x, y, z, w, h, d, color, parent = root, geometry = cube) {
    if (!materials.has(color))
      materials.set(color, new T.MeshStandardMaterial({ color, flatShading: true }));
    const m = new T.Mesh(geometry, materials.get(color));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  // Batch stationary scenery, leaving moving parts in their own local frames.
  function batch(except = []) {
    for (const shape of [cube, stone]) {
      const parts = root.children.filter((m) => m.geometry === shape && !except.includes(m));
      if (!parts.length) continue;
      const batch = new T.InstancedMesh(
        shape,
        new T.MeshStandardMaterial({ flatShading: true }),
        parts.length,
      );
      parts.forEach((m, i) => {
        m.updateMatrix();
        batch.setMatrixAt(i, m.matrix);
        batch.setColorAt(i, m.material.color);
        root.remove(m);
      });
      root.add(batch);
    }
  }
  function world(x, y, z) {
    return start.clone().addScaledVector(dir, x).addScaledVector(side, z).addScaledVector(up, y);
  }
  function tree(x, y, z, k) {
    part(x, y + k, z, 0.42 * k, 2 * k, 0.42 * k, 0x844224);
    part(x, y + 2.3 * k, z, 2.4 * k, 2.8 * k, 2.3 * k, 0x198762, root, stone);
    part(x + 0.24, y + 3 * k, z, 1.9 * k, 1.65 * k, 1.8 * k, 0x8ed64a, root, stone);
  }
  const dynamic = [];
  const span = { kind, a, b, dir, side, start, end, length, solved: false };
  // The approach is contiguous with the numbered island and has its own safe landing area.
  if (approach) {
    const breadth = 16;
    const floor = {
      ...world(-approach / 2, 0, 0),
      w: dir.x ? approach : breadth,
      d: dir.x ? breadth : approach,
      runway: true,
    };
    span.approach = floor;
    surfaces.push(floor);
    const deckColor =
      { frost: 0x79dbee, train: 0x52766a, flight: 0x544688, wings: 0x489c96, river: 0x987044 }[kind] ??
      0x42789a;
    part(-approach / 2, -0.81, 0, approach, 1.52, breadth - 0.08, 0x263552);
    part(-approach / 2, -0.16, 0, approach, 0.32, breadth, deckColor);
    for (const sign of [-1, 1]) {
      const z = sign * (breadth / 2 - 0.18);
      part(-approach / 2, 0.075, z, approach, 0.15, 0.28, 0xffcf3c);
      for (let x = 1 - approach; x < 0; x += 3) part(x, 0.36, z, 0.28, 0.7, 0.28, 0xf5ebbd);
      for (const x of [-21, -13, -5]) {
        const side = sign * (x === -13 ? 4.7 : 5.8);
        const h = x === -13 ? 1.12 : 1.55;
        part(x, h / 2, side, 2.4, h, 2.65, 0x9e5229);
        for (const y of [0.13, h - 0.13]) part(x, y, side, 2.48, 0.21, 2.74, 0xffb946);
        for (const a of [-0.65, 0.65]) part(x, h + 0.04, side, 2.94, 0.09, 0.19, 0xffcf72).rotation.y = a;
        obstacles.push({ ...world(x, 0, side), w: dir.x ? 2.9 : 3.1, d: dir.x ? 3.1 : 2.9, height: h });
      }
    }
    for (let x = 1.4 - approach; x < -2; x += 2) part(x, 0.013, 0, 0.78, 0.024, 0.15, 0xffefb7);
    const movers = [];
    for (const x of [4.2 - approach, -17.5, -8.6]) {
      const group = new T.Group();
      root.add(group);
      const width = x < -10 ? 3.5 : 4.2;
      part(0, 0.52, 0, 0.85, 1.04, width, 0xe74035, group);
      for (const sign of [-1, 1]) {
        part(0, 0.53, sign * (width / 2 - 0.28), 0.92, 1.11, 0.36, 0xffe66e, group);
        for (let i = -1; i <= 1; i++)
          part(0.44 * sign, 0.56, i * 0.79, 0.04, 0.68, 0.28, 0xfffce9, group).rotation.x = 0.52;
      }
      const hit = {
        ...world(x, 0, 0),
        w: dir.x ? 1.18 : width + 0.36,
        d: dir.x ? width + 0.36 : 1.18,
        height: 1.07,
      };
      obstacles.push(hit);
      movers.push({ x, group, hit });
    }
    span.moveBarriers = (time) => {
      movers.forEach(({ x, group, hit }, i) => {
        const z = 3.95 * Math.sin(time * (1.38 - i * 0.14) + i * 2.7);
        group.position.set(x, 0, z);
        const pos = world(x, 0, z);
        hit.x = pos.x;
        hit.z = pos.z;
      });
    };
    span.moveBarriers(0);
  }
  const height = end.y - start.y;
  const mid = length / 2;
  const gate = new T.Group();
  root.add(gate);
  function barrier(x, y, z, width) {
    for (const sign of [-1, 1]) {
      part(x, y + 1, z + (sign * width) / 2, 0.36, 2.35, 0.36, 0x523472);
      part(x, y + 2.28, z + (sign * width) / 2, 0.58, 0.58, 0.58, 0xffcb39, root, stone);
    }
    part(x, y + 0.76, z, 0.19, 1.33, width, 0x963c43, gate);
    for (const h of [0.26, 1.26]) part(x, y + h, z, 0.23, 0.14, width, 0xffbf36, gate);
  }
  let elapsed = 0;
  span.tick = (dt) => {
    elapsed += dt;
    if (span.solved) gate.position.y = Math.max(-2.2, gate.position.y - 4 * dt);
  };
  if (kind === 'grove') {
    const width = 13;
    const floor = { ...world(mid, 0, 0), w: dir.x ? length : width, d: dir.x ? width : length };
    surfaces.push(floor);
    part(mid, -1.34, 0, length, 2.52, width - 0.12, 0x925432);
    part(mid, -0.22, 0, length, 0.44, width, 0x70ba48);
    const path = [];
    const curve = (f) => 3.16 * Math.sin(Math.PI * f) ** 0.82;
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const x = (length * (i + 0.5)) / 9;
        tree(x, 0, sign * 5.94, 0.76 + 0.14 * (i % 4));
        part(x, -1.5, sign * 6.28, 4.8, 3.8, 1.28, 0x6a8e51, root, stone);
      }
      for (let i = 0; i < 50; i++) {
        const f = i / 50,
          g = (i + 1) / 50;
        for (const [u, v] of [
          [f, -1],
          [f, 1],
          [g, -1],
          [g, -1],
          [f, 1],
          [g, 1],
        ])
          path.push(u * length, 0.025, sign * (curve(u) + v * 1.14));
        const x = ((i + 0.5) * length) / 50;
        const z = sign * (4.73 + 0.3 * Math.sin(i));
        if (i % 3 === 0) {
          part(x, 0.12, z, 0.13, 0.29, 0.12, 0x307e50);
          part(x, 0.31, z, 0.29, 0.23, 0.29, [0xff75b9, 0xffdb4a, 0xfff9ba][(i % 9) / 3], root, stone);
        }
        if (i % 2 === 0)
          part(x, 0.046, sign * (curve(f) + 0.68 * Math.cos(i)), 0.31, 0.04, 0.17, 0xffdd94, root, stone);
      }
    }
    const trail = new T.BufferGeometry();
    trail.setAttribute('position', new T.Float32BufferAttribute(path, 3));
    trail.computeVertexNormals();
    root.add(new T.Mesh(trail, new T.MeshBasicMaterial({ color: 0xf2c675, side: T.DoubleSide })));
    for (const f of [0.28, 0.71]) {
      const x = length * f;
      part(x, 0.65, 0, 4.4, 1.5, 3.5, 0x839497, root, stone);
      tree(x, 1, 0, 1.26);
      obstacles.push({ ...world(x, 0, 0), w: dir.x ? 4 : 3.2, d: dir.x ? 3.2 : 4, height: 3.2 });
    }
    barrier(mid, 0, 0, 12.6);
    for (const z of [-5, 5]) {
      part(mid, 1.44, z, 0.41, 3, 0.44, 0x764527);
      part(mid, 3.04, z, 0.66, 0.68, 0.66, 0xffd435, root, stone);
    }
    part(mid, 2.65, 0, 0.47, 0.29, 10.6, 0x663121);
    batch();
    span.floor = floor;
    span.progress = (p) => p.clone().sub(start).dot(dir) / length;
    return span;
  }
  const craft = new T.Group();
  root.add(craft);
  for (const x of [-0.9, length + 0.9]) {
    const y = x < 0 ? 0 : height;
    part(x, y + 0.045, 0, 1.76, 0.09, 2.38, 0x184062);
    for (const z of [-1, 1]) part(x, y + 0.11, z, 1.75, 0.09, 0.16, 0xffd758);
    for (const sign of [-1, 1]) {
      const stripe = part(x, y + 0.11, sign * 0.25, 0.82, 0.08, 0.19, 0xffd758);
      stripe.rotation.y = sign * (x < 0 ? 1 : -1) * 0.65;
    }
  }
  if (kind === 'train') railway({ root, span, craft, part, world });
  else if (kind === 'wings') wings({ root, span, craft, part, height, world });
  else if (['flight', 'loops', 'frost'].includes(kind)) {
    speedway({ root, span, craft, height, part, world });
  } else if (['tunnel', 'chute', 'mail', 'fan'].includes(kind)) {
    airway({ root, span, craft, height, part, dynamic, world });
  } else if (kind === 'river') {
    // Two channels split around a wooded island and rejoin at the landing.
    const bend = (f) => 4.35 * Math.sin(3 * Math.PI * f) ** 2;
    const drift = (f) => 6 * Math.sin(2 * Math.PI * f) ** 3;
    span.channels = [-1, 1].map((sign) =>
      Array.from({ length: 97 }, (_, i) =>
        world((length * i) / 96, 0, drift(i / 96) + sign * bend(i / 96)),
      ),
    );
    const fall = (f) => height * smooth(f, 0.055, 0.945);
    const vertices = [],
      colors = [];
    for (const branch of [-1, 1]) {
      // Each half ends at the centre line until the channels diverge.
      for (let i = 0; i < 216; i++) {
        const f = i / 216,
          g = (i + 1) / 216;
        for (const [lo, hi, color] of [
          [0, 1, 0x08bde6],
          [1, 2, 0x99f9ff],
          [2, 3, 0x15769b],
        ]) {
          const c = new T.Color(color);
          for (const [u, k] of [
            [f, lo],
            [f, hi],
            [g, lo],
            [g, lo],
            [f, hi],
            [g, hi],
          ]) {
            const width = bend(u);
            const z = [Math.max(0, width - 2.67), width + 2.55, width + 2.78, width + 2.78][k];
            vertices.push(u * length, fall(u) - (k === 3 ? 1.95 : 0.26), drift(u) + branch * z);
            colors.push(c.r, c.g, c.b);
          }
        }
      }
      barrier(mid, fall(0.5), branch * bend(0.5), 5.2);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    root.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
    for (let i = 0; i < 72; i++) {
      const f = (i + 0.5) / 72;
      for (const sign of [-1, 1]) {
        const z = drift(f) + sign * (bend(f) + 3.6),
          h = fall(f);
        part(f * length, h - 1.47, z, length / 32, 3.4, 2.58, i % 2 ? 0x357c68 : 0x509849, root, stone);
        if (i % 4 === 2) tree(f * length, h, z, 0.88);
      }
    }
    for (let fork = 0; fork < 3; fork++) {
      for (let i = 0; i <= 12; i++) {
        const f = (fork + 0.28 + (i * 0.44) / 12) / 3;
        part(
          f * length,
          fall(f) - 0.58,
          drift(f),
          length * 0.039,
          1.42,
          Math.max(0.4, 2 * bend(f) - 4.84),
          0x6ab640,
          root,
          stone,
        );
      }
      const f = (fork + 0.5) / 3;
      tree(length * f, fall(f), drift(f), 1.25);
    }
    for (let i = -2; i <= 2; i++)
      part(0, -0.17, i * 0.46, 3.05, 0.34, 0.44, i % 2 ? 0xd27a32 : 0xf9af4c, craft);
    for (const x of [-1, 1]) part(x, 0.035, 0, 0.18, 0.1, 2.36, 0x673e2f, craft);
    const foam = Array.from({ length: 34 }, () => part(0, 0, 0, 0.72, 0.034, 0.1, 0xddffff));
    dynamic.push(...foam);
    const tick = span.tick;
    span.tick = (dt) => {
      tick(dt);
      foam.forEach((m, i) => {
        const f = (i * 0.349 + elapsed * 0.066) % 1;
        m.position.set(
          f * length,
          fall(f) - 0.19,
          drift(f) + (i % 2 ? 1 : -1) * bend(f) + ((i % 5) - 2) * 0.82,
        );
      });
    };
    span.duration = 18;
    span.travel = (f, branch) => {
      f = (1.56 + (length - 3.12) * f) / length;
      const z = (u) => drift(u) + branch * bend(u);
      craft.position.set(length * f, fall(f), z(f));
      craft.rotation.y = -Math.atan2((z(f + 0.001) - z(f - 0.001)) * 500, length);
    };
  } else {
    const top = Math.max(height, 0) + 5.2;
    const steel = 0x284466,
      gold = 0xf8ac1e;
    for (const x of [1.8, length - 1.8]) {
      const base = x < mid ? 0 : height;
      for (const z of [-2.4, 2.4]) {
        part(x, base - 1, z, 2.4, 2, 2.4, steel);
        for (const offset of [-0.45, 0.45])
          part(x + offset, (top + base) / 2, z, 0.24, top - base + 4, 0.24, gold);
        for (let k = 0; k < top - base + 3; k++)
          part(x, base + k + 0.45, z, 1.38, 0.16, 0.19, steel).rotation.z = k % 2 ? 0.78 : -0.78;
      }
      part(x, top + 2.56, 0, 1.4, 0.51, 5.6, gold);
    }
    for (const z of [-1.34, 1.34]) {
      part(mid, top + 2.98, z, length + 1, 0.4, 0.32, steel);
      part(mid, top + 3.26, z, length + 1, 0.18, 0.37, gold);
    }
    const trolley = part(0, top + 2.59, 0, 2.1, 0.42, 3.36, 0xff712e);
    dynamic.push(trolley);
    const cables = [];
    for (const sign of [-1, 1]) {
      part(0, 0.18, sign * 1.14, 3, 0.32, 0.16, gold, craft);
      for (const x of [-0.92, 0.92]) cables.push(part(x, 0, sign * 1.05, 0.055, 1, 0.055, steel, craft));
    }
    part(0, -0.2, 0, 3, 0.4, 2.45, steel, craft);
    for (let i = -3; i <= 3; i++) part(i * 0.42, 0.015, 0, 0.4, 0.04, 2.12, i % 2 ? gold : 0x454451, craft);
    span.duration = 6.4;
    span.travel = (f) => {
      const x = 1.54 + (length - 3.08) * smooth(f, 0.18, 0.82);
      const y = top * smooth(f, 0, 0.23) + (height - top) * smooth(f, 0.77, 1);
      craft.position.set(x, y, 0);
      trolley.position.x = x;
      for (const cable of cables) {
        cable.scale.y = top + 2.45 - y;
        cable.position.y = cable.scale.y / 2;
      }
    };
  }
  batch(dynamic);
  span.travel(0, 1);
  span.position ??= () => world(craft.position.x, craft.position.y, craft.position.z);
  return span;
}
