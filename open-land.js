import { iceRidge } from './glacier.js';
import { ridgeOrbit } from './ridge-orbit.js';
import { blocks } from './blocks.js';
import * as T from 'three';
import { t } from './i18n.js';
import { animalTrain, animalName, rescueIcon } from './animals.js';
import { rocketModel } from './speedways.js';
import { railwayLoop } from './railway-loop.js';
import { landVariant } from './land-layout.js';
import { makeRide } from './land-rides.js';
import { sea } from './landscape.js';
const V = T.Vector3;
const { sin, cos, PI } = Math;
const { clamp, damp } = T.MathUtils;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const gold = 0xffbb29,
  red = 0xe94339,
  cream = 0xfff1cc;

export function createLandCourse(scene, level, team = [], rescue = () => {}) {
  const group = new T.Group();
  scene.add(group);
  const oldBackground = scene.background,
    oldFog = scene.fog;
  const variant = landVariant(level),
    cycle = Math.floor(level / 11),
    flip = cycle % 2 ? -1 : 1;
  const [sky, grass, rock, top, leaf] = [
    [0x93dfff, 0x83ce50, 0xbe7041, 0xb0ec64, 0x269866],
    [0xa7cdff, 0xd1f2ff, 0x5577a2, 0xffffff, 0x218797],
    [0xffc7ea, 0xffaebc, 0xa04d79, 0xffef9c, 0xaf60d8],
  ][variant];
  scene.background = new T.Color(sky);
  scene.fog = new T.Fog(sky, 36, 82);
  const ocean = sea(group, level % 11);
  const { part, finish } = blocks(group);
  const train = railwayLoop(group, part, variant);
  const spawn = new V(0, 0.6, 12),
    exitPoint = new V(0, 0.6, 8);
  const pads = [],
    surfaces = [],
    bars = [];
  const stationLetters = 'ABCD';
  function mesh(geo, color, x, y, z, parent = group) {
    const obj = new T.Mesh(geo, new T.MeshStandardMaterial({ color }));
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  const winter = variant === 1;
  const halfWidth = winter ? 66 : 35,
    halfDepth = winter ? 52 : 26;
  part(0, -3.3, 0, 2 * halfWidth, 6, 2 * halfDepth, rock);
  part(0, -0.3, 0, 2 * halfWidth, 0.6, 2 * halfDepth, grass);
  for (let i = 0; i < 36; i++) {
    const a = (2 * PI * i) / 36,
      h = 4 + 3 * sin(i * 31 + level);
    const x = (winter ? 100 : 47) * cos(a),
      z = (winter ? 80 : 39) * sin(a);
    part(x, h / 2 - 5, z, 8, 10 + h, 7, rock);
    part(x, h + 0.1, z, 8.2, 0.7, 7.2, top);
  }
  // Pedestrian paths radiate from a central square to the four platforms.
  const path = variant === 1 ? 0x95d1ef : 0xffd690;
  part(0, 0.006, 0, 45, 0.012, 3.8, path);
  part(0, 0.009, 0, 3.8, 0.018, 27, path);
  for (let i = -21; i <= 21; i += 2) {
    part(i, 0.021, 1.8, 0.96, 0.02, 0.1, cream);
    if (Math.abs(i) < 13) part(-1.8, 0.021, i, 0.1, 0.02, 0.96, cream);
  }
  function terrace(x, z, w, d, h, color = top) {
    x *= flip;
    surfaces.push({ x, z, w, d, h });
    part(x, h / 2 - 0.12, z, w, h - 0.15, d, rock);
    part(x, h - 0.16, z, w + 0.08, 0.32, d + 0.08, color);
    for (const s of [-1, 1]) part(x, h - 0.39, z + (s * d) / 2, w, 0.14, 0.08, cream);
  }
  function pad(x, z) {
    x *= flip;
    pads.push({ x, z });
    part(x, 0.125, z, 2.4, 0.25, 2.4, 0x1c3855);
    part(x, 0.26, z, 2.1, 0.09, 2.1, gold);
    for (const s of [-1, 1]) part(x + s * 0.29, 0.32, z, 0.86, 0.06, 0.24, cream).rotation.y = -s * 0.86;
  }
  function hurdle(x, z, axis) {
    const gate = new T.Group();
    group.add(gate);
    gate.rotation.y = axis ? PI / 2 : 0;
    for (let i = -2; i <= 2; i++) part(i, 0.53, 0, 1, 1.02, 0.58, i % 2 ? cream : red, gate);
    bars.push({ gate, x: x * flip, z, axis });
  }
  function bridge(x, z) {
    for (let i = -5; i <= 5; i++) part(x, 0.1, z + i * 0.45, 3.1, 0.2, 0.41, 0xb9703b);
    for (const s of [-1, 1]) {
      part(x + s * 1.52, 0.88, z, 0.12, 0.13, 4.9, cream);
      for (const k of [-2, 0, 2]) part(x + s * 1.52, 0.47, z + k, 0.19, 0.94, 0.19, rock);
    }
  }
  let points;
  if (variant === 0) {
    // River gardens. A shallow ford slows walkers, and both wooden bridges cross it.
    part(0, 0.024, -4, 30, 0.042, 4, 0x1dc4ef);
    for (let k = 0; k < 45; k++)
      part(14 * sin(23 * k), 0.05, -4 + 1.81 * sin(16 * k), 0.54, 0.02, 0.07, 0x95f6ff);
    bridge(-9, -4);
    bridge(9, -4);
    terrace(-12, 6, 7, 5, 1.55);
    terrace(-16, 1, 4, 4, 2.95);
    terrace(10, -9, 6, 5, 1.9);
    terrace(16, -4, 4, 4, 1.35);
    terrace(12, 4, 5, 4, 1.5);
    terrace(8, 4, 3, 3, 3);
    hurdle(-7, 1, true);
    hurdle(4, -9, true);
    pad(-13, 1);
    pad(8, 1);
    points = [
      [-4, 10],
      [-12, 6],
      [-16, 1],
      [-9, -8],
      [0, -11],
      [10, -9],
      [16, -4],
      [12, 4],
      [8, 4],
      [1, 1],
    ];
  } else if (variant === 1) {
    // Two staircases meet at the summit above a lower snowfield.
    for (let i = 0; i < 4; i++) {
      terrace(-15 + i * 4, -5, 4, 4, 1.5 * (i + 1));
      terrace(15 - i * 4, -5, 4, 4, 1.5 * (i + 1));
    }
    terrace(0, -5, 4, 6, 6.6);
    terrace(-10, 6, 9, 5, 1.6);
    terrace(12, 5, 8, 4, 1.5);
    pad(-5, -1);
    pad(5, -1);
    hurdle(-3, 5, true);
    hurdle(11, 0, false);
    points = [
      [-5, 9],
      [-12, 6],
      [-18, 0],
      [-15, -5],
      [-7, -5],
      [0, -5],
      [7, -5],
      [15, -5],
      [15, 5],
      [2, 3],
    ];
  } else {
    // A spiral of cake steps wraps around a tall jumping tower.
    [
      [-9, 6],
      [-13, 2],
      [-13, -3],
      [-9, -7],
      [-4, -8],
      [1, -7],
      [5, -4],
      [5, 1],
      [0, 2],
    ].forEach(([x, z], i) => {
      terrace(x, z, 3.7, 3.7, 1 + i * 0.69, [top, 0x77e4eb, 0xff80bd][i % 3]);
    });
    terrace(13, 1, 6, 7, 1.8);
    pad(-3, 2);
    pad(8, -4);
    hurdle(-5, 3, true);
    hurdle(12, -5, false);
    points = [
      [-5, 9],
      [-9, 6],
      [-13, 2],
      [-9, -7],
      [1, -7],
      [5, -4],
      [0, 2],
      [13, 1],
      [12, -6],
      [0, -12],
    ];
  }
  // The freight yards sit between the two lines, with a different visit order on return trips.
  const yards = [
    [-21, -14.2],
    [21, -14.2],
    [-21, 14.2],
    [21, 14.2],
  ];
  for (const [x, z] of yards) {
    const high = Math.sign(x * z) > 0;
    terrace(x, z, 3.3, 3.3, high ? 2.45 : 1.75, 0xf5b55e);
    terrace(x - Math.sign(x) * 2.6, z + Math.sign(z) * 0.4, 1.9, 1.9, 1, 0xf5b55e);
    for (const k of [-1, 1]) {
      part(x * flip + k * 1.42, 0.84, z, 0.2, 1.68, 3.4, 0x773f32);
      part(x * flip, 0.83, z + k * 1.67, 3.21, 0.17, 0.1, cream).rotation.z = k * 0.41;
    }
  }
  if (variant === 0) points[3] = yards[0];
  if (variant === 1) {
    points[2] = [-46, -10];
    points[8] = [46, -7];
  }
  if (variant === 2) points[8] = yards[1];
  if (cycle % 3 === 1) points[1] = yards[3];
  if (cycle % 3 === 2) {
    points[9] = yards[3];
    points.splice(1, 8, ...points.slice(1, 9).reverse());
  }
  function floor(x, z) {
    let h = 0;
    for (const s of surfaces)
      if (Math.abs(x - s.x) < s.w / 2 + 0.18 && Math.abs(z - s.z) < s.d / 2 + 0.18) h = Math.max(h, s.h);
    if (variant === 0 && Math.abs(z + 4) < 2.5 && Math.abs(Math.abs(x) - 9) < 1.55) h = Math.max(h, 0.2);
    for (const q of train.stations)
      if (Math.abs(q.x - x) < (q.x ? 1.4 : 4.5) && Math.abs(q.z - z) < (q.z ? 1.4 : 4.5))
        h = Math.max(h, 0.2);
    return h;
  }
  const vanes = [];
  for (const side of [-1, 1]) {
    const x = side * 19.3,
      z = side * 4.1;
    if (variant === 0) {
      mesh(new T.CylinderGeometry(1, 1.68, 4.5, 10), cream, x, 2.25, z);
      mesh(new T.ConeGeometry(1.7, 1.7, 10), red, x, 5.25, z);
      part(x, 0.9, z + 1.4, 0.85, 1.8, 0.22, rock);
      const rotor = new T.Group();
      rotor.position.set(x, 3.72, z + 1.67);
      group.add(rotor);
      vanes.push(rotor);
      for (let j = 0; j < 4; j++) {
        const arm = new T.Group();
        rotor.add(arm);
        arm.rotation.z = (PI * j) / 2;
        part(0, 1.37, 0, 0.13, 2.73, 0.14, rock, arm);
        part(0.26, 1.84, 0, 0.41, 1.74, 0.11, cream, arm);
        part(0.26, 2.55, 0, 0.42, 0.25, 0.12, red, arm);
      }
      mesh(new T.SphereGeometry(0.29, 12, 8), gold, 0, 0, 0.12, rotor);
    } else if (variant === 1) {
      for (const k of [-1, 1]) {
        part(x + k * 1.8, 1.97, z, 0.16, 3.94, 0.16, 0x38477b);
        part(x + k * 1.8, 3.8, z, 0.8, 0.7, 0.2, red);
      }
      for (let i = 0; i < 8; i++)
        part(x + (i - 3.5) * 0.45, 3.18, z, 0.45, 0.47, 0.12, i % 2 ? 0x344472 : cream);
    } else {
      part(x, 1.83, z, 0.28, 3.66, 0.28, cream);
      for (let i = 0; i < 4; i++)
        mesh(new T.TorusGeometry(1.25 - i * 0.34, 0.18, 8, 28), i % 2 ? cream : red, x, 3.81, z);
    }
  }
  function tree(x, z, size) {
    const y = floor(x, z);
    part(x, y + size, z, 0.53, 2 * size, 0.53, 0x78462e);
    for (let i = 0; i < 3; i++) {
      const r = size * (2.35 - 0.55 * i);
      part(x, y + size * (1.9 + i * 0.65), z, r, size, r, i === 2 ? top : leaf).rotation.y = i * 0.4;
    }
  }
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      for (let j = 0; j < 5; j++)
        tree(s * (32 + j * 0.5), k * (11 + ((j * 7) % 13)), 1.1 + 0.44 * cos(j + level));
      for (let j = 0; j < 4; j++)
        tree(s * (7 + j * 3), k * (24 + 0.5 * sin(j + cycle)), 1.28 + 0.3 * sin(j));
    }
  }
  for (const [x, z] of [
    [-5, -9],
    [-16, 5],
    [16, 5],
    [7, -7],
    [-4, 5],
  ]) {
    if (floor(x * flip, z) === 0 && !points.some(([a, b]) => Math.hypot(a - x, b - z) < 3))
      tree(x * flip, z, 0.94);
  }
  for (let j = 0; j < 210; j++) {
    const x = sin(j * 38.1 + level) * 20,
      z = cos(j * 61.48) * 12;
    if (Math.abs(x - 6 * flip) < 2.7 && Math.abs(z - 10) < 2) continue;
    if (Math.abs(x) < 2 || Math.abs(z) < 2 || floor(x, z) || (variant === 0 && Math.abs(z + 4) < 2))
      continue;
    part(x, 0.1, z, 0.08, 0.2, 0.08, leaf);
    part(x, 0.24, z, 0.22, 0.16, 0.22, [cream, gold, 0xff5983][j % 3]);
  }
  const ridge = winter ? iceRidge({ group, part, mesh, terrace, tree, pad, flip }) : null;
  const slots = points.map(([x, z]) => new V(x * flip, floor(x * flip, z), z));
  const pet = variant === 0 ? new V(-5 * flip, 0.92, -12) : new V(-2 * flip, 0.92, -11);
  const icon = rescueIcon(level);
  const friends = animalTrain(group, spawn, team, { x: pet.x - 2, y: pet.y - 0.86, z: pet.z + 1.9 }, icon);
  const ring = mesh(new T.TorusGeometry(0.92, 0.1, 8, 32), gold, pet.x, pet.y, pet.z);
  const portal = new T.Group();
  portal.visible = false;
  group.add(portal);
  portal.position.set(exitPoint.x, 1.5, exitPoint.z);
  mesh(new T.TorusGeometry(1.63, 0.19, 10, 40), gold, 0, 0, 0, portal);
  const core = mesh(new T.CircleGeometry(1.57, 40), 0x782ccc, 0, 0, 0, portal);
  core.material.side = T.DoubleSide;
  for (let i = 0; i < 18; i++)
    mesh(new T.OctahedronGeometry(0.11), cream, 0.08 * i * cos(i), 0.08 * i * sin(i), 0.1, portal);
  const launch = new V(6 * flip, 0, 10),
    craft = new T.Group();
  group.add(craft);
  part(launch.x, 0.035, launch.z, 5.1, 0.07, 3.7, 0x394765);
  for (const s of [-1, 1]) part(launch.x, 0.08, launch.z + 1.7 * s, 5, 0.04, 0.16, gold);
  const rocket = rocketModel(craft);
  const orbit = winter ? ridgeOrbit(group, mesh, craft, scene) : null;
  craft.position.copy(launch);
  craft.position.y = 0.79;
  craft.rotation.y = flip === 1 ? 0 : PI;
  const shadow = mesh(new T.RingGeometry(0.69, 0.86, 28), gold, 0, 0, 0);
  shadow.rotation.x = -PI / 2;
  shadow.visible = false;
  const shortcut = makeRide(group, part, variant, flip);
  finish();
  let clock = 0,
    count = 0,
    finished = false,
    rescued = false,
    flying = false;
  let vy = 0,
    grounded = true,
    extraJump = true,
    puzzle = null,
    ticket = false,
    boostCooldown = 0;
  let player = spawn;
  const sparks = Array.from({ length: 12 }, () => mesh(new T.OctahedronGeometry(0.13), gold, 0, 0, 0));
  const origin = new V();
  let age = 1;
  function burst(p) {
    origin.copy(p);
    age = 0;
  }
  function effects(dt) {
    clock += dt;
    age += dt;
    boostCooldown = Math.max(0, boostCooldown - dt);
    ocean(clock);
    ridge?.tick(clock);
    orbit?.effects(clock);
    for (const rotor of vanes) rotor.rotation.z = clock * 0.74;
    ring.rotation.y = clock * 1.6;
    portal.rotation.z = clock * 0.6;
    rocket.tick(dt, flying ? 1 : 0);
    for (const { gate, x, z, axis } of bars) {
      const offset = 2.3 * sin(clock * 1.45 + x + z);
      gate.position.set(x + (axis ? 0 : offset), 0, z + (axis ? offset : 0));
    }
    sparks.forEach((s, i) => {
      s.visible = age < 0.62;
      if (s.visible) {
        s.position.copy(origin).addScaledVector(new V(cos(i * 2.4), 1.6 - 2 * age, sin(i * 2.4)), age * 4);
        s.scale.setScalar(1 - age / 0.62);
      }
    });
  }
  // The striped gates slide across the path. Leave room to retreat when one closes.
  function blocked(x, z, p) {
    if (p.y > 1.6) return false;
    return bars.some(({ gate, axis }) => {
      const q = gate.position;
      const dx = Math.abs(x - q.x),
        dz = Math.abs(z - q.z);
      return (
        dx < (axis ? 0.65 : 2.74) &&
        dz < (axis ? 2.74 : 0.65) &&
        (axis ? dx < Math.abs(p.x - q.x) : dz < Math.abs(p.z - q.z))
      );
    });
  }
  function move(p, delta, jump, dt, glide = false) {
    player = p;
    if (puzzle) return false;
    const passenger = train.aboard;
    train.move(p, dt);
    if (train.aboard) {
      grounded = true;
      vy = 0;
      if (!ticket) puzzle = 'train';
      return false;
    }
    if (passenger) {
      vy = 0;
      grounded = true;
      return false;
    }
    if (shortcut.active) {
      shortcut.move(p, dt);
      grounded = true;
      extraJump = true;
      vy = 0;
      return false;
    }
    if (ridge?.active) {
      ridge.ride(p, dt);
      grounded = extraJump = true;
      vy = 0;
      return false;
    }
    if (orbit?.active) {
      if (orbit.move(p, delta, dt, glide)) burst(p);
      return false;
    }
    const ford = variant === 0 && Math.abs(p.z + 4) < 2 && Math.abs(p.x) < 15 && floor(p.x, p.z) === 0;
    const speed = flying ? (glide ? 3 : 1.9) : ford && grounded ? 0.54 : 1;
    const nx = clamp(p.x + delta.x * speed, -halfWidth + 0.8, halfWidth - 0.8),
      nz = clamp(p.z + delta.z * speed, -halfDepth + 0.8, halfDepth - 0.8);
    if (ridge?.visit(p)) burst(p);
    if (flying) {
      const cruise = winter && (Math.abs(nx) > 30 || Math.abs(nz) > 22) ? 15 : 9.5;
      p.set(nx, damp(p.y, cruise, 5, dt), nz);
      if (delta.x || delta.z) craft.rotation.y = -Math.atan2(delta.z, delta.x);
      craft.position.copy(p);
      craft.position.y -= 1;
      shadow.position.set(nx, floor(nx, nz) + 0.12, nz);
      return false;
    }
    if (jump && (grounded || extraJump)) {
      extraJump = grounded;
      grounded = false;
      vy = 10.6;
    }
    if (!blocked(nx, p.z, p) && floor(nx, p.z) <= p.y - 0.27) p.x = nx;
    if (!blocked(p.x, nz, p) && floor(p.x, nz) <= p.y - 0.27) p.z = nz;
    const ground = floor(p.x, p.z) + 0.6;
    vy -= 22 * dt;
    if (glide) vy = Math.max(-4.3, vy);
    p.y = Math.max(ground, p.y + vy * dt);
    grounded = p.y <= ground + 0.001;
    if (grounded) {
      vy = 0;
      extraJump = true;
      const spring = pads.some((q) => flat(q, p) < 1.07);
      if (!boostCooldown && spring) {
        vy = 19;
        grounded = false;
        boostCooldown = 1;
        burst(p);
      }
    }
    if (!rescued && p.distanceTo(pet) < 1.6) {
      rescued = true;
      ring.visible = false;
      friends.release();
      burst(p);
      rescue(icon);
    }
    return true;
  }
  function atRocket() {
    return flat(player, launch) < 3.15 && player.y < 2;
  }
  function use(p) {
    player = p;
    if (puzzle || finished || shortcut.active || ridge?.active) return;
    if (orbit?.active) {
      orbit.leave(p);
      shadow.visible = true;
      friends.reset(p);
      return;
    }
    if (flying) {
      flying = false;
      shadow.visible = false;
      craft.position.copy(launch);
      craft.position.y = 0.79;
      vy = 0;
      grounded = false;
    } else if (!train.aboard && (ridge?.start(p) || shortcut.start(p))) {
      vy = 0;
    } else if (!train.aboard && atRocket()) {
      flying = true;
      shadow.visible = true;
      grounded = false;
      p.y = Math.max(p.y, 2);
    } else {
      train.use(p);
      vy = 0;
      if (train.aboard && !ticket) puzzle = 'train';
    }
  }
  function canOrbit() {
    return (
      orbit &&
      !orbit.active &&
      !train.aboard &&
      !ridge.active &&
      !shortcut.active &&
      !puzzle &&
      (atRocket() || flying)
    );
  }
  function otherAction() {
    if (orbit?.active) return '🌍 ' + t('orbitBack');
    if (ridge?.active) return '';
    if (flying) return '🪂 ' + t('landHere');
    if (train.aboard)
      return train.waiting ? t('getOff') : train.leaving ? t('stayOn') : t('nextStop', train.destination);
    if (atRocket()) return '🚀 ' + t('takeOff');
    const label = ridge?.label(player) || shortcut.label(player);
    if (label) return label;
    return null;
  }
  function action() {
    const other = otherAction();
    if (other !== null) return other;
    const i = train.near(player);
    if (i < 0) return '';
    return train.calling ? '🚂 ' + t('cancelCall') : t(train.waiting && train.stop === i ? 'train' : 'callTrain');
  }
  let heading = 0;
  const ctx = document.getElementById('map').getContext('2d');
  function guide(p, hints) {
    const { width: w, height: h } = ctx.canvas;
    const cosA = Math.round(cos(heading)),
      sinA = Math.round(sin(heading));
    const mapWidth = 2 * halfWidth + 6,
      mapHeight = 2 * halfDepth + 4;
    const x = (q) => w * (0.5 + (q.x * cosA - q.z * sinA) / (sinA ? mapHeight : mapWidth)),
      y = (q) => h * (0.5 + (q.z * cosA + q.x * sinA) / (sinA ? mapWidth : mapHeight));
    ctx.clearRect(0, 0, w, h);
    if (orbit?.active) {
      ctx.font = '25px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🪐', w / 2, h / 2 + 8);
      ctx.fillText('🚀', w / 2 + p.x * 2, h / 2 + p.z * 2 + 8);
      return orbit.guide();
    }
    const dot = (q, c, r) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x(q), y(q), r, 0, PI * 2);
      ctx.fill();
    };
    if (ridge) {
      ctx.strokeStyle = '#ff84c1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const { point } of ridge.stops) ctx.lineTo(x(point), y(point));
      ctx.closePath();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '16px sans-serif';
      for (const q of ridge.places) ctx.fillText(q.seen ? '⭐' : q.icon, x(q.point), y(q.point) + 5);
      const base = ridge.stops[0].point;
      ctx.fillText('🚡', x(base) - 6, y(base) + 12);
    }
    for (const pair of train.routes)
      pair.forEach(({ points }, i) => {
        ctx.strokeStyle = i ? '#ffcd53' : '#47cfff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (const q of points) ctx.lineTo(x(q), y(q));
        ctx.stroke();
      });
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px sans-serif';
    train.stations.forEach((q, i) => {
      dot(q, '#0e2244', 10);
      ctx.fillStyle = '#fff';
      ctx.fillText(stationLetters[i], x(q), y(q) + 6);
    });
    for (const q of slots.slice(count)) dot(q, '#ffffff', winter ? 2.45 : 3.6);
    if (hints && count < 10) dot(slots[count], '#62ff86', 8);
    if (portal.visible) dot(exitPoint, '#ffd53d', 10);
    if (!rescued) dot(pet, '#ffe87e', 5);
    ctx.fillText('🚀', x(launch), y(launch) + 5);
    ctx.fillText('🚂', x(train.engine.position), y(train.engine.position) + 5);
    dot(p, '#ff542b', 7);
    if (ridge) {
      const location = ridge.guide(p);
      if (location) return location;
      if (flying || atRocket()) return t('ridgeFly');
      if (!count && flat(p, spawn) < 4) return t('ridgeStart');
    }
    if (flying) return t('landControls');
    if (shortcut.active) return '';
    if (train.aboard) return (train.gold ? '🟡 ' : '🔵 ') + t('towards', train.destination);
    if (train.calling) return t('trainRiding');
    if (portal.visible) return t('enterExit');
    if (bars.some(({ gate }) => flat(p, gate.position) < 3.8)) return t('hurdle');
    if (train.near(p) >= 0 || atRocket()) return t('landGuide');
    if (!rescued && flat(p, pet) < 4) return t('animalRing', animalName(icon));
    if (shortcut.label(p)) return t(['gardenWalk', 'mountainWalk', 'jellyWalk'][variant]);
    if (slots[count]?.y > p.y + 0.4 && flat(p, slots[count]) < 5) return t('startJump');
    return '';
  }
  return {
    openLand: true,
    recover(p) {
      train.cancel();
      shortcut.cancel();
      ridge?.cancel();
      if (orbit?.active) orbit.leave(p);
      if (flying) use(p);
      vy = 0;
      grounded = extraJump = true;
      boostCooldown = 0.5;
      if (count) {
        p.copy(slots[count - 1]);
        p.y += 0.6;
      } else p.copy(spawn);
      friends.reset(p);
    },
    get orbitView() {
      return orbit?.active ? orbit : null;
    },
    get localFlight() {
      return flying;
    },
    spawn,
    slots,
    exitPoint,
    overview: new V(0, 1, 1),
    name: '🏝️ ' + t('world' + (level % 11)),
    instructions: t(winter ? 'mountainWalk' : 'landGuide'),
    describe: (text) => text,
    view(p, angle) {
      heading = angle;
    },
    move,
    effects,
    guide,
    burst,
    follow(pivot, dt) {
      friends.follow(pivot.position, dt);
    },
    get airborne() {
      return !grounded && !train.aboard;
    },
    get riding() {
      return flying || train.aboard || shortcut.active || !!ridge?.active;
    },
    get actionPrompt() {
      return !train.calling && otherAction() === null && train.near(player) >= 0 ? 'train' : null;
    },
    get actionLabel() {
      return action();
    },
    get switchLabel() {
      if (canOrbit()) return '🪐 ' + t('orbitTrip');
      return train.aboard && train.waiting
        ? train.gold
          ? '🔵 ' + t('blueRail')
          : '🟡 ' + t('goldRail')
        : '';
    },
    interact(p, switchTrack) {
      if (switchTrack) {
        player = p;
        if (canOrbit()) {
          flying = true;
          grounded = false;
          shadow.visible = false;
          orbit.start(p);
          friends.reset(p);
          return;
        }
        if (train.aboard && train.waiting && !puzzle) train.setTrack(train.gold ? -1 : 1);
      } else use(p);
    },
    get checkpoint() {
      return puzzle;
    },
    solveCheckpoint(sign) {
      if (puzzle === 'train') {
        ticket = true;
        train.setTrack(sign);
      }
      puzzle = null;
    },
    advance() {
      if (count >= 10) return;
      count++;
      if (count === 5 && !ticket) puzzle = 'grove';
      portal.visible = count === 10;
    },
    get exitHint() {
      return t('enterExit');
    },
    get exitOpen() {
      return portal.visible;
    },
    get finished() {
      return finished;
    },
    enterExit(p) {
      if (
        finished ||
        !portal.visible ||
        flying ||
        train.aboard ||
        shortcut.active ||
        ridge?.active ||
        p.distanceTo(exitPoint) > 1.65
      )
        return false;
      finished = true;
      return true;
    },
    dispose() {
      group.removeFromParent();
      group.traverse((m) => {
        if (m.isInstancedMesh) m.dispose();
        if (!m.isSprite) m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
      });
      scene.background = oldBackground;
      scene.fog = oldFog;
    },
  };
}
