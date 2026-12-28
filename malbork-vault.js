import {
  AdditiveBlending,
  CanvasTexture,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
} from 'three';
import { flat, glow, group, kit, V } from './expedition.js';
import { reduced } from './camera.js';

const { sin, cos, PI } = Math;
const floor = -8;
const gold = 0xffb534,
  cream = 0xffdfa1,
  iron = 0x243050,
  steel = 0x8094ac,
  red = 0xb32940;
const mint = glow(0x53ffcd),
  amber = glow(0xffcf4d),
  ivory = glow(0xfff8d7);
const tile = [0x42466b, 0x45496a, 0x4c5276, 0x53597e];
const brick = [0x853342, 0x993c46, 0xa44645, 0x9d3e42];

// A pointed rib sweeps up from each springer to the central keystone.
function arch(k, x, y, z, span, rise, width, tint) {
  for (const s of [-1, 1]) {
    let a = new V(x + s * span, y, z);
    for (let i = 1; i <= 8; i++) {
      const u = i / 8;
      const b = new V(x + s * span * (1 - u * u), y + rise * u, z);
      k.beam(a, b, width, tint, 'box', width * 1.35).scale.y += 0.11;
      a = b;
    }
  }
  k.piece('box', gold, x, y + rise, z, width * 1.6, width * 1.6, width * 1.65, PI / 4);
}

function stairway(root, x, y, z, up) {
  const node = group(root, x, y, z),
    k = kit(node),
    p = k.piece;
  p('log', iron, 0, 0.03, 0, 5.6, 0.12);
  p('log', 0x116c84, 0, 0.11, 0, 5.05, 0.07);
  p('ring', mint, 0, 0.16, 0, 5.3, 5.3, 3, 0, PI / 2);
  for (const s of [-1, 1]) {
    p('box', 0x88333b, s * 2.35, 2.1, -2.36, 0.71, 4.2, 1.12);
    for (const a of [0.36, 3.98]) p('box', cream, s * 2.35, a, -2.36, 0.97, 0.56, 1.32);
    p('gem', mint, s * 2.35, 4.9, -2.36, 0.67, 1.29, 0.67);
  }
  arch(k, 0, 4.21, -2.36, 2.35, 2.48, 0.61, 0xaf4733);
  arch(k, 0, 4.16, -2.05, 2.16, 2.18, 0.15, amber);
  for (let i = 0; i < 5; i++) {
    const h = 0.14 + i * 0.36;
    p('box', 0x324764, 0, h * 0.5, -0.88 - i * 0.44, 3.92, h, 0.5);
    p('box', cream, 0, h, -0.83 - i * 0.44, 3.92, 0.1, 0.5);
  }
  p('box', iron, 0, 3.14, -2.95, 4, 3.16, 0.41);
  p('box', iron, 0, 4.72, -2.95, 2.48, 0.85, 0.39);
  // Matching emblems at either end show a staircase and the direction.
  for (let i = 0; i < 4; i++)
    p('box', ivory, -1.19 + i * 0.45, 2.27 + i * 0.21, -2.68, 0.46, 0.36 + i * 0.42, 0.11);
  const direction = up ? 1 : -1;
  p('box', mint, 1.21, 3.13, -2.67, 0.22, 1.86, 0.16);
  for (const s of [-1, 1])
    p('box', mint, 1.21 + s * 0.21, 3.13 + 0.73 * direction, -2.66, 0.25, 0.78, 0.17, s * direction * 0.77);
  k.bake();
  return node;
}

function knight(k, x, z) {
  const p = k.piece;
  p('log', iron, x, 0.24, z, 2.5, 0.48);
  p('log', gold, x, 0.52, z, 2.37, 0.13);
  for (const s of [-1, 1]) {
    p('box', iron, x + s * 0.38, 1.3, z, 0.59, 1.35, 0.67);
    p('box', steel, x + s * 0.38, 0.87, z + 0.17, 0.65, 0.53, 1.1);
    p('oval', steel, x + s * 0.95, 3.09, z, 0.89, 0.98, 0.89);
    p('log', 0x36466a, x + s * 0.96, 2.56, z, 0.51, 1.1, 0.51);
  }
  p('log', steel, x, 2.62, z, 1.57, 1.57);
  p('log', iron, x, 2.09, z, 1.64, 0.27);
  p('oval', steel, x, 4.14, z, 1.49, 1.65, 1.41);
  p('box', iron, x, 4.2, z + 0.57, 1.08, 0.24, 0.23);
  for (let i = -1; i <= 1; i++) p('box', iron, x + i * 0.18, 3.88, z + 0.65, 0.06, 0.24, 0.11);
  p('oval', red, x + 0.13, 5.22, z, 0.42, 1.27, 0.6, -0.45);
  p('log', gold, x + 0.71, 2.53, z + 0.57, 1.96, 0.28, 1.96, 0, PI / 2);
  p('log', red, x + 0.71, 2.53, z + 0.73, 1.68, 0.09, 1.68, 0, PI / 2);
  p('gem', cream, x + 0.71, 2.53, z + 0.86, 0.81, 1.3, 0.19);
  p('log', 0x764028, x - 1.11, 2.91, z + 0.55, 0.18, 4.65, 0.18);
  p('gem', steel, x - 1.11, 5.74, z + 0.55, 0.69, 1.52, 0.38);
}

function loot(k, x, z) {
  const p = k.piece;
  p('log', iron, x, 0.01, z, 6, 0.16, 4.2);
  p('box', 0x613326, x, 1, z, 4.4, 1.88, 2.7);
  for (let j = 0; j < 3; j++) p('box', 0x924428, x, 0.48 + j * 0.58, z + 0.05, 4.46, 0.51, 2.71);
  for (const s of [-1, 1]) {
    p('box', gold, x + s * 1.66, 1, z, 0.35, 1.98, 2.89);
    p('box', gold, x + s * 1.66, 2.93, z - 1.59, 0.36, 2.69, 0.55, 0, -0.32);
  }
  p('box', gold, x, 1.8, z, 4.65, 0.25, 2.89);
  p('box', gold, x, 1.34, z + 1.49, 0.78, 0.85, 0.19);
  p('oval', iron, x, 1.34, z + 1.64, 0.23, 0.47, 0.12);
  p('box', 0x924428, x, 2.93, z - 1.59, 4.48, 2.62, 0.45, 0, -0.32);
  p('rock', gold, x, 1.91, z, 4.25, 1.38, 2.32);
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6;
    p('log', i % 3 ? gold : cream, x + 3.03 * cos(a), 0.21, z + 2.01 * sin(a), 0.92, 0.38, 0.92);
    p(
      'gem',
      [mint, amber, glow(0xff439a)][i % 3],
      x + 1.48 * cos(a),
      2.32,
      z + 0.67 * sin(a),
      0.64,
      0.65 + (i % 3) * 0.33,
      0.68,
      a,
    );
  }
}

function windowAndBanner(k, x, z, window) {
  const p = k.piece;
  arch(k, x, 8, z, 4.32, 5, 0.65, 0xe49368);
  for (const s of [-1, 1]) {
    const a = x + s * 4.32;
    p('log', 0x753e48, a, 4, z, 0.76, 8, 0.76);
    p('log', cream, a, 7.8, z, 1.17, 0.54, 1.17);
    p('log', 0xe49368, a, 1, z, 1.25, 2, 1.25);
  }
  if (window) {
    p('box', iron, x, 5.5, z, 6.42, 7.66, 0.6);
    p('box', 0x187599, x, 6.1, z + 0.27, 5.89, 6.3, 0.2);
    for (let i = -1; i <= 1; i++) {
      p('box', glow(i ? 0x45bfe4 : 0x58efe6), x + i * 1.86, 5.24, z + 0.37, 1.52, 4.24, 0.15);
      p('box', glow(0x7d74fd), x + i * 1.86, 7.81, z + 0.37, 1.52, 0.62, 0.15);
      p('gem', ivory, x + i * 1.86, 5.24, z + 0.48, 0.67, 1.71, 0.13);
    }
    p('log', iron, x, 9.21, z + 0.2, 3.42, 0.8, 3.42, 0, PI / 2);
    p('ring', amber, x, 9.21, z + 0.67, 2.75);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      p('gem', mint, x + 0.77 * cos(a), 9.21 + 0.77 * sin(a), z + 0.68, 0.98, 0.51, 0.28, a);
    }
  } else {
    p('log', gold, x, 9.71, z, 0.18, 6, 0.18, PI / 2);
    p('box', cream, x, 6.78, z, 4.14, 5.7, 0.26);
    for (const s of [-1, 1]) {
      p('box', red, x + s * 1.91, 6.78, z + 0.17, 0.32, 5.7, 0.12);
      p('box', cream, x + s, 3.95, z, 1.51, 1.51, 0.24, PI / 4);
    }
    p('box', iron, x, 6.41, z + 0.2, 0.72, 4.69, 0.12);
    p('box', iron, x, 7.24, z + 0.21, 3.11, 0.78, 0.14);
  }
}

function masonry(k, x1, x2, z) {
  const p = k.piece;
  p('box', 0x632e46, (x1 + x2) / 2, 7, z, x2 - x1, 14, 1.91);
  for (let j = 0; j < 14; j++) {
    for (let x = x1; x < x2;) {
      const w = Math.min(x2 - x, x === x1 && j % 2 ? 1.27 : 2.55);
      p('box', brick[(j + Math.floor(x)) % 4], x + w * 0.5, j + 0.5, z + 0.97, w - 0.034, 0.94, 0.13);
      x += w;
    }
  }
  for (const y of [0.42, 1.52, 13.71]) p('box', 0xb96c59, (x1 + x2) / 2, y, z + 0.98, x2 - x1, 0.49, 0.5);
}

function carpet(k, x, z, w, d) {
  const p = k.piece;
  p('box', 0x96203f, x, 0.013, z, w, 0.06, d);
  for (const s of [-1, 1]) {
    const vertical = w < d;
    p(
      'box',
      gold,
      x + (vertical ? s * (w / 2 - 0.4) : 0),
      0.052,
      z + (vertical ? 0 : s * (d / 2 - 0.4)),
      vertical ? 0.14 : w,
      0.038,
      vertical ? d : 0.14,
    );
  }
}

function hall(parent, front, blocks) {
  const k = kit(parent),
    p = k.piece;
  p('box', 0x222646, 134, -0.68, -79, 84, 1.3, 66);
  for (let i = 0; i < 27; i++)
    for (let j = 0; j < 21; j++) {
      const x = 95 + i * 3,
        z = -49 - j * 3;
      p('box', tile[(i + 3 * j + i * j) % 4], x, -0.11, z, 2.95, 0.22, 2.95);
      if ((i + j) % 3 === 0) p('box', 0x81769b, x, 0.008, z, 0.4, 0.022, 0.4, 0, 0, PI / 4);
    }
  carpet(k, 131, -61, 64, 5.4);
  carpet(k, 132, -84, 6.6, 22);
  carpet(k, 117, -99, 36, 7.36);
  for (const [x, z] of [
    [111, -99],
    [159, -61],
  ]) {
    p('ring', gold, x, 0.066, z, 4.2, 4.2, 1.3, 0, PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      p('box', gold, x + 1.6 * cos(a), 0.068, z + 1.6 * sin(a), 0.5, 0.04, 0.5, 0, 0, PI / 4);
    }
  }
  masonry(k, 92, 176, -112);
  for (let j = 0; j < 8; j++) windowAndBanner(k, 99 + 10 * j, -110.76, j % 3 !== 0);
  for (const x of [92, 176]) {
    p('box', 0x873649, x, 7, -79, 2, 14, 66);
    const s = x < 134 ? 1 : -1;
    for (let i = 0; i < 6; i++) {
      const z = -54 - i * 10;
      p('log', 0xbd705f, x + 1 * s, 6, z, 1.49, 12, 1.49);
      for (const y of [0.91, 10.43, 11.44]) p('log', cream, x + s, y, z, 1.89, 0.53, 1.89);
      for (let j = 0; j < 2; j++) {
        const a = new V(x + s, 10, z),
          b = new V(x + s * 4.65, 14, z + (j ? 1 : -1) * 4.88);
        k.beam(a, b, 0.42, 0xc45c49, 'box');
      }
    }
  }
  for (const [x, z] of [
    [110, -107],
    [145, -107],
    [165, -106],
    [97, -88],
    [170, -68],
  ]) {
    loot(k, x, z);
    blocks.push({ x, z, w: 5.1, d: 3.9 });
  }
  for (const x of [103, 119, 135, 156]) {
    knight(k, x, -108);
    blocks.push({ x, z: -108, w: 2.98, d: 2.73 });
  }
  const columns = [];
  for (const [x, z] of [
    [166, -95],
    [152, -95],
    [138, -95],
  ]) {
    const material = 0xcf7057;
    const column = group(parent),
      stone = kit(column);
    stone.piece('log', material, x, 5, z, 1.74, 10, 1.74);
    for (const y of [0.3, 1.23, 9.12, 9.98]) stone.piece('log', cream, x, y, z, 2.49, 0.58, 2.49);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      stone.beam(new V(x, 10, z), new V(x + cos(a) * 4.65, 14, z + sin(a) * 4.65), 0.74, material, 'box');
    }
    stone.bake();
    columns.push({ column, x, z });
    blocks.push({ x, z, w: 2.9, d: 2.9 });
  }
  k.bake();
  const wall = kit(front);
  for (const [x1, x2] of [
    [92, 125],
    [139, 176],
  ]) {
    masonry(wall, x1, x2, -79);
    for (let j = 0; j < 3; j++) windowAndBanner(wall, x1 + ((x2 - x1) * (j + 0.5)) / 3, -77.7, j !== 1);
    blocks.push({ x: (x1 + x2) / 2, z: -79, w: x2 - x1, d: 2 });
  }
  arch(wall, 132, 7.1, -79, 7.7, 6.14, 1.18, cream);
  for (const x of [122, 142, 101, 167]) {
    knight(wall, x, -75.5);
    blocks.push({ x, z: -75.5, w: 2.98, d: 2.73 });
  }
  wall.bake();
  return (p) => {
    for (const { column, x, z } of columns) column.visible = p.z > z || Math.abs(x - p.x) > 1.94;
  };
}

function lock(parent) {
  const gate = group(parent),
    k = kit(gate);
  for (let i = 0; i <= 12; i++) {
    const x = 125 + (i * 14) / 12;
    k.piece('box', iron, x, 5.55, -79, 0.3, 9.32, 0.42);
    k.piece('cone', gold, x, 0.68, -79, 0.59, 1.34, 0.59, PI);
    for (const y of [2.4, 6, 9.72]) k.piece('oval', gold, x, y, -78.65, 0.39);
  }
  for (const y of [2.4, 6, 9.72]) k.piece('box', iron, 132, y, -79, 14.4, 0.51, 0.62);
  for (const x of [129, 132, 135]) {
    k.piece('box', gold, x, 6, -78.61, 1.56, 1.56, 0.35, PI / 4);
    k.piece('box', iron, x, 6, -78.37, 1.22, 1.22, 0.21, PI / 4);
  }
  k.bake();
  const gems = [129, 132, 135].map((x) => {
    const gem = group(gate, x, 6, -78.04),
      a = kit(gem);
    a.piece('gem', mint, 0, 0, 0, 0.91, 1.4, 0.57);
    a.bake();
    return gem;
  });
  return (count, dt) => {
    gems.forEach((g, i) => (g.visible = i < count));
    if (count === 3) gate.position.y = reduced ? 10 : Math.min(10, gate.position.y + dt * 14);
  };
}

// A single instanced glow per hall keeps the torches inexpensive on phones.
function torchlight(parent, locations) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, '#ffb32ecc');
  light.addColorStop(0.35, '#ff762258');
  light.addColorStop(1, '#ff552200');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 64, 64);
  const material = new MeshBasicMaterial({
    map: new CanvasTexture(canvas),
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const glowMesh = new InstancedMesh(new PlaneGeometry(7, 7), material, locations.length * 2);
  locations.forEach(([x, z], i) => {
    glowMesh.setMatrixAt(2 * i, new Matrix4().makeTranslation(x, 6.1, z + 0.8));
    glowMesh.setMatrixAt(2 * i + 1, new Matrix4().makeRotationX(-PI / 2).setPosition(x, 0.079, z + 1));
  });
  parent.add(glowMesh);
  const holder = kit(parent);
  const fire = group(parent),
    k = kit(fire);
  for (const [x, z] of locations) {
    holder.beam(new V(x, 2.7, z - 2), new V(x, 3.8, z), 0.27, iron);
    holder.piece('log', iron, x, 3.8, z, 0.29, 2.3, 0.29);
    holder.piece('cone', gold, x, 4.78, z, 1.28, 1.04, 1.28, PI);
    k.piece('gem', glow(0xff7c0e), x, 1.14, z, 0.99, 2.75, 0.97, 0.14);
    k.piece('gem', ivory, x, 0.72, z + 0.21, 0.71, 1.59, 0.78, -0.04);
  }
  holder.bake();
  k.bake();
  fire.position.y = 5.1;
  return (time) => {
    fire.scale.y = 1 + 0.1 * sin(time * 11) + 0.066 * cos(time * 17);
    material.opacity = fire.scale.y * 0.78;
  };
}

function pressure(parent, x, z, index) {
  const node = group(parent, x, 0, z),
    k = kit(node);
  k.piece('log', 0x232242, 0, 0.068, 0, 5.9, 0.13);
  k.piece('log', gold, 0, 0.136, 0, 5.51, 0.07);
  k.piece('log', 0x123363, 0, 0.17, 0, 5.15, 0.095);
  for (let i = 0; i <= index; i++)
    k.piece('log', ivory, (i - index / 2) * 1.19, 0.25, 0, 0.91, 0.082, 0.91);
  k.bake();
  const ring = group(node),
    halo = kit(ring);
  halo.piece('ring', glow(0xffffff), 0, 0.29, 0, 5.24, 5.24, 4.9, 0, PI / 2);
  halo.bake();
  const marker = group(node),
    m = kit(marker);
  for (const s of [-1, 1]) m.piece('box', ivory, 0.48 * s, 0, 0, 1.43, 0.39, 0.39, s * 0.69);
  m.bake();
  return (time, count, active) => {
    const done = count > index,
      current = active && count === index;
    marker.visible = current;
    marker.position.y = 2.2 + 0.22 * sin(time * 4);
    ring.visible = done || current;
    ring.children[0].material.color.set(done ? 0x4effd1 : 0xffce39);
    ring.scale.setScalar(current ? 1 + 0.047 * sin(time * 4) : 1);
  };
}

export function malborkVault(root, upperRoot = root) {
  const parent = group(root, 0, floor),
    front = group(parent),
    blocks = [];
  const stairs = stairway(upperRoot, 32, 12, -65, false);
  const back = stairway(parent, 103, 0, -56, true);
  const cutaway = hall(parent, front, blocks);
  const raise = lock(front);
  const near = torchlight(
    front,
    [97, 107, 117, 124, 140, 151, 162, 171].map((x) => [x, -77]),
  );
  const far = torchlight(
    parent,
    [97, 106, 116, 126, 136, 146, 156, 166, 171].map((x) => [x, -109]),
  );
  const plates = [new V(163, floor, -70), new V(144, floor, -57), new V(133, floor, -70)];
  const lamps = plates.map(({ x, z }, i) => pressure(parent, x, z, i));
  let count = 0,
    active = false;
  return {
    blocks,
    plates,
    get count() {
      return count;
    },
    get unlocked() {
      return count === 3;
    },
    get target() {
      return active ? (plates[count] ?? null) : null;
    },
    tick(p, time, dt, steps) {
      // Drop the foreground wall as a single cutaway once the grille opens.
      front.visible = p.z > -78;
      cutaway(p);
      stairs.visible = p.z > -67.75 || Math.abs(p.x - 32) > 3.6;
      back.visible = p.z > -58.75 || Math.abs(p.x - 103) > 3.6;
      active = steps === 9;
      if (active && count < 3 && flat(p, plates[count]) < 2.7 && Math.abs(p.y - floor) < 3.5) count++;
      lamps.forEach((update) => update(time, count, active));
      raise(count, dt);
      near(time);
      far(time);
    },
  };
}
