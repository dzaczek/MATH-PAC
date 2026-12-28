import * as T from 'three';
import { group, kit, glow } from './expedition.js';
import { voyage } from './voyage.js';

const { sin, cos, PI } = Math;
const gold = 0xffbd20,
  metal = 0x143f66,
  mint = 0x6affea;

function submarine(root) {
  const ship = group(root),
    h = kit(ship);
  h.piece('oval', gold, 0, -0.12, 0, 2.24, 1.76, 4.52);
  h.piece('oval', 0xf68b21, 0, -0.18, 0.15, 2.31, 0.82, 4.23);
  h.piece('oval', 0x127b98, 0, 0, -1.34, 1.85, 1.5, 2.13);
  h.piece('oval', 0x52d5ef, 0, 0.39, -1.6, 1.48, 0.88, 1.51);
  h.piece('log', metal, 0, 0.45, 0, 1.76, 0.36, 1.76);
  h.piece('log', gold, 0, 0.59, 0, 1.89, 0.12, 1.89);
  h.piece('log', metal, 0.74, 0.91, -0.6, 0.18, 1.25, 0.18);
  h.piece('log', gold, 0.74, 1.51, -0.82, 0.29, 0.69, 0.29, 0, PI / 2);
  for (const s of [-1, 1]) {
    h.piece('box', 0x1eadc2, s * 1.14, -0.12, 0.62, 1.42, 0.19, 1.05, 0, 0, -s * 0.3);
    h.piece('log', metal, s * 1.28, -0.04, 0.63, 0.64, 1.76, 0.64, 0, PI / 2);
    h.piece('log', gold, s * 1.28, -0.04, 0.62, 0.7, 1.35, 0.7, 0, PI / 2);
    h.piece('log', glow(mint), s * 1.28, -0.04, 1.55, 0.44, 0.12, 0.44, 0, PI / 2);
    h.piece('oval', glow(0xfffdac), s * 0.9, -0.08, -1.21, 0.4);
  }
  h.piece('log', metal, 0, -0.16, 2, 0.81, 0.62, 0.81, 0, PI / 2);
  h.piece('ring', gold, 0, -0.16, 2.29, 1.35);
  h.bake();
  const prop = group(ship, 0, -0.16, 2.38),
    f = kit(prop);
  for (let i = 0; i < 4; i++)
    f.piece(
      'oval',
      0xfe7c25,
      0.32 * cos((i * PI) / 2),
      0.32 * sin((i * PI) / 2),
      0,
      0.61,
      0.23,
      0.13,
      (i * PI) / 2 + 0.24,
    );
  f.piece('oval', 0xffea87, 0, 0, 0.05, 0.31);
  f.bake();
  return { ship, prop };
}

function reef(root, slots) {
  const { piece: p, bake } = kit(root);
  const sand = 0xffcb89;
  const wrecks = [
    [-21, -29],
    [21, -104],
    [-21, -183],
  ];
  p('box', sand, 0, -12.1, -110, 100, 2, 310);
  p('box', glow(0x56cadd), 0, 16, -110, 125, 0.3, 310);
  for (let i = 0; i < 152; i++) {
    const z = 8 - i * 1.84;
    const s = i % 2 ? 1 : -1;
    const cove = wrecks.some(([x, depth]) => Math.sign(x) === s && Math.abs(z - depth) < 12);
    const x = s * ((cove ? 34 : 23) + 2 * cos(i * 2));
    p('rock', i % 3 ? 0x18567b : 0x1c7193, x, -7, z, 12, 17 + 11 * sin(i * 2.7), 10, 0.19 * sin(i));
    for (let j = 0; j < 4; j++) {
      const a = sin(21 * i + j) * 19;
      p('oval', 0xffe399, a, -11.05, z + j, 0.8, 0.16, 0.29);
      p('oval', glow(0x91fbed), a, 15.77, z + j, 1.8, 0.17, 0.42);
    }
    const u = s * (16 + 1.6 * sin(i * 9)),
      h = -10.64 + 2.25 * sin(i * 0.36);
    p('rock', 0x408faa, u, h - 1.6, z, 6, 4, 5);
    const coral = [0xff523b, 0xff8840, 0xe549a4, 0x7436b5][i % 4];
    for (let j = -2; j <= 2; j++) {
      const b = u + j * 0.57,
        t = h + 2.91 + 1.6 * cos(i + j);
      p('log', coral, b, (h + t) / 2, z, 0.33, t - h, 0.33, j * 0.15);
      const tip = b - (sin(j * 0.15) * (t - h)) / 2;
      p('oval', 0xffce73, tip, t, z, 0.43, 0.33, 0.41);
      p('log', coral, b + 0.28, t - 1.17, z, 0.27, 1.22, 0.27, -0.78);
    }
    if (!cove && i % 3 === 0)
      for (let k = 0; k < 5; k++) {
        const xx = s * (17.9 + 0.71 * k);
        for (let j = 0; j < 7; j++)
          p(
            'oval',
            j % 2 ? 0x22b69e : 0x4adb8b,
            xx + 0.38 * sin(j * 4),
            -9 + j * 1.52,
            z,
            0.58,
            2.27,
            0.25,
            0.31 * cos(j + k),
          );
      }
  }
  // The wrecks lie off the route. Their masts and portholes are visible from both sides.
  for (const [x, z] of wrecks) {
    const wreck = group(root, x, -7, z),
      w = kit(wreck);
    wreck.rotation.set(0.16, x > 0 ? -0.75 : 0.75, 0.23);
    for (let j = 0; j < 6; j++)
      w.piece('box', j % 2 ? 0xae5028 : 0xdb8140, 0, 0.49 * j, 0, 10 + j * 0.78, 0.5, 4 + j * 0.38);
    for (let i = -2; i <= 2; i++) {
      w.piece('log', metal, 2.55 * i, 1.8, 2.78, 1.16, 0.33, 1.16, 0, PI / 2);
      w.piece('ring', gold, 2.55 * i, 1.8, 2.99, 1.16);
    }
    w.piece('box', gold, 0, 3.01, 0, 14.4, 0.21, 6);
    w.piece('log', 0x743924, 0, 8, 0, 0.44, 11, 0.44);
    w.piece('box', 0x864531, 0, 11.74, 0, 9, 0.23, 0.33);
    for (let j = 0; j < 8; j++)
      w.piece(
        'box',
        0xffedb5,
        j - 3.5,
        9.3 + sin(j) * 0.25,
        0.23 + 1.12 * sin((j * PI) / 7),
        1.1,
        4.6 - 0.39 * (j % 3),
        0.12,
      );
    w.piece('box', 0xf13049, 1.5, 13.07, 0, 3, 1.34, 0.16);
    w.bake();
  }
  const fish = [];
  for (let i = 0; i < 17; i++) {
    const school = group(root),
      f = kit(school);
    for (let j = 0; j < 5; j++) {
      const x = 1.89 * j,
        y = sin(j * 3.6),
        z = cos(j * 3);
      const color = [0xff7330, 0xffcc37, 0xf33d93][i % 3];
      f.piece('oval', color, x, y, z, 1.4, 0.86, 0.54);
      f.piece('oval', 0xfffeed, x - 0.17, y, z, 0.27, 0.87, 0.56);
      f.piece('cone', color, x - 0.84, y, z, 0.91, 0.72, 0.24, -PI / 2);
      for (const s of [-1, 1]) f.piece('oval', metal, x + 0.39, y + 0.09, z + s * 0.21, 0.161);
    }
    f.bake();
    fish.push(school);
  }
  const targets = slots.map((a, i) => {
    const g = group(root, ...a),
      r = kit(g);
    for (let j = 0; j < 22; j++) {
      const angle = (j * PI) / 11;
      r.piece(
        'oval',
        j % 2 ? glow(mint) : 0xf6faff,
        2.74 * cos(angle),
        2.74 * sin(angle),
        0,
        j % 2 ? 0.19 : 0.33,
      );
    }
    if (i % 3 === 1) {
      // Retire the arch with the pearls so the camera never passes through a column.
      const { piece: p, beam } = r;
      for (const s of [-1, 1]) {
        const x = s * 5.45;
        p('log', 0x77c8b3, x, -(a.y + 8) / 2, 0, 1.52, a.y + 14, 1.52);
        for (const y of [-2, 1, 3]) p('log', 0x316597, x, y, 0, 1.76, 0.43, 1.76);
        p('box', 0x55bea9, x, 4, 0, 2.41, 0.7, 2.3);
        beam(new T.Vector3(x, 4.4, 0), new T.Vector3(0, 6.6, 0), 1.33, 0x57b795, 'box', 1.8);
      }
    }
    r.bake();
    return g;
  });
  const shafts = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader:
        'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;void main(){float a=1.-abs(v.x*2.-1.);gl_FragColor=vec4(.47,.95,1.,.28*v.y*a*a);}',
    }),
    62,
  );
  const dummy = new T.Object3D();
  for (let i = 0; i < 62; i++) {
    dummy.position.set(17 * sin(5 * i), 4, -4 * i);
    dummy.rotation.z = 0.31;
    dummy.scale.set(8, 28, 1);
    dummy.updateMatrix();
    shafts.setMatrixAt(i, dummy.matrix);
  }
  root.add(shafts);
  bake();
  const { ship, prop } = submarine(root);
  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshStandardMaterial({ color: 0xb8fdff, transparent: true, opacity: 0.46, depthWrite: false }),
    95,
  );
  bubbles.frustumCulled = false;
  root.add(bubbles);
  const pulse = group(root);
  const disc = kit(pulse);
  disc.piece('ring', glow(mint), 0, 0, 0, 1);
  disc.bake();
  let sonar = 0;
  return {
    ship,
    scan() {
      sonar = 4;
    },
    scanning() {
      return sonar > 0;
    },
    clear(i) {
      targets[i].visible = false;
    },
    tick(p, time, dt, boost, v) {
      prop.rotation.z = time * (4 + Math.abs(v.z) * 1.8);
      sonar = Math.max(0, sonar - dt);
      pulse.visible = sonar > 0;
      if (pulse.visible) {
        const wave = (4 - sonar) % 1;
        pulse.position.copy(p);
        pulse.position.z -= wave * 18;
        pulse.scale.setScalar(1 + wave * 11);
      }
      fish.forEach((g, i) => {
        const a = 0.31 * time + i;
        g.position.set(sin(a) * 14, 6 * cos(i * 4) + sin(time + i), -10 - 14 * i);
        g.visible = g.position.z < p.z + 1;
        g.rotation.y = cos(a) > 0 ? 0 : PI;
      });
      for (let i = 0; i < bubbles.count; i++) {
        const u = (time * 0.48 + i * 0.618) % 1;
        const s = 0.052 + 0.046 * cos(i * 3);
        dummy.position.set(
          p.x + (i % 2 ? 1 : -1) * (1.3 + 0.23 * sin(i)) + u * 0.46,
          p.y - 0.63 + u * u * 3,
          p.z + 1.58 + u * 4,
        );
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        bubbles.setMatrixAt(i, dummy.matrix);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    },
  };
}

export function createDive(scene, index, team, rescue) {
  const layout = [0, -6, 2, 9, 3, -8, -3, 8, 5, -4].map((x, i) => [
    x * (index % 2 ? -1 : 1),
    i ? 5.4 * sin(i * 1.39 + index * 0.17) : 0,
    13 + 21 * i,
  ]);
  return voyage(scene, index, team, rescue, {
    kind: 'dive',
    sky: 0x0e83ab,
    fog: 0x0b92b9,
    near: 11,
    far: 65,
    layout,
    decorate: reef,
  });
}
