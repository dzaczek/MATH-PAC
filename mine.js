import * as T from 'three';
import { t } from './i18n.js';
import { expedition, V, flat, group, kit, glow } from './expedition.js';

const { sin, cos, PI } = Math;
const { clamp, smoothstep } = T.MathUtils;
const wood = 0x9f4f2c,
  brass = 0xffac2a,
  iron = 0x273148,
  steel = 0x839bb0;
const lifts = [new V(0, 12, -20), new V(0, 2, -81)];
const track = (u) => new V(6 * sin(2 * PI * u), 2 - 2.7 * sin(PI * u) ** 2, -33 - 34 * u);
const stream = (z) => 4.8 * sin((z + 94) * 0.106);
const dock = new V(0, -8, -94);
const rooms = [
  [
    [0, -6.5, 6.6, 27],
    [-5, -6, 16, 6],
    [4, -13, 15, 6],
  ],
  [
    [0, -24, 6, 8],
    [-4, -27, 14, 6],
    [0, -31, 6, 5],
  ],
  [
    [0, -71, 6, 9],
    [4, -74, 15, 6],
    [0, -78, 6, 6],
  ],
  [
    [0, -85, 6, 9],
    [-3, -88, 13, 6],
    [0, -92, 6, 5],
  ],
];
function mineArt(root) {
  const { piece: p, beam, bake } = kit(root);
  const lamp = glow(0xffdf71);
  const decks = rooms.map(() => group(root));
  for (const [i, level] of rooms.entries()) {
    const { piece: p, bake } = kit(decks[i]);
    const y = [12, 2, 2, -8][i];
    level.forEach(([x, z, w, d], k) => {
      p('box', 0x594969, x, y - 0.7 - k * 0.01, z, w, 1.35, d);
      p('box', 0xb07250, x, y - 0.128 - k * 0.007, z, w, 0.25, d);
      for (let j = 0; j < w * d * 0.36; j++)
        p(
          'rock',
          j % 3 ? 0x975e49 : 0xd19256,
          x + sin(7 * j) * w * 0.45,
          y - 0.01,
          z + cos(3 * j) * d * 0.45,
          0.31,
          0.06,
          0.22,
        );
      for (const s of [-1, 1]) {
        for (let j = 0; j < d; j += 2) {
          const u = x + s * (w / 2 + 0.24),
            v = z - d / 2 + j + 1;
          if (
            level.some(
              ([cx, cz, a, b], other) =>
                other !== k && Math.abs(u - cx) < a / 2 + 1 && Math.abs(v - cz) < b / 2 + 0.65,
            )
          )
            continue;
          p('rock', j % 4 ? 0x5c4875 : 0x49365d, u, y - 0.84, v, 2.4, 3.8, 3.5);
          for (let n = -1; n <= 1; n++) {
            const bright = [0x35feef, 0xf565de, 0xffbc2c, 0x93aaff][(i + j + k) % 4];
            p('gem', bright, u + n * 0.36, y + 0.69, v, 0.61, 1.7 + 0.51 * cos(n * 2), 0.68, -n * 0.36);
            p('gem', glow(bright), u + n * 0.41, y + 1.06, v + 0.15, 0.23, 0.7, 0.27, -n * 0.36);
          }
        }
      }
      if (w > 10) {
        for (let j = 0; j < w - 2; j += 1.3) {
          const u = x - w / 2 + j + 1;
          if (Math.abs(u) < 4) continue;
          p('box', wood, u, y + 0.21, z - d / 2, 0.22, 0.85, 0.22);
          p('box', brass, u + 0.61, y + 0.53, z - d / 2, 1.31, 0.14, 0.15);
          p('rock', 0x563966, u, y - 1.6, z, 3.8, 3.1, 6.3);
        }
      }
    });
    // Embedded sleepers and old rails lead down the central galleries.
    const [back, front] = [
      [6, -18],
      [-22, -32],
      [-68, -79],
      [-83, -93],
    ][i];
    for (let z = back; z >= front; z -= 1.1) {
      p('box', 0x875032, 0, y + 0.016, z, 3.8, 0.064, 0.39);
      for (const s of [-1, 1]) p('log', brass, 1.52 * s, y + 0.062, z, 0.095, 0.044, 0.095);
    }
    for (const s of [-1, 1])
      p('box', steel, s * 1.14, y + 0.061, (back + front) / 2, 0.115, 0.092, back - front + 0.45);
    bake();
  }
  // Faceted cave walls change from amethyst to blue basalt beside the water.
  for (let i = 0; i < 101; i++) {
    const z = 8 - i * 2;
    const y = z > -20 ? 12 : z > -81 ? 2 : -8;
    const river = z <= -95,
      rail = z < -33 && z > -67;
    const cx = river ? stream(z) : rail ? track((-z - 33) / 34).x : 0;
    for (const s of [-1, 1]) {
      const x = cx + s * (river ? 9.5 : rail ? 10.6 : 16.5);
      for (let j = -1; j < 3; j++)
        p(
          'rock',
          river
            ? [0x14325c, 0x223264, 0x195472][(i + j + 3) % 3]
            : [0x33244b, 0x513261, 0x40335b][(i + j + 3) % 3],
          x + s * cos(i * 3 + j),
          y + j * 5,
          z,
          6,
          9 + 3 * sin(i + j),
          7.8,
          i * 0.21,
        );
      p('cone', river ? 0x39c2cd : 0x664c81, x - s * 2.7, y + 6.9, z, 1.4, 3 + sin(i) * 2, 1.5, PI);
      if (river) {
        p('rock', 0x223f67, x - s * 2.6, y - 0.17, z, 2.4, 1.7, 3.6);
        for (let j = 0; j < 3; j++) {
          const h = 0.48 + 0.31 * sin(i + j);
          p('log', 0xc2b0d6, x - s * 3 + j * 0.26, y + 0.27, z + j * 0.42, 0.16, h + 0.51, 0.16);
          p(
            'oval',
            glow(i % 2 ? 0x39ffdf : 0xfd7bc8),
            x - s * 3 + j * 0.26,
            y + 0.55 + h * 0.48,
            z + j * 0.42,
            0.85,
            0.39,
            0.81,
          );
        }
      }
    }
  }
  const arches = [];
  // Cut away overhead beams as the chase camera passes through them.
  for (const z of [1, -9, -18, -24, -31, -37, -43, -49, -55, -61, -69, -78, -86, -92]) {
    const rail = z < -33 && z > -67;
    const { x, y } = rail ? track((-z - 33) / 34) : new V(0, z > -20 ? 12 : z > -81 ? 2 : -8, 0);
    const arch = group(root, x, y, z),
      a = kit(arch);
    for (const s of [-1, 1]) {
      a.piece('box', wood, s * 2.7, 1.93, 0, 0.43, 4.1, 0.5);
      for (const h of [0.33, 3.15]) a.piece('box', iron, s * 2.7, h, 0, 0.53, 0.45, 0.58);
      a.piece('box', wood, s * 2.12, 3.47, 0, 0.32, 1.75, 0.4, -s * 0.81);
      a.piece('log', iron, s * 1.82, 3.39, 0.3, 0.06, 1, 0.06);
      a.piece('log', lamp, s * 1.82, 2.91, 0.3, 0.32, 0.5, 0.32);
      for (const h of [2.64, 3.18]) a.piece('log', brass, s * 1.82, h, 0.3, 0.44, 0.12, 0.44);
    }
    a.piece('box', wood, 0, 4, 0, 6.6, 0.53, 0.64);
    for (let i = -2; i <= 2; i++)
      a.piece('box', i % 2 ? iron : brass, i * 0.55, 4, 0.34, 0.5, 0.4, 0.06, -0.18);
    a.bake();
    arches.push(arch);
  }
  for (let i = 0; i < 80; i++) {
    const a = track(i / 80),
      b = track((i + 1) / 80);
    const right = new V(a.z - b.z, 0, b.x - a.x).normalize();
    const m = a.clone().lerp(b, 0.5);
    p(
      'box',
      i % 2 ? wood : 0x703322,
      m.x,
      m.y - 0.18,
      m.z,
      3,
      0.29,
      0.48,
      0,
      0,
      -Math.atan2(right.z, right.x),
    );
    for (const s of [-1, 1]) {
      const start = a.clone().addScaledVector(right, s * 0.8),
        end = b.clone().addScaledVector(right, s * 0.8);
      beam(start, end, 0.19, steel);
      if (i % 5 === 0) p('log', wood, start.x, start.y - 4, start.z, 0.34, 8, 0.34);
    }
  }
  const platforms = lifts.map((o) => {
    const g = group(root, o.x, o.y, o.z),
      k = kit(g);
    k.piece('box', iron, 0, -0.24, 0, 4, 0.42, 3.9);
    k.piece('box', brass, 0, -0.04, 0, 3.85, 0.1, 3.8);
    for (let i = -3; i <= 3; i++) k.piece('box', iron, i * 0.47, 0.019, 1.57, 0.22, 0.025, 0.5, 0, 0, 0.4);
    for (const s of [-1, 1]) {
      for (const f of [-1, 1]) {
        p('log', steel, s * 2, o.y - 3, o.z + f * 1.58, 0.18, 16, 0.18);
        k.piece('box', iron, s * 1.78, 1, f * 1.5, 0.15, 2, 0.15);
      }
      k.piece('box', brass, s * 1.78, 1, 0, 0.18, 0.23, 3.2);
      k.piece('oval', glow(0x56ffbc), s * 1.78, 2, 1.5, 0.31);
    }
    k.bake();
    return g;
  });
  const cart = group(root),
    c = kit(cart);
  c.piece('box', iron, 0, 0.28, 0, 2.18, 0.32, 2.55);
  for (const s of [-1, 1]) {
    c.piece('box', 0xcf5427, s * 1, 0.73, 0, 0.15, 0.93, 2.65, -s * 0.17);
    c.piece('box', brass, s * 1.08, 1.21, 0, 0.22, 0.16, 2.75);
    c.piece('box', 0xaf3c20, 0, 0.62, s * 1.25, 2.08, 0.54, 0.18);
    for (const f of [-1, 1]) {
      c.piece('log', iron, s * 0.93, 0.31, f * 0.82, 0.64, 0.26, 0.64, PI / 2);
      c.piece('log', steel, s * 1.09, 0.31, f * 0.82, 0.29, 0.12, 0.29, PI / 2);
    }
  }
  c.piece('oval', lamp, 0, 0.66, 1.39, 0.43);
  c.bake();
  const boat = group(root),
    b = kit(boat);
  for (let j = -2; j <= 2; j++)
    b.piece('log', j % 2 ? wood : 0xcb7f39, j * 0.47, 0.06, 0, 0.48, 3.07, 0.48, 0, PI / 2);
  for (const z of [-1, 1]) b.piece('log', brass, 0, 0.09, z, 0.51, 2.41, 0.51, PI / 2);
  b.bake();
  boat.position.copy(dock);
  for (let i = 0; i < 91; i++) {
    const z = -94 - i,
      x = stream(z);
    p('box', i % 2 ? 0x137bb4 : 0x147fb9, x, -8.25, z, 12, 0.46, 1.03);
    for (let j = 0; j < 5; j++)
      p(
        'oval',
        glow(j % 2 ? 0x53dfff : 0x9dfcfb),
        x + 4.4 * sin(i * 7 + j),
        -8.012,
        z + 0.43 * cos(j * 5),
        0.09,
        0.04,
        0.62,
      );
    if (i % 12 === 5)
      for (let k = 0; k < 11; k++) {
        const a = (k * PI) / 10;
        p(
          'gem',
          glow(k % 2 ? 0x6ffdff : 0x848afe),
          x + 5 * cos(a),
          -8 + 5 * sin(a),
          z,
          0.44,
          0.94,
          0.46,
          a - PI / 2,
        );
      }
  }
  bake();
  const helmet = group(root),
    h = kit(helmet);
  h.piece('oval', 0xf3860e, 0, 0.4, 0, 1.13, 0.63, 1.13);
  h.piece('log', brass, 0, 0.38, 0, 1.34, 0.1, 1.34);
  h.piece('log', iron, 0, 0.52, 0.52, 0.38, 0.16, 0.38, 0, PI / 2);
  h.piece('log', lamp, 0, 0.52, 0.619, 0.3, 0.06, 0.3, 0, PI / 2);
  h.bake();
  const light = new T.PointLight(0xffae65, 24, 10);
  root.add(light);
  return {
    platforms,
    cart,
    boat,
    tick(p, time) {
      helmet.position.copy(p);
      helmet.position.y += 0.21;
      helmet.scale.setScalar(0.87);
      helmet.rotation.x = -0.31;
      decks[0].visible = p.y > 11;
      decks[2].visible = p.y > 1;
      light.position.copy(p);
      light.position.y += 1.6;
      light.color.set(p.z < -94 ? 0x54faff : 0xffae65);
      for (const arch of arches) arch.visible = arch.position.z < p.z + 0.65;
      boat.rotation.z = 0.044 * sin(time * 3);
    },
  };
}

export function createMine(scene, index, team, rescue) {
  const slots = [
    new V(0, 12, 0),
    new V(-10, 12, -6),
    new V(8, 12, -13),
    new V(-8, 2, -27),
    track(0.5),
    new V(9, 2, -74),
    new V(-7, -8, -88),
  ];
  slots[4].y += 0.46;
  for (const [z, side] of [
    [-111, -2.5],
    [-136, 2.6],
    [-160, -2.1],
  ])
    slots.push(new V(stream(z) + side, -7.72, z));
  const exitPoint = new V(stream(-175), -7.12, -175);
  return expedition(scene, index, team, rescue, {
    kind: 'mine',
    spawn: new V(0, 12.6, 4.5),
    slots,
    exitPoint,
    sky: 0x20172e,
    fog: 0x312147,
    near: 12,
    far: 48,
    build({ root, steps, goal, spawn }) {
      const art = mineArt(root);
      const drawMap = tunnelMap();
      let room = 0,
        ride = '',
        elapsed = 0,
        checkpoint = null,
        progress = 0,
        offset = 0;
      const access = [lifts[0], track(0), lifts[1], dock];
      const required = [3, 4, 6, 7];
      const canBoard = () => steps() === required[room];
      function cartAt(u) {
        const a = track(u),
          b = track(u + 0.003);
        art.cart.position.copy(a);
        art.cart.rotation.y = Math.atan2(a.x - b.x, a.z - b.z);
      }
      cartAt(0);
      const start = new V();
      function board(p) {
        start.copy(p);
        elapsed = 0;
        ride = ['lift', 'cart', 'lift', 'boat'][room];
      }
      function recover(p) {
        const n = steps();
        room = n < 4 ? 0 : n < 5 ? 1 : n < 7 ? 2 : 3;
        ride = '';
        progress = 0;
        offset = 0;
        if (n === 5) {
          room = 1;
          ride = 'cart';
          progress = 0.5;
          elapsed = 2;
        }
        if (n >= 8) {
          ride = 'boat';
          elapsed = 2;
          offset = slots[n - 1].x - stream(slots[n - 1].z);
        }
        art.platforms.forEach((g, i) => (g.position.y = lifts[i].y - (room > i * 2 ? 10 : 0)));
        cartAt(n > 5 ? 1 : progress);
        if (n) {
          p.copy(slots[n - 1]);
          p.y += 0.6;
        } else p.copy(spawn);
        if (ride === 'boat') art.boat.position.set(p.x, -8, p.z);
        else art.boat.position.copy(dock);
      }
      return {
        get checkpoint() {
          return checkpoint;
        },
        solveCheckpoint() {
          checkpoint = null;
        },
        get riding() {
          return !!ride;
        },
        advance(n) {
          if (n === 3) checkpoint = 'ore';
          if (n === 6) checkpoint = 'lantern';
        },
        target: () => (!ride && canBoard() ? access[room] : goal()),
        guide() {
          if (ride === 'boat') return t('mineRiver');
          if (ride === 'cart') return t('mineRide');
          if (ride === 'lift') return t('mineLift');
          return canBoard() ? t(['mineLift', 'mineCart', 'mineLift', 'mineDock'][room]) : t('mineFind');
        },
        recover,
        move(p, d, jump, dt) {
          if (!ride) {
            const inside = (x, z) =>
              rooms[room].some(
                ([cx, cz, w, h]) => Math.abs(x - cx) <= w / 2 + 0.03 && Math.abs(z - cz) <= h / 2 + 0.03,
              );
            if (inside(p.x + d.x, p.z)) p.x += d.x;
            if (inside(p.x, p.z + d.z)) p.z += d.z;
            if (canBoard() && flat(p, access[room]) < 1.6) board(p);
            return !ride;
          }
          elapsed += dt;
          if (elapsed < 0.35) {
            p.lerpVectors(start, access[room], smoothstep(elapsed, 0, 0.35));
            p.y += smoothstep(elapsed, 0, 0.35) * (ride === 'boat' ? 0.88 : ride === 'cart' ? 1.06 : 0.6);
            return false;
          }
          if (ride === 'lift') {
            const i = room / 2,
              g = art.platforms[i];
            g.position.y = lifts[i].y - 10 * smoothstep(elapsed, 0.35, 3.15);
            p.copy(g.position);
            p.y += 0.6;
            if (elapsed >= 3.15) {
              room++;
              ride = '';
            }
            return false;
          }
          if (ride === 'cart') {
            progress = Math.min(steps() === 4 ? 0.5 : 1, progress + dt / 6.4);
            cartAt(progress);
            p.copy(art.cart.position);
            p.y += 1.06;
            if (progress === 1) {
              room = 2;
              ride = '';
              p.y = 2.6;
            }
            return progress === 0.5;
          }
          const target = goal();
          p.z = Math.max(target.z, p.z - dt * (d.z < 0 ? 10 : 6));
          offset = clamp(offset + d.x, -3.6, 3.6);
          p.x = stream(p.z) + offset;
          p.y = -7.12;
          art.boat.position.set(p.x, -8, p.z);
          art.boat.rotation.y = Math.atan(0.51 * cos((p.z + 94) * 0.106));
          return true;
        },
        tick(p, time) {
          art.tick(p, time);
          drawMap(room, p, ride, canBoard() && !ride ? access[room] : goal());
        },
        frame(camera, p, zoom) {
          const water = ride === 'boat',
            rail = ride === 'cart';
          const high = water ? 5.7 : rail ? 6.2 : 8.2;
          const z = p.z + (water || rail ? 6.5 : 7.9) * zoom;
          const x = water ? stream(z) : rail ? track(clamp((-z - 33) / 34, 0, 1)).x : p.x;
          camera.position.set(x, p.y + high * zoom, z);
          camera.lookAt(p.x, p.y - 0.15, p.z - (water ? 5 : rail ? 2.8 : 2.55));
        },
      };
    },
  });
}

function tunnelMap() {
  const ctx = document.getElementById('map').getContext('2d');
  return (room, p, ride, goal) => {
    const center = [-6, -27, -74, -88][room];
    const wide = ride === 'cart' || ride === 'boat';
    const scale = wide ? 4.7 : 6.1;
    const cz = wide ? p.z - 10 : center;
    const x = (u) => 140 + u * scale,
      z = (v) => 90 + (v - cz) * scale;
    ctx.save();
    ctx.clearRect(0, 0, 280, 180);
    ctx.fillStyle = '#be906b';
    if (!wide) {
      for (const [a, b, w, h] of rooms[room])
        ctx.fillRect(x(a - w / 2), z(b - h / 2), w * scale, h * scale);
    } else {
      ctx.beginPath();
      for (let i = 0; i < 100; i++) {
        const pt = ride === 'cart' ? track(i / 99) : new V(stream(-94 - i), 0, -94 - i);
        ctx.lineTo(x(pt.x), z(pt.z));
      }
      ctx.strokeStyle = ride === 'cart' ? '#ffbc47' : '#318ce2';
      ctx.lineWidth = ride === 'cart' ? 12 : 45;
      ctx.stroke();
    }
    for (const [a, c] of [
      [goal, '#45ffc1'],
      [p, '#ff424f'],
    ]) {
      ctx.beginPath();
      ctx.arc(x(a.x), z(a.z), 8, 0, PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  };
}
