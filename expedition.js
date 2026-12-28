import * as T from 'three';
import { t } from './i18n.js';
import { animalTrain, rescueIcon } from './animals.js';
import { reduced } from './camera.js';

export const V = T.Vector3;
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function group(root, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  node.position.set(x, y, z);
  root.add(node);
  return node;
}

// Static pieces on each moving parent share geometry and a draw call per shape.
export function kit(root, cellSize = 0, shapes = {}) {
  const geometries = {
    ...shapes,
    box: () => new T.BoxGeometry(),
    log: () => new T.CylinderGeometry(0.5, 0.5, 1, 14),
    cone: () => new T.ConeGeometry(0.5, 1, 9),
    rock: () => new T.DodecahedronGeometry(0.5),
    oval: () => new T.SphereGeometry(0.5, 12, 8),
    gem: () => new T.OctahedronGeometry(0.5),
    ring: () => new T.TorusGeometry(0.5, 0.035, 8, 42),
  };
  const sets = new Map();
  function piece(kind, color, x, y, z, w, h = w, d = w, roll = 0, pitch = 0, yaw = 0) {
    const o = new T.Object3D();
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(pitch, yaw, roll, 'YXZ');
    const key = kind + (color > 0xffffff ? '+' : '');
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push([o, color & 0xffffff]);
    return o;
  }
  function beam(a, b, w, color, kind = 'log', depth = w) {
    const axis = b.clone().sub(a),
      m = a.clone().lerp(b, 0.5);
    const o = piece(kind, color, m.x, m.y, m.z, w, axis.length(), depth);
    o.quaternion.setFromUnitVectors(new V(0, 1, 0), axis.normalize());
    return o;
  }
  function bake() {
    for (const [key, batch] of sets) {
      const lit = key.endsWith('+');
      const geometry = geometries[key.replace('+', '')]();
      const material = lit ? new T.MeshBasicMaterial() : new T.MeshStandardMaterial({ roughness: 0.79 });
      // Split only continent-wide batches so the frustum can cull distant stretches of rail and forest.
      const cells = new Map();
      if (cellSize && batch.length > 600) {
        for (const item of batch) {
          const { x, z } = item[0].position;
          const cell = Math.floor(x / cellSize) + ',' + Math.floor(z / cellSize);
          if (!cells.has(cell)) cells.set(cell, []);
          cells.get(cell).push(item);
        }
      } else cells.set(0, batch);
      for (const items of cells.values()) {
        const mesh = new T.InstancedMesh(geometry, material, items.length);
        items.forEach(([o, c], i) => {
          o.updateMatrix();
          mesh.setMatrixAt(i, o.matrix);
          mesh.setColorAt(i, new T.Color(c));
        });
        mesh.receiveShadow = !lit;
        root.add(mesh);
      }
    }
    sets.clear();
  }
  return { piece, beam, bake };
}
export const glow = (color) => color + 0x1000000;

// Each expedition supplies its own movement, camera pose and scenery. The
// pickup order, rescue, exit and lifecycle stay identical across stages.
export function expedition(
  scene,
  index,
  team,
  rescue,
  { kind, spawn, slots, exitPoint, sky, fog, near, far, build },
) {
  const root = group(scene),
    oldFog = scene.fog,
    oldSky = scene.background;
  scene.background = new T.Color(sky);
  scene.fog = new T.Fog(fog, near, far);
  const icon = rescueIcon(index),
    friends = animalTrain(root, spawn, team, slots[4], icon, 1.3);
  const airborne = !!slots[0].flying;
  const portal = group(root, exitPoint.x, exitPoint.y + (airborne ? 0 : 0.6), exitPoint.z);
  const gate = kit(portal);
  gate.piece('ring', glow(0xffcc46), 0, 0, 0, 4.7);
  gate.piece('ring', glow(0x87faff), 0, 0, 0, 4);
  gate.piece('oval', 0x6a38cb, 0, 0, -0.21, 4.1, 4.1, 0.24);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    gate.piece('gem', glow(0xfffbc3), Math.cos(a) * 2.34, Math.sin(a) * 2.34, 0.17, 0.27, 0.39, 0.27, a);
  }
  gate.bake();
  portal.visible = false;
  const pop = group(root),
    spark = kit(pop);
  for (let i = 0; i < 20; i++)
    spark.piece(
      'gem',
      glow([0xffce36, 0x6effdf, 0xffffff][i % 3]),
      Math.sin(i * 2.4),
      (i % 4) * 0.45,
      Math.cos(i * 2.4),
      0.15,
      0.3,
      0.15,
      i,
    );
  spark.bake();
  pop.visible = false;
  let age = 2,
    clock = 0,
    count = 0,
    finished = false,
    view,
    oldFar,
    oldFov,
    snap = true;
  const goal = () => slots[count] ?? exitPoint;
  const state = build({ root, goal, steps: () => count, spawn, slots, exitPoint });
  const focus = spawn.clone();
  return {
    expedition: true,
    kind,
    spawn,
    slots,
    exitPoint,
    name: t(kind + 'Title'),
    instructions: t(kind + 'Intro'),
    rocket: kind === 'orbit',
    dive: kind === 'dive',
    exitHint: t('enterExit'),
    describe: (text) => text,
    guide: (p) =>
      count === 10 && kind !== 'orbit' && kind !== 'dive' && kind !== 'malbork'
        ? t('enterExit')
        : state.guide(p),
    get aiming() {
      return !!state.aiming;
    },
    get target() {
      return state.target?.() ?? goal();
    },
    get steps() {
      return count;
    },
    get checkpoint() {
      return state.checkpoint;
    },
    solveCheckpoint(branch) {
      state.solveCheckpoint?.(branch);
    },
    launch: state.launch,
    get actionPrompt() {
      return state.actionPrompt;
    },
    get actionLabel() {
      return state.actionLabel;
    },
    get switchLabel() {
      return state.switchLabel;
    },
    interact(p, alt) {
      if (!finished && !state.checkpoint && (!alt || state.switchLabel)) state.interact?.(p, alt);
    },
    get riding() {
      return !!state.riding;
    },
    get airborne() {
      return !!state.airborne;
    },
    get finished() {
      return finished;
    },
    get exitOpen() {
      return count === 10;
    },
    move(p, d, jump, dt, hold) {
      if (finished || state.checkpoint) return false;
      return state.move(p, d, jump, dt, hold);
    },
    advance() {
      if (count === 10) return;
      count++;
      if (count === 5) {
        friends.release();
        rescue?.(icon);
      }
      state.advance?.(count);
      portal.visible = count === 10;
    },
    enterExit(p) {
      if (finished || count !== 10 || p.distanceTo(exitPoint) > 1.45) return false;
      finished = true;
      return true;
    },
    recover(p) {
      state.recover(p);
      friends.reset(p);
      snap = true;
    },
    burst(p) {
      pop.position.copy(p);
      age = 0;
    },
    effects(dt) {
      clock += dt;
      age += dt;
      pop.visible = age < 0.52;
      if (pop.visible) {
        pop.scale.setScalar(0.3 + age * 3.3);
        pop.rotation.y = age * 3;
        pop.position.y -= age * dt * 6;
      }
      portal.rotation.z = reduced ? 0 : clock * 0.8;
    },
    follow(pivot, dt) {
      const p = pivot.position;
      state.tick?.(p, reduced ? 0 : clock, dt);
      friends.follow(p, dt);
      // Keep companions out of the chase camera's line of sight.
      if (airborne)
        friends.members.forEach((m, i) => {
          if (!m.visible) return;
          const row = Math.floor(i / 2);
          m.position.set(p.x + (i % 2 ? 1 : -1) * (2.95 + row * 0.88), p.y - 0.56 - row * 0.47, p.z + 0.45);
          m.scale.setScalar(0.81);
        });
    },
    frameCamera(camera, p, dt) {
      if (!view) {
        view = camera;
        oldFar = camera.far;
        oldFov = camera.fov;
      }
      const fov = camera.aspect < 0.87 ? 65 : 53;
      const clip = Math.max(260, far);
      if (camera.far !== clip || camera.fov !== fov) {
        camera.far = clip;
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      // A mid-ride dismount may move the player straight from a viaduct to the lake.
      const relocated = (kind === 'swiss' || kind === 'malbork') && focus.distanceToSquared(p) > 64;
      focus.lerp(p, snap || relocated || dt >= 1 ? 1 : 1 - Math.exp(-dt * 12));
      snap = false;
      state.frame(camera, focus, T.MathUtils.clamp(0.84 / camera.aspect, 1, 1.65));
      camera.updateMatrixWorld();
    },
    dispose() {
      root.removeFromParent();
      const resources = new Set();
      root.traverse((m) => {
        if (m.isInstancedMesh) resources.add(m);
        if (m.geometry && !m.isSprite) resources.add(m.geometry);
        if (m.material) {
          resources.add(m.material);
          if (m.material.map) resources.add(m.material.map);
        }
      });
      for (const r of resources) r.dispose();
      scene.fog = oldFog;
      scene.background = oldSky;
      if (view) {
        view.far = oldFar;
        view.fov = oldFov;
        view.updateProjectionMatrix();
      }
    },
  };
}
