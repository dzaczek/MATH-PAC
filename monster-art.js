import * as T from 'three';
import { blocks } from './blocks.js';

const { sin, cos, PI } = Math;
const navy = 0x182444,
  gold = 0xffc448;

function mesh(root, geometry, color, x, y, z) {
  const shape = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }));
  root.add(shape);
  shape.position.set(x, y, z);
  return shape;
}

function disc(root, x, z, r, color, height = 0.02, hole = 0) {
  const m = mesh(root, new T.RingGeometry(hole, r, 48), color, x, height, z);
  m.rotation.x = -PI / 2;
  return m;
}

// The stone wall follows the same bounds as the chase logic. Clear corners
// and low scenery on the near bank keep every creature visible.
export function meadow(root, level, width, depth, pools, radius, exitPoint) {
  const { part, finish } = blocks(root);
  const [lawn, hedge, crown, petals] = [
    [0x93d972, 0x307f64, 0x41b981, 0xf06e92],
    [0x9fe5bc, 0x4962a4, 0x8589ec, 0xff9459],
    [0xb4e182, 0x008389, 0x23beac, 0xe475ff],
  ][level % 3];
  part(0, -1.4, 0, 120, 0.3, 120, 0x45bce3);
  part(0, -0.72, 0, width * 2 + 2.3, 1.3, depth * 2 + 2.3, 0xba7954);
  part(0, -0.2, 0, width * 2 + 2.5, 0.4, depth * 2 + 2.5, lawn);
  for (let i = 0; i < 165; i++) {
    const x = width * sin(i * 81.3 + level),
      z = depth * sin(i * 353.88 + 1);
    part(x, 0, z, 0.17 + 0.28 * (i % 3), 0.012, 0.11, i % 2 ? 0xa9df7d : 0x78ce76).rotation.y = i;
    if (i % 4 === 0) {
      part(x, 0.05, z, 0.14, 0.13, 0.14, 0xfff4bf);
      part(x + 0.12, 0.04, z + 0.09, 0.09, 0.09, 0.09, petals);
    }
    part(25 * sin(i * 77), -1.23, 21 * cos(i * 63.1), 1.1, 0.06, 0.13, 0x9affff);
  }
  for (const s of [-1, 1]) {
    for (let i = -width; i <= width; i++) {
      for (const [x, z] of [
        [i, s * (depth + 0.91)],
        [s * (width + 0.91), i],
      ]) {
        const h = 0.47 + 0.08 * cos(4 * i);
        part(x, h / 2, z, 0.98, h, 0.98, 0x678794);
        part(x, h, z, 0.99, 0.13, 0.99, 0xffedc4);
        part(x, 0, s === 1 ? z + 1 : z - 1, 1.21, 0.54, 1.08, hedge);
      }
    }
    for (let j = 0; j < 12; j++) {
      const x = s * (width + 2.2 + sin(j * 3)),
        z = 2.2 * j - 12;
      const h = 2 + cos(j + level);
      part(x, 0, z, 1.7, h, 1.7, hedge);
      part(x, h / 2, z, 1.45, 0.64, 1.45, crown).rotation.y = PI / 6;
      if (j % 2 === 0) {
        part(x, h / 2 + 0.7, z, 0.6, 1.8, 0.6, 0xffedd5);
        part(x, h / 2 + 1.6, z, 2.4, 0.64, 2.4, petals);
        part(x, h / 2 + 2.05, z, 1.48, 0.38, 1.48, petals);
        for (const k of [-1, 1]) part(x + k * 0.9, h / 2 + 1.94, z + 0.62, 0.35, 0.08, 0.38, 0xffefcf);
      }
      const hill = 3 + sin(j * 1.4 + s);
      part(s * j * 2, 0, -14, 2.3, hill * 1.5, 3, hedge);
      part(s * j * 2, hill * 0.75, -14, 2.1, 0.7, 2.92, crown);
    }
  }
  for (const { x, z } of pools) {
    disc(root, x, z, radius, 0x23b7db);
    disc(root, x, z, radius, 0xd1ffff, 0.04, radius - 0.16);
    disc(root, x, z, radius - 0.26, 0x8bf6ff, 0.04, radius - 0.33);
    const shield = new T.Shape();
    shield.moveTo(-0.74, 0.7);
    shield.lineTo(0, 0.96);
    shield.lineTo(0.74, 0.7);
    shield.quadraticCurveTo(0.81, -0.6, 0, -1);
    shield.quadraticCurveTo(-0.81, -0.6, -0.74, 0.7);
    mesh(root, new T.ShapeGeometry(shield), 0xedffff, x, 0.055, z).rotation.x = -PI / 2;
    part(x, 0.07, z - 0.1, 0.77, 0.02, 0.23, 0x13b2d8);
    part(x, 0.075, z - 0.1, 0.23, 0.02, 0.87, 0x13b2d8);
  }
  const gate = new T.Group();
  root.add(gate);
  gate.position.copy(exitPoint);
  gate.position.y = 1.6;
  gate.rotation.x = -0.5;
  mesh(gate, new T.TorusGeometry(1.81, 0.22, 8, 48), gold, 0, 0, 0);
  mesh(gate, new T.TorusGeometry(1.55, 0.09, 8, 48), 0xfff5ac, 0, 0, 0);
  mesh(gate, new T.CircleGeometry(1.54, 48), 0x6f38d4, 0, 0, 0);
  for (let i = 0; i < 8; i++)
    mesh(
      gate,
      new T.OctahedronGeometry(0.14),
      0xffffff,
      1.84 * cos((i * PI) / 4),
      1.84 * sin((i * PI) / 4),
      0.21,
    );
  gate.visible = false;
  const flag = new T.Group();
  root.add(flag);
  part(0, 0.94, 0, 0.08, 1.9, 0.08, navy, flag);
  part(0.45, 1.56, 0, 0.84, 0.63, 0.09, gold, flag);
  part(0.45, 1.56, 0.06, 0.24, 0.25, 0.06, 0xfff8cf, flag);
  flag.visible = false;
  finish();
  return { gate, flag };
}

function badge(root, hero = false) {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 144;
  const ctx = c.getContext('2d');
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const label = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, depthWrite: false }));
  label.renderOrder = hero ? 12 : 11;
  root.add(label);
  let old;
  return {
    label,
    set(value, color) {
      const size = innerWidth < 640 ? 1.18 : 1;
      label.scale.set(2.94 * size, 1.1 * size, 1);
      if (old === value + color) return;
      old = value + color;
      const w = 86 + String(value).length * 66;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = color;
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#182444';
      ctx.beginPath();
      ctx.roundRect((384 - w) / 2, 7, w, 128, 45);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#182444';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 110px Arial';
      ctx.fillText(value, 192, 78);
      map.needsUpdate = true;
    },
  };
}

// One instanced mesh carries all animated bodies, ears, cheeks and eyes.
export function cast(root, creatures) {
  const bodies = new T.InstancedMesh(
    new T.SphereGeometry(1, 14, 10),
    new T.MeshStandardMaterial({ roughness: 0.6 }),
    creatures.length * 22,
  );
  bodies.frustumCulled = false;
  const shadows = new T.InstancedMesh(
    new T.CircleGeometry(1, 18),
    new T.MeshBasicMaterial({ color: 0x203758, transparent: true, opacity: 0.23, depthWrite: false }),
    creatures.length + 1,
  );
  root.add(shadows);
  shadows.frustumCulled = false;
  const shade = new T.Object3D();
  shade.rotation.x = -PI / 2;
  function shadow(i, x, z, r) {
    shade.position.set(x, 0.1, z);
    shade.scale.set(r, 0.79 * r, 1);
    shade.updateMatrix();
    shadows.setMatrixAt(i, shade.matrix);
  }
  bodies.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(bodies);
  const piece = new T.Object3D(),
    color = new T.Color();
  const labels = creatures.map(() => badge(root));
  const hero = badge(root, true);
  const halo = disc(root, 0, 0, 1.16, 0x34eeff, 0.035, 0.97);
  const bubble = mesh(root, new T.SphereGeometry(1.2, 20, 12), 0x88f8ff, 0, 0, 0);
  Object.assign(bubble.material, { transparent: true, opacity: 0.26, depthWrite: false });
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.13),
    new T.MeshBasicMaterial({ color: gold }),
    18,
  );
  sparks.frustumCulled = false;
  root.add(sparks);
  let sparkAge = 1;
  const center = new T.Vector3();
  return {
    burst(p) {
      sparkAge = 0;
      center.copy(p);
    },
    draw(p, amount, protectedNow, clock, dt, done) {
      halo.visible = bubble.visible = protectedNow && !done;
      halo.position.set(p.x, 0.08, p.z);
      bubble.position.copy(p);
      bubble.scale.setScalar(1 + 0.07 * sin(6 * clock));
      hero.label.visible = !done;
      // Keep the player's number below its feet, out of the way of prey ahead.
      hero.label.position.set(p.x, p.y - 0.25, p.z + 1.65);
      hero.set(amount, '#ffcf45');
      sparks.visible = sparkAge < 0.7;
      sparkAge += dt;
      if (sparks.visible) {
        for (let i = 0; i < sparks.count; i++) {
          piece.position.set(
            center.x + 3.4 * sin(2.4 * i) * sparkAge,
            center.y + sparkAge * (6 - 8 * sparkAge),
            center.z + 3.4 * cos(2.4 * i) * sparkAge,
          );
          piece.scale.setScalar(1 - sparkAge);
          piece.updateMatrix();
          sparks.setMatrixAt(i, piece.matrix);
        }
        sparks.instanceMatrix.needsUpdate = true;
      }
      bodies.visible = !done;
      shadows.count = done ? 1 : creatures.length + 1;
      shadow(0, p.x, p.z, 0.71);
      shadows.instanceMatrix.needsUpdate = true;
      let index = 0;
      for (const [i, m] of creatures.entries()) {
        const { x, z } = m.position;
        const sign = labels[i];
        sign.label.visible = !done;
        if (done) continue;
        const kind = Math.sign(m.value - amount);
        const size = kind === 1 ? 1.05 : kind === 0 ? 0.76 : 0.59;
        const tint = kind === 1 ? 0xf24953 : kind === 0 ? 0x7670f4 : 0x12c792;
        const hop = Math.abs(sin(clock * (m.chasing ? 7 : 4) + i * 2.7));
        const y = size * (0.93 + 0.38 * hop);
        shadow(i + 1, x, z, size * (0.9 - 0.12 * hop));
        function ball(a, b, c, rx, ry, rz, t) {
          piece.position.set(
            x + size * a,
            y + size * (b * 0.67 + c * 0.74),
            z + size * (c * 0.67 - b * 0.74),
          );
          piece.scale.set(rx * size, ry * size, rz * size);
          piece.updateMatrix();
          bodies.setMatrixAt(index, piece.matrix);
          bodies.setColorAt(index++, color.setHex(t));
        }
        ball(0, 0, 0, 1.03, 0.89 + 0.1 * hop, 0.98, tint);
        for (const s of [-1, 1]) {
          ball(s * 0.72, 0.67 + 0.08 * hop, 0, 0.29, 0.37, 0.35, tint);
          ball(s * 0.72, 0.67 + 0.08 * hop, 0.22, 0.16, 0.23, 0.17, 0xffcf9a);
          ball(s * 0.47, -0.72, 0.26, 0.39, 0.25, 0.28, tint);
          ball(s * 0.36, 0.15, 0.89, 0.285, 0.29, 0.27, 0xffffff);
          ball(s * 0.33, 0.15, 1.1, 0.16, 0.18, 0.15, navy);
          ball(s * 0.33 - 0.04, 0.24, 1.22, 0.05, 0.05, 0.05, 0xffffff);
          ball(s * 0.61, -0.21, 0.81, 0.17, 0.105, 0.1, 0xffb693);
        }
        ball(0, -0.31, 0.94, 0.25, m.chasing ? 0.28 : 0.13, 0.1, navy);
        ball(0, -0.4, 1, 0.15, 0.079, 0.06, 0xff859c);
        sign.set(m.value, kind === 1 ? '#ff9b94' : kind === 0 ? '#cbc6ff' : '#8dffcd');
        sign.label.position.set(x, size + 1.83, z - 0.43);
      }
      bodies.count = index;
      bodies.instanceMatrix.needsUpdate = true;
      bodies.instanceColor.needsUpdate = true;
    },
  };
}
