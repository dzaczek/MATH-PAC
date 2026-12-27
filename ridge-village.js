import * as T from 'three';

const { PI, sin, cos } = Math;
const V = T.Vector3;
const spruce = 0x12665f,
  midnight = 0x172b52,
  oak = 0x783c36,
  chestnut = 0xaa5237;
const roofPitch = 0.746;
const butter = 0xffc43d,
  ivory = 0xffedb5,
  red = 0xe53948,
  snow = 0xf6fdff;

// Each whorl has overhanging boughs, a dark underside and a separate scalloped snow shelf.
function firGeometry() {
  const pos = [],
    colors = [],
    indices = [];
  const count = 14,
    color = new T.Color();
  for (let k = 0; k < 4; k++) {
    const r = 1 - 0.195 * k,
      y = 0.57 + k * 0.91,
      h = k === 3 ? 1.64 : 1.88;
    const profile = [
      [0, -0.08, 0x163252],
      [1, 0, 0x14505a],
      [0.82, 0.26, 0x068777],
      [0.88, 0.25, 0x93d4f7],
      [0.86, 0.33, 0xddf6ff],
      [0, 1, snow],
    ];
    profile.forEach(([radius, lift, tint], layer) => {
      const start = pos.length / 3;
      for (let i = 0; i < count; i++) {
        const a = (2 * PI * i) / count + k * 0.78;
        const dr = r * radius * ((i % 2 ? 0.94 : 1.12) + 0.07 * sin(i * 7 + k));
        pos.push(
          cos(a) * dr,
          y + h * lift + dr * ((i % 2 ? 0.18 : -0.08) + 0.053 * sin(i * 11 + k)),
          sin(a) * dr,
        );
        color.set(tint).multiplyScalar(1 + 0.075 * cos(7 * i + k));
        colors.push(color.r, color.g, color.b);
        if (layer) {
          const u = start + i,
            v = start + ((i + 1) % count);
          if (layer > 1) indices.push(u - count, u, v - count);
          if (radius > 0) indices.push(u, v, v - count);
        }
      }
    });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function glowMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.24, '#ffffff91');
  g.addColorStop(0.55, '#ffffff32');
  g.addColorStop(1, '#ffffff00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
}

// Static pieces use one instance batch per shared shape. All dimensions below are chalet-local.
export function ridgeVillage(group, ground) {
  const cabins = [],
    chimneys = [];
  const clay = new T.MeshLambertMaterial();
  const luminous = new T.MeshBasicMaterial();
  const halo = glowMap();
  const aura = new T.MeshBasicMaterial({
    map: halo,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  });
  const shadow = new T.MeshBasicMaterial({
    map: halo,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const face = new T.Shape();
  face.moveTo(-2.5, 2.93);
  face.lineTo(0, 5.39);
  face.lineTo(2.5, 2.93);
  const batch = (geo, mat = clay) => ({ geo, mat, items: [] });
  const shapes = {
    box: batch(new T.BoxGeometry()),
    gable: batch(new T.ExtrudeGeometry(face, { depth: 4, bevelEnabled: false })),
    ball: batch(new T.SphereGeometry(1, 8, 5)),
    round: batch(new T.SphereGeometry(1, 16, 10)),
    rod: batch(new T.CylinderGeometry(1, 1, 1, 9)),
    cone: batch(new T.ConeGeometry(1, 1, 8)),
    tree: batch(firGeometry(), new T.MeshLambertMaterial({ vertexColors: true })),
    warm: batch(new T.BoxGeometry(), luminous),
    bulb: batch(new T.SphereGeometry(1, 7, 5), luminous),
    light: batch(new T.PlaneGeometry(), aura),
    shade: batch(new T.PlaneGeometry(), shadow),
  };
  const transform = new T.Object3D(),
    frame = new T.Object3D(),
    color = new T.Color();
  const up = new V(0, 1, 0),
    dir = new V();
  function at(x, y, z, scale = 1, yaw = 0) {
    frame.position.set(x, y, z);
    frame.rotation.y = yaw;
    frame.scale.setScalar(scale);
    frame.updateMatrix();
  }
  function store(key, tint, w, h, d) {
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    shapes[key].items.push([frame.matrix.clone().multiply(transform.matrix), tint]);
  }
  function piece(key, c, x, y, z, w, h = w, d = w, roll = 0, yaw = 0, pitch = 0) {
    transform.position.set(x, y, z);
    transform.rotation.set(pitch, yaw, roll, 'YXZ');
    store(key, c, w, h, d);
  }
  function box(...args) {
    piece('box', ...args);
  }
  function beam(c, a, b, width) {
    dir.subVectors(b, a);
    const length = dir.length();
    transform.position.lerpVectors(a, b, 0.5);
    transform.quaternion.setFromUnitVectors(up, dir.normalize());
    store('rod', c, width, length, width);
  }
  function footprintIsFlat(x, z) {
    return Math.abs(x) < 18 && z >= 35;
  }
  function shade(w, d = w) {
    piece('shade', 0x13245e, 0, 0.027, 0, w, d, 1, 0, 0, -PI / 2);
  }
  function tree(x, z, size) {
    const y = ground(x, z);
    if (y <= -2.95) return;
    at(x, y, z, size, sin(7 * x));
    if (footprintIsFlat(x, z)) shade(4.3);
    piece('rod', oak, 0, 0.39, 0, 0.174, 1.05, 0.174);
    piece('tree', 0xffffff, 0, 0, 0, 1);
    piece('ball', snow, 0.24, 0.05, 0, 0.57, 0.23, 0.44);
  }
  function fairy(x, y, z, i) {
    const c = [0xffb335, 0xffec8f, 0x4cfde1, 0xff8486][i % 4];
    piece('bulb', c, x, y, z, 0.09, 0.124, 0.09);
    piece('light', c, x, y, z + 0.04, 0.76, 0.76, 1);
  }
  function windowPane(x, y, z, yaw, trim) {
    function panel(c, dx, dy, dz, w, h, d, lit = false) {
      piece(
        lit ? 'warm' : 'box',
        c,
        x + dx * cos(yaw) + dz * sin(yaw),
        y + dy,
        z + dz * cos(yaw) - dx * sin(yaw),
        w,
        h,
        d,
        0,
        yaw,
      );
    }
    panel(oak, 0, 0, 0.05, 1.15, 1.31, 0.13);
    panel(0xffaf29, 0, 0, 0.13, 0.98, 1.14, 0.08, true);
    panel(0xffed83, 0, 0.08, 0.173, 0.81, 0.82, 0.018, true);
    panel(chestnut, 0, 0, 0.19, 0.085, 1.17, 0.08);
    panel(chestnut, 0, 0.1, 0.19, 1, 0.08, 0.08);
    panel(ivory, 0, -0.7, 0.1, 1.38, 0.13, 0.34);
    panel(snow, 0, -0.61, 0.19, 1.34, 0.1, 0.29);
    for (const s of [-1, 1]) {
      panel(trim, 0.738 * s, 0, 0.04, 0.274, 1.21, 0.13);
      for (const h of [-0.38, 0.38]) panel(oak, 0.738 * s, h, 0.12, 0.27, 0.078, 0.055);
    }
    piece('light', 0xff8e20, x + 0.28 * sin(yaw), y, z + 0.28 * cos(yaw), 2.95, 2.95, 1, 0, yaw);
  }
  function chalet(x, z, scale, yaw, trim) {
    const base = ground(x, z);
    if (base <= -2.95) return;
    // The back wall and porch may sit on different sides of a snowdrift.
    function sample(u, v) {
      return ground(x + scale * (u * cos(yaw) + v * sin(yaw)), z + scale * (v * cos(yaw) - u * sin(yaw)));
    }
    const porch = [-1.1, 0, 1.1].map((u) => sample(u, 3.29));
    const y = Math.max(base, ...porch);
    at(x, y, z, scale, yaw);
    const bed = Math.min(...[-1, 1].flatMap((s) => [-1, 1].map((t) => sample(s * 2.58, t * 2.07))));
    const side = x > 0 ? 1 : -1;
    cabins.push({ x, y, z, side, scale, c: cos(yaw), s: sin(yaw) });
    if (footprintIsFlat(x, z)) {
      shade(9, 8);
      for (const side of [-1, 1]) {
        piece('ball', snow, side * 2.35, 0.13, 2.1, 0.98, 0.31, 0.52);
        piece('ball', snow, side * 2.64, 0.12, 0.94, 0.46, 0.39, 1.52);
      }
    }
    const foot = Math.max(0, (y - bed) / scale);
    box(0x465686, 0, -foot / 2, 0, 5.17, foot + 0.64, 4.14);
    box(oak, 0, 1.62, 0, 5, 2.79, 4);
    for (let i = 0; i < 10; i++)
      box(i % 2 ? 0xa64e38 : 0xb56039, 0, 0.411 + 0.27 * i, 0, 5.024, 0.245, 4.03);
    piece('gable', ivory, 0, 0, -2, 1);
    box(trim, 0, 2.93, 0, 5.66, 0.25, 4.68);
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) box(oak, s * 2.47, 1.55, k * 1.965, 0.22, 2.97, 0.25);
      windowPane(s * 1.54, 1.65, 2.02, 0, trim);
      windowPane(s * 2.52, 1.65, -0.25, (s * PI) / 2, trim);
      windowPane(s * 1.38, 1.65, -2.02, PI, trim);
      // A thick blanket of snow extends past the beams and individual eaves.
      const tilt = -s * roofPitch;
      box(oak, s * 1.52, 4.11, 0, 4.32, 0.48, 5.42, tilt);
      box(trim, s * 1.52, 4.1, 0, 4.36, 0.27, 5.53, tilt);
      box(snow, s * 1.565, 4.37, 0, 4.31, 0.42, 5.52, tilt);
      for (let k = 0; k < 10; k++) {
        piece('ball', snow, s * 3.13, 2.94, k * 0.544 - 2.43, 0.34, 0.28 + 0.06 * sin(k * 7), 0.39);
        if (k % 2 === 0)
          piece(
            'cone',
            0xc7efff,
            s * 3.12,
            2.65,
            k * 0.544 - 2.43,
            0.088,
            0.54 + 0.4 * cos(2 * k) ** 2,
            0.09,
            PI,
          );
      }
      for (let k = 0; k < 6; k++) {
        const u = 0.4 + k * 0.49;
        fairy(u * s, 5.22 - u * 0.92, 2.83, k);
      }
    }
    piece('rod', snow, 0, 5.71, 0, 0.29, 5.6, 0.29, 0, 0, PI / 2);
    box(oak, 0, 1.39, 2.12, 1.29, 2.27, 0.23);
    box(trim, 0, 1.34, 2.26, 1.01, 2.12, 0.095);
    piece('bulb', butter, 0.32, 1.34, 2.36, 0.082);
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6;
      piece('ball', i % 3 ? spruce : red, 0.235 * cos(a), 1.81 + 0.235 * sin(a), 2.34, 0.105);
    }
    const support = (y - Math.min(...porch, bed)) / scale + 0.08;
    for (const [w, h, d] of [
      [2.2, 0.12, 3.04],
      [1.87, 0.24, 2.72],
      [1.52, 0.34, 2.41],
    ])
      box(oak, 0, (h - support) / 2, d, w, h + support, 0.51);
    // Lit rosette in the attic.
    piece('rod', oak, 0, 3.86, 2.05, 0.59, 0.15, 0.59, 0, 0, PI / 2);
    piece('bulb', butter, 0, 3.86, 2.15, 0.465, 0.465, 0.07);
    for (let j = 0; j < 3; j++) box(chestnut, 0, 3.86, 2.22, 0.065, 0.97, 0.072, (j * PI) / 3);
    piece('light', 0xff8f26, 0, 3.86, 2.28, 2.55, 2.55, 1);
    box(0xa33839, side * 1.47, 5.02, -0.91, 0.73, 2.34, 0.73);
    box(oak, side * 1.47, 6.18, -0.91, 0.93, 0.21, 0.94);
    box(snow, side * 1.47, 6.31, -0.91, 0.98, 0.14, 0.95);
    chimneys.push({ point: new V(side * 1.47, 6.42, -0.91).applyMatrix4(frame.matrix), scale });
  }

  chalet(-10, 40, 0.98, 0.54, 0xc82747);
  chalet(11, 37, 0.91, -0.44, 0x0c8b87);
  for (const [x, z, s] of [
    [-15, 37, 1.55],
    [-14, 42, 0.93],
    [-7.1, 35.9, 1.18],
    [-16, 46, 1.12],
    [6.65, 35.7, 0.88],
    [15, 39, 1.38],
    [12.9, 42, 0.89],
    [16, 45, 1.5],
  ])
    tree(x, z, s);
  for (const s of [-1, 1]) {
    chalet(s * 41, 25, 0.78, -s * 0.75, s > 0 ? red : spruce);
    chalet(s * 26, -40, 0.69, -s * 0.32, s > 0 ? 0x305bc8 : red);
    for (const [x, z, m] of [
      [35, 19, 1.15],
      [37, 19.5, 1.66],
      [43, 19, 1.43],
      [46, 20, 1.8],
      [48, 24, 1.27],
      [49, 27, 0.73],
      [35, 32, 0.96],
      [36.6, 34, 1.38],
      [44, 33, 1.01],
      [47, 34, 1.66],
      [23, -45, 1.1],
      [26, -46, 1.38],
      [31, -41, 1.18],
      [30.4, -37, 0.8],
      [22, -35, 0.95],
    ])
      tree(s * x, z, m * (s > 0 ? 1 : 0.9));
  }

  function lamp(x, z, height) {
    const y = ground(x, z);
    at(x, y, z);
    shade(2.1);
    piece('ball', snow, 0.04, 0.05, -0.08, 0.41, 0.19, 0.4);
    piece('ball', snow, 0.36, 0.065, -0.14, 0.24, 0.14, 0.23);
    piece('rod', midnight, 0, height * 0.5, 0, 0.072, height, 0.072);
    piece('rod', midnight, 0, 0.24, 0, 0.18, 0.48, 0.18);
    piece('rod', butter, 0, 0.5, 0, 0.146, 0.1, 0.146);
    piece('rod', butter, 0, height - 0.13, 0, 0.13, 0.15, 0.13);
    box(midnight, 0, height, 0, 0.49, 0.13, 0.49);
    piece('warm', 0xffdc5d, 0, height + 0.37, 0, 0.35, 0.64, 0.35);
    for (const s of [-1, 1])
      for (const k of [-1, 1]) box(midnight, s * 0.19, height + 0.36, k * 0.19, 0.036, 0.69, 0.036);
    piece('cone', midnight, 0, height + 0.86, 0, 0.46, 0.42, 0.46, 0, 0.38);
    piece('cone', snow, 0, height + 0.99, 0, 0.41, 0.42, 0.41, 0, 0.38);
    piece('light', 0xff9a27, 0, height + 0.37, 0.21, 2.3, 2.3, 1);
    return new V(x, y + height, z);
  }
  function garland(a, b) {
    at(0, 0, 0);
    let previous = a;
    for (let i = 1; i <= 16; i++) {
      const p = a.clone().lerp(b, i / 16);
      p.y -= 0.91 * sin((i * PI) / 16);
      beam(midnight, previous, p, 0.017);
      if (i % 2) fairy(p.x, p.y - 0.1, p.z, i >> 1);
      previous = p;
    }
  }
  garland(lamp(-4.65, 35.65, 3.15), lamp(-5.3, 43.43, 3.36));
  garland(lamp(4.64, 35.65, 3.15), lamp(7.6, 38.93, 3.45));

  // A small guide waves at the landing above the luge trail.
  at(-5.08, ground(-5.08, 39.86), 39.86, 0.94, 0.46);
  shade(2.8);
  piece('round', snow, 0, 0.65, 0, 0.82, 0.75, 0.82);
  piece('round', snow, 0, 1.67, 0, 0.63, 0.61, 0.63);
  piece('round', red, 0, 1.185, 0, 0.64, 0.15, 0.65);
  box(red, 0.31, 0.98, 0.687, 0.23, 0.67, 0.092, 0.13);
  box(butter, 0.34, 0.78, 0.74, 0.24, 0.087, 0.033, 0.13);
  for (const s of [-1, 1]) {
    piece('ball', midnight, s * 0.23, 1.77, 0.57, 0.068, 0.084, 0.063);
    piece('ball', 0xff8286, s * 0.38, 1.61, 0.484, 0.099, 0.063, 0.043);
    const hand = new V(s * 0.97, 1.19 + s * 0.23, 0);
    beam(oak, new V(s * 0.62, 0.84, 0), hand, 0.058);
    piece('ball', red, hand.x, hand.y, 0, 0.147, 0.194, 0.15, s * 0.45);
  }
  const raisedArm = new Map([
    [shapes.rod.geo, shapes.rod.items.length - 1],
    [shapes.ball.geo, shapes.ball.items.length - 1],
  ]);
  const shoulder = frame.matrix.clone().multiply(new T.Matrix4().makeTranslation(0.62, 0.84, 0));
  const inverse = shoulder.clone().invert();
  const rotation = new T.Matrix4(),
    gesture = new T.Matrix4();
  for (const h of [0.61, 0.91]) piece('ball', midnight, 0, h, 0.796, 0.066);
  piece('cone', 0xff6d17, 0, 1.64, 0.8, 0.125, 0.51, 0.125, 0, 0, PI / 2);
  piece('round', 0x19a6c4, 0, 2.1, 0, 0.617, 0.49, 0.613);
  piece('rod', midnight, 0, 2.022, 0, 0.65, 0.176, 0.65);
  piece('ball', red, 0, 2.664, 0, 0.206);

  // Snowballs and little footprints beside the guide.
  for (const [x, z, r] of [
    [-0.67, 0.22, 0.21],
    [-0.96, 0.28, 0.19],
    [-0.82, 0.33, 0.31],
  ]) {
    piece('ball', snow, x, r * 0.63, z, r);
  }
  for (let i = 0; i < 8; i++) {
    const x = -5.15 - i * 0.393,
      z = 40.8 + i * 0.48 + 0.17 * (i % 2);
    at(x, ground(x, z), z, 1, -0.66);
    piece('ball', 0x85bfde, 0, 0.009, 0, 0.091, 0.022, 0.145);
  }
  const wave = [];
  for (const { geo, mat, items } of Object.values(shapes)) {
    const mesh = new T.InstancedMesh(geo, mat, items.length);
    items.forEach(([m, tint], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color.set(tint));
    });
    mesh.receiveShadow = !!mat.isMeshLambertMaterial;
    mesh.castShadow = geo === shapes.box.geo || geo === shapes.tree.geo || geo === shapes.round.geo;
    if (raisedArm.has(geo)) {
      const index = raisedArm.get(geo);
      wave.push({ mesh, index, rest: items[index][0] });
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    }
    items.length = 0;
    group.add(mesh);
  }
  // Wind carries little puffs away from the chimneys. Reuse geometry and transform every frame.
  const smoke = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xd9eaff, transparent: true, depthWrite: false, opacity: 0.37 }),
    chimneys.length * 6,
  );
  smoke.instanceMatrix.setUsage(T.DynamicDrawUsage);
  smoke.frustumCulled = false;
  group.add(smoke);
  let waving = false;
  function tick(time, p) {
    const near = p && Math.hypot(p.x + 5.08, p.y - 10, p.z - 39.86) < 10;
    if (near || waving) {
      const angle = near ? 0.26 * sin(4 * time) : 0;
      gesture.copy(shoulder).multiply(rotation.makeRotationZ(angle)).multiply(inverse);
      for (const { mesh, index, rest } of wave) {
        mesh.setMatrixAt(index, transform.matrix.multiplyMatrices(gesture, rest));
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(index * 16, 16);
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
    waving = near;
    chimneys.forEach(({ point, scale }, i) => {
      for (let j = 0; j < 6; j++) {
        const u = (time * 0.23 + i * 0.37 + j / 6) % 1;
        const radius = scale * (0.15 + 0.43 * sin(u * PI)) * (1 - u ** 6);
        transform.position.copy(point);
        transform.position.y += scale * 3.77 * u;
        transform.position.x += scale * (u * u * 3 + 0.16 * sin(8 * u + i));
        transform.scale.set(radius * 1.23, radius, radius);
        transform.rotation.set(i, j, time * 0.5);
        transform.updateMatrix();
        smoke.setMatrixAt(i * 6 + j, transform.matrix);
      }
    });
    smoke.instanceMatrix.needsUpdate = true;
    aura.opacity = 0.62 + 0.07 * sin(time * 1.72);
  }
  tick(0);
  // Inverse chalet transform, then sample the snow, ridge cap and brick chimney.
  tick.floor = (x, z) => {
    for (const house of cabins) {
      const dx = x - house.x,
        dz = z - house.z;
      if (Math.abs(dx) > 4.5 || Math.abs(dz) > 4.5) continue;
      const u = (dx * house.c - dz * house.s) / house.scale;
      const v = (dx * house.s + dz * house.c) / house.scale;
      if (Math.abs(u) > 3.28 || Math.abs(v) > 2.76) continue;
      const chimney = Math.abs(u - house.side * 1.47) < 0.49 && Math.abs(v + 0.91) < 0.475;
      const slope = 4.37 + 0.21 / cos(roofPitch) + (1.565 - Math.abs(u)) * Math.tan(roofPitch);
      return house.y + house.scale * (chimney ? 6.38 : Math.min(6, slope));
    }
    return -Infinity;
  };
  return tick;
}
