import { crossing } from './expeditions.js';
import { animalTrain, animalName, rescueIcon } from './animals.js';
import { t } from './i18n.js';
import * as THREE from 'three';
import { layout, scenery } from './worlds.js';

export function createCourse(scene, level, team, rescue) {
  const world = layout(level);
  const { nodes, theme, name, cycle } = world;
  const group = new THREE.Group();
  scene.add(group);
  const animateWorld = scenery(scene, group, world);
  const surfaces = [...nodes],
    pads = [],
    jets = [],
    sparks = [],
    links = [];
  const cyan = 0x44faff,
    gold = 0xffb52c,
    pink = 0xff4791;
  const up = new THREE.Vector3(0, 1, 0);
  const point = (n) => new THREE.Vector3(n.x, n.y, n.z);
  function box(x, y, z, w, h, d, color, lit = false) {
    const Material = lit ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new Material({ color }));
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function plank(a, b, width, h, color, lit = false) {
    const mid = a.clone().lerp(b, 0.5);
    const mesh = box(mid.x, mid.y, mid.z, width, h, a.distanceTo(b), color, lit);
    mesh.lookAt(b);
    return mesh;
  }
  const deckInset = 1.05;
  function deck(n, dir) {
    return point(n).addScaledVector(dir, (dir.x ? n.w : n.d) / 2 - deckInset);
  }
  function device(from, to, kind) {
    const dir = point(to).sub(point(from));
    dir.y = 0;
    dir.normalize();
    const side = dir.clone().cross(up);
    const start = deck(from, dir),
      end = deck(to, dir.clone().negate());
    const tint = {
      lift: cyan,
      climb: 0xffdc76,
      slide: pink,
      launch: gold,
      zip: cyan,
      portal: 0xae85ff,
      cart: 0xff9638,
      vine: 0x5ff99e,
      wall: 0x73edff,
      spiral: pink,
    }[kind];
    const pad = { from, to, kind, dir, start, end };
    pads.push(pad);
    const base = box(start.x, start.y + 0.07, start.z, 1.94, 0.14, 1.94, tint, true);
    const platform = new THREE.Group();
    group.add(platform);
    platform.position.copy(start);
    platform.attach(base);
    pad.platform = platform;
    const center = box(start.x, start.y + 0.15, start.z, 1.72, 0.05, 1.72, 0x18365b);
    platform.attach(center);
    for (const sign of [-1, 1]) {
      for (const offset of [-0.32, 0.32]) {
        const p = start
          .clone()
          .addScaledVector(dir, offset + 0.17)
          .addScaledVector(up, 0.2);
        platform.attach(
          plank(
            p,
            p
              .clone()
              .addScaledVector(side, sign * 0.55)
              .addScaledVector(dir, -0.38),
            0.15,
            0.06,
            tint,
            true,
          ),
        );
      }
    }
    if (kind === 'wall') {
      const offset = side.clone().multiplyScalar(-0.65);
      const a = start.clone().add(offset),
        b = end.clone().add(offset);
      plank(a, b, 0.36, 3.8, 0x3c4773);
      for (const h of [-0.6, 0.6]) {
        const shift = up.clone().multiplyScalar(h).addScaledVector(side, 0.2);
        plank(a.clone().add(shift), b.clone().add(shift), 0.07, 0.08, cyan, true);
      }
    } else if (kind === 'spiral') {
      const corner = start.clone().lerp(end, 0.5);
      const outward = new THREE.Vector3(Math.sign(from.x), 0, 0);
      const path = [start];
      for (let j = 0; j <= 32; j++) {
        const a = (j * Math.PI) / 16;
        path.push(
          corner
            .clone()
            .addScaledVector(outward, 6.8 - 2.25 * Math.cos(a))
            .addScaledVector(dir, 2.25 * Math.sin(a))
            .setY(THREE.MathUtils.lerp(start.y, end.y, 0.14 + (0.72 * j) / 32)),
        );
      }
      path.push(end);
      pad.curve = new THREE.CatmullRomCurve3(path);
      let prev, prevSide;
      for (let i = 0; i <= 64; i++) {
        const p = pad.curve.getPointAt(i / 64);
        const edge = pad.curve
          .getTangentAt(i / 64)
          .cross(up)
          .normalize()
          .multiplyScalar(0.77);
        if (prev) {
          plank(prev, p, 1.8, 0.14, i % 2 ? 0xd0317a : 0xfe73ba);
          for (const sign of [-1, 1]) {
            const a = prev.clone().addScaledVector(prevSide, sign).addScaledVector(up, 0.17);
            const b = p.clone().addScaledVector(edge, sign).addScaledVector(up, 0.17);
            plank(a, b, 0.14, 0.32, 0xffd351, true);
          }
        }
        prev = p;
        prevSide = edge;
      }
    } else if (kind === 'zip' || kind === 'vine') {
      const height = kind === 'vine' ? 4.4 : 2.1;
      const v = up.clone().multiplyScalar(height);
      for (const p of [start, end]) {
        const post = p.clone().addScaledVector(side, -0.85);
        box(post.x, p.y + height / 2, post.z, 0.16, height, 0.16, 0x6a4626);
        plank(post.add(v), p.clone().add(v), 0.15, 0.16, 0xa3693a);
      }
      plank(start.clone().add(v), end.clone().add(v), 0.08, 0.1, kind === 'vine' ? 0x267735 : 0xbfe9ff);
      pad.handle = box(start.x, start.y + height / 2, start.z, 0.09, height, 0.09, tint, true);
      if (kind === 'vine')
        pad.handle.position
          .copy(start)
          .lerp(end, 0.5)
          .addScaledVector(up, height / 2);
    } else if (kind === 'portal') {
      for (const p of [start, end]) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.04, 0.16, 8, 32),
          new THREE.MeshBasicMaterial({ color: tint }),
        );
        ring.position.copy(p).addScaledVector(up, 1.02);
        ring.rotation.y = Math.atan2(dir.x, dir.z);
        group.add(ring);
      }
    } else if (kind === 'cart') {
      for (const sign of [-1, 1]) {
        const offset = side.clone().multiplyScalar(sign * 0.55);
        plank(start.clone().add(offset), end.clone().add(offset), 0.15, 0.15, 0x354c67);
      }
      pad.cart = box(start.x, start.y + 0.25, start.z, 1.48, 0.5, 1.48, 0xb64c26);
      for (const x of [-0.6, 0.6])
        for (const z of [-0.6, 0.6]) {
          const wheel = box(start.x + x, start.y + 0.05, start.z + z, 0.35, 0.34, 0.35, 0x263646);
          pad.cart.attach(wheel);
        }
    } else if (theme === 6 && kind === 'launch') {
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.61, 1.64, 12),
        new THREE.MeshStandardMaterial({ color: 0x243450 }),
      );
      barrel.position.copy(start).addScaledVector(up, 0.6);
      const aim = dir.clone().addScaledVector(up, 0.74).normalize();
      barrel.quaternion.setFromUnitVectors(up, aim);
      group.add(barrel);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.5, 0.09, 8, 18),
        new THREE.MeshBasicMaterial({ color: gold }),
      );
      rim.position.copy(barrel.position).addScaledVector(aim, 0.83);
      rim.lookAt(rim.position.clone().add(aim));
      group.add(rim);
    } else if (theme === 7 && kind === 'launch') {
      for (let j = 0; j < 4; j++) {
        const jet = new THREE.Mesh(
          new THREE.ConeGeometry(0.21, 1.15, 7),
          new THREE.MeshBasicMaterial({ color: j % 2 ? 0xffcd28 : 0xff6226 }),
        );
        jet.position
          .copy(start)
          .addScaledVector(side, (j - 1.5) * 0.37)
          .addScaledVector(up, 0.72);
        group.add(jet);
        jet.userData.jet = j;
        jets.push(jet);
      }
    } else if (theme === 8 && kind === 'launch') {
      const jelly = new THREE.Mesh(
        new THREE.CylinderGeometry(0.93, 0.73, 0.45, 20),
        new THREE.MeshStandardMaterial({ color: 0x32ffb5 }),
      );
      jelly.position.copy(start).addScaledVector(up, 0.26);
      group.add(jelly);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.79, 0.08, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      rim.position.copy(start).addScaledVector(up, 0.5);
      rim.rotation.x = Math.PI / 2;
      group.add(rim);
    } else if (theme === 1 && kind === 'launch') {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(1.13, 18, 8),
        new THREE.MeshStandardMaterial({ color: 0xff4229 }),
      );
      cap.position.copy(start);
      cap.scale.y = 0.39;
      group.add(cap);
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        box(
          start.x + 0.7 * Math.cos(angle),
          start.y + 0.31,
          start.z + 0.7 * Math.sin(angle),
          0.23,
          0.05,
          0.23,
          0xfffaeb,
          true,
        );
      }
    } else if (kind === 'slide') {
      plank(start, end, 1.9, 0.16, 0xd73183);
      for (const sign of [-1, 1]) {
        const offset = side
          .clone()
          .multiplyScalar(sign * 0.96)
          .addScaledVector(up, 0.24);
        plank(start.clone().add(offset), end.clone().add(offset), 0.18, 0.44, pink, true);
      }
      for (let i = 1; i < start.distanceTo(end) / 2; i++) {
        const p = start
          .clone()
          .lerp(end, (i * 2) / start.distanceTo(end))
          .addScaledVector(up, 0.13);
        plank(
          p.clone().addScaledVector(side, -0.8),
          p.clone().addScaledVector(side, 0.8),
          0.13,
          0.09,
          0xffbcdb,
          true,
        );
      }
    } else if (kind === 'climb') {
      // Both rails and the climbing path follow the same roof-to-roof span.
      const foot = start.clone().addScaledVector(dir, deckInset - 0.14);
      const lip = end.clone().addScaledVector(dir, -deckInset);
      pad.foot = foot;
      pad.lip = lip;
      for (const sign of [-1, 1]) {
        const offset = side.clone().multiplyScalar(sign * 0.96);
        const top = lip.clone().add(offset);
        plank(foot.clone().add(offset), top, 0.18, 0.18, tint, true);
        plank(top, top.clone().addScaledVector(dir, 0.56), 0.18, 0.18, tint, true);
      }
      const intervals = Math.ceil(foot.distanceTo(lip) / 0.46);
      for (let i = 1; i < intervals; i++) {
        const p = foot.clone().lerp(lip, i / intervals);
        plank(
          p.clone().addScaledVector(side, -0.96),
          p.clone().addScaledVector(side, 0.96),
          0.17,
          0.15,
          0xffaa44,
        );
      }
    } else if (kind === 'lift') {
      base.name = `lift-${from.i}-${to.i}`;
      // The leading edge overlaps the upper deck slightly when docked.
      pad.top = start.clone();
      pad.top.y = end.y;
      pad.dock = end.clone().addScaledVector(dir, -(deckInset + 0.9));
      const foot = start.clone().addScaledVector(dir, 1);
      for (const sign of [-1, 1]) {
        const p = foot.clone().addScaledVector(side, sign * 0.96);
        const rail = side
          .clone()
          .multiplyScalar(sign * 0.96)
          .addScaledVector(up, -0.06);
        plank(pad.top.clone().add(rail), end.clone().add(rail), 0.12, 0.12, tint, true);
        box(p.x, (from.y + to.y) / 2, p.z, 0.18, to.y - from.y + 0.6, 0.18, tint, true);
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const p = start
          .clone()
          .addScaledVector(dir, 0.81)
          .addScaledVector(up, 0.27 + j * 0.19);
        plank(
          p.clone().addScaledVector(side, -0.86),
          p.clone().addScaledVector(side, 0.86),
          0.19,
          0.12,
          gold,
          true,
        );
      }
    }
  }
  const boards = [];
  function bridge(a, b) {
    const dir = point(b).sub(point(a)).normalize();
    const side = dir.clone().cross(up);
    const start = deck(a, dir),
      end = deck(b, dir.clone().negate());
    const mid = start.clone().lerp(end, 0.5);
    surfaces.push({
      ...mid,
      w: dir.x ? start.distanceTo(end) : 2.15,
      d: dir.z ? start.distanceTo(end) : 2.15,
    });
    for (let j = 0; j < 11; j++) {
      const p = start.clone().lerp(end, j / 10);
      p.y -= 0.07;
      const board = plank(
        p.clone().addScaledVector(side, -1.12),
        p.clone().addScaledVector(side, 1.12),
        start.distanceTo(end) / 11,
        0.16,
        j % 2 ? 0xc17c3e : 0xd08b4a,
      );
      boards.push({ board, y: p.y, weight: Math.sin((Math.PI * j) / 10) });
    }
    for (const sign of [-1, 1]) {
      const v = side.clone().multiplyScalar(sign).addScaledVector(up, -0.18);
      plank(start.clone().add(v), end.clone().add(v), 0.12, 0.16, 0x693626);
    }
  }
  let ferry;
  if (theme === 5 || theme === 6) {
    const a = nodes[theme === 5 ? 3 : 0],
      b = nodes[theme === 5 ? 4 : 1];
    const width = 3.8;
    const direction = Math.sign(b.x - a.x);
    // Keep a small seam at each stop, inside the walking tolerance.
    const near = a.x + direction * ((a.w + width) / 2 + 0.04);
    const far = b.x - direction * ((b.w + width) / 2 + 0.04);
    const mesh = box(near, a.y - 0.22, a.z, width, 0.44, 3.8, theme === 6 ? 0xd6944d : cyan, true);
    mesh.name = 'ferry';
    ferry = { x: near, y: a.y, z: a.z, w: width, d: 3.8, mesh, a, b, near, far };
    if (theme === 6) {
      for (const sign of [-1, 1]) mesh.add(box(0, 0.65, sign * 1.52, width, 0.82, 0.16, 0x854823));
      mesh.add(box(-1.3, 1.54, -1.47, 0.15, 3, 0.14, 0x492f20));
      mesh.add(box(-0.36, 2.38, -1.47, 1.85, 1.14, 0.1, 0xffefb0));
      mesh.add(box(-0.36, 2.36, -1.38, 0.36, 1.14, 0.12, 0xc3313b));
    }
    surfaces.push(ferry);
    links.push([a, b]);
  }
  for (const a of nodes)
    for (const b of nodes) {
      if (a.i >= b.i || Math.abs(a.x - b.x) + Math.abs(a.z - b.z) !== 9) continue;
      if (theme === 2 && b.i - a.i !== 1) continue;
      links.push([a, b]);
      const [low, high] = a.y <= b.y ? [a, b] : [b, a];
      const diff = high.y - low.y;
      if (b.i === a.i + 1) {
        const special = {
          1: { 4: 'vine' },
          2: { 2: 'zip' },
          4: { 6: 'zip' },
          5: { 5: 'portal' },
          6: { 6: 'zip' },
          7: { 7: 'spiral' },
          9: { 3: 'portal', 5: 'wall' },
          10: { 4: 'cart' },
        }[theme]?.[a.i];
        if (special) {
          device(a, b, special);
          continue;
        }
      }
      if (diff === 0 && (theme === 1 || theme === 0 || theme === 5)) bridge(a, b);
      if (diff > 1.8) {
        const kind =
          theme === 2
            ? 'climb'
            : [1, 3, 6, 7, 8].includes(theme)
              ? 'launch'
              : ['lift', 'launch', 'climb'][(a.i + cycle) % 3];
        if (theme !== 2 || a === low) device(low, high, kind);
        if (a === high && diff >= 2.5 && b.i - a.i === 1) device(high, low, 'slide');
      }
    }
  if (theme === 2) {
    // A diagonal run from the highest roof to the waterfront.
    device(nodes[8], nodes[9], 'slide');
    links.push([nodes[8], nodes[9]]);
  }
  // Keep the side quest outside the route and away from moving platforms.
  const sides = [
    [-1, 0],
    [1, 0],
    [0, 1],
    [0, -1],
  ];
  function freeSide(n) {
    return sides.find(
      ([dx, dz]) => !nodes.some((other) => (other.x - n.x) * dx + (other.z - n.z) * dz > 0),
    );
  }
  const candidates = nodes.slice(0, 9).filter((n) => freeSide(n) && !(theme === 7 && n.i === 7));
  const base = candidates[(theme + cycle) % candidates.length];
  const direction = freeSide(base);
  let island,
    crate,
    gem,
    cage,
    freed = false,
    rescueTime = 0;
  if (direction) {
    const [dx, dz] = direction;
    island = { i: nodes.length, x: base.x + dx * 9, z: base.z + dz * 9, y: base.y, w: 7, d: 7 };
    nodes.push(island);
    surfaces.push(island);
    links.push([base, island]);
    bridge(base, island);
    const { x, y, z } = island;
    box(x, y - 0.36, z, 7, 0.72, 7, 0xf2bd48);
    box(x, y - 1.08, z, 6.52, 0.8, 6.52, 0xa14d2c);
    box(x, y + 0.015, z, 1.55, 0.03, 5.3, 0xba7a38);
    box(x, y + 0.05, z - 1.95, 1.54, 0.06, 1.46, cyan, true);
    crate = box(x, y + 0.65, z + 0.26, 1.27, 1.25, 1.27, 0x96421f);
    for (const angle of [-0.78, 0.78]) {
      const brace = box(x, y + 1.29, z + 0.26, 0.15, 0.06, 1.54, 0xffc674);
      brace.rotation.y = angle;
      crate.attach(brace);
    }
    gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55),
      new THREE.MeshStandardMaterial({ color: 0x47fff1, emissive: 0x0d738b, flatShading: true }),
    );
    gem.position.set(x + 1.9, y + 1.2, z + 1.8);
    group.add(gem);
    cage = new THREE.Group();
    group.add(cage);
    for (const sign of [-1, 1])
      for (const offset of [-1, 0, 1])
        cage.add(box(x + 2 + offset * 0.67, y + 0.86, z - 1.9 + sign * 0.66, 0.08, 1.72, 0.09, 0x343451));
    for (const sign of [-1, 1]) {
      cage.add(box(x + 2 + sign * 0.67, y + 1.75, z - 1.9, 0.12, 0.14, 1.46, 0x424862));
      cage.add(box(x + 2, y + 1.75, z - 1.9 + sign * 0.66, 1.46, 0.14, 0.12, 0x424862));
    }
  }
  // Reserve a separate landing so picking up the last number cannot trigger the exit.
  const last = nodes[9];
  const vacant = ([dx, dz]) => !nodes.some((n) => n.x === last.x + dx * 9 && n.z === last.z + dz * 9);
  const [dx, dz] =
    sides.find((d) => vacant(d) && !nodes.some((n) => (n.x - last.x) * d[0] + (n.z - last.z) * d[1] > 0)) ||
    sides.find(vacant);
  const exit = { x: last.x + 9 * dx, y: last.y, z: last.z + 9 * dz, w: 5, d: 5, i: nodes.length };
  // Keep the exit out of the collectible and obstacle lists.
  const mapNodes = [...nodes, exit];
  const exitPoint = point(exit).addScaledVector(up, 0.6);
  let heading = 0;
  function screenDir(x, z) {
    const c = Math.cos(heading),
      s = Math.sin(heading);
    const u = c * x - s * z,
      v = s * x + c * z;
    return Math.abs(u) > Math.abs(v) ? (u > 0 ? 'right' : 'left') : v > 0 ? 'down' : 'up';
  }
  const exitHint = () => t('exitHint', t(screenDir(dx, dz)));
  let exitOpen = false,
    finished = false;
  let halo, core;
  function openExit() {
    exitOpen = true;
    surfaces.push(exit);
    links.push([last, exit]);
    bridge(last, exit);
    const { x, y, z } = exit;
    box(x, y - 0.45, z, 4.7, 0.8, 4.7, 0x28365c);
    box(x, y - 0.24, z, 5, 0.16, 5, gold, true);
    box(x, y - 0.08, z, 5, 0.16, 5, 0x45377b);
    const gate = new THREE.Group();
    group.add(gate);
    gate.position.set(x, y + 1.23, z);
    gate.rotation.x = -Math.PI * 0.23;
    function ring(radius, width, color) {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(radius, width, 10, 64),
        new THREE.MeshBasicMaterial({ color }),
      );
      gate.add(mesh);
      return mesh;
    }
    ring(1.48, 0.16, 0xffac20);
    ring(1.39, 0.06, 0xfff99a);
    halo = ring(1.76, 0.025, 0xffdf73);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(i % 3 ? 0.1 : 0.2),
        new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffde55 : 0xffffff }),
      );
      gem.position.set(1.76 * Math.cos(a), 1.76 * Math.sin(a), 0);
      halo.add(gem);
    }
    core = new THREE.Mesh(
      new THREE.CircleGeometry(1.38, 64),
      new THREE.ShaderMaterial({
        uniforms: { clock: { value: 0 } },
        vertexShader: `varying vec2 v;
        void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;
        uniform float clock;
        void main(){
          float r=length(v);
          float spiral=.5+.5*sin(4.*atan(v.y,v.x+.0001)+r*15.-clock*4.);
          vec3 c=mix(vec3(.13,.04,.55),vec3(.02,.93,1.),spiral*spiral);
          gl_FragColor=vec4(mix(c,vec3(1.),1.-smoothstep(.0,.45,r)),1.);
        }`,
      }),
    );
    gate.add(core);
    burst(exitPoint);
  }
  function enterExit(p) {
    if (!exitOpen || finished || standing !== exit || p.distanceTo(exitPoint) > 1.24) return false;
    finished = true;
    return true;
  }
  // The roof vents, tree trunks and crystal clusters occupy the far corner.
  const obstacles = nodes.map((n) => ({
    x: n.x - n.w / 2 + 0.68,
    z: n.z - n.d / 2 + 0.68,
    w: 1.55,
    d: 1.55,
    y: n.y,
    height: [2.5, 1.5, 1, 1.45, 2.4, 1.8, 2, 1.7, 2.4, 3.8, 1.8][theme],
  }));
  let checkpoint = null;
  const journeys = world.journeys.map((route) => {
    const span = crossing(route, group, surfaces, obstacles);
    if (span.kind !== 'grove') {
      for (const reverse of [false, true]) {
        const from = reverse ? span.b : span.approach,
          to = reverse ? span.approach : span.b;
        const dir = span.dir.clone().multiplyScalar(reverse ? -1 : 1);
        pads.push({
          from,
          to,
          dir,
          kind: span.kind,
          span,
          reverse,
          start: deck(from, dir),
          end: deck(to, dir.clone().negate()),
        });
      }
    }
    return span;
  });
  const slots = nodes.slice(0, 10);
  const spawn = point(nodes[0]).add(new THREE.Vector3(0, 0.6, 1.95));
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.56, 20),
    new THREE.MeshBasicMaterial({ color: 0x101b35, transparent: true, opacity: 0.43 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  group.add(shadow);
  const umbrella = new THREE.Mesh(
    new THREE.ConeGeometry(1.14, 0.55, 10),
    new THREE.MeshStandardMaterial({ color: 0xff5d52 }),
  );
  umbrella.visible = false;
  group.add(umbrella);
  let spin = 0;
  const animal = rescueIcon(level);
  const train = team && island ? animalTrain(group, spawn, team, island, animal) : null;
  let sled;
  if (theme === 4) {
    sled = new THREE.Group();
    group.add(sled);
    for (const sign of [-1, 1]) sled.add(box(sign * 0.42, 0.065, 0, 0.1, 0.13, 1.81, 0xd6313d));
    for (let i = -2; i <= 2; i++) sled.add(box(0, 0.15, i * 0.31, 1.1, 0.12, 0.27, 0xd38c48));
  }
  const trail = Array.from({ length: 10 }, (_, i) =>
    box(spawn.x, spawn.y, spawn.z, 0.1, 0.1, 0.1, [cyan, pink, gold][i % 3], true),
  );
  function follow(pivot, dt) {
    const p = pivot.position;
    for (const { board, y, weight } of boards) {
      const d = Math.hypot(board.position.x - p.x, board.position.z - p.z);
      const dip = d < 2 && Math.abs(p.y - y) < 1 ? 0.12 * weight * (1 - d / 2) : 0;
      board.position.y = THREE.MathUtils.damp(board.position.y, y - dip, 13, dt);
    }
    if (sled) {
      sled.visible = !!standing && !ride;
      sled.position.copy(p).addScaledVector(up, -0.6);
      if (velocity.lengthSq() > 0.1) sled.rotation.y = Math.atan2(velocity.x, velocity.z);
    }
    train?.follow(p, dt);
    umbrella.position.copy(p).addScaledVector(up, 1.17);
    spin = Math.max(0, spin - dt);
    pivot.rotation.x = spin > 0 ? (-Math.PI * 2 * spin) / 0.48 : 0;
    pivot.scale.y = standing ? 1 : 1.07;
    for (let i = trail.length - 1; i >= 0; i--) {
      const dot = trail[i];
      dot.position.lerp(i ? trail[i - 1].position : p, Math.min(1, dt * 22));
      dot.visible = dot.position.distanceTo(p) > 0.56;
      dot.scale.setScalar(1 - i * 0.085);
    }
  }
  let airJump = false;
  let speed = 0,
    standing = nodes[0],
    safe = spawn.clone(),
    ride = null,
    cooldown = 0,
    time = 0,
    grace = 0;
  const velocity = new THREE.Vector3();
  const contains = (s, p) => Math.abs(p.x - s.x) <= s.w / 2 + 0.12 && Math.abs(p.z - s.z) <= s.d / 2 + 0.12;
  const gravity = theme === 3 ? 10 : theme === 5 ? 14 : 21;
  function resetDevice(pad) {
    const { start, end, kind } = pad;
    if (pad.cart) pad.cart.position.copy(start).addScaledVector(up, 0.25);
    if (pad.handle) {
      pad.handle.position
        .copy(start)
        .lerp(end, kind === 'vine' ? 0.5 : 0)
        .addScaledVector(up, kind === 'vine' ? 2.2 : 1.05);
      pad.handle.scale.y = 1;
      pad.handle.quaternion.identity();
    }
  }
  function move(p, delta, jump, dt, glide = false) {
    if (checkpoint) return false;
    umbrella.visible = false;
    cooldown = Math.max(0, cooldown - dt);
    if (ferry) {
      const old = ferry.x;
      const phase = THREE.MathUtils.smoothstep(-Math.cos(time * 1.25), -0.625, 0.625);
      ferry.x = ferry.mesh.position.x = THREE.MathUtils.lerp(ferry.near, ferry.far, phase);
      if (standing === ferry) p.x += ferry.x - old;
    }
    if (ride) {
      const { pad, origin } = ride;
      const { start, end, kind, dir } = pad;
      const climb = kind === 'climb',
        lift = kind === 'lift';
      if ((climb || kind === 'crane' || kind === 'tunnel') && delta.x * dir.x + delta.z * dir.z <= 0)
        return false;
      const duration =
        pad.span?.duration ??
        (kind === 'spiral'
          ? 4
          : kind === 'slide'
            ? Math.max(0.8, start.distanceTo(end) / 7)
            : climb
              ? 1.8
              : lift
                ? 1.6
                : 1);
      const t = Math.min(1, (ride.elapsed += dt / duration));
      if (pad.span) {
        const span = pad.span;
        const ramp = Math.min(0.08, 0.58 / duration);
        const f = THREE.MathUtils.clamp((t - ramp) / (1 - 2 * ramp), 0, 1);
        ride.choosing = kind === 'river' && (3 * f + 0.13) % 1 < 0.32;
        if (ride.choosing || ['frost', 'flight', 'wings'].includes(kind)) {
          const steer = delta.x * span.side.x + delta.z * span.side.z;
          if (Math.abs(steer) > 0.001) ride.targetBranch = Math.sign(steer);
          else if (!ride.choosing) ride.targetBranch = 0;
        }
        ride.branch = THREE.MathUtils.damp(ride.branch, ride.targetBranch, kind === 'river' ? 18 : 3.6, dt);
        ride.altitude = THREE.MathUtils.damp(ride.altitude ?? 0, glide || jump ? 1 : 0, 3.8, dt);
        span.travel(pad.reverse ? 1 - f : f, ride.branch, pad.reverse, ride.altitude);
        p.copy(span.position()).addScaledVector(up, 0.64);
        if (t < ramp) p.lerp(origin, 1 - t / ramp);
        if (t > 1 - ramp) p.lerp(end.clone().addScaledVector(up, 0.6), (t - 1 + ramp) / ramp);
        if (
          !span.solved &&
          t >= (kind === 'train' ? 0.13 : kind === 'fan' ? 0.36 : kind === 'loops' ? 0.5 : 0.43)
        )
          checkpoint = span;
      } else if (kind === 'spiral') {
        const f = t * (0.6 + 0.4 * t);
        p.copy(pad.curve.getPointAt(f)).addScaledVector(up, 0.66);
        if (t < 0.12) p.lerp(origin, 1 - t / 0.12);
      } else if (kind === 'wall') {
        p.copy(origin).lerp(end.clone().addScaledVector(up, 0.6), t);
        p.y += Math.sin(t * Math.PI) * 0.48;
      } else if (['zip', 'cart', 'portal', 'vine'].includes(kind)) {
        const f = kind === 'portal' ? (t < 0.5 ? 0 : 1) : t;
        p.copy(origin).lerp(end.clone().addScaledVector(up, 0.6), f);
        if (kind === 'vine' || kind === 'zip') {
          const anchor =
            kind === 'vine'
              ? start.clone().lerp(end, 0.5).addScaledVector(up, 4.4)
              : start.clone().lerp(end, f).addScaledVector(up, 2.1);
          if (kind === 'vine') p.y += 0.45 * Math.sin(Math.PI * t);
          pad.handle.position.copy(p).lerp(anchor, 0.5);
          pad.handle.scale.y = p.distanceTo(anchor) / (kind === 'vine' ? 4.4 : 2.1);
          pad.handle.quaternion.setFromUnitVectors(up, anchor.sub(p).normalize());
        }
        if (kind === 'cart') {
          p.y += 0.45 * Math.sin(Math.PI * t);
          pad.cart.position.copy(p).addScaledVector(up, -0.55);
        }
      } else if (climb) {
        if (t < 0.2) {
          p.copy(origin).lerp(pad.foot, t / 0.2);
          p.y = start.y + 0.6;
        } else {
          if (t < 0.85) p.copy(pad.foot).lerp(pad.lip, (t - 0.2) / 0.65);
          else p.copy(pad.lip).lerp(end, (t - 0.85) / 0.15);
          p.y += 0.6;
        }
      } else if (lift) {
        const rise = Math.min(1, t / 0.55);
        const across = THREE.MathUtils.clamp((t - 0.55) / 0.3, 0, 1);
        const off = Math.max(0, (t - 0.85) / 0.15);
        if (rise < 1) pad.platform.position.lerpVectors(start, pad.top, rise);
        else pad.platform.position.lerpVectors(pad.top, pad.dock, across);
        p.copy(pad.platform.position).lerp(end, off);
        p.y += 0.6 + 0.175 * (1 - off);
        if (t < 0.1) p.lerp(origin, 1 - t / 0.1);
      } else {
        const f = kind === 'slide' ? t * (0.55 + 0.45 * t) : t;
        p.copy(origin).lerp(end.clone().addScaledVector(up, 0.6), f);
        if (kind === 'launch') p.y += 13 * t * (1 - t);
      }
      if (t === 1) {
        resetDevice(pad);
        standing = pad.to;
        ride = null;
        cooldown = 0.52;
        speed = 0;
        safe.copy(p);
      }
      return false;
    }
    for (const pad of pads)
      if (pad.kind === 'lift') {
        const pos = pad.platform.position;
        if (pos.y === pad.top.y && !pos.equals(pad.top)) {
          const distance = pos.distanceTo(pad.top);
          if (distance <= dt * 8) pos.copy(pad.top);
          else pos.lerp(pad.top, (dt * 8) / distance);
        } else pos.y = Math.max(pad.start.y, pos.y - dt * 6);
      }
    if (standing) grace = 0.13;
    else grace = Math.max(0, grace - dt);
    if (standing) airJump = true;
    if (jump && !grace && airJump) {
      speed = theme === 3 ? 8.5 : 9;
      spin = 0.48;
      airJump = false;
    }
    if (jump && grace > 0) {
      speed = theme === 3 ? 8.5 : 11;
      standing = null;
      grace = 0;
    }
    const feet = p.y - 0.6;
    for (const axis of ['x', 'z']) {
      const old = p[axis];
      velocity[axis] = THREE.MathUtils.lerp(
        velocity[axis],
        delta[axis] / dt,
        theme === 4 ? 1 - Math.exp(-7 * dt) : 1,
      );
      p[axis] += velocity[axis] * dt;
      if (
        surfaces.some((s) => contains(s, p) && s.y > feet + 0.01) ||
        obstacles.some(
          (o) =>
            contains(o, p) &&
            feet < o.y + o.height &&
            feet >= o.y - 0.01 &&
            Math.abs(p[axis] - o[axis]) < Math.abs(old - o[axis]),
        )
      )
        p[axis] = old;
    }
    if (island && !freed && standing === island && feet <= island.y + 0.1) {
      const dx = p.x - island.x,
        dz = p.z - crate.position.z;
      if (Math.abs(dx) < 1.02 && Math.abs(dz) < 1.05) {
        if (dz > 0 && velocity.z < 0 && Math.abs(dx) < 0.85) {
          crate.position.z = Math.max(island.z - 1.95, p.z - 1.05);
          if (crate.position.z <= island.z - 1.88) {
            freed = true;
            rescueTime = time;
            gem.visible = false;
            burst(gem.position);
            train?.release();
            rescue?.(animal);
          }
        } else if (Math.abs(dx) > Math.abs(dz)) p.x = island.x + Math.sign(dx) * 1.03;
        else p.z = crate.position.z + (dz >= 0 ? 1.06 : -1.06);
      }
    }
    const previous = standing;
    standing = null;
    speed -= gravity * dt;
    if (theme === 3 && glide && !standing) speed = p.y < 11 ? Math.max(speed, 3) : 0;
    if (glide && speed < -3 && !standing && theme !== 3) {
      speed = -3;
      umbrella.visible = true;
    }
    p.y += speed * dt;
    const floor = surfaces.find((s) => contains(s, p) && s.y <= feet + 0.01);
    shadow.visible = !!floor;
    if (floor) {
      shadow.position.set(p.x, floor.y + 0.035, p.z);
      if (p.y <= floor.y + 0.6 && speed <= 0) {
        p.y = floor.y + 0.6;
        speed = 0;
        standing = floor;
        if (
          (floor.i !== undefined || floor.runway) &&
          Math.abs(p.x - floor.x) < floor.w / 2 - 0.65 &&
          Math.abs(p.z - floor.z) < floor.d / 2 - 0.65
        )
          safe.copy(p);
      }
    }
    for (const span of journeys) {
      if (span.kind !== 'grove' || span.solved || !contains(span.floor, p)) continue;
      if (Math.abs(span.progress(p) - 0.5) * span.length < 1.6) checkpoint = span;
    }
    if (p.y < safe.y - 5 && !floor) {
      p.copy(safe);
      train?.reset(p);
      speed = 0;
      grace = 0;
      velocity.setScalar(0);
      cooldown = 0.4;
      return false;
    }
    if (standing && !previous && [3, 4, 6].includes(theme)) {
      for (let j = 0; j < 7; j++) {
        const a = (2 * Math.PI * j) / 7;
        const mesh = box(p.x, p.y - 0.42, p.z, 0.12, 0.12, 0.12, theme === 4 ? 0xffffff : 0x74eaff, true);
        sparks.push({ mesh, v: new THREE.Vector3(2 * Math.cos(a), 3, 2 * Math.sin(a)), life: 0.4 });
      }
    }
    if (standing && !cooldown) {
      const pad = pads.find(
        (a) =>
          a.from === standing &&
          Math.hypot(p.x - a.start.x, p.z - a.start.z) < 1 &&
          a.dir.x * delta.x + a.dir.z * delta.z > 0 &&
          (a.span || a.platform.position.y < a.start.y + 0.05),
      );
      if (pad) {
        ride = { pad, elapsed: 0, origin: p.clone(), branch: 1, targetBranch: 1 };
        if (pad.span) pad.span.travel(pad.reverse ? 1 : 0, 1);
        velocity.setScalar(0);
        shadow.visible = false;
        return false;
      }
    }
    return !!standing && !!previous;
  }
  function burst(position) {
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 9;
      const mesh = box(
        position.x,
        position.y,
        position.z,
        0.15,
        0.25,
        0.12,
        [cyan, gold, 0xffffff][i % 3],
        true,
      );
      sparks.push({
        mesh,
        v: new THREE.Vector3(Math.cos(a) * 4, 3 + (i % 5), Math.sin(a) * 4),
        life: 0.65,
      });
    }
  }
  function effects(dt) {
    time += dt;
    animateWorld(dt);
    for (const span of journeys) {
      span.tick(dt);
      span.moveBarriers?.(time);
    }
    if (exitOpen) {
      halo.rotation.z = time * 1.25;
      core.material.uniforms.clock.value = time;
    }
    for (const jet of jets) jet.scale.y = 0.8 + 0.42 * Math.sin(time * 7 + jet.userData.jet);
    if (island) {
      gem.rotation.y = time * 2;
      if (freed) cage.position.y = Math.max(-4, -(time - rescueTime) * 5);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.v.y -= 16 * dt;
      s.mesh.position.addScaledVector(s.v, dt);
      s.mesh.rotation.z += dt * 9;
      s.mesh.scale.setScalar(Math.max(0, (s.life -= dt)) * 1.6);
      if (s.life <= 0) {
        group.remove(s.mesh);
        disposeMesh(s.mesh);
        sparks.splice(i, 1);
      }
    }
  }
  function disposeMesh(m) {
    if (m.isSprite) {
      m.material.map.dispose();
      m.material.dispose();
    }
    if (m.isInstancedMesh) m.dispose();
    if (m.isMesh || m.isPoints) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
  const map = document.getElementById('map');
  const ctx = map.getContext('2d');
  const minX = Math.min(...mapNodes.map((n) => n.x)),
    maxX = Math.max(...mapNodes.map((n) => n.x));
  const minZ = Math.min(...mapNodes.map((n) => n.z)),
    maxZ = Math.max(...mapNodes.map((n) => n.z));
  const scale = Math.min(244 / (maxX - minX + 9), 144 / (maxZ - minZ + 9));
  const X = (n) => 140 + (n.x - (minX + maxX) / 2) * scale;
  const Z = (n) => 90 + (n.z - (minZ + maxZ) / 2) * scale;
  let collected = 0;
  function guide(p, hints) {
    ctx.clearRect(0, 0, 280, 180);
    ctx.save();
    ctx.translate(140, 90);
    ctx.rotate(heading);
    if (Math.abs(Math.sin(heading)) > 0.5) ctx.scale(0.62, 0.62);
    ctx.translate(-140, -90);
    ctx.strokeStyle = '#7798b6';
    ctx.lineWidth = 4;
    for (const [a, b] of links) {
      ctx.beginPath();
      ctx.moveTo(X(a), Z(a));
      ctx.lineTo(X(b), Z(b));
      ctx.stroke();
    }
    for (const span of journeys) {
      ctx.strokeStyle = {
        river: '#3eefff',
        grove: '#92de67',
        crane: '#ffc34d',
        tunnel: '#bf9bff',
        chute: '#ff77b4',
        mail: '#4ae8fc',
        fan: '#fff998',
        flight: '#ffb847',
        loops: '#ff69bc',
        frost: '#aafaff',
        train: '#ffb34e',
        wings: '#fff6ca',
      }[span.kind];
      ctx.lineWidth = 3;
      if (span.channels) {
        for (const lane of span.channels) {
          ctx.beginPath();
          ctx.moveTo(X(span.a), Z(span.a));
          for (const pt of lane) ctx.lineTo(X(pt), Z(pt));
          ctx.lineTo(X(span.b), Z(span.b));
          ctx.stroke();
        }
      } else if (span.trace) {
        ctx.beginPath();
        ctx.moveTo(X(span.a), Z(span.a));
        for (const pt of span.trace) ctx.lineTo(X(pt), Z(pt));
        ctx.lineTo(X(span.b), Z(span.b));
        ctx.stroke();
      } else
        for (const sign of [-1, 1]) {
          const offset = span.kind === 'crane' ? 0 : sign * scale * 6;
          ctx.beginPath();
          ctx.moveTo(X(span.a), Z(span.a));
          ctx.quadraticCurveTo(
            (X(span.a) + X(span.b)) / 2 + span.side.x * offset,
            (Z(span.a) + Z(span.b)) / 2 + span.side.z * offset,
            X(span.b),
            Z(span.b),
          );
          ctx.stroke();
        }
      if (!span.solved) {
        ctx.fillStyle = '#ffde65';
        ctx.font = 'bold 17px sans-serif';
        const center =
          span.trace?.[Math.floor(span.trace.length / 2)] ?? point(span.a).lerp(point(span.b), 0.5);
        ctx.fillText('?', X(center) - 4, Z(center) + 5);
      }
    }
    for (const n of nodes) {
      const size = scale * 6;
      ctx.fillStyle =
        n === island
          ? freed
            ? '#ba81fa'
            : '#ffc637'
          : n.i < slots.length && n.i === collected && hints
            ? '#72ff85'
            : n.i < collected
              ? '#436680'
              : '#b0c9df';
      ctx.fillRect(X(n) - size / 2, Z(n) - size / 2, size, size);
    }
    if (exitOpen) {
      ctx.fillStyle = '#ffcb22';
      ctx.beginPath();
      ctx.arc(X(exit), Z(exit), 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#452481';
      ctx.beginPath();
      ctx.arc(X(exit), Z(exit), 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (ferry) {
      ctx.fillStyle = '#44ffff';
      ctx.fillRect(X(ferry) - 6, Z(ferry) - 6, 12, 12);
    }
    ctx.fillStyle = '#ffcb1c';
    ctx.strokeStyle = '#271646';
    ctx.beginPath();
    ctx.arc(X(p), Z(p), 9, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (exitOpen && (standing === last || standing === exit))
      return standing === exit ? t('enterExit') : exitHint();
    if (island && standing === island) return freed ? t('rescued') : t('push', t(screenDir(0, -1)));
    if (
      island &&
      standing === base &&
      collected === base.i + 1 &&
      !freed &&
      Math.hypot(p.x - base.x, p.z - base.z) < 1.4
    )
      return t('rescue', animalName(animal));
    if (
      !ride &&
      standing?.runway &&
      !pads.some((a) => a.from === standing && Math.hypot(p.x - a.start.x, p.z - a.start.z) < 2.1)
    )
      return t('hurdle');
    const forest = journeys.find((s) => s.floor && standing === s.floor);
    if (forest) return t(forest.solved ? 'unlocked' : 'grove');
    if (ride?.pad.kind === 'train') return t('trainRiding');
    if (ride?.pad.kind === 'wings' || ride?.pad.kind === 'flight') return t('flyHint');
    if (ride?.pad.kind === 'frost')
      return t('frost') + (screenDir(ride.pad.dir.x, ride.pad.dir.z).match(/left|right/) ? ' ↑ ↓' : ' ← →');
    if (ride?.pad.kind === 'river') {
      if (!ride.choosing) return t('drift');
      return t('steer') + (screenDir(ride.pad.dir.x, ride.pad.dir.z).match(/left|right/) ? ' ↑ ↓' : ' ← →');
    }
    const pad =
      ride?.pad ||
      pads.find((a) => a.from === standing && Math.hypot(p.x - a.start.x, p.z - a.start.z) < 2.1);
    if (pad) {
      const dir = pad.dir;
      const key = { right: '→', left: '←', down: '↓', up: '↑' }[screenDir(dir.x, dir.z)];
      const label =
        pad.kind === 'launch'
          ? { 1: 'mushroom', 6: 'cannon', 7: 'geyser', 8: 'jumpPad' }[theme] || 'launch'
          : pad.kind;
      return t(label) + ' ' + key;
    }
    if (theme === 6 && (standing === ferry || standing === ferry.a || standing === ferry.b))
      return t('raft');
    if (theme === 5 && (standing === ferry || standing === ferry.a || standing === ferry.b))
      return t('ferry');
    return t('hint' + theme);
  }
  return {
    follow,
    recover(p) {
      if (ride) {
        const { pad } = ride;
        resetDevice(pad);
        if (pad.kind === 'lift') pad.platform.position.copy(pad.start);
        pad.span?.travel(pad.reverse ? 1 : 0, 1, pad.reverse);
        ride = null;
      }
      standing = slots[Math.max(0, collected - 1)];
      if (collected) p.copy(point(standing)).addScaledVector(up, 0.6);
      else p.copy(spawn);
      speed = grace = 0;
      airJump = false;
      velocity.setScalar(0);
      safe.copy(p);
      cooldown = 0.4;
      train?.reset(p);
    },
    get checkpoint() {
      return checkpoint?.kind;
    },
    solveCheckpoint(branch) {
      if (!checkpoint) return;
      checkpoint.selectTrack?.(branch);
      checkpoint.solved = true;
      checkpoint.tick(0);
      burst(checkpoint.position?.() ?? point(checkpoint.floor));
      checkpoint = null;
    },
    instructions: t('intro' + theme),
    describe(text) {
      return text
        .replace('→', t('right'))
        .replace('←', t('left'))
        .replace('↑', t('up'))
        .replace('↓', t('down'))
        .replace('⤒', t('jumpKey'));
    },
    slots,
    name,
    spawn,
    guide,
    move,
    burst,
    effects,
    exitPoint,
    get exitHint() {
      return exitHint();
    },
    get airborne() {
      return !standing && !ride;
    },
    get railView() {
      if (ride?.pad.kind !== 'train') return null;
      return { dir: ride.pad.dir, progress: ride.elapsed };
    },
    get loopView() {
      if (ride?.pad.kind !== 'loops') return null;
      return { side: ride.pad.span.side, progress: ride.elapsed, centers: ride.pad.span.centers };
    },
    get riding() {
      return !!ride;
    },
    overview: new THREE.Box3().setFromPoints(slots.map(point)).getCenter(new THREE.Vector3()),
    view(p, angle) {
      heading = angle;
      group.userData.hero.copy(p);
      if (exitOpen) core.parent.rotation.set(-Math.PI * 0.23, angle, 0, 'YXZ');
    },

    enterExit,
    get exitOpen() {
      return exitOpen;
    },
    get finished() {
      return finished;
    },
    advance() {
      if (collected < slots.length && ++collected === slots.length) openExit();
    },
    dispose() {
      scene.remove(group);
      group.traverse(disposeMesh);
    },
  };
}
