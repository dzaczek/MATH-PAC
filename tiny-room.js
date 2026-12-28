import { playthings, fabric } from './toy-details.js';
import * as T from 'three';
import { glow, group, V } from './expedition.js';
import { toys, teddy, mint, coral, milk, honey, grape, ink } from './tiny-art.js';
import { shapes } from './tiny-shapes.js';

// Survey in cm. All layers share a single origin, including the train and map.
const S = 0.2;
const palette = [0xf8a1b7, 0x89baf1, 0x83dbc7, 0xf5c293, 0xc0adf3];
const accents = [0xba426e, 0x3965ae, 0x128787, 0xb45639, 0x684d98];
const partitions = [
  [-483, -218, -258, -231, 0],
  [-258, -231, -249, 143, 0],
  [-249, 143, -211, 143, 0],
  [-483, -218, -496, 119, 0],
  [-496, 119, -440, 129, 0],
  [-440, 129, -440, 176, 0],
  [-440, 176, -490, 176, 0],
  [-490, 176, -491, 241, 0],
  [-491, 241, -249, 230, 0],
  [-249, 230, 2, 226, 3],
  [-258, -231, -30, -245, 1],
  [-30, -245, -16, 57, 1],
  [-16, 57, -126, 60, 1],
  [-126, 60, -126, 114, 1],
  [-126, 114, -5, 114, 3],
  [-249, 105, -206, 105, 1],
  [-206, 105, -206, 143, 1],
  [-5, 114, -5, 87, 3],
  [-5, 87, 80, 83, 3],
  [2, 226, 2, 175, 3],
  [2, 175, 34, 175, 3],
  [34, 175, 34, 248, 3],
  [34, 248, 263, 259, 3],
  [80, 83, 80, -13, 2],
  [80, -13, 17, -13, 2],
  [17, -13, 17, -235, 2],
  [17, -235, 98, -235, 2],
  [98, -235, 98, -279, 2],
  [98, -279, 431, -279, 2],
  [431, -279, 431, -177, 2],
  [431, -177, 494, -177, 2],
  [494, -177, 482, -40, 2],
  [482, -40, 430, -40, 2],
  [430, -40, 430, 15, 2],
  [430, 15, 481, 15, 2],
  [481, 15, 478, 68, 2],
  [478, 68, 156, 61, 2],
  [156, 61, 156, 87, 3],
  [156, 87, 205, 105, 3],
  [205, 105, 262, 105, 3],
  [263, 259, 263, 197, 4],
  [263, 125, 263, 85, 4],
  [263, 85, 469, 85, 4],
  [469, 85, 482, 249, 4],
  [482, 249, 263, 259, 4],
];
const doors = [
  [-249, 143, -249, 230, 0],
  [-206, 105, -126, 105, 1],
  [0, 114, 0, 175, 3],
  [80, 68, 156, 68, 2],
  [263, 125, 263, 197, 4],
];
const floors = [
  [
    [-483, -218],
    [-258, -231],
    [-249, 230],
    [-491, 241],
    [-490, 176],
    [-440, 176],
    [-440, 129],
    [-496, 119],
  ],
  [
    [-258, -231],
    [-30, -245],
    [-16, 57],
    [-126, 60],
    [-126, 105],
    [-249, 105],
  ],
  [
    [80, 83],
    [80, -13],
    [17, -13],
    [17, -235],
    [98, -235],
    [98, -279],
    [431, -279],
    [431, -177],
    [494, -177],
    [482, -40],
    [430, -40],
    [430, 15],
    [481, 15],
    [478, 68],
    [156, 61],
    [156, 87],
  ],
  [
    [-249, 105],
    [-126, 105],
    [-126, 114],
    [-5, 114],
    [-5, 87],
    [80, 83],
    [156, 68],
    [156, 87],
    [205, 105],
    [263, 105],
    [263, 259],
    [34, 248],
    [34, 175],
    [2, 175],
    [2, 226],
    [-249, 230],
  ],
  [
    [263, 85],
    [469, 85],
    [482, 249],
    [263, 259],
  ],
];
function inside(poly, x, z) {
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i],
      [c, d] = poly[j];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) yes = !yes;
  }
  return yes;
}
const cloth = [
  0xed507d, 0x537bee, 0xff9834, 0xba632e, 0x32b5ab, 0xe9a249, 0x9f66ca, 0xfc8d61, 0x54b8bf, 0x7addeb,
  0x4490bb, 0x9367be, 0x73bdff, 0xd78a44, 0x875dac,
];
// Continuous, shaded upholstery over a 2 cm grid. Only heights survive the conversion.
function furnishing(root, [name, x, z, m], id) {
  const n = m.length,
    w = m[0].length,
    v = [],
    c = [],
    idx = [],
    rim = [];
  const paint = (color, y) => new T.Color(color).multiplyScalar(y);
  const pt = (i, h, j, col) => {
    v.push((x + 2 * i) * S, h * S, (z + 2 * j) * S);
    c.push(col.r, col.g, col.b);
    return v.length / 3 - 1;
  };
  const value = (i, j) => m[j]?.[i] || 0;
  const base = name === 'table' ? 64 : 0;
  const sides = (i, j, i2, j2, a, b) => {
    const h = v[3 * a + 1] / S,
      h2 = v[3 * b + 1] / S;
    let la, lb;
    for (const [delta, tint] of [
      [0, 1.08],
      [1.1, 1.45],
      [2.6, 0.68],
      [4, 0.88],
      [null, 0.47],
    ]) {
      const u = pt(i, delta == null ? base : h - delta, j, paint(cloth[id], tint)),
        q = pt(i2, delta == null ? base : h2 - delta, j2, paint(cloth[id], tint));
      rim.push([a, b, u, q]);
      if (la !== undefined) idx.push(la, lb, q, la, q, u);
      la = u;
      lb = q;
    }
  };
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= w; i++) {
      const hs = [value(i, j), value(i - 1, j), value(i, j - 1), value(i - 1, j - 1)].filter(Boolean);
      const h = hs.reduce((a, b) => a + b, 0) / (hs.length || 1);
      const color = paint(cloth[id], id < 3 ? 0.89 + 0.14 * Math.cos(0.22 * h) : 1);
      if (id < 3) color.lerp(new T.Color(0xffefd9), 0.14 + 0.09 * Math.sin((id === 2 ? i : j) * 0.23));
      if (name === 'table') color.lerp(new T.Color(0xffbb60), 0.32 + 0.09 * Math.sin(j * 0.79));
      if (id < 3) {
        const t = id === 2 ? i : j;
        if (t % 34 === 16) color.multiplyScalar(0.84);
        if (t % 34 === 17) color.multiplyScalar(1.11);
      }
      pt(i, h, j, color);
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < w; i++) {
      if (!value(i, j)) continue;
      const a = j * (w + 1) + i,
        b = a + 1,
        d = a + w + 1,
        e = d + 1;
      idx.push(a, d, b, d, e, b);
      if (!value(i, j - 1)) sides(i, j, i + 1, j, a, b);
      if (!value(i, j + 1)) sides(i + 1, j + 1, i, j + 1, e, d);
      if (!value(i - 1, j)) sides(i, j + 1, i, j, d, a);
      if (!value(i + 1, j)) sides(i + 1, j, i + 1, j + 1, b, e);
    }
  // Relax the stair steps at the edge without rounding off the surveyed corners.
  const neighbours = new Map(),
    copies = new Map();
  for (const [a, b, u, q] of rim) {
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      if (!neighbours.has(from)) neighbours.set(from, new Set());
      neighbours.get(from).add(to);
    }
    for (const [from, to] of [
      [a, u],
      [b, q],
    ]) {
      if (!copies.has(from)) copies.set(from, []);
      copies.get(from).push(to);
    }
  }
  for (let iteration = 0; iteration < 3; iteration++) {
    const old = v.slice();
    for (const [i, adj] of neighbours) {
      for (const axis of [0, 2]) {
        let sum = 0;
        for (const n of adj) sum += old[n * 3 + axis];
        const off = i * 3 + axis;
        v[off] = 0.55 * old[off] + (0.45 * sum) / adj.size;
        for (const n of copies.get(i)) v[n * 3 + axis] = v[off];
      }
    }
  }
  if (id < 3) {
    // Gold piping along the rounded front of each seat.
    const path = [];
    if (id < 2) {
      for (let j = 2; j < n - 2; j++) {
        const i = id === 0 ? m[j].findLastIndex(Boolean) + 1 : m[j].findIndex(Boolean);
        if (i < 0) continue;
        path.push(
          new V().fromArray(v, ((w + 1) * j + i) * 3).add(new V(id === 0 ? 0.025 : -0.025, -0.55, 0)),
        );
      }
    } else {
      for (let i = 3; i < w - 3; i++) {
        const j = m.findIndex((r) => r[i]);
        if (j >= 0) path.push(new V().fromArray(v, ((w + 1) * j + i) * 3).add(new V(0, -0.55, -0.025)));
      }
    }
    const seam = new T.TubeGeometry(new T.CatmullRomCurve3(path), path.length * 2, 0.087, 6, false);
    root.add(new T.Mesh(seam, new T.MeshStandardMaterial({ color: 0xffdd85 })));
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      map: id < 3 ? fabric(g, id) : null,
    }),
  );
  mesh.receiveShadow = true;
  root.add(mesh);
  const at = (u, t) => {
    const px = (u / S - x) * 0.5,
      pz = (t / S - z) * 0.5,
      i = Math.floor(px),
      j = Math.floor(pz);
    if (!value(i, j)) return 0;
    const a = i + (w + 1) * j,
      b = a + w + 1,
      dx = px - i,
      dz = pz - j;
    const h = (k) => v[k * 3 + 1];
    return dx + dz < 1
      ? h(a) * (1 - dx - dz) + h(a + 1) * dx + h(b) * dz
      : h(b + 1) * (dx + dz - 1) + h(a + 1) * (1 - dz) + h(b) * (1 - dx);
  };
  return {
    name,
    at,
    x: (x + w) * S,
    z: (z + n) * S,
    w: w * 2 * S,
    d: n * 2 * S,
    h: Math.max(...m.flat()) * S,
  };
}
export function makeRoom(root) {
  const sections = [],
    walls = [],
    ladders = [],
    springs = [],
    surfaces = [],
    fixed = [],
    extras = toys(root);
  const make = (a) => {
    const node = group(root),
      k = toys(node);
    sections.push({ node, ...a });
    return [node, k];
  };
  const flat = (x, z, w, d, h) => ({ x: x * S, z: z * S, w: w * S, d: d * S, h: h * S });
  for (const [i, poly] of floors.entries()) {
    const shape = new T.Shape(poly.map(([x, z]) => new T.Vector2(x * S, -z * S)));
    const g = new T.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    const mat = new T.MeshStandardMaterial({ color: [0xffcd94, 0xffdea8, 0xffe6bc, 0xeab781, 0x99deea][i] });
    const m = new T.Mesh(g, mat);
    root.add(m);
    m.receiveShadow = true;
    const lines = toys(root);
    for (let z = -275; z < 260; z += 20)
      for (let x = -490; x < 490; x += 10) {
        if (!inside(poly, x, z)) continue;
        lines.piece('box', i === 4 ? milk : 0xcb895b, x * S, 0.018, z * S, 2.01, 0.026, 0.045);
        if ((x + 490 + ((z + 275) % 40 ? 30 : 0)) % (i === 4 ? 20 : 70) === 0 && inside(poly, x, z + 17))
          lines.piece('box', i === 4 ? milk : 0xd19261, x * S, 0.016, z * S + 2, 0.045, 0.02, 4);
      }
    lines.bake();
  }
  function wall([ax, az, bx, bz, i], door) {
    const dx = (bx - ax) * S,
      dz = (bz - az) * S,
      len = Math.hypot(dx, dz),
      thick = 0.95,
      h = 57.6;
    const area = {
      x: ((ax + bx) * S) / 2,
      z: ((az + bz) * S) / 2,
      w: Math.abs(dx) + thick,
      d: Math.abs(dz) + thick,
      h,
      door,
    };
    const [node, k] = make(area),
      b = k.piece;
    node.position.set(area.x, 0, area.z);
    node.rotation.y = -Math.atan2(dz, dx);
    if (door) {
      b('box', 0xe8a45e, 0, -0.06, 0, len + 0.3, 0.15, 2.1);
      for (const j of [-0.8, 0.8]) b('box', milk, 0, 0.03, j, len, 0.03, 0.095);
    }
    const from = door ? 41 : 0;
    b('box', palette[i], 0, (h + from) / 2, 0, len + 0.41, h - from, thick);
    b('box', milk, 0, h, 0, len + 0.86, 0.81, 1.35);
    for (const y of door ? [42, 55] : [0.61, 6.6, 55])
      b('box', milk, 0, y, 0, len + 0.35, y === 0.61 ? 1.16 : 0.38, 1.2);
    if (!door) {
      b('box', accents[i], 0, 3.54, 0, len, 5.68, 1.01);
      for (let u = -len / 2 + 1; u < len / 2; u += 2.6) b('box', palette[i], u, 3.65, 0, 0.13, 5.2, 1.06);
      for (let u = -len / 2 + 2; u < len / 2 - 1; u += 5.5)
        for (const y of [10, 18, 26, 34, 42, 50]) {
          b('oval', milk, u, y, 0, 0.45, 0.45, 1.22);
          if (y === 18 || y === 34)
            for (const s of [-1, 1]) b('star', milk, u, y, 0.5 * s, 1.11, 1.11, 0.07, 0.18);
        }
      if (az < -210 && bz < -210 && len > 24) {
        const w = len * 0.69;
        b('box', milk, 0, 29, 0, w + 2, 29, 1.53);
        b('box', glow(0x74cfff), 0, 29, 0, w, 27, 1.6);
        for (const y of [15, 29, 43]) b('box', milk, 0, y, 0, w + 2, 0.62, 1.91);
        for (let u = -1; u <= 1; u++) b('box', milk, (w * u) / 3, 29, 0, 0.61, 28, 2);
        for (let j = 0; j < 4; j++)
          b('oval', glow(0xfff9df), w * 0.22 + j * 0.87, 35, 1, 3.53, 2 + Math.sin(j), 0.13);
        b('oval', glow(0xffdd66), -w * 0.24, 37, 0.9, 5, 5, 0.3);
        b('box', milk, 0, 14.4, 1, w + 3, 0.94, 3.7);
        for (const s of [-1, 1])
          for (let q = 0; q < 4; q++)
            b('soft', q % 2 ? accents[i] : palette[i], s * (w * 0.5 + 0.9 - q * 0.83), 29, 1.6, 1.7, 30, 1.4);
      }
    } else {
      for (const s of [-1, 1]) {
        b('box', milk, s * (len / 2 - 0.35), 20.5, 0, 0.92, 41, 1.7);
        b('box', accents[i], s * (len / 2 - 0.35), 20.5, 0, 0.43, 41, 1.81);
      }
      for (let j = -2; j <= 2; j++)
        for (const s of [-1, 1]) b('star', glow(honey), j * len * 0.16, 43.8, s * 0.69, 1.8, 1.8, 0.26);
    }
    k.bake();
    area.hits = (u, t, pad = 0) => {
      const a = u - area.x,
        b = t - area.z;
      return (
        Math.abs(a * dx + b * dz) < len * (len / 2 + (door ? -0.77 : 0.69) + pad) &&
        Math.abs(b * dx - a * dz) < len * (0.72 + pad)
      );
    };
    walls.push(area);
  }
  partitions.forEach((a) => wall(a, false));
  doors.forEach((a) => wall(a, true));
  for (const [i, shape] of shapes.entries()) {
    const node = group(root);
    const a = furnishing(node, shape, i);
    surfaces.push(a);
    sections.push({ node, ...a });
  }
  function solid(x, z, w, d, h, color) {
    const a = flat(x, z, w, d, h);
    surfaces.push(a);
    fixed.push(a);
    const [node, k] = make(a);
    node.position.set(a.x, 0, a.z);
    k.piece('soft', color, 0, a.h / 2, 0, a.w, a.h, a.d);
    k.piece('box', milk, 0, a.h - 0.35, 0, a.w + 0.14, 0.7, a.d + 0.1);
    return k;
  }
  // Galley along the original west wall, with a worktop, drawers, sink and hob.
  const counter = solid(49, -126, 62, 214, 81, mint),
    b = counter.piece;
  for (let i = 0; i < 6; i++) {
    const z = (i - 2.5) * 7.06;
    for (const [y, h] of [
      [6.2, 10.3],
      [13.74, 4],
    ]) {
      b('soft', i % 2 ? 0x50cbbb : 0x65ded4, 6.24, y, z, 0.35, h, 6.76);
      b('log', honey, 6.57, y + h * 0.32, z, 0.32, 2.39, 0.32, 0, Math.PI / 2);
    }
  }
  b('soft', 0x69a8be, 0, 16.32, -9, 4.81, 0.22, 7.3);
  b('soft', 0x288aa6, 0, 16.5, -9, 4.2, 0.11, 6.65);
  b('ring', milk, -2, 17.74, -9, 3.28, 4, 5);
  b('soft', ink, 0, 16.35, 5, 5.54, 0.21, 7.23);
  for (const x of [-1.22, 1.22])
    for (const z of [3.3, 6.7]) b('ring', glow(0xff6a53), x, 16.55, z, 1.91, 1.91, 2, 0, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    b('log', [grape, coral, honey][i], -1, 17, 14 + i * 2, 1.74, 1.7);
    b('log', milk, -1, 18, 14 + i * 2, 1.87, 0.39);
  }
  counter.bake();
  const topUnit = flat(32, -126, 30, 215, 205);
  const [upper, cabs] = make(topUnit);
  upper.position.set(topUnit.x, 0, topUnit.z);
  cabs.piece('box', 0x127982, 0, 34, 0, 6, 14, 43);
  for (let i = 0; i < 6; i++) {
    const z = (i - 2.5) * 7.08;
    cabs.piece('soft', i % 2 ? 0x5bcfbc : 0x9be5d2, 3, 34, z, 0.65, 13.6, 6.86);
    cabs.piece('log', honey, 3.54, 29, z, 0.36, 2.52, 0.36, 0, Math.PI / 2);
  }
  cabs.piece('box', glow(0xffeb9e), 2.42, 26.88, 0, 0.68, 0.45, 41);
  cabs.bake();
  // A contrasting tile inlay distinguishes the open kitchen from the sitting area.
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 11; j++)
      extras.piece(
        'box',
        (i + j) % 2 ? 0xccf5e1 : 0x9bdfdb,
        5.6 + i * 4,
        0.032,
        -45 + j * 4,
        3.96,
        0.024,
        3.96,
      );

  const cupboard = solid(75, -254, 45, 38, 202, 0x4abeb7);
  cupboard.piece('box', milk, 4.52, 25, 0, 0.26, 0.38, 7.56);
  for (const y of [20, 30]) cupboard.piece('soft', honey, 4.71, y, 2.6, 0.43, 4, 0.45);
  cupboard.bake();
  const ledge = solid(461, -109, 30, 126, 44, 0x6683cf);
  ledge.bake();
  const desk = solid(-52, -202, 36, 55, 89, 0x518ec8);
  desk.bake();
  const bookcase = solid(-288, -178, 16, 24, 49, 0x8048be);
  bookcase.bake();
  // A small bathroom with a shallow shower tray, washbasin and towel rail.
  extras.piece('soft', milk, 86, 3.16, 26.7, 14, 0.32, 13.4);
  extras.piece('soft', 0x5fd2e8, 86, 3.32, 26.7, 12.9, 0.18, 12.3);
  for (let i = 0; i < 5; i++)
    extras.piece('ring', glow(milk), 82 + i * 1.67, 3.44, 24 + Math.sin(i) * 2, 1.3, 0.96, 1, 0, Math.PI / 2);
  extras.piece('log', 0xc2e8fa, 92, 20, 19, 0.53, 36);
  extras.piece('log', 0xd1e8fa, 89.5, 37, 19, 0.52, 5, 0.52, Math.PI / 2);
  extras.piece('log', milk, 87, 36.71, 19, 3.5, 0.58);
  extras.piece('oval', milk, 61.8, 15.46, 45.8, 10, 1.9, 8);
  extras.piece('oval', 0x53c7e0, 61.8, 16.05, 45.8, 8.35, 1, 6.53);
  extras.piece('ring', milk, 61.7, 17, 48.5, 2.9, 4.6, 5, 0, 0, Math.PI / 2);
  extras.piece('oval', milk, 85, 8.26, 43, 9.3, 1.38, 8.44);
  extras.piece('oval', 0x6bbce3, 85, 8.95, 42.84, 7.3, 0.31, 5.83);
  extras.piece('soft', milk, 85, 9.25, 47.5, 8, 11, 2.9);
  extras.piece('log', honey, 85, 14.95, 47.5, 1.6, 0.4);
  extras.piece('log', honey, 91.8, 22, 32, 0.43, 10, 0.43, 0, Math.PI / 2);
  extras.piece('soft', coral, 91.8, 17, 32, 1, 10.8, 7.8);
  extras.piece('box', milk, 91.22, 13, 32, 0.16, 0.68, 7.8);
  const mirror = solid(464, 221, 24, 49, 97, 0x3394b3);
  mirror.bake();
  for (const x of [251, 373])
    for (const z of [-147, -99]) {
      extras.piece('log', 0x974c2f, x * S, 6.5, z * S, 1.15, 13);
      extras.piece('log', honey, x * S, 1, z * S, 1.24, 0.61);
    }
  for (let i = 0; i < 3; i++) {
    const x = 65 + i * 1.52;
    extras.piece('oval', [coral, mint, honey][i], x, 14.88, -27, 1.81, 1.92, 1.81);
    extras.piece('oval', mint, x + 0.39, 15.92, -27, 0.93, 0.49, 0.5, 0.5);
  }
  teddy(extras, -92, 16, -11, 5.5);
  teddy(extras, -9, 16.2, -24, 5);
  teddy(extras, 47, 14.2, 7, 4.5);
  const detail = playthings(root, springs);
  function height(x, z, y = 0) {
    for (const a of walls) if (a.hits(x, z) && (!a.door || y > 40)) return a.h;
    let h = Math.abs(x - 86) < 7 && Math.abs(z - 26.7) < 6.7 ? 3.42 : 0;
    if ((x - 61.8) ** 2 / 25 + (z - 45.8) ** 2 / 16 < 1) h = 16.48;
    if ((x - 85) ** 2 / 21 + (z - 43) ** 2 / 18 < 1) h = 9;
    if (Math.abs(x - 85) < 4 && Math.abs(z - 47.5) < 1.45) h = 14.75;
    if (Math.abs(x - topUnit.x) < 3.25 && Math.abs(z - topUnit.z) < 21.5 && y > 26) h = 41;
    for (const a of surfaces)
      if (Math.abs(x - a.x) <= a.w / 2 && Math.abs(z - a.z) <= a.d / 2)
        h = Math.max(h, a.at ? a.at(x, z) : a.h);
    return Math.max(h, detail.floor(x, z, y));
  }
  function ladder(x, z) {
    const h = height(x, z - 0.77);
    ladders.push({ x, z, h });
    for (const s of [-1, 1]) extras.piece('log', grape, x + s * 1.53, h / 2 + 0.5, z, 0.34, h + 1);
    for (let y = 0.74; y < h + 0.6; y += 1.17)
      extras.piece('log', honey, x, y, z, 0.31, 3.2, 0.31, Math.PI / 2);
  }
  ladder(-82, 16.42);
  ladder(-20, 0.99);
  ladder(13, -3.69);
  let edge = -12;
  while (edge > -26 && !height(58, edge)) edge -= 0.1;
  ladder(58, edge + 0.11);
  for (const a of ladders) {
    for (const s of [-1, 1]) extras.piece('star', glow(honey), a.x + s * 1.53, a.h + 1, a.z, 0.94, 0.94, 0.3);
  }
  extras.bake();
  function tick(p, time) {
    detail.tick(p, time);
    for (const a of sections) {
      const dz = a.z - p.z,
        dx = Math.abs(a.x - p.x);
      const onTop = a.at ? a.at(p.x, p.z) > 0 : a.h < 50 && dx < a.w / 2 && Math.abs(dz) < a.d / 2;
      const cut =
        !onTop &&
        dz + a.d / 2 > -0.35 &&
        dz - a.d / 2 < 31 &&
        dx < a.w / 2 + (a.d > a.w * 3 ? 3.7 : 5) &&
        p.y + Math.max(0, dz - a.d / 2) * 0.49 < a.h - 0.2;
      if (cut === a.cut) continue;
      a.cut = cut;
      for (const m of a.node.children) {
        m.material.transparent = cut;
        m.material.opacity = cut ? 0.055 : 1;
        m.material.depthWrite = !cut;
        m.material.needsUpdate = true;
      }
    }
  }
  // Path through real doors. Keep the hero below lintels, even when calling a train.
  const nodes = [
    [-70, 34],
    [-47, 36],
    [-34, 33],
    [-34, 18],
    [-33, 0],
    [-13, 29],
    [0, 28],
    [11, 28],
    [23, 28],
    [23, 14],
    [23, -2],
    [36, 33],
    [62, 33],
    [76, 33],
    [80, -10],
    [49, -30],
    [-82, 10],
    [-82, -31],
    [-21, -17],
  ].map(([x, z]) => new V(x, 21, z));
  const barriers = walls.filter((a) => !a.door);
  function clear(a, b, pad = 0.35) {
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const n = Math.ceil(Math.hypot(dx, dz) * 1.7);
    for (const w of barriers) {
      if (
        Math.min(a.x, b.x) > w.x + w.w / 2 + 2 ||
        Math.max(a.x, b.x) < w.x - w.w / 2 - 2 ||
        Math.min(a.z, b.z) > w.z + w.d / 2 + 2 ||
        Math.max(a.z, b.z) < w.z - w.d / 2 - 2
      )
        continue;
      for (let i = 0; i <= n; i++) if (w.hits(a.x + (dx * i) / n, a.z + (dz * i) / n, pad)) return false;
    }
    return true;
  }
  const edges = nodes.map((a) => nodes.filter((b) => a !== b && clear(a, b, 1.25)));
  function route(p, dest) {
    if (clear(p, dest, 0)) return [dest];
    const q = [p],
      prev = new Map([[p, null]]);
    for (let i = 0; i < q.length; i++) {
      const u = q[i];
      if (i && clear(u, dest, 0.1)) {
        const path = [dest];
        for (let v = u; v !== p; v = prev.get(v)) path.unshift(v);
        return path;
      }
      const next = i ? edges[nodes.indexOf(u)] : nodes.filter((v) => clear(u, v, 0));
      for (const v of next)
        if (!prev.has(v)) {
          prev.set(v, u);
          q.push(v);
        }
    }
    return [dest];
  }
  let last,
    via,
    px = 0,
    pz = 0;
  function waypoint(p, dest) {
    if (last !== dest || Math.hypot(px - p.x, pz - p.z) > 1.3 || !via) {
      px = p.x;
      pz = p.z;
      last = dest;
      via = route(p, dest)[0];
    }
    return via;
  }
  return {
    height,
    detail,
    tick,
    route,
    waypoint,
    underCabinet: (x, z) => Math.abs(x - topUnit.x) < 3.25 && Math.abs(z - topUnit.z) < 21.5,
    ladder,
    ladders,
    springs,
    surfaces,
    walls,
    floors,
    underDoor: (x, z) => walls.some((a) => a.door && a.hits(x, z)),
  };
}
