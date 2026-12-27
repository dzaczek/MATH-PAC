import * as T from 'three';
import { blocks } from './blocks.js';
import { animalTrain, rescueIcon } from './animals.js';
import { t } from './i18n.js';
import { buildReef, buildSummit, buildFort } from './exploration-worlds.js';

const V = T.Vector3;
const { sin, cos, PI } = Math;
const up = new V(0, 0.6, 0);

export function createDive(...args) {
  return explore('dive', '🐠', 0x118dc1, buildReef, ...args);
}

export function createClimb(...args) {
  return explore('climb', '🧗', 0x99dbff, buildSummit, ...args);
}

export function createCastle(...args) {
  return explore('castle', '🏰', 0xffc6a9, buildFort, ...args);
}

function explore(kind, emoji, sky, build, scene, level, team = [], rescue = () => {}) {
  const oldFog = scene.fog,
    oldSky = scene.background;
  scene.background = new T.Color(sky);
  const fog = (scene.fog = new T.Fog(sky, 18, 55));
  const root = new T.Group();
  scene.add(root);
  const { part, finish } = blocks(root);
  let count = 0,
    finished = false,
    clock = 0,
    age = 1;
  const zone = build(root, part, level, () => count);
  zone.animate?.(0, 0);
  finish();
  const { slots, spawn, exitPoint } = zone;

  const animal = rescueIcon(level),
    cage = slots[4].clone().add(new V(-2, 1.9, 1.9));
  const friends = animalTrain(root, spawn, team, cage, animal);

  const portal = new T.Group();
  portal.position.copy(exitPoint);
  root.add(portal);
  portal.visible = false;
  for (const [r, w, color] of [
    [1.75, 0.19, 0xffbb29],
    [1.56, 0.09, 0xfff6ad],
  ]) {
    portal.add(new T.Mesh(new T.TorusGeometry(r, w, 8, 48), new T.MeshBasicMaterial({ color })));
  }
  const lens = new T.Mesh(
    new T.CircleGeometry(1.55, 48),
    new T.MeshBasicMaterial({ color: 0x712bc9, side: T.DoubleSide }),
  );
  lens.position.z = -0.08;
  portal.add(lens);
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.14),
    new T.MeshBasicMaterial({ color: 0xffe270 }),
    20,
  );
  sparks.frustumCulled = false;
  sparks.visible = false;
  const origin = new V(),
    matrix = new T.Matrix4();
  root.add(sparks);
  function burst(p) {
    origin.copy(p);
    age = 0;
  }
  function effects(dt) {
    clock += dt;
    age += dt;
    zone.animate?.(clock, dt);
    sparks.visible = age < 0.6;
    if (sparks.visible) {
      const size = 1 - age / 0.6;
      for (let i = 0; i < 20; i++) {
        const a = i * 2.4,
          r = age * (3 + (i % 3));
        sparks.setMatrixAt(
          i,
          matrix
            .makeScale(size, size, size)
            .setPosition(
              origin.x + r * cos(a),
              origin.y + age * (4 + (i % 6) - 10 * age),
              origin.z + r * sin(a),
            ),
        );
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
  }

  const ctx = document.getElementById('map').getContext('2d');
  const points = [spawn, ...slots, ...(zone.finishPath ?? []), exitPoint].map(zone.project);
  const box = new T.Box2().setFromPoints(points),
    size = box.getSize(new T.Vector2()),
    center = box.getCenter(new T.Vector2());
  const scale = Math.min(248 / size.x, 148 / size.y);
  function drawMap(p, hints) {
    const point = (v) => [140 + (v.x - center.x) * scale, 90 + (v.y - center.y) * scale];
    function dot(v, color, r) {
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(...point(v), r, 0, PI * 2);
      ctx.fill();
    }
    ctx.clearRect(0, 0, 280, 180);
    ctx.strokeStyle = '#9fd6ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const v of points.slice(0, slots.length + 1)) ctx.lineTo(...point(v));
    ctx.stroke();
    ctx.strokeStyle = portal.visible ? '#ffdb42' : '#587597';
    ctx.beginPath();
    for (const v of points.slice(slots.length)) ctx.lineTo(...point(v));
    ctx.stroke();
    for (let i = 0; i < slots.length; i++)
      dot(points[i + 1], i < count ? '#487693' : i === count && hints ? '#79f8a5' : '#e0e9ff', 5);
    if (portal.visible) dot(points.at(-1), '#ffdd31', 8);
    dot(zone.project(p), '#ff842e', 6);
  }

  const aim = spawn.clone();
  function frameCamera(camera, p, dt) {
    const { look, back } = zone.camera(p, camera.aspect);
    aim.lerp(look, dt >= 1 ? 1 : 1 - Math.exp(-dt * 10));
    camera.position.copy(aim).add(back);
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    fog.near = back.length() + 3;
    fog.far = fog.near + (kind === 'dive' ? 22 : 38);
    if (portal.visible) {
      portal.quaternion.copy(camera.quaternion);
      portal.scale.setScalar(1 + 0.045 * sin(clock * 4));
    }
  }

  const instructions = t(kind + 'Intro');
  return {
    [kind]: true,
    slots,
    spawn,
    exitPoint,
    frameCamera,
    name: emoji + ' ' + t(kind + 'Title'),
    instructions,
    describe: (text) => text,
    guide(p, hints) {
      drawMap(p, hints);
      if (zone.riding) return t('spiral');
      if (portal.visible) return t('enterExit');
      return zone.hint?.(p) ?? instructions;
    },
    get exitHint() {
      return kind === 'climb' ? t('spiral') : t('enterExit');
    },
    get exitOpen() {
      return portal.visible;
    },
    get finished() {
      return finished;
    },
    get steps() {
      return count;
    },
    get riding() {
      return !!zone.riding;
    },
    get airborne() {
      return !!zone.airborne;
    },
    get checkpoint() {
      return zone.checkpoint;
    },
    solveCheckpoint() {
      if (zone.checkpoint) zone.unlock();
    },
    move(p, delta, jump, dt, hold) {
      if (finished || zone.checkpoint) return false;
      return zone.move(p, delta, jump, dt, hold);
    },
    effects,
    burst,
    advance() {
      if (count >= 10 || zone.checkpoint) return;
      count++;
      if (count === 5) {
        friends.release();
        rescue(animal);
      }
      zone.reached?.(count);
      portal.visible = count === 10;
    },
    follow(pivot, dt) {
      friends.follow(pivot.position, dt);
    },
    recover(p) {
      if (count) p.copy(slots[count - 1]).add(up);
      else p.copy(spawn);
      zone.reset();
      friends.reset(p);
    },
    enterExit(p) {
      if (finished || !portal.visible || p.distanceTo(exitPoint) > 1.65 || zone.riding) return false;
      finished = true;
      return true;
    },
    dispose() {
      root.removeFromParent();
      root.traverse((m) => {
        if (m.isInstancedMesh) m.dispose();
        if (!m.isSprite) m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
      });
      scene.background = oldSky;
      scene.fog = oldFog;
    },
  };
}
