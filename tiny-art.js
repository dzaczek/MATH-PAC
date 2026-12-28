import { BoxGeometry, Shape, ExtrudeGeometry, Vector3 } from 'three';
import { kit, glow, group } from './expedition.js';

export const ink = 0x34214f,
  honey = 0xffac29,
  milk = 0xffefd0,
  coral = 0xea4264,
  mint = 0x22b4a1,
  grape = 0x7244bd,
  aqua = 0x4bddf6;
const { PI, sin, cos } = Math;

// Normalized shapes stay instanced, even across differently sized cushions.
function cushion() {
  const g = new BoxGeometry(1, 1, 1, 6, 6, 6);
  const { position, normal } = g.attributes;
  const v = new Vector3(),
    c = new Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    for (const axis of ['x', 'y', 'z']) {
      const x = v[axis];
      v[axis] = Math.sign(x) * [0, 0.34, 0.405, 0.5][Math.round(Math.abs(x) * 6)];
    }
    c.copy(v).clampScalar(-0.34, 0.34);
    v.sub(c).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
    c.addScaledVector(v, 0.16);
    position.setXYZ(i, c.x, c.y, c.z);
  }
  return g;
}
function star() {
  const s = new Shape();
  for (let i = 0; i < 10; i++) {
    const a = (PI * i) / 5,
      r = i % 2 ? 0.26 : 0.5;
    if (i) s.lineTo(sin(a) * r, cos(a) * r);
    else s.moveTo(0, r);
  }
  s.closePath();
  return new ExtrudeGeometry(s, {
    depth: 0.8,
    bevelSegments: 1,
    bevelSize: 0.034,
    bevelThickness: 0.1,
  }).translate(0, 0, -0.4);
}
export const toys = (node, cell) => kit(node, cell, { soft: cushion, star });

export function teddy(k, x, y, z, size) {
  const ginger = 0xc57132,
    toffee = 0xe3964d,
    blush = 0xff9380;
  const oval = (color, u, v, w, a, b = a, d = a) =>
    k.piece('oval', color, x + u * size, y + v * size, z + w * size, a * size, b * size, d * size);
  oval(ginger, 0, 0.37, 0, 0.64, 0.65, 0.52);
  oval(milk, 0, 0.34, 0.22, 0.38, 0.4, 0.14);
  oval(toffee, 0, 0.779, 0.02, 0.78, 0.67, 0.61);
  for (const side of [-1, 1]) {
    oval(ginger, side * 0.305, 1.016, 0.03, 0.27, 0.27, 0.16);
    oval(blush, side * 0.305, 1.016, 0.114, 0.166, 0.166, 0.049);
    oval(ink, side * 0.14, 0.816, 0.301, 0.056, 0.075, 0.045);
    oval(0xffffff, side * 0.14 - 0.007, 0.828, 0.322, 0.017);
    oval(blush, side * 0.218, 0.741, 0.271, 0.096, 0.047, 0.03);
    oval(toffee, side * 0.31, 0.395, 0.06, 0.22, 0.384, 0.232).rotation.z = side * 0.51;
    oval(toffee, side * 0.249, 0.17, 0.23, 0.29, 0.327, 0.31);
    oval(milk, side * 0.249, 0.163, 0.377, 0.16, 0.17, 0.043);
    oval(coral, side * 0.083, 0.529, 0.247, 0.19, 0.124, 0.11).rotation.z = side * 0.36;
  }
  oval(milk, 0, 0.706, 0.283, 0.295, 0.206, 0.153);
  oval(ink, 0, 0.739, 0.362, 0.101, 0.063, 0.034);
  oval(honey, 0, 0.527, 0.323, 0.078);
}

export function wings(root) {
  const pair = [-1, 1].map((s) => {
    const node = group(root),
      k = toys(node);
    for (const j of [0, 1]) {
      const a = s * (j ? 0.47 : -0.7),
        x = s * (j ? 0.79 : 1.04),
        y = j ? -0.15 : 0.58;
      k.piece('oval', grape, x, y, 0, j ? 1.13 : 1.35, j ? 1.6 : 2.44, 0.28, a);
      k.piece('oval', glow(j ? 0xff94ce : 0x7efbf9), x, y, 0.13, j ? 0.85 : 1.08, j ? 1.32 : 2.11, 0.16, a);
      k.piece('star', milk, x, y + 0.03, 0.225, 0.61, 0.61, 0.06);
    }
    k.bake();
    return node;
  });
  return (p, on, time) =>
    pair.forEach((node, i) => {
      node.visible = on;
      node.position.copy(p);
      node.position.z -= 0.29;
      node.rotation.y = (i ? 1 : -1) * (0.37 + 0.54 * sin(time * 13));
    });
}
