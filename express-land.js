import * as T from 'three';
import { blocks } from './blocks.js';
import { forward } from './express-route.js';

const { sin, cos, PI } = Math;
const V = T.Vector3;
const iron = 0x203958,
  cream = 0xffefbf,
  gold = 0xffb52c;
const hues = [0x239be1, 0xfd8c3d, 0x11ac7b, 0xb278eb];
const palette = {
  meadow: [0x88ce50, 0x905837, 0x278762],
  peaks: [0xe2f8ff, 0x61789e, 0x258789],
  reef: [0xffdc83, 0xc17b4b, 0x169d87],
  gorge: [0xf6a44c, 0xa04831, 0x3c9b5b],
  jungle: [0x6cc445, 0x595c40, 0x11855a],
};

function builder(root) {
  const boxes = blocks(root);
  const batches = new Map();
  function shape(type, p, w, h, d, color, angle = 0) {
    if (!batches.has(type)) batches.set(type, []);
    const matrix = new T.Matrix4().makeRotationY(angle);
    matrix.scale(new V(w, h, d)).setPosition(p);
    batches.get(type).push([matrix, color]);
  }
  function finish() {
    boxes.finish();
    for (const [type, items] of batches) {
      const geo =
        type === 'cone'
          ? new T.ConeGeometry(1, 1, 8)
          : type === 'disc'
            ? new T.CylinderGeometry(1, 0.86, 1, 24)
            : new T.DodecahedronGeometry(1);
      const mesh = new T.InstancedMesh(
        geo,
        new T.MeshStandardMaterial({ flatShading: true }),
        items.length,
      );
      const tint = new T.Color();
      items.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, tint.set(c));
      });
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }
  return { part: boxes.part, shape, finish };
}
function axes(origin, v) {
  const across = new V(-v.z, 0, v.x).normalize();
  const yaw = Math.atan2(-v.x, -v.z);
  function offset(x, h, z = 0) {
    const p = origin.clone().addScaledVector(across, x).addScaledVector(v, z);
    p.y += h;
    return p;
  }
  return { offset, yaw };
}

function pine(b, p, h, color, snow = false) {
  b.part(p.x, p.y + h * 0.22, p.z, 0.35, h * 0.6, 0.35, 0x824728);
  for (let i = 0; i < 3; i++) {
    const at = p.clone();
    at.y += h * (0.48 + i * 0.21);
    const r = h * (0.37 - 0.064 * i);
    b.shape('cone', at, r, h * 0.62, r, snow && i === 2 ? 0xf9fcff : color);
  }
}

// The next fork sits on its own island, oriented along the arriving track.
export function stationScene(root, station, biome, index) {
  const b = builder(root);
  const { offset, yaw } = axes(station.position, forward(station.yaw));
  const [grass, rock, leaf] = palette[biome];
  b.shape('disc', offset(0, -5), 20, 9, 20, rock);
  b.shape('disc', offset(0, -0.8), 20.4, 1.15, 20.4, grass);
  function box(x, y, z, w, h, d, c) {
    const p = offset(x, y, z);
    return (b.part(p.x, p.y, p.z, w, h, d, c).rotation.y = yaw);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const p = offset(s * (12.5 + 3 * sin(i * 7)), -0.22, i * 1.35 - 9);
      if (2 < i && i < 7) continue;
      if (biome === 'reef' || biome === 'jungle') {
        const h = 3 + sin(i + index);
        b.part(p.x, p.y + h / 2, p.z, 0.45, h, 0.45, 0x975638);
        for (let j = 0; j < 5; j++) {
          const a = j * 1.257;
          b.shape(
            'rock',
            p.clone().add(new V(cos(a), h, sin(a))),
            1.8,
            0.43,
            0.65,
            j % 2 ? leaf : 0x50c767,
            -a,
          );
        }
      } else pine(b, p, 3.8 + 1.6 * cos(i * 8 + index), leaf, biome === 'peaks');
    }
    for (let i = 0; i < 44; i++) {
      const z = sin(i * 4.4) * 10;
      const p = offset(s * (2.5 + Math.abs(z) * 0.66 + 6 * (0.5 + 0.5 * cos(i * 7))), -0.12, z);
      b.shape('rock', p, 0.24, 0.22, 0.21, [cream, 0xff675e, 0xffbd30][i % 3]);
    }
    // Station platforms, low striped canopies and paired signal lamps.
    box(s * 4.7, 0.04, -1, 4.6, 0.57, 9, 0x95623c);
    box(s * 2.56, 0.36, -1, 0.27, 0.12, 8.94, gold);
    for (const z of [-4, 1.9]) {
      box(s * 5, 1.6, z, 0.26, 2.7, 0.28, iron);
      box(s * 5, 2.75, z, 3.55, 0.18, 0.3, cream);
      box(s * 5, 2.3, z, 0.5, 0.5, 0.54, gold);
    }
    for (let i = 0; i < 9; i++) {
      box(s * 5.2, 3.05, i - 5, 4.22, 0.31, 1, i % 2 ? cream : index % 2 ? 0x127c9b : 0xe64b39);
      box(s * 3.2, 2.85, i - 5, 0.2, 0.3, 1, i % 2 ? cream : index % 2 ? 0x127c9b : 0xe64b39);
    }
    // Distant spires rise above the low cloud layer on both sides.
    for (let i = 0; i < 6; i++) {
      const h = 10 + 5 * cos(17 * i + index);
      const x = s * (25 + 3 * sin(i)),
        z = -19 + 5 * i;
      b.shape('cone', offset(x, h / 2 - 7, z), 6, h + 9, 6, rock);
      b.shape('cone', offset(x, h * 0.85 - 2.35, z), 2, 3 + h * 0.3, 2, biome === 'peaks' ? cream : grass);
    }
  }
  if (index === 0) {
    for (let i = 0; i < 30; i++) box(0, 0, -0.7 * i, 2.28, 0.17, 0.27, 0x90472b);
    for (const s of [-1, 1]) box(s * 0.69, 0.13, -10.25, 0.13, 0.14, 21, 0xc6e6ff);
  }
  b.finish();
}

function trackBed(b, line, k) {
  const { part } = b;
  const count = Math.ceil(line.size * 1.42);
  for (let i = 0; i < count; i++) {
    const d = ((i + 0.5) * line.size) / count;
    if (k && d < 4) continue;
    const a = line.at(d - 0.5),
      end = line.at(d + 0.5);
    const v = end.sub(a);
    const length = ((line.size / count) * v.length()) / Math.min(1, d + 0.5, line.size - d + 0.5);
    v.normalize();
    const p = line.at(d);
    const { offset, yaw } = axes(p, v);
    function plank(x, y, w, h, depth, tint) {
      const m = offset(x, y - 0.005 * k);
      part(m.x, m.y, m.z, w, h, depth, tint).rotation.set(Math.asin(v.y), yaw, 0, 'YXZ');
    }
    plank(0, -0.27, 2.38, 0.47, length + 0.09, iron);
    plank(0, 0.01, 2.21, 0.11, 0.32, 0xad6d43);
    for (const s of [-1, 1]) {
      plank(s * 0.69, 0.128, 0.13, 0.13, length + 0.105, 0xe2edf8);
      if (d > 11) plank(s * 1.12, 0.04, 0.16, 0.13, length + 0.12, hues[k]);
      if (d > 16 && d < line.size - 18) {
        if (i % 3 === 0) plank(s * 1.14, 0.42, 0.13, 0.86, 0.14, iron);
        plank(s * 1.14, 0.84, 0.12, 0.12, length + 0.11, cream);
      }
    }
    if (i % 8 === 0 && d > 15 && d < line.size - 14) {
      part(p.x, p.y - 8, p.z, 1.6, 15.2, 1.6, 0x50607a);
      plank(0, -0.68, 2.76, 0.49, 1.8, iron);
    }
  }
}

// A frame follows the grade of the rails. The camera travels inside the arch.
function arch(b, line, d, r, thickness, color, trim) {
  const { offset, yaw } = axes(line.at(d), line.tangent(d));
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = (PI * (i + 0.5)) / n;
    const p = offset(cos(a) * r, 1.45 + sin(a) * r);
    b.part(
      p.x,
      p.y,
      p.z,
      2 * r * sin(PI / (2 * n)) + 0.09,
      thickness,
      0.65,
      i % 2 ? color : trim,
    ).rotation.set(0, yaw, a + PI / 2, 'YXZ');
  }
  for (const s of [-1, 1]) {
    const p = offset(s * r, 0.5);
    b.part(p.x, p.y, p.z, thickness, 2, 0.66, color).rotation.y = yaw;
  }
}

function tunnel(root, b, line, marine) {
  const points = [],
    indices = [];
  const sides = 24;
  for (let i = 0; i <= 32; i++) {
    const d = 30 + i;
    const { offset } = axes(line.at(d), line.tangent(d));
    for (let j = 0; j <= sides; j++) {
      const a = (PI * j) / sides;
      const p = offset(6.7 * cos(a), 1.45 + 6.7 * sin(a));
      if (!j || j === sides) p.y -= 2.2;
      points.push(...p.toArray());
      if (i && j) {
        const k = i * (sides + 1) + j;
        indices.push(k - 1, k - sides - 2, k, k, k - sides - 2, k - sides - 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  const tube = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      color: marine ? 0x00bcd9 : 0x283453,
      transparent: marine,
      opacity: marine ? 0.18 : 1,
      depthWrite: !marine,
    }),
  );
  root.add(tube);
  for (let d = 30; d <= 62; d += 4) {
    arch(
      b,
      line,
      d,
      6.65,
      d === 30 || d === 62 ? 1.06 : 0.45,
      marine ? 0x008ea4 : 0x626e92,
      marine ? 0x70ffea : 0x8c93b8,
    );
    const { offset, yaw } = axes(line.at(d), line.tangent(d));
    for (const s of [-1, 1]) {
      const p = offset(5.5 * s, 3.9);
      b.part(p.x, p.y, p.z, 0.45, 0.82, 0.39, marine ? 0x91ffff : 0xffdd59).rotation.y = yaw;
    }
  }
  const { offset, yaw } = axes(line.at(46), line.tangent(46));
  // The floor follows the grade even where a long descent flattens out.
  for (let d = 30.5; d < 62; d++) {
    const v = line.tangent(d);
    const frame = axes(line.at(d), v);
    const base = frame.offset(0, -0.74);
    b.part(base.x, base.y, base.z, 13.8, 0.52, 1.14, marine ? 0x218fa2 : 0x49506e).rotation.set(
      Math.asin(v.y),
      frame.yaw,
      0,
      'YXZ',
    );
    for (const s of [-1, 1]) {
      const light = frame.offset(s * 2.7, -0.38);
      b.part(light.x, light.y, light.z, 0.19, 0.19, 1.12, marine ? 0x6bfff1 : 0xffca52).rotation.set(
        Math.asin(v.y),
        frame.yaw,
        0,
        'YXZ',
      );
    }
  }
  if (marine) return;
  // A cut in the mountainside with a real open bore, snowy summit and lanterns.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const x = s * (9.6 + 1.9 * sin(j * 2.75) ** 2);
      const h = 8 + 5 * sin(j * 0.91 + 1) ** 2;
      b.shape('rock', offset(x, 0, j * 3 - 13), 3.7, h, 4.44, 0x71809c, yaw);
      b.shape('cone', offset(x, h - 0.41, j * 3 - 13), 3, 5, 3, 0xe5f9ff);
    }
    for (let j = 0; j < 5; j++)
      pine(b, offset(s * (7.7 + 1.25 * j), -2, -18 + sin(j)), 4 + (j % 3), 0x188170, true);
  }
  for (let j = 0; j < 5; j++) {
    const z = j * 6 - 12;
    b.shape('rock', offset(0, 10.45, z), 9.2, 3.3, 6.2, 0x748299, yaw);
    b.shape('cone', offset(0, 14.2, z), 8.2, 10, 8.2, 0x808dab);
    b.shape('cone', offset(0, 17.1, z), 3.91, 4.8, 3.91, 0xf1fbff);
  }
}

function reef(b, line) {
  const { offset, yaw } = axes(line.at(46), line.tangent(46));
  const water = offset(0, -6);
  b.part(water.x, water.y, water.z, 40, 0.4, 53, 0x109ebb).rotation.y = yaw;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 26; i++) {
      const z = i * 1.6 - 19;
      const x = s * (8.6 + sin(i * 17));
      const size = 2.6 + 2.35 * cos(i * 4) ** 2;
      b.shape('rock', offset(x, -2, z), 2.1, 2.1, 2.7, 0x2a7895);
      const color = [0xff8664, 0x3fdbce, 0xffce52, 0xff6ba5][i % 4];
      for (const k of [-1, 0, 1]) {
        const p = offset(x + 0.56 * k, 0.4, z);
        b.shape('rock', p, 0.36, size * (1 - Math.abs(k) * 0.27), 0.36, color);
      }
      const p = offset(x, 4.1 + sin(i), z);
      b.shape('rock', p, 0.12, 0.12, 0.12, 0xbffff7);
    }
    // Schools beyond the curved glass. Turn the broad side towards the train.
    for (let i = 0; i < 8; i++) {
      const d = 33 + i * 4;
      const frame = axes(line.at(d), line.tangent(d));
      const x = s * (6.55 + 0.45 * cos(i)),
        y = 5 + sin(7 * i);
      const color = [0xff9219, 0xff6588, 0xffd333][i % 3];
      const body = (dx, dy, z, w, h, depth, tint) =>
        b.shape('rock', frame.offset(x + s * dx, y + dy, z), w, h, depth, tint, frame.yaw);
      body(0, 0, 0, 1.27, 0.64, 0.59, color);
      body(0.46, 0, 0, 0.24, 0.63, 0.61, cream);
      body(1.38, 0, 0, 0.5, 0.75, 0.22, color);
      body(-0.52, 0.14, -0.47, 0.24, 0.23, 0.15, cream);
      body(-0.56, 0.14, -0.58, 0.13, 0.14, 0.08, iron);
      body(0.05, -0.16, -0.58, 0.39, 0.2, 0.11, 0xe85216);
      for (let j = 0; j < 4; j++)
        body(-1.3 - 0.22 * sin(j), j * 0.58 + 0.55, 0, 0.14, 0.14, 0.14, 0x98fff1);
    }
  }
}

function ravine(b, line, jungle) {
  const { offset, yaw } = axes(line.at(46), line.tangent(46));
  const span = offset(0, -10);
  b.part(span.x, span.y, span.z, 37, 0.42, 58, jungle ? 0x10bacc : 0x30a8da).rotation.y = yaw;
  for (const s of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      const z = j * 4 - 18,
        h = jungle && j % 4 === 0 ? 16 : 5 + 6 * cos(1.7 * j) ** 2;
      const x = s * (10.3 + 2 * sin(j * 5));
      const p = offset(x, h * 0.5 - 10, z);
      b.part(p.x, p.y, p.z, 6, h, 5, jungle ? 0x6d7257 : 0xbb532a).rotation.y = yaw;
      b.shape('rock', offset(x, h - 10, z), 4, 1.15, 4, jungle ? 0x96dc3c : 0xed9043);
      if (jungle) {
        pine(b, offset(x, h - 9, z), 8, 0x019863);
        if (j % 4 === 0) {
          for (let k = 0; k < 4; k++) {
            const fall = offset(x - s * 3.93, h * 0.5 - 9.6, z + (k - 1.5) * 0.89);
            b.part(fall.x, fall.y, fall.z, 0.59, h + 1.24, 0.94, k % 2 ? 0x97f2fb : 0x2dbbd7).rotation.y =
              yaw;
          }
        }
      } else b.shape('cone', offset(x, h - 7, z), 3, h * 0.82, 3, 0xbb5530);
    }
    for (const d of [29, 63]) {
      const frame = axes(line.at(d), line.tangent(d));
      const color = jungle ? 0x7d4924 : 0xe73c2b;
      const p = frame.offset(s * 3.8, 4);
      b.part(p.x, p.y, p.z, 0.71, 11, 0.86, color).rotation.y = frame.yaw;
      if (s > 0) {
        const beam = frame.offset(0, 9);
        b.part(beam.x, beam.y, beam.z, 8.4, 0.6, 0.86, color).rotation.y = frame.yaw;
      }
    }
    function cable(d) {
      const h =
        d < 29 || d > 63
          ? 9 * (1 - Math.min(Math.abs(d - 29), Math.abs(d - 63)) / 10)
          : 2.2 + 6.8 * ((d - 46) / 17) ** 2;
      return axes(line.at(d), line.tangent(d)).offset(3.84 * s, h);
    }
    for (let d = 19; d < 73; d++) {
      const p = cable(d),
        end = cable(d + 1);
      const mid = p.clone().lerp(end, 0.5),
        v = end.sub(p);
      const length = v.length();
      v.normalize();
      b.part(mid.x, mid.y, mid.z, 0.18, 0.19, length + 0.09, jungle ? 0xc2873d : 0xf55623).rotation.set(
        Math.asin(v.y),
        axes(mid, v).yaw,
        0,
        'YXZ',
      );
      if (d % 2 === 0) {
        const base = line.at(d).y;
        b.part(p.x, (base + p.y) / 2, p.z, 0.095, p.y - base, 0.095, cream);
      }
    }
  }
}

export function lineScene(parent, line, k) {
  const root = new T.Group();
  parent.add(root);
  const b = builder(root);
  trackBed(b, line, k);
  if (line.name === 'peaks' || line.name === 'reef') tunnel(root, b, line, line.name === 'reef');
  if (line.name === 'reef') reef(b, line);
  if (line.name === 'gorge' || line.name === 'jungle') ravine(b, line, line.name === 'jungle');
  b.finish();
  return root;
}
