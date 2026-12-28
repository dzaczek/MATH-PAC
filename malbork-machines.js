import * as T from 'three';
import { glow, group, kit, V } from './expedition.js';
import { reduced } from './camera.js';

const { sin, cos, PI } = Math;
const side = [-1, 1];
const oak = 0x84472c,
  timber = 0x583128,
  iron = 0x233349,
  steel = 0x496581;
const brass = 0xe7a13a,
  gold = glow(0xffda58),
  teal = 0x09646a,
  blue = glow(0x33e2fb);

function wheel(root, x, y, z, diameter) {
  const rim = group(root, x, y, z),
    { piece, bake } = kit(rim);
  piece('ring', iron, 0, 0, 0, diameter);
  piece('ring', brass, 0, 0, 0.03, diameter * 0.89);
  piece('log', steel, 0, 0, 0, 0.31 * diameter, 0.36, 0.31 * diameter, 0, PI / 2);
  piece('log', gold, 0, 0, 0.21, 0.19 * diameter, 0.12, 0.19 * diameter, 0, PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4;
    const r = diameter * 0.26;
    piece('box', oak, sin(a) * r, cos(a) * r, 0, diameter * 0.056, r * 1.72, 0.15, -a);
    piece(
      'box',
      brass,
      sin(a) * r * 1.94,
      cos(a) * r * 1.94,
      0,
      0.08 * diameter,
      0.17 * diameter,
      0.23,
      -a,
    );
  }
  bake();
  return rim;
}

function drawbridge(root, fixed) {
  const deck = group(root, 0, 0, 32),
    { piece, bake } = kit(deck);
  const winch = wheel(root, -4, 1.56, 54.1, 2.4);
  const handle = kit(winch);
  handle.piece('log', brass, 0.8, 0, 0.47, 0.21, 0.98, 0.21, 0, PI / 2);
  handle.piece('oval', gold, 0.8, 0, 0.99, 0.38);
  handle.bake();
  fixed.piece('box', iron, -4, 0.19, 53.79, 2, 0.38, 1.31);
  fixed.piece('box', timber, -4, 0.97, 53.6, 0.68, 1.84, 0.66);
  fixed.piece('ring', gold, -4, 0.11, 54.32, 3.8, 3.8, 3.8, 0, PI / 2);
  for (let j = 0; j < 25; j++) {
    const z = (j + 0.5) * 0.76;
    piece('box', [0xc78041, 0xe29d54, 0xd18d4e][j % 3], 0, -0.17, z, 11, 0.38, 0.741);
    for (const s of side) piece('log', iron, s * 4.32, 0.031, z, 0.12, 0.05);
  }
  piece('box', timber, 0, -0.43, 9.5, 10.96, 0.21, 19);
  for (const s of side) {
    piece('box', oak, s * 4.98, -0.61, 9.5, 0.7, 0.32, 19);
    piece('box', oak, 0, -0.71, 9.5, 0.61, 0.41, 20.72, 0, 0, s * 0.47);
    piece('box', brass, s * 4.53, -0.82, 9.5, 0.13, 0.14, 18.3);
    for (const z of [0.53, 9.5, 18.47]) {
      piece('box', iron, 0, -0.82, z, 10.84, 0.23, 0.55);
      for (let j = 1; j <= 5; j++) piece('log', brass, s * j, -0.97, z, 0.21, 0.12);
    }
    for (let j = 0; j < 6; j++) {
      const z = 0.5 + 3.6 * j;
      piece('box', oak, s * 5.15, 0.62, z, 0.43, 1.42, 0.43);
      piece('box', iron, s * 5.15, 1.25, z, 0.55, 0.49, 0.55);
      piece('box', brass, s * 5.15, 1.53, z, 0.48, 0.12, 0.48);
    }
    piece('box', timber, s * 5.15, 1.18, 9.5, 0.32, 0.26, 19);
    piece('box', brass, s * 5.15, 1.31, 9.5, 0.19, 0.09, 19);
  }
  // The keyhole and collar are visible on the underside while the bridge is raised.
  piece('log', iron, 0, -1.02, 9.5, 5, 0.24, 5);
  piece('ring', brass, 0, -1.16, 9.5, 4.7, 4.7, 4.7, 0, PI / 2);
  piece('log', brass, 0, -1.22, 10, 1.72, 0.12, 1.72);
  piece('box', brass, 0, -1.22, 9, 0.78, 0.13, 1.78);
  bake();

  // Hoist lines track the actual rotating ends of the bridge, including its handrails.
  const cables = side.map((s) => {
    const top = new V(s * 5.72, 13.4, 32.72),
      end = new V(s * 5.15, 1.32, 18.5);
    fixed.piece('box', iron, top.x, top.y, top.z, 0.91, 1.47, 1.56);
    const line = group(root, ...top),
      links = kit(line);
    links.piece('log', iron, 0, 0.5, 0, 0.14, 1, 0.14);
    for (let i = 1; i < 44; i++) links.piece('log', steel, 0, i / 44, 0, 0.235, 0.011, 0.235);
    links.bake();
    return { top, end, line };
  });
  const dir = new V(),
    axis = new V(0, 1, 0);
  return (u) => {
    deck.rotation.x = (u - 1) * 1.32;
    winch.rotation.z = -u * PI * 4;
    for (const { top, end, line } of cables) {
      dir.copy(end).applyQuaternion(deck.quaternion).add(deck.position).sub(top);
      line.scale.y = dir.length();
      line.quaternion.setFromUnitVectors(axis, dir.normalize());
    }
  };
}

function crateAndPlate(root, fixed) {
  const crate = group(root, 0, 0, 3),
    { piece, bake } = kit(crate);
  for (let i = -2; i <= 2; i++)
    piece('box', i % 2 ? 0xc47830 : 0xd59947, 0, 1.2 + i * 0.43, 0, 2.15, 0.411, 2.15);
  for (const s of side) {
    for (const y of [0.15, 2.22]) {
      piece('box', timber, 0, y, s * 1.08, 2.32, 0.24, 0.14);
      piece('box', timber, s * 1.08, y, 0, 0.14, 0.24, 2.32);
    }
    for (const t of side) {
      piece('box', oak, s * 1.03, 1.2, t * 1.03, 0.22, 2.25, 0.22);
      piece('box', brass, s * 1.03, 1.2, t * 1.13, 0.14, 1.88, 0.08);
      for (const y of [0.19, 2.19]) {
        piece('box', iron, s * 0.98, y, t * 0.98, 0.43, 0.33, 0.43);
        piece('oval', brass, s * 0.98, y, t * 1.21, 0.13);
      }
    }
    piece('box', timber, 0, 1.2, 1.09, 0.24, 2.68, 0.17, (s * PI) / 4);
    piece('box', timber, 0, 2.32, 0, 0.24, 0.1, 2.68, 0, 0, (s * PI) / 4);
  }
  piece('box', iron, 0, 1.2, 1.22, 1, 1, 0.14, PI / 4);
  piece('box', blue, 0, 1.2, 1.3, 0.73, 0.73, 0.06, PI / 4);
  piece('box', iron, 0, 2.39, 0, 0.94, 0.13, 0.94, 0, 0, PI / 4);
  piece('box', blue, 0, 2.47, 0, 0.67, 0.06, 0.67, 0, 0, PI / 4);
  bake();
  for (const s of side) {
    fixed.piece('box', iron, s * 1.44, 0.095, -2.62, 0.24, 0.15, 14.4);
    fixed.piece('box', brass, s * 1.44, 0.17, -2.62, 0.11, 0.06, 14.4);
    for (let i = 0; i < 6; i++)
      fixed.piece('box', blue, s * 2.39, 0.12, 2.3 - i * 1.85, 0.88, 0.08, 0.28, 0, 0, s * 0.72);
    for (let i = 0; i < 6; i++)
      fixed.piece('box', blue, s * 3, 0.12, 2.3 - i * 1.85, 0.88, 0.08, 0.28, 0, 0, -s * 0.72);
  }
  fixed.piece('box', iron, 0, 0.07, -10, 5.58, 0.22, 4.2);
  fixed.piece('box', 0x116caa, 0, 0.205, -10, 5.22, 0.11, 3.86);
  fixed.piece('ring', blue, 0, 0.28, -10, 3.51, 3.51, 3.51, 0, PI / 2);
  fixed.piece('box', blue, 0, 0.273, -10, 1.42, 0.055, 1.42, 0, 0, PI / 4);
  for (const s of side)
    for (const t of side) fixed.piece('log', brass, s * 2.28, 0.25, -10 + t * 1.57, 0.32, 0.2);
  return crate;
}

function portcullis(root, fixed) {
  const rack = group(root, 0, 0, -20);
  const { piece, bake } = kit(rack);
  for (let i = -5; i <= 5; i++) {
    piece('box', iron, i, 0.5 + 3.62, 0, 0.22, 7.24, 0.31);
    piece('cone', steel, i, 0.52, 0, 0.46, 0.91, 0.46, PI);
    for (let j = 0; j < 5; j++) piece('oval', brass, i, 1.26 + 1.52 * j, 0.26, 0.18);
  }
  for (let j = 0; j < 5; j++) piece('box', steel, 0, 1.26 + 1.52 * j, 0, 11.43, 0.25, 0.46);
  piece('box', iron, 0, 4.18, 0.27, 2.31, 2.31, 0.2, PI / 4);
  piece('box', brass, 0, 4.18, 0.4, 1.95, 1.95, 0.13, PI / 4);
  piece('box', blue, 0, 4.18, 0.51, 1.5, 1.5, 0.1, PI / 4);
  bake();
  const wheels = side.map((s) => {
    fixed.piece('box', timber, s * 5.91, 8.35, -20, 0.68, 16.7, 1.11);
    fixed.piece('box', brass, s * 5.91, 7.43, -20, 0.82, 0.59, 1.23);
    fixed.piece('box', iron, s * 5.91, 16.6, -20, 0.92, 0.72, 1.27);
    return wheel(root, s * 5.91, 8.92, -19.35, 1.68);
  });
  const arch = group(root),
    lintel = kit(arch);
  lintel.piece('box', timber, 0, 16.54, -20, 12, 0.58, 0.94);
  lintel.bake();
  return (u, p) => {
    rack.position.y = 8.15 * u;
    // Both the raised grille and its overhead beam cross the portrait camera on the staircase.
    arch.visible = rack.visible = u < 1 || p.z > -17 || p.z < -45;
    wheels.forEach((w, i) => (w.rotation.z = side[i] * u * PI * 3.1));
  };
}

function bellTower(root, fixed) {
  const x = -89,
    z = -83;
  for (const s of side) {
    fixed.piece('box', timber, x + s * 2.9, 15.54, z, 0.58, 7.08, 0.72);
    fixed.piece('box', iron, x + s * 2.9, 12.42, z, 0.74, 0.85, 0.85);
    fixed.piece('box', brass, x + s * 2.9, 12.86, z, 0.82, 0.16, 0.9);
    fixed.piece('box', teal, x + s * 1.74, 19.65, z, 3.98, 0.31, 2.1, -s * 0.44);
    fixed.beam(new V(x + s * 2.9, 17, z), new V(x + s * 1.45, 18.62, z), 0.31, oak, 'box');
  }
  fixed.piece('box', oak, x, 18.68, z, 6.54, 0.56, 0.67);
  fixed.piece('log', brass, x + 2.17, 15.73, z + 0.63, 0.096, 5.63);
  fixed.piece('ring', gold, x + 2.17, 12.85, z + 0.63, 0.82, 1, 0.85);
  const hanger = group(root, x, 18.23, z),
    trim = kit(hanger);
  const section = [
    [0, -0.16],
    [0.65, -0.16],
    [0.67, -0.38],
    [1.14, -0.67],
    [1.28, -1.13],
    [1.32, -1.97],
    [1.5, -2.62],
    [1.8, -3],
    [1.8, -3.18],
    [1.64, -3.18],
    [1.25, -2.67],
    [1.07, -1.32],
    [0.9, -0.83],
    [0, -0.62],
  ].map(([x, y]) => new T.Vector2(x, y));
  hanger.add(
    new T.Mesh(
      new T.LatheGeometry(section, 36),
      new T.MeshStandardMaterial({ color: 0xe98e22, metalness: 0.27, roughness: 0.43, side: T.DoubleSide }),
    ),
  );
  for (const [y, w] of [
    [-0.64, 2.34],
    [-1.1, 2.56],
    [-2.35, 2.88],
    [-2.61, 3.02],
    [-3.13, 3.68],
  ])
    trim.piece('log', brass, 0, y, 0, w, 0.115, w);
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6;
    trim.piece('gem', gold, 1.31 * sin(a), -1.78, 1.31 * cos(a), 0.31, 0.73, 0.31);
  }
  trim.bake();
  const clapper = group(hanger),
    weight = kit(clapper);
  weight.piece('log', iron, 0, -1.86, 0, 0.19, 3.05);
  weight.piece('oval', iron, 0, -3.36, 0, 0.75);
  weight.bake();
  const echo = group(root, x, 16.2, z + 1.6),
    waves = kit(echo);
  for (const s of side)
    for (let j = 0; j < 2; j++)
      for (let i = -6; i <= 6; i++) {
        const angle = i * 0.109,
          r = 2.3 + j * 0.52;
        waves.piece('box', gold, s * r * cos(angle), r * sin(angle), 0, 0.13, 0.34, 0.12, s * angle);
      }
  waves.bake();
  return (elapsed) => {
    const swing = elapsed < 3 && !reduced ? sin(elapsed * 8) * 0.49 * (1 - elapsed / 3) : 0;
    hanger.rotation.z = swing;
    clapper.rotation.z = -swing * 1.51;
    echo.visible = elapsed < 2.1;
    echo.scale.setScalar(reduced ? 1 : 1 + 0.16 * Math.abs(sin(elapsed * 8)));
  };
}

export function falcon(root) {
  const bird = group(root),
    body = kit(bird);
  const white = 0xffefc9,
    brown = 0x77412e;
  body.piece('oval', brown, 0, 0, 0, 0.79, 0.78, 1.17);
  body.piece('oval', white, 0, -0.1, 0.27, 0.68, 0.61, 0.8);
  body.piece('oval', iron, 0, 0.38, 0.42, 0.8, 0.71, 0.76);
  body.piece('oval', white, 0, 0.29, 0.62, 0.65, 0.49, 0.42);
  body.piece('cone', 0xffaf12, 0, 0.32, 0.94, 0.33, 0.41, 0.26, 0, PI / 2);
  body.piece('cone', iron, 0, 0.23, 1.07, 0.15, 0.19, 0.15, PI);
  for (const s of side) {
    body.piece('oval', brass, s * 0.224, 0.44, 0.735, 0.19);
    body.piece('oval', iron, s * 0.223, 0.44, 0.79, 0.121);
    body.piece('oval', glow(0xffffff), s * 0.221, 0.467, 0.849, 0.049);
    body.piece('box', brown, s * 0.138, -0.017, -0.75, 0.28, 0.13, 0.79, 0, 0, -s * 0.21);
    body.piece('oval', brass, s * 0.19, -0.37, 0.19, 0.24, 0.13, 0.37);
  }
  body.bake();
  const wings = side.map((s) => {
    const wing = group(bird, s * 0.33, 0.095, -0.07),
      k = kit(wing);
    k.piece('oval', brown, s * 0.4, 0, 0, 0.96, 0.29, 0.86);
    for (let i = 0; i < 6; i++)
      k.piece(
        'oval',
        i % 2 ? iron : 0x49302a,
        s * (0.42 + 0.127 * i),
        -0.01,
        0.18 - 0.1 * i,
        0.25,
        0.16,
        0.8,
        0,
        0,
        -s * (0.64 + 0.074 * i),
      );
    k.bake();
    return wing;
  });
  bird.flap = (time) => {
    wings.forEach((wing, i) => {
      wing.rotation.z = side[i] * (0.18 + 0.45 * sin(time * 9));
      wing.rotation.y = 0;
    });
  };
  bird.fold = () => {
    wings.forEach((wing, i) => {
      wing.rotation.z = -side[i] * 0.32;
      wing.rotation.y = side[i] * 1.49;
    });
  };
  bird.fold();
  return bird;
}

function perch(root, k) {
  k.piece('log', iron, 30, 0.19, 90, 2.7, 0.42);
  k.piece('log', oak, 30, 1.49, 90, 0.5, 2.72);
  for (const y of [0.41, 2.3]) k.piece('log', brass, 30, y, 90, 0.72, 0.26);
  k.piece('box', timber, 30, 2.81, 90, 3.12, 0.33, 0.57);
  k.piece('box', teal, 30, 2.81, 90, 1.91, 0.37, 0.62);
  for (const s of side) {
    k.piece('oval', brass, 30 + s * 1.56, 2.82, 90, 0.48);
    k.beam(new V(30, 1.61, 90), new V(30 + s * 0.95, 2.79, 90), 0.17, oak);
  }
  const bird = falcon(root);
  bird.position.set(30, 3.63, 90);
  bird.scale.setScalar(1.48);
  bird.rotation.x = -0.44;
  return bird;
}

export function malborkMachines(root) {
  const fixed = kit(root);
  const bridge = drawbridge(root, fixed);
  const crate = crateAndPlate(root, fixed);
  const gate = portcullis(root, fixed);
  const belfry = group(root),
    frame = kit(belfry);
  const bell = bellTower(belfry, frame);
  frame.bake();
  const perched = perch(root, fixed);
  fixed.bake();
  let lowered = 0,
    lifted = 0,
    open = false,
    unlocked = false,
    elapsed = 3;
  const smooth = (u) => u * u * (3 - 2 * u);
  const progress = (current, to, amount) =>
    to ? Math.min(1, current + amount) : Math.max(0, current - amount);
  function tick(p, time, dt) {
    lowered = progress(lowered, open, reduced ? 1 : dt / 2.1);
    lifted = progress(lifted, unlocked, reduced ? 1 : dt / 1.35);
    bridge(smooth(lowered));
    gate(smooth(lifted), p);
    crate.position.y = -2.56 * smooth(Math.min(1, lifted * 1.9));
    crate.visible = lifted < 0.54;
    elapsed += dt;
    belfry.visible = Math.abs(p.x + 89) > 4 || p.z > -83.5;
    bell(elapsed);
    perched.rotation.y = 0.62 * sin(time * 1.62);
    if (time % 6 > 4.9) perched.flap(time);
    else perched.fold();
  }
  tick(new V(), 0, 0);
  return {
    perched,
    blocks: [{ x: 30, z: 90, w: 2.5, d: 2.5 }],
    tick,
    setBridge(value) {
      open = value;
    },
    get bridgeReady() {
      return open && lowered === 1;
    },
    setCrate(x, z) {
      crate.position.x = x;
      crate.position.z = z;
    },
    setGate(value) {
      unlocked = value;
    },
    get gateReady() {
      return unlocked && lifted === 1;
    },
    ring() {
      elapsed = 0;
    },
  };
}
