import * as T from 'three';
import { islands, routes, butterflies, medalCount, flat } from './sky-route.js';
import { reduced } from './camera.js';

const { sin, cos, PI } = Math;
const gold = 0xffbb29,
  cream = 0xfff6cf,
  ink = 0x392859;
const paints = [0xff5988, 0xff9632, 0x24ceff, 0xb571ff];

// One batch per shape, including the flowers at both ends of each jump.
export function gardens(root) {
  const shapes = {
    orb: new T.SphereGeometry(1, 12, 8),
    stem: new T.CylinderGeometry(1, 1, 1, 12),
    roof: new T.ConeGeometry(1, 1, 16),
    jewel: new T.OctahedronGeometry(),
    hoop: new T.TorusGeometry(1, 0.065, 8, 36),
  };
  const batches = new Map(),
    part = new T.Object3D();
  function put(shape, color, x, y, z, w, h = w, d = w, roll = 0, pitch = 0) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.set(pitch, 0, roll);
    part.updateMatrix();
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape).push([color, part.matrix.clone()]);
  }
  for (const island of islands) {
    for (const { start: p, type, reverse, from } of island.paths) {
      if (type !== 'spring' && !(type === 'lift' && reverse)) continue;
      if (from === 2 && !reverse) continue;
      const color = type === 'lift' ? gold : 0xfa5689;
      for (let i = 0; i < 10; i++) {
        const a = (PI * i) / 5;
        put(
          'orb',
          i % 2 ? color : cream,
          p.x + cos(a) * 0.78,
          p.y + 0.14,
          p.z + sin(a) * 0.78,
          0.44,
          0.17,
          0.44,
        );
      }
      put('stem', gold, p.x, p.y + 0.18, p.z, 0.68, 0.29, 0.68);
      for (let i = 0; i < 3; i++)
        put('jewel', cream, p.x, p.y + 0.47 + i * 0.33, p.z, 0.19 - i * 0.035, 0.2, 0.17);
    }
    if (island.id < medalCount) continue;
    const { x, y, z, r, id } = island;
    // Use the widest gaps between paths so the entrances stay clear.
    const gap = (u, v) =>
      island.paths.every(({ dir }) => u * dir.x + v * dir.z < 0 || Math.abs(u * dir.z - v * dir.x) > 2.35);
    for (let i = 0; i < 12; i++) {
      const a = (PI * i) / 6,
        u = cos(a) * (r - 0.58),
        v = sin(a) * (r - 0.58);
      if (!gap(u, v) || v > 1.3) continue;
      const h = 1.6 + 0.67 * cos(i * 4 + id);
      if (id < 16) {
        put('stem', 0x448749, x + u, y + h / 2, z + v, 0.085, h, 0.085);
        for (const s of [-1, 1])
          put('orb', 0x76ce3d, x + u + s * 0.29, y + h * 0.42, z + v, 0.46, 0.17, 0.18, s * 0.52);
        for (let k = 0; k < 10; k++) {
          const b = (PI * k) / 5;
          put(
            'orb',
            k % 2 ? gold : 0xffe252,
            x + u + 0.48 * cos(b),
            y + h + 0.48 * sin(b),
            z + v,
            0.34,
            0.18,
            0.13,
            b,
          );
        }
        put('orb', 0x8d4023, x + u, y + h, z + v, 0.39, 0.39, 0.23);
        put('orb', gold, x + u - 0.1, y + h + 0.13, z + v + 0.19, 0.07);
      } else {
        for (let k = -1; k <= 1; k++) {
          const size = (k ? 0.8 : 1.55) * h;
          put(
            'jewel',
            [0x53cbea, 0xa674ff, 0xff93cd][k + 1],
            x + u + k * 0.47,
            y + size * 0.33,
            z + v,
            0.49,
            size * 0.7,
            0.5,
            -k * 0.35,
          );
          put(
            'jewel',
            cream,
            x + u + k * 0.55,
            y + size * 0.5,
            z + v + 0.3,
            0.11,
            size * 0.18,
            0.12,
            -k * 0.35,
          );
        }
      }
    }
  }
  // The rainbow bridges frame the top of each waterfall.
  for (const id of [12, 20]) {
    const { x, y, z, r } = islands[id],
      side = Math.sign(x);
    for (const [i, tint] of [0xf75174, 0xffa636, 0xffec6a, 0x5de9c3, 0x779fff].entries()) {
      const radius = 4.4 - i * 0.2;
      for (let k = 0; k <= 32; k++) {
        const a = (k * PI) / 32;
        put('stem', tint, x + radius * cos(a), y + radius * sin(a), z - 1.6, 0.128, 0.5, 0.128, a);
      }
    }
    for (let i = -3; i <= 3; i++) {
      const h = 12 + cos(i * 4) * 2;
      put(
        'orb',
        i % 2 ? 0x8dedff : 0x39c8ff,
        x + side * (r + 0.09),
        y - h / 2,
        z + i * 0.39,
        0.52,
        h / 2 + 0.24,
        0.45,
      );
      put('orb', cream, x + side * (r - 0.1), y + 0.08, z + i * 0.39, 0.49, 0.33, 0.41);
    }
  }
  // Striped lookout towers at the far ends of the gardens.
  for (const id of [14, 17]) {
    const { x, y, z } = islands[id],
      u = x + Math.sign(x) * 3.35,
      v = z - 1;
    const tint = id === 14 ? 0xff505d : 0x4855e8;
    for (let i = 0; i < 5; i++)
      put('stem', i % 2 ? cream : tint, u, y + 0.45 + 0.9 * i, v, 1.15 - 0.075 * i, 0.9, 1.15 - 0.075 * i);
    put('stem', ink, u, y + 4.5, v, 1.32, 0.19, 1.32);
    put('stem', 0xffe773, u, y + 5.25, v, 0.83, 1.36, 0.83);
    for (let i = 0; i < 8; i++)
      put(
        'stem',
        ink,
        u + 0.83 * cos((i * PI) / 4),
        y + 5.25,
        v + 0.83 * sin((i * PI) / 4),
        0.06,
        1.42,
        0.06,
      );
    put('roof', tint, u, y + 6.53, v, 1.41, 1.4, 1.41);
    put('orb', gold, u, y + 7.26, v, 0.22);
  }
  // Show the jump trajectories even when the far flower is above the camera.
  for (const path of routes) {
    if (path.type !== 'spring' || path.from < medalCount) continue;
    const steps = Math.ceil(path.length * 0.86) + 5;
    for (let i = 1; i < steps; i++) {
      const p = path.point(i / steps);
      put('jewel', i % 2 ? gold : cream, p.x, p.y + 0.44, p.z, 0.115, 0.16, 0.115);
    }
  }
  const clay = new T.MeshStandardMaterial();
  for (const [shape, items] of batches) {
    const mesh = new T.InstancedMesh(shapes[shape], clay, items.length);
    items.forEach(([color, m], i) => {
      mesh.setColorAt(i, new T.Color(color));
      mesh.setMatrixAt(i, m);
    });
    root.add(mesh);
  }

  const bugs = butterflies.map((id, i) => {
    const bug = new T.Group();
    const wingMat = new T.MeshStandardMaterial({
      color: paints[i],
      emissive: paints[i],
      emissiveIntensity: 0.3,
    });
    const spotMat = new T.MeshBasicMaterial({ color: cream });
    function oval(parent, mat, x, y, z, w, h, d, angle = 0) {
      const piece = new T.Mesh(shapes.orb, mat);
      piece.position.set(x, y, z);
      piece.scale.set(w, h, d);
      piece.rotation.z = angle;
      parent.add(piece);
    }
    const wings = [-1, 1].map((s) => {
      const wing = new T.Group();
      bug.add(wing);
      oval(wing, wingMat, s * 0.5, 0.34, 0, 0.47, 0.77, 0.15, -s * 0.7);
      oval(wing, wingMat, s * 0.42, -0.33, 0, 0.37, 0.45, 0.13, s * 0.72);
      oval(wing, spotMat, s * 0.75, 0.58, 0.128, 0.17, 0.19, 0.04);
      oval(wing, spotMat, s * 0.53, -0.42, 0.13, 0.11, 0.13, 0.04);
      oval(wing, spotMat, s * 0.17, 0.58, 0, 0.04, 0.31, 0.05, -s * 0.43);
      return wing;
    });
    oval(bug, new T.MeshStandardMaterial({ color: ink }), 0, 0, 0.07, 0.15, 0.57, 0.16);
    const halo = new T.Mesh(shapes.hoop, spotMat);
    halo.rotation.x = PI / 2;
    halo.scale.setScalar(1.38);
    halo.position.copy(islands[id]);
    halo.position.y += 0.055;
    root.add(halo, bug);
    return { id, bug, wings, halo };
  });
  const ring = new T.Mesh(shapes.hoop, new T.MeshBasicMaterial({ color: 0xffdf36 }));
  ring.rotation.x = PI / 2;
  ring.visible = false;
  root.add(ring);
  const found = new Set();
  return {
    found,
    collect(p) {
      for (const { id, bug, halo } of bugs) {
        if (found.has(id) || flat(p, islands[id]) > 1.52 || Math.abs(p.y - islands[id].y - 0.6) > 0.3)
          continue;
        found.add(id);
        bug.visible = halo.visible = false;
        return true;
      }
      return false;
    },
    tick(time, p, landing) {
      ring.visible = !!landing;
      if (landing) {
        ring.position.copy(landing);
        ring.position.y += 0.21;
        ring.scale.setScalar(landing.r * 0.72);
      }
      bugs.forEach(({ id, bug, wings }, i) => {
        const a = i * 1.7 + (reduced ? 0 : time);
        if (found.has(id)) {
          bug.visible = !!landing;
          if (!landing) return;
          bug.scale.setScalar(0.54);
          bug.position.copy(p);
          bug.position.x += 1.55 * cos(a);
          bug.position.z += 1.55 * sin(a);
          bug.position.y += 0.35 * sin(2 * a);
        } else {
          bug.position.copy(islands[id]);
          bug.position.y += 1.53 + 0.21 * sin(a * 2.7);
        }
        bug.rotation.y = 0.35 * sin(a * 2);
        wings[0].rotation.y = 0.24 + 0.62 * sin(a * 7);
        wings[1].rotation.y = -wings[0].rotation.y;
      });
    },
  };
}

// The minimap stays north-up like the camera. Draw in the shared HUD canvas
// without changing its backing size for subsequent stages.
export function gardenMap() {
  const ctx = document.getElementById('map').getContext('2d');
  let last = '';
  return (p, count, found, landing) => {
    const key = [Math.round(p.x * 2), Math.round(p.z * 2), count, found.size, landing?.id].join();
    if (key === last) return;
    last = key;
    ctx.save();
    ctx.setTransform(ctx.canvas.width / 140, 0, 0, ctx.canvas.height / 220, 0, 0);
    ctx.clearRect(0, 0, 140, 220);
    const x = (a) => 70 + 2.03 * a.x,
      y = (a) => 171 + 1.88 * a.z;
    function dot(a, r, color, outline = '#244768') {
      ctx.beginPath();
      ctx.arc(x(a), y(a), r, 0, 2 * PI);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
    for (const path of routes) {
      ctx.beginPath();
      ctx.moveTo(x(islands[path.from]), y(islands[path.from]));
      ctx.lineTo(x(islands[path.to]), y(islands[path.to]));
      ctx.strokeStyle = path.type === 'slide' ? '#6cecff' : '#ffeba4';
      ctx.lineWidth = 2;
      ctx.setLineDash(path.type === 'spring' ? [2, 2] : []);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const a of islands) {
      dot(a, 4.7, a.id < medalCount ? '#fff5ce' : a.id < 16 ? '#ffcd57' : '#7efac9');
      if (butterflies.includes(a.id) && !found.has(a.id)) {
        ctx.font = '15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🦋', x(a), y(a) + 5);
      }
    }
    dot(landing ?? islands[Math.min(count, 9)], 7, '#ffb03d', '#fff');
    dot(p, 5, '#ff3657', '#fff');
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🦋  ' + found.size + ' / ' + butterflies.length, 70, 211);
    ctx.restore();
  };
}
