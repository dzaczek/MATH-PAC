import * as T from 'three';
import { kit, group, glow } from './expedition.js';
import { height, places } from './swiss-map.js';
import { reduced } from './camera.js';

const snow = 0xfff9e9,
  red = 0xe3253e,
  gold = 0xffba24,
  oak = 0x663430,
  dark = 0x203456,
  teal = 0x0b817e;
const sides = [-1, 1];

function flag(piece, x, y, z, size = 2) {
  piece('box', oak, x, y + size, z, size * 0.064, size * 2.15, size * 0.064);
  piece('box', gold, x, y + size * 2.13, z, size * 0.12);
  piece('box', red, x + size * 0.5, y + size * 1.52, z, size, size, 0.07);
  for (const [w, h] of [
    [0.66, 0.2],
    [0.2, 0.66],
  ])
    piece('box', snow, x + size * 0.5, y + size * 1.52, z, w * size, h * size, 0.09);
}

// Timber gable, carved balcony, painted shutters and geranium boxes.
function chalet({ piece }, roof, shutter, plaster) {
  const box = (...a) => piece('box', ...a);
  box(plaster, 0, 1.3, 0, 8, 4.6, 6);
  box(0xb6a595, 0, -0.3, 0, 8.14, 1.15, 6.14);
  box(oak, 0, 4.63, 0, 8.42, 2.52, 6.33);
  for (let i = 0; i < 8; i++) box(i % 2 ? oak : 0x8c4331, 0, 6 + i * 0.3, 0, 8.34 - i, 0.31, 6.3);
  for (const s of sides) {
    box(oak, s * 3.86, 1.86, 3, 0.32, 3.8, 0.26);
    box(oak, s * 2.31, 7.02, 0, 5.62, 0.35, 8.05, -s * 0.55);
    box(roof, s * 2.31, 7.3, 0, 5.69, 0.36, 8.15, -s * 0.55);
    for (let i = 0; i < 7; i++)
      box(roof, s * (4.44 - 0.69 * i), 6.12 + 0.424 * i, 0, 0.24, 0.14, 8.18, -s * 0.55);
    for (const y of [1.73, 4.82]) {
      const x = s * 2.41,
        z = y > 3 ? 3.2 : 3.06;
      box(oak, x, y, z, 1.57, 1.78, 0.18);
      box(0xffdf83, x, y, z + 0.08, 1.34, 1.56, 0.12);
      box(snow, x, y, z + 0.16, 0.1, 1.55, 0.08);
      box(snow, x, y, z + 0.16, 1.32, 0.1, 0.08);
      for (const side of sides) box(shutter, x + side * 1.08, y, z, 0.53, 1.78, 0.14);
    }
    for (let i = 0; i < 9; i++) {
      const x = s * (0.38 + i * 0.42);
      box(oak, x, 3.99, 4.16, 0.22, 0.93, 0.12);
      box(i % 2 ? red : gold, x, 4.56 + (i % 3) * 0.06, 4.22, 0.28, 0.27, 0.25, i);
    }
  }
  box(oak, 0, 1.46, 3, 1.74, 2.94, 0.27);
  box(0xb66534, 0, 1.4, 3.15, 1.3, 2.8, 0.1);
  box(gold, 0.46, 1.4, 3.24, 0.15);
  box(oak, 0, 3.47, 3.61, 8.44, 0.27, 1.46);
  box(0xb35e39, 0, 4.32, 4.21, 8.28, 0.25, 0.27);
  box(0x298755, 0, 4.47, 4.18, 7.73, 0.19, 0.32);
  box(0xc79177, -2.84, 7.21, -0.9, 0.85, 3.1, 0.94);
  box(oak, -2.84, 8.75, -0.9, 1.08, 0.27, 1.2);
  flag(piece, -0.7, 4.72, 3.26, 1.38);
}

function clock({ piece }) {
  piece('box', 0xffe6ac, 0, 5.45, 0, 5.7, 13, 5.7);
  for (const y of [1.2, 7.1, 11.86]) piece('box', oak, 0, y, 0, 6.08, 0.48, 6.08);
  piece('cone', teal, 0, 16, 0, 9, 8, 9);
  for (const [z, r, c] of [
    [2.87, 4.26, dark],
    [3, 3.89, gold],
    [3.1, 3.48, snow],
  ])
    piece('log', c, 0, 9.52, z, r, 0.16, r, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    piece('box', oak, Math.sin(a) * 1.46, 9.52 + Math.cos(a) * 1.46, 3.22, 0.12, 0.32, 0.11, -a);
  }
  piece('box', dark, -0.41, 9.83, 3.31, 0.2, 1.24, 0.1, 0.91);
  piece('box', dark, 0.53, 9.96, 3.35, 0.17, 1.53, 0.1, -0.87);
  for (const s of sides) piece('box', oak, 1.21 * s, 4.67, 2.86, 1, 2.8, 0.23);
  flag(piece, 0, 19.65, 0, 2.6);
}

function fortress({ piece }, palace) {
  const roof = palace ? 0x20539c : 0xb23934,
    stone = palace ? snow : 0xd9bf9f,
    trim = palace ? 0xf9b246 : 0x967769;
  function tower(x, z, w, h, spire) {
    const round = (y, r, l, c) => piece('log', c, x, y, z, r, l, r);
    round(h * 0.5 - 1, w, h + 2, stone);
    round(0.26, w * 1.12, 2.17, trim);
    round(h - 0.55, w * 1.08, 1.5, trim);
    round(h - 1.42, w * 1.17, 0.27, stone);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        r = w * 0.493;
      const slot = (y, r, width, l, c) =>
        piece('box', c, x + Math.sin(a) * r, y, z + Math.cos(a) * r, width, l, 0.48, 0, 0, a);
      if (!spire) slot(h + 0.75, r, w * 0.17, 1.6, stone);
      if (i % 2 === 0)
        for (const y of [h - 4, h - 8]) {
          slot(y, r, 0.72, 1.96, dark);
          slot(y - 0.99, r + 0.08, 0.98, 0.18, trim);
          slot(y + 0.44, r + 0.03, 0.45, 0.69, glow(0xffd675));
        }
    }
    if (spire) {
      const tip = h + spire;
      piece('cone', roof, x, h + spire / 2, z, w * 1.42, spire, w * 1.42);
      round(h + 0.12, w * 1.39, 0.33, trim);
      round(h + spire * 0.3, w * 1.06, 0.21, trim);
      round(tip, 0.52, 0.73, gold);
      if (h >= 17) flag(piece, x, tip, z, 3.39);
    }
  }
  if (palace) {
    tower(0, -8, 8, 19, 14);
  } else {
    // The lakeside keep has a tiled saddle roof and a tall watchtower.
    piece('box', stone, 0, 6.6, -8, 14, 15, 7);
    for (let i = 0; i < 8; i++) piece('box', stone, 0, 14.25 + i * 0.49, -8, 14 - i * 1.76, 0.51, 7);
    for (const s of sides) {
      piece('box', roof, s * 3.65, 16.05, -8, 8.74, 0.65, 8.7, -s * 0.51);
      for (let j = 0; j < 7; j++)
        piece('box', roof, s * (7.11 - j * 1.11), 14.45 + j * 0.62, -8, 0.42, 0.18, 8.85, -s * 0.51);
      for (const row of [8, 12])
        for (const x of [1.32, 3.54, 5.7]) piece('box', dark, x * s, row, -4.47, 0.72, 1.9, 0.26);
    }
  }
  const door = palace ? -3.41 : -4.41;
  for (const s of sides) {
    piece('box', oak, s * 0.98, 2.06, door, 1.93, 4.52, 0.36);
    for (const y of [1.56, 3.48]) piece('box', gold, s * 1.48, y, door + 0.22, 0.97, 0.18, 0.12);
    piece('log', gold, s * 0.42, 2.28, door + 0.26, 0.32, 0.13, 0.32, 0, Math.PI / 2);
  }
  for (const s of sides) {
    tower(10.3 * s, -5, 6.2, palace ? 16 : s === 1 ? 22 : 12, palace ? 10 : s === 1 ? 7 : 0);
    tower(7.7 * s, 4, 6.2, palace ? 12 : 10, palace ? 8 : 0);
    piece('box', stone, 9 * s, 3.3, 0, 3.6, 8.8, 10);
    piece('box', roof, 9 * s, 7.95, 0, 4.2, 0.69, 10);
    // Through passage under the gatehouse, with twin guard banners.
    piece('box', stone, 4.4 * s, 4.14, 4, 2.7, 10.6, 3.7);
    piece('box', roof, 4.35 * s, 6, 6, 1.65, 4.8, 0.2);
    piece('box', gold, 4.35 * s, 6, 6.16, 0.77, 0.77, 0.2, 0.785);
    for (let i = 0; i < 4; i++) {
      const a = ((i + 0.5) * Math.PI) / 8;
      piece('box', trim, 3.18 * s * Math.sin(a), 4.6 + 3.18 * Math.cos(a), 4, 1.45, 0.84, 3.96, -s * a);
    }
  }
  piece('box', stone, 0, 9.3, 4, 11, 3.45, 3.69);
  piece('box', trim, 0, 10.92, 4, 11, 0.4, 4.16);
  for (let i = -3; i <= 3; i++) {
    piece('box', stone, i * 1.56, 11.71, 4, 0.86, 1.24, 3.75);
    piece('box', dark, i * 1.46, 9.45, 5.91, 0.54, 1.28, 0.22);
  }
  if (palace) {
    piece('box', roof, 0, 11.86, 4, 11, 1.48, 4.06);
    piece('box', trim, 0, 12.7, 4, 11, 0.24, 4.38);
    piece('log', trim, 0, 11.36, 6.45, 3.04, 0.71, 3.04, 0, Math.PI / 2);
    piece('log', roof, 0, 11.36, 6.83, 2.55, 0.33, 2.55, 0, Math.PI / 2);
    piece('box', snow, 0, 11.36, 7, 1.1, 1.1, 0.25, 0.785);
  } else flag(piece, -1.34, 11.42, 4, 2.68);
}

function lighthouse({ piece }) {
  for (let i = 0; i < 5; i++)
    piece('log', i % 2 ? red : snow, 0, 0.4 + 2.18 * i, 0, 4.9 - i * 0.47, 2.26, 4.9 - i * 0.47);
  piece('log', dark, 0, 10.36, 0, 4.23, 0.52, 4.23);
  piece('log', glow(0xffe13f), 0, 11.63, 0, 2.74, 2.23, 2.74);
  for (const s of sides) piece('log', dark, 1.39 * s, 11.63, 0, 0.16, 2.36, 0.16);
  piece('cone', red, 0, 13.61, 0, 4.14, 2.33, 4.14);
  piece('box', oak, 0, 1.45, 2.37, 1.44, 2.9, 0.34);
  piece('log', dark, 0, 5.03, 1.93, 1, 0.28, 1, 0, Math.PI / 2);
  flag(piece, 0, 14.52, 0, 1.43);
}

function jetty(piece) {
  for (let i = 0; i < 12; i++) {
    const z = 86.43 - i * 0.66;
    piece('box', i % 2 ? 0xb56234 : 0xe89056, 73.55, 0.08, z, 3.74, 0.32, 0.62);
    if (i % 5 === 0)
      for (const s of sides) {
        piece('log', oak, 73.55 + s * 1.81, 0.32, z, 0.48, 1.7, 0.48);
        piece('log', snow, 73.55 + s * 1.81, 1.09, z, 0.51, 0.21, 0.51);
      }
  }
}

function steamer({ piece }) {
  piece('oval', red, 0, 0, 0, 15, 2.8, 5.6);
  piece('oval', snow, 0, 1.11, 0, 14.2, 1.02, 5);
  piece('box', snow, 0, 2, 0, 10.7, 1.76, 3.4);
  piece('box', dark, 0, 2.93, 0, 11.7, 0.26, 4.15);
  for (let i = -5; i <= 5; i++) piece('box', 0x1c5485, i, 2.19, 0, 0.79, 0.92, 3.49);
  for (const s of sides) {
    piece('log', red, s * 1.72, 4.55, 0, 1.35, 3.47, 1.35, 0.13);
    piece('log', dark, s * 1.72 - 0.18, 6.13, 0, 1.49, 0.62, 1.49, 0.13);
    piece('log', snow, s * 1.72 - 0.12, 5.58, 0, 1.35, 0.56, 1.35, 0.13);
    for (const [r, c, z] of [
      [3.52, snow, 2.42],
      [3.22, red, 2.56],
      [0.74, gold, 2.69],
    ])
      piece('log', c, 0, 0.86, s * z, r, 0.32, r, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) piece('box', snow, 0, 0.86, 2.74 * s, 0.12, 3, 0.12, (i * Math.PI) / 6);
  }
  flag(piece, -5.34, 2.87, 0, 1.4);
}

// Lay a continuous gravel path over the terrain. Narrow cobbled shoulders
// are in the same mesh so the lane stays legible from a balloon.
function lanes(root) {
  const pos = [],
    colors = [],
    faces = [];
  function lane(points, r, lift) {
    const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
    const n = Math.ceil(curve.getLength());
    for (let i = 0; i <= n; i++) {
      const p = curve.getPointAt(i / n),
        t = curve.getTangentAt(i / n);
      const offsets = [-r, -r + 0.31, -r * 0.51, 0, r * 0.51, r - 0.31, r];
      for (let j = 0; j < offsets.length - 1; j++) {
        const start = pos.length / 3,
          edge = j === 0 || j === offsets.length - 2;
        const tint = new T.Color(edge ? (i % 2 ? 0xa78c72 : 0xbd9b76) : 0xf6d391);
        for (const v of [offsets[j], offsets[j + 1]]) {
          const x = p.x + t.z * v,
            z = p.z - t.x * v;
          pos.push(x, height(x, z) + lift, z);
          colors.push(tint.r, tint.g, tint.b);
        }
        const prev = start - 2 * (offsets.length - 1);
        if (i > 0) faces.push(prev, start, start + 1, prev, start + 1, prev + 1);
      }
    }
  }
  lane([[0, 154], places.village, [0, 101], [4, 83], [13, 62], [24, 49], [37, 37]], 3.57, 0.052);
  lane(
    [
      places.cheese,
      [-48, 112],
      [-30, 118],
      [-14, 118],
      places.village,
      places.exit,
      [29, 124],
      places.harbor,
      [77, 94],
      [77, 86],
    ],
    2.54,
    0.085,
  );
  lane([[-166, 10], places.castle, [-154, -18.6]], 2.68, 0.055);
  lane([[173, 65], places.palace, [160, 38]], 2.68, 0.055);
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geom.setIndex(faces);
  geom.computeVertexNormals();
  const mesh = new T.Mesh(geom, new T.MeshStandardMaterial({ vertexColors: true }));
  mesh.receiveShadow = true;
  root.add(mesh);
}

export function swissTowns(root) {
  const buildings = [];
  function landmark(x, z, w, d, h, build, yaw = 0, passage = 0) {
    const node = group(root, x, height(x, z), z);
    node.rotation.y = yaw;
    const k = kit(node);
    build(k);
    k.bake();
    buildings.push({ node, w, d, h, passage, cut: false });
    return node;
  }
  lanes(root);
  function house(x, z, yaw, roof, shutter, plaster) {
    landmark(x, z, 5, 4, 9, (k) => chalet(k, roof, shutter, plaster), yaw);
  }
  house(-11, 128, 0.47, red, teal, 0xffefc7);
  house(12, 111, -0.48, 0xb03033, teal, 0xffce73);
  house(-23, 126, 0.23, teal, red, snow);
  house(-17, 106, 0.35, 0xe05a2c, teal, snow);
  house(21, 101, -0.36, 0xd6462a, red, snow);
  landmark(-9, 113, 3, 3, 20, clock, 0.23);
  landmark(-154, -14, 14, 7, 32, (k) => fortress(k, false), 0, 2.4);
  landmark(160, 42, 14, 7, 35, (k) => fortress(k, true), 0, 2.4);
  house(56, 102, 0.57, teal, red, snow);
  house(87, 106, -0.5, red, teal, snow);
  const ferry = landmark(78, 75, 7, 3, 7, steamer, 0.21);
  landmark(67, 89, 2.5, 2.5, 15, lighthouse);
  const { piece, bake } = kit(root);
  jetty(piece);
  for (const [x, z] of [places.castle, places.palace]) {
    for (const s of sides)
      for (let i = 0; i < 4; i++) {
        const u = x + s * (6.36 + 0.93 * i),
          v = z - 4.45 + i * 1.62,
          y = height(u, v);
        piece('rock', 0x12724e, u, y + 0.38, v, 2.6, 2.17, 2.6);
        piece('rock', i % 2 ? gold : red, u, y + 1.38, v, 0.97, 0.66, 0.97);
      }
  }
  for (const s of sides) {
    for (const z of [138, 123, 107, 94]) {
      const x = 5.1 * s,
        y = height(x, z);
      piece('log', dark, x, y + 1.68, z, 0.16, 3.54, 0.16);
      piece('log', dark, x, y + 0.31, z, 0.48, 0.74, 0.48);
      piece('box', glow(0xffdf75), x, y + 3.68, z, 0.64, 0.87, 0.64);
      piece('cone', dark, x, y + 4.33, z, 1.22, 0.69, 1.22);
      piece('box', dark, x, y + 3.26, z, 0.79, 0.13, 0.79);
      for (let i = -5; i <= 5; i++) {
        const fx = x + s * (0.54 + 0.34 * Math.cos(i * 2)),
          fz = z + i * 0.41,
          fy = height(fx, fz);
        piece('rock', 0x398241, fx, fy + 0.22, fz, 0.84, 0.83, 0.68);
        piece('rock', [red, gold, snow][(i + 6) % 3], fx, fy + 0.61, fz, 0.36);
      }
    }
  }
  bake();

  return {
    tick(p, time) {
      if (!reduced) {
        ferry.position.y = 0.12 * Math.sin(time * 1.3);
        ferry.rotation.z = 0.022 * Math.sin(time * 1.82);
      }
      // A building cutaway keeps the avatar visible on the far side.
      for (const building of buildings) {
        const { node, w, d, h, passage } = building;
        const dx = Math.abs(p.x - node.position.x),
          dz = node.position.z - p.z;
        const throughGate = dx < passage && dz < 2.4 && p.y < node.position.y + 2;
        const cut =
          !throughGate && dx < w + 0.85 && dz > -d - 0.32 && dz < d + 12 && p.y < node.position.y + h;
        if (building.cut === cut) continue;
        building.cut = cut;
        for (const { material } of node.children) {
          material.transparent = cut;
          material.opacity = cut ? 0.13 : 1;
          material.depthWrite = !cut;
          material.needsUpdate = true;
        }
      }
    },
  };
}
