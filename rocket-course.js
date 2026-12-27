import * as T from 'three';
import { t } from './i18n.js';
import { animalTrain, animalName, rescueIcon } from './animals.js';
import { rocketModel } from './speedways.js';

const { sin, cos, PI } = Math;
const { clamp, damp } = T.MathUtils;
const tau = 2 * PI;

export function createRocketCourse(scene, level, team, rescue) {
  const group = new T.Group();
  scene.add(group);
  const oldBackground = scene.background,
    oldFog = scene.fog;
  scene.background = new T.Color(0x0d113b);
  scene.fog = null;
  const color = new T.Color().setHSL((0.57 + level * 0.079) % 1, 0.76, 0.35);
  const spawn = new T.Vector3(0, 0, 0);
  const slots = Array.from({ length: 10 }, (_, i) => ({
    flying: true,
    x: 10 + i * 14,
    y: i === 0 ? 0 : 4.7 * sin(i * (1.37 + (level % 4) * 0.19) + level * 0.9),
    z: 0,
  }));
  const exitPoint = new T.Vector3(151, 0, 0);
  const route = [spawn, ...slots.map((v) => new T.Vector3(v.x, v.y, 0)), exitPoint];
  let seed = level + 1;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function mesh(geo, material, x, y, z, parent = group) {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function ring(radius, width, tint, x, y, z, parent) {
    return mesh(
      new T.TorusGeometry(radius, width, 8, 56),
      new T.MeshBasicMaterial({ color: tint }),
      x,
      y,
      z,
      parent,
    );
  }
  // Background objects sit at different depths for parallax while steering.
  mesh(
    new T.PlaneGeometry(460, 220),
    new T.ShaderMaterial({
      uniforms: { tint: { value: color } },
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 tint;
    void main(){
      float y=v.y+12.*sin(v.x*.08)+3.*cos(v.x*.15+v.y*.09);
      vec3 c=vec3(.008,.009,.057)+.65*tint*exp(-abs(y)/19.)+vec3(.085,.01,.15)*exp(-abs(y+17.)/12.);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
    }),
    75,
    0,
    -43,
  );
  const stars = [];
  for (let i = 0; i < 1900; i++) stars.push(random() * 290 - 68, random() * 72 - 36, -8 - random() * 31);
  const field = new T.BufferGeometry();
  field.setAttribute('position', new T.Float32BufferAttribute(stars, 3));
  group.add(new T.Points(field, new T.PointsMaterial({ color: 0xe6faff, size: 0.16 })));
  const planets = [];
  for (let i = 0; i < 7; i++) {
    const x = 6 + i * 25,
      y = (i % 2 ? 1 : -1) * (8 + random() * 5),
      z = -16 - random() * 8;
    const r = 3 + random() * 3.6;
    const tint = new T.Color().setHSL((0.51 + i * 0.21 + level * 0.07) % 1, 0.78, 0.62);
    const planet = mesh(
      new T.SphereGeometry(r, 36, 22),
      new T.MeshStandardMaterial({ color: tint }),
      x,
      y,
      z,
    );
    planet.rotation.z = (random() - 0.5) * 0.8;
    if (i % 2 === 0) {
      const disk = mesh(
        new T.RingGeometry(r * 1.25, r * 1.7, 64),
        new T.MeshBasicMaterial({ color: 0xffdd97, side: T.DoubleSide }),
        0,
        0,
        0,
        planet,
      );
      disk.rotation.x = 1.28;
      ring(1.85 * r, 0.055, 0x9eeaff, 0, 0, 0, planet).rotation.x = 1.28;
    }
    const moon = mesh(
      new T.IcosahedronGeometry(0.72, 1),
      new T.MeshStandardMaterial({ color: 0xd9e6ff }),
      0,
      0,
      0,
      planet,
    );
    planets.push({ moon, r });
  }
  const rings = slots.map(({ x, y }) => ring(2.13, 0.072, 0x72ffcc, x, y, -0.55));
  const dots = new T.InstancedMesh(
    new T.OctahedronGeometry(0.105),
    new T.MeshBasicMaterial({ color: 0x82e6ff }),
    77,
  );
  route.slice(1).forEach((p, i) => {
    for (let k = 0; k < 7; k++) {
      const v = route[i].clone().lerp(p, 0.26 + 0.08 * k);
      dots.setMatrixAt(i * 7 + k, new T.Matrix4().makeTranslation(v.x, v.y, -0.35));
    }
  });
  group.add(dots);
  const rocks = [];
  for (let i = 1; i < 10; i++) {
    if (i === 3) continue;
    const p = route[i].clone().lerp(route[i + 1], 0.5);
    const y = p.y + (i % 2 ? 1 : -1) * 2.65;
    const rock = mesh(
      new T.DodecahedronGeometry(1.03),
      new T.MeshStandardMaterial({ color: 0xab7492, flatShading: true }),
      p.x,
      y,
      0,
    );
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5;
      mesh(
        new T.DodecahedronGeometry(0.21 + random() * 0.2),
        new T.MeshStandardMaterial({ color: 0x694868 }),
        0.6 * sin(a),
        0.6 * cos(a),
        0.62,
        rock,
      );
    }
    rocks.push({ rock, y });
  }
  const pet = route[3].clone().lerp(route[4], 0.5);
  const icon = rescueIcon(level);
  const friends = animalTrain(group, spawn, team, { x: pet.x - 2, y: pet.y - 0.86, z: 1.9 }, icon, 2.4);
  const bubble = ring(1, 0.1, 0xffd24f, pet.x, pet.y, -0.1);
  mesh(new T.CircleGeometry(0.96, 32), new T.MeshBasicMaterial({ color: 0x275389 }), 0, 0, -0.04, bubble);
  let rescued = false;
  const portal = new T.Group();
  portal.position.copy(exitPoint);
  group.add(portal);
  portal.visible = false;
  ring(2.03, 0.22, 0xffbe32, 0, 0, 0, portal);
  ring(1.83, 0.07, 0xffffac, 0, 0, 0, portal);
  mesh(new T.CircleGeometry(1.82, 48), new T.MeshBasicMaterial({ color: 0x7131ce }), 0, 0, -0.16, portal);
  for (let i = 0; i < 24; i++) {
    const a = i * 0.65,
      r = 0.23 + 0.06 * i;
    mesh(
      new T.OctahedronGeometry(0.11),
      new T.MeshBasicMaterial({ color: 0xffefb4 }),
      r * cos(a),
      r * sin(a),
      0,
      portal,
    );
  }
  const craft = new T.Group();
  group.add(craft);
  const { tick } = rocketModel(craft);
  craft.scale.setScalar(0.78);
  const particles = new T.InstancedMesh(
    new T.OctahedronGeometry(0.145),
    new T.MeshBasicMaterial({ color: 0xffdf51 }),
    18,
  );
  particles.visible = false;
  particles.frustumCulled = false;
  group.add(particles);
  let age = 1,
    origin = new T.Vector3(),
    count = 0,
    finished = false,
    puzzle = false,
    clock = 0,
    direction = 1,
    power = 0.4;
  function burst(p) {
    origin.copy(p);
    age = 0;
  }
  function effects(dt) {
    clock += dt;
    age += dt;
    tick(dt, power);
    for (const { moon, r } of planets)
      moon.position.set(
        (r + 2) * cos(clock * 0.24),
        r * 0.78 * sin(clock * 0.24),
        r * 0.8 * sin(clock * 0.24),
      );
    rocks.forEach(({ rock, y }, i) => {
      rock.position.y = y + sin(clock * 1.23 + i) * 1.6;
      rock.rotation.z += dt * 0.32;
    });
    rings.forEach((m, i) => {
      m.visible = i >= count;
      m.material.color.setHex(i === count ? 0x88ffb8 : 0x5da2e8);
      m.scale.setScalar(i === count ? 1 + 0.045 * sin(clock * 4) : 1);
    });
    portal.rotation.z -= dt * 1.4;
    bubble.scale.setScalar(1 + 0.075 * sin(clock * 4));
    particles.visible = age < 0.55;
    if (particles.visible) {
      for (let i = 0; i < 18; i++) {
        const a = (tau * i) / 18,
          dist = age * (4 + (i % 3));
        particles.setMatrixAt(
          i,
          new T.Matrix4()
            .makeScale(1 - age / 0.55, 1 - age / 0.55, 1 - age / 0.55)
            .setPosition(origin.x + dist * cos(a), origin.y + dist * sin(a), 0.25),
        );
      }
      particles.instanceMatrix.needsUpdate = true;
    }
  }
  const velocity = new T.Vector3();
  function move(p, delta, jump, dt, boost = false) {
    if (puzzle || finished) return false;
    const mult = boost ? 1.8 : 1;
    const vx = (delta.x * mult) / dt,
      vy = (-delta.z * mult) / dt;
    velocity.x = damp(velocity.x, vx, vx ? 12 : 22, dt);
    velocity.y = damp(velocity.y, vy, vy ? 12 : 22, dt);
    p.addScaledVector(velocity, dt);
    for (const { rock } of rocks) {
      const diff = p.clone().sub(rock.position);
      if (diff.lengthSq() < 2.25) {
        diff.normalize();
        p.copy(rock.position).addScaledVector(diff, 1.5);
        if (velocity.dot(diff) < 0) velocity.addScaledVector(diff, -1.2 * velocity.dot(diff));
      }
    }
    p.x = clamp(p.x, -2, exitPoint.x + 3);
    p.y = clamp(p.y, -8, 8);
    if (vx) direction = Math.sign(vx);
    power = damp(power, vx || vy ? mult : 0.35, 12, dt);
    if (!rescued && p.distanceTo(pet) < 1.65) {
      rescued = true;
      bubble.visible = false;
      friends.release();
      burst(pet);
      rescue(icon);
    }
    return true;
  }
  function follow(pivot, dt) {
    const p = pivot.position;
    craft.position.copy(p);
    craft.position.y -= 0.81;
    craft.rotation.set(0, direction === 1 ? 0 : PI, clamp(velocity.y * 0.044, -0.53, 0.53), 'ZYX');
    friends.follow(p, dt);
  }
  const ctx = document.getElementById('map').getContext('2d');
  function guide(p, hints) {
    const x = (v) => 14 + v.x * 1.65,
      y = (v) => 90 - v.y * 8;
    ctx.clearRect(0, 0, 280, 180);
    ctx.strokeStyle = '#7faee9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const v of route) ctx.lineTo(x(v), y(v));
    ctx.stroke();
    function dot(v, color, r) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x(v), y(v), r, 0, tau);
      ctx.fill();
    }
    slots.forEach((v, i) =>
      dot(v, i < count ? '#45628a' : hints && i === count ? '#66ff96' : '#d6eeff', 7),
    );
    if (!rescued) dot(pet, '#ffc946', 6);
    if (portal.visible) dot(exitPoint, '#ffb835', 11);
    dot(p, '#ff7728', 9);
    if (portal.visible) return t('rocketExit');
    if (!rescued && Math.abs(pet.x - p.x) < 7) return t('spacePet', animalName(icon));
    return t('rocketControls');
  }
  return {
    rocket: true,
    recover(p) {
      p.copy(count ? slots[count - 1] : spawn);
      velocity.setScalar(0);
      direction = 1;
      friends.reset(p);
    },
    spawn,
    slots,
    exitPoint,
    name: '🚀 ' + t('orbitTitle'),
    instructions: t('rocketControls'),
    describe: (text) => text,
    guide,
    move,
    follow,
    effects,
    burst,
    advance() {
      if (count >= 10) return;
      count++;
      puzzle = count === 5;
      portal.visible = count === 10;
    },
    get checkpoint() {
      return puzzle ? 'flight' : null;
    },
    solveCheckpoint() {
      puzzle = false;
      velocity.setScalar(0);
    },
    get exitHint() {
      return t('rocketExit');
    },
    get exitOpen() {
      return portal.visible;
    },
    get finished() {
      return finished;
    },
    enterExit(p) {
      if (finished || !portal.visible || p.distanceTo(exitPoint) > 1.65) return false;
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
