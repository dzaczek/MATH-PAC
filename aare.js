import * as T from 'three';
import { expedition, group, glow, kit, V } from './expedition.js';
import { t } from './i18n.js';
const { sin, cos, PI } = Math;
const { clamp, smoothstep, damp, lerp } = T.MathUtils;
const wood = 0x924329,
  red = 0xe52e40,
  white = 0xfff8d8;
const forks = [59, 149, 239],
  rapids = [98, 184, 275];
export const riverCenter = (d) => 10 * sin(d * 0.042) + 3.6 * sin(d * 0.091);
const bend = (d) => 0.42 * cos(d * 0.042) + 0.3276 * cos(d * 0.091);
const slope = (d) => -d * 0.013 - rapids.reduce((sum, k) => sum + 2.65 * smoothstep(d, k - 6, k + 6), 0);
const channel = (d) =>
  forks.reduce((width, k) => Math.max(width, 1 - smoothstep(Math.abs(d - k), 5, 13)), 0);
const half = (d) => 7 + channel(d) * 5;
const riverPoint = (d, offset = 0, h = 0) => new V(riverCenter(d) + offset, slope(d) + h, -d);

function river(root) {
  // Continuous banks share the same samples as the current and boat.
  const positions = [],
    colors = [],
    indices = [];
  for (let i = 0; i <= 740; i++) {
    const d = i * 0.5 - 20,
      w = half(d);
    const row = [
      [-w - 43, 1.3, 0x71ae46],
      [-w - 3, 1.17, 0x91cf47],
      [-w - 1, 0.42, 0xc3de64],
      [-w, 0.06, 0xffdb9c],
      [-w, 0, 0x5cf2cd],
      [-w + 2, 0, 0x18cac3],
      [0, 0, 0x008ec5],
      [w - 2, 0, 0x18cac3],
      [w, 0, 0x5cf2cd],
      [w, 0.06, 0xffdb9c],
      [w + 1, 0.42, 0xc3de64],
      [w + 3, 1.17, 0x91cf47],
      [w + 43, 1.3, 0x71ae46],
    ];
    row.forEach(([offset, h, color], k) => {
      const n = positions.length / 3,
        m = n - row.length;
      positions.push(...riverPoint(d, offset, h));
      colors.push(...new T.Color(color));
      if (k && i) indices.push(m - 1, m, n, n, m - 1, n - 1);
    });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  root.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
}

function valley(root, slots) {
  const { piece: p, bake } = kit(root);
  function pine(x, y, z, h) {
    p('log', wood, x, y + h * 0.24, z, 0.42, h * 0.58, 0.42);
    for (let j = 0; j < 3; j++) {
      const w = h * (0.59 - j * 0.114);
      p('cone', [0x126a56, 0x249950, 0x60b843][j], x, y + h * (0.41 + j * 0.21), z, w, 0.56 * h, w);
    }
  }
  function flag(x, y, z) {
    p('log', 0x594334, x, y + 2, z, 0.088, 4.2, 0.088);
    p('box', red, x + 0.95, y + 3.26, z, 1.9, 1.57, 0.087);
    for (const a of [0, PI / 2]) p('box', white, x + 0.95, y + 3.26, z + 0.052, 1.04, 0.31, 0.05, a);
  }
  function chalet(x, y, z, i) {
    const color = [0xe99d58, 0xffe6a3, 0xfbc1a3, 0xe68c74][i % 4];
    const h = 4 + (i % 3);
    p('box', color, x, y + h / 2, z, 7, h, 5.6);
    for (let k = 0; k < 8; k++) p('box', color, x, y + h + k * 0.33, z, 7 - 0.83 * k, 0.34, 5.5);
    for (const s of [-1, 1]) {
      p('box', i % 2 ? 0xa43527 : 0x863f31, x + 2 * s, y + h + 1.23, z, 5.05, 0.44, 6.6, -s * 0.59);
      for (const a of [-1, 1]) {
        p('box', 0x245b61, x + s * 2, y + h * 0.53 + 1.06 * a, z + 2.86, 1.19, 1.39, 0.2);
        p('box', 0xffda73, x + s * 2, y + h * 0.53 + 1.06 * a, z + 2.98, 0.82, 1.08, 0.06);
        p('box', wood, x + s * 2, y + h * 0.53 + 1.06 * a, z + 3.05, 0.086, 1.18, 0.06);
      }
      p('box', 0x375369, x + s * 3.54, y + h * 0.59, z, 0.21, 1.24, 2.52);
    }
    p('box', wood, x, y + 1, z + 2.91, 1.31, 2, 0.19);
    p('box', 0xb8583a, x + 2.3, y + h + 1.85, z, 0.78, 2.64, 0.8);
  }
  for (let i = 0; i < 172; i++) {
    const d = i * 2 - 12;
    for (const s of [-1, 1]) {
      const x = riverCenter(d),
        y = slope(d),
        z = -d,
        w = half(d);
      p(
        'rock',
        i % 2 ? 0x84988f : 0x94b18f,
        x + s * (w + 0.52),
        y + 0.17,
        z,
        1.4 + sin(i * 7) * 0.4,
        0.74 + 0.48 * cos(i * 4),
        1.6,
        i,
      );
      if (i % 2 === 0) pine(x + s * (w + 4.8 + 2.1 * cos(7 * i + s)), y + 0.8, z, 4.2 + 1.7 * sin(i * 1.7));
      if (i % 3 === 0) pine(x + s * (w + 12 + sin(i * 7)), y + 0.8, z, 8 + 2 * sin(i));
      if (i % 9 === 1) {
        const h = 30 + 12 * cos(i * 2);
        p('cone', 0x627fa3, x + s * 43, y + h / 2 - 4, z, 37, h, 32);
        p('cone', 0xf3ffff, x + s * 43, y + h * 0.86 - 4, z, 10.48, h * 0.29, 9.3);
      }
      if (i % 12 === 2) flag(x + s * (w + 1.45), y + 0.51, z);
      if (i % 6 === 3 && (d < 52 || (d > 104 && d < 160) || d > 238)) chalet(x + s * (w + 10), y + 1, z, i);
    }
    for (let k = 0; k < 9; k++) {
      const offset = sin(21 * i + k * 7) * half(d) * 0.96;
      p(
        'oval',
        glow(k % 3 ? 0x66e8df : 0x9ffff6),
        ...riverPoint(d + 0.8 * cos(k), offset, 0.023),
        0.069 + 0.04 * sin(i * k),
        0.028,
        0.52 + 0.37 * sin(k * 2),
        0,
        0,
        -Math.atan(bend(d)),
      );
    }
  }
  for (const d of forks) {
    const { x, y, z } = riverPoint(d);
    for (let k = -10; k <= 10; k += 2) {
      const u = d + k,
        w = channel(u);
      p('oval', 0xe2ba75, ...riverPoint(u, 0, -0.25), 9 * w, 2.13, 4.8);
      p('oval', 0x77bf44, ...riverPoint(u), 8.35 * w, 2.12, 4.3);
      if (k % 4 === 0) pine(...riverPoint(u, 0, 0.4), 4.2 + cos(k * 3));
    }
    for (const s of [-1, 1]) {
      p('box', wood, riverCenter(d - 11) + s * 1.35, y + 1, z + 12, 0.13, 2.41, 0.2);
      p('box', 0xffc442, riverCenter(d - 11) + s * 1.35, y + 2, z + 12, 1.94, 0.96, 0.2);
      for (const j of [-1, 1])
        p(
          'box',
          0x304463,
          riverCenter(d - 11) + s * 1.35,
          y + 2 + j * 0.16,
          z + 12.13,
          0.77,
          0.17,
          0.1,
          -s * j * 0.48,
        );
    }
  }
  for (const k of rapids)
    for (let i = 0; i < 92; i++) {
      const d = k + 5 * sin(i * 7.6);
      p('oval', glow(0xe4ffff), ...riverPoint(d, 6.8 * sin(i * 3), 0.06), 0.61, 0.14, 0.44);
    }
  const bridges = [];
  for (const d of [29, 115, 208, 296]) {
    const g = group(root, ...riverPoint(d)),
      k = kit(g);
    const covered = d === 29 || d === 208;
    k.piece('box', wood, 0, 5.9, 0, 21, 0.63, 3.54);
    for (const s of [-1, 1]) {
      p('box', 0x827875, riverCenter(d) + s * 8.46, slope(d) + 2.9, -d, 2.61, 6, 3.54);
      k.piece('box', wood, 0, 7.27, s * 1.61, 21, 0.18, 0.19);
      if (covered) k.piece('box', 0xb83c26, 0, 9.66, s * 1.19, 22, 0.31, 3.03, 0, s * 0.49);
      for (let j = -5; j <= 5; j++) {
        k.piece('box', wood, j * 1.98, 7.11, s * 1.62, 0.21, covered ? 4.16 : 1.75, 0.24);
        k.piece('box', 0xffbe6b, j * 1.98 + 0.78, 6.84, s * 1.64, 0.16, 2, 0.16, j % 2 ? 0.97 : -0.97);
      }
    }
    k.piece('box', red, 0, 6.21, 1.96, 2.23, 2.23, 0.1);
    for (const a of [0, PI / 2]) k.piece('box', white, 0, 6.21, 2.04, 1.39, 0.39, 0.09, a);
    k.bake();
    bridges.push(g);
  }
  for (const slot of slots) {
    for (const s of [-1, 1]) {
      p('oval', 0xff653b, slot.x + s * 2.35, 0.17 + slot.y, slot.z, 0.69, 0.88, 0.69);
      p('log', white, slot.x + s * 2.35, 0.24 + slot.y, slot.z, 0.71, 0.22, 0.71);
    }
  }
  bake();
  const raft = group(root),
    h = kit(raft);
  h.piece('oval', 0x192f4e, 0, 0.12, 0, 2.84, 0.52, 4.48);
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8;
    h.piece(
      'oval',
      i % 4 === 0 ? 0xffce33 : 0xff4c27,
      1.19 * cos(a),
      0.34,
      1.84 * sin(a),
      0.69,
      0.67,
      1.32,
      0,
      0,
      Math.atan2(-1.19 * sin(a), 1.84 * cos(a)),
    );
  }
  for (const s of [-1, 1]) {
    h.piece('box', 0xf9bd53, 0, 0.36, s * 0.94, 2.1, 0.22, 0.46);
    h.piece('box', 0xf9bd53, 0, 0.36, s * 0.21, 2.1, 0.22, 0.46);
  }
  h.bake();
  const paddles = [-1, 1].map((s) => {
    const g = group(raft, s * 1.1, 0.74),
      o = kit(g);
    o.piece('log', white, s * 0.31, -0.18, 0, 0.105, 2.68, 0.105, s * 1.06);
    o.piece('oval', 0xffd333, s * 1.52, -0.85, 0, 1.09, 0.2, 0.53, -s * 0.51);
    o.bake();
    return g;
  });
  const foam = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: 0xdaffff }),
    42,
  );
  foam.frustumCulled = false;
  root.add(foam);
  const m = new T.Object3D();
  return (p, time, speed, steer) => {
    const d = -p.z;
    for (const bridge of bridges) bridge.visible = bridge.position.z < p.z + 0.5;
    raft.position.set(p.x, slope(d) + 0.06 * sin(time * 4), p.z);
    raft.rotation.set(
      (slope(d + 1) - slope(d - 1)) * 0.45,
      -Math.atan(bend(d) + steer * 0.36),
      -0.11 * steer + 0.04 * sin(time * 4),
      'YXZ',
    );
    paddles.forEach((g, i) => {
      g.rotation.x = 0.97 * sin(time * 4 + i * PI);
    });
    foam.visible = speed > 0.1;
    for (let i = 0; i < foam.count; i++) {
      const u = (time * 1.6 + i * 0.618) % 1;
      m.position.set(
        riverCenter(d - u * 3) + p.x - riverCenter(d) + (i % 2 ? -1 : 1) * (1.17 + 0.84 * u),
        slope(d - u * 3) + 0.21 + sin(u * PI) * 0.36,
        p.z + u * 3,
      );
      m.scale.setScalar((1 - u) * 0.19);
      m.updateMatrix();
      foam.setMatrixAt(i, m.matrix);
    }
    foam.instanceMatrix.needsUpdate = true;
  };
}

export function createAare(scene, index, team, rescue) {
  const slots = [0, -3, 3.6, -2.8, 3, 1, -3.48, 3.2, -2.3, 3].map((x, i) => riverPoint(14 + 30 * i, x));
  return expedition(scene, index, team, rescue, {
    kind: 'aare',
    slots,
    spawn: riverPoint(0, 0, 0.96),
    exitPoint: riverPoint(317, 0, 0.96),
    sky: 0x65cfff,
    fog: 0xcbecff,
    near: 28,
    far: 104,
    build({ root, steps, goal, spawn }) {
      river(root);
      const animate = valley(root, slots);
      let speed = 0,
        offset = 0,
        branch = 0,
        turn = 0,
        moving = false,
        waiting = false;
      const launch = () => {
        moving = true;
      };
      return {
        launch,
        guide(p) {
          if (!moving) return t('aareStart');
          if (waiting) return (goal().x > p.x ? '→ ' : '← ') + t('aareWait');
          if (!branch && forks.some((k) => k + p.z > 10 && k + p.z < 22)) return t('aareFork');
          return t('aareGuide');
        },
        recover(p) {
          const a = slots[steps() - 1];
          if (a) {
            p.copy(a);
            p.y += 0.96;
          } else p.copy(spawn);
          speed = turn = branch = 0;
          offset = p.x - riverCenter(-p.z);
          moving = waiting = false;
        },
        move(p, d, jump, dt) {
          if (d.x || d.z) launch();
          turn = damp(turn, Math.sign(d.x), 7, dt);
          const rapid = rapids.some((k) => Math.abs(k + p.z) < 7);
          const approach = forks.some((k) => k + p.z >= 10 && k + p.z < 21);
          const cruise = approach ? 4.5 : d.z < 0 || rapid ? 13 : 7;
          speed = damp(speed, !moving ? 0 : d.z > 0 ? 2.5 : cruise, 5, dt);
          const target = goal();
          const progress = Math.min(-target.z, -p.z + speed * dt);
          const width = channel(progress);
          // Help the paddler cross the current before the island locks in a side.
          const steeringAcross = approach && !branch && offset * d.x < 0;
          offset += d.x * (steeringAcross ? 2 : 1);
          if (width > 0.22 && !branch) {
            branch = Math.abs(offset) > 1.8 ? Math.sign(offset) : Math.sign(d.x) || Math.sign(offset) || 1;
          }
          if (!width) branch = 0;
          const channelEdge = Math.max(0, 5.7 * width);
          if (branch) offset = branch * Math.max(channelEdge, branch * offset);
          offset = clamp(offset, 1.75 - half(progress), half(progress) - 1.75);
          p.copy(riverPoint(progress, offset, 0.96));
          waiting = p.z === target.z;
          if (waiting) speed = 0;
          return true;
        },
        advance() {
          waiting = false;
        },
        tick(p, time) {
          animate(p, time, speed, turn);
        },
        frame(camera, p, zoom) {
          const d = -p.z,
            target = goal();
          const offset = p.x - riverCenter(d),
            dx = target.x - p.x;
          // Keep the raft in the bend, then frame both banks if the paddler misses a buoy.
          const follow = smoothstep(zoom, 1, 1.65) * 0.68;
          const frameBoth = (1 - smoothstep(p.z - target.z, 0, 10)) * smoothstep(Math.abs(dx), 1, 4);
          const mid = p.x + dx * 0.5;
          const behind = d - 8.5 * zoom - 2 * frameBoth;
          const eye = lerp(riverCenter(behind) + 0.68 * offset, p.x, follow);
          const aim = lerp(riverCenter(d + 5) + 0.46 * offset, p.x, follow);
          camera.position.set(
            lerp(eye, mid, frameBoth),
            p.y + 5.6 * zoom + frameBoth * (1 + 9 * follow),
            -behind,
          );
          camera.lookAt(lerp(aim, mid, frameBoth), p.y - 0.34, p.z - 5);
        },
      };
    },
  });
}
