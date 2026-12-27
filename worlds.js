import { extendRoute } from './expeditions.js';
import { ledge, terrainMaterial, sea, wildlife } from './landscape.js';
import { t } from './i18n.js';
import * as THREE from 'three';

// Digits are the collection order. Letters are optional stepping stones.
// Each entry describes its own footprint, elevation profile and materials.
const designs = [
  [
    'world0',
    ['.345.', '.2a67', '01b98'],
    [0, 1.3, 1.3, 5, 6.3, 5, 2, 2, 0, 1, 1.3, 1.3],
    0x87d9f6,
    0x68bb53,
    0xa55b39,
  ],
  [
    'world1',
    ['..45..', '12367.', '0ba.89'],
    [1, 2, 2, 6, 7, 7, 6, 2, 2, 4, 2, 2],
    0xffda96,
    0xd1944a,
    0x774231,
  ],
  [
    'world2',
    ['678.', '5..9', '432.', '.01.'],
    [0, 1, 5, 6, 7, 11, 12, 16, 17, 0],
    0xffa77e,
    0x577da5,
    0x254368,
  ],
  ['world3', ['.54..', '7632.', '89a10'], [0, 2, 4, 2, 6, 3, 1, 4, 2, 0, 0], 0x32b5cf, 0xffd079, 0x207c92],
  [
    'world4',
    ['...56..', '.23478.', '01...9.'],
    [0, 2, 6, 8, 7, 12, 10, 6, 2, 0],
    0xb0cbff,
    0xe8faff,
    0x4777ac,
  ],
  [
    'world5',
    ['01..56', 'a23.4b', '...987'],
    [0, 1, 4, 4, 4, 8, 8, 4, 1, 0, 0, 6],
    0x302863,
    0x67529e,
    0x27244c,
  ],
  ['world6', ['..45..', '..3678', '012..9'], [0, 0, 1, 1, 4, 4, 1, 1, 0, 0], 0x8be4f3, 0xffcb70, 0xb96c39],
  [
    'world7',
    ['...567', '..34.8', '012..9'],
    [0, 1, 3, 5, 8, 11, 12, 8, 4, 1],
    0xff916d,
    0x714759,
    0x411e33,
  ],
  ['world8', ['..567', '234.8', '10..9'], [1, 1, 4, 1, 5, 2, 6, 2, 3, 0], 0xffd0ed, 0xff90b3, 0xbe578f],
  [
    'world9',
    ['3456', '2..7', '10.8', '...9'],
    [0, 1, 4, 4, 6, 6, 4, 4, 1, 0],
    0xaaa9ec,
    0x8885be,
    0x494171,
  ],
  ['world10', ['..678', '125.9', '034..'], [0, 2, 2, 1, 3, 4, 8, 6, 2, 0], 0xffcf83, 0x9aca59, 0x7d5036],
];
export const names = designs.map((d) => d[0]);

// The cut indices are the edges that separate whole districts on the grid.
const layouts = [
  { rows: ['0123', '...4', '...5', '9876'], cuts: [3, 5] }, // horseshoe
  { rows: ['..45.', '..36.', '01278', '....9'], cuts: [1, 5] }, // switchback
  { rows: ['...78', '..569', '.34..', '12...', '0....'], cuts: [2, 4, 6] }, // stairway
  { rows: ['012..', '..3..', '..4..', '..5..', '..678', '....9'], cuts: [2, 5] }, // two elbows
  { rows: ['..34..', '.125..', '.0.67.', '....89'], cuts: [1, 3, 7] }, // arch
];
function variant(theme, cycle) {
  if ([2, 5, 6, 7].includes(theme)) return null;
  if (cycle === 0 && theme < 3) return null;
  return layouts[(theme - 3 + cycle * 3 + layouts.length) % layouts.length];
}

export function layout(level) {
  const theme = level % designs.length;
  const [nameKey, plan, heights, sky, top, wall] = designs[theme];
  const cycle = Math.floor(level / designs.length);
  const nodes = [];
  const shape = variant(theme, cycle);
  (shape?.rows ?? plan).forEach((line, z) =>
    [...line].forEach((letter, x) => {
      if (letter === '.') return;
      const i = parseInt(letter, 36);
      const size = i === 0 ? 7.6 : 7.25 + ((i * 7 + cycle * 3) % 5) * 0.23;
      const height =
        heights[i] +
        (cycle && i > 0 && theme !== 2 && theme !== 5 ? ((cycle * 3 + i * cycle) % 7) * 0.45 : 0);
      nodes[i] = {
        i,
        x: x * 9 * (cycle % 2 ? -1 : 1),
        z: z * 9,
        y: height,
        w: size,
        d: theme === 1 ? 7.1 : size,
      };
    }),
  );
  // Keep the summit chute outside the buildings.
  if (theme === 2) nodes[9].z = nodes[0].z;

  // Leave a full channel for the raft and keep both docks at water level.
  if (theme === 6) {
    nodes[0].x -= Math.sign(nodes[1].x - nodes[0].x) * 9;
    nodes[1].y = nodes[0].y;
  }

  // Mirror the paths and add a bypass through an unoccupied corner.
  if (cycle % 4 >= 2) for (const n of nodes) n.z *= -1;
  if (cycle && theme !== 2 && theme !== 5) {
    const corners = [];
    for (const a of nodes)
      for (const b of nodes) {
        if (Math.abs(a.x - b.x) !== 9 || Math.abs(a.z - b.z) !== 9) continue;
        if (nodes.some((n) => n.x === a.x && n.z === b.z)) continue;
        corners.push({ x: a.x, z: b.z, y: (a.y + b.y) / 2, w: 5.8, d: 5.8, i: nodes.length });
      }
    if (corners.length) nodes.push(corners[cycle % corners.length]);
  }
  const journeys = extendRoute(nodes, theme, cycle, shape?.cuts);
  return { theme, name: t(nameKey), nodes, sky, top, wall, cycle, journeys };
}

export function scenery(scene, group, world) {
  const { theme, nodes, sky, top, wall, cycle } = world;
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 31, 66);
  const hero = (group.userData.hero = new THREE.Vector3(0, -100, 0));
  const seconds = { value: 0 };
  const batches = new Map(),
    dummy = new THREE.Object3D();
  function part(shape, x, y, z, w, h, d, color, angle = 0) {
    if (!batches.has(shape)) batches.set(shape, []);
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, angle);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    batches.get(shape).push([dummy.matrix.clone(), new THREE.Color(color)]);
  }
  const box = (...args) => part('box', ...args);
  const ball = (...args) => part('rock', ...args);
  function tree(x, y, z, s) {
    box(x, y + s, z, 0.4 * s, 2 * s, 0.4 * s, 0x753b29);
    for (let i = 0; i < 3; i++) {
      const size = (2.7 - i * 0.58) * s;
      if (theme === 4)
        part('pine', x, y + s * (1.6 + i * 0.8), z, size, 2 * s, size, i ? 0xf9ffff : 0x29716e);
      else
        part(
          'leaf',
          x + (i - 1) * 0.52 * s,
          y + (2.2 + i * 0.45) * s,
          z,
          size,
          size,
          size,
          [0x16865a, 0x4ab542, 0xa1d53a][i],
        );
    }
  }
  const roofThickness = 0.46;
  function building(x, y, z, w, d, tint, hasRoof = false) {
    // End the walls at the underside of the roof to avoid coplanar faces.
    const wallTop = hasRoof ? y - roofThickness : y;
    box(x, (wallTop - 12) / 2, z, w, wallTop + 12, d, tint);
    for (let j = 1.5; j < y + 11; j += 2.25) {
      for (let i = -1; i <= 1; i++) {
        const c = (Math.floor(j) + i + cycle) % 3 ? 0x79bad5 : 0xffe186;
        box(x + i * w * 0.29, y - j, z + d / 2, w * 0.17, 1, 0.08, c);
        for (const sign of [-1, 1]) box(x + (sign * w) / 2, y - j, z + i * d * 0.29, 0.08, 1, d * 0.17, c);
      }
      box(x, y - j - 0.8, z, w + 0.14, 0.12, d + 0.14, 0x142947);
    }
  }
  for (const n of nodes) {
    const { x, y, z, w, d, i } = n;
    if (theme === 2) building(x, y, z, w - 0.3, d - 0.3, [wall, 0x93534c, 0x385d82][i % 3], true);
    else if (theme === 1) {
      part('trunk', x, (y - 12.35) / 2, z, 3, y + 11.65, 3, wall);
      for (let k = -3; k <= 3; k++) box(x, y - 0.22, z + k * 0.93, w, 0.36, 0.88, k % 2 ? top : 0xe8aa62);
      for (const sign of [-1, 1]) box(x + sign * 1.65, y - 1.94, z, 0.46, 3.85, 0.46, wall, -sign * 0.75);
    } else if (theme === 4) {
      part('trunk', x, (y - 12) / 2, z, w * 0.94, y + 11.5, d * 0.94, wall);
      for (let j = 0; j < 7; j++) {
        const a = (j * 2 * Math.PI) / 7;
        ball(
          x + Math.cos(a) * w * 0.32,
          y - 3.6 - (j % 3),
          z + Math.sin(a) * d * 0.32,
          3.8,
          7 + (j % 3),
          3.8,
          j % 2 ? 0x628db7 : 0x4777ac,
        );
      }
    } else if (theme === 5) {
      box(x, y - 0.65, z, w - 1, 1, d - 1, wall);
      box(x, y - 0.42, z, w, 0.16, d, i % 2 ? 0x36faff : 0xff559e);
      part('trunk', x, y - 1.6, z, 2, 1.3, 2, 0x3bddeb);
    } else {
      part('stone', x, (y - 12) / 2, z, w - 0.7, y + 11.5, d - 0.7, wall);
      for (let k = 0; k < 4; k++) {
        const c =
          theme >= 6
            ? [wall, new THREE.Color(wall).multiplyScalar(1.38)]
            : theme === 0
              ? [0x874329, 0xbf7043]
              : theme === 3
                ? [0x216381, 0x329e9a]
                : [0x345c95, 0x699ec4];
        part('stone', x, y - 1.22 - k * 1.7, z, w - 0.28 - k * 0.19, 1.76, d - 0.28 - k * 0.19, c[k % 2]);
        for (let j = 0; j < 4; j++)
          ball(
            x + Math.sin(j * 1.57) * w * 0.41,
            y - 1.45 - k * 1.6,
            z + Math.cos(j * 1.57) * d * 0.41,
            1.5,
            2.3,
            1.5,
            c[k % 2],
          );
      }
    }
    if (theme !== 1) {
      part(
        [2, 5, 9].includes(theme) ? 'box' : 'cap',
        x,
        y - roofThickness / 2,
        z,
        w,
        roofThickness,
        d,
        top,
      );
      if ([0, 6, 10].includes(theme)) {
        for (let j = 0; j < 14; j++) {
          const side = j % 2 ? 1 : -1;
          const px = x + side * (w * 0.5 - 0.4),
            pz = z + Math.sin(j * 2.7) * d * 0.36;
          if (Math.abs(pz - z) > 1.3) {
            part('leaf', px, y + 0.11, pz, 0.47, 0.38, 0.51, j % 3 ? 0x399a59 : 0xa8da44);
            ball(px, y + 0.32, pz, 0.18, 0.18, 0.18, j % 2 ? 0xff6ba5 : 0xffe978);
          }
        }
      }
      for (let k = -2; k <= 2; k++) {
        const tint = theme === 0 ? 0x92d64d : theme === 4 ? 0xb7eaff : theme === 3 ? 0xffe395 : 0x8c9cd1;
        box(x + k * w * 0.18, y - 0.4, z + d / 2, 0.7, 0.5 + (k % 2) * 0.28, 0.08, tint);
        if (theme === 0 || theme === 3)
          box(x + k * 0.9, y + 0.012, z + Math.sin(k + i) * 1.6, 0.38, 0.025, 0.18, tint);
      }
    }
    const a = x - w / 2 + 0.68,
      b = z - d / 2 + 0.68;
    if (theme === 6) {
      part('trunk', a, y + 1, b, 0.32, 2.4, 0.32, 0x8d4320);
      for (let j = 0; j < 5; j++)
        ball(
          a + Math.cos(j * 1.26) * 0.76,
          y + 2.2,
          b + Math.sin(j * 1.26) * 0.76,
          1.8,
          0.66,
          1.1,
          0x27aa62,
        );
      box(x + w / 2 - 0.75, y + 0.48, b, 0.96, 0.78, 0.85, 0x8d4320);
      box(x + w / 2 - 0.75, y + 0.6, b, 1, 0.21, 0.9, 0xffbf22);
    } else if (theme === 7) {
      for (let j = 0; j < 3; j++)
        part('pine', a + j * 0.39, y + 0.44, b, 0.68, 1.3 + j * 0.48, 0.68, j === 1 ? 0xffab0b : 0xfe5829);
      box(x, y - 0.68, z, w - 0.19, 0.18, d - 0.15, 0xff5b16);
    } else if (theme === 8) {
      part('trunk', a, y + 0.98, b, 0.17, 2, 0.17, 0xffffff);
      ball(a, y + 2, b, 1.6, 1.6, 0.59, i % 2 ? 0x43f4eb : 0xff6081);
      ball(a, y + 2, b + 0.16, 1.05, 1.05, 0.51, 0xffeddd);
      ball(a, y + 2, b + 0.32, 0.53, 0.53, 0.32, 0xdf4372);
    } else if (theme === 9) {
      part('trunk', a, y + 0.85, b, 1.5, 2, 1.5, 0xb0aade);
      part('pine', a, y + 2.45, b, 1.92, 1.6, 1.92, 0xb83b6c);
      box(a, y + 3.46, b, 0.08, 1.1, 0.08, 0xffce44);
      part('flag', a + 0.38, y + 3.8, b, 0.8, 0.42, 0.1, 0xffbf22);
      box(a, y + 1, b + 0.74, 0.27, 0.54, 0.06, 0x252447);
    } else if (theme === 10) {
      ball(a, y + 0.68, b, 1.4, 1.1, 1.7, 0x279c78);
      ball(a, y + 1.23, b + 0.6, 1.12, 1, 1.04, 0x68ce71);
      for (const sign of [-1, 1]) {
        ball(a + sign * 0.26, y + 1.4, b + 1, 0.18, 0.23, 0.19, 0x231635);
        ball(a + sign * 0.39, y + 0.27, b + 0.3, 0.45, 0.6, 0.46, 0x208464);
      }
      for (let j = 0; j < 4; j++)
        part('pine', a, y + 1.19, b - 0.72 + j * 0.31, 0.45, 0.58, 0.45, 0xff8334);
    } else if (theme === 0 || theme === 4) {
      tree(a, y, b, 0.71);
      for (let j = 0; j < 4; j++) {
        const u = x + w / 2 - 0.6 - j * 0.29;
        ball(u, y + 0.2, b, 0.58, 0.48, 0.56, 0x22855a);
        ball(u, y + 0.48, b, 0.26, 0.26, 0.26, j % 2 ? 0xff5275 : 0xffe239);
      }
    } else if (theme === 2) {
      box(a, y + 0.46, b, 1.25, 0.92, 1.25, 0xc0d6df);
      for (let j = 0; j < 5; j++) box(a, y + 0.94, b - 0.4 + 0.2 * j, 0.94, 0.04, 0.09, wall);
      box(a + 0.6, y + 1, b, 0.06, 2, 0.06, 0x273446);
      ball(a + 0.6, y + 2, b, 0.22, 0.22, 0.22, 0xff3446);
    } else if (theme === 3) {
      for (let j = -2; j <= 2; j++)
        ball(
          a + 0.28 * j,
          y + 0.5,
          b,
          0.34,
          2 - 0.3 * Math.abs(j),
          0.36,
          j % 2 ? 0xff5643 : 0xff86ac,
          -j * 0.3,
        );
    } else if (theme === 1) {
      for (let j = 0; j < 3; j++) ball(a + j * 0.42, y + 0.33, b, 0.9, 1.1, 0.94, 0x56ad31);
      part('trunk', a, y + 0.62, b, 0.22, 1.24, 0.22, 0xffe8a7);
      ball(a, y + 1.3, b, 1.1, 0.64, 1.1, 0xff4526);
    } else {
      for (let j = 0; j < 3; j++) box(a + 0.36 * j, y + 0.5, b, 0.2, 1.9 - j * 0.42, 0.2, 0x53fff4);
    }
  }
  const xs = nodes.map((n) => n.x),
    zs = nodes.map((n) => n.z);
  const min = Math.min(...xs),
    max = Math.max(...xs),
    back = Math.min(...zs);
  for (let i = 0; i < 40; i++) {
    const x = i < 20 ? min - 15 + i * 4 : i % 2 ? min - 19 : max + 19;
    const z = i < 20 ? back - 21 - (i % 3) * 3 : back + (i - 20) * 2;
    const h = 7 + 6 * Math.cos(i * 13.4);
    if (theme === 2) building(x, h, z, 4, 5, 0x58446c);
    else if ([0, 1, 4, 6, 10].includes(theme)) tree(x, -9, z, 2 + h * 0.21);
    else if (theme === 3) part('pine', x, -6, z, 7, h * 2, 7, wall);
    else ball(x, h, z, 0.48, 0.48, 0.48, 0xb6efff);
  }
  if (theme === 2)
    for (const z of new Set(nodes.map((n) => n.z))) {
      box((min + max) / 2, -5.69, z + 4.5, max - min + 50, 0.29, 1.8, 0x29354d);
      for (let i = min - 24; i < max + 24; i += 3) box(i, -5.53, z + 4.5, 1.37, 0.04, 0.063, 0xffcb43);
    }
  const surface = sea(group, theme);
  const actors = wildlife(group, world);
  for (const [shape, items] of batches) {
    const geo =
      shape === 'flag'
        ? new THREE.BoxGeometry(1, 1, 1, 8, 1, 1)
        : shape === 'cap' || shape === 'stone'
          ? ledge()
          : shape === 'box'
            ? new THREE.BoxGeometry()
            : shape === 'pine'
              ? new THREE.ConeGeometry(0.5, 1, 7)
              : shape === 'trunk'
                ? new THREE.CylinderGeometry(0.48, 0.5, 1, 9)
                : new THREE.DodecahedronGeometry(0.5);
    const mesh = new THREE.InstancedMesh(geo, terrainMaterial(hero, seconds, shape), items.length);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    items.forEach(([matrix, c], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, c);
    });
    group.add(mesh);
  }
  const fish = [];
  if (theme === 3)
    for (let i = 0; i < 14; i++) {
      const f = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 10, 7),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff9238 : 0xffdc4f }),
      );
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.65, 3), f.material);
      tail.position.x = -0.58;
      tail.rotation.z = -Math.PI / 2;
      f.add(tail);
      f.scale.set(1.45, 0.82, 0.6);
      f.position.set(0, -1 - (i % 4), i * 2);
      group.add(f);
      fish.push(f);
    }
  const motes = [];
  if ([1, 3, 4, 5, 7, 8].includes(theme)) {
    const geo = new THREE.BufferGeometry();
    for (let i = 0; i < 400; i++)
      motes.push(
        min - 6 + ((i * 37.71) % (max - min + 12)),
        ((i * 7.31) % 25) - 8,
        back - 7 + ((i * 1.67) % 36),
      );
    geo.setAttribute('position', new THREE.Float32BufferAttribute(motes, 3));
    const cloud = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: theme === 7 ? 0xffac20 : theme === 1 ? 0xffea65 : 0xdeffff,
        size: theme === 3 ? 0.14 : 0.08,
        transparent: true,
        opacity: 0.73,
      }),
    );
    group.add(cloud);
    const tick = (animate) => {
      const points = geo.attributes.position;
      for (let i = 0; i < points.count; i++) {
        points.setY(
          i,
          ((((motes[i * 3 + 1] + 8 + animate * (theme === 4 ? -1.4 : 1.15)) % 25) + 25) % 25) - 8,
        );
        points.setX(i, motes[i * 3] + 0.36 * Math.sin(animate + i));
      }
      points.needsUpdate = true;
    };
    group.userData.tick = tick;
  }
  const daylight = new THREE.Color(sky),
    night = new THREE.Color(0x282f5a);
  const ambience = scene.children.find((o) => o.isAmbientLight);
  const clouds = [],
    spray = [];
  if (![3, 5].includes(theme)) {
    for (let i = 0; i < 5; i++) {
      const cloud = new THREE.Group();
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.7 - j * 0.25),
          new THREE.MeshBasicMaterial({ color: 0xffffff }),
        );
        puff.position.set((j - 1) * 1.6, j === 1 ? 0.8 : 0, 0);
        cloud.add(puff);
      }
      cloud.position.set(min + i * 12, 6 + (i % 3), back - 12);
      group.add(cloud);
      clouds.push(cloud);
    }
  }
  if (theme === 0 || theme === 10) {
    const high = nodes.reduce((a, b) => (a.y > b.y ? a : b));
    for (let i = 0; i < 5; i++) {
      const water = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, high.y + 10, 0.3),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0x62eeff : 0x39c8ff }),
      );
      water.position.set(high.x + (i - 2) * 0.39, (high.y - 10) / 2, high.z + high.d / 2 + 0.18);
      group.add(water);
      for (let j = 0; j < 4; j++) {
        const drop = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.66, 0.08),
          new THREE.MeshBasicMaterial({ color: 0xd9fcff }),
        );
        drop.position.copy(water.position);
        drop.position.z += 0.18;
        group.add(drop);
        spray.push({ drop, top: high.y });
      }
    }
    for (let i = 0; i < 5; i++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(6 + i * 0.3, 0.17, 6, 40, Math.PI),
        new THREE.MeshBasicMaterial({ color: [0xb88bfc, 0x55caff, 0x86ef91, 0xffcb66, 0xff7068][i] }),
      );
      arc.position.set(high.x, high.y - 2, back - 7);
      group.add(arc);
    }
  }
  let time = 0;
  return (dt) => {
    time += dt;
    seconds.value = time;
    surface(time);
    actors(time);
    const dusk = (0.74 * (1 - Math.cos(time * 0.077))) / 2;
    if (ambience) ambience.intensity = 0.63 - 0.25 * dusk;
    scene.background.copy(daylight).lerp(night, dusk);
    scene.fog.color.copy(scene.background);
    clouds.forEach((c, i) => (c.position.x = min - 8 + ((time * 0.48 + i * 14) % (max - min + 22))));
    spray.forEach(
      ({ drop, top }, i) => (drop.position.y = top - 0.4 - ((time * 8 + i * 3.47) % (top + 9))),
    );
    group.userData.tick?.(time);
    fish.forEach((f, i) => {
      f.position.x = (min + max) / 2 + 23 * Math.sin(time * 0.25 + i);
      f.rotation.y = Math.cos(time * 0.25 + i) > 0 ? 0 : Math.PI;
    });
  };
}
