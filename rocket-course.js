import * as T from 'three';
import { rocketModel } from './speedways.js';
import { V, group, kit, glow } from './expedition.js';
import { voyage } from './voyage.js';
const { sin, cos, PI } = Math;

function universe(root) {
  const sky = new T.Mesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
    void main(){ray=position;gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww;}`,
      fragmentShader: `varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);
      float band=d.y+.21*sin(4.*d.x+1.)+.04*sin(17.*d.x);
      float haze=.7+.2*sin(12.*d.x+8.*d.y)+.08*cos(46.*d.y-3.*sin(21.*d.x));
      vec3 c=vec3(.009,.009,.065)+haze*exp(-abs(band)*5.)*vec3(.32,.021,.37);
      c+=exp(-abs(d.y-.36*d.x+.41)*6.)*vec3(.008,.1,.36);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 10;
  root.add(sky);
  let seed = 684;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const stars = [];
  for (let i = 0; i < 6400; i++) stars.push(rand() * 270 - 135, rand() * 164 - 82, rand() * 510 - 475);
  const field = new T.BufferGeometry();
  field.setAttribute('position', new T.Float32BufferAttribute(stars, 3));
  root.add(new T.Points(field, new T.PointsMaterial({ color: 0xe6fbff, size: 0.24, fog: false })));
}

function planet(root, x, y, z, r, palette, tilt, ringed) {
  const g = group(root, x, y, z);
  g.rotation.z = tilt;
  const orb = new T.SphereGeometry(r, 56, 40);
  const pos = orb.attributes.position,
    col = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getY(i) / r + 0.04 * sin(pos.getX(i) * 0.67) + 0.014 * sin(pos.getZ(i) * 1.1);
    const color = new T.Color(palette[Math.floor(20 + u * 7) % palette.length]);
    col.push(color.r, color.g, color.b);
  }
  orb.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const body = new T.Mesh(
    orb,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.7,
      emissive: palette[0],
      emissiveIntensity: 0.13,
    }),
  );
  g.add(body);
  if (ringed) {
    for (const [a, b, color] of [
      [1.21, 1.31, 0xb885fa],
      [1.37, 1.69, 0xffdb94],
      [1.72, 1.78, 0xfffce1],
      [1.84, 1.88, 0xe39cfd],
    ]) {
      const ring = new T.Mesh(
        new T.RingGeometry(a * r, b * r, 90),
        new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
      );
      ring.rotation.x = 1.31;
      g.add(ring);
    }
  }
  const moon = group(g);
  const m = kit(moon);
  m.piece('rock', 0xc7d6ef, 0, 0, 0, r * 0.39);
  for (let j = 0; j < 6; j++)
    m.piece('oval', 0x8394ae, 0.1 * r * cos(j * 2.7), 0.1 * r * sin(j * 2.7), r * 0.13, r * 0.072);
  m.bake();
  return (time) => {
    const a = 1.3 + time * 0.19;
    body.rotation.y = time * 0.12;
    moon.position.set(cos(a) * r * 1.41, sin(a) * r * 1.42, 0.88 * r);
  };
}

function spaceport(root, slots) {
  universe(root);
  const orange = [0xf37645, 0xffb051, 0xffdda1, 0xf98742, 0xe45049];
  const blue = [0x4c46ec, 0x1bd1f9, 0x98fafe, 0x3e84ee, 0x6562fc];
  const planets = [];
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1;
    planets.push(
      planet(
        root,
        side * (31 + 3 * sin(i)),
        5 * cos(i * 4),
        -34 - i * 34,
        9 + 1.33 * sin(i),
        i % 2 ? blue : orange,
        -side * 0.27,
        i % 3 !== 1,
      ),
    );
  }
  const { piece: p, bake } = kit(root);
  const rocks = [];
  for (let j = 0; j < 165; j++) {
    const x = (j % 2 ? 1 : -1) * (18 + 7 * (1 + sin(j * 7))),
      y = 16 * cos(j * 3),
      z = -j * 1.95;
    p('rock', j % 3 ? 0x74617c : 0x9a7671, x, y, z, 1.5 + sin(j), 2.1, 2.4, j);
  }
  for (const [i, b] of slots.entries()) {
    if (!i) continue;
    const a = slots[i - 1];
    // Soft bumpers sit beside, never on, the direct path to the number.
    for (const s of [-1, 1]) {
      const pos = b.clone().lerp(a, 0.5);
      pos.x += s * 6;
      const g = group(root, ...pos);
      rocks.push(g);
      const stone = kit(g);
      stone.piece('rock', 0x885975, 0, 0, 0, 3.8, 3.4, 3.3, i);
      for (let k = 0; k < 6; k++)
        stone.piece('rock', 0xbc8093, cos(k * 3) * 1.1, sin(k * 3) * 1.12, 0.96, 0.96, 0.72, 0.95, k);
      stone.piece('ring', glow(0xff8745), 0, 0, 0, 4.35, 4.35, 4.35, 0.2, 0.9);
      stone.bake();
    }
  }
  for (const z of [-19, -103, -196, -292]) {
    for (const s of [-1, 1]) {
      const x = s * 19;
      p('log', 0xc3ebff, x, 0, z, 2.9, 6.6, 2.9);
      p('log', 0xf26737, x, 1.9, z, 3.2, 0.65, 3.2);
      p('oval', 0x22ddfa, x, 3.15, z, 2.89, 2.52, 2.89);
      for (const sign of [-1, 1]) {
        p('box', 0x7183be, x, sign * 6.2, z, 0.33, 6, 0.45);
        p('box', 0xffaf39, x, sign * 7.3, z, 5.25, 5.92, 0.38);
        for (let v = -1; v <= 1; v++)
          for (let u = -1; u <= 1; u++)
            p('box', 0x304eca, x + u * 1.66, sign * 7.3 + v * 1.9, z + 0.22, 1.54, 1.79, 0.15);
      }
    }
  }
  const gates = slots.map((a, i) => {
    const g = group(root, ...a),
      r = kit(g);
    for (let j = 0; j < 8; j++) {
      const b = (j * PI) / 4;
      r.piece('box', 0x586899, cos(b) * 3.2, sin(b) * 3.2, 0, 2.71, 0.6, 1.15, b + PI / 2);
      r.piece(
        'box',
        glow(j % 2 ? 0x52eeff : 0xff9f40),
        cos(b) * 3.17,
        sin(b) * 3.17,
        0.61,
        1.78,
        0.2,
        0.14,
        b + PI / 2,
      );
    }
    for (const s of [-1, 1]) r.piece('ring', glow(0x71f4ff), 0, 0, s * 0.27, 5.8);
    if (i === 4 || i === 8) {
      for (let n = 1; n < 5; n++)
        r.piece('ring', glow(n % 2 ? 0x71f4ff : 0xc491ff), 0, 0, n * 1.32, 6 + n * 0.68);
    }
    r.bake();
    return g;
  });
  bake();
  const ship = group(root),
    hull = group(ship);
  hull.rotation.y = PI / 2;
  const engine = rocketModel(hull);
  const wings = kit(ship);
  for (const s of [-1, 1]) {
    wings.piece('log', 0xbad1f3, s * 1.21, 0, 0.8, 0.42, 1.88, 0.42, 0, PI / 2);
    wings.piece('log', glow(0x5feaff), s * 1.21, 0, 1.77, 0.4, 0.31, 0.4, 0, PI / 2);
    wings.piece('cone', 0xff4130, s * 1.21, 0, -0.45, 0.42, 0.71, 0.42, 0, -PI / 2);
    wings.piece('box', 0xff4728, s * 1.22, 0.39, 1.31, 0.13, 0.86, 0.54, -s * 0.25);
  }
  wings.bake();
  return {
    ship,
    clear(i) {
      gates[i].visible = false;
    },
    contact(p, v) {
      for (const { position: rock } of rocks) {
        const dist = p.distanceTo(rock);
        if (dist >= 2.6) continue;
        // Guide the hull around the asteroid without pinning its nose to the rock.
        const side = Math.sign(p.x - rock.x) || 1;
        p.x = T.MathUtils.clamp(
          rock.x + side * Math.sqrt(2.6 ** 2 - (p.z - rock.z) ** 2 - (p.y - rock.y) ** 2),
          -15,
          15,
        );
        v.x = side * 2;
      }
    },
    tick(p, time, dt, boost, v) {
      engine.tick(dt, boost ? 1.64 : Math.abs(v.z) > 0.1 ? 0.88 : 0.26);
      // Cut away asteroids between the chase camera and the ship, including on reverse.
      for (const rock of rocks) rock.visible = rock.position.z < p.z + 1.5;
      for (const spin of planets) spin(time);
    },
  };
}
export function createRocketCourse(scene, index, team, rescue) {
  const mirror = index % 2 ? 1 : -1;
  const layout = [0, 7, 10, -3, -9, 2, 11, 5, -7, -1].map((x, i) => [
    x * mirror,
    i ? 5.7 * sin(i * 1.75 + index * 0.17) : 0,
    17 + i * 29,
  ]);
  return voyage(scene, index, team, rescue, {
    kind: 'orbit',
    sky: 0x0c1133,
    fog: 0x271754,
    near: 36,
    far: 137,
    layout,
    decorate: spaceport,
  });
}
