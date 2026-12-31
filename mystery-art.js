import * as T from 'three';
import { V, group, glow } from './expedition.js';
import { toys, ink, milk, coral, grape, aqua, teddy } from './tiny-art.js';
import { reduced } from './camera.js';

const { sin, cos, PI } = Math;
const mahogany = 0x88394a,
  oak = 0xd97a46,
  gold = 0xffbd47,
  cream = 0xffedbc;
const covers = [0xea4964, 0x358ebc, 0x8c55cf, 0x19aa91, 0xff9133, 0x4256ab, 0xed6b9b];

function cloud(k, x, y, z, r) {
  for (const [dx, dy, s] of [
    [-0.53, 0.14, 0.83],
    [0.49, 0.18, 0.88],
    [-0.12, 0.32, 1.13],
    [0, -0.01, 1.53],
  ]) {
    k.piece(
      'oval',
      dy < 0 ? 0xbecafc : 0xfff8ff,
      x + dx * r,
      y + dy * r,
      z + dy * r,
      s * r,
      s * r * (dy < 0 ? 0.39 : 0.78),
      r * 0.85,
    );
  }
}
function surroundings(k) {
  const { piece: p, beam } = k;
  // The missing sections of the walls and floor end in a bank of clouds.
  p('box', mahogany, -3, -1.48, -8, 133, 2.7, 94);
  for (let row = 0; row < 19; row++) {
    for (let col = 0; col < 5; col++) {
      const x = -70 + col * 30 + (row % 2) * 15;
      p(
        'box',
        [0xe6a46d, 0xf4b477, 0xe89b69, 0xeaa160][(row * 7 + col * 3) % 4],
        x,
        -0.15,
        -53 + row * 5,
        29.85,
        0.28,
        4.91,
      );
      for (const n of [-1, 1])
        p('oval', 0xcf885b, x + n * 12, 0.006, -53 + row * 5 + n, 0.2, 0.045, 0.2);
    }
  }
  for (let j = 0; j < 11; j++) {
    cloud(k, -77 + 15 * j, 2 + 2 * sin(j), -57, 13 + 3 * cos(j));
    cloud(k, -77 + 15 * j, 9 + 7 * cos(j), -82, 18);
    cloud(k, -77 + 15 * j, 0, 47, 12);
    for (const side of [-1, 1]) cloud(k, side * 71, 4 + 3 * sin(j), -56 + j * 10, 11);
  }
  // Tall window and gathered blue velvet curtains.
  for (const x of [-26, 6, 33]) p('soft', cream, x, 29, -52.6, 1.4, 60, 2);
  for (const y of [1, 41, 56]) p('soft', milk, 3.5, y, -52.6, 61, 1.55, 2.2);
  for (const side of [-1, 1]) {
    const a = side < 0 ? -26 : 33;
    for (let i = 0; i < 7; i++) {
      const x = a + side * (i - 3) * 1.54;
      p('log', i % 2 ? 0x4545a1 : 0x6160c9, x, 39, -50.6, 2.7, 36, 2.5, (i - 3) * -0.021);
      p('cone', i % 2 ? 0x464591 : 0x6664cc, x, 12, -50.6, 5, 24, 4, (i - 3) * 0.08);
      p('star', glow(cream), x, 44 + 3 * sin(i), -49.15, 1.2, 1.2, 0.25, i);
    }
    p('soft', gold, a, 22, -50, 12, 1.8, 3.3);
    p('star', glow(0xffe035), a, 22, -48, 4, 4, 0.66);
  }
  p('oval', glow(0xffed9e), 20, 53, -101, 23, 23, 10);
  for (let j = 0; j < 100; j++) {
    const r = 0.4 + 1.4 * (0.5 + 0.5 * cos(j * 45));
    p(
      'star',
      glow(j % 3 ? 0xfff3af : 0x9efffb),
      -96 + ((j * 47) % 195),
      18 + ((j * 17) % 69),
      -95 + 4 * sin(j),
      r,
      r,
      0.19,
      0.4 * j,
    );
  }
  for (let j = 0; j < 29; j++) {
    const x = -60 + j * 4;
    const y = 54 - 6 * Math.abs(sin((j * PI) / 14));
    if (j)
      beam(new V(x - 4, 54 - 6 * Math.abs(sin(((j - 1) * PI) / 14)), -48), new V(x, y, -48), 0.12, ink);
    p('log', oak, x, y - 0.27, -48, 0.6, 0.6, 0.6);
    p('oval', glow([0xffed7e, 0xffaec1, 0x98f7ff][j % 3]), x, y - 1, -48, 1.05, 1.45, 1.05);
  }
  // Lime rug with a woven diamond border.
  for (const [size, color, y] of [
    [0, 0x426351, 0.02],
    [1.2, 0xf6db83, 0.06],
    [2, 0x7baa53, 0.1],
    [4.4, 0x91b854, 0.14],
  ]) {
    p('soft', color, 2, y, -34, 57 - size, 0.12, 31 - size);
  }
  for (let j = 0; j < 34; j++) {
    p('box', 0xffe6a6, -24 + j * 1.6, 0.075, -18.3, 0.54, 0.11, 1.7);
    p('box', 0xf5dc7f, -24 + j * 1.6, 0.22, -20.6, 0.64, 0.06, 0.64, 0, 0, PI / 4);
  }
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6;
    p('star', 0xd0d869, 4 + 15 * cos(a), 0.21, -32 + 9 * sin(a), 1.8, 1.8, 0.05, a, -PI / 2);
  }
  // The projector screen is a night sky instead of a photograph.
  p('soft', ink, 61, 30, -27, 1.4, 25, 40);
  p('box', 0x35378e, 60.2, 30, -27, 0.4, 22, 37);
  for (let j = 0; j < 18; j++)
    p('gem', glow(cream), 59.9, 21 + ((j * 7) % 18), -43 + ((j * 13) % 32), 0.45, 1.2, 0.8);
  p('oval', glow(0xffc251), 59.6, 30, -27, 1, 11, 11);
  p('ring', glow(0x78efff), 59, 30, -27, 19, 4, 9, 0, 0.34, PI / 2);
  // A blanket tent and the slatted storage crates against the side wall.
  for (const side of [-1, 1]) {
    const top = new V(-41, 29, -5),
      bottom = new V(-41 + side * 10, 0, -5);
    beam(top, bottom, 1, side === 1 ? gold : 0xff824b, 'box', 16);
    beam(new V(-41, 29, -5), new V(bottom.x, 0, bottom.z), 1.1, 0xd16a3b);
    for (let i = 1; i <= 5; i++)
      p('star', milk, -41 + side * i * 1.7, 29 - i * 5, 3.2, 1.4, 1.4, 0.25, 0.3);
  }
  p('log', 0xff7b42, -41, 29, -5, 1, 19, 1, 0, PI / 2);
  for (let i = 0; i < 4; i++) {
    const x = -62 + (i % 2) * 1.7;
    p('box', mahogany, x, 4 + i * 8, 0, 11, 7.9, 19);
    for (let j = 0; j < 4; j++)
      p('soft', j % 2 ? oak : 0xe59950, x, 1 + j * 1.94 + i * 8, 0, 11.6, 1.72, 19.7);
    p('soft', ink, x, 5 + i * 8, 10, 0.5 + 4, 1.44, 0.6);
  }
  teddy(k, -62, 32, 0, 7);
}

function library(k, ledges, ladders) {
  const { piece: p, beam } = k;
  p('box', 0x47274f, -46, 23.4, -49, 35, 47, 2);
  for (let i = 0; i < 5; i++) {
    const y = 1.1 + i * 9.2;
    p('box', oak, -46, y - 0.5, -44, 35, 1, 10);
    for (let j = 0; j < 21; j++) {
      const x = -61.5 + j * 1.54;
      const c = covers[(j * 3 + i * 2 + Math.floor(j / 4)) % covers.length];
      const h = 4.9 + 2.6 * (0.5 + 0.5 * sin(j * 4 + i * 13));
      const z = -44.4 + 0.36 * cos(j);
      p('soft', c, x, y + h / 2, z, 1.49, h, 5.9);
      for (const dy of [0.6, 0.92, h - 0.64]) p('box', gold, x, y + dy, z + 2.95, 1.37, 0.13, 0.12);
      if ((j + i) % 3 === 0) p('star', cream, x, y + h * 0.56, z + 3, 1, 1, 0.18);
      else p('soft', cream, x, y + h * 0.58, z + 3, 0.72, h * 0.36, 0.14);
    }
  }
  for (const x of [-63, -29]) {
    p('soft', 0xffedcb, x, 23.6, -44.7, 1.51, 47.2, 10);
    p('oval', gold, x, 48.5, -44, 2.5);
  }
  for (const [x, z, w, d, h] of ledges) {
    p('box', mahogany, x, h - 0.81, z - 3.6, w + 1, 0.54, d + 7.2);
    p('soft', 0xffcf82, x, h - 0.27, z - 3.6, w + 1.38, 0.54, d + 7.6);
    p('box', glow(0xffde75), x, h - 0.73, z + d / 2 + 0.05, w, 0.13, 0.11);
    for (const a of [-1, 1]) {
      p('star', gold, x + a * 14, h - 0.75, -33.7, 1.5, 1.5, 0.39);
      p('box', 0xff7984, x + a * 9, h - 0.62, -33.9, 1.1, 2.6, 0.11);
    }
    for (let i = -12; i <= 12; i++) p('box', 0xbf684b, x + i * 1.2, h + 0.014, -34.52, 0.6, 0.04, 0.09);
  }
  for (const { x, z, low, high } of ladders) {
    for (const side of [-1, 1]) {
      const a = x + side * 1.45;
      beam(new V(a, low - 0.13, z - 0.88), new V(a, high + 1, z - 0.88), 0.34, 0x6b271e);
      p('oval', gold, a, high + 1, z - 0.88, 0.71);
    }
    for (let j = 0; j <= 9; j++) {
      const dz = z - 0.88;
      p('log', j % 2 ? 0xffbd47 : 0xffe694, x, low + 0.42 + j * 0.95, dz, 0.4, 3.14, 0.4, PI / 2);
    }
    for (const s of [-1, 1])
      p('soft', glow(0x69ffe5), x + s * 0.44, high - 1.95, z - 0.49, 1.4, 0.38, 0.35, -s * 0.64);
  }
  // A tiny clock tower and two bookends on the top shelf.
  p('soft', 0x533374, -59, 50.5, -44, 6.5, 8, 4);
  p('oval', gold, -59, 54, -44, 6.45, 6.45, 4);
  p('log', cream, -59, 54, -42, 5.6, 0.6, 5.6, 0, PI / 2);
  for (let i = 0; i < 12; i++)
    p('oval', ink, -59 + 2.32 * sin((i * PI) / 6), 54 + 2.32 * cos((i * PI) / 6), -41.63, 0.25);
  for (const [x, y] of [
    [-59, 56],
    [-57.6, 53.3],
  ])
    beam(new V(-59, 54, -41.5), new V(x, y, -41.5), 0.21, ink);
  for (let i = 0; i < 4; i++) p('soft', covers[i], -33 + i * -0.28, 47.7 + 1.15 * i, -44, 6, 1.1, 5);
  for (const side of [-1, 1]) {
    const x = -46 + side * 15;
    for (const h of [19.5, 37.9]) {
      p('log', 0x168d8f, x, h + 1, -38, 2.6, 2, 2.6);
      p('log', gold, x, h + 1.81, -38, 2.85, 0.36, 2.85);
      for (let i = -2; i <= 2; i++) {
        p(
          'oval',
          i % 2 ? 0x63bd60 : 0x2b966b,
          x + i * 0.48,
          h + 2.8,
          -38 + 0.35 * cos(i),
          0.78,
          2.83,
          0.65,
          -i * 0.5,
        );
      }
    }
  }
}

function volumes(k, books) {
  for (const [i, [x, z, w, d, h]] of books.entries()) {
    const n = Math.ceil(h / 2.25),
      dy = h / n;
    for (let j = 0; j < n; j++) {
      const c = covers[(i + 3 * j) % 7],
        yaw = j === n - 1 ? 0 : sin(i + j) * 0.09;
      const y = (j + 0.5) * dy;
      for (const sign of [-1, 1])
        k.piece('soft', c, x, y + sign * (dy / 2 - 0.12), z, w, 0.24, d, 0, 0, yaw);
      k.piece('box', cream, x, y, z, w - 0.38, dy - 0.28, d - 0.29, 0, 0, yaw);
      k.piece('soft', c, x, y, z + cos(yaw) * (d / 2 - 0.24), w - 0.06, dy, 0.66, 0, 0, yaw);
      for (const sign of [-1, 1])
        k.piece(
          'box',
          gold,
          x + sign * w * 0.34,
          y,
          z + d / 2 + 0.1 - sign * yaw * w * 0.34,
          0.22,
          dy * 0.88,
          0.1,
        );
    }
    k.piece('star', glow(0xffe590), x, h + 0.03, z, 2.3, 2.3, 0.06, 0, -PI / 2);
  }
}

function seating(k, back) {
  const { piece: p } = k;
  p('soft', 0x143752, -5, 4, 24, 62, 7, 20);
  for (let j = 0; j < 3; j++) {
    const x = -25.5 + j * 20.5;
    p('soft', 0x16796e, x, 8.47, 24, 20.4, 4.26, 20);
    back.piece('soft', 0x0e605d, x, 13, 33, 20.5, 14, 4, -0.02, -0.13);
    for (const sign of [-1, 1]) {
      p('oval', 0x104f52, x + 4 * sign, 10.56, 21, 1, 0.16, 1);
      p('box', 0x46af95, x + sign * 9.55, 10.53, 24, 0.15, 0.1, 17);
    }
  }
  p('soft', 0x153749, 16, 4, 7, 20, 7, 16);
  p('soft', 0x1d8c7a, 16, 8.45, 7, 20, 4.3, 16);
  for (const x of [7, 25]) p('box', 0x7fd6ad, x, 10.59, 7, 0.16, 0.09, 14);
  for (const x of [-33, -14, 22]) {
    p('soft', x === -14 ? coral : gold, x, 13.2, 27, 7.5, 7, 3, 0.33);
    for (const side of [-1, 1]) p('star', cream, x, 13.4, 27 + side * 1.53, 3, 3, 0.35, 0.28);
  }
  // Embroidered throw across the chaise, with a stitched edge and tassels.
  for (const [w, c, y] of [
    [6.5, 0x093d58, 10.59],
    [6.15, 0x2873ac, 10.62],
    [5.3, 0x244780, 10.65],
  ]) {
    p('box', c, 20.7, y, 12, w, 0.086, 25);
  }
  for (let i = 0; i < 9; i++) {
    p(
      'star',
      i % 2 ? 0x68ccdb : gold,
      20.7 + sin(4 * i),
      10.73,
      1 + i * 2.69,
      1.69,
      1.69,
      0.08,
      i,
      -PI / 2,
    );
    p('log', cream, 18 + i * 0.67, 10.62, 25.1, 0.24, 1.3, 0.24, 0, PI / 2);
  }
  for (let i = 0; i < 20; i++) {
    for (const x of [6.9, 16.57]) p('box', 0x69c5ae, x, 10.59, 1 + i * 1.24, 0.09, 0.098, 0.67);
  }
}
function table(k, [x, z, w, d, h, r], c) {
  const { piece: p } = k;
  p(r ? 'log' : 'soft', c, x, h - 0.68, z, w, 1.34, d);
  p(r ? 'log' : 'soft', mahogany, x, h - 1.56, z, w - 0.25, 0.5, d - 0.25);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const dx = i * w * 0.29,
        dz = j * d * 0.29;
      k.beam(new V(x + dx * 1.1, 0, z + dz * 1.1), new V(x + dx, h - 1, z + dz), 1.35, oak);
    }
  if (r) p('ring', milk, x, h + 0.01, z, w - 0.94, w - 0.94, 1, 0, PI / 2);
}
function furnishings(k, f) {
  const { piece: p } = k;
  for (const i of [2, 3, 6, 7, 8]) table(k, f[i], i === 3 ? milk : 0xffb45c);
  p('soft', milk, -2.7, 17.1, -25.3, 7, 2.6, 6);
  p('log', ink, -2.7, 17, -22.2, 2, 0.61, 2, 0, PI / 2);
  p('log', glow(aqua), -2.7, 17, -21.85, 1.45, 0.24, 1.45, 0, PI / 2);
  for (let j = 0; j < 6; j++) p('box', 0x4d4671, -5.65 + j * 0.32, 17, -22.25, 0.14, 1, 0.2);
  p('soft', 0x81943b, -51.6, 6, -31, 17, 8.6, 15);
  for (const s of [-1, 1]) p('soft', 0xb7c659, -51.6 + s * 8, 8, -30, 2.3, 8, 15);
  p('soft', 0xb5c86d, -51.6, 14, -39.5, 17, 9, 3);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++)
      p('oval', 0x789245, -57 + i * 3.5, 12.7 + j * 3, -37.99, 0.68, 0.68, 0.2);
  // The exit rises from an open storybook.
  for (const s of [-1, 1]) {
    p('box', grape, 48 + s * 2.15, 17.93, -29, 4.46, 0.66, 5.5, s * 0.12);
    p('soft', milk, 48 + s * 2.15, 18.32, -29, 4.32, 0.47, 5.3, s * 0.12);
  }
  p('log', coral, 39, 19.45, -31, 3.6, 3.7, 3.6);
  p('log', mahogany, 39, 21.31, -31, 3, 0.07, 3);
  p('ring', coral, 36.94, 19.5, -31, 2.65, 2.65, 5);
  p('star', milk, 39, 19.45, -29.19, 1.75, 1.75, 0.1);
  for (const x of [43.4, 48.1]) {
    const z = x === 43.4 ? -2 : -44;
    for (const i of [-1, 1]) p('log', oak, x + 3 * i, 15, z, 0.71, 12, 0.71);
    p('soft', gold, x, 19, z, 8.5, 5, 1);
  }
  for (let i = 0; i < 3; i++) {
    const x = 43 + 1.6 * i;
    p('log', covers[i], x, 18.03, -16, 0.64, 7.8, 0.64, 0, PI / 2, i * 0.23);
    p(
      'cone',
      cream,
      x + 4.39 * sin(i * 0.23),
      18.03,
      -16 + 4.39 * cos(i * 0.23),
      0.67,
      1.12,
      0.67,
      0,
      PI / 2,
      i * 0.23,
    );
  }
}

function glider(root) {
  const node = group(root);
  // Folded paper wings point along local +Z.
  for (const s of [-1, 1]) {
    const pts = [
      0,
      0,
      4,
      s * 3.9,
      0.27,
      -2.5,
      s * 0.6,
      0,
      -1.6,
      0,
      0,
      4,
      s * 0.6,
      0,
      -1.6,
      0,
      -1.03,
      -1.9,
    ];
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    geo.setAttribute(
      'color',
      new T.Float32BufferAttribute(
        [0xffffff, 0xffdf83, 0xfffaf0, 0x88dfff, 0x66cdfe, 0x3469c2].flatMap((c) =>
          new T.Color(c).toArray(),
        ),
        3,
      ),
    );
    geo.computeVertexNormals();
    node.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })));
  }
  const k = toys(node);
  for (const s of [-1, 1]) {
    k.beam(new V(0, 0, 4), new V(s * 3.9, 0.27, -2.5), 0.13, coral);
    k.piece('star', coral, 1.7 * s, 0.21, -1, 1.12, 1.12, 0.09, 0, -PI / 2);
  }
  k.bake();
  return node;
}
function owl(root) {
  const node = group(root),
    k = toys(node),
    p = k.piece;
  p('oval', 0xaf5531, 0, 0, 0, 1.78, 2, 1.35);
  p('oval', 0xffb655, 0, -0.33, 0.46, 1.25, 1.14, 0.56);
  for (const s of [-1, 1]) {
    p('cone', 0x783653, s * 0.58, 0.77, 0, 0.63, 0.94, 0.63, -s * 0.35);
    p('oval', milk, 0.36 * s, 0.24, 0.48, 0.83, 0.83, 0.5);
    p('oval', ink, 0.36 * s, 0.24, 0.72, 0.48, 0.51, 0.2);
    p('oval', glow(0xffffff), 0.36 * s + 0.07, 0.34, 0.83, 0.13);
    p('oval', 0x753151, s * 0.92, -0.2, 0, 0.48, 1, 0.68, s * 0.48);
    p('oval', gold, s * 0.36, -0.89, 0.25, 0.43, 0.27, 0.46);
  }
  p('gem', gold, 0, -0.03, 0.78, 0.38, 0.46, 0.43);
  k.bake();
  return node;
}

function chart(decks, ledges) {
  const ctx = document.getElementById('map').getContext('2d');
  const x = (n) => 145 + n * 2,
    z = (n) => 105 + n * 2;
  function dot(u, v, r, c) {
    ctx.beginPath();
    ctx.arc(u, v, r, 0, 2 * PI);
    ctx.fillStyle = c;
    ctx.fill();
  }
  return (p, goal, side) => {
    ctx.fillStyle = '#2e214d';
    ctx.fillRect(0, 0, 280, 180);
    ctx.fillStyle = '#87588c';
    if (side) {
      for (const [, , , , h] of ledges) ctx.fillRect(27, 156 - h * 2.82, 226, 5);
      ctx.fillRect(40, 128, 92, 14);
    } else {
      for (const [u, v, w, d, h] of decks) {
        ctx.fillStyle = h > 30 ? '#c998fa' : h > 12 ? '#feb572' : '#34ad9e';
        ctx.fillRect(x(u - w / 2), z(v - d / 2), w * 2, d * 2);
      }
    }
    const project = (a) => (side ? [140 + 6 * (a.x + 46), 155 - a.y * 2.82] : [x(a.x), z(a.z)]);
    const a = project(p),
      b = project(goal);
    dot(...b, 10, '#3fff8b');
    dot(...a, 8, 'white');
    dot(...a, 5, '#f12456');
  };
}

// At floor height a stack can be taller than the camera. Cut a sightline
// through foreground geometry only, leaving the landing surface intact.
function cutaway(root) {
  const hero = new V();
  root.traverse((mesh) => {
    if (!mesh.isInstancedMesh) return;
    mesh.material.onBeforeCompile = (shader) => {
      shader.uniforms.roomHero = { value: hero };
      shader.vertexShader =
        'varying vec3 roomPosition;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nroomPosition = (modelMatrix * instanceMatrix * vec4(transformed,1.)).xyz;',
        );
      shader.fragmentShader =
        'uniform vec3 roomHero; varying vec3 roomPosition;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
        vec3 offset=roomPosition-roomHero;
        if(offset.z>0.8 && offset.y>-0.35) {
          vec3 direction=normalize(cameraPosition-roomHero);
          float along=dot(direction,offset);
          if(length(offset-direction*along)<min(5.,1.6+along*.28)) discard;
        }`,
        );
    };
  });
  return hero;
}

export function buildStudy(root, { furniture, books, ladders, ledges, path }) {
  const room = group(root),
    k = toys(room, 36);
  surroundings(k);
  library(k, ledges, ladders);
  furnishings(k, furniture);
  volumes(k, books);
  k.bake();
  const couch = group(room),
    fabric = toys(couch),
    back = group(room),
    pillows = toys(back);
  seating(fabric, pillows);
  fabric.bake();
  pillows.bake();
  const hero = cutaway(room);
  const bird = owl(root),
    plane = glider(root),
    rings = [];
  for (const u of [0.18, 0.36, 0.53, 0.72, 0.87]) {
    const ring = group(root),
      r = toys(ring);
    ring.position.copy(path.getPointAt(u));
    ring.lookAt(path.getPointAt(u + 0.01));
    r.piece('ring', glow(0xffd245), 0, 0, 0, 9.2);
    for (let j = 0; j < 12; j++)
      r.piece(
        'star',
        glow(cream),
        4.6 * cos((j * PI) / 6),
        4.6 * sin((j * PI) / 6),
        0,
        0.79,
        0.79,
        0.3,
        j,
      );
    r.bake();
    rings.push({ ring, u });
  }
  const dust = group(root),
    twinkles = toys(dust);
  for (let i = 0; i < 44; i++) {
    const pos = path.getPointAt((i + 0.5) / 44);
    twinkles.piece(
      'gem',
      glow(i % 3 ? cream : 0x74ffff),
      pos.x,
      pos.y - 1.4,
      pos.z,
      0.31,
      0.62,
      0.31,
      i,
    );
  }
  twinkles.bake();
  bird.position.set(-34, 52.7, -44);
  const shadow = group(root),
    a = toys(shadow);
  a.piece('oval', 0x572a4a, 0, 0, 0, 1.55, 0.065, 1.02);
  a.bake();
  const sky = group(root),
    breeze = toys(sky);
  for (let j = 0; j < 9; j++) cloud(breeze, -70 + 19 * j, 27 + 7 * sin(j * 16), -74, 8 + 4 * sin(j));
  breeze.bake();
  const map = chart([...furniture, ...books, ...ledges], ledges);
  const tangent = new V();
  return {
    tick(p, time, dest, floor, progress, landed, n) {
      hero.copy(p);
      dust.visible = n >= 7 && !landed;
      dust.position.y = sin(time * 3) * 0.22;
      const flying = progress !== null;
      const side = !flying && p.x < -27 && p.z < -20 && n >= 4 && n <= 8;
      map(p, dest, side);
      back.visible = p.z < 13 || flying;
      couch.visible = p.z > -2 || p.y > 8 || p.x < -35;
      sky.position.x = sin(time * 0.21) * 4;
      bird.rotation.z = sin(time * 3) * 0.05;
      bird.rotation.y = sin(time) * 0.37;
      shadow.visible = !flying;
      shadow.position.set(p.x, floor + 0.075, p.z);
      shadow.scale.setScalar(Math.max(0.42, 1 - (p.y - floor) * 0.048));
      for (const { ring, u } of rings) {
        ring.visible = n >= 7 && !landed && (progress ?? 0) < u + 0.025;
        ring.rotation.z = reduced ? 0 : time * 0.45;
      }
      if (flying) {
        plane.position.copy(p);
        plane.position.y -= 0.62;
        path.getTangentAt(progress, tangent);
        plane.lookAt(tangent.add(plane.position));
        if (!reduced) plane.rotateZ(0.15 * sin(progress * PI * 4));
      } else {
        plane.position.set(...(landed ? [33.7, 18.4, -23.7] : [-48, 47.4, -36]));
        plane.rotation.set(0, landed ? -1 : 0.28, 0);
      }
    },
  };
}
