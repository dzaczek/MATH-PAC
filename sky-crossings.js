import * as T from 'three';

const up = new T.Vector3(0, 1, 0);
const { PI, sin, cos } = Math;
const coral = 0xff5264,
  honey = 0xffba24,
  teal = 0x11cec2,
  violet = 0x945ff8;
const cream = 0xfff0b5,
  brass = 0xffc951;
const rainbow = [coral, 0xff8929, honey, 0x73db52, teal, 0x4995ff, violet, 0xff5aa9];
const offset = (p, dir, d) => p.clone().addScaledVector(dir, d);
const rightOf = (dir) => dir.clone().cross(up).normalize();

// Bake the small fittings together with the spans. Only the foam moves.
function workshop(root) {
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  const tint = new T.Color();
  function add(geo, color) {
    const start = positions.length / 3;
    const { position, normal } = geo.attributes;
    positions.push(...position.array);
    normals.push(...normal.array);
    tint.set(color);
    for (let i = 0; i < position.count; i++) colors.push(tint.r, tint.g, tint.b);
    if (geo.index) for (const i of geo.index.array) indices.push(start + i);
    else for (let i = 0; i < position.count; i++) indices.push(start + i);
  }
  function finish() {
    if (!positions.length) return;
    const geo = new T.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }));
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  function ball(center, r, color) {
    add(new T.SphereGeometry(r, 8, 6).translate(...center), color);
  }
  function rod(a, b, r, color) {
    const axis = b.clone().sub(a);
    const geo = new T.CylinderGeometry(r, r, axis.length(), 10);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, axis.normalize()));
    add(geo.translate(...a.clone().lerp(b, 0.5)), color);
  }
  function tube(points, r, color) {
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length * 2, r, 8), color);
  }
  // The anchor is the centre of the walking face, including its bevel.
  function board(anchor, dir, w, d, h, bevel, color) {
    const x = w / 2 - bevel,
      y = d / 2 - bevel,
      r = Math.min(2 * bevel, y * 0.65);
    const shape = new T.Shape();
    shape.moveTo(-x + r, -y);
    shape.lineTo(x - r, -y);
    shape.quadraticCurveTo(x, -y, x, -y + r);
    shape.lineTo(x, y - r);
    shape.quadraticCurveTo(x, y, x - r, y);
    shape.lineTo(-x + r, y);
    shape.quadraticCurveTo(-x, y, -x, y - r);
    shape.lineTo(-x, -y + r);
    shape.quadraticCurveTo(-x, -y, -x + r, -y);
    const geo = new T.ExtrudeGeometry(shape, {
      depth: h - 2 * bevel,
      bevelSegments: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 2,
    });
    const side = rightOf(dir);
    geo.translate(0, 0, bevel - h);
    add(
      geo.applyMatrix4(new T.Matrix4().makeBasis(side, dir, side.clone().cross(dir)).setPosition(anchor)),
      color,
    );
  }
  return { finish, ball, rod, tube, board, add };
}

function bridge({ ball, rod, tube, board, add }, point, length, banks) {
  const count = Math.max(6, Math.round(length / 0.35));
  const woods = [0xf3ab58, 0xffc477, 0xe8994e, 0xffb965, 0xf5a559];
  // Where the span overlaps grass the ground is the higher of the two faces.
  function deck(t) {
    const p = point(t);
    for (const bank of banks) {
      if (bank && Math.hypot(p.x - bank.x, p.z - bank.z) <= bank.r + 0.16) p.y = Math.max(bank.y, p.y);
    }
    return p;
  }
  for (let i = 0; i < count; i++) {
    const a = deck(i / count),
      b = deck((i + 1) / count);
    const dir = b.clone().sub(a).normalize(),
      side = rightOf(dir),
      normal = side.clone().cross(dir);
    const p = offset(a.clone().lerp(b, 0.5), up, 0.026);
    const depth = a.distanceTo(b);
    // Cross-beams cover the seams even where neighbouring planks pitch apart.
    if (i) {
      const beam = offset(a, up, -0.105);
      rod(offset(beam, side, -1.59), offset(beam, side, 1.59), 0.097, 0x864032);
    }
    board(p, dir, 3.25, depth - 0.012, 0.16, 0.032, woods[i % woods.length]);
    for (const sign of [-1, 1]) {
      const pin = offset(p, side, sign * 1.285);
      rod(pin, offset(pin, normal, 0.014), 0.078, 0x954427);
      ball(offset(pin, normal, -0.015), 0.055, brass);
    }
    // A few uneven honey-coloured grain lines across each board.
    for (const sign of [-1, 1]) {
      const start = offset(offset(p, dir, sign * depth * 0.22), side, sign * (0.2 + 0.22 * sin(i)));
      rod(start, offset(start, side, sign * (0.45 + 0.22 * cos(i))), 0.011, 0xd68b40);
    }
  }

  for (const sign of [-1, 1]) {
    const rail = (t, h, x = 0) =>
      offset(
        offset(
          h < 0 ? deck(t) : point(t),
          rightOf(point(Math.min(1, t + 0.005)).sub(point(Math.max(0, t - 0.005)))),
          sign * (1.55 + x),
        ),
        up,
        h,
      );
    const rope = (t) => rail(t, 1.08 - 0.24 * sin(PI * t));
    const samples = (fn) => Array.from({ length: count + 1 }, (_, i) => fn(i / count));
    tube(samples(rope), 0.058, 0xf9cd78);
    tube(
      samples((t) => rail(t, -0.13, -0.09)),
      0.092,
      0x923f27,
    );
    for (const t of [0, 1]) {
      rod(rail(t, -0.36), rail(t, 1.29), 0.139, 0x9e4f2c);
      rod(rail(t, 0.05), rail(t, 0.22), 0.15, 0x653331);
      for (let j = 0; j < 4; j++) {
        const h = 0.89 + j * 0.074;
        rod(rail(t, h), rail(t, h + 0.064), 0.17, cream);
      }
      rod(rail(t, 1.24), rail(t, 1.32), 0.153, brass);
      ball(rail(t, 1.36), 0.121, teal);
    }
    const bays = Math.round(length / 0.98);
    for (let i = 1; i < bays; i++) {
      const t = i / bays;
      rod(rail(t, -0.15), rope(t), 0.039, 0xcf8542);
      ball(rope(t), 0.084, cream);
    }
    // Stripe the fabric in the plane of each pennant to avoid decal flicker.
    for (let i = 0; i < bays; i++) {
      const a = rope((i + 0.24) / bays),
        b = rope((i + 0.76) / bays);
      const c = rail((i + 0.5) / bays, 0.44 - 0.09 * sin(i), 0.32);
      const dye = rainbow[(2 * i + (sign > 0 ? 0 : 3)) % rainbow.length];
      for (const [lo, hi, color] of [
        [0, 0.23, dye],
        [0.23, 0.39, cream],
        [0.39, 1, dye],
      ]) {
        const vertices = [
          a.clone().lerp(c, lo),
          b.clone().lerp(c, lo),
          b.clone().lerp(c, hi),
          a.clone().lerp(c, hi),
        ];
        const geo = new T.BufferGeometry().setFromPoints([...vertices, ...vertices]);
        geo.setIndex(hi === 1 ? [0, 1, 2, 6, 5, 4] : [0, 1, 2, 0, 2, 3, 6, 5, 4, 7, 6, 4]);
        geo.computeVertexNormals();
        add(geo, color);
      }
    }
  }
}

function steps({ board, rod }, point, length, dir) {
  const side = rightOf(dir);
  const depth = length / 3 + 0.05;
  for (let i = 0; i < 3; i++) {
    const p = point((i + 0.5) / 3);
    const [top, base] = [
      [0x44e5cb, 0x098897],
      [0xffbb39, 0xe76622],
      [0xc295ff, 0x7349d0],
    ][i];
    board(offset(p, up, -0.16), dir, 2.95, depth - 0.04, 0.55, 0.09, base);
    board(offset(p, up, -0.13), dir, 2.99, depth - 0.02, 0.13, 0.04, cream);
    board(p, dir, 3, depth, 0.19, 0.075, top);
    for (const sign of [-1, 1]) {
      const tip = offset(p, dir, 0.12);
      const tail = offset(offset(p, side, sign * 0.39), dir, -0.11);
      rod(tail, tip, 0.037, cream);
      rod(offset(p, side, sign * 1.13), offset(offset(p, side, sign * 1.13), dir, 0.2), 0.034, base);
    }
  }
}

function slide(root, { add, rod, tube, ball }, point) {
  // A wider chord keeps the inner lip from folding back at the hairpins.
  const approach = rightOf(point(1).sub(point(0)));
  function sideAt(t) {
    const chord = rightOf(point(Math.min(1, t + 0.18)).sub(point(Math.max(0, t - 0.18))));
    return chord.lerp(approach, 1 - T.MathUtils.smoothstep(Math.min(t, 1 - t), 0, 0.15)).normalize();
  }
  const entryY = point(0).y;
  const at = (t, x, h) => {
    const p = point(t);
    // Keep the launch lip flush until the chute clears the grassy rim.
    p.y = T.MathUtils.lerp(entryY, p.y, T.MathUtils.smoothstep(t, 0.055, 0.11));
    return offset(offset(p, sideAt(t), x), up, h + 0.025);
  };
  const lip = [
    [1.32, 0],
    [1.41, 0.045],
    [1.48, 0.13],
    [1.52, 0.38],
    [1.57, 0.45],
    [1.68, 0.45],
    [1.74, 0.38],
    [1.74, -0.08],
    [1.59, -0.23],
  ];
  const profile = [
    ...lip
      .slice()
      .reverse()
      .map(([x, y]) => [-x, y]),
    [-1.21, 0],
    [-1.12, 0],
    [-0.83, 0],
    [0.83, 0],
    [1.12, 0],
    [1.21, 0],
    ...lip,
  ];
  const paints = [
    0x30428c,
    null,
    null,
    cream,
    null,
    null,
    0x157bc9,
    0x47cfff,
    0x65eaff,
    0xd7ffff,
    0x79ebff,
    0x66dcff,
  ];
  const slices = 128;
  const rings = Array.from({ length: slices + 1 }, (_, i) => profile.map(([x, h]) => at(i / slices, x, h)));
  // Share each strip's edge positions exactly, including colour changes.
  for (let j = 0; j < profile.length; j++) {
    const next = (j + 1) % profile.length;
    const paint = j === profile.length - 1 ? 0x3757ac : paints[Math.min(j, profile.length - 2 - j)];
    const run = paint ? slices : 8;
    for (let i = 0; i < slices; i += run) {
      const pairs = [],
        indices = [];
      for (let k = 0; k <= run; k++) {
        pairs.push(rings[i + k][j], rings[i + k][next]);
        const n = k * 2;
        if (k) indices.push(n - 2, n - 1, n, n - 1, n + 1, n);
      }
      const geo = new T.BufferGeometry().setFromPoints(pairs);
      geo.setIndex(indices);
      geo.computeVertexNormals();
      add(geo, paint ?? rainbow[(i / run) % rainbow.length]);
    }
  }
  const cap = T.ShapeUtils.triangulateShape(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    [],
  ).flat();
  for (const end of [0, slices]) {
    const geo = new T.BufferGeometry().setFromPoints(rings[end]);
    geo.setIndex(end ? cap.slice().reverse() : cap);
    geo.computeVertexNormals();
    add(geo, teal);
  }
  for (const [t, dye] of [
    [0.14, coral],
    [0.5, honey],
    [0.86, teal],
  ]) {
    const arch = Array.from({ length: 25 }, (_, i) =>
      at(t, 1.63 * cos((i * PI) / 24), 0.4 + 3.1 * sin((i * PI) / 24)),
    );
    tube(arch, 0.083, dye);
    rod(at(t, -1.7, -0.26), at(t, 1.7, -0.26), 0.125, 0x385096);
    for (const sign of [-1, 1]) {
      rod(at(t, sign * 1.63, -0.26), at(t, sign * 1.63, 0.65), 0.115, dye);
      ball(at(t, sign * 1.63, 0.65), 0.154, cream);
      rod(at(t, sign * 1.5, -0.26), at(t, 0, -1.52), 0.098, teal);
      for (const i of [3, 6, 9]) ball(arch[sign === 1 ? i : 24 - i], 0.105, cream);
    }
    ball(at(t, 0, -1.52), 0.2, brass);
  }

  const foam = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: 0xe6ffff }),
    48,
  );
  foam.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(foam);
  const streak = new T.Object3D();
  let time = 0;
  function tick(dt) {
    time = (time + dt * 0.19) % 1;
    for (let i = 0; i < foam.count; i++) {
      const t = (time + i * 0.618034) % 1;
      const x = 1.22 * sin(i * 3.97);
      const a = at(t, x, 0.012),
        b = at(Math.min(1, t + 0.014), x, 0.012);
      streak.position.copy(a).lerp(b, 0.5);
      streak.lookAt(b);
      streak.scale.set(0.04 + 0.018 * cos(i), 0.024, a.distanceTo(b) * 0.48);
      streak.updateMatrix();
      foam.setMatrixAt(i, streak.matrix);
    }
    foam.instanceMatrix.needsUpdate = true;
  }
  tick(0);
  return tick;
}

export function crossings(root, islands, routes) {
  const animations = [];
  for (const { type, point, from, to } of routes) {
    if (type === 'spring' || type === 'lift') continue;
    // Keep spans independently cullable when looking across the side gardens.
    const kit = workshop(root);
    const dir = point(1).sub(point(0)).setY(0);
    const length = dir.length();
    if (type === 'bridge') bridge(kit, point, length, [islands[from], islands[to]]);
    if (type === 'steps') steps(kit, point, length, dir.normalize());
    if (type === 'slide') animations.push(slide(root, kit, point));
    kit.finish();
  }
  return (dt) => {
    for (const tick of animations) tick(dt);
  };
}
