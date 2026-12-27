import * as T from 'three';
import { blocks } from './blocks.js';

const { sin, cos, PI } = Math;
const navy = 0x182b4b,
  white = 0xfffdee,
  gold = 0xffc127,
  red = 0xec354d,
  blue = 0x2353ae;

// Adjacent coloured strips share exactly the same samples as the vehicle.
export function raceway(root, track, ice) {
  const { center, height, end, gates, launches } = track;
  const { part, finish } = blocks(root);
  const positions = [],
    colors = [],
    tint = new T.Color();
  function strip(s, x1, x2, color, raise = 0, depth = 1) {
    tint.setHex(color);
    for (const i of [0, 1, 2, 2, 1, 3]) {
      const d = s + (i >= 2 ? depth : 0);
      positions.push(center(d) + (i % 2 ? x2 : x1), height(d) + raise, -d);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  for (let s = -34; s < end + 76; s++) {
    strip(s, -55, 55, ice ? 0xbadafc : 0xf6be69, -0.21);
    strip(s, -6, 6, ice ? 0x71d0fc : 0x515673);
    for (const a of [-1, 1]) {
      strip(s, 6 * a, 6.6 * a, ice ? (s & 2 ? 0xf9fcff : 0x53a1ee) : s & 2 ? white : red);
      strip(s, 5.62 * a, 5.79 * a, white, 0.025);
      if (ice || s & 2) strip(s, a * 1.9, a * (ice ? 1.99 : 2.05), ice ? 0xb7eeff : 0xf9eee1, 0.025);
      if (ice && s % 3 === 0) {
        const pos = a * (3.46 + 1.6 * sin(s * 4));
        strip(s, pos, pos + 0.12, 0xc0f4ff, 0.025, 1.9);
      }
    }
    if (s === end - 3 || s === end - 4 || s === 4 || s === 5) {
      for (let j = -6; j < 6; j++) strip(s, j, j + 1, (s + j) & 1 ? navy : white, 0.05);
    }
    if (s % 2 === 0) {
      for (const a of [-1, 1]) {
        const x = center(s) + a * 6.8,
          y = height(s);
        const guard = part(x, y + 0.22, -s, 0.4, 0.7, 2.38, ice ? 0xebfaff : s & 2 ? gold : navy);
        guard.rotation.set(
          Math.atan((height(s + 1) - height(s - 1)) / 2),
          -Math.atan((center(s + 1) - center(s - 1)) / 2),
          0,
          'YXZ',
        );
        if (s % 8 === 0) {
          part(x, y + 0.93, -s, 0.28, 1.32, 0.28, navy);
          part(x, y + 1.65, -s, 0.52, 0.33, 0.52, gold);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const surface = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: ice ? 0.47 : 1 }),
  );
  surface.receiveShadow = true;
  root.add(surface);
  for (const s of launches) {
    for (let i = 0; i < 3; i++) {
      const d = s - 1.6 * i;
      for (const k of [-1, 0, 1])
        for (const a of [-1, 1]) {
          const arrow = part(
            center(d) + k * 3.55 + a * 0.63,
            height(d) + 0.06,
            -d,
            1.73,
            0.09,
            0.38,
            ice ? white : gold,
          );
          arrow.rotation.set(Math.atan(height(d + 0.5) - height(d - 0.5)), -a * 0.5, 0, 'XYZ');
        }
    }
  }
  for (let i = 0; i < gates.length; i++) {
    const { x, z, y } = gates[i];
    for (const a of [-1, 1]) {
      const px = x + a * 1.95,
        c = ice ? blue : red;
      part(px, y - 0.21, z, 0.18, 2.1, 0.18, white);
      part(px, y + 0.61, z, 0.21, 0.6, 0.21, c);
      part(px + a * 0.39, y + 0.68, z, 0.82, 0.59, 0.12, [2, 5, 8].includes(i) ? gold : c);
      part(px, y - 0.36, z, 0.54, 0.31, 0.54, navy);
    }
  }
  const banners = [];
  for (const s of [end, 58, 136, 208]) {
    const arch = new T.Group();
    root.add(arch);
    const banner = blocks(arch);
    const x = center(s),
      y = height(s);
    for (const a of [-1, 1]) {
      part(x + a * 6.2, y + 3.1, -s, 0.62, 6.4, 0.62, navy);
      part(x + a * 6.2, y + 1, -s, 0.87, 2, 0.87, ice ? blue : red);
    }
    banner.part(x, y + 6.32, -s, 13.2, 1.37, 0.68, navy);
    for (let k = 0; k < 22; k++)
      for (let j = 0; j < 2; j++)
        banner.part(
          x - 5.77 + k * 0.55,
          y + 6.04 + j * 0.55,
          -s + 0.35,
          0.55,
          0.55,
          0.07,
          (k + j) % 2 ? white : s === end ? navy : ice ? blue : red,
        );
    banner.finish();
    banners.push({ s, arch });
  }
  for (let i = -5; i < 59; i++)
    for (const a of [-1, 1]) {
      const s = i * 6,
        y = height(s),
        x = center(s) + a * (10.3 + 2.25 * cos(11 * i)),
        z = -s;
      const h = 5 + 3 * sin(i * 7.85 + a * 4.3),
        tall = 1.5 + sin(i + 0.8);
      const far = x + a * (12 + 6.25 * cos(i * 2));
      part(far, y - 4, z, 11, 7 + 2 * h, 9, ice ? 0x7495bd : 0xb55837);
      part(far, y + h - 0.2, z, 11.3, 0.82, 9.3, ice ? 0xf4fcff : 0xeb9853);
      part(far + a * 8, y + h - 4, z, 8, 17, 12, ice ? 0x97baee : 0xd67443);
      part(far + a * 8, y + h + 4.8, z, 8.35, 0.8, 12.2, ice ? white : 0xffc46a);
      if (ice) {
        part(x, y + 0.7, z, 0.45, 2.3, 0.45, 0x563444);
        for (let k = 0; k < 3; k++) {
          const w = (3 - k * 0.73) * (0.8 + tall * 0.22);
          part(x, y + 1.3 + k * 1.12, z, w, 0.96, w, 0x136576).rotation.y = i;
          part(x, y + 1.88 + k * 1.12, z, w + 0.14, 0.45, w + 0.14, white).rotation.y = i;
        }
      } else if (i % 2 === 0) {
        part(x, y + 1.4, z, 0.66, 3.8, 0.66, 0x298959);
        for (const side of [-1, 1]) {
          const base = y + 1.37 + side * 0.4;
          part(x + 0.51 * side, base, z, 1.18, 0.52, 0.56, 0x2d9c68);
          part(x + 1.05 * side, base + 0.5, z, 0.48, 1.33, 0.5, 0x2d9c68);
        }
        part(x, y + 3.42, z, 0.39, 0.39, 0.39, 0xff5d7c);
      } else {
        part(x, y + 0.17, z, 1.45, 0.82, 1.32, 0xc76039).rotation.y = i;
        part(x + a, y + 0.54, z + 1, 1.24, 1.55, 1.47, 0xdc8650).rotation.y = i;
      }
    }
  finish();
  // Clear the line of sight when a banner passes behind the rider.
  return (distance) => {
    for (const { s, arch } of banners) arch.visible = s > distance - 1;
  };
}

export function vehicle(root, ice) {
  const rig = new T.Group();
  root.add(rig);
  const { part, finish } = blocks(rig);
  const tires = [];
  if (ice) {
    for (let j = -2; j <= 2; j++) part(j * 0.28, 0.39, 0, 0.26, 0.18, 2.1, j % 2 ? 0xb95326 : 0xeb8a3d);
    for (const a of [-1, 1]) {
      part(a * 0.58, 0.11, 0.08, 0.14, 0.18, 2.57, navy);
      part(a * 0.58, 0.3, -1.34, 0.14, 0.18, 0.66, navy).rotation.x = 0.74;
      part(a * 0.58, 0.57, -1.69, 0.2, 0.2, 0.45, gold).rotation.x = 0.42;
      for (const b of [-1, 1]) part(a * 0.58, 0.29, 0.67 * b, 0.14, 0.35, 0.17, red);
      part(a * 0.72, 0.61, 0.09, 0.11, 0.28, 2.2, red);
      part(a * 0.72, 0.78, 0.09, 0.12, 0.08, 2.2, gold);
    }
    part(0, 0.71, 1.04, 1.54, 0.41, 0.13, red);
    part(0, 0.74, 1.11, 1.55, 0.09, 0.04, gold);
  } else {
    part(0, 0.38, 0, 1.48, 0.41, 2.27, red);
    part(0, 0.58, -0.87, 1.26, 0.33, 0.86, red);
    part(0, 0.76, -0.88, 0.27, 0.04, 0.84, white);
    part(0, 0.72, 0.56, 1.04, 0.5, 0.21, navy);
    part(0, 1, 1.11, 1.99, 0.16, 0.51, red);
    part(0, 0.41, 1.18, 1.45, 0.24, 0.14, navy);
    for (const a of [-1, 1]) {
      part(a * 0.56, 0.68, 1.07, 0.15, 0.62, 0.18, navy);
      part(a * 0.48, 0.36, 1.29, 0.29, 0.22, 0.11, 0xfe7553);
      part(a * 0.95, 1.07, 1.11, 0.12, 0.32, 0.61, gold);
      part(a * 0.77, 0.46, 0, 0.27, 0.37, 0.79, gold);
      for (const b of [-1, 1]) {
        const wheel = new T.Group();
        rig.add(wheel);
        wheel.position.set(a * 0.85, 0.35, b * 0.82);
        const parts = blocks(wheel);
        for (let i = 0; i < 5; i++) {
          parts.part(0, 0, 0, 0.41, 0.685, 0.24, 0x161928).rotation.x = (i * PI) / 5;
        }
        parts.part(a * 0.205, 0, 0, 0.09, 0.34, 0.34, 0xb5c7d2);
        parts.part(a * 0.25, 0, 0, 0.09, 0.19, 0.19, gold);
        parts.finish();
        tires.push(wheel);
      }
    }
  }
  finish();
  return { rig, tires };
}
