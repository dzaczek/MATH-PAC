import * as T from 'three';
import { t } from './i18n.js';
import { animalTrain, rescueIcon } from './animals.js';
import { raceway, vehicle } from './racer-art.js';

const { sin, cos, PI, atan } = Math;
const { clamp, damp, smoothstep } = T.MathUtils;
const V = T.Vector3;
const end = 277;
const seat = 1.16;

// Distance along the course and lateral steering are independent. Changing a bend
// never changes which lane the child picked or the height of a number.
function layout(level, ice) {
  const phase = level * 0.87;
  const launches = ice ? [35, 87, 137, 187, 237] : [61, 137, 211];
  function center(s) {
    return (ice ? 6 : 5) * (sin(s * 0.052 + phase) - sin(phase)) + 1.63 * sin(s * 0.094);
  }
  function height(s) {
    let h = ice ? -0.156 * s + 1.86 * sin(0.057 * s) : 0.8 * sin(0.071 * s);
    for (const d of launches) {
      if (Math.abs(d - s) < 6) h += (ice ? 1.13 : 0.77) * (1 + cos(((s - d) * PI) / 6)) * 0.5;
    }
    return h;
  }
  const route = ice ? [0, 1, -1, 0, 1, 0, -1, 1, -1, 0] : [0, -1, 1, 0, -1, 0, 1, -1, 0, 1];
  const gates = route.map((column, i) => {
    const lane = column * 3.47 * (level % 2 ? 1 : -1);
    const d = 24 + 25 * i;
    const slot = new V(center(d) + lane, height(d) + seat - 0.6, -d);
    slot.lane = lane;
    return slot;
  });
  return { center, height, gates, end, launches };
}

function finishGate(root, point) {
  const gate = new T.Group();
  root.add(gate);
  gate.position.copy(point);
  gate.visible = false;
  for (const [radius, color] of [
    [2.28, 0xffbd30],
    [1.99, 0xfff0a3],
  ]) {
    gate.add(new T.Mesh(new T.TorusGeometry(radius, 0.15, 9, 48), new T.MeshBasicMaterial({ color })));
  }
  gate.add(new T.Mesh(new T.CircleGeometry(1.95, 48), new T.MeshBasicMaterial({ color: 0x602cbc })));
  for (let i = 0; i < 18; i++) {
    const star = new T.Mesh(new T.OctahedronGeometry(0.12), new T.MeshBasicMaterial({ color: 0xffe662 }));
    gate.add(star);
    star.position.set((0.25 + 0.08 * i) * cos(0.78 * i), (0.25 + 0.08 * i) * sin(0.78 * i), 0.08);
  }
  return gate;
}

function create(scene, level, team, rescue, ice) {
  const group = new T.Group();
  scene.add(group);
  const oldBackground = scene.background,
    oldFog = scene.fog;
  scene.background = new T.Color(ice ? 0xb7e6ff : 0x7dd5ff);
  scene.fog = new T.Fog(scene.background, 31, 74);
  const track = layout(level, ice);
  const { center, height, gates: slots, launches } = track;
  const showBanners = raceway(group, track, ice);
  const spawn = new V(0, seat, 0);
  const exitPoint = new V(center(end), height(end) + seat, -end);
  const portal = finishGate(group, exitPoint);
  const { rig, tires } = vehicle(group, ice);
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({ color: 0x102445, transparent: true, opacity: 0.36, depthWrite: false }),
  );
  shadow.rotation.order = 'YXZ';
  shadow.scale.set(1.06, 1.51, 1);
  group.add(shadow);
  const icon = rescueIcon(level);
  const pet = slots[4];
  const friends = animalTrain(
    group,
    spawn,
    team,
    { x: pet.x - 2, y: pet.y + 1.8, z: pet.z + 1.9 },
    icon,
    1.06,
  );
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.157),
    new T.MeshBasicMaterial({ color: ice ? 0xbafffb : 0xffe263 }),
    22,
  );
  sparks.visible = false;
  sparks.frustumCulled = false;
  group.add(sparks);
  const origin = new V(),
    matrix = new T.Matrix4();
  let age = 1,
    steps = 0,
    finished = false;
  let lane = 0,
    steer = 0,
    speed = 0,
    lift = 0,
    vertical = 0,
    s = 0,
    boost = 0;
  function burst(p) {
    origin.copy(p);
    age = 0;
  }
  function effects(dt) {
    portal.rotation.z -= dt * 1.7;
    age += dt;
    sparks.visible = age < 0.57;
    if (sparks.visible) {
      for (let i = 0; i < sparks.count; i++) {
        const a = i * 2.39,
          r = age * (3 + (i % 4)),
          scale = 1 - age / 0.57;
        matrix
          .makeScale(scale, scale, scale)
          .setPosition(
            origin.x + r * cos(a),
            origin.y + age * (4 + (i % 6) - 11 * age),
            origin.z + r * sin(a),
          );
        sparks.setMatrixAt(i, matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
  }
  function pose(p) {
    showBanners(s);
    p.set(center(s) + lane, height(s) + seat + lift, -s);
    const yaw = -atan((center(s + 1) - center(s - 1)) * 0.5 + steer * 0.052);
    const pitch = atan((height(s + 1) - height(s - 1)) * 0.5);
    rig.position.copy(p);
    rig.position.y -= seat;
    rig.rotation.set(lift > 0 ? vertical * 0.04 : pitch, yaw, -steer * (ice ? 0.025 : 0.011), 'YXZ');
    shadow.position.set(p.x, height(s) + 0.087, p.z);
    shadow.rotation.set(pitch - PI / 2, yaw, 0, 'YXZ');
    shadow.material.opacity = 0.33 - 0.07 * lift;
    for (const wheel of tires) wheel.rotation.x = -s / 0.35;
  }
  function recover(p) {
    const prev = slots[steps - 1];
    lane = prev?.lane ?? 0;
    s = prev ? -prev.z : 0;
    speed = lift = vertical = steer = boost = 0;
    pose(p);
    friends.reset(p);
  }
  pose(spawn);
  function move(p, delta, jump, dt) {
    if (finished || dt <= 0) return false;
    const steerInput = Math.sign(delta.x || 0);
    steer = damp(steer, steerInput * (ice ? 8.6 : 8), ice ? 7 : 17, dt);
    lane = clamp(lane + dt * steer, -5.22, 5.22);
    const target = slots[steps] ?? exitPoint;
    const remaining = -target.z - s;
    const misaligned = Math.abs(lane - (target.lane ?? 0)) > 1;
    const pace = (ice ? 10 : 9) + (boost > 0 ? 4 : 0);
    const desired = delta.z > 0 ? 3.7 : delta.z < 0 ? pace + 4 : pace;
    // At a missed gate brake in place. Lateral input still works at zero speed.
    speed = damp(speed, misaligned ? desired * (0.3 + 0.7 * smoothstep(remaining, 0, 6)) : desired, 5, dt);
    const prior = s;
    s = Math.min(-target.z, s + speed * dt);
    boost = Math.max(0, boost - dt);
    const launched = launches.some((d) => prior < d && s >= d);
    if (launched) boost = 0.84;
    if (lift === 0 && (jump || launched)) vertical = launched ? 6.6 : 5.7;
    vertical -= dt * 15;
    lift = Math.max(0, lift + dt * vertical);
    if (!lift) vertical = 0;
    pose(p);
    return true;
  }
  const instructions = t(ice ? 'iceIntro' : 'raceIntro');
  const exitHint = t('enterExit');
  return {
    race: !ice,
    ice,
    slots,
    exitPoint,
    spawn,
    name: (ice ? '🛷 ' : '🏎️ ') + t(ice ? 'iceTitle' : 'raceTitle'),
    instructions,
    exitHint,
    move,
    burst,
    effects,
    recover,
    get steps() {
      return steps;
    },
    get lane() {
      return lane;
    },
    get airborne() {
      return lift > 0;
    },
    get finished() {
      return finished;
    },
    get exitOpen() {
      return portal.visible;
    },
    advance() {
      if (steps >= 10) return;
      steps++;
      if (steps === 5) {
        friends.release();
        rescue(icon);
      }
      portal.visible = steps === 10;
    },
    enterExit(p) {
      if (finished || !portal.visible || p.distanceTo(exitPoint) > 1.52) return false;
      finished = true;
      return true;
    },
    guide() {
      const target = slots[steps];
      if (!target) return exitHint;
      if (-target.z - s < 3 && Math.abs(target.lane - lane) > 0.94)
        return (target.lane < lane ? '← ' : '→ ') + t('nextNum', level * 10 + steps + 1);
      return steps === 0 ? instructions : '';
    },
    describe: (text) => text,
    follow(pivot, dt) {
      friends.follow(pivot.position, dt);
    },
    frameCamera(camera, p) {
      const zoom = clamp(1.15 / camera.aspect, 1.12, 2.4);
      const bend = (center(s + 9) - center(s - 4)) / 13;
      const focus = center(s) + (lane * 0.51) / zoom;
      camera.position.set(
        focus - bend * 8.8 * zoom,
        (height(s - 3) + height(s + 3) + height(s)) / 3 + 8.15 * zoom + lift * 0.22,
        p.z + 9.2 * zoom,
      );
      camera.lookAt(focus + bend * 4.5, (height(s + 1) + height(s + 8)) / 2 + 0.92, p.z - 4.5);
      camera.updateMatrixWorld();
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

export function createRace(scene, level, team = [], rescue = () => {}) {
  return create(scene, level, team, rescue, false);
}
export function createIce(scene, level, team = [], rescue = () => {}) {
  return create(scene, level, team, rescue, true);
}
