import * as T from 'three';
import { blocks } from './blocks.js';

const { PI, sin, cos } = Math;
const coral = 0xf24440,
  amber = 0xffac20,
  cream = 0xffefb5,
  teal = 0x12858e,
  wood = 0x80382a;
const ball = new T.SphereGeometry(1, 16, 10);

function sphere(group, x, y, z, w, h, d, color) {
  const item = new T.Mesh(ball, new T.MeshStandardMaterial({ color }));
  item.position.set(x, y, z);
  item.scale.set(w, h, d);
  group.add(item);
  return item;
}

export function landmarks(root, routes, exit) {
  function group(p) {
    const g = new T.Group();
    root.add(g);
    if (p) g.position.copy(p);
    return g;
  }
  function round(parent, x, y, z, top, bottom, height, color) {
    const cylinder = new T.Mesh(
      new T.CylinderGeometry(top, bottom, height, 20),
      new T.MeshStandardMaterial({ color }),
    );
    cylinder.position.set(x, y, z);
    parent.add(cylinder);
    return cylinder;
  }
  // The working windmill above the first bridge.
  const tower = group();
  tower.position.set(-5.3, 1, -5);
  tower.rotation.y = 0.25;
  const { part, finish } = blocks(tower);
  round(tower, 0, 1.76, 0, 0.92, 1.24, 3.54, cream);
  for (const [h, r, tint] of [
    [0.23, 1.26, teal],
    [2.2, 1.1, amber],
    [3.32, 1.21, wood],
  ])
    round(tower, 0, h, 0, r, r, 0.18, tint);
  round(tower, 0, 4.23, 0, 0.08, 1.47, 1.84, coral);
  sphere(tower, 0, 5.25, 0, 0.2, 0.26, 0.2, amber);
  for (const s of [-1, 1]) {
    part(0.66 * s, 1.62, 0.92, 0.35, 0.55, 0.16, teal).rotation.y = s * 0.52;
    part(0.66 * s, 1.62, 1, 0.22, 0.38, 0.16, 0x263552).rotation.y = s * 0.52;
  }
  part(0, 0.61, 1.2, 0.82, 1.28, 0.13, wood);
  part(0, 0.59, 1.29, 0.62, 1.21, 0.06, teal);
  finish();
  const mill = new T.Group();
  tower.add(mill);
  mill.position.set(0, 3.05, 1.47);
  for (let k = 0; k < 4; k++) {
    const blade = new T.Group();
    mill.add(blade);
    blade.rotation.z = (k * PI) / 2;
    const b = blocks(blade);
    b.part(0, 1.23, 0, 0.105, 2.52, 0.11, wood);
    for (let i = 0; i < 6; i++)
      b.part(0.18, 0.88 + i * 0.295, 0, 0.42 + 0.04 * i, 0.3, 0.087, i === 5 ? coral : cream);
    b.part(0.45, 1.62, 0.06, 0.062, 1.8, 0.05, amber).rotation.z = -0.065;
    b.finish();
  }
  sphere(mill, 0, 0, 0.1, 0.33, 0.33, 0.19, coral);
  sphere(mill, 0, 0, 0.25, 0.19, 0.19, 0.14, amber);
  const spring = group(routes[2].start);
  round(spring, 0, 0.18, 0, 0.34, 0.51, 0.45, cream);
  const cap = sphere(spring, 0, 0.48, 0, 1.17, 0.54, 1.17, coral);
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4;
    sphere(cap, 0.78 * cos(a), 0.605, 0.78 * sin(a), 0.15, 0.095, 0.15, 0xfffcde);
  }
  sphere(cap, 0, 0.985, 0, 0.32, 0.067, 0.32, cream);
  const boat = group(routes[4].start);
  round(boat, 0, -0.23, 0, 1.24, 0.84, 0.48, teal);
  round(boat, 0, 0, 0, 1.28, 1.28, 0.12, amber);
  for (const s of [-1, 1]) {
    round(boat, s * 1.07, 1.49, 0, 0.054, 0.054, 3.05, wood);
    sphere(boat, s * 1.07, 0.15, 0, 0.15, 0.23, 0.15, cream);
  }
  sphere(boat, 0, 4.31, 0, 1.91, 2.04, 1.91, amber);
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4;
    sphere(boat, 1.04 * cos(a), 4.3, 1.04 * sin(a), 0.98, 2.02, 0.98, j % 2 ? teal : cream);
  }
  round(boat, 0, 2.57, 0, 1.16, 0.85, 0.39, coral);
  const gate = group(exit);
  gate.position.y += 1.34;
  gate.rotation.y = 0.23;
  const ring = new T.Mesh(
    new T.TorusGeometry(2, 0.19, 12, 48),
    new T.MeshStandardMaterial({ color: amber, emissive: 0x9b4400 }),
  );
  gate.add(ring);
  const disc = new T.Mesh(
    new T.CircleGeometry(1.86, 48),
    new T.MeshBasicMaterial({ color: 0x754dff, transparent: true, opacity: 0.85, side: T.DoubleSide }),
  );
  gate.add(disc);
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8;
    sphere(gate, 2 * cos(a), 2 * sin(a), 0.14, 0.11, 0.11, 0.11, 0xffffda);
  }
  const shade = new T.Mesh(
    new T.CircleGeometry(0.54, 20),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.24, color: 0x542345, depthWrite: false }),
  );
  shade.rotation.x = -PI / 2;
  root.add(shade);
  gate.visible = false;
  return {
    boat,
    gate,
    shade,
    tick(time) {
      mill.rotation.z = time * 0.74 + 0.3;
      spring.scale.y = 1 + 0.09 * sin(time * 4);
      gate.rotation.z = time * 0.64;
      disc.material.opacity = 0.76 + 0.13 * sin(time * 4);
    },
  };
}
