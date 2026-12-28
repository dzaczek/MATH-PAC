import * as T from 'three';
import { kit, group, glow, V, flat } from './expedition.js';
import { point, height, places } from './swiss-map.js';

const { lerp, clamp, smoothstep } = T.MathUtils;
const blue = 0x126ede,
  red = 0xec213d,
  steel = 0x254371,
  snow = 0xf4ffff;
const finish = () => point(...places.ski, 0.6);

// The two pistes bend around opposite sides of the cableway.
function piste(stop, u, lane = 0) {
  const end = finish();
  const turn = Math.sin(Math.PI * u);
  const x = lerp(stop.x, end.x, u) + stop.side * turn * (20 + 6 * Math.sin(4 * Math.PI * u));
  return point(x + lane, lerp(stop.z, end.z, u), 0.16);
}

// Continuous strips follow the actual terrain even at the sharpest turns.
function pisteMesh(root, path, palette) {
  const positions = [],
    colors = [],
    indices = [];
  const width = palette.length;
  for (let i = 0; i <= 105; i++) {
    for (const [lane, color] of palette) {
      const p = path(i / 105, lane);
      positions.push(p.x, p.y, p.z);
      colors.push(...new T.Color(color).toArray());
    }
    if (i === 0) continue;
    for (let j = i * width; j < (i + 1) * width - 1; j++)
      indices.push(j - width, j, j + 1, j - width, j + 1, j + 1 - width);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const strip = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true }));
  strip.receiveShadow = true;
  root.add(strip);
}

function glacier(root, art) {
  const { piece } = art;
  function trail(u, lane) {
    const x = lerp(places.glacier[0] - 7, places.summit[0], u);
    const z = lerp(places.glacier[1], places.summit[1], smoothstep(u, 0.07, 0.94));
    return point(x, z - lane + 1.7 * Math.sin(5 * Math.PI * u), 0.13);
  }
  pisteMesh(root, trail, [
    [-6, snow],
    [-5, 0x6ba6e3],
    [-4, 0x52d5ef],
    [-2, 0x84e7fb],
    [1, 0xaffdff],
    [3, 0x64d9ff],
    [5, 0xbdfaff],
    [6, snow],
  ]);
  for (let i = 0; i < 60; i++) {
    const lane = 4 * Math.sin(i * 17);
    const { x, y, z } = trail(i / 60, lane);
    piece('gem', glow(0xdcefff), x, y + 0.05, z, 0.2 + (i % 4) * 0.18, 0.12, 0.17);
  }
  // Boulder banks round off the glacier's mouth.
  for (let i = 0; i < 10; i++) {
    const a = 1.65 + i * 0.32;
    const c = point(-115 + 3.5 * Math.cos(a), -126 + 6.6 * Math.sin(a));
    piece('rock', 0x7197b8, c.x, c.y + 0.38, c.z, 3, 3, 3);
    piece('rock', snow, c.x, c.y + 1, c.z, 2.95, 2.4, 2.95);
  }
  for (let i = 0; i < 35; i++) {
    const sign = i % 2 ? 1 : -1;
    const c = trail(0.04 + i * 0.024, sign * (9 + 3 * Math.cos(i * 3.86)));
    for (let j = 0; j < 3; j++) {
      const h = ((j === 0 ? 8 : 4) + 2.5 * Math.sin(i * 83)) * (sign < 0 ? 0.46 : 1);
      const x = c.x + j * 1.7;
      const y = height(x, c.z);
      piece(
        'gem',
        [0x49b8e3, 0x7388df, 0x8eedff][j],
        x,
        y + h * 0.23,
        c.z,
        4,
        h * 1.6,
        3,
        -0.25 + j * 0.24,
      );
      piece('gem', 0xd6faff, x - 0.65 + j * 0.65, y + h * 0.68, c.z, 1.9, h * 0.66, 1.35, -0.25 + j * 0.24);
    }
  }
  // Twin ice galleries, with hanging icicles and sky light between the ribs.
  const arches = group(root);
  const ice = kit(arches);
  for (const u of [0.17, 0.2, 0.23, 0.55, 0.58, 0.61, 0.64]) {
    const c = trail(u, 0);
    let last;
    for (let i = 0; i <= 12; i++) {
      const a = (i * Math.PI) / 12;
      const z = c.z + Math.cos(a) * 6;
      const p = point(c.x, z, Math.sin(a) * 8);
      if (last) ice.beam(last, p, 2.1, i % 2 ? 0xa9faff : 0x65cfff, 'box', 3.3);
      if (i > 2 && i < 10) ice.piece('cone', 0xd9fcff, p.x, p.y - 1, p.z, 1, 2.6 + (i % 3), 1, Math.PI);
      last = p;
    }
  }
  ice.bake();
  for (const mesh of arches.children) {
    mesh.material.transparent = true;
    mesh.material.depthWrite = false;
  }
  for (const u of [0.08, 0.32, 0.49, 0.77, 0.91]) {
    const { x, y, z } = trail(u, 5);
    piece('oval', snow, x, y + 0.82, z, 1.96, 2, 1.96);
    piece('oval', snow, x, y + 2, z, 1.52);
    piece('log', red, x, y + 1.55, z, 1.58, 0.26, 1.58);
    piece('log', steel, x, y + 2.68, z, 1.82, 0.15, 1.82);
    piece('log', steel, x, y + 3, z, 1.21, 0.66, 1.21);
    for (const s of [-1, 1]) piece('oval', 0x101539, x + s * 0.25, y + 2.18, z + 0.67, 0.16);
    piece('cone', 0xff7c1e, x, y + 2, z + 1, 0.32, 0.85, 0.32, 0, Math.PI / 2);
  }
  return (p) => {
    const distance = Math.min(Math.abs(p.x + 92.4), Math.abs(p.x + 43.8));
    const opacity = 0.13 + 0.63 * smoothstep(distance, 8, 15);
    for (const mesh of arches.children) mesh.material.opacity = opacity;
  };
}

function fir(art, { x, y, z }, h) {
  art.piece('log', 0x75463b, x, y + h * 0.12, z, h * 0.09, h * 0.49, h * 0.09);
  for (let i = 0; i < 3; i++) {
    const width = h * (0.59 - 0.12 * i);
    const mid = y + h * (0.4 + i * 0.205);
    art.piece('cone', 0x147572, x, mid, z, width, h * 0.56, width);
    if (y > 30) art.piece('cone', snow, x, mid + h * 0.044, z, width * 0.92, h * 0.53, width * 0.92);
  }
}

function decorateRun(root, art, stop) {
  const color = stop.side > 0 ? red : blue;
  const path = (u, lane) => {
    const p = piste(stop, u, lane);
    if (stop.side > 0) p.y += 0.035;
    return p;
  };
  pisteMesh(root, path, [
    [-6, 0xa9dcff],
    [-5, color],
    [-4.7, color],
    [-4.6, snow],
    [-2, 0xc0eaff],
    [0, snow],
    [2, 0xd7efff],
    [4.6, snow],
    [4.7, color],
    [5, color],
    [6, 0xa9dcff],
  ]);
  for (let i = 0; i < 13; i++) {
    const u = i * 0.073;
    const margin = stop.side * (10 + 3 * Math.sin(i * 24));
    const tree = path(u, margin);
    if (tree.x > -10 && tree.x < 76 && u > 0.02) {
      fir(art, tree, 4 + (i % 4));
      fir(art, path(u + 0.024, margin + stop.side * 3), 3 + (i % 3));
    }
    for (const side of [-1, 1]) {
      const { x, y, z } = path(u, side * 5);
      const h = i === 0 ? 4.6 : 2.4;
      art.piece('log', steel, x, y + h * 0.5, z, 0.15, h, 0.15);
      art.piece('box', color, x + side * 0.65, y + h - 0.44, z, 1.35, 0.86, 0.12);
      art.piece('oval', glow(0xffd341), x, y + h, z, 0.32);
    }
  }
  // A pair of downhill-pointing chevrons marks the jump.
  for (const u of [0.432, 0.447])
    for (const side of [-1, 1]) {
      const a = path(u, 0);
      const b = path(u - 0.009, side * 1.6);
      a.y += 0.05;
      b.y += 0.05;
      art.beam(a, b, 0.24, glow(0xff9d19), 'box');
    }
  // Leave the middle clear so the summit number stays visible beyond the start.
  const { x, y, z } = path(0, 0);
  for (const sign of [-1, 1]) art.piece('box', color, x - 4.1, y + 1.34, z, 0.33, 3.8, 0.24, sign * 0.46);
  for (const i of [0, 1, 2, 3, 14, 15, 16, 17])
    for (let j = 0; j < 2; j++)
      art.piece(
        'box',
        (i + j) % 2 ? color : snow,
        x + ((0.5 + i) * 10) / 18 - 5,
        y + 4.05 + j * 0.55,
        z,
        0.56,
        0.58,
        0.18,
      );
}

function cableway(root, art, stop) {
  const anchors = [];
  const { piece, beam } = art;
  for (let i = 0; i <= 5; i++) {
    const u = i / 5,
      x = lerp(stop.x, 12, u),
      z = lerp(stop.z, -165, u);
    const top = point(x, z, 3.5 + 12 * Math.sin(Math.PI * u));
    anchors.push(top);
    if (i > 0) beam(anchors[i - 1], top, 0.14, steel);
    // At the last bend the blue piste runs close to the left of the cable.
    // Cantilever that span from the other side to keep every lane clear.
    const offset = i === 1 ? 4.5 : i === 5 ? 2.65 : -2.65;
    const base = point(x + offset, z);
    beam(base, new V(base.x, top.y, base.z), 0.59, steel);
    piece('box', red, x + offset / 2, top.y, z, Math.abs(offset) + 2, 0.45, 0.6);
    piece('log', steel, x, top.y, z, 0.9, 0.42, 0.9, Math.PI / 2);
    piece('box', 0xffb526, base.x, base.y + 0.95, z, 1.35, 2.2, 1.35);
  }
  const cabin = group(root);
  const model = kit(cabin);
  for (const s of [-1, 1]) {
    model.piece('box', red, 0, s * 0.99 + 0.3, 0, 3.1, 0.38, 2.74);
    for (const d of [-1, 1]) model.piece('log', steel, s * 1.38, 0.29, d * 1.2, 0.12, 2, 0.12);
    model.piece('box', 0xffcd28, 0, -0.32, s * 1.24, 2.99, 0.43, 0.12);
    model.piece('box', red, s * 1.4, -0.23, 0, 0.22, 0.52, 2.66);
    model.piece('box', snow, s * 1.53, -0.23, 0, 0.08, 0.42, 0.14);
    model.piece('box', snow, s * 1.53, -0.23, 0, 0.08, 0.14, 0.42);
  }
  model.piece('log', steel, 0, 2.06, 0, 0.23, 1.68, 0.23);
  model.bake();
  function place(t) {
    const i = Math.min(4, Math.floor(t * 5));
    cabin.position.lerpVectors(anchors[i], anchors[i + 1], t * 5 - i);
    cabin.position.y -= 2.9;
    return cabin.position;
  }
  place(0);
  return place;
}

function makeSkis(root) {
  const skis = group(root);
  const model = kit(skis);
  for (const s of [-1, 1]) {
    model.piece('box', red, s * 0.31, -0.53, 0, 0.29, 0.12, 2.6);
    model.piece('box', 0xffcc00, s * 0.31, -0.43, 1.38, 0.29, 0.12, 0.43, 0, -0.55);
    model.piece('box', steel, s * 0.31, -0.44, -0.16, 0.33, 0.16, 0.63);
    model.beam(new V(s * 0.54, 0.13, 0), new V(s * 0.94, -0.57, -1.07), 0.08, steel);
    model.piece('oval', red, s * 0.56, 0.12, 0, 0.32);
  }
  model.bake();
  skis.visible = false;
  return skis;
}

export function swissAlpine(root) {
  const stops = [
    { kind: 'ski', x: 6, z: -159, icon: '🎿', side: -1 },
    { kind: 'ski', x: 21, z: -159, icon: '🎿', side: 1 },
    { kind: 'cable', x: 41, z: -54, icon: '🚡' },
  ];
  const art = kit(root);
  const updateIce = glacier(root, art);
  for (const stop of stops.slice(0, 2)) decorateRun(root, art, stop);
  const placeCabin = cableway(root, art, stops[2]);
  art.bake();
  const skis = makeSkis(root);
  const hoops = Array.from({ length: 6 }, (_, i) => {
    const ring = group(root);
    const model = kit(ring);
    model.piece('ring', glow(0xffbc2f), 0, 0, 0, 3.8);
    model.piece('gem', glow(0xfff691), 0, 1.94, 0, 0.6, 0.87, 0.6);
    model.bake();
    ring.visible = false;
    return { ring, u: 0.125 + i * 0.143, lane: i % 2 ? 1.9 : -1.9 };
  });
  let active = null,
    u = 0,
    lane = 0,
    speed = 0,
    air = 0,
    hit = 0;
  function cancel(p) {
    p.y = height(p.x, p.z) + 0.6;
    active = null;
    skis.visible = false;
    for (const { ring } of hoops) ring.visible = false;
    placeCabin(0);
  }
  return {
    stops,
    get active() {
      return active;
    },
    near(p) {
      return stops.find((stop) => flat(p, stop) < (stop.side === -1 ? 7.3 : 5.4)) ?? null;
    },
    start(stop, p) {
      active = stop;
      u = lane = speed = air = hit = 0;
      if (stop.kind === 'cable') p.copy(placeCabin(0));
      else {
        p.copy(piste(stop, 0));
        p.y += 0.67;
        skis.visible = true;
        skis.position.copy(p);
        skis.rotation.set(0, 0, 0);
        for (const hoop of hoops) {
          hoop.ring.visible = true;
          hoop.ring.position.copy(piste(stop, hoop.u, hoop.lane));
          hoop.ring.position.y += 1.36;
          hoop.ring.scale.setScalar(1);
        }
      }
    },
    cancel,
    move(p, d, jump, dt, hold) {
      if (!active) return;
      if (active.kind === 'cable') {
        u = Math.min(1, u + dt / 10);
        p.copy(placeCabin(u));
      } else {
        const prev = u;
        hit = Math.max(0, hit - dt);
        u = Math.min(1, u + dt * (hold ? 0.134 : 0.105) * (hit > 0 ? 1.4 : 1));
        // Facing positive Z, screen-right is negative X. Drift back to the finish.
        lane = clamp(lane - d.x * 1.35, -3.9, 3.9) * (1 - smoothstep(u, 0.91, 1));
        if ((jump || (prev < 0.46 && u >= 0.46)) && air === 0 && u < 0.88) speed = 9;
        speed -= dt * 22;
        air = Math.max(0, air + speed * dt);
        if (!air) speed = 0;
        const x = p.x,
          z = p.z;
        p.copy(piste(active, u, lane));
        p.y += 0.67 + air;
        skiPose(p, x, z);
        for (const hoop of hoops) {
          if (prev < hoop.u && u >= hoop.u && Math.abs(hoop.lane - lane) < 1.65 && air < 2.8) {
            hit = 0.65;
            hoop.ring.visible = false;
          }
        }
      }
      if (u >= 1) cancel(p);
    },
    tick(p, time) {
      updateIce(p);
      if (!skis.visible) return;
      for (const { ring, u: at } of hoops) {
        if (at + 0.035 < u) ring.visible = false;
        if (ring.visible) ring.scale.setScalar(1 + 0.06 * Math.sin(time * 5));
      }
    },
    frame(camera, p, zoom) {
      if (active?.kind === 'ski') {
        const dz = 7 * zoom;
        const dx = clamp((piste(active, Math.min(1, u + 0.09)).x - p.x) * 0.46, -4, 4);
        camera.position.set(p.x - dx, p.y + 10.5 * zoom, p.z - dz);
        camera.lookAt(p.x + dx * 0.38, p.y - 0.65, p.z + 3.45);
      } else {
        camera.position.set(p.x + 10 * zoom, p.y + 5 * zoom, p.z + 9 * zoom);
        camera.lookAt(p.x - 0.84, p.y + 0.35, p.z - 1.6);
      }
    },
  };

  function skiPose(p, x, z) {
    const yaw = Math.atan2(p.x - x, p.z - z);
    const slope = height(p.x, p.z - 0.5) - height(p.x, p.z + 0.5);
    skis.position.copy(p);
    skis.rotation.set(air > 0 ? -0.2 : Math.atan(slope * Math.cos(yaw)), yaw, -lane * 0.04, 'YXZ');
    skis.scale.setScalar(hit > 0 ? 1.16 : 1);
  }
}
