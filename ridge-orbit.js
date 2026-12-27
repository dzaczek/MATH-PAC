import * as T from 'three';
import { t } from './i18n.js';
const { PI, sin, cos } = Math;
const V = T.Vector3;
const center = new V(0, 160, 0);

// A separate high-altitude scene, outside the terrain's camera range.
export function ridgeOrbit(group, mesh, craft, scene) {
  const space = new T.Group();
  group.add(space);
  space.position.copy(center);
  space.visible = false;
  const globe = new T.Group();
  space.add(globe);
  globe.rotation.z = 0.24;
  const colors = [
    0xffcf77, 0xf57662, 0xff9370, 0xffdf8d, 0xffab5d, 0xc64b64, 0xf87356, 0xffb565, 0xffc880, 0xffeb9b,
    0xff9261, 0xef6a6f, 0xb04978, 0xff8a66, 0xffd770, 0xfff1a9,
  ];
  const geometry = new T.SphereGeometry(9, 72, 48);
  const position = geometry.attributes.position;
  const color = new T.Color(),
    bands = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    const latitude = y + 0.44 * sin(z * 0.49 + x * 0.39) + 0.17 * cos(x * 1.6);
    color.set(colors[T.MathUtils.clamp(Math.floor(8 + latitude * 0.86), 0, 15)]);
    bands.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(bands, 3));
  const planet = mesh(geometry, 0xffffff, 0, 0, 0, globe);
  planet.material.vertexColors = true;
  planet.material.roughness = 1;
  for (const [r, w, c] of [
    [10, 0.4, 0xffdf89],
    [10.65, 1.3, 0xfe9068],
    [12.15, 0.42, 0xfff6c6],
    [12.77, 0.22, 0xffcc66],
    [13.2, 1.28, 0x927eff],
  ]) {
    const halo = mesh(new T.RingGeometry(r, r + w, 100), c, 0, 0, 0, globe);
    halo.rotation.x = PI / 2;
    halo.material.side = T.DoubleSide;
    halo.material.emissive.set(c).multiplyScalar(0.26);
  }
  const moon = mesh(new T.IcosahedronGeometry(2.28, 2), 0x92c9ff, 0, 0, 0, space);
  moon.material.flatShading = true;
  for (let i = 0; i < 15; i++) {
    const a = 2.4 * i,
      r = Math.sqrt(1 - (i / 7 - 1) ** 2);
    mesh(
      new T.DodecahedronGeometry(0.28 + 0.14 * cos(i)),
      0x6485c6,
      2.14 * r * cos(a),
      2.14 * (i / 7 - 1),
      2.14 * r * sin(a),
      moon,
    );
  }
  const stars = [];
  for (let i = 0; i < 2500; i++) {
    const y = (2 * i) / 2500 - 1,
      r = Math.sqrt(1 - y * y),
      a = 2.39996 * i;
    stars.push(55 * r * cos(a), 55 * y, 55 * r * sin(a));
  }
  const sky = new T.BufferGeometry();
  sky.setAttribute('position', new T.Float32BufferAttribute(stars, 3));
  space.add(new T.Points(sky, new T.PointsMaterial({ color: 0xe9f9ff, size: 0.19, fog: false })));
  const gates = Array.from({ length: 8 }, (_, i) => {
    const a = (PI * (i + 0.5)) / 4,
      h = [0, 3, -2, 2, -3, 1, 3, 0][i];
    const gate = mesh(new T.TorusGeometry(2.5, 0.15, 8, 36), 0x51fff2, 19 * sin(a), h, 19 * cos(a), space);
    gate.rotation.y = a + PI / 2;
    gate.material.emissive.set(0x10afba);
    const gem = mesh(new T.OctahedronGeometry(0.82), 0xffcf29, 0, 0, 0, gate);
    gem.material.emissive.set(0xe58406);
    return gate;
  });
  const back = scene.background,
    fog = scene.fog;
  const home = new V(),
    offset = new V();
  let angle = 0,
    altitude = 0,
    found = 0;
  function pose(p) {
    p.set(19 * sin(angle), altitude, 19 * cos(angle)).add(center);
    craft.position.copy(p);
    craft.position.y -= 1;
    craft.rotation.y = angle;
  }
  return {
    get active() {
      return space.visible;
    },
    start(p) {
      home.copy(p);
      angle = altitude = 0;
      space.visible = true;
      scene.background = new T.Color(0x0b1236);
      scene.fog = null;
      pose(p);
    },
    leave(p) {
      space.visible = false;
      scene.background = back;
      scene.fog = fog;
      p.copy(home);
      p.y = Math.max(9.5, p.y);
      craft.position.copy(p);
      craft.position.y -= 1;
    },
    move(p, delta, dt, boost) {
      const speed = boost ? 1.6 : 1;
      angle += delta.x * 0.087 * speed;
      altitude = T.MathUtils.clamp(altitude - delta.z, -6, 7);
      pose(p);
      if (delta.x < 0) craft.rotation.y += PI;
      offset.copy(p).sub(center);
      for (const gate of gates)
        if (gate.visible && gate.position.distanceTo(offset) < 2.37) {
          gate.visible = false;
          found++;
          return true;
        }
      return false;
    },
    effects(time) {
      if (!space.visible) return;
      planet.rotation.y = time * 0.08;
      moon.position.set(26 * cos(time * 0.13), 7 * sin(time * 0.27), 26 * sin(time * 0.13));
      moon.rotation.y = time * 0.21;
      for (const g of gates) g.children[0].rotation.y = time * 2;
    },
    guide(instructions = true) {
      return (
        '💎 ' + found + ' / 8' + (instructions ? '  ·  ' + t(found === 8 ? 'orbitDone' : 'orbitHelp') : '')
      );
    },
    frame(camera, p) {
      const radial = new V(sin(angle), 0, cos(angle));
      const narrow = Math.max(0, 1 / camera.aspect - 1);
      const distance = 39 + Math.min(16, narrow * 16);
      camera.position.copy(center).addScaledVector(radial, distance);
      camera.position.y += 11 + altitude * 0.97;
      const aim = center.clone().lerp(p, 0.48);
      aim.y += 0.8;
      camera.lookAt(aim);
      camera.updateMatrixWorld();
    },
  };
}
