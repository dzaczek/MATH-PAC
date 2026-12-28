import * as T from 'three';
import { t } from './i18n.js';
import { expedition, V, flat, group, kit, glow } from './expedition.js';

const { sin, cos, PI } = Math;
// Ten number trees, a temple, and two alternate paths around the valley.
const crowns = [
  [0, 2, 6, 4.6],
  [0, 3, -4, 3.8],
  [-8, 6, -10, 3.9],
  [-6, 9, -21, 4.4],
  [5, 7, -24, 3.6],
  [12, 11, -33, 4.5],
  [3, 15, -42, 4.2],
  [-9, 13, -43, 3.9],
  [-13, 9, -55, 4.4],
  [-3, 12, -61, 4.1],
  [7, 15, -67, 4.6],
  [7, 15, -78, 5.1],
  [9, 5, -10, 3.8],
  [13, 4, -21, 4.2],
  [-3, 6, -33, 4.4],
  [6, 9, -53, 4.5],
].map(([x, y, z, r], id) => ({ x, y, z, r, id, links: [] }));
const vines = [
  [2, 3],
  [5, 6],
  [7, 8],
  [12, 13],
  [14, 7],
  [15, 10],
];
const paths = [
  ...Array.from({ length: 11 }, (_, i) => [i, i + 1]),
  [1, 12],
  [12, 13],
  [13, 4],
  [12, 3],
  [3, 14],
  [14, 7],
  [14, 6],
  [6, 15],
  [15, 10],
  [15, 9],
];
for (const [a, b] of paths) {
  crowns[a].links.push(b);
  crowns[b].links.push(a);
}
const isVine = (a, b) => vines.some(([i, j]) => (i === a && j === b) || (j === a && i === b));
const top = (a) => new V(a.x, a.y + 0.6, a.z);

function canopy(root) {
  const { piece: p, beam, bake } = kit(root);
  const bark = 0x754028,
    dark = 0x154c3a,
    fern = 0x38b54c,
    lime = 0x92dd41,
    fruit = 0xff6253;
  function palm(x, y, z, r) {
    p('log', bark, x, y - 2.6, z, 0.6, 5.2, 0.6);
    for (let j = 0; j < 9; j++) {
      const a = (j * PI * 2) / 9;
      p(
        'oval',
        j % 3 ? fern : lime,
        x + cos(a) * r * 0.45,
        y + 0.3 * sin(4 * j),
        z + sin(a) * r * 0.45,
        r * 1.35,
        0.42,
        r * 0.46,
        0.18 * sin(j),
        0,
        -a,
      );
    }
    for (let i = 0; i < 3; i++)
      p('oval', 0xf98027, x + 0.4 * cos(2 * i), y - 0.37, z + 0.4 * sin(2 * i), 0.55, 0.65, 0.55);
  }
  for (let i = 0; i < 68; i++) {
    const z = 8 - i * 1.58,
      s = i % 2 ? 1 : -1,
      x = s * (26 + 6 * sin(3 * i)),
      h = 11 + 9 * sin(i * 1.21);
    p('rock', i % 3 ? 0x366459 : 0x457354, x, h - 18, z, 11, 30, 10);
    palm(x, h, z, 4.7);
    for (let n = 0; n < 3; n++) {
      const u = s * (6 + 7 * n + 2 * cos(i * 4)),
        v = -6 + sin(i * 7 + n) * 2;
      p('rock', [0x107854, 0x1d9765, 0x11684f][(i + n) % 3], u, v, z, 11, 7, 9);
      p('oval', 0x349d58, u + 1, v + 2.7, z, 5, 3, 5);
    }
    if (i % 11 === 2) {
      for (let n = -2; n <= 2; n++)
        p('oval', n % 2 ? 0x8cfff9 : 0x48d8ed, s * 20, h - 11, z + n * 0.61, 1.52, 25, 0.96);
      for (let n = 0; n < 6; n++)
        p('oval', 0xdeffff, s * 20 + sin(n), h + 0.8, z + n * 0.62 - 1.6, 2, 1.6, 1.5);
    }
  }
  p('box', 0x36d1c9, 0, -10, -40, 72, 0.5, 120);
  for (const a of crowns) {
    const { x, y, z, r, id } = a;
    p('log', bark, x, (y - 12) / 2, z, 2.4, y + 11, 2.4);
    for (let i = 0; i < 9; i++) {
      const ang = (i * PI * 2) / 9;
      const u = cos(ang),
        v = sin(ang);
      beam(new V(x, y - 5.7, z), new V(x + u * r * 0.68, y - 1.2, z + v * r * 0.68), 0.66, bark);
      p(
        'oval',
        i % 2 ? 0x15854b : 0x0b693e,
        x + u * r * 0.64,
        y - 1.76,
        z + v * r * 0.64,
        r * 1.2,
        2.84,
        r * 1.2,
      );
      p(
        'oval',
        i % 3 ? fern : lime,
        x + u * r * 0.81,
        y - 0.66,
        z + v * r * 0.81,
        r * 0.97,
        1.17,
        r * 0.62,
        -0.13,
        0,
        -ang,
      );
      const clear = a.links.every((k) => {
        const b = crowns[k];
        return ((b.x - x) * u + (b.z - z) * v) / flat(a, b) < 0.8;
      });
      if (!clear) continue;
      for (let j = -1; j < 2; j++) {
        const cx = x + u * r + j * v * 0.6,
          cz = z + v * r - j * u * 0.6;
        p('oval', j ? 0x18a965 : 0x70d339, cx, y + 0.35, cz, 0.7, 1.7, 0.45, j * 0.51, 0, -ang);
        if (!j) {
          for (let k = 0; k < 5; k++)
            p(
              'oval',
              id % 2 ? fruit : 0xff9f28,
              cx + cos(k * 1.26) * 0.33,
              y + 0.87 + sin(k * 1.26) * 0.33,
              cz + 0.32,
              0.42,
              0.49,
              0.3,
              k,
            );
          p('oval', 0xffdd3e, cx, y + 0.88, cz + 0.51, 0.32);
        }
      }
      if (i % 3 === 0 && v < 0.3) palm(x + u * r, y + 4.4, z + v * r, 2.33);
    }
    p('log', dark, x, y - 0.53, z, r * 2.08, 0.88, r * 2.08);
    p('log', id > 11 ? 0xc2e850 : 0x8ad54a, x, y - 0.12, z, r * 2, 0.24, r * 2);
    for (let j = 0; j < 16; j++) {
      const b = (j * PI) / 8;
      p(
        'oval',
        j % 2 ? 0xa9d73c : 0x70c047,
        x + cos(b) * r * 0.61,
        y + 0.015,
        z + sin(b) * r * 0.61,
        r * 0.74,
        0.045,
        0.58,
        0,
        0,
        -b,
      );
    }
    p('log', 0xb86c36, x, y + 0.012, z, 3.35, 0.09, 3.35);
    p('log', 0xffca69, x, y + 0.069, z, 3.05, 0.05, 3.05);
    for (const k of a.links) {
      const b = crowns[k],
        ang = Math.atan2(b.x - x, b.z - z);
      for (const s of [-1, 1]) {
        const u = x + sin(ang) * (r - 1) + s * 0.24 * cos(ang),
          v = z + cos(ang) * (r - 1) - s * 0.24 * sin(ang);
        p(
          'box',
          isVine(id, k) ? 0xff6623 : 0xfffada,
          u,
          y + 0.086,
          v,
          0.23,
          0.09,
          0.86,
          0,
          0,
          ang - s * 0.76,
        );
      }
    }
  }
  const trellises = [];
  for (const [a, b] of vines) {
    const structure = group(root);
    const { piece: p, beam, bake } = kit(structure);
    const start = crowns[a],
      end = crowns[b];
    const pivot = new V().copy(start).lerp(end, 0.5);
    pivot.y = Math.max(start.y, end.y) + 9;
    for (const s of [-1, 1]) {
      const support = new V(pivot.x + s * 5.3, pivot.y, pivot.z);
      beam(support, new V(support.x, pivot.y - 28, support.z), 0.74, bark);
      beam(support, pivot, 0.56, bark);
      p('oval', dark, support.x, pivot.y + 0.37, support.z, 5.7, 2.6, 4.9);
    }
    beam(pivot, pivot.clone().add(new V(0, -6, 0)), 0.17, 0x437a26);
    p('ring', 0xffb335, pivot.x, pivot.y - 6, pivot.z, 1.43);
    bake();
    trellises.push({ structure, pivot, a, b });
  }
  const temple = crowns[11];
  for (let i = -1; i <= 1; i += 2) {
    const x = temple.x + i * 3.1;
    for (let j = 0; j < 6; j++)
      p('box', j % 2 ? 0x638d76 : 0x84a483, x, temple.y + 0.5 + j, temple.z, 1.72, 0.97, 2);
    p('gem', glow(0xffcf46), x, temple.y + 3.6, temple.z + 1.04, 0.82, 1.6, 0.33);
  }
  p('box', 0x4c7557, temple.x, temple.y + 6, temple.z, 9, 1.15, 2.7);
  p('box', lime, temple.x, temple.y + 6.6, temple.z, 9.3, 0.32, 2.9);
  bake();
  const rope = new T.Mesh(
    new T.CylinderGeometry(0.085, 0.085, 1, 7),
    new T.MeshStandardMaterial({ color: 0xb6df48 }),
  );
  root.add(rope);
  rope.visible = false;
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.56, 18),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.26, color: 0x2d180c }),
  );
  root.add(shadow);
  shadow.rotation.x = -PI / 2;
  return { rope, shadow, trellises };
}

export function createJungle(scene, index, team, rescue) {
  const slots = crowns.slice(1, 11).map((a) => new V().copy(a));
  return expedition(scene, index, team, rescue, {
    kind: 'jungle',
    spawn: top(crowns[0]),
    slots,
    exitPoint: top(crowns[11]),
    sky: 0x97e9f2,
    fog: 0x94e4cc,
    near: 18,
    far: 78,
    build({ root, steps }) {
      const { rope, shadow, trellises } = canopy(root);
      let tree = crowns[0],
        jump = null,
        ready = 0;
      // Find a first hop back to the current number even on a detour.
      function next() {
        const goal = steps() + 1;
        if (tree.id === goal) return tree;
        const queue = [goal],
          seen = new Set(queue);
        for (const i of queue)
          for (const k of crowns[i].links) {
            if (k === tree.id) return crowns[i];
            if (!seen.has(k)) {
              seen.add(k);
              queue.push(k);
            }
          }
      }
      function leap(p, d) {
        let dest = next();
        const length = Math.hypot(d.x, d.z);
        if (length) {
          let best = 0.52;
          for (const i of tree.links) {
            const a = crowns[i];
            const dot = (d.x * (a.x - tree.x) + d.z * (a.z - tree.z)) / (length * flat(tree, a));
            if (dot > best) {
              best = dot;
              dest = a;
            }
          }
        }
        if (dest === tree) return;
        const vine = isVine(tree.id, dest.id);
        const anchor = new V().copy(tree).lerp(dest, 0.5);
        anchor.y = Math.max(dest.y, tree.y) + 9;
        jump = {
          from: p.clone(),
          to: top(dest),
          dest,
          vine,
          anchor,
          time: 0,
          duration: vine ? 1.73 : 1.04,
        };
      }
      function recover(p) {
        tree = crowns[steps()];
        jump = null;
        ready = 0;
        p.copy(top(tree));
        rope.visible = false;
      }
      return {
        get airborne() {
          return !!jump;
        },
        guide() {
          if (jump) return '';
          if (next() === tree) return t('jungleWalk');
          return t(isVine(tree.id, next().id) ? 'jungleVine' : 'jungleJump');
        },
        target: () => top(next()),
        recover,
        move(p, d, pressed, dt, hold) {
          ready -= dt;
          if (!jump && (pressed || (hold && ready <= 0))) leap(p, d);
          if (jump) {
            jump.time += dt;
            const { from, to, dest, anchor, vine } = jump,
              u = Math.min(1, jump.time / jump.duration);
            const f = vine ? (1 - cos(u * PI)) * 0.5 : u;
            p.lerpVectors(from, to, f);
            p.y += sin(PI * u) * (vine ? 1.2 + 2.25 * cos(u * PI) ** 2 : 3.35);
            if (vine) {
              const axis = anchor.clone().sub(p);
              rope.visible = true;
              rope.position.lerpVectors(anchor, p, 0.5);
              rope.scale.y = axis.length();
              rope.quaternion.setFromUnitVectors(new V(0, 1, 0), axis.normalize());
            }
            if (u < 1) return false;
            tree = dest;
            jump = null;
            ready = 0.43;
            rope.visible = false;
          } else {
            p.x += d.x;
            p.z += d.z;
            const r = flat(tree, p);
            if (r > tree.r - 0.35) {
              const f = (tree.r - 0.35) / r;
              p.x = tree.x + (p.x - tree.x) * f;
              p.z = tree.z + (p.z - tree.z) * f;
            }
          }
          return true;
        },
        tick(p) {
          // Cut away overhead supports between the camera and the next crown.
          for (const { structure, pivot, a, b } of trellises) {
            const swinging =
              jump?.vine && (jump.dest.id === a || jump.dest.id === b) && (tree.id === a || tree.id === b);
            structure.visible = !swinging && pivot.z < p.z + 0.7;
          }
          shadow.visible = !jump;
          shadow.position.set(p.x, tree.y + 0.14, p.z);
        },
        frame(camera, p, zoom) {
          camera.position.set(p.x, p.y + 9.7 * zoom, p.z + 9.3 * zoom);
          camera.lookAt(p.x, p.y - 0.5, p.z - 3.6);
        },
      };
    },
  });
}
