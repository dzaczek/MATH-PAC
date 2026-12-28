import { V, group, kit, glow } from './expedition.js';

const brick = 0xb84729,
  burnt = 0x8c3323,
  clay = 0xe66a36,
  tile = 0xb83424,
  wood = 0x633125,
  stone = 0xeab981,
  cream = 0xffedbb,
  night = 0x20384c,
  steel = 0x28616a,
  brass = 0xfebd39;
const signs = [-1, 1],
  { cos, sin, PI } = Math;

// Low, pointed arches made from alternating sandstone voussoirs.
function arch(k, x, y, z, w, h, depth) {
  const edge = (t) => new V(x + w * t, y + h * (1 - 0.58 * Math.abs(t) - 0.42 * t * t), z);
  for (let i = -4; i < 4; i++) {
    const a = edge(i / 4),
      b = edge((i + 1) / 4);
    k.beam(a, b, 0.44, i % 2 ? stone : cream, 'box', depth).scale.y += 0.13;
  }
  k.piece('box', brass, x, y + h, z, 0.55, 0.55, depth + 0.13, PI / 4);
}

function standard(k, x, y, z) {
  const p = k.piece;
  p('box', wood, x, y + 2.7, z, 3.8, 0.2, 0.17);
  p('box', 0xfff9df, x, y, z, 2.95, 5.25, 0.12);
  for (const s of signs) p('box', 0xfff9df, x + 0.96 * s, y - 2.67, z, 1.22, 1.22, 0.11, PI / 4);
  p('box', night, x, y, z + 0.08, 0.45, 4.35, 0.08);
  p('box', night, x, y + 0.55, z + 0.08, 2.36, 0.45, 0.08);
  for (const s of signs) p('oval', brass, x + 1.89 * s, y + 2.7, z, 0.39);
}

// Stepped gables end in little glazed pinnacles.
function gable(k, x, y, z, scale) {
  const p = k.piece;
  for (let j = -4; j <= 4; j++) {
    const h = (6 - Math.abs(j)) * scale,
      u = x + j * 1.24 * scale;
    p('box', brick, u, y + h * 0.5, z, 1.25 * scale, h, 1.4);
    p('box', cream, u, y + h, z, 1.32 * scale, 0.18 * scale, 1.75);
    p('box', burnt, u, y + h * 0.48, z + 0.72, 0.73 * scale, h * 0.67, 0.15);
    p('box', stone, u, y + h * 0.48, z + 0.82, 0.42 * scale, h * 0.58, 0.1);
    p('box', steel, u, y + h + 0.42 * scale, z, 0.82 * scale, 0.82 * scale, 1, PI / 4);
  }
}

function lancet(k, x, y, z, h) {
  const p = k.piece;
  p('box', night, x, y + h * 0.5, z, 2.8, h, 0.27);
  p('box', night, x, y + h, z, 1.98, 1.98, 0.25, PI / 4);
  for (const s of signs) {
    p('box', stone, x + s * 1.54, y + h * 0.5, z, 0.29, h, 0.49);
    p('box', glow(0x66ccdb), x + s * 0.61, y + h * 0.5, z + 0.16, 0.91, h - 0.55, 0.09);
    p('box', cream, x + s * 0.73, y + h + 0.78, z, 0.31, 2.35, 0.48, (s * PI) / 4);
  }
  p('box', glow(0xffcb55), x, y + h + 0.23, z + 0.18, 0.69, 0.69, 0.09, PI / 4);
  p('box', cream, x, y, z, 3.69, 0.34, 0.64);
  p('box', night, x, y + h * 0.63, z + 0.23, 2.73, 0.19, 0.09);
}

function tower(k, x, z, y, w, h) {
  const p = k.piece,
    front = z + w / 2;
  p('box', brick, x, y + h / 2, z, w, h, w);
  p('box', stone, x, y + h - 5, z, w + 0.6, 0.53, w + 0.6);
  p('box', burnt, x, y + h - 0.75, z, w + 0.9, 1.5, w + 0.9);
  for (const s of signs) {
    p('box', burnt, x + s * (w / 2 - 0.5), y + h * 0.45, front, 0.95, h * 0.9, 0.84);
    p('box', night, x + s * w * 0.2, y + h - 2.86, front + 0.05, 1.22, 2.76, 0.25);
    p('box', night, x + s * w * 0.5, y + h - 2.86, z, 0.24, 2.73, 1.13);
  }
  standard(k, x, y + h - 9, front + 0.25);
  for (let j = 0; j < 12; j++) {
    const span = (1 - j / 12) * (w + 2);
    p('box', j % 3 ? tile : clay, x, y + h + ((j + 0.5) * w) / 10, z, span, w / 10, span);
  }
  p('log', wood, x, y + h + w * 1.2 + 1, z, 0.17, 3.4);
  p('oval', brass, x, y + h + w * 1.2 + 2.7, z, 0.85);
  p('box', 0xf3da99, x + 1.3, y + h + w * 1.2 + 1.68, z, 2.5, 1.45, 0.17);
  p('box', night, x + 1, y + h + w * 1.2 + 1.68, z, 0.26, 1.5, 0.23);
  p('box', night, x + 1.3, y + h + w * 1.2 + 1.68, z, 2.5, 0.26, 0.23);
}

function chapel(k) {
  const p = k.piece;
  p('box', brick, 0, 24, -110, 90, 28, 12);
  for (const s of signs) {
    for (let i = 0; i < 4; i++) {
      const x = s * (14 + i * 7);
      lancet(k, x, 17, -103.86, 9);
      p('box', wood, x, 13.18, -102.45, 5.25, 0.84, 1.48);
      p('box', stone, x, 13.62, -102.45, 5.52, 0.25, 1.66);
      for (let j = -3; j <= 3; j++) {
        const u = x + j * 0.69;
        p('rock', j % 2 ? 0x338044 : 0x5d9c3d, u, 13.98, -102.32, 1.19, 1.22, 1.38);
        p('rock', j % 2 ? 0xffbe27 : 0xef3441, u, 14.31, -101.86, 0.51);
      }
      p('box', burnt, x + 3.46 * s, 23, -103.61, 1.22, 22, 1.05);
      p('box', stone, x + 3.46 * s, 13, -103.5, 1.65, 2.6, 1.15);
    }
    p('box', tile, 0, 40, -110 + s * 3.47, 90, 0.74, 12, 0, s * 0.9);
    tower(k, s * 40, -108, 10, 10, s > 0 ? 36 : 30);
    p('box', burnt, 9 * s, 24, -103, 2, 25, 2.42);
    standard(k, 9 * s, 21, -101.67);
  }
  p('box', stone, 0, 33.18, -103.89, 80, 0.72, 1.4);
  p('box', burnt, 0, 24, -103, 16, 24, 2.55);
  gable(k, 0, 36, -102.6, 1.85);
  p('box', wood, 0, 15.37, -101.58, 7.88, 6.8, 0.52);
  p('box', wood, 0, 18.43, -101.57, 5.51, 5.51, 0.49, PI / 4);
  for (const s of signs) {
    p('box', cream, s * 4.12, 15.4, -101.49, 0.47, 6.78, 1.25);
    p('box', brass, s * 0.61, 15.18, -101.25, 0.21, 1, 0.28);
    p('box', night, s * 2.9, 17.41, -101.24, 2.14, 0.36, 0.25);
    p('box', night, s * 2.9, 13.65, -101.24, 2.14, 0.36, 0.25);
  }
  p('box', night, 0, 16.28, -101.24, 0.19, 8.52, 0.23);
  arch(k, 0, 18.72, -101.43, 4.11, 4, 1.2);
  // Jewel-toned rose window above the gate.
  p('log', night, 0, 29, -101.58, 10, 0.5, 10, 0, PI / 2);
  p('ring', cream, 0, 29, -101.15, 10.43);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    p(
      'oval',
      glow(i % 2 ? 0x4adbfd : 0xff9b58),
      3.12 * sin(a),
      29 + 3.12 * cos(a),
      -101.21,
      1.29,
      3.26,
      0.22,
      -a,
    );
  }
  p('oval', glow(0xffe270), 0, 29, -101.19, 2.38, 2.38, 0.22);
  p('ring', cream, 0, 29, -101.05, 2.7);
}

function stairs(k) {
  const p = k.piece;
  // Each tread meets the continuous physics ramp at its midpoint.
  for (let i = 0; i < 40; i++) {
    const z = -20 - (i + 0.5) * 0.65,
      y = (i + 0.5) * 0.3;
    p('box', i % 2 ? stone : 0xf0cd94, 0, y - 1, z, 13.3, 2, 0.65);
    p('box', 0xa82530, 0, y - 0.18, z, 4.4, 0.4, 0.65);
    for (const s of signs) {
      p('box', brass, s * 2.08, y + 0.03, z, 0.13, 0.04, 0.65);
      const rail = Math.min(10.73, y);
      p('box', brick, s * 6.86, rail - 6.1, z, 1.31, 14.4, 0.65);
      p('box', cream, s * 6.86, rail + 1.17, z, 1.46, 0.21, 0.65);
    }
  }
  for (const s of signs) {
    for (let j = 0; j < 4; j++) {
      const y = j * 3,
        z = -20 - j * 6.5,
        x = s * 6.85;
      p('box', burnt, x, y + 1, z, 1.57, 2.4, 1.43);
      p('box', stone, x, y + 2.21, z, 1.76, 0.47, 1.69);
      p('box', night, x, y + 2.66, z, 0.95, 0.48, 0.95);
      p('oval', glow(0xffb134), x, y + 3.32, z, 0.75, 1.33, 0.75);
      p('gem', glow(0xffe975), x + 0.1, y + 3.98, z, 0.48, 1.14, 0.5);
    }
  }
}

// Gdanisko sits over the river on a pair of tall arcades.
function passage(k, cover, towerFront) {
  const p = k.piece;
  p('box', brick, -61, 11, -79, 44, 1.92, 11);
  p('box', stone, -60.5, 11.86, -79, 43, 0.28, 11.2);
  const bay = 44 / 6;
  for (let i = 0; i <= 6; i++) {
    const x = -39 - i * bay;
    p('box', burnt, x, 3, -79, 1.95, 12, 8.95);
    p('box', stone, x, 6.74, -79, 2.44, 0.52, 9.24);
    if (i < 6) {
      arch(k, x - bay / 2, 6.91, -79, bay / 2 - 0.64, 3.3, 8.8);
      arch(k, x - bay / 2, 18, -84.7, bay / 2 - 0.51, 2.86, 1);
      arch(cover, x - bay / 2, 18, -74.45, bay / 2 - 0.51, 2.86, 1);
    }
    p('box', brick, x, 16.54, -84.7, 1.32, 9.18, 1.13);
    p('box', cream, x, 17.95, -84.7, 1.62, 0.35, 1.47);
    p('box', 0x945131, x, 16.06, -84.04, 0.14, 1.7, 0.27);
    p('box', glow(0xffd45c), x, 15.84, -83.94, 0.61, 0.92, 0.6);
    cover.piece('box', brick, x, 16.54, -74.45, 1.32, 9.18, 1.13);
  }
  for (const s of signs) {
    (s > 0 ? cover : k).piece('box', brick, -61, 12.46, -79 + s * 5.34, 44, 0.91, 0.74);
    (s > 0 ? cover : k).piece('box', cream, -61, 12.99, -79 + s * 5.34, 44, 0.19, 0.84);
    cover.piece('box', tile, -61, 22.72, -79 + s * 2.69, 44, 0.55, 7.47, 0, s * 0.72);
  }
  cover.piece('box', wood, -61, 20.72, -79, 44, 0.65, 9.8);
  p('box', brick, -89, 4.5, -79, 14, 14.88, 20);
  p('box', cream, -89, 11.88, -79, 14, 0.24, 20);
  p('box', 0x1b737a, -89, 12.02, -79, 10, 0.04, 13);
  p('box', brass, -89, 12.04, -79, 9.43, 0.04, 12.4);
  p('box', 0x1b737a, -89, 12.06, -79, 9, 0.04, 12);
  for (const s of signs) {
    p('box', 0x9b5434, -60.5, 12.03, -79 + 3.1 * s, 43, 0.07, 0.29);
    for (let i = 0; i < 20; i++)
      p('box', cream, -41 - 2 * i, 12.03, -79 + s * 2.35, 0.61, 0.07, 0.61, 0, 0, PI / 4);
  }
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4;
    p('box', brass, -89 + 3 * sin(a), 12.085, -79 + 3 * cos(a), 0.77, 0.04, 0.77, 0, 0, PI / 4 + a);
  }
  p('box', brick, -89, 21, -89.46, 14, 18, 1.34);
  p('box', burnt, -96.28, 21, -79, 0.92, 18, 20);
  for (const s of signs) {
    lancet(k, -89 + s * 3.97, 16, -88.72, 8);
    (s > 0 ? towerFront : k).piece('box', brick, -81.55, 21, -79 + s * 7.58, 1.3, 18, 4.79);
  }
  tower(towerFront, -89, -79, 27, 17, 10);
  towerFront.piece('box', brick, -89, 20, -69.43, 14, 16, 1.1);
  for (const s of signs) lancet(towerFront, -89 + 3.62 * s, 16, -68.86, 6);
}

function well(k) {
  const p = k.piece;
  p('log', 0xc49264, 0, 12.08, -78, 6, 0.16, 6);
  p('log', glow(0x24b8e4), 0, 12.79, -78, 3.54, 0.22, 3.54);
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8;
    p('box', i % 2 ? stone : cream, sin(a) * 1.99, 12.66, -78 + cos(a) * 1.99, 0.81, 1.3, 0.57, 0, 0, a);
  }
  for (const s of signs) {
    p('box', wood, s * 2.39, 14.61, -78, 0.43, 5.25, 0.4);
    p('box', steel, 0, 18.06, -78 + s * 1.35, 6.37, 0.32, 4, 0, s * 0.77);
    p('box', brass, 0, 16.71, -78 + s * 2.76, 6.49, 0.21, 0.23);
  }
  p('log', wood, 0, 15.92, -78, 0.43, 5.83, 0.43, PI / 2);
  p('log', 0xd39b62, -0.48, 15.92, -78, 0.71, 1, 0.71, PI / 2);
  p('log', wood, -0.51, 14.94, -77.78, 0.09, 2, 0.09);
  p('log', burnt, -0.51, 13.61, -77.78, 0.87, 0.8, 0.87);
  p('log', brass, -0.51, 13.96, -77.78, 0.9, 0.13, 0.9);
  p('log', wood, 0, 19.41, -78, 0.37, 6.72, 0.37, PI / 2);
}

function court(k, front, west) {
  const p = k.piece;
  p('box', brick, 0, 4, -75.75, 78, 15.46, 59.5);
  p('box', 0xe8c290, 0, 11.86, -75.75, 78, 0.28, 59.5);
  // Rugs and the cardinal walkways form a compass around the well.
  for (const s of signs)
    for (const t of signs) {
      const x = 21 * s,
        z = t === 1 ? -55 : -89;
      p('box', 0xc69667, x, 12.007, z, 22, 0.014, 7);
      p('box', 0xe8c290, x, 12.019, z, 21, 0.012, 6.18);
      for (let i = -3; i <= 3; i++) {
        const c = i % 2 ? 0xa35e45 : 0x64968a;
        p('box', c, x + i * 2.81, 12.035, z, 1.56, 0.024, 1.56, 0, 0, PI / 4);
        p('box', cream, x + i * 2.81, 12.053, z, 0.97, 0.019, 0.97, 0, 0, PI / 4);
      }
    }
  // Walkway inlays, with alternate colours to show where the gallery joins.
  p('box', 0xffda9a, 0, 12.015, -74, 9, 0.03, 56);
  p('box', 0xffda9a, -7, 12.018, -79, 63, 0.04, 8);
  p('box', 0xffda9a, 16, 12.02, -65, 32, 0.05, 7);
  for (let j = 0; j < 20; j++) {
    const a = (j * PI) / 10;
    p('box', j % 2 ? 0x38968d : burnt, 5.6 * sin(a), 12.09, -78 + 5.6 * cos(a), 1.69, 0.06, 0.93, 0, 0, a);
    p('box', brass, 5.6 * sin(a), 12.13, -78 + 5.6 * cos(a), 0.53, 0.04, 0.53, 0, 0, a + PI / 4);
  }
  for (const s of signs) {
    for (let i = 0; i < 5; i++) {
      const x = s * (10 + i * 5.58);
      p('box', 0xae3221, x, 12.045, -71, 3.8, 0.05, 1.08);
      p('box', brass, x, 12.08, -71, 3.15, 0.04, 0.69);
      p('box', 0xae3221, x, 12.108, -71, 2.77, 0.04, 0.32);
    }
    for (let j = 0; j < 24; j++)
      p('box', brass, s * 3.54, 12.062, -49 - j * 2.09, 0.57, 0.03, 0.57, 0, 0, PI / 4);
    p('box', 0xad683e, s * 4.29, 12.043, -74, 0.36, 0.025, 56);
    p('box', 0xad683e, -19.5, 12.054, -79 + s * 3.86, 39, 0.025, 0.32);
    p('box', 0xad683e, 18.75, 12.045, -65 + s * 3.38, 29, 0.029, 0.28);
    p('box', burnt, s * 44, 4, -74, 10, 15.6, 58);
    p('box', tile, s * 44, 11.82, -74, 10, 0.32, 58);
    // West wing built in two halves to leave the passage open.
    for (let i = 0; i < 7; i++) {
      const z = -50 - i * 8;
      const p = s < 0 && z > -71 ? west.piece : k.piece;
      if (s === -1 && Math.abs(z + 79) < 7) continue;
      p('box', brick, s * 43.2, 21.03, z, 8.48, 19.35, 8.04);
      p('box', cream, s * 38.69, 22, z, 0.83, 0.44, 8.27);
      p('box', burnt, s * 39.27, 20.86, z + 3.68, 1.18, 19.8, 1.35);
      for (const q of signs) {
        p('box', night, s * 38.82, 17, z + q * 1.54, 0.31, 5.1, 1.82);
        p('box', 0x76c7c9, s * 38.6, 17, z + q * 1.54, 0.16, 4.59, 1.13);
        p('box', night, s * 38.79, 26.24, z + q * 1.54, 0.4, 3.5, 1.53);
        p('box', tile, s * 43.3 + q * 2.63, 33.16, z, 8.4, 0.51, 8, -q * 0.92);
      }
    }
    const x = s * 24;
    front.piece('box', brick, x, 16, -44.5, 34, 32, 5);
    front.piece('box', burnt, x, 29, -44.5, 34.8, 1.31, 5.65);
    front.piece('box', cream, x, 19, -44.5, 34.8, 0.55, 5.45);
    for (let j = 0; j < 5; j++) {
      const u = s * (10.3 + j * 6.79);
      lancet(front, u, 21, -41.97, 4.34);
      front.piece('box', burnt, u, 11, -41.66, 1.61, 14, 1.29);
      front.piece('box', stone, u, 18.04, -41.44, 1.74, 0.35, 1.39);
      front.piece('box', night, u, 30.73, -41.92, 1.5, 1.69, 0.2);
    }
    for (let i = 0; i < 12; i++) front.piece('box', brick, s * (8 + i * 2.91), 32.88, -44.5, 1.76, 1.75, 5);
    tower(front, s * 37, -44, 0, 10, 35);
    standard(front, s * 15, 14.44, -41.71);
    for (let j = 0; j < 12; j++) {
      const x = s * (10 + j * 2.17);
      p('box', 0xb87b51, x, 12.024, -54, 0.88, 0.04, 0.88, 0, 0, PI / 4);
      p('box', 0xb87b51, x, 12.024, -96, 0.88, 0.04, 0.88, 0, 0, PI / 4);
    }
  }
}

// A small flock lives at the well. Each bird takes off as the traveller
// approaches, then glides down when the courtyard is quiet.
function pigeons(root) {
  const flock = [
    [-6, -75],
    [-8, -77],
    [7, -76],
  ].map(([x, z], i) => {
    const bird = group(root, x, 12.53, z);
    const body = kit(bird);
    body.piece('oval', 0xf3f6ff, 0, 0, 0, 0.61, 0.72, 0.95);
    body.piece('oval', 0x839bb1, 0, 0.29, 0.43, 0.48);
    body.piece('cone', 0xffaf21, 0, 0.27, 0.76, 0.22, 0.3, 0.22, 0, PI / 2);
    for (const s of signs) {
      body.piece('oval', night, 0.16 * s, 0.37, 0.59, 0.092);
      body.piece('box', 0xe88d34, 0.1 * s, -0.32, 0.08, 0.08, 0.24, 0.14);
    }
    body.bake();
    const wings = signs.map((s) => {
      const joint = group(bird, 0.14 * s, 0.15, 0);
      const wing = kit(joint);
      wing.piece('box', 0xe7efff, s * 0.38, 0, 0, 0.83, 0.11, 0.44);
      wing.piece('box', 0x456482, s * 0.76, 0, 0, 0.24, 0.11, 0.41);
      wing.bake();
      return joint;
    });
    let rise = 0;
    return (p, time, dt) => {
      const distance = Math.hypot(p.x - x, p.z - z);
      const near = time && distance < 9.5;
      rise += Math.min(1, dt * 2.7) * ((near ? 1 : 0) - rise);
      bird.visible = distance > 1.25 || rise > 0.25;
      bird.position.set(
        x + Math.sign(x) * rise * (5 + sin(time + i)),
        12.53 + rise * (6 + i + 0.31 * cos(time * 4)),
        z - rise * (3 + cos(time + i)),
      );
      bird.rotation.y = i * 1.35 + rise * PI;
      wings.forEach(
        (wing, j) => (wing.rotation.z = signs[j] * (-1.35 + rise * (1.46 + 0.76 * sin(time * 13 + i)))),
      );
    };
  });
  return (p, time, dt) => flock.forEach((tick) => tick(p, time, dt));
}

export function malborkHigh(root) {
  const k = kit(root, 70);
  const screens = [];
  const birds = pigeons(root);
  function cutaway(hidden) {
    const node = group(root);
    const art = kit(node);
    screens.push({ node, art, hidden });
    return art;
  }
  const front = cutaway((p) => p.z < -42 && p.z > -94);
  const cover = cutaway((p) => p.x < -29 && p.z < -69);
  const towerFront = cutaway((p) => p.x < -72 && p.z < -66);
  const fountain = cutaway((p) => Math.abs(p.x) < 4 && p.z < -79 && p.z > -94);
  const west = cutaway((p) => p.x < -36 && p.z < -67);
  court(k, front, west);
  stairs(k);
  passage(k, cover, towerFront);
  const sanctuary = kit(group(root, 0, 0, -2.62));
  chapel(sanctuary);
  sanctuary.bake();
  well(fountain);
  k.bake();
  for (const { art } of screens) art.bake();
  return {
    blocks: [{ x: 0, z: -78, w: 6, d: 6 }],
    tick(p, time = 0, dt = 0) {
      birds(p, time, dt);
      for (const { node, hidden } of screens) node.visible = !hidden(p);
    },
  };
}
