import * as T from 'three';
import { trainModel } from './journeys.js';
import { blocks } from './blocks.js';
import { t } from './i18n.js';
import { makeSwitches } from './rail-logic.js';
import { animalTrain, rescueIcon } from './animals.js';

const V = T.Vector3;
const { sin, cos, PI } = Math;
const length = 34,
  gold = 0xffbd30,
  dark = 0x20395b,
  red = 0xe64542,
  cream = 0xfff0cc;
const hues = [0x239be1, 0xfd8c3d, 0x11ac7b, 0xb278eb];

// Sample both the sleepers and the rolling stock from the same centre line.
// The straight section on either side keeps the points clear of the waiting engine.
function lane(index, offset) {
  const points = [];
  for (let i = 0; i <= 68; i++) {
    const u = i / 68;
    const bend = sin(PI * T.MathUtils.clamp((u - 0.08) / 0.84, 0, 1)) ** 2;
    const hill = index % 3 === 1 ? 2.45 : index % 3 === 2 ? 1.12 : 0;
    points.push(new V(offset * bend, hill * bend, -length * (index + u)));
  }
  const curve = new T.CatmullRomCurve3(points);
  return { curve, size: curve.getLength(), mid: curve.getPointAt(0.5) };
}

function district(root, index, lanes, theme) {
  const section = new T.Group();
  root.add(section);
  const { part, finish } = blocks(section);
  const extra = Math.abs(lanes[0].mid.x) - 5.25,
    z = -index * length,
    bridge = index % 3 === 1;
  const [ground, stone, leaf, tips] = [
    [0x8ed158, 0xb87743, 0x269866, 0x63c460],
    [0x8ec977, 0x766477, 0x237961, 0x4ab988],
    [0xffc767, 0xaf6241, 0xe55734, 0xff9834],
    [0xdaf6ff, 0x8899cf, 0x398094, 0xffffff],
  ][theme];
  function terrain(cx, cz, w, d) {
    part(cx, -3.3, cz, w, 5.5, d, stone);
    part(cx, -0.49, cz, w, 0.58, d, ground);
  }
  if (bridge) {
    terrain(0, z - 4, 70, 8);
    terrain(0, z - 30, 70, 8);
    part(0, -2.9, z - 17, 80, 0.5, 20, 0x28bada);
    for (let i = 0; i < 60; i++)
      part(30 * sin(i * 1.72), -2.63, z - 17 + 8.8 * cos(7.5 * i), 1.6, 0.04, 0.16, 0x83eaff);
  } else terrain(0, z - 17, 70, 34);
  function tree(x, h, z) {
    part(x, h * 0.38, z, 0.48, h, 0.48, 0x894327);
    for (let i = 0; i < 3; i++) {
      const w = h * (0.92 - 0.18 * i);
      part(x, h * (0.78 + i * 0.23), z, w, h * 0.41, w, i === 2 ? tips : leaf).rotation.y = i * 0.4;
    }
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const x = s * (25 + 3 * sin(j * 9 + index)),
        h = 4 + 3 * cos(j * 2.7 + index);
      part(x, h / 2 - 2, z - 5 * j, 9, h + 4, 7, stone);
      part(x, h, z - 5 * j, 9, 0.55, 7, tips);
      if (!bridge || j < 2 || j > 5)
        tree(s * (11 + extra + 4 * sin(j + index)), 2.5 + 0.96 * sin(j * 7 + s), z - j * 5);
    }
    if (!bridge) {
      const x = s * (13 + extra),
        cz = z - 19;
      part(x, 1.35, cz, 4.7, 3.2, 4.1, cream);
      for (let j = 0; j < 4; j++) part(x, 3 + j * 0.45, cz, 5.65 - j * 1.25, 0.5, 4.7, s > 0 ? red : dark);
      for (const k of [-1, 1]) part(x + k * 1.32, 1.7, cz + 2.06, 1, 0.97, 0.12, 0x4488b0);
      part(x, 1, cz + 2.08, 0.87, 2.38, 0.14, 0x99512e);
      part(x - 1.6, 4, cz, 0.68, 1.84, 0.63, stone);
      for (let j = 0; j < 55; j++) {
        const x = s * (10 + extra + 6 * cos(14 * j)),
          cz = z - 16 + 15 * sin(23 * j);
        if (Math.abs(x) < 7 + extra && Math.abs(z - 17 - cz) < 8) continue;
        part(x, -0.04, cz, 0.26, 0.38, 0.26, [cream, gold, red][j % 3]);
      }
    }
  }
  for (const [k, line] of lanes.entries()) {
    const points = line.curve.getSpacedPoints(52);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        v = b.clone().sub(a).normalize(),
        m = a.clone().lerp(b, 0.5);
      if (k > 0 && (i <= 4 || i > 48)) continue;
      const yaw = -Math.atan2(v.z, v.x),
        pitch = Math.asin(v.y);
      function plank(offset, height, w, h, d, color) {
        part(
          m.x + sin(yaw) * offset,
          m.y + height - 0.004 * k,
          m.z + cos(yaw) * offset,
          w,
          h,
          d,
          color,
        ).rotation.set(0, yaw, pitch, 'YXZ');
      }
      plank(0, -0.27, 0.99, 0.46, 2.3, dark);
      plank(0, 0.01, 0.32, 0.11, 2.14, 0xad6d43);
      for (const s of [-1, 1]) {
        plank(s * 0.69, 0.128, 0.94, 0.13, 0.125, 0xd1e8ed);
        if (i > 10 && i < 43) plank(s * 1.1, 0.035, 1, 0.12, 0.17, hues[k]);
        if (bridge && i > 12 && i < 41) {
          if (i % 2 === 0) plank(s * 1.13, 0.37, 0.11, 0.84, 0.12, dark);
          plank(s * 1.13, 0.8, 0.99, 0.12, 0.12, cream);
        }
      }
      if (i % 5 === 0 && m.y > 0.2) part(m.x, (m.y - 3.8) / 2, m.z, 1.16, m.y + 3.1, 1.16, stone);
    }
  }
  finish();
  return section;
}

function numberBadge(root) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 154;
  const ctx = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, depthWrite: false }));
  sprite.renderOrder = 10;
  root.add(sprite);
  function set(value) {
    const w = 104 + String(value).length * 65;
    ctx.clearRect(0, 0, 384, 154);
    ctx.fillStyle = '#ffce4d';
    ctx.strokeStyle = '#1b3250';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect((384 - w) / 2, 10, w, 132, 42);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#102745';
    ctx.font = '900 110px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(value, 192, 83);
    map.needsUpdate = true;
  }
  return { sprite, set };
}

export function createExpress(scene, level, team = [], rescue = () => {}) {
  const oldBackground = scene.background,
    oldFog = scene.fog;
  scene.background = new T.Color(0x9de2ff);
  scene.fog = new T.Fog(0xc8eeff, 28, 66);
  const group = new T.Group(),
    engine = new T.Group();
  scene.add(group);
  group.add(engine);
  const { part, finish } = blocks(group);
  const { cars, animate } = trainModel(group, engine, part, true);
  const questions = makeSwitches(level);
  const lines = questions.map(({ choices }, i) => {
    const spacing = choices.length === 2 ? 10.5 : choices.length === 3 ? 7.2 : 5.6;
    return choices.map((_, k) => lane(i, (k - (choices.length - 1) / 2) * spacing));
  });
  const scenery = lines.map((tracks, i) => district(group, i, tracks, (Math.floor(i / 3) + level) % 4));
  const spawn = new V(0, 3, 0),
    exitPoint = new V(0, 3, -length * 10);
  for (const z of [11, exitPoint.z - 11]) {
    part(0, -0.52, z, 64, 0.6, 22, 0x8cc95a);
    for (let i = -11; i < 11; i++) part(0, -0.05, z + i, 2.25, 0.21, 0.33, 0xb37845);
    for (const s of [-1, 1]) part(s * 0.69, 0.12, z, 0.13, 0.16, 22, 0xe3eef5);
  }
  const lever = new T.Group();
  group.add(lever);
  part(0, 0.29, 0, 0.75, 0.58, 0.75, dark, lever);
  const arm = new T.Group();
  lever.add(arm);
  part(0, 0.88, 0, 0.14, 1.71, 0.14, cream, arm);
  const lamp = part(0, 1.8, 0, 0.63, 0.64, 0.65, red, arm);
  const portal = new T.Group();
  group.add(portal);
  portal.position.set(0, 2.1, exitPoint.z);
  for (const r of [2.65, 2.95])
    portal.add(
      new T.Mesh(
        new T.TorusGeometry(r, 0.14, 10, 48),
        new T.MeshBasicMaterial({ color: r > 2.9 ? gold : cream }),
      ),
    );
  const glow = new T.Mesh(
    new T.CircleGeometry(2.58, 48),
    new T.MeshBasicMaterial({ color: 0x833bea, transparent: true, opacity: 0.8 }),
  );
  portal.add(glow);
  // The movable points show which set of rails the engine is about to take.
  const blades = new T.Group();
  group.add(blades);
  for (const s of [-1, 1]) part(s * 0.59, 0.23, -1.72, 0.14, 0.08, 3.55, gold, blades);
  const badge = numberBadge(group);
  const icon = rescueIcon(level);
  const friends = animalTrain(group, spawn, team, { x: -2, y: 2, z: -4.5 * length + 1.9 }, icon);
  const sparks = Array.from(
    { length: 16 },
    () => new T.Mesh(new T.OctahedronGeometry(0.15), new T.MeshBasicMaterial({ color: gold })),
  );
  group.add(...sparks);
  finish();
  let stop = 0,
    steps = 0,
    rolling = false,
    elapsed = 0,
    clock = 0,
    distance = 0,
    travel = 0,
    selected = 0;
  let finished = false,
    saved = false,
    feedback = '',
    sparkAge = 2,
    mistakes = 0;
  const origin = new V(),
    history = [];
  const signs = lines.map((tracks) => tracks.map((l) => l.mid));
  badge.set(level * 10);

  function pose(p) {
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      let offset = distance - i * 3.1,
        j = stop;
      while (offset < 0 && j > 0) {
        j--;
        offset += history[j].size;
      }
      const path = history[j];
      if (offset < 0 || !path) {
        car.position.set(0, 0.19, -j * length - offset);
        car.rotation.set(0, PI / 2, 0);
      } else {
        const u = T.MathUtils.clamp(offset / path.size, 0, 1),
          v = path.curve.getTangentAt(u);
        car.position.copy(path.curve.getPointAt(u));
        car.position.y += 0.19;
        car.rotation.set(0, -Math.atan2(v.z, v.x), Math.asin(v.y), 'YXZ');
      }
    }
    p.copy(engine.position);
    p.y += 2.81;
    badge.sprite.position.copy(p);
    badge.sprite.position.y += 0.36;
    badge.sprite.position.x += 2.9;
    animate(travel + distance, clock * 1.45);
    lever.position.set(-1.85, 0, -stop * length - 4.8);
    lever.visible = stop < 10;
    blades.visible = stop < 10;
    blades.position.set(0, 0, -stop * length - 3);
    blades.rotation.y = -selected * 0.16;
    arm.rotation.z = -selected * 0.57;
    lamp.material.color.setHex(rolling ? 0x5bff8b : red);
    portal.visible = stop >= 9;
    scenery.forEach((g, i) => (g.visible = i >= stop - 1 && i <= stop + 2));
  }
  pose(spawn);
  function choose(track) {
    const q = questions[stop];
    if (rolling || !q || finished || !Number.isInteger(track) || track < 0 || track >= q.choices.length)
      return;
    const value = q.choices[track];
    if (value <= q.value) {
      mistakes++;
      feedback =
        mistakes >= 2
          ? t('railHint', q.value)
          : t(value === q.value ? 'railEqual' : 'railLess', value, q.value);
    } else {
      mistakes = 0;
      history[stop] = lines[stop][track];
      rolling = true;
      selected = (2 * track) / (q.choices.length - 1) - 1;
      feedback = t('railGood', value, q.value);
    }
    return feedback;
  }
  function move(p, delta, jump, dt) {
    if (rolling) {
      elapsed += dt;
      const path = history[stop];
      distance = path.size * T.MathUtils.smoothstep(elapsed, 0.28, 4.65);
      if (elapsed >= 4.65) {
        travel += path.size;
        stop++;
        distance = elapsed = selected = 0;
        feedback = '';
        rolling = false;
      }
    }
    pose(p);
    return rolling && steps === stop && distance >= history[stop].size * 0.5;
  }
  return {
    express: true,
    spawn,
    exitPoint,
    name: '🚂 ' + t('railTitle'),
    instructions: t('railIntro'),
    exitHint: t('railFinish'),
    move,
    choose,
    get question() {
      return questions[stop];
    },
    // Ease the framing into the next fork while the train is still moving.
    get trackCount() {
      const current = lines[stop]?.length ?? 2;
      const next = lines[stop + 1]?.length ?? 2;
      return T.MathUtils.lerp(current, next, T.MathUtils.smoothstep(elapsed, 2.5, 4.5));
    },
    get signs() {
      return signs[stop];
    },
    get waiting() {
      return !rolling && stop < 10;
    },
    get feedback() {
      return feedback;
    },
    get mistakes() {
      return mistakes;
    },
    get steps() {
      return steps;
    },
    get engineValue() {
      return level * 10 + steps;
    },
    get riding() {
      return rolling;
    },
    get exitOpen() {
      return steps === 10;
    },
    get finished() {
      return finished;
    },
    guide() {
      const q = questions[stop];
      return !q || steps === 10 ? t('railFinish') : feedback || t('railPrompt', q.value);
    },
    describe(text) {
      const q = questions[stop];
      return q && !feedback && steps < 10 ? t('railRead', text, q.choices.join(', ')) : text;
    },
    advance() {
      if (!rolling || steps !== stop || distance < history[stop].size * 0.5) return;
      steps++;
      badge.set(level * 10 + steps);
      if (steps === 5 && !saved) {
        saved = true;
        friends.release();
        rescue(icon);
      }
    },
    burst(p) {
      origin.copy(p);
      sparkAge = 0;
    },
    effects(dt) {
      clock += dt;
      sparkAge += dt;
      sparks.forEach((m, i) => {
        m.visible = sparkAge < 0.8;
        if (!m.visible) return;
        m.position.copy(origin);
        m.position.x += sin(i * 2.4) * sparkAge * 5;
        m.position.z += cos(i * 2.4) * sparkAge * 5;
        m.position.y += sparkAge * (6 - 8 * sparkAge);
        m.scale.setScalar(1 - sparkAge);
      });
    },
    follow(pivot, dt) {
      friends.follow(pivot.position, dt);
    },
    frameView(zoomOut, aspect) {
      // Moving the camera back on narrow screens must not hide the tracks in fog.
      const offset = (zoomOut - 1) * 16;
      scene.fog.near = 28 + offset;
      scene.fog.far = 66 + offset;
      const scale = Math.max(1, zoomOut * 0.77);
      const size = scale * (level >= 10 ? 0.83 : 1);
      const fit = aspect < 0.65 ? Math.max(0.7, aspect * 1.52) : 1;
      badge.sprite.scale.set(4.4 * size * fit, 1.77 * size * fit, 1);
      badge.sprite.position.x = engine.position.x + 2.78 * scale * fit;
    },
    recover(p) {
      stop = steps;
      history.length = steps;
      rolling = false;
      elapsed = distance = selected = 0;
      travel = history.reduce((s, l) => s + l.size, 0);
      feedback = '';
      mistakes = 0;
      pose(p);
      friends.reset(p);
    },
    enterExit(p) {
      if (finished || steps !== 10 || stop !== 10 || p.distanceTo(exitPoint) > 1.5) return false;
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
