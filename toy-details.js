import * as T from 'three';
import { glow, group, V } from './expedition.js';
import { toys, ink, honey, milk, coral, mint, grape, aqua } from './tiny-art.js';
import { reduced } from './camera.js';
const { PI, sin, cos, abs, hypot, min, max } = Math;
const gold = 0xffd456,
  teal = 0x168e92,
  cobalt = 0x335aca,
  pink = 0xff86a4,
  peach = 0xff9868;
const rainbow = [coral, peach, gold, mint, aqua, cobalt, grape, pink];
const turn = PI / 2;

// Use the same coordinates on both sides of each seam so the pattern follows the scan.
export function fabric(g, id) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fffcfb';
  c.fillRect(0, 0, 256, 256);
  c.lineWidth = 1.6;
  c.strokeStyle = '#cbb7cf';
  c.setLineDash([6, 6]);
  for (const x of [-256, 0, 256]) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + 256, 256);
    c.stroke();
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x - 256, 256);
    c.stroke();
  }
  c.fillStyle = '#e8ccdc';
  for (const x of [0, 128, 256])
    for (const y of [0, 128, 256]) {
      if ((x + y) % 256) continue;
      c.beginPath();
      c.arc(x, y, 5, 0, 2 * PI);
      c.fill();
    }
  for (const [x, y] of [
    [128, 0],
    [0, 128],
    [128, 256],
    [256, 128],
  ]) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (PI * i) / 5,
        r = i % 2 ? 7 : 16;
      c.lineTo(x + sin(a) * r, y - cos(a) * r);
    }
    c.fill();
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  const v = g.attributes.position,
    uv = [];
  for (let i = 0; i < v.count; i++) {
    const a = v.getX(i),
      b = v.getZ(i),
      h = v.getY(i);
    uv.push(((id === 2 ? b : a) + 0.3 * h) / 6, (id === 2 ? a : b) / 6);
  }
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return tex;
}

export function playthings(root, springs) {
  const anim = [],
    platforms = [],
    clusters = [];
  let cue;
  function batch(parent, x, y, z, draw) {
    const node = group(parent, x, y, z),
      k = toys(node);
    draw(k.piece, k);
    k.bake();
    return node;
  }
  // Shelves are one-way landing surfaces. They never obstruct movement below them.
  function shelf(x, y, z, w, d, fill) {
    const node = batch(root, x, y, z, (b, k) => {
      b('soft', 0x9b4936, 0, -0.55, 0, w, 0.96, d);
      b('soft', 0xf3a764, 0, -0.3, 0, w + 0.18, 0.59, d + 0.22);
      b('box', gold, 0, -0.4, d / 2 + 0.11, w - 0.4, 0.13, 0.09);
      for (const side of [-1, 1]) {
        const u = (w / 2 - 1.25) * side;
        b('box', 0x904339, u, -1.7, -d / 2 + 0.3, 0.52, 2.1, 0.5);
        k.beam(new V(u, -2.61, -d / 2 + 0.3), new V(u, -0.91, d / 2 - 0.35), 0.45, milk, 'box');
        b('oval', gold, u, -0.52, d / 2 + 0.13, 0.29, 0.29, 0.1);
      }
      fill(b);
    });
    platforms.push({ x, y, z, w, d });
    clusters.push({ node, x, y, z, w, d });
    return node;
  }
  function books(b, start, z, n, base = 0) {
    for (let i = 0; i < n; i++) {
      const h = 2.3 + ((i * 7) % 5) * 0.37,
        x = start + i * 0.79;
      b('soft', rainbow[(i * 3 + 5) % 8], x, base + h / 2, z, 0.79, h, 1.76);
      for (const y of [0.42, h - 0.43]) b('box', milk, x, base + y, z + 0.89, 0.59, 0.11, 0.04);
      b(i % 2 ? 'star' : 'oval', gold, x, base + h * 0.6, z + 0.9, 0.4, 0.4, 0.055);
    }
  }
  function flower(b, x, y, z, color = coral) {
    b('log', color, x, y + 0.73, z, 2.1, 1.4);
    b('log', milk, x, y + 1.38, z, 2.38, 0.33);
    b('log', 0x69423c, x, y + 1.55, z, 2.06, 0.08);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        r = j === 0 ? 0 : 1.04;
      b(
        'oval',
        j % 2 ? 0x2cab68 : 0x96d343,
        x + sin(a) * r,
        y + 2.17,
        z + cos(a) * r,
        0.78,
        2.27,
        0.67,
        -0.97 * sin(a),
        0.97 * cos(a),
      );
    }
    b('log', mint, x, y + 2.86, z, 0.18, 2.55);
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3;
      b('oval', pink, x + 0.63 * sin(a), y + 4 + 0.63 * cos(a), z, 0.92, 1.11, 0.45, -a);
    }
    b('oval', gold, x, y + 4, z + 0.21, 1.04, 1.04, 0.46);
  }
  function robot(b, x, y, z) {
    for (const s of [-1, 1]) {
      b('soft', cobalt, x + s * 0.61, y + 0.31, z, 1.05, 0.57, 1.49);
      b('log', ink, x + s * 0.61, y + 0.76, z, 0.4, 0.54);
      b('log', honey, x + s * 1.56, y + 3.99, z, 0.91, 0.51, 0.91, turn);
    }
    b('soft', mint, x, y + 1.99, z, 2.26, 2, 1.56);
    b('star', glow(gold), x, y + 2.01, z + 0.81, 1.1, 1.1, 0.19);
    b('soft', aqua, x, y + 4.04, z, 3.04, 2.22, 1.94);
    b('soft', ink, x, y + 4.04, z + 0.91, 2.6, 1.55, 0.39);
    for (const s of [-1, 1]) b('oval', glow(0x9fffe3), x + 0.63 * s, y + 4.16, z + 1.13, 0.37, 0.63, 0.1);
    b('oval', milk, x, y + 3.72, z + 1.13, 0.53, 0.14, 0.08);
    b('log', ink, x, y + 5.4, z, 0.15, 0.77);
    b('oval', glow(0xff6056), x, y + 5.89, z, 0.66);
    b('soft', cobalt, x - 1.36, y + 1.91, z, 0.6, 1.42, 0.74, -0.23);
    b('oval', honey, x - 1.57, y + 1.14, z, 0.72);
  }
  function bunting(b, k, w, y, z) {
    const pt = (i) => new V(-w / 2 + (i * w) / 12, y - 1.92 * sin((i * PI) / 12), z);
    for (let i = 0; i < 12; i++) {
      const a = pt(i),
        v = pt(i + 1);
      k.beam(a, v, 0.105, ink);
      const p = a.lerp(v, 0.5);
      b('cone', rainbow[i % 8], p.x, p.y - 0.94, p.z, w / 15, 1.87, 0.21, PI, 0, 0.35);
      b('oval', glow(0xffeca1), v.x, v.y, v.z, 0.38);
    }
  }
  const welcome = shelf(-93.1, 7.6, 37.53, 9.43, 3.9, (b) => {
    books(b, -3.96, -0.21, 4);
    robot(b, 0.62, 0, -0.05);
    b('soft', coral, 3.47, 0.79, 0, 1.65, 1.58, 1.6);
    b('star', milk, 3.47, 0.84, 0.83, 1, 1, 0.12);
  });
  const arm = batch(welcome, 1.78, 2.57, 0.14, (b) => {
    b('soft', cobalt, 0.78, 0, 0, 1.62, 0.61, 0.7);
    b('oval', gold, 1.71, 0, 0, 0.77);
    for (const s of [-1, 1]) b('oval', honey, 2.05, s * 0.33, 0, 0.86, 0.37, 0.6, 0.44 * s);
  });
  anim.push(
    (p, t) => (arm.rotation.z = 0.51 + (p.distanceTo(welcome.position) < 17 ? 0.43 : 0.1) * sin(5 * t)),
  );
  shelf(-93.1, 16.75, 37.5, 9.45, 3.9, (b) => {
    flower(b, -2.71, 0, 0, grape);
    books(b, 0.11, -0.14, 5);
  });
  batch(root, 0, 0, 0, (b) => {
    // The bookend above the train is also a landing deck.
    for (const [x, y, z] of [
      [-57.6, 9.8, -35.6],
      [-10.4, 17.8, -40.4],
      [92.3, 8.8, -16.3],
      [92, 8.8, -28.1],
    ])
      flower(b, x, y, z);
    for (const [x, y, z, c] of [
      [-91.2, 15, -42.1, mint],
      [-61, 15, -43.6, coral],
      [-40, 15, -45.6, honey],
      [31, 15, -54.4, grape],
      [75, 15, -54.4, coral],
    ])
      flower(b, x, y, z, c);
    // Round, embroidered play mats.
    for (const [x, z, r, c, trim] of [
      [-80, 29.3, 7.03, 0x269da7, 0x1d617c],
      [-32, 8, 7.2, 0x6860bc, 0x4b398d],
      [57, -24, 14.4, 0xe0735e, 0x983f5b],
      [72, 34, 6.6, 0x418ace, 0x4a4b9f],
    ]) {
      for (const [j, color] of [trim, milk, c, gold, c].entries()) {
        const width = (2 - [0, 0.09, 0.13, 0.36, 0.4][j]) * r;
        b('log', color, x, 0.051 + 0.014 * j, z, width, 0.07, width);
      }
      for (let i = 0; i < 24; i++) {
        const a = (i * PI) / 12;
        b(
          'oval',
          milk,
          x + sin(a) * r * 0.865,
          0.16,
          z + cos(a) * r * 0.865,
          r * 0.045,
          0.03,
          r * 0.103,
          0,
          0,
          a,
        );
      }
      b('star', gold, x, 0.159, z, r * 1.09, r * 1.09, 0.034, 0, -turn);
      for (let i = 0; i < 5; i++) {
        const a = (i + 0.5) * PI * 0.4;
        b(
          'star',
          milk,
          x + sin(a) * r * 0.62,
          0.164,
          z + cos(a) * r * 0.62,
          r * 0.21,
          r * 0.21,
          0.045,
          0,
          -turn,
          a,
        );
      }
    }
  });
  shelf(-75.9, 11.38, -40.95, 21, 4.52, (b) => {
    books(b, -9.41, -0.49, 6);
    books(b, 6.09, -0.45, 5);
    for (let j = 0; j < 3; j++) {
      b('soft', rainbow[j], -3.37, j * 0.58 + 0.29, -0.46, 3.18, 0.56, 1.89, 0, 0, 0.14 * j);
      b('box', milk, -3.37, j * 0.58 + 0.29, 0.48, 2.9, 0.26, 0.12);
    }
  });
  batch(root, -76.3, 0, -42.77, (b, k) => bunting(b, k, 36, 26, 0));
  batch(root, -29, 0, -44.35, (b, k) => bunting(b, k, 32, 28, 0));
  batch(root, 52, 0, -54.5, (b, k) => bunting(b, k, 55, 31, 0));
  // A tethered biplane banks gently over the shelf.
  const plane = batch(root, -75, 18, -38.9, (b) => {
    b('oval', coral, 0, 0, 0, 4.86, 1.57, 1.71);
    b('oval', aqua, 0.22, 0.71, 0, 1.61, 0.91, 1.16);
    b('soft', honey, -2, 0.75, 0, 0.95, 1.58, 0.29, 0.29);
    b('soft', honey, -1.85, 0.26, 0, 1.32, 0.19, 2.17);
    b('log', ink, 2.1, 0.04, 0, 1.13, 0.69, 1.13, turn);
    for (const s of [-1, 1]) {
      b('soft', gold, 0.23, s * 0.87 + 0.3, 0, 1.39, 0.21, 6);
      b('log', milk, 0.23, 0.27, s * 2.19, 0.12, 1.71);
      b('star', milk, -0.87, 0, s * 0.81, 0.82, 0.82, 0.09);
    }
  });
  const prop = batch(plane, 2.54, 0.04, 0, (b) => {
    b('oval', mint, 0, 0, 0, 0.21, 3.38, 0.53);
    b('oval', milk, 0.14, 0, 0, 0.53);
  });
  anim.push((p, t) => {
    plane.position.set(-75 + 4 * sin(t * 0.71), 18 + sin(t * 1.6), -37.7 + 1.55 * cos(t * 0.71));
    plane.rotation.set(0.19 * sin(t * 0.89), -0.48 + 0.33 * cos(t * 0.71), 0.11 * sin(t * 1.61));
    prop.rotation.x = t * 11;
  });
  // An elastic star cushion springs back after take-off.
  for (const [x, z] of [
    [-76.3, 20],
    [-29, 13],
    [71, -12],
  ]) {
    const base = batch(root, x, 0, z, (b) => {
      b('log', grape, 0, 0.16, 0, 4.62, 0.32);
      b('log', mint, 0, 0.4, 0, 4.42, 0.32);
      b('ring', gold, 0, 0.62, 0, 4.02, 4.02, 5.1, 0, turn);
      b('star', glow(milk), 0, 0.633, 0, 2.74, 2.74, 0.14, 0, -turn);
      for (let j = 0; j < 8; j++)
        b('oval', gold, 2.22 * cos((j * PI) / 4), 0.37, 2.22 * sin((j * PI) / 4), 0.37);
    });
    const a = { x, z, h: 0.67, last: -10 };
    springs.push(a);
    anim.push((p, t) => {
      const age = t - a.last;
      base.scale.y = 1 - 0.6 * cos(age * 14) * Math.exp(-age * 4.2);
    });
  }
  // A wind-up car moves along the edge of the rug and turns around before the tracks.
  const car = batch(root, -78, 0, 32, (b) => {
    b('soft', coral, 0, 0.78, 0, 3.13, 0.92, 1.76);
    b('soft', gold, -0.11, 1.44, 0, 1.98, 0.97, 1.56);
    b('soft', teal, -0.11, 1.46, 0, 1.72, 0.69, 1.6);
    b('soft', gold, 0, 1.45, 0, 0.17, 0.84, 1.62);
    for (const s of [-1, 1]) {
      b('oval', glow(0xfff8bd), 1.52, 0.88, s * 0.51, 0.21, 0.45, 0.45);
      b('star', milk, 0, 0.84, s * 0.91, 0.72, 0.72, 0.07);
    }
  });
  // Yield the walkway to the player with a short hop, keeping a shadow on the rug.
  const shadow = batch(root, 0, 0.2, 0, (b) => b('oval', ink, 0, 0, 0, 3.8, 0.025, 2.1));
  const mat = shadow.children[0].material;
  mat.transparent = true;
  mat.depthWrite = false;
  const wheels = [];
  for (const side of [-1, 1])
    for (const e of [-1, 1])
      wheels.push(
        batch(car, side * 1, 0.49, e * 0.89, (b) => {
          b('log', ink, 0, 0, 0, 0.99, 0.35, 0.99, 0, turn);
          b('log', milk, 0, 0, e * 0.19, 0.68, 0.08, 0.68, 0, turn);
          b('box', honey, 0, 0, e * 0.245, 0.55, 0.18, 0.11);
        }),
      );
  anim.push((p, t) => {
    const a = t * 0.66;
    car.position.set(-78.4 + 5.7 * sin(a), 0.15 + 0.03 * sin(a * 8), 30.1 + 2.64 * cos(a));
    car.rotation.y = Math.atan2(2.64 * sin(a), 5.7 * cos(a));
    const distance = hypot(car.position.x - p.x, car.position.z - p.z);
    const hop = 1 - T.MathUtils.smoothstep(distance, 1.9, 5);
    shadow.position.set(car.position.x, 0.2, car.position.z);
    shadow.rotation.y = car.rotation.y;
    mat.opacity = 0.23 - hop * 0.15;
    if (!reduced) {
      car.position.y += hop * 2.7;
      car.rotation.z = 0.21 * hop * sin(t * 4);
    } else car.visible = distance > 2;
    for (const w of wheels) w.rotation.z = -t * 6.1;
  });
  // The second bedroom has a little observatory.
  shelf(-28, 11, -42.7, 22, 4.7, (b) => {
    books(b, -10, -0.62, 6);
    books(b, 6.12, -0.64, 5);
    b('log', grape, 0, 0.37, 0, 4, 0.72);
    b('log', gold, 0, 2.1, 0, 0.35, 3.8);
    b('oval', glow(gold), 0, 4.39, 0, 3.23);
  });
  for (let i = 0; i < 3; i++) {
    const r = 3.1 + i * 1.41,
      d = 1.23 + i * 0.43;
    const orbit = batch(root, -28, 15.4, -42.7, (b) => {
      b('log', gold, r / 2, 0, 0, 0.075, r, 0.075, turn);
      b('oval', [aqua, coral, mint][i], r, 0, 0, d);
      if (i === 2) b('ring', gold, r, 0, 0, d * 1.6, d * 1.6, 2, 0.34, 1.14);
    });
    anim.push((p, t) => orbit.rotation.set(0.16, t * (1.15 - i * 0.29) + i * 2.15, 0.22 * sin(t * 0.4 + i)));
  }
  const rocket = batch(root, -11, 22, -39, (b) => {
    b('log', milk, 0, 0, 0, 2.79, 4.1);
    b('cone', coral, 0, 3.26, 0, 2.91, 2.6);
    b('log', ink, 0, -2.14, 0, 1.9, 0.61);
    b('ring', honey, 0, 0.3, 1.42, 1.44, 1.44, 2);
    b('oval', cobalt, 0, 0.3, 1.38, 1.32, 1.32, 0.19);
    for (const s of [-1, 1]) b('soft', coral, s * 1.61, -1.62, 0, 0.84, 2.4, 0.51, s * 0.34);
    b('cone', glow(honey), 0, -3.42, 0, 1.34, 2, 1.34, PI);
  });
  anim.push((p, t) => {
    rocket.position.y = 22 + 2.55 * (1 + sin(t * 1.1));
    rocket.rotation.z = 0.12 * sin(t);
  });
  // Pendulum clock visible from the hall.
  batch(root, 8.4, 11.9, 17.62, (b) => {
    b('soft', 0x883d4a, 0, 0, 0, 9.3, 9, 1.31);
    for (const s of [-1, 1]) b('soft', coral, s * 2.52, 5.25, 0.55, 6.44, 1.1, 2.24, -s * 0.59);
    b('log', honey, 0, 0, 0.8, 8.45, 0.49, 8.45, 0, turn);
    b('log', milk, 0, 0, 1.17, 7.77, 0.27, 7.77, 0, turn);
    for (let i = 0; i < 12; i++) {
      const a = (PI * i) / 6;
      b('box', ink, sin(a) * 3.29, cos(a) * 3.29, 1.36, 0.22, i % 3 ? 0.48 : 0.76, 0.11, -a);
    }
    b('oval', coral, 0, 0, 1.62, 0.73);
    b('box', cobalt, -0.74, 0.81, 1.46, 0.39, 2.44, 0.15, 0.74);
  });
  const minute = batch(root, 8.4, 11.9, 19.18, (b) => b('box', ink, 0, 1.41, 0, 0.24, 2.9, 0.15));
  const pend = batch(root, 8.4, 7.7, 18.16, (b) => {
    b('log', honey, 0, -2.31, 0, 0.23, 4.68);
    b('oval', gold, 0, -4.7, 0, 1.88, 1.88, 0.8);
  });
  anim.push((p, t) => {
    minute.rotation.z = -t * 0.47;
    pend.rotation.z = 0.43 * sin(t * 3.1);
  });
  // Steam rises from a kettle. The lid bobs when the player approaches.
  batch(root, 8.55, 16.58, -21.9, (b) => {
    b('ring', ink, 0, 2.28, 0, 2.8, 2.8, 3);
    b('oval', coral, 0, 1.27, 0, 3.8, 2.81, 3.64);
    b('log', honey, 0, 0.4, 0, 3.31, 0.45);
    b('log', coral, 1.93, 1.94, 0, 0.91, 2.24, 0.91, -0.97);
    b('oval', milk, 2.81, 2.58, 0, 0.72, 0.24, 0.92, 0.6);
    b('star', milk, 0, 1.3, 1.82, 1.4, 1.4, 0.1);
  });
  const lid = batch(root, 8.55, 19.13, -21.9, (b) => {
    b('oval', honey, 0, 0, 0, 2.31, 0.46, 2.31);
    b('oval', ink, 0, 0.4, 0, 0.64);
  });
  anim.push(
    (p, t) => (lid.position.y = 19.13 + (p.distanceTo(lid.position) < 10 ? 0.29 : 0.04) * abs(sin(t * 7))),
  );
  for (let j = 0; j < 4; j++) {
    const puff = batch(root, 11, 19, -22, (b) => b('oval', milk, 0, 0, 0, 1));
    anim.push((p, t) => {
      const a = (t * 0.42 + j / 4) % 1;
      puff.position.set(11.42 + a + sin(a * 7) * 0.41, 19.3 + a * 5.25, -21.9 + 0.3 * cos(a * 8));
      puff.scale.setScalar(0.97 * sin(a * PI));
    });
  }
  // Storybook tea party, to the sides of the numbered path on the table.
  batch(root, 0, 14, -26, (b, k) => {
    for (const [x, z, c] of [
      [48, 2, mint],
      [71, 4, grape],
    ]) {
      b('log', milk, x, 0.12, z, 4.34, 0.23);
      b('ring', honey, x, 0.25, z, 3.96, 3.96, 2, 0, turn);
      b('ring', c, x + 1.49, 1.48, z, 1.39, 1.39, 4.46);
      b('log', c, x, 1.28, z, 2.82, 2.07);
      b('log', milk, x, 2.29, z, 2.93, 0.26);
      b('log', 0x7d4233, x, 2.44, z, 2.41, 0.08);
      b('star', milk, x, 1.26, z + 1.43, 1.2, 1.2, 0.09);
    }
    b('log', 0x3c9f96, 66.4, 0.08, -1, 7.69, 0.13, 4.2);
    b('ring', milk, 66.4, 0.19, -1, 7.29, 3.86, 2, 0, turn);
    for (let i = 0; i < 3; i++) {
      b('log', i % 2 ? milk : 0xde8e46, 56 + i * 0.13, 0.47 + 0.69 * i, -4.3, 5.14, 0.72);
    }
    b('oval', pink, 56.2, 2.27, -4.3, 5.17, 0.54, 5.11);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      b('oval', milk, 56 + 1.87 * cos(a), 2.57, -4.3 + 1.87 * sin(a), 0.83);
    }
    b('oval', coral, 56, 2.97, -4.3, 1.26);
    b('oval', mint, 56.39, 3.61, -4.3, 0.96, 0.41, 0.69, 0.43);
  });
  shelf(51, 11, -52.7, 29, 5, (b) => {
    books(b, -13, -0.65, 7);
    flower(b, 11.71, 0, -0.55, honey);
    for (let i = 0; i < 5; i++) {
      const x = -5 + i * 2.76,
        h = i % 2 ? 3.7 : 2.51;
      b('soft', rainbow[i + 1], x, h / 2, -0.41, 2.46, h, 2.28);
      b('cone', i % 2 ? coral : cobalt, x, h + 1.32, -0.41, 3.54, 2.65);
      b('soft', glow(0xffed94), x, h * 0.62, 0.78, 0.85, 1, 0.12);
    }
  });
  // A rubber duck, floating soap bubbles and a shelf full of bath supplies.
  shelf(79.4, 10.36, 19.59, 19.7, 3.39, (b) => {
    for (let i = 0; i < 5; i++) {
      const x = -8.28 + i * 1.61,
        h = 2.28 + 0.58 * (i % 3);
      b('soft', rainbow[i], x, h / 2, 0, 1.46, h, 1.33);
      b('log', milk, x, h + 0.19, 0, 0.78, 0.42);
      b('oval', milk, x, h * 0.55, 0.68, 1.1, 0.89, 0.1);
    }
    for (let i = 0; i < 3; i++) b('soft', [aqua, milk, pink][i], 4.6, 0.47 + i * 0.89, 0, 6.18, 0.92, 2.96);
  });
  const duck = batch(root, 81.7, 3.6, 29, (b) => {
    b('oval', gold, 0, 0.89, 0, 3.69, 2.14, 2.89);
    b('oval', gold, 0.89, 2.13, 0, 2.31);
    b('oval', peach, 2, 1.98, 0, 1.31, 0.56, 1.61);
    for (const s of [-1, 1]) {
      b('oval', ink, 1.42, 2.39, 0.95 * s, 0.32);
      b('oval', honey, -0.29, 1.02, s * 1.23, 1.92, 1.16, 0.52, -0.25);
    }
  });
  anim.push((p, t) => {
    duck.position.set(81.74 + 0.61 * sin(t), 3.7 + 0.13 * sin(t * 3), 28.4 + 1.6 * cos(t * 0.81));
    duck.rotation.set(0.12 * sin(t * 2), -0.53 + 0.21 * cos(t), 0.1 * sin(t * 2.12));
  });
  for (let j = 0; j < 12; j++) {
    const bubble = batch(root, 0, 0, 0, (b) => {
      b('ring', glow(j % 2 ? 0x8cfff9 : 0xffacf0), 0, 0, 0, 1.7);
      b('oval', glow(milk), -0.35, 0.4, 0.12, 0.43, 0.24, 0.18, 0.61);
    });
    bubble.name = 'soap';
    let popped = -1;
    anim.push((p, t) => {
      const phase = t * 0.151 + j / 12,
        age = phase % 1;
      bubble.position.set(
        86 + 4.41 * sin(2.4 * j + age * 2.4),
        3.8 + age * 14,
        27 + 3.4 * cos(j * 3.7 + age * 2.1),
      );
      if (popped !== Math.floor(phase) && bubble.position.distanceTo(p) < 1.64) {
        popped = Math.floor(phase);
        splash.position.copy(bubble.position);
        burstAt = t;
        cue = 'bubble';
      }
      bubble.visible = popped !== Math.floor(phase);
      bubble.scale.setScalar((0.57 + (j % 3) * 0.25) * min(1, age * 8, 6 - age * 6));
      bubble.rotation.x = -0.57;
    });
  }
  // Land on a book, cup or cake without blocking the path past it.
  platforms.push(
    { x: -96, y: 11.1, z: 37.32, w: 3.1, d: 1.75 },
    { x: -92.48, y: 12.75, z: 37.48, w: 3, d: 1.94 },
    { x: -91.4, y: 20.55, z: 37.36, w: 3.86, d: 1.75 },
    { x: 48, y: 16.48, z: -24, w: 2.86, d: 2.86 },
    { x: 71, y: 16.48, z: -22, w: 2.86, d: 2.86 },
    { x: 56, y: 16.68, z: -30.3, w: 5.1, d: 5.1 },
    { x: 84, y: 13.05, z: 19.59, w: 6.18, d: 2.95 },
  );
  platforms.sort((a, b) => b.y - a.y);
  const splash = batch(root, 0, 0, 0, (b) => {
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      b('star', glow(i % 2 ? milk : aqua), cos(a) * 1.6, sin(a) * 1.6, 0, 0.47, 0.47, 0.11, a);
    }
  });
  splash.visible = false;
  let now = 0,
    burstAt = -1;
  for (const update of anim) update(new V(-82, 0.6, 38), 0);
  return {
    floor(x, z, y) {
      for (const a of platforms)
        if (y >= a.y + 0.47 && abs(x - a.x) < a.w / 2 && abs(z - a.z) < a.d / 2) return a.y;
      for (const a of springs) if (hypot(a.x - x, a.z - z) < 2.33) return a.h;
      return 0;
    },
    // Match the projected angle of the camera so foreground shelves do not cover the player.
    tick(p, t) {
      now = t;
      for (const a of clusters) {
        const dz = a.z - p.z;
        a.node.visible = !(
          dz > -0.5 &&
          dz < 27 &&
          abs(p.x - a.x) < a.w / 2 + 2 &&
          p.y < a.y &&
          p.y + dz * 0.95 > a.y - 4
        );
      }
      for (const update of anim) update(p, t);
      const age = (t - burstAt) / 0.32;
      splash.visible = !reduced && age < 1;
      if (splash.visible) {
        splash.scale.setScalar(0.41 + age);
        splash.rotation.set(-0.54, 0, age * 0.57);
      }
    },
    bounce(pad) {
      pad.last = reduced ? -10 : now;
    },
    takeCue() {
      const sound = cue;
      cue = null;
      return sound;
    },
  };
}
