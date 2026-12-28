import { group, kit, glow, V } from './expedition.js';

const { sin, cos, PI } = Math;
const sides = [-1, 1];
const brick = 0xc35535,
  rust = 0xa43e2d,
  dark = 0x772d29,
  roof = 0xda4822;
const stone = 0xd39969,
  bone = 0xffe6ae,
  ivory = 0xfff5dc,
  blue = 0x18374b;
const teal = 0x12837c,
  oak = 0x894627,
  brass = 0xf6b02a,
  red = 0xc02e34;

// Each pointed arch consists of two identical pointed ribs, so the clear span is exact.
function arch(k, x, y, z, r, h, thickness, color, depth = 0.34) {
  for (const s of sides) {
    let a = new V(x + s * r, y, z);
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      const b = new V(x + s * r * (1 - t * t), y + h * t * (1.4 - 0.4 * t), z);
      k.beam(a, b, thickness, color, 'box', depth).scale.y += 0.045;
      a = b;
    }
  }
}

function lancet(k, x, y, z, w, h, bright = false) {
  const b = k.piece,
    crown = h - w * 0.84;
  const glass = bright ? glow(0xffbd51) : blue;
  b('box', dark, x, y + crown / 2, z, w + 0.33, crown + 0.3, 0.23);
  b('box', glass, x, y + crown / 2, z + 0.091, w, crown, 0.14);
  b('box', stone, x, y - 0.12, z + 0.08, w + 0.53, 0.31, 0.52);
  b('gem', glass, x, y + crown, z + 0.04, w * 1.41, w * 1.71, 0.32);
  b('box', bone, x, y + crown * 0.5, z + 0.19, 0.11, crown, 0.088);
  b('box', bone, x, y + crown * 0.72, z + 0.19, w, 0.12, 0.092);
  for (const s of sides) {
    b('box', bone, x + s * w * 0.56, y + crown / 2, z + 0.12, 0.14, crown, 0.16);
    k.beam(new V(x + s * w * 0.56, y + crown, z + 0.16), new V(x, y + h, z + 0.16), 0.15, bone, 'box');
  }
}

function masonry(k, x, y, z, w, h) {
  const b = k.piece;
  b('box', brick, x, y + h / 2, z, w, h, 3.8);
  b('box', stone, x, y + 1.05, z, w + 0.18, 2.1, 4.05);
  b('box', dark, x, y + 2.18, z, w + 0.22, 0.31, 4.17);
  for (let i = 0; i < Math.floor(w * h * 0.3); i++) {
    const u = (((i * 0.618033) % 1) - 0.5) * (w - 1),
      v = ((i * 0.414213) % 1) * (h - 3);
    b(
      'box',
      [0xd8683c, 0xa74130, 0xe27948, 0xb6442c][i % 4],
      x + u,
      y + 2.67 + Math.round(v * 2) * 0.5,
      z + 1.927,
      0.93,
      0.405,
      0.11,
    );
  }
  for (const [dy, c] of [
    [h - 1, dark],
    [h - 0.52, bone],
    [h - 0.19, rust],
  ])
    b('box', c, x, y + dy, z, w + 0.42, 0.36, 4.18);
}

function gable(k, x, y, z, w, tiers) {
  const b = k.piece;
  const unit = w / (tiers * 2 + 1);
  for (let i = -tiers; i <= tiers; i++) {
    const h = (tiers + 1 - Math.abs(i)) * 1.68;
    const px = x + i * unit;
    b('box', rust, px, y + h / 2, z, unit, h, 2);
    b('box', i % 2 ? stone : bone, px, y + h / 2, z + 1.03, unit * 0.42, h - 0.7, 0.12);
    b('box', roof, px, y + h, z, unit + 0.14, 0.37, 2.25);
    b('box', dark, px + unit * 0.41, y + h / 2, z + 1.12, 0.16, h, 0.18);
  }
  b('log', brass, x, y + tiers * 1.68 + 3, z, 0.16, 3.4);
  b('oval', glow(0xffd544), x, y + tiers * 1.68 + 4.72, z, 0.78);
}

function tower(k, x, z, w, h, spire) {
  const b = k.piece;
  b('box', rust, x, h * 0.5 - 2, z, w, h + 4, w);
  const front = z + w / 2;
  for (let i = 0; i < Math.floor(w * h * 0.3); i++) {
    const u = (((i * 0.618033) % 1) - 0.5) * (w - 2.8),
      v = Math.round(((i * 0.414213) % 1) * (h - 6) * 2) * 0.5;
    b('box', i % 3 ? 0xb74e31 : 0x99392a, x + u, 3 + v, front + 0.014, 0.94, 0.39, 0.062);
  }
  for (const s of sides) {
    b('box', brick, x + s * (w * 0.5 - 0.53), h * 0.5, z, 1.14, h, w + 0.6);
    b('box', stone, x + s * (w * 0.5 - 0.53), 1.2, z, 1.21, 4.1, w + 0.8);
  }
  for (const y of [2.4, h * 0.58, h - 3, h - 0.22]) {
    b('box', dark, x, y - 0.36, z, w + 0.47, 0.46, w + 0.47);
    b('box', bone, x, y, z, w + 0.62, 0.33, w + 0.62);
  }
  for (const y of [h * 0.26, h * 0.65])
    for (const s of sides) {
      lancet(k, x + s * w * 0.19, y, front, w * 0.17, h * 0.21, y > h * 0.5);
      b('box', blue, x + s * (w / 2 + 0.033), y + 1.4, z, 0.15, 3, 0.68);
    }
  for (let i = -2; i <= 2; i++)
    b('box', stone, x + i * w * 0.2, h - 1.6, front + 0.16, w * 0.11, 1.96, 0.6);
  if (spire) {
    b('box', roof, x, h + 0.19, z, w + 1, 0.63, w + 1);
    // Square steep tiled roof with a contrasting second eave.
    for (let i = 0; i < 20; i++) {
      const width = (w + 1.1) * (1 - i / 20);
      b('box', i === 4 ? dark : roof, x, h + 0.5 + i * w * 0.068, z, width, w * 0.071, width);
    }
    b('log', brass, x, h + w * 1.36 + 1.7, z, 0.14, 4.1);
    b('oval', glow(0xffd752), x, h + w * 1.36 + 3.75, z, 0.68);
    b('box', teal, x + 1.38, h + w * 1.36 + 2.38, z, 2.85, 1.53, 0.1);
  } else {
    for (let i = -2; i <= 2; i++)
      for (const s of sides) {
        b('box', brick, x + i * w * 0.2, h + 0.93, z + s * w * 0.43, w * 0.118, 2.17, w * 0.15);
        if (Math.abs(i) < 2)
          b('box', brick, x + s * w * 0.43, h + 0.93, z + i * w * 0.2, w * 0.15, 2.17, w * 0.118);
      }
  }
}

function banner(k, x, y, z, color) {
  const b = k.piece;
  b('box', brass, x, y + 3.42, z, 5.23, 0.25, 0.3);
  b('box', brass, x, y, z, 4.03, 6.6, 0.165);
  b('box', color, x, y, z + 0.14, 3.71, 6.55, 0.14);
  for (const s of sides) {
    b('box', color, x + s * 1.04, y - 3.08, z + 0.13, 1.72, 1.8, 0.14, s * 0.6);
    b('oval', brass, x + s * 2.7, y + 3.42, z, 0.58);
  }
  const cross = color === ivory ? 0x18202d : ivory;
  b('box', cross, x, y, z + 0.3, 0.65, 4.88, 0.16);
  b('box', cross, x, y + 0.51, z + 0.3, 3.21, 0.66, 0.16);
}

function gatehouse(k) {
  const b = k.piece;
  for (const s of sides) {
    masonry(k, s * 30, -4, 34, 40, 18);
    for (let i = 0; i < 17; i++) {
      const x = s * (10 + i * 2.4);
      b('box', brick, x, 15, 34, 1.52, 2.2, 3.7);
      b('box', roof, x, 16.18, 34, 1.71, 0.26, 4.03);
      if (i % 2 === 1) b('box', blue, x, 10, 35.98, 0.49, 2.76, 0.18);
      if (i % 4 === 0) {
        b('box', rust, x, 4.63, 36.18, 1.6, 15, 1.75);
        b('box', roof, x, 12.41, 36.18, 2.01, 0.57, 1.9, 0, 0.33);
      }
    }
    tower(k, s * 45, 36.4, 11.3, s === 1 ? 25 : 20, s === 1);
    tower(k, s * 11.37, 36.9, 10.06, s === 1 ? 27 : 30, true);
    banner(k, s * 11.37, 13.43, 42.66, ivory);
    // The arch is recessed to clear the hoisted deck. Extend the piers to the arch.
    b('box', rust, s * 8, 18.5, 28.5, 3.8, 13, 8.9);
    b('box', bone, s * 8, 12.62, 28.5, 4.35, 0.61, 9);
    banner(k, s * 30, 7.36, 37.28, teal);
    b('box', stone, s * 6.53, 5, 36.36, 0.98, 15, 8.35);
    b('box', bone, s * 6.66, 12.56, 36.36, 1.58, 0.65, 8.77);
  }
}

function overhead(k) {
  const b = k.piece;
  // Gate cheeks follow the parabolic ribs, leaving room for the raised drawbridge.
  for (let i = -15; i <= 15; i++) {
    const x = i * 0.409;
    const f = Math.sqrt(Math.max(0, 1 - Math.abs(x) / 6.34));
    const bottom = 12.8 + 7.6 * f * (1.4 - 0.4 * f);
    b('box', brick, x, (bottom + 26) / 2, 36.44, 0.415, 26 - bottom, 8.5);
  }
  arch(k, 0, 12.87, 40.93, 6.08, 7.6, 0.56, bone, 0.46);
  arch(k, 0, 12.87, 41, 6.68, 8.54, 0.48, dark, 0.4);
  for (const y of [24.7, 25.6]) b('box', bone, 0, y, 36.56, 13.64, 0.32, 9);
  for (const x of [-4.6, -2.36, 2.36, 4.6]) lancet(k, x, 21, 40.8, 1.21, 3, true);
  gable(k, 0, 26, 39.82, 13.7, 4);
  b('box', brass, 0, 22.69, 41.35, 3.5, 3.31, 0.45);
  b('box', ivory, 0, 22.69, 41.59, 3.16, 3, 0.12);
  for (const angle of [0, PI / 2]) b('box', blue, 0, 22.69, 41.72, 2.5, 0.51, 0.17, angle);
}

function hall(k, blocks, screen) {
  const b = k.piece;
  masonry(k, -25, -2, -23.1, 36, 23);
  gable(k, -28, 21, -22.3, 25, 6);
  for (let j = 0; j < 5; j++) {
    const x = -39 + j * 6.4;
    lancet(k, x, 3.1, -21.03, 4.1, 14);
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        const color = [0x1e8ab7, 0xf5a323, 0xe1494f, 0x028a81][(j + i + (s + 1)) % 4];
        b('gem', glow(color), x + s * 0.91, 4.57 + i * 2.55, -20.56, 1.47, 2.25, 0.25);
      }
    }
    b('ring', brass, x, 14.53, -20.51, 1.6);
  }
  // A cutaway lets the player see the dining hall through its missing roof.
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 14; j++) {
      const x = -41.4 + i * 2.7,
        z = -18.46 + j * 2.7;
      b('box', (i + j) % 2 ? 0xffdda8 : 0xe9b37c, x, 0.022, z, 2.66, 0.08, 2.66);
    }
  b('box', brass, -28.9, 0.095, 0.15, 5.56, 0.07, 37.71);
  b('box', 0xad1e36, -28.9, 0.149, 0.15, 5.12, 0.05, 37.62);
  for (let j = -4; j <= 4; j++) b('box', 0xf3b24d, -28.9, 0.19, 4 * j, 1.35, 0.04, 1.35, 0, 0, PI / 4);
  for (const x of [-38.6, -19.2]) {
    // Palm supports and branching fan ribs, with open aisles on each side.
    for (const z of [-11, 6]) {
      blocks.push({ x, z, w: 1.9, d: 1.9 });
      const support = screen(x, z, 1.56, 20);
      const b = support.piece;
      b('log', stone, x, 4.15, z, 1.17, 8.3);
      for (const y of [0.57, 7.77]) b('log', bone, x, y, z, 1.89, 0.8);
      for (let j = 0; j < 8; j++) {
        const a = (j * PI) / 4;
        let old = new V(x, 8, z);
        for (let i = 1; i <= 5; i++) {
          const r = i * i * 0.255;
          const v = new V(x + r * sin(a), 8 + i * 0.98, z + r * cos(a));
          support.beam(old, v, 0.26, bone, 'box');
          old = v;
        }
      }
    }
  }
  for (const s of sides) {
    const x = -29 + s * 6.27,
      z = -6;
    blocks.push({ x, z, w: 3.65, d: 10 });
    const b = screen(x, z, 2.1, 10).piece;
    b('box', oak, x, 1.47, z, 2.86, 0.34, 9.52);
    b('box', teal, x, 1.68, z, 1.16, 0.11, 9.59);
    for (const u of sides)
      for (const v of sides) b('box', dark, x + u, 0.65, z + v * 4.06, 0.31, 1.3, 0.31);
    for (let j = -2; j <= 2; j++) {
      b('log', ivory, x - s * 0.94, 1.71, z + j * 1.79, 0.72, 0.07);
      b('oval', j % 2 ? red : brass, x - s * 0.94, 1.9, z + j * 1.79, 0.45, 0.36, 0.33);
      b('log', brass, x + s * 0.73, 1.95, z + j * 1.79, 0.32, 0.6);
      if (j % 2 === 0) {
        b('log', ivory, x, 2.23, z + j * 1.79, 0.23, 1.14);
        b('oval', glow(0xffae33), x, 3.04, z + j * 1.79, 0.27, 0.54, 0.27);
      }
    }
  }
}

function garden(k, blocks, screen) {
  const b = k.piece;
  // Festival pennants over the rescue garden.
  let previous = new V(10, 9, -18);
  for (let i = 1; i <= 16; i++) {
    const t = i / 16;
    const here = new V(10 + 30 * t, 9 - 2.37 * sin(PI * t), -18);
    k.beam(previous, here, 0.093, oak, 'box');
    b('box', [red, teal, brass, ivory][i % 4], here.x, here.y - 0.59, here.z, 1.14, 1.14, 0.136, PI / 4);
    previous = here;
  }
  for (const x of [10, 40]) {
    b('log', oak, x, 4.52, -18, 0.21, 9.3);
    b('oval', brass, x, 9.35, -18, 0.56);
  }
  masonry(k, 25, -2, -23.1, 36, 16);
  for (let i = 0; i < 7; i++) lancet(k, 10 + 4.9 * i, 4.7, -21.12, 2.1, 6.8, i % 2 === 0);
  for (let i = 0; i < 5; i++) {
    const x = 10 + i * 7.9;
    b('box', rust, x, 15, -23, 8, 2, 4.1);
    b('box', roof, x, 17, -23, 8.2, 1.3, 5.6, 0, 0.49);
  }
  for (const [x, z] of [
    [15, -11],
    [37, -11],
    [15, 11],
    [37, 11],
  ]) {
    blocks.push({ x, z, w: 4.7, d: 10 });
    const b = screen(x, z, 2.57, 16).piece;
    b('box', stone, x, 0.31, z, 4.6, 0.69, 10);
    b('box', 0x44813e, x, 0.79, z, 4.17, 0.54, 9.52);
    for (let i = 0; i < 10; i++) {
      const u = x + 1.23 * sin(i * 2.7),
        v = z - 4 + i * 0.86;
      b('rock', 0x72b447, u, 1.1, v, 1.51, 1.03, 1.3);
      b('rock', [red, ivory, 0xfcec54, 0xff7c5d][(i + (x % 2)) % 4], u, 1.61, v, 0.83, 0.83, 0.83);
    }
    for (const s of sides) {
      const zz = z + s * 3.71;
      b('log', oak, x, 1.78, zz, 0.52, 3.8);
      b('cone', 0x206c3d, x, 3.64, zz, 3.38, 4.73, 3.38);
      b('cone', 0x38a658, x, 4.74, zz, 2.43, 3.73, 2.43);
      b('oval', glow(0xfece31), x, 6.71, zz, 0.51);
    }
  }
  const x = 26,
    z = 10;
  blocks.push({ x, z, w: 7.7, d: 7.7 });
  fountain(screen(x, z, 3.1, 10), x, z);
}
function fountain(k, x, z) {
  const b = k.piece;
  for (const [y, w, h, color] of [
    [0.28, 7.9, 0.61, stone],
    [0.86, 7.28, 0.75, bone],
    [1.26, 6.69, 0.13, 0x24cdfe],
    [2.12, 1.37, 2.5, stone],
    [3.3, 3.41, 0.4, bone],
    [3.56, 2.94, 0.16, 0x24cdfe],
    [4.19, 0.67, 1.31, stone],
  ])
    b('log', color, x, y, z, w, h, w);
  b('gem', glow(0xffcb22), x, 5.28, z, 1.26, 1.63, 1.26);
  for (let i = 0; i < 10; i++) {
    const dx = sin((i * PI) / 5),
      dz = cos((i * PI) / 5);
    let prev = new V(x + dx * 1.12, 3.54, z + dz * 1.12);
    for (let j = 1; j <= 6; j++) {
      const r = 1.12 + j * 0.29;
      const next = new V(x + dx * r, 3.54 - 0.063 * j * j, z + dz * r);
      k.beam(prev, next, 0.14, glow(0x83fcff), 'box');
      prev = next;
    }
  }
}

function enclosure(k) {
  const b = k.piece;
  b('box', stone, 0, -2.62, 5.5, 86, 5.2, 53);
  b('box', 0xd1a370, 0, -0.17, 5.5, 86, 0.33, 53);
  b('box', 0x89bd50, 26, -0.036, 5, 32.8, 0.15, 48);
  for (const [x, z, w, d] of [
    [0, 5, 14, 53],
    [0, 9, 83, 7],
    [26, 1, 7, 48],
    [15, -7, 51, 7],
    [0, 24, 80, 7],
  ]) {
    b('box', 0xf3cb8f, x, 0.013, z, w, 0.083, d);
  }
  // A single running bond crosses the path junctions. Leave the carpet,
  // the green beds and the floor mechanism free of raised stones.
  for (let i = 0; i < 41; i++) {
    const z = 30.56 - i * 1.25;
    for (let j = 0; j < 42; j++) {
      const x = -39.5 + (i % 2) * 0.54 + j * 1.92;
      const center = Math.abs(x) < 5.35 && z > 10;
      const crossing =
        Math.abs(x) > 8 &&
        (Math.abs(z - 24) < 3 || (x > 0 && (Math.abs(z - 9) < 3 || Math.abs(z + 7) < 3)));
      const gardenPath = Math.abs(x - 26) < 2.78 && z < 24;
      if (center || crossing || gardenPath)
        b('box', (i + 2 * j) % 5 === 0 ? 0xeabc85 : 0xf9d69f, x, 0.061, z, 1.84, 0.045, 1.14);
    }
  }
  // Sunburst inlaid at the foot of the bridge.
  for (const [w, y, c] of [
    [6.51, 0.112, stone],
    [6.1, 0.126, bone],
    [5.53, 0.14, teal],
  ])
    b('log', c, 0, y, 23, w, 0.028, w);
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6;
    b('box', brass, 1.55 * sin(a), 0.161, 23 + 1.55 * cos(a), 0.85, 0.024, 0.85, 0, 0, a + PI / 4);
  }
  b('log', bone, 0, 0.165, 23, 2.1, 0.025);
  for (const x of [18.3, 33.7])
    for (let i = -1; i < 2; i++) {
      const z = i * 11;
      for (let j = 0; j < 13; j++) {
        const px = x + 0.79 * cos(3.14 + j * 3.7),
          pz = z + 2.01 * sin(j * 2.39);
        b('gem', j % 3 ? 0x659939 : 0xb6df56, px, 0.31, pz, 0.19, 0.61, 0.18, sin(j) * 0.42);
        if (j % 3 === 0) b('rock', j % 2 ? 0xffde59 : ivory, px, 0.52, pz, 0.34, 0.29, 0.34);
      }
    }
  for (const s of sides) {
    for (let i = 0; i < 20; i++) {
      const z = 30.25 - 2.6 * i;
      b('box', bone, s * 6.43, 0.067, z, 0.62, 0.074, 2.4);
      b('box', stone, s * 5.89, 0.087, z, 0.19, 0.04, 2.4);
    }
    const x = 47 * s;
    b('box', brick, x, 6.31, 5, 8, 22, 54);
    b('box', stone, x, 0.81, 5, 8.5, 2.1, 54);
    b('box', bone, x, 14.05, 5, 8.37, 0.64, 54);
    for (const r of sides) b('box', roof, x + r * 2.34, 19.18, 5, 8.17, 0.52, 54, -r * 0.91);
    for (let i = 0; i < 8; i++) {
      const z = -17 + i * 6.4;
      b('box', rust, x - s * 4.05, 8, z, 1, 15, 0.88);
      b('box', blue, x - s * 4.14, 8, z + 3.1, 0.38, 8.46, 2.58);
      b('box', bone, x - s * 4.4, 8, z + 3.1, 0.25, 8.46, 0.21);
      b('box', stone, x - s * 4.47, 8, z + 3.1, 0.23, 0.26, 2.64);
    }
  }
}

export function malborkMiddle(root) {
  const blocks = [];
  const gate = group(root),
    upper = group(gate, 0, 0, -9.6);
  const a = kit(gate),
    top = kit(upper);
  gatehouse(a);
  overhead(top);
  a.bake();
  top.bake();
  const court = kit(root);
  // Keep the walkable aisles readable behind individual obstacles.
  const furnishings = group(root);
  const screens = [];
  function screen(x, z, r, d) {
    const node = group(furnishings),
      art = kit(node);
    screens.push({ node, art, x, z, r, d });
    return art;
  }
  enclosure(court);
  hall(court, blocks, screen);
  garden(court, blocks, screen);
  for (const s of screens) s.art.bake();
  court.bake();
  const drops = group(furnishings, 26, 1.4, 10);
  const water = kit(drops);
  for (let i = 0; i < 38; i++) {
    const a = (PI * i * 2) / 38;
    water.piece(
      'oval',
      glow(0xc4fcff),
      2.88 * sin(a),
      0.12 + 0.39 * Math.abs(sin(a * 11)),
      2.88 * cos(a),
      0.137,
      0.24,
      0.137,
    );
  }
  water.bake();
  return {
    blocks,
    tick(p, time) {
      // Cut away this side before the first turn toward the dining hall.
      gate.visible = p.z > 32;
      // Far back on the approach, the towers hide all of the furnishings.
      furnishings.visible = p.z < 59 && p.z > -46;
      if (!furnishings.visible) return;
      for (const { node, x, z, r, d } of screens) {
        const cut = Math.abs(p.x - x) < r && p.z < z && p.z > z - d;
        if (node.userData.cut === cut) continue;
        node.userData.cut = cut;
        for (const { material } of node.children) {
          material.transparent = cut;
          material.opacity = cut ? 0.145 : 1;
          material.depthWrite = !cut;
          material.needsUpdate = true;
        }
      }
      drops.rotation.y = time * 0.62;
      drops.scale.y = 1 + 0.39 * sin(time * 4);
    },
  };
}
