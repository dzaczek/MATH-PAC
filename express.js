import * as T from 'three';
import { trainModel } from './journeys.js';
import { blocks } from './blocks.js';
import { t } from './i18n.js';
import { makeSwitches } from './rail-logic.js';
import { animalTrain, rescueIcon } from './animals.js';

import { buildRailway, forward, right } from './express-route.js';
import { stationScene, lineScene } from './express-land.js';

const V = T.Vector3;
const { sin, cos } = Math;
const { smoothstep, lerp } = T.MathUtils;
const gold = 0xffbd30,
  dark = 0x20395b,
  red = 0xe64542,
  cream = 0xfff0cc;
const sky = new T.Color(0x9de2ff),
  haze = new T.Color(0xc8eeff),
  ocean = new T.Color(0x077999);

// Short acceleration and braking ramps leave a steady cruise through the tunnel.
function progress(u) {
  if (u < 0.15) return (u * u) / 0.255;
  if (u > 0.85) return 1 - (1 - u) ** 2 / 0.255;
  return (u - 0.075) / 0.85;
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
  const { stops, forks } = buildRailway(questions, level);
  const routes = forks.map((tracks, i) => tracks.find((line) => line.end === stops[i + 1]));
  const scenery = stops.map((station, i) => {
    const island = new T.Group();
    group.add(island);
    stationScene(island, station, routes[i - 1]?.name ?? 'meadow', i);
    const paths = forks[i]?.map((line, k) => lineScene(group, line, k)) ?? [];
    return { island, paths };
  });
  const sea = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshBasicMaterial({ color: 0x55cddc }));
  sea.rotation.x = -Math.PI / 2;
  group.add(sea);
  const spawn = stops[0].position.clone(),
    final = stops.at(-1),
    exitPoint = final.position.clone();
  exitPoint.y += 3;
  const junction = new T.Group();
  group.add(junction);
  const lever = new T.Group();
  junction.add(lever);
  lever.position.set(-1.85, 0, -4.8);
  part(0, 0.29, 0, 0.75, 0.58, 0.75, dark, lever);
  const arm = new T.Group();
  lever.add(arm);
  part(0, 0.88, 0, 0.14, 1.71, 0.14, cream, arm);
  const lamp = part(0, 1.8, 0, 0.63, 0.64, 0.65, red, arm);
  const portal = new T.Group();
  group.add(portal);
  portal.position.copy(final.position);
  portal.position.y += 2.1;
  portal.rotation.y = -final.yaw;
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
  junction.add(blades);
  blades.position.z = -3;
  for (const s of [-1, 1]) part(s * 0.59, 0.23, -1.72, 0.14, 0.08, 3.55, gold, blades);
  const badge = numberBadge(group);
  const icon = rescueIcon(level);
  const pet = routes[4].at(routes[4].size / 2);
  const friends = animalTrain(group, spawn, team, { x: pet.x - 2, y: pet.y + 2, z: pet.z + 1.9 }, icon);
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
  const signs = forks.map((tracks) => tracks.map((l) => l.sign));
  let heading = 0;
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
      const straight = offset < 0 || !path;
      const v = straight ? forward(stops[j].yaw) : path.tangent(offset);
      if (straight) car.position.copy(stops[j].position).addScaledVector(v, offset);
      else car.position.copy(path.at(offset));
      car.position.y += 0.19;
      car.rotation.set(0, -Math.atan2(v.z, v.x), Math.asin(v.y), 'YXZ');
      if (i === 0) heading = Math.atan2(v.x, -v.z);
    }
    p.copy(engine.position);
    p.y += 2.81;
    if (!saved) friends.guest.visible = rolling && stop === 4;
    animate(travel + distance, clock * 1.45);
    sea.position.copy(p);
    sea.position.y -= 18;
    junction.position.copy(stops[stop].position);
    junction.rotation.y = -stops[stop].yaw;
    junction.visible = stop < questions.length;
    blades.rotation.y = -selected * 0.16;
    arm.rotation.z = -selected * 0.57;
    lamp.material.color.setHex(rolling ? 0x5bff8b : red);
    portal.visible = stop >= 9;
    // Keep the approach under the last carriage and reveal the new junction ahead.
    scenery.forEach(({ island, paths }, i) => {
      const leaving = i === stop && distance < 40;
      const arriving = i === stop + 1 && distance > 20;
      const behind = i === stop - 1 && distance < 24;
      island.visible = leaving || arriving;
      paths.forEach((path, k) => {
        const chosen = history[i] === forks[i][k];
        path.visible = arriving || leaving || ((i === stop || behind) && chosen);
      });
    });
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
      history[stop] = forks[stop][track];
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
      const u = Math.max(0, elapsed - 0.22) / (path.size / 12);
      distance = path.size * progress(Math.min(1, u));
      if (u >= 1) {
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
    get station() {
      return stops[stop];
    },
    get branches() {
      return forks[stop];
    },
    get heading() {
      return heading;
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
      if (rolling && distance > 22 && distance < history[stop].size - 12)
        return t('rail_' + history[stop].name);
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
    frameCamera(camera, p) {
      const path = history[stop];
      const narrow = Math.min(1.8, Math.max(0, 1 / camera.aspect - 1));
      const count = forks[stop + (distance > 35 ? 1 : 0)]?.length ?? 2;
      const zoom = 1 + narrow * (0.86 + (count - 2) * 0.16);
      const ride = path ? smoothstep(distance, 0, 24) * (1 - smoothstep(distance, 73, path.size)) : 0;
      const direction = forward(heading);
      const aim = p.clone().addScaledVector(direction, 8.5);
      aim.y -= 1.7;
      camera.position.copy(p).addScaledVector(direction, -13 * zoom);
      camera.position.y += 14 * zoom - 3;
      if (ride > 0) {
        const follow = path.at(distance - 7.5 - narrow * 1.6);
        follow.y += 5.45;
        const ahead = path.at(distance + 7);
        ahead.y += 1.6;
        camera.position.lerp(follow, ride);
        aim.lerp(ahead, ride);
      }
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      const depth =
        path?.name === 'reef' ? smoothstep(distance, 24, 39) * (1 - smoothstep(distance, 57, 75)) : 0;
      scene.background.copy(sky).lerp(ocean, depth);
      scene.fog.color.copy(haze).lerp(ocean, depth);
      const offset = (zoom - 1) * 18 * (1 - ride);
      scene.fog.near = lerp(34, 14, depth) + offset;
      scene.fog.far = lerp(79, 39, depth) + offset;
      const scale = lerp(Math.max(1, zoom * 0.77), 0.54, ride);
      const fit = camera.aspect < 0.65 ? Math.max(0.7, camera.aspect * 1.52) : 1;
      const size = scale * (level >= 10 ? 0.83 : 1) * fit;
      badge.sprite.scale.set(4.4 * size, 1.77 * size, 1);
      badge.sprite.position.copy(p).addScaledVector(right(heading), 2.78 * scale * fit);
      badge.sprite.position.y += 0.36;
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
