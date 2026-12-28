import * as T from 'three';
import { kit, group, glow, V } from './expedition.js';

const { sin, cos, PI } = Math;
const { smoothstep } = T.MathUtils;
const red = 0xd12f41,
  green = 0x11855e,
  cream = 0xfff1cc,
  stone = 0xe6bc8d,
  iron = 0x244662,
  gold = 0xffb52c;
export const currents = [
  [130, -3],
  [187, 3],
  [326, 0],
  [460, -2],
];
export const bridges = [45, 282, 430, 480];
export const center = (d) => (15 * sin(0.028 * d) + 4.8 * sin(0.063 * d)) * (1 - smoothstep(d, 255, 360));
export const channel = (d) =>
  1 - smoothstep(Math.min(...[92, 236, 380].map((k) => Math.abs(k - d))), 4, 17);
export const halfWidth = (d) => 9 + channel(d) * 4.5 + 3 * smoothstep(d, 230, 300);

function valley(root) {
  const pos = [],
    rgb = [],
    faces = [];
  for (let d = -35; d <= 615; d++) {
    const w = halfWidth(d),
      x = center(d),
      city = d > 296;
    const profile = [
      [-85, 2, 0x68ba60],
      [-w - 1, 1.3, city ? stone : 0x91ce54],
      [-w, 0.04, city ? stone : 0xffe399],
      [-w, 0, 0x73eed6],
      [-w + 2, 0, 0x1bc5ca],
      [0, 0, 0x197fc3],
      [w - 2, 0, 0x1bc5ca],
      [w, 0, 0x73eed6],
      [w, 0.04, city ? stone : 0xffe399],
      [w + 1, 1.3, city ? stone : 0x91ce54],
      [85, 2, 0x68ba60],
    ];
    for (const [j, [offset, y, color]] of profile.entries()) {
      const a = pos.length / 3,
        b = a - profile.length;
      pos.push(x + offset, y, -d);
      rgb.push(...new T.Color(color));
      if (j && d > -35) faces.push(b - 1, b, a, a, a - 1, b - 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(faces);
  root.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
}

function flag(k, x, y, z, size = 1) {
  k.piece('log', iron, x, y + 2 * size, z, 0.1 * size, 4 * size, 0.1 * size);
  for (const [i, c] of [red, 0xffffff, green].entries())
    k.piece('box', c, x + size, y + (3.8 - 0.4 * i) * size, z, 2 * size, 0.405 * size, 0.1 * size);
}

// The second half follows the quays past a domed parliament and two chain bridges.
function parliament(k, x, z) {
  const p = k.piece;
  p('box', stone, x, 0.95, z, 13, 2.1, 50);
  p('box', cream, x, 6.2, z, 12, 10, 46);
  p('box', red, x, 11.3, z, 11.7, 1.7, 46);
  for (let j = -10; j <= 10; j++) {
    const at = z + j * 2.15;
    p('box', stone, x - 6.1, 6.4, at, 1, 11, 0.38);
    p('cone', cream, x - 6.1, 12.95, at, 0.97, 2.7, 0.97);
    for (const y of [4, 8.2]) {
      p('box', iron, x - 6.04, y, at + 1, 0.16, 2.12, 1.02);
      p('oval', iron, x - 6.04, y + 1.04, at + 1, 0.2, 1.1, 1.03);
    }
  }
  for (const j of [-1, 0, 1]) {
    const at = z + j * 18;
    p('box', cream, x - 1, 7.2, at, 13.4, 13.5, 8.4);
    for (const s of [-1, 1]) {
      const tx = x - 7.5,
        tz = at + s * 3.52;
      p('log', stone, tx, 8, tz, 1.78, 15);
      p('cone', red, tx, 17.1, tz, 2.45, 5);
      p('oval', gold, tx, 19.65, tz, 0.5);
    }
    for (let i = -1; i <= 1; i++) {
      p('box', iron, x - 7.78, 7, at + i * 1.72, 0.23, 5.9, 1.06);
      p('oval', iron, x - 7.78, 10, at + i * 1.72, 0.22, 1.7, 1.06);
    }
    if (j) p('cone', red, x - 1, 15.6, at, 11, 5, 11);
  }
  p('log', cream, x, 14, z, 11.5, 7);
  p('oval', red, x, 17, z, 11.7, 11.8, 11.7);
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8;
    p('log', stone, x + 5.73 * sin(a), 15.1, z + 5.73 * cos(a), 0.52, 5.2);
    p('cone', gold, x + 5.73 * sin(a), 18.1, z + 5.73 * cos(a), 0.66, 1.6);
  }
  p('log', gold, x, 23, z, 1.11, 4.2);
  flag(k, x, 24, z, 1.2);
}

function bridge(k, d, arches) {
  const x = center(d),
    z = -d,
    w = halfWidth(d);
  const p = k.piece;
  p('box', iron, x, 8.2, z, 2 * w + 34, 1.35, 4);
  p('box', cream, x, 8.98, z, 2 * w + 34, 0.38, 4.2);
  for (const s of [-1, 1]) {
    const tx = x + s * (w + 0.7);
    p('box', stone, tx, 6.5, z, 4.5, 13, 6);
    p('box', cream, tx, 13.25, z, 5.15, 0.85, 6.7);
    p('box', iron, tx, 10.6, z + 3.03, 2, 3.8, 0.2);
    flag(k, tx - 0.9, 13.6, z, 1.14);
    for (let i = 0; i < 3; i++) p('box', cream, tx, 2 + i * 2, z, 4.7, 0.32, 6.2);
  }
  for (const s of [-1, 1]) {
    const at = (u) =>
      new V(x + u * (w + 0.7), arches ? 10 + 3.3 * u * u : 8.1 - 1.6 * (1 - u * u), z + s * 1.85);
    for (let j = -14; j < 14; j++) {
      const a = at(j / 14),
        b = at((j + 1) / 14);
      k.beam(a, b, 0.3, arches ? 0x187064 : red, 'box');
      if (j % 2 === 0) p('box', iron, a.x, (a.y + 8.2) / 2, a.z, 0.12, Math.abs(a.y - 8.2), 0.12);
      if (j % 4 === 0) {
        p('log', iron, a.x, 9.86, a.z, 0.13, 1.6);
        p('oval', glow(0xffdf8a), a.x, 10.69, a.z, 0.49);
      }
    }
  }
}

function cottage(k, x, z, i, urban) {
  const p = k.piece;
  const h = urban ? 7 + (i % 5) * 1.48 : 4.7;
  p('box', [0xf7cb77, 0xe68c65, 0xffefcd, 0xffb599][i % 4], x, 1 + h / 2, z, 7.2, h, 6.8);
  const roof = urban && i % 3 === 0 ? 0x26857c : 0xbb422e;
  for (const s of [-1, 1]) {
    p('box', roof, x + s * 1.95, h + 2, z, 4.7, 0.48, 7.8, -s * 0.54);
    for (let j = -1; j <= 1; j++) {
      for (let y = 3; y < h + 0.6; y += 3) {
        p('box', iron, x + s * 3.61, y, z + j * 2, 0.24, 1.97, 1.17);
        p('box', 0xffda80, x + s * 3.75, y, z + j * 2, 0.15, 1.47, 0.76);
      }
      p('box', iron, x + j * 2, 3, z + s * 3.43, 1.18, 1.86, 0.23);
    }
  }
  p('box', stone, x + 2, h + 2.6, z - 1.6, 0.89, 2.66, 1);
}

function island(k, d) {
  const x = center(d);
  for (let j = -16; j <= 16; j++) {
    const w = channel(d + j);
    k.piece('box', 0xffcd65, center(d + j), 0.06, -d - j, 7 * w, 0.4, 1.1);
    k.piece('box', 0x85c544, center(d + j), 0.31, -d - j, 6 * w, 0.42, 1.1);
  }
  for (const s of [-1, 1]) {
    k.piece('box', iron, x + s * 1.29, 1.85, -d + 8, 0.13, 3, 0.13);
    for (const a of [-1, 1])
      k.piece('box', glow(0xffe740), x + s * 1.29, 3.21 + a * 0.33, -d + 8, 1.35, 0.35, 0.2, -s * a * 0.62);
  }
  flag(k, x - 0.9, 0.53, -d + 3, 1.6);
  for (const a of [-1, 1]) {
    k.piece('log', 0x91452d, x + a * 1.24, 2, -d - 2, 0.49, 3);
    k.piece('rock', 0x3eaa58, x + a * 1.24, 4.3, -d - 2, 3.8, 5.33, 3.8);
  }
}

function swan(k, x, z, s) {
  k.piece('oval', 0xfffcef, x, 0.37, z, 1.04, 0.8, 1.7);
  k.piece('log', 0xfffcef, x, 0.94, z + 0.57, 0.26, 1.18, 0.26, 0, 0.2);
  k.piece('oval', 0xffffff, x, 1.51, z + 0.72, 0.54);
  k.piece('cone', 0xff8711, x, 1.47, z + 1, 0.29, 0.45, 0.29, 0, PI / 2);
  k.piece('oval', iron, x + s * 0.21, 1.59, z + 0.82, 0.089);
}
export function danube(root, slots) {
  valley(root);
  const art = kit(root, 92),
    p = art.piece;
  for (let j = 0; j < 258; j++) {
    const d = j * 2 - 6,
      z = -d,
      x = center(d),
      w = halfWidth(d);
    for (let i = 0; i < 5; i++) {
      const a = sin(j * 128 + i * 71);
      p(
        'box',
        glow(i % 3 ? 0x6ee5ef : 0xafedff),
        x + a * (w - 0.61),
        0.012,
        z + i * 0.37,
        0.28 + 0.44 * Math.abs(a),
        0.016,
        0.047,
      );
    }
    for (const s of [-1, 1]) {
      const edge = x + s * w;
      if (d < 295) {
        p('rock', j % 3 ? 0x73af49 : 0x547f43, edge + s * 1.7, 1, z, 3.4, 1.7, 3.4);
        if (j % 2 === 0) {
          const h = 3 + sin(j * 7 + s) * 1.18,
            tx = edge + s * 4.2;
          p('log', 0x794634, tx, h * 0.65, z, 0.52, h);
          p('oval', j % 3 ? 0x337f44 : 0x7ab837, tx, 1.1 + h, z, 3.9, h * 1.6, 4.4);
        }
        if (j % 7 === 0) p('rock', 0x549558, edge + s * 31, 0, z, 31, 20 + sin(j * 0.45) * 12, 35);
        if (j % 6 === 0 && d < 200) cottage(art, edge + s * 11, z, j / 6, false);
        if (j % 5 === 1)
          for (let a = -2; a <= 2; a++) {
            const rx = edge - s * (0.8 + cos(j + a) * 0.34);
            p('log', 0x6d9c33, rx, 0.6, z + a * 0.36, 0.08, 1.55);
            p('log', 0x9b551f, rx, 1.4, z + a * 0.36, 0.18, 0.51);
          }
      } else {
        p('box', stone, edge + s * 1.6, 0.73, z, 3.28, 1.87, 2.05);
        if (j % 4 === 0) {
          const tx = edge + s * 1.14;
          p('log', iron, tx, 3.1, z, 0.16, 3.2);
          p('oval', glow(0xffe092), tx, 4.9, z, 0.76);
        }
        if (j % 5 === 0 && !(s === 1 && Math.abs(d - 403) < 31))
          cottage(art, edge + s * 10, z, j / 5, true);
      }
    }
  }
  for (const d of bridges) bridge(art, d, d !== 45);
  for (const d of [92, 236, 380]) island(art, d);
  parliament(art, 23, -403);
  for (const s of [-1, 1]) {
    flag(art, s * 7, 0, -6, 1.4);
    for (const d of [33, 145, 199, 265, 341, 413])
      for (let i = 0; i < 3; i++) swan(art, center(d + i * 1.7) + s * (6.9 + i * 0.38), -d - i * 1.7, s);
  }
  for (const slot of slots) {
    for (const side of [-1, 1]) {
      const x = slot.x + side * 2;
      p('log', red, x, 0.26, slot.z, 0.76, 0.76);
      p('log', cream, x, 0.49, slot.z, 0.78, 0.2);
      p('log', green, x, 0.72, slot.z, 0.76, 0.2);
      p('cone', red, x, 1.12, slot.z, 0.58, 0.75);
    }
  }
  for (const [d, offset] of currents) {
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1])
        p(
          'box',
          glow(0xffdf37),
          center(d) + offset + s * 0.75,
          0.052,
          -d + i * 0.9,
          1.96,
          0.07,
          0.38,
          0,
          0,
          -s * 0.56,
        );
  }
  art.bake();
  const ferry = group(root);
  const boat = kit(ferry);
  boat.piece('oval', 0x124d81, 0, 0.35, 0, 3.6, 1.85, 10);
  boat.piece('box', cream, 0, 1.18, 0, 3.12, 1.6, 7.3);
  boat.piece('box', red, 0, 2.02, 0, 3.62, 0.28, 7.9);
  for (let i = -2; i <= 2; i++) boat.piece('box', iron, 0, 1.46, i * 1.36, 3.28, 0.66, 1.06);
  flag(boat, 0, 2.19, 1, 1);
  boat.bake();
  return (p, time) => {
    ferry.position.set(-11.1, 0.08 * sin(time * 1.8), -335 + sin(time * 0.2) * 22);
    ferry.rotation.z = sin(time * 2) * 0.046;
  };
}
