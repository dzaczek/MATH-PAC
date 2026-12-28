import * as T from 'three';
import { t } from './i18n.js';
import { expedition, V, group, kit, glow } from './expedition.js';

const { sin, cos, PI } = Math;
const { clamp, damp } = T.MathUtils;
const colors = [0xff4c67, 0xff9638, 0xffd24b, 0x52e793, 0x36cdf9, 0x9a75ff];
function skyway(root, slots) {
  const { piece: p, bake } = kit(root);
  const clouds = [0xf2fcff, 0xd3edff, 0xe5efff];
  function cloud(x, y, z, r) {
    p('oval', 0xbadcf7, x, y, z, 2.7 * r, 0.68 * r, 1.52 * r);
    for (let i = -2; i <= 2; i++) {
      const s = (1.51 - 0.22 * Math.abs(i) + 0.15 * sin(z + i)) * r;
      p(
        'oval',
        clouds[(i + 3) % 3],
        x + i * r * 0.46,
        y + s * 0.29,
        z + cos(i * 4) * r * 0.23,
        s,
        s * 0.86,
        s,
      );
    }
  }
  for (let i = 0; i < 42; i++) {
    const z = 9 - i * 9;
    for (const s of [-1, 1]) {
      cloud(s * (30 + 5 * cos(i * 4 + s)), 10 + 7 * sin(i * 3 + s), z, 4 + 1.5 * cos(z));
      cloud(s * (9 + 6 * sin(i)), -5 + cos(i * 4), z, 8);
      cloud(s * (41 + 11 * sin(i * 7)), 19 + 8 * cos(i * 2), z, 10);
    }
    cloud(3 * cos(i), -11, z, 8);
    if (i % 4 === 0) {
      const x = (i % 8 ? -1 : 1) * 27;
      p('cone', 0x708dca, x, -2, z, 19, 32, 18);
      p('cone', 0xfbfaff, x, 10, z, 5, 8, 4.8);
    }
  }
  const rings = slots.map((a, i) => {
    const g = group(root, a.x, a.y, a.z),
      r = kit(g);
    r.piece('ring', 0xff9a22, 0, 0, 0, 5.3);
    r.piece('ring', glow(0xfff296), 0, 0, 0.1, 5);
    for (let j = 0; j < 12; j++) {
      const b = (j * PI) / 6;
      r.piece(
        'gem',
        j % 3 ? glow(0xfff8cc) : 0xf85263,
        cos(b) * 2.65,
        sin(b) * 2.65,
        0.24,
        0.25,
        0.43,
        0.24,
        b - PI / 2,
      );
    }
    for (const s of [-1, 1])
      for (let n = 0; n < 3; n++)
        r.piece(
          'oval',
          n % 2 ? 0xa9f4ff : 0xffffff,
          s * (3.28 - n * 0.15),
          0.53 - n * 0.44,
          0,
          1.99 - n * 0.32,
          0.55,
          0.44,
          0.49 * s,
        );
    r.bake();
    if (i % 3 === 1) {
      for (const [k, c] of colors.entries()) {
        const rad = 15 - k * 0.59;
        for (let j = 0; j < 36; j++) {
          const b = (j * PI) / 35;
          p('log', glow(c), a.x + rad * cos(b), a.y - 8 + rad * sin(b), a.z - 2, 0.66, 1.42, 0.66, b);
        }
      }
    }
    return g;
  });
  const craft = [];
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? -1 : 1;
    const g = group(root, s * (13 + (i % 3)), 14 + 4 * sin(3 * i), -22 - 52 * i),
      k = kit(g);
    const color = colors[i];
    g.rotation.y = s * 0.48;
    k.piece('oval', 0xfff2c6, 0, 0, 0, 10, 4, 4);
    for (let j = -2; j <= 2; j++) {
      const d = 4.05 * Math.sqrt(1 - (j * 0.32) ** 2);
      k.piece('log', color, j * 1.6, 0, 0, d, 0.61, d, PI / 2);
    }
    k.piece('box', 0x914127, 0, -2.36, 0, 4, 0.93, 1.47);
    k.piece('box', 0xffab29, 0, -1.98, 0, 4.27, 0.23, 1.63);
    for (let j = -1; j < 2; j++) k.piece('oval', glow(0xa6faff), j * 1.18, -2.37, 0.74, 0.54, 0.53, 0.14);
    k.piece('box', color, -4.32, 0.82, 0, 1.43, 3.8, 0.29, 0.28);
    k.bake();
    craft.push([g, g.position.y]);
  }
  const wings = [-1, 1].map((s) => {
    const g = group(root),
      w = kit(g);
    w.piece('oval', 0x1472b2, s * 0.8, 0.02, 0, 1.98, 0.54, 0.38, s * 0.24);
    for (let i = 0; i < 6; i++) {
      const x = s * (1.46 - i * 0.15),
        y = 0.62 - i * 0.196;
      w.piece(
        'oval',
        i % 2 ? 0xfefbff : 0x9cffff,
        x,
        y,
        0.12,
        2.18 - i * 0.16,
        0.42,
        0.29,
        s * (0.52 - i * 0.13),
      );
      w.piece(
        'oval',
        i % 2 ? 0x417aed : 0x0dc4dd,
        x * 1.42,
        y + 0.31 - i * 0.07,
        0.11,
        0.73,
        0.32,
        0.28,
        s * (0.52 - i * 0.13),
      );
    }
    w.piece('oval', 0xffad25, s * 0.44, 0, 0.27, 0.39, 0.61, 0.32);
    w.bake();
    return g;
  });
  const feathers = Array.from({ length: 48 }, () => new T.Object3D());
  const trail = new T.InstancedMesh(
    new T.OctahedronGeometry(0.11),
    new T.MeshBasicMaterial({ color: 0xfff8b8 }),
    feathers.length,
  );
  trail.frustumCulled = false;
  root.add(trail);
  bake();
  return {
    rings,
    tick(p, time, bank, fast) {
      craft.forEach(([g, h], i) => {
        g.position.y = h + 0.82 * sin(time * 0.8 + i);
        g.rotation.z = 0.05 * sin(time + i);
      });
      wings.forEach((g, i) => {
        const s = i ? 1 : -1;
        g.position.copy(p);
        g.position.x += s * 0.26;
        g.position.z += 0.25;
        g.rotation.z = bank + s * (0.25 * sin(time * (fast ? 11 : 6)) + 0.09);
      });
      feathers.forEach((f, i) => {
        const u = (time * 1.3 + i / 24) % 1;
        f.position.set(
          p.x + (i % 2 ? 1 : -1) * (2.06 + 0.31 * sin(i) + u * 0.3),
          p.y + 0.6 + sin(i * 7) * 0.29 - u,
          p.z + 0.5 + u * (fast ? 7 : 4),
        );
        f.scale.setScalar(1 - u);
        f.updateMatrix();
        trail.setMatrixAt(i, f.matrix);
      });
      trail.instanceMatrix.needsUpdate = true;
    },
  };
}

export function createCloudFlight(scene, index, team, rescue) {
  const slots = [
    [0, 12],
    [7, 16],
    [11, 10],
    [1, 6],
    [-9, 12],
    [-4, 19],
    [8, 15],
    [4, 7],
    [-8, 10],
    [0, 16],
  ].map(([x, y], i) => Object.assign(new V(x, y, -14 - i * 28), { flying: true }));
  return expedition(scene, index, team, rescue, {
    kind: 'cloud',
    spawn: new V(0, 12, 0),
    slots,
    exitPoint: new V(0, 16, -289),
    sky: 0x239af3,
    fog: 0xc2edff,
    near: 23,
    far: 115,
    build({ root, spawn, goal, steps }) {
      const art = skyway(root, slots);
      let bank = 0,
        fast = false,
        moving = false,
        hover = false,
        held = false;
      function recover(p) {
        p.copy(slots[steps() - 1] ?? spawn);
        bank = 0;
        moving = hover = fast = held = false;
      }
      return {
        get airborne() {
          return true;
        },
        get actionPrompt() {
          return !moving || hover ? 'wings' : null;
        },
        get actionLabel() {
          return t(!moving || hover ? 'cloudGo' : 'cloudHover');
        },
        interact() {
          hover = moving && !hover;
          moving = true;
        },
        launch() {
          moving = true;
        },
        guide() {
          if (!moving) return t('cloudStart');
          if (hover) return t('cloudPaused');
          return held ? t('cloudAlign') : t('cloudGuide');
        },
        recover,
        move(p, d, jump, dt, hold) {
          if (d.x || d.z || jump || hold) moving = true;
          const aim = goal();
          const lateral = d.x / Math.max(0.001, dt * 7.5);
          bank = damp(bank, -0.32 * lateral, 6, dt);
          fast = hold && !hover;
          p.x = clamp(p.x + 1.3 * d.x, -15, 15);
          p.y = clamp(p.y - 1.23 * d.z, 3, 22);
          const error = Math.hypot(aim.x - p.x, aim.y - p.y);
          // Stop in front of a missed hoop, keeping the aperture visible. The
          // final approach gently centres the pilot even on a touch screen.
          const stop = error > 2.66 ? Math.min(p.z, aim.z + 5) : aim.z;
          if (moving && !hover) p.z = Math.max(stop, p.z - dt * (fast ? 16 : 8));
          held = p.z === stop && error > 2.66;
          if (p.z - aim.z < 5.1 && error <= 2.66) {
            p.x = damp(p.x, aim.x, 12, dt);
            p.y = damp(p.y, aim.y, 12, dt);
          }
          return true;
        },
        advance(n) {
          art.rings[n - 1].visible = false;
          held = false;
        },
        tick(p, time) {
          art.tick(p, time, bank, fast);
        },
        frame(camera, p, zoom) {
          const aim = goal();
          const lead = clamp((aim.x - p.x) * 0.33, -4, 4);
          const rise = clamp((aim.y - p.y) * 0.32, -3, 3);
          const close = 1 - T.MathUtils.smoothstep(p.z - aim.z, 5, 15);
          const widen = close * Math.min(11, Math.hypot(p.x - aim.x, p.y - aim.y) * 0.55);
          camera.position.set(p.x - bank * 2, p.y + 2.35 * zoom, p.z + (7.6 + widen) * zoom);
          camera.lookAt(p.x + lead, p.y + 0.58 + rise, p.z - 10 + close * 4);
          camera.rotateZ(bank * 0.17);
        },
      };
    },
  });
}
