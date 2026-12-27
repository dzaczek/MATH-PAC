import * as T from 'three';
import { blocks } from './blocks.js';
const { PI, cos, sin, hypot } = Math;

// The last stretch crosses a skating rink. Snowballs give a soft bounce on contact.
// A well-timed jump lets the player catch the three suspended snowflakes instead.
export function skatingPark(root) {
  const b = blocks(root);
  const gold = 0xffbd36,
    berry = 0xee3950,
    ice = 0x8feaff,
    blue = 0x216db6,
    cream = 0xfffff4;
  const ball = new T.SphereGeometry(1, 14, 10);
  const colors = new Map();
  function oval(parent, x, y, z, w, h, d, c) {
    if (!colors.has(c)) colors.set(c, new T.MeshStandardMaterial({ color: c }));
    const m = new T.Mesh(ball, colors.get(c));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  const skaters = [0, 1, 2].map((k) => {
    const g = new T.Group();
    root.add(g);
    const navy = 0x162954;
    oval(g, 0, 0.62, 0, 0.47, 0.65, 0.44, navy);
    oval(g, 0, 1.1, 0, 0.48, 0.46, 0.44, navy);
    oval(g, 0, 0.59, 0.22, 0.38, 0.53, 0.27, cream);
    for (const s of [-1, 1]) {
      oval(g, 0.42 * s, 0.68, 0, 0.13, 0.36, 0.19, navy).rotation.z = s * 0.87;
      oval(g, 0.17 * s, 1.16, 0.33, 0.16, 0.17, 0.1, cream);
      oval(g, 0.16 * s, 1.16, 0.41, 0.074, 0.09, 0.072, 0x132344);
      oval(g, 0.19 * s, 0.125, 0.11, 0.15, 0.1, 0.27, gold);
    }
    oval(g, 0, 1, 0.48, 0.14, 0.08, 0.14, gold);
    oval(g, 0, 0.86, 0, 0.53, 0.09, 0.48, [berry, gold, 0x24dabc][k]);
    return g;
  });
  const prizes = [];
  const snowballs = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * PI;
      const x = cos(a) * 10,
        z = s * sin(a) * 7;
      if (Math.abs(x) < 2.7 || Math.abs(z) < 2.25) continue;
      b.part(x, 0.08, z, 0.9, 0.13, 0.41, i % 4 < 2 ? cream : blue).rotation.y = -a * s;
    }
  }
  for (const [i, x] of [16, 11, 6].entries()) {
    const hoop = new T.Group();
    hoop.position.set(x, 2.52, 0);
    root.add(hoop);
    const badge = blocks(hoop);
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 3;
      badge.part(0.33 * cos(a), 0.33 * sin(a), 0, 0.8, 0.13, 0.15, gold).rotation.z = a;
      for (const s of [-1, 1])
        badge.part(
          0.48 * cos(a) - 0.11 * s * sin(a),
          0.48 * sin(a) + 0.11 * s * cos(a),
          0,
          0.31,
          0.095,
          0.15,
          gold,
        ).rotation.z = a + s * 0.78;
    }
    badge.finish();
    oval(hoop, 0, 0, 0, 0.25, 0.25, 0.25, cream);
    prizes.push(hoop);
    const snow = oval(root, x, 0.63, 0, 0.69, 0.69, 0.69, cream);
    for (const s of [-1, 1]) {
      b.part(x, 0.15, 3.8 * s, 2.1, 0.3, 1.6, blue);
      b.part(x, 0.33, 3.8 * s, 1.78, 0.1, 1.3, ice);
      b.part(x, 0.87, 4.2 * s, 0.19, 1.4, 0.2, blue);
      b.part(x + 0.39, 1.36, 4.2 * s, 0.83, 0.44, 0.11, i % 2 ? berry : gold);
    }
    snowballs.push(snow);
  }
  b.finish();
  let collected = 0;
  return {
    tick(t) {
      skaters.forEach((g, i) => {
        const a = t * 0.66 + (2 * PI * i) / 3;
        g.position.set(6.7 * cos(a), 0.05 + 0.03 * sin(a * 12), 4.8 * sin(a));
        g.rotation.y = -a;
        g.rotation.z = 0.21 * sin(a * 5);
      });
      snowballs.forEach((m, k) => {
        m.position.z = 3.23 * sin(1.65 * t + 2.09 * k);
        m.rotation.x = m.position.z / 0.69;
        prizes[k].rotation.y = 0.43 * sin(t + k);
        prizes[k].rotation.z = 0.73 * t;
      });
    },
    play(p, burst) {
      for (const m of prizes)
        if (m.visible && m.position.distanceTo(p) < 1.17) {
          m.visible = false;
          collected++;
          burst(p);
        }
      return p.y < 1.17 && snowballs.some((m) => hypot(m.position.x - p.x, m.position.z - p.z) < 1.01);
    },
    get collected() {
      return collected;
    },
  };
}
