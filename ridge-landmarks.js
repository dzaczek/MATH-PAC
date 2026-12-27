import * as T from 'three';

const { PI, cos, sin } = Math;
const tau = PI * 2;
const snow = 0xfffcf5,
  gold = 0xffb93c,
  light = 0xffe26b,
  ink = 0x243377,
  ice = 0x86dbff;
const coral = 0xf83368,
  cyan = 0x2dede9,
  violet = 0x7d46dc;

// Bake each building into two meshes, one for its surfaces and one for the luminous inlays.
// All authored positions are relative to the walkable top of the plateau.
function workshop(parent, x, y, z) {
  const local = new T.Group();
  local.position.set(x, y, z);
  parent.add(local);
  const shapes = {
    box: new T.BoxGeometry(),
    round: new T.CylinderGeometry(1, 1, 1, 16),
    cone: new T.ConeGeometry(1, 1, 12),
    bead: new T.SphereGeometry(1, 10, 6),
    gem: new T.OctahedronGeometry(1),
    ring: new T.TorusGeometry(1, 0.035, 6, 36),
  };
  const transform = new T.Object3D();
  const buckets = [0, 1].map(() => ({ positions: [], colors: [], indices: [] }));
  const v = new T.Vector3(),
    tint = new T.Color();
  function add(shape, c, x, y, z, w, h, d, yaw = 0, roll = 0, pitch = 0, lit = false) {
    const geometry = shapes[shape] || shape;
    const { positions, colors, indices } = buckets[+lit];
    const start = positions.length / 3,
      a = geometry.attributes.position;
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(pitch, yaw, roll, 'YXZ');
    transform.updateMatrix();
    tint.set(c);
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(transform.matrix);
      positions.push(v.x, v.y, v.z);
      colors.push(tint.r, tint.g, tint.b);
    }
    const idx = geometry.index;
    for (let i = 0; i < (idx?.count ?? a.count); i++) indices.push(start + (idx ? idx.getX(i) : i));
  }
  function finish() {
    buckets.forEach(({ positions, colors, indices }, i) => {
      if (!indices.length) return;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new T.Mesh(
        geo,
        i
          ? new T.MeshBasicMaterial({ vertexColors: true })
          : new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, flatShading: true }),
      );
      mesh.receiveShadow = !i;
      local.add(mesh);
    });
    Object.values(shapes).forEach((g) => g.dispose());
  }
  return { local, add, finish };
}

function snowflake(add, x, y, z, r, c) {
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6;
    add('box', c, x + 0.48 * r * sin(a), y, z + 0.48 * r * cos(a), 0.047 * r, 0.018, r, a, 0, 0, true);
    for (const s of [-1, 1]) {
      const b = a + s * 0.82;
      add(
        'box',
        c,
        x + r * (0.61 * sin(a) + 0.13 * sin(b)),
        y + 0.004,
        z + r * (0.61 * cos(a) + 0.13 * cos(b)),
        0.044 * r,
        0.016,
        r * 0.28,
        b,
        0,
        0,
        true,
      );
    }
  }
}

function star(add, x, y, z, r) {
  for (const a of [0, PI / 2]) add('gem', light, x, y, z, 0.26 * r, r, 0.3 * r, 0, a, 0, true);
  for (const a of [-PI / 4, PI / 4]) add('gem', gold, x, y, z - 0.03, 0.16 * r, 0.67 * r, 0.18 * r, 0, a);
}

function palace(root) {
  const { local, add, finish } = workshop(root, -48, 7, -4);
  const flags = [];
  const profile = [
    [0, 0.65],
    [0.12, 0.93],
    [0.44, 1],
    [0.8, 0.85],
    [1.17, 0.43],
    [1.42, 0.19],
    [1.79, 0.04],
  ];
  // Split the roof into twisting glazed strips, capped with snow at the very top.
  function onion(x, y, z, r, c, shade) {
    const panels = 16;
    const point = (i, j) => {
      const [h, radius] = profile[j],
        a = (tau * i) / panels + h * 0.73;
      return [sin(a) * radius, h, cos(a) * radius];
    };
    for (let i = 0; i < panels; i++) {
      const vertices = [];
      for (let j = 0; j < profile.length - 1; j++) {
        vertices.push(
          ...point(i, j),
          ...point(i + 1, j),
          ...point(i, j + 1),
          ...point(i + 1, j),
          ...point(i + 1, j + 1),
          ...point(i, j + 1),
        );
      }
      const strip = new T.BufferGeometry();
      strip.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      add(strip, i % 2 ? c : shade, x, y, z, r, r, r);
      strip.dispose();
    }
    add('cone', snow, x, y + 1.55 * r, z, 0.29 * r, 0.54 * r, 0.29 * r);
    add('bead', gold, x, y + 1.81 * r, z, 0.16 * r, 0.17 * r, 0.16 * r);
  }
  function tower(x, z, h, r, front) {
    add('round', 0xb7d2f5, x, h * 0.5, z, r, h, r);
    for (const [alt, radius, height, color] of [
      [0.28, 1.15, 0.59, ink],
      [0.66, 1.1, 0.22, gold],
      [1.18, 1.04, 0.92, ice],
      [h - 3.63, 1.04, 0.27, snow],
      [h - 0.51, 1.16, 0.5, ink],
      [h - 0.22, 1.18, 0.16, gold],
      [h, 1.22, 0.32, snow],
    ]) {
      add('round', color, x, alt, z, r * radius, height, r * radius);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      const pane = (offset, dy, w, height, c, lit = false) => {
        const radius = r + offset;
        add('box', c, x + sin(a) * radius, h + dy, z + cos(a) * radius, w, height, 0.15, a, 0, 0, lit);
      };
      pane(-0.01, -2.16, 0.85, 1.87, ink);
      pane(0.035, -2.12, 0.6, 1.59, 0xffcb47, true);
      pane(0.079, -2.13, 0.08, 1.63, ink);
      pane(0.081, -1.92, 0.62, 0.086, ink);
      pane(0.09, -3.1, 0.96, 0.14, snow);
      add('bead', ink, x + sin(a) * r, h - 1.28, z + cos(a) * r, 0.42, 0.42, 0.14, a);
      add(
        'bead',
        light,
        x + sin(a) * (r + 0.09),
        h - 1.29,
        z + cos(a) * (r + 0.09),
        0.29,
        0.29,
        0.12,
        a,
        0,
        0,
        true,
      );
      if (!front) {
        pane(0.04, -5.38, 0.87, 2.7, i % 2 ? 0x4873d1 : 0x5389e6);
        add('gem', gold, x + sin(a) * (r + 0.13), h - 5.19, z + cos(a) * (r + 0.13), 0.35, 0.67, 0.15, a);
      }
    }
    const radius = 1.16 * r;
    onion(x, h + 0.11, z, radius, front ? 0x13b7d4 : 0x784bd7, front ? 0x0974ba : 0x3b36a4);
    const top = h + 0.11 + 1.81 * radius;
    add('round', gold, x, top + 0.95, z, 0.055, 2, 0.055);
    add('bead', light, x, top + 2, z, 0.17, 0.17, 0.17, 0, 0, 0, true);
    const banner = workshop(local, x, top + 1.39, z);
    for (let i = 0; i < 8; i++) {
      const end = i < 5 ? 0 : (i - 4) * 0.21;
      banner.add('box', i === 1 ? gold : coral, 0.135 + 0.268 * i, 0, 0, 0.273, 1.05 - end, 0.09);
    }
    star(banner.add, 0.96, 0, 0.053, 0.34);
    banner.finish();
    flags.push(banner.local);
  }
  for (const s of [-1, 1]) {
    const x = 7 * s;
    // Raised side galleries keep a second passage open from the cable car.
    add('box', 0x91c1f4, x, 4.78, 0, 1.3, 1.08, 11);
    add('box', ink, x, 4.22, 0, 1.39, 0.18, 11);
    add('box', snow, x, 5.37, 0, 1.46, 0.24, 11);
    for (let i = -2; i <= 2; i++) {
      add('box', 0xd3eaff, x, 5.77, i * 1.52, 1.25, 0.76, 0.92);
      add('box', snow, x, 6.17, i * 1.52, 1.38, 0.16, 1.05);
      for (const side of [-1, 1]) {
        add('gem', 0x4c79ce, x + side * 0.61, 4.77, i * 1.52, 0.25, 0.5, 0.44);
        add('gem', light, x + side * 0.73, 4.77, i * 1.52, 0.17, 0.34, 0.26, 0, 0, 0, true);
      }
    }
    tower(x - 0.46 * s, 5.25, 6.17, 1.68, true);
    tower(x, -5, 10, 2.08, false);
    add('box', 0x4b89d8, s * 2.7, 0.035, 0, 0.21, 0.065, 21.6);
    add('box', gold, s * 2.44, 0.04, 0, 0.084, 0.052, 21.6);
    for (const z of [-8, 8]) {
      add('round', ink, s * 4.77, 0.68, z, 0.14, 1.36, 0.14);
      add('round', gold, s * 4.77, 1.24, z, 0.42, 0.18, 0.42);
      add('round', light, s * 4.77, 1.69, z, 0.32, 0.78, 0.32, 0, 0, 0, true);
      add('cone', ink, s * 4.77, 2.21, z, 0.49, 0.5, 0.49);
    }
  }
  add('box', 0x88b6fb, 0, 7.88, -5, 12, 2.44, 1.48);
  for (const [y, c] of [
    [6.66, ink],
    [6.88, gold],
    [8.95, ink],
    [9.24, snow],
  ])
    add('box', c, 0, y, -5, 12, 0.24, 1.67);
  for (let i = -3; i <= 3; i++) {
    add('box', snow, i * 1.42, 9.66, -5, 0.81, 0.82, 1.37);
    add('gem', i === 0 ? coral : ink, i * 1.42, 7.94, -4.22, 0.47, 0.86, 0.12);
  }
  add('round', ink, 0, 8.04, -4.08, 1.45, 0.31, 1.45, 0, 0, PI / 2);
  add('ring', gold, 0, 8.04, -3.89, 1.39, 1.39, 1.39);
  star(add, 0, 8.04, -3.8, 1.1);
  add('round', 0x76b7e5, 0, 0.016, 0, 2.28, 0.032, 2.28);
  snowflake(add, 0, 0.056, 0, 2, snow);
  finish();
  return (time) =>
    flags.forEach((flag, i) => {
      flag.rotation.y = 0.31 * sin(3.35 * time + i);
      flag.rotation.z = 0.065 * sin(4 * time + 2 * i);
    });
}

function observatory(root) {
  const { local, add, finish } = workshop(root, 0, 18, -45);
  const z = -5.13;
  for (const [r, h, y, c] of [
    [3.97, 0.45, 0.22, ink],
    [3.82, 3.08, 1.84, 0x4674bb],
    [3.94, 0.26, 3.4, gold],
    [4.02, 0.37, 3.66, snow],
    [3.81, 0.38, 3.97, ink],
  ]) {
    add('round', c, 0, y, z, r, h, r);
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * (i + 0.5)) / 16;
    for (const [r, w, h, c, glow] of [
      [3.77, 1.02, 1.92, ink, false],
      [3.84, 0.77, 1.65, light, true],
      [3.91, 0.083, 1.75, ink, false],
      [3.93, 0.84, 0.081, ink, false],
    ]) {
      add('box', c, r * sin(a), 1.89, z + r * cos(a), w, h, 0.15, a, 0, 0, glow);
    }
  }
  const cap = new T.SphereGeometry(3.71, 32, 12, 0, tau, 0, PI / 2);
  add(cap, 0x144f88, 0, 4.07, z, 1, 1, 1);
  cap.dispose();
  for (let j = 0; j < 8; j++) {
    const a = (PI * j) / 8;
    const rim = new T.TorusGeometry(3.72, 0.07, 5, 20, PI);
    add(rim, j % 2 ? 0x57b8d0 : gold, 0, 4.07, z, 1, 1, 1, a);
    rim.dispose();
  }
  for (const side of [-1, 1]) {
    const x = 5.9 * side;
    add('round', ink, x, 1.27, -1, 0.81, 2.54, 0.81);
    for (const y of [0.27, 2.56]) add('round', gold, x, y, -1, 0.94, 0.33, 0.94);
    add('ring', gold, x, 4.16, -1, 1.55, 1.55, 1.55, 0, 0.12, 0.19);
    add('ring', gold, x, 4.16, -1, 1.46, 1.46, 1.46, 0.7, 0, 1.02);
    add('bead', 0xffbe38, x, 4.16, -1, 0.76, 0.76, 0.76, 0, 0, 0, true);
    star(add, x, 6.28, -1, 0.51);
  }
  // Compass rose laid flush into the snowy forecourt.
  add('round', ink, 0, 0.026, 6.03, 2.29, 0.052, 2.29);
  for (const r of [1.75, 2.15]) add('ring', gold, 0, 0.064, 6.03, r, r, 1.58, 0, 0, PI / 2);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    add(
      'box',
      i % 3 ? ice : gold,
      1.96 * sin(a),
      0.073,
      6.03 + 1.96 * cos(a),
      0.1,
      0.033,
      i % 3 ? 0.16 : 0.31,
      a,
    );
  }
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8,
      r = i % 2 ? 0.5 : 0.82;
    add('gem', i % 2 ? ice : light, r * sin(a), 0.078, 6.03 + r * cos(a), 0.25, 0.054, r, a, 0, 0, true);
  }
  finish();
  const scope = workshop(local, 0, 6.64, z);
  // Segmented brass telescope running along the local +Y axis.
  for (const [h, r, length, c, lit] of [
    [2.32, 1.07, 5.1, 0x2f4d94],
    [3.51, 1.18, 0.42, gold],
    [4.05, 1.18, 0.14, light, true],
    [5.53, 1.41, 2.13, 0x1592ae],
    [4.53, 1.53, 0.45, gold],
    [6.56, 1.62, 0.61, gold],
    [6.89, 1.44, 0.2, ink],
    [7.03, 1.26, 0.15, cyan, true],
  ]) {
    scope.add('round', c, 0, h, 0, r, length, r, 0, 0, 0, !!lit);
  }
  scope.add('bead', 0xb2ffff, 0.49, 7.15, 0.33, 0.42, 0.12, 0.23, 0, 0, 0, true);
  scope.finish();
  scope.local.rotation.order = 'YXZ';
  return (time) =>
    scope.local.rotation.set(0.85 + 0.13 * cos(0.57 * time), 0.65 * sin(0.37 * time), 0, 'YXZ');
}

function sanctuary(root) {
  const { add, finish } = workshop(root, 48, 4, -4);
  // Nested ice plates with a bright snowflake in the middle.
  for (const [i, r] of [6.3, 5.95, 5.24, 4.48, 3.92, 3.11].entries()) {
    const color = [0x5664bb, 0x9bdbff, 0x20aed5, 0x1d7ec1, 0x1166a4, 0x354799][i];
    add('round', color, 0, 0.009 + i * 0.012, 0, r, 0.032, r);
  }
  for (const r of [3.27, 5.53]) add('ring', cyan, 0, 0.136, 0, r, r, 1.19, 0, 0, PI / 2, true);
  snowflake(add, 0, 0.143, 0, 2.92, 0xb7ffff);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    add('gem', i % 2 ? cyan : snow, 4.27 * sin(a), 0.113, 4.27 * cos(a), 0.35, 0.064, 0.67, a, 0, 0, true);
  }
  const facets = [
    [0x6554c9, 0x8756ea, 0xdb91ff, 0xa079ff, 0x362ba1, 0x6641d5],
    [0x0d7bcb, 0x39c2ff, 0x75fff9, 0x3fcaf8, 0x3e68df, 0x2176d7],
    [0x066c9b, 0x08bda9, 0x7fffe1, 0x29f2d5, 0x168fd1, 0x0aa4b6],
  ];
  function shard(x, z, h, r, lean, palette) {
    const apex = [0, 1, 0],
      foot = [0, 0, 0];
    const at = (i, y) => [sin((tau * i) / 6), y, cos((tau * i) / 6)];
    for (let i = 0; i < 6; i++) {
      const a = at(i, 0.11),
        b = at(i + 1, 0.11),
        c = at(i, 0.74),
        d = at(i + 1, 0.74);
      const face = new T.BufferGeometry();
      face.setAttribute(
        'position',
        new T.Float32BufferAttribute([...foot, ...b, ...a, ...a, ...b, ...c, ...c, ...b, ...d], 3),
      );
      add(face, facets[palette][i], x, -0.12, z, r, h, r, 0.12, lean, 0, true);
      // A brighter crown catches the aurora at the beveled tip.
      face.setAttribute('position', new T.Float32BufferAttribute([...c, ...d, ...apex], 3));
      const color = new T.Color(facets[palette][i]).lerp(new T.Color(0xdffaff), i % 2 ? 0.13 : 0.48);
      add(face, color, x, -0.12, z, r, h, r, 0.12, lean, 0, true);
      face.dispose();
    }
    add('bead', snow, x, 0.25, z, 1.31 * r, 0.45, 1.22 * r);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      // Tuck the near western group inside the approach to gondola D.
      const westFront = s < 0 && j >= 2;
      const x = s * [6.4, 8.72, westFront ? 6.14 : 8.27, 6.41][j],
        z = [-6.65, -5.83, 4.93, 6.97][j];
      const h = [9.4, 13.3, 7.02, 4.73][j];
      shard(x, z, h, westFront ? 1.12 : 1.42, westFront ? 0.02 : -0.13 * s, (j + 1) % 3);
      shard(x + 0.62 * s, z + 0.59, h * 0.56, 0.81, westFront ? 0.13 : -0.34 * s, j % 3);
      shard(x - 0.83 * s, z + (j <= 1 ? 1.06 : -1.06), h * 0.43, 0.69, 0.15 * s, (j + 2) % 3);
    }
    add('round', ice, s * 5.33, 2.55, -6, 1.02, 5.11, 1.02);
    add('round', cyan, s * 5.33, 4.86, -6, 1.03, 0.22, 1.03, 0, 0, 0, true);
  }
  for (const [r, tint, lit] of [
    [5.33, 0x5eceff, false],
    [5.93, snow, false],
    [4.91, cyan, true],
  ]) {
    const arch = new T.TorusGeometry(r, lit ? 0.11 : 0.48, 8, 30, PI);
    add(arch, tint, 0, 5, -6, 1, 1, 1, 0, 0, 0, lit);
    arch.dispose();
  }
  for (let i = 1; i < 12; i++) {
    const a = (PI * i) / 12;
    add(
      'gem',
      i % 2 ? violet : 0x2acfff,
      5.51 * cos(a),
      5 + 5.51 * sin(a),
      -5.52,
      0.33,
      0.63,
      0.48,
      0,
      a - PI / 2,
    );
  }
  star(add, 0, 10.64, -5.16, 1.21);
  finish();
}

export function ridgeLandmarks(group) {
  const flags = palace(group),
    telescope = observatory(group);
  sanctuary(group);
  const lights = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xfff8c3 }),
    156,
  );
  lights.instanceMatrix.setUsage(T.DynamicDrawUsage);
  lights.frustumCulled = false;
  group.add(lights);
  const m = new T.Matrix4();
  const sites = [
    [-48, 7, -4],
    [0, 18, -45],
    [48, 4, -4],
  ];
  function tick(time) {
    flags(time);
    telescope(time);
    for (let i = 0; i < lights.count; i++) {
      const [x, y, z] = sites[i % 3];
      const a = i * 2.4 + 0.12 * time,
        r = 4.8 + 3 * sin(i * 8.15);
      const size = 0.013 + 0.091 * (0.5 + 0.5 * cos(time * 3 + i * 8)) ** 3;
      m.makeScale(size, size * 1.83, size);
      m.setPosition(x + r * cos(a), y + 0.5 + ((i * 3.47 + time * 0.49) % 7.5), z + r * sin(a));
      lights.setMatrixAt(i, m);
    }
    lights.instanceMatrix.needsUpdate = true;
  }
  tick(0);
  return tick;
}
