import * as T from 'three';
import { glow, group, kit } from './expedition.js';
import { point, places, height } from './swiss-map.js';
import { reduced } from './camera.js';

const { sin, cos, PI } = Math;
const butter = 0xffc326,
  cream = 0xfff2d3,
  red = 0xe83944,
  cocoa = 0x662d24,
  pink = 0xe83383,
  gold = 0xffa51b,
  teal = 0x078c94,
  dark = 0x312c43;

function cheeseSign(parent, piece) {
  // A wedge of Emmental with eyes on both cut faces.
  const face = new T.Shape();
  face.moveTo(-4, 0);
  face.lineTo(3.4, 0);
  face.quadraticCurveTo(4.4, 1.8, 3.4, 4);
  face.closePath();
  const sign = new T.Mesh(
    new T.ExtrudeGeometry(face, { depth: 3, bevelThickness: 0.1, bevelSize: 0.09, bevelSegments: 2 }),
    new T.MeshStandardMaterial({ color: butter }),
  );
  sign.position.set(0, 9.7, 3.7);
  sign.rotation.x = -PI / 2;
  parent.add(sign);
  for (const [x, y, r] of [
    [-3, 1, 0.62],
    [-1.95, 2.1, 1.08],
    [-0.4, 0.95, 0.94],
    [0.76, 2.15, 0.7],
    [2.25, 1.36, 1.46],
    [3.1, 2.66, 0.35],
  ]) {
    piece('oval', 0xd96b12, x, 9.7 + y, 3.8, r, r, 0.14);
    piece('oval', 0xff9710, x + 0.05, 9.64 + y, 3.85, 0.86 * r, 0.86 * r, 0.09);
  }
  for (const [x, z, r] of [
    [-1.6, 3, 0.6],
    [0.6, 2.4, 1.3],
    [2.8, 1, 0.86],
    [2.5, 3, 0.55],
  ])
    piece('oval', 0xf48b11, x, 12.81, z, r, 0.07, r);
}

function chocolateSign(piece) {
  piece('box', cocoa, 0, 10.6, 2, 6.6, 7.8, 1.1);
  for (let i = -1; i <= 1; i++)
    for (let j = 0; j < 2; j++) {
      piece('box', 0x914029, 2.08 * i, 11.3 + 2.03 * j, 2.6, 1.95, 1.9, 0.45);
      piece('box', 0xb4522e, 2.08 * i, 11.3 + 2.03 * j, 2.85, 1.6, 1.52, 0.18);
    }
  piece('box', pink, 0, 9.12, 2, 6.93, 2.6, 2.03);
  piece('box', cream, 0, 10.36, 2, 6.99, 0.32, 2.12);
  for (let i = -4; i <= 4; i++) piece('box', cream, i * 0.75, 10.42, 3.04, 0.63, 0.63, 0.12, PI / 4);
}

// Match the village cutaways, including the moving objects inside each building.
function cutaway(node, cut) {
  if (node.userData.cut === cut) return;
  node.userData.cut = cut;
  node.traverse(({ material }) => {
    if (!material) return;
    material.transparent = cut;
    material.opacity = cut ? 0.09 : 1;
    material.depthWrite = !cut;
  });
}

function barnRoof(piece) {
  for (const s of [-1, 1]) {
    piece('box', red, s * 4.86, 10, 0, 10.96, 0.8, 11, -s * 0.426);
    piece('box', cream, s * 4.86, 10, 5.56, 10.96, 0.46, 0.28, -s * 0.426);
    piece('box', cream, 0, 10.25, 4.92, 4.66, 0.35, 0.34, (s * PI) / 4);
  }
  for (let i = -8; i <= 8; i++) {
    const h = 4 - 0.45 * Math.abs(i);
    piece('box', i % 2 ? 0xa64e2a : 0xb86038, i, 8 + h / 2, 0, 1, h, 9.24);
  }
  piece('box', cream, 0, 12.41, 0, 0.62, 0.56, 11.38);
}

// Two delivery windows at the ends conceal the production line's wrap point.
function factory(root, x, z, sweets, scale = 1) {
  const shop = group(root);
  shop.position.copy(point(x, z));
  shop.scale.setScalar(scale);
  const { piece, bake } = kit(shop);
  const barn = scale < 1;
  const color = sweets ? pink : red,
    edge = sweets || barn ? cocoa : teal;
  piece('box', sweets ? 0xffbead : cream, 0, 2.6, 0, 18, 10, 9);
  piece('box', edge, 0, 7.7, 0, 19, 0.68, 10);
  piece('box', color, 0, 8.05, 0, 18.3, 0.24, 9.4);
  if (barn) barnRoof(piece);
  else {
    piece('box', edge, 0, 8.66, 1.4, 8.2, 1.4, 6);
    piece('box', butter, 0, 9.42, 1.4, 8.5, 0.37, 6.15);
    if (sweets) chocolateSign(piece);
    else cheeseSign(shop, piece);
  }

  for (const s of [-1, 1]) {
    piece('box', edge, s * 8.83, 3.45, 0, 0.49, 8.36, 9.52);
    for (let i = 0; i < 3; i++) {
      const wx = s * (2.45 + i * 2.37);
      piece('box', edge, wx, 5.84, 4.52, 1.94, 2.64, 0.3);
      piece('box', glow(0xffed96), wx, 5.85, 4.7, 1.59, 2.28, 0.15);
      piece('box', cream, wx, 5.85, 4.8, 0.12, 2.34, 0.1);
      piece('box', cream, wx, 6.12, 4.81, 1.68, 0.14, 0.1);
      piece('box', edge, s * 9, 4.5, i * 2.6 - 2.6, 0.24, 3.3, 1.86);
      piece('box', glow(0xffd25c), s * 9.15, 4.5, i * 2.6 - 2.6, 0.12, 2.88, 1.49);
    }
    piece('box', color, s * 7.54, 1.25, 5.92, 2.65, 5.5, 3.05);
    piece('box', dark, s * 7.54, 2.1, 7.47, 2.21, 2.9, 0.14);
    for (let i = 0; i < 4; i++)
      piece('box', i % 2 ? edge : cream, s * 7.54, 3.45 - i * 0.29, 7.6, 2.23, 0.25, 0.13);
  }
  piece('log', red, 0, 5.98, 4.95, 3.38, 0.73, 3.38, 0, PI / 2);
  piece('box', 0xffffff, 0, 5.98, 5.36, 2.15, 0.66, 0.2);
  piece('box', 0xffffff, 0, 5.98, 5.36, 0.66, 2.15, 0.2);
  for (let i = -9; i <= 9; i++) {
    const tint = i % 2 ? color : cream;
    piece('box', tint, i, 4, 5.91, 1, 0.32, 3.75, 0, 0.15);
    piece('oval', tint, i, 3.68, 7.73, 1.05, 0.86, 0.46);
  }

  // Milk silos and a banded chimney.
  const metal = sweets ? 0xffbd59 : 0xaed8e5;
  for (let i = 0; i < 2; i++) {
    const tx = -10.64,
      tz = i * 4 - 2,
      top = 9.7 - i * 2.6;
    piece('log', metal, tx, top / 2 - 1, tz, 3.61, top + 2, 3.61);
    piece('oval', metal, tx, top, tz, 3.61, 2.8, 3.61);
    piece('log', color, tx, top + 0.07, tz, 3.78, 0.44, 3.78);
    piece('log', edge, tx, top + 1.48, tz, 1.4, 0.35, 1.4);
    for (let j = 0; j < 3; j++) piece('log', edge, tx, top - j * 2.18 - 1.24, tz, 3.67, 0.17, 3.67);
  }
  piece('log', edge, 8.08, 7, -2.14, 2.43, 14.4, 2.43);
  for (let j = 0; j < 6; j++) piece('log', j % 2 ? color : cream, 8.08, 8.5 + j, -2.14, 2.57, 1, 2.57);
  piece('log', edge, 8.08, 14.06, -2.14, 3.12, 0.68, 3.12);
  piece('box', edge, 0, 0.37, 6.13, 13.2, 1.81, 2.4);
  piece('box', dark, 0, 1.35, 6.13, 13.2, 0.25, 2.4);
  for (let i = -5; i <= 5; i++) piece('log', metal, i * 1.1, 0.94, 7.4, 0.57, 0.17, 0.57, 0, PI / 2);
  bake();

  const belt = group(shop),
    items = kit(belt);
  for (let i = 0; i < 6; i++) {
    const bx = 2.6 * i;
    if (sweets) {
      items.piece('box', cocoa, bx, 1.72, 6.2, 1.98, 0.49, 1.56);
      for (const s of [-1, 1])
        for (const q of [-1, 1])
          items.piece('box', 0xae5736, bx + s * 0.49, 2.03, 6.2 + q * 0.4, 0.88, 0.22, 0.69);
    } else {
      items.piece('log', butter, bx, 1.92, 6.2, 1.89, 0.9, 1.89);
      items.piece('log', gold, bx, 1.94, 6.2, 1.92, 0.17, 1.92);
      items.piece('oval', 0xc87c11, bx - 0.32, 2.38, 6.31, 0.43, 0.04, 0.43);
    }
  }
  items.bake();
  const steam = group(shop),
    puffs = kit(steam);
  for (let j = 0; j < 4; j++)
    puffs.piece(
      'oval',
      j % 2 ? cream : 0xffffff,
      j * 0.42,
      j * 1.18,
      0,
      1.28 + j * 0.52,
      1.38 + j * 0.26,
      1.3 + j * 0.31,
    );
  puffs.bake();
  return (p, time) => {
    const behind =
      Math.abs(p.x - x) < 12.5 * scale &&
      p.z < z + 8.15 * scale &&
      p.z > z - 7 * scale - 12 &&
      p.y < shop.position.y + 15 * scale;
    cutaway(shop, behind);
    belt.position.x = -7.8 + ((time * 1.34) % 2.6);
    steam.position.set(8.08 + 0.39 * sin(time * 1.7 + x), 14.9 + 0.43 * cos(time * 1.82), -2.14);
    steam.rotation.z = 0.24 * sin(time + x);
  };
}

// A continuous glossy curtain wraps each bowl. Droplets leap higher when visited.
function fountain(root, x, z, size) {
  const base = group(root);
  base.position.copy(point(x, z));
  base.scale.setScalar(size);
  const { piece, bake } = kit(base);
  piece('log', pink, 0, 0, 0, 6.14, 1.56, 6.14);
  piece('log', cream, 0, 0.24, 0, 6.24, 0.23, 6.24);
  piece('log', gold, 0, 0.82, 0, 6.4, 0.24, 6.4);
  piece('log', cocoa, 0, 0.96, 0, 5.83, 0.24, 5.83);
  const glaze = new T.MeshStandardMaterial({ color: 0x944025, roughness: 0.19 });
  for (let i = 0; i < 3; i++) {
    const r = 2.1 - 0.55 * i,
      h = 1 + i * 1.72;
    const profile = [
      [r + 0.08, 0],
      [r - 0.09, 0.52],
      [r, 1.17],
      [r, 1.32],
      [r - 0.13, 1.54],
      [r - 0.6, 1.75],
      [0, 1.76],
    ];
    const flow = new T.Mesh(
      new T.LatheGeometry(
        profile.map(([a, b]) => new T.Vector2(a, b)),
        32,
      ),
      glaze,
    );
    flow.position.y = h;
    base.add(flow);
    piece('log', gold, 0, h + 1.15, 0, r * 2 + 0.15, 0.14, r * 2 + 0.15);
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6 + i;
      piece(
        'oval',
        j % 3 ? 0x823419 : 0xb95c31,
        sin(a) * r,
        h + 0.95,
        cos(a) * r,
        0.32,
        0.82 + 0.6 * sin(7 * j),
        0.32,
      );
    }
  }
  piece('oval', cream, 0, 6.15, 0, 1.4, 0.65, 1.4);
  piece('oval', red, 0, 6.76, 0, 1, 1, 1);
  piece('oval', 0x379047, 0.28, 7.3, 0, 0.36, 0.91, 0.32, -0.7);
  bake();
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(0.14, 8, 6),
    new T.MeshStandardMaterial({ roughness: 0.22 }),
    24,
  );
  for (let i = 0; i < drops.count; i++) drops.setColorAt(i, new T.Color(i % 4 ? cocoa : cream));
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
  drops.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 0), 4.6);
  base.add(drops);
  const transform = new T.Object3D();
  return (p, time) => {
    const dist = base.position.distanceTo(p);
    cutaway(
      base,
      Math.abs(p.x - x) < 3.15 * size &&
        p.z < z + 3 * size &&
        p.z > z - 10 &&
        p.y < base.position.y + 7 * size,
    );
    if (dist > 100 && time > 0) return;
    const surge = 1 - T.MathUtils.smoothstep(dist, 2, 10);
    for (let i = 0; i < drops.count; i++) {
      const angle = i * 2.4 + time * 0.34;
      const t = (time * (1 + 0.18 * sin(i)) + i * 0.231) % 1;
      const r = 2.1 + t * 0.83,
        arc = 4 * t * (1 - t);
      transform.position.set(
        r * sin(angle),
        1.04 + arc * (0.8 + 0.38 * cos(i) + surge * 2.65),
        r * cos(angle),
      );
      transform.scale.set(0.84, 1 + 0.69 * Math.abs(2 * t - 1), 0.84);
      transform.updateMatrix();
      drops.setMatrixAt(i, transform.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}

function cow(root, x, z, angle, size, spots) {
  const calf = group(root),
    origin = point(x, z);
  calf.position.copy(origin);
  calf.scale.setScalar(size);
  const { piece, bake } = kit(calf);
  const muzzle = 0xff99a1;
  piece('oval', cream, 0, 1.23, 0, 1.68, 1.7, 2.52);
  piece('oval', spots, 0.03, 1.42, -0.57, 1.59, 1.34, 1.46);
  piece('oval', spots, -0.35, 1.44, 0.36, 1.08, 1.02, 1.04);
  piece('oval', red, 0, 1.34, 0.86, 1.47, 1.45, 0.57);
  piece('oval', cream, 0, 1.72, 1.14, 1.87, 1.73, 1.42);
  piece('oval', spots, 0.4, 1.95, 1.32, 1.16, 1.36, 1.04);
  piece('oval', muzzle, 0, 1.39, 1.8, 1.75, 0.98, 0.85);
  piece('cone', butter, 0, 0.83, 1.29, 0.57, 0.65, 0.57);
  piece('oval', gold, 0, 0.54, 1.29, 0.35, 0.23, 0.35);
  piece('oval', spots, 0, 1.11, -1.25, 0.11, 1.13, 0.14, 0, 0.27);
  piece('oval', spots, 0, 0.58, -1.41, 0.28, 0.45, 0.32);
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      piece('box', cream, 0.46 * s, 0.59, 0.65 * f, 0.42, 0.9, 0.46);
      piece('box', dark, 0.46 * s, 0.16, 0.65 * f, 0.45, 0.31, 0.49);
    }
    piece('cone', butter, s * 0.56, 2.59, 1.1, 0.37, 0.75, 0.34, -s * 0.31);
    piece('oval', spots, s * 0.97, 2.13, 1.16, 0.83, 0.5, 0.38, s * 0.24);
    piece('oval', muzzle, s * 0.99, 2.13, 1.27, 0.53, 0.27, 0.25, s * 0.24);
    piece('oval', 0xffffff, s * 0.41, 2, 1.7, 0.48, 0.63, 0.36);
    piece('oval', dark, s * 0.39, 1.99, 1.85, 0.29, 0.45, 0.21);
    piece('oval', 0xffffff, s * 0.36, 2.1, 1.95, 0.104);
    piece('oval', 0xa84b4e, s * 0.36, 1.49, 2.18, 0.19, 0.16, 0.12);
  }
  bake();

  const heart = group(calf),
    love = kit(heart);
  for (const s of [-1, 1]) love.piece('oval', glow(red), s * 0.16, 0.18, 0, 0.51, 0.85, 0.19, -s * 0.66);
  love.bake();
  let attention = 0;
  calf.rotation.y = angle;
  return (p, time, dt) => {
    const dist = origin.distanceTo(p);
    if (dist > 100 && !heart.visible && attention < 0.01) return;
    const facing = dist < 9 && dist > 1.3 ? Math.atan2(p.x - x, p.z - z) : angle;
    const turn = T.MathUtils.euclideanModulo(facing - calf.rotation.y + PI, 2 * PI) - PI;
    const ease = reduced ? 1 : 1 - Math.exp(-dt * 5);
    attention += ((dist < 7 ? 1 : 0) - attention) * ease;
    calf.rotation.y += turn * ease;
    calf.rotation.x = reduced ? 0 : (1 - attention) * 0.067 * (0.5 + sin(time * 2 + x));
    calf.position.y = origin.y + (reduced ? 0 : attention * 0.57 * Math.max(0, sin(time * 6 + x)));
    heart.visible = attention > 0.06;
    heart.scale.setScalar(attention);
    heart.position.y = 3.19 + 0.11 * sin(time * 4);
    heart.rotation.y = -calf.rotation.y;
  };
}

// Soft contact shadows conform to the sloping meadow in a single draw call.
function shadows(root, herd) {
  const positions = [],
    colors = [],
    indices = [];
  for (const [x, z, , size] of herd) {
    const start = positions.length / 3;
    for (let i = 0; i <= 16; i++) {
      const a = (i * PI) / 8;
      const px = i === 16 ? x : x + size * 1.63 * sin(a);
      const pz = i === 16 ? z : z + size * 1.63 * cos(a);
      positions.push(px, height(px, pz) + 0.04, pz);
      colors.push(0.02, 0.08, 0.15, i === 16 ? 0.53 : 0);
      if (i < 16) indices.push(start + 16, start + i, start + ((i + 1) % 16));
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  geo.setIndex(indices);
  root.add(
    new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })),
  );
}

export function swissFood(root) {
  const [x, z] = places.cheese,
    [cx, cz] = places.chocolate,
    [px, pz] = places.pasture;
  const animate = [
    factory(root, x, z - 15, false),
    factory(root, px - 9, pz - 16, false, 0.69),
    factory(root, cx, cz - 16, true),
    fountain(root, cx - 9, cz - 2, 1.09),
    fountain(root, cx + 8, cz - 3, 0.93),
  ];
  const paddock = kit(root);
  for (const line of [-18, 17]) {
    let last;
    for (let n = -2; n <= 3; n++) {
      const post = point(px + line, pz + 3.7 * n);
      paddock.piece('box', cream, post.x, post.y + 0.68, post.z, 0.32, 1.76, 0.32);
      paddock.piece('cone', red, post.x, post.y + 1.71, post.z, 0.56, 0.4, 0.56);
      if (last)
        for (const lift of [0.52, 1.14])
          paddock.beam(
            last.clone().setY(last.y + lift),
            post.clone().setY(post.y + lift),
            0.19,
            cream,
            'box',
          );
      last = post;
    }
  }
  paddock.bake();
  const herd = [
    [px - 7, pz - 2, 0.66, 1.25, dark],
    [px + 6, pz - 3, -0.59, 1.15, 0xa4522d],
    [px - 11, pz + 7, 1.2, 0.92, 0xb05a30],
    [px + 13, pz + 6, -1.49, 1.28, dark],
    [px + 4, pz - 12, 0.4, 0.88, dark],
    [px + 12, pz - 9, -0.81, 1.15, 0x9f4b24],
    [x - 8, z - 3, 0.72, 1.1, dark],
    [x + 10, z - 1, -1, 0.88, 0xbb5c2c],
  ];
  shadows(root, herd);
  for (const calf of herd) animate.push(cow(root, ...calf));
  return {
    tick(p, time, dt = 1 / 60) {
      for (const update of animate) update(p, time, dt);
    },
  };
}
