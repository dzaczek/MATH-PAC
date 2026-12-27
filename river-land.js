import * as T from 'three';
import { blocks } from './blocks.js';

const { sin, cos, PI } = Math;
const { smoothstep } = T.MathUtils;
const wood = 0x8c4a31,
  cream = 0xfff0cc,
  gold = 0xffb52e,
  foam = 0xd6ffff;
const flags = [0x239be1, 0xfd8c3d, 0x11ac7b, 0xb278eb];
export const length = 44;
const drop = (i) => [1.4, 4.2, 2.4, 5.6][i % 4];
const banks = [0];
for (let i = 0; i < 10; i++) banks.push(banks[i] - drop(i));

// The water, sluices, bow and rescue point use exactly the same river profile.
export function height(i, u = 0) {
  return banks[i] - (drop(i) || 0) * smoothstep(u, 0.53, 0.84);
}
function mid(i, u) {
  return (i % 2 === 0 ? 1 : -1) * 4 * sin(PI * smoothstep(u, 0.53, 1)) ** 2;
}
export function path(i, u, canal) {
  return mid(i, u) + canal * smoothstep(u, 0.015, 0.35) * (1 - smoothstep(u, 0.55, 0.86));
}
export function riverBoat(root) {
  const boat = new T.Group();
  root.add(boat);
  const { part, finish } = blocks(boat);
  for (let i = -5; i <= 5; i++) {
    const z = i * 0.34,
      w = 1.98 - Math.max(0, Math.abs(i) - 2) ** 1.55 * 0.23;
    const h = 0.16 + Math.max(0, -i - 2) * 0.1;
    part(0, h, z, w, 0.42, 0.36, 0xc14737);
    part(0, h + 0.25, z, w, 0.13, 0.34, i % 2 ? 0xdf914c : 0xedaa5e);
    for (const s of [-1, 1]) {
      part(s * (w / 2 - 0.06), h + 0.34, z, 0.15, 0.4, 0.36, 0x147081);
      part(s * (w / 2 - 0.06), h + 0.565, z, 0.18, 0.1, 0.36, cream);
    }
  }
  for (const s of [-1, 1]) {
    part(0, 0.64, s * 0.84, 1.8, 0.14, 0.4, wood);
    part(s * 1.12, 0.84, 0.05, 0.12, 0.12, 2.6, wood).rotation.y = -s * 0.18;
    part(s * 0.91, 0.84, 1.23, 0.38, 0.16, 0.68, gold).rotation.y = -s * 0.18;
  }
  part(0, 0.83, -1.55, 0.7, 0.14, 0.5, cream);
  finish();
  const ring = new T.Mesh(
    new T.TorusGeometry(0.35, 0.1, 8, 28),
    new T.MeshStandardMaterial({ color: 0xff562f }),
  );
  ring.rotation.x = -PI / 2;
  ring.position.set(0, 0.8, 1.18);
  boat.add(ring);
  return boat;
}
export function reach(root, i, level, count) {
  const group = new T.Group();
  root.add(group);
  const { part, finish } = blocks(group);
  const theme = (Math.floor(i / 3) + level) % 4;
  const [stone, sand, leaf, tips, water] = [
    [0x946151, 0xffd480, 0x188459, 0x8fdb47, 0x24b6ce],
    [0x815b62, 0x97d961, 0x218769, 0x38ca77, 0x189ac5],
    [0xbe6047, 0xfaba59, 0x068478, 0xcdf36a, 0x23b7bb],
    [0x7178a8, 0xb1e9fa, 0x177394, 0xf6ffff, 0x408adb],
  ][theme];
  const base = -i * length;
  function tree(x, y, z, h) {
    part(x, y + h / 2, z, 0.36, h, 0.39, wood);
    if (theme === 0 || theme === 2) {
      for (let j = 0; j < 6; j++) {
        const a = (PI * j) / 3;
        part(x + cos(a) * 0.95, y + h, z - sin(a) * 0.95, 2.6, 0.38, 0.7, j % 2 ? tips : leaf).rotation.set(
          0,
          a,
          -0.32,
          'YXZ',
        );
      }
      part(x, y + h + 0.42, z, 1.3, 0.48, 1.42, tips);
      part(x + 0.32, y + h - 0.6, z + 0.23, 0.55, 0.57, 0.53, gold);
    } else {
      for (let j = 0; j < 3; j++) {
        const w = (0.95 - j * 0.22) * h;
        part(x, y + h * (0.62 + j * 0.33), z, w, 0.48 * h, w, j === 2 ? tips : leaf).rotation.y = j * 0.6;
      }
    }
  }
  const spacing = count === 2 ? 11 : count === 3 ? 7.4 : 6.25;
  const channels = Array.from({ length: count }, (_, k) => (k - (count - 1) / 2) * spacing);
  const radius = count === 1 ? 3.8 : channels.at(-1);
  // Sloped, contiguous water strips and stepped river walls.
  const start = i === 0 ? -20 : 0,
    end = i === 9 ? length + 42 : length;
  for (let d = start; d < end; d++) {
    const u = (d + 0.5) / length,
      y = height(i, u),
      z = base - d - 0.5;
    const delta = height(i, d / length) - height(i, (d + 1) / length);
    part(0, y - 0.16, z, 46, 0.32, Math.hypot(1, delta) + 0.035, water).rotation.x = -Math.atan(delta);
    const center = mid(i, u);
    const limit = 5 + (radius - 1.6) * smoothstep(u, 0, 0.32) * (1 - smoothstep(u, 0.59, 0.91));
    for (const s of [-1, 1]) {
      const x = center + s * (limit + 0.22 * cos(d * 0.61));
      part(x + s * 6, y - 2.67, z, 12, 6, 1.02, stone);
      part(x + s * 6, y + 0.43, z, 12, 0.28, 1.04, sand);
      if (d % 4 === 0) {
        const h = 3 + 2.25 * sin(0.49 * d + i),
          wall = x + s * 10;
        part(wall, y + h * 0.5 - 2, z, 12, h + 4, 5.5, stone);
        part(wall, y + h, z, 12, 0.44, 5.54, sand);
        tree(x + s * (1.9 + 0.9 * cos(d + i)), y + 0.56, z, 2.1 + 0.9 * sin(d * 1.3 + i));
        if ((d + 4 * i) % 12 === 0) tree(wall, y + h, z, 3.8);
      }
      if (d % 3 === 0) part(x + s * 0.3, y + 0.19, z, 1.3, 0.85, 0.82, stone).rotation.y = 0.52;
      if (d % 2 === 0) part(x - s * 0.6, y + 0.04, z, 0.53, 0.07, 0.45, foam);
    }
    if (d >= 12 && d <= 25)
      for (let k = 1; k < count; k++) {
        const x = path(i, u, channels[k] - spacing / 2);
        const w = Math.min(d - 11, 26 - d, 4) * 0.32;
        part(x, y - 0.23, z, w, 1.25, 1.03, stone);
        part(x, y + 0.45, z, w + 0.08, 0.23, 1.02, sand);
        if (d === 20) tree(x, y + 0.56, z, 1.5);
        if (d === 16 || d === 23)
          for (let j = 0; j < 3; j++)
            part(x + 0.34 * (j - 1), y + 0.74, z, 0.21, 0.56 + 0.42 * (j % 2), 0.23, leaf);
      }
    if (d >= 24 && d <= 39)
      for (let k = 0; k < 8; k++) {
        const x = center + sin(1.71 * k + d * 0.92) * (limit - 0.4);
        part(x, y + 0.07, z, 0.55, 0.045, 0.36, k % 3 ? 0x64e2f5 : foam).rotation.x = -Math.atan(delta);
      }
  }
  if (count === 1) {
    // Foamy crest and paired pennants mark the jump into the rapids.
    for (const s of [-1, 1]) {
      const x = s * 4.4;
      part(x, height(i) + 1.55, base - 23, 0.18, 3.2, 0.18, cream);
      for (let j = 0; j < 4; j++)
        part(x + s * (0.24 + 0.32 * j), height(i) + 2.6, base - 23, 0.33, 1 - 0.21 * j, 0.14, flags[i % 4]);
    }
    for (let j = -10; j <= 10; j++) {
      part(0.41 * j, height(i) + 0.08, base - 23, 0.44, 0.28 + 0.16 * cos(j), 0.7, foam);
    }
  }
  // Buoy gates rise from the water and sink only along the chosen canal.
  const gates =
    count === 1
      ? []
      : channels.map((x, k) => {
          const y = height(i);
          for (const s of [-1, 1]) {
            const px = x + s * 2.35;
            part(px, y + 0.54, base - 16, 0.34, 1.22, 0.36, wood);
            part(px, y + 1.26, base - 16, 0.47, 0.3, 0.49, flags[k]);
            part(px, y + 0.71, base - 16, 0.36, 0.19, 0.38, cream);
          }
          const gate = new T.Group();
          group.add(gate);
          gate.position.set(x, y + 0.52, base - 16);
          part(0, 0, 0, 4.55, 0.62, 0.22, flags[k], gate);
          for (let n = -1; n <= 1; n++)
            part(n * 1.22, 0, 0, 0.27, 0.54, 0.24, cream, gate).rotation.z = 0.34;
          return gate;
        });
  finish();
  return {
    group,
    channels,
    gates,
    signs: channels.map((x) => new T.Vector3(x, height(i) + 0.68, base - 16)),
  };
}
