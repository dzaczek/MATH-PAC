import * as T from 'three';
import { kit, group, glow, V } from './expedition.js';
import { height, lakes, places } from './swiss-map.js';

// A striped, lobed envelope above a wicker basket. Keep the passenger visible
// through the front, even on a steep descent.
export function balloon(root, palette = [0xe52641, 0xffecb2, 0xff8424, 0xffdf52]) {
  const gondola = group(root);
  const canopy = new T.SphereGeometry(1, 64, 24).toNonIndexed();
  const vertices = canopy.attributes.position;
  const colors = [];
  for (let i = 0; i < vertices.count; i += 3) {
    let cx = 0,
      cz = 0;
    for (let j = i; j < i + 3; j++) {
      cx += vertices.getX(j);
      cz += vertices.getZ(j);
    }
    const panel = Math.floor(16 * (Math.atan2(cx, cz) / (Math.PI * 2) + 0.5)) % 16;
    const c = new T.Color(palette[panel % 4]);
    for (let j = i; j < i + 3; j++) {
      const x = vertices.getX(j),
        y = vertices.getY(j),
        z = vertices.getZ(j);
      const r = 3.12 * (1 + 0.23 * y) * (1 - 0.035 * Math.cos(16 * Math.atan2(x, z)));
      vertices.setXYZ(j, x * r, 5.86 + 3.68 * y, z * r);
      colors.push(c.r, c.g, c.b);
    }
  }
  canopy.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  canopy.computeVertexNormals();
  gondola.add(new T.Mesh(canopy, new T.MeshStandardMaterial({ vertexColors: true })));
  const { piece, beam, bake } = kit(gondola);
  for (let i = 0; i < 5; i++)
    piece(
      'box',
      i % 2 ? 0xa64c25 : 0xe18734,
      0,
      -0.58 + i * 0.117,
      0,
      1.52 + i * 0.06,
      0.135,
      1.52 + i * 0.06,
    );
  piece('box', 0x773320, 0, 0, 0, 1.86, 0.13, 1.86);
  piece('log', 0x573133, 0, 2.38, 0, 1.3, 0.28);
  piece('log', glow(0xffbf55), 0, 2.24, 0, 0.92, 0.19);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      beam(new V(0.81 * x, -0.5, 0.81 * z), new V(x, 2.94, z), 0.063, 0x542730);
      piece('oval', 0xf3cb7c, 0.75 * x, -0.36, z * 0.91, 0.38, 0.54, 0.35);
    }
  bake();
  return gondola;
}

export function travelArt(root) {
  const air = balloon(root);
  const sails = [
    balloon(root, [0x008cb9, 0x81edff, 0xfffcf4, 0x1d63bc]),
    balloon(root, [0xa12375, 0xfe6384, 0xffecbb, 0xffb03d]),
    balloon(root),
  ];
  const boat = group(root);
  const { piece, bake } = kit(boat);
  piece('oval', 0xbf272b, 0, -0.37, 0, 2.17, 0.82, 4.35);
  piece('oval', 0xfec541, 0, -0.22, 0, 2.25, 0.48, 4.48);
  piece('oval', 0x71322c, 0, -0.11, 0, 1.97, 0.27, 4.04);
  for (const side of [-1, 1]) {
    piece('box', 0xffe6a6, 0, -0.03, side * 1.03, 1.5, 0.14, 0.42);
    piece('box', 0xa75330, side * 1.13, -0.08, 0, 1.6, 0.12, 0.12, -side * 0.37);
    piece('oval', 0xf6c14b, side * 1.9, -0.4, 0, 0.79, 0.18, 0.4, -side * 0.37);
    for (let i = 0; i < 5; i++)
      piece('oval', glow(0xc2faff), side * (0.8 + 0.15 * i), -0.51, -1 - i * 0.52, 0.31, 0.16, 0.74);
  }
  bake();
  const landing = group(root);
  const circle = kit(landing);
  circle.piece('ring', glow(0xffdb41), 0, 0, 0, 3.8, 3.8, 3.8, 0, Math.PI / 2);
  circle.bake();
  const arrows = group(root);
  const sign = kit(arrows);
  for (let i = 0; i < 3; i++)
    for (const side of [-1, 1])
      sign.piece(
        'box',
        glow(i === 0 ? 0xff9017 : 0xffe24c),
        side * 0.235,
        0,
        -i * 0.71,
        0.65,
        0.14,
        0.22,
        0,
        0,
        side * 0.6,
      );
  sign.bake();
  return (p, time, flying, floating, heading, goal, riding) => {
    air.visible = landing.visible = !!flying;
    boat.visible = floating;
    if (flying) {
      air.position.copy(p);
      air.rotation.z = Math.sin(time * 1.6) * 0.033;
      landing.position.set(p.x, height(p.x, p.z) + 0.18, p.z);
    }
    if (floating) {
      boat.position.copy(p);
      boat.rotation.set(Math.sin(time * 3) * 0.035, heading, Math.cos(time * 2) * 0.046);
    }
    sails.forEach((s, i) => {
      s.position.set(
        [-72, 97, 32][i] + Math.sin(0.04 * time + i) * 30,
        [31, 48, 26][i] + Math.cos(time * 0.35 + i) * 3,
        [6, -12, 71][i],
      );
      s.rotation.y = 0.1 * time + i;
    });
    const dx = goal.x - p.x,
      dz = goal.z - p.z,
      dist = Math.hypot(dx, dz);
    arrows.visible = !riding && dist > 5;
    if (arrows.visible) {
      const r = (3 + 0.23 * Math.sin(time * 4)) / dist;
      const x = p.x + dx * r,
        z = p.z + dz * r;
      arrows.position.set(x, height(x, z) + 0.48, z);
      arrows.rotation.order = 'YXZ';
      arrows.rotation.y = Math.atan2(dx, dz);
      arrows.rotation.x = Math.atan(
        (height(x - dx / dist, z - dz / dist) - height(x + dx / dist, z + dz / dist)) / 2,
      );
    }
  };
}

export const stamps = ['🏡', '🧀', '🐄', '🏰', '🧊', '🏔️', '⛷️', '🍫', '🏰', '⛵', '🌀'];
// A lit sign over each boarding point makes the two rail lines, slopes and
// gondola discoverable even when the next number is in another direction.
export function stationSigns(root, stops) {
  const textures = new Map();
  const markers = stops.map((stop) => {
    const { kind, x, z, icon } = stop;
    if (!textures.has(kind)) {
      const canvas = document.createElement('canvas');
      canvas.width = 192;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = { red: '#ba153a', blue: '#0849c7' }[kind] ?? '#263961';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#fff9cd';
      ctx.beginPath();
      ctx.roundRect(5, 5, 182, 94, 34);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(72, 99);
      ctx.lineTo(96, 126);
      ctx.lineTo(120, 99);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '64px sans-serif';
      ctx.fillText(kind === 'red' || kind === 'blue' ? '🎢' : icon, 62, 54);
      ctx.font = 'bold 68px sans-serif';
      ctx.fillText('F', 139, 56);
      const texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace;
      textures.set(kind, texture);
    }
    const sign = new T.Sprite(new T.SpriteMaterial({ map: textures.get(kind), depthWrite: false }));
    sign.position.set(x, height(x, z) + (kind === 'ski' ? 3.2 : 7.3), z);
    root.add(sign);
    return sign;
  });
  return (p, hidden) => {
    for (const sign of markers) {
      const distance = sign.position.distanceTo(p);
      sign.visible = !hidden && distance < 54 && distance > 7.6;
      const scale = T.MathUtils.clamp(distance * 0.15, 1.9, 5.6);
      sign.scale.set(scale, (scale * 2) / 3, 1);
      sign.material.opacity = 1 - T.MathUtils.smoothstep(distance, 40, 54);
    }
  };
}

export function atlas(stops, tracks) {
  const ctx = document.getElementById('map').getContext('2d');
  const paper = document.createElement('canvas');
  paper.width = 280;
  paper.height = 180;
  const g = paper.getContext('2d');
  const X = (x) => 140 + x * 0.64,
    Z = (z) => 90 + z * 0.44;
  g.fillStyle = '#82c87d';
  g.fillRect(0, 0, 280, 180);
  for (const [color, y] of [
    ['#549f84', 64],
    ['#76aebf', 52],
    ['#e1faff', 34],
  ]) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, 0);
    for (let i = 0; i <= 12; i++) g.lineTo(i * 17, y + Math.sin(i * 1.7) * 7);
    g.lineTo(232, 0);
    g.fill();
  }
  for (const lake of lakes) {
    g.beginPath();
    g.ellipse(X(lake.x), Z(lake.z), lake.rx * 0.64, lake.rz * 0.44, 0, 0, Math.PI * 2);
    g.fillStyle = '#209fd8';
    g.fill();
    g.strokeStyle = '#92f8fc';
    g.lineWidth = 3;
    g.stroke();
  }
  for (const { kind, points } of tracks) {
    g.beginPath();
    for (const pt of points) g.lineTo(X(pt.x), Z(pt.z));
    g.closePath();
    g.lineWidth = 2;
    g.strokeStyle = kind === 'red' ? '#d82a43' : '#2142c2';
    g.stroke();
  }
  for (const s of stops) {
    g.fillStyle = { red: '#cb1b3d', blue: '#2c36cb' }[s.kind] ?? '#6a3e83';
    g.strokeStyle = 'white';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(X(s.x), Z(s.z), 4, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  g.font = '18px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  Object.values(places)
    .slice(1, -1)
    .forEach(([x, z], i) => g.fillText(stamps[i], X(x), Z(z)));
  return (p, goal) => {
    ctx.drawImage(paper, 0, 0);
    ctx.save();
    ctx.strokeStyle = '#fff7bd';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(X(p.x), Z(p.z));
    ctx.lineTo(X(goal.x), Z(goal.z));
    ctx.stroke();
    ctx.setLineDash([]);
    for (const [pos, r, c] of [
      [goal, 13, '#ffec34'],
      [p, 7, 'white'],
    ]) {
      ctx.beginPath();
      ctx.arc(X(pos.x), Z(pos.z), r, 0, Math.PI * 2);
      ctx.strokeStyle = '#14254c';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = c;
      ctx.lineWidth = 3;
      ctx.stroke();
      if (pos === p) {
        ctx.fillStyle = '#ff5a37';
        ctx.fill();
      }
    }
    ctx.restore();
  };
}
