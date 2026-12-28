import * as T from 'three';
import { t } from './i18n.js';
import { animalTrain, rescueIcon } from './animals.js';
import { gardens, gardenMap } from './sky-gardens.js';
import { islands, routes, flat, ground, medalCount, butterflies } from './sky-route.js';
import { skyIslands } from './sky-art.js';
import { horizon } from './sky-horizon.js';
import { crossings } from './sky-crossings.js';
import { landmarks } from './sky-landmarks.js';
import { reduced } from './camera.js';

const V = T.Vector3;
const { sin, cos } = Math;
const { damp, clamp, smoothstep } = T.MathUtils;
const durations = { spring: 1.04, lift: 3.1, slide: 4.15 };
const guideKeys = [
  'skyStart',
  'skyBridge',
  'skySteps',
  'skySpring',
  'skyBridge',
  'skyLift',
  'skySteps',
  'skyBridge',
  'skySlide',
  'skyBridge',
  'enterExit',
];

export function createSkyCourse(scene, level, team = [], rescue = () => {}) {
  const root = new T.Group();
  scene.add(root);
  const oldFog = scene.fog;
  scene.fog = new T.Fog(0xc3eeff, 37, 118);
  const sky = horizon(root);
  skyIslands(root, islands);
  const garden = gardens(root),
    drawMap = gardenMap();
  const tickBridges = crossings(root, islands, routes);
  const spawn = new V(0, 0.6, 9.3),
    exitPoint = new V(-5, 1.6, -86.5);
  const slots = islands.slice(0, medalCount).map(({ x, y, z }) => new V(x, y, z));
  slots[0].z = 4.7;
  const props = landmarks(root, routes, exitPoint);
  const icon = rescueIcon(level);
  const friends = animalTrain(root, spawn, team, slots[4].clone().add(new V(-3, 0, 1.8)), icon, 1.28);
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.15),
    new T.MeshBasicMaterial({ color: 0xffffff }),
    24,
  );
  for (let i = 0; i < 24; i++)
    sparks.setColorAt(i, new T.Color([0xffea65, 0xff6272, 0xffffff, 0x33eeee][i % 4]));
  sparks.frustumCulled = false;
  root.add(sparks);
  const burstAt = new V(),
    fleck = new T.Object3D();
  let time = 0,
    age = 2,
    count = 0,
    finished = false,
    falling = false,
    vy = 0,
    ride = null,
    elapsed = 0,
    returnTime = 0;
  const boarding = new V();
  let snap = true;
  let landingY = 0;
  let home = islands[0],
    span = null,
    flying = false,
    descending = false;
  const hasWings = () => garden.found.size === butterflies.length;
  const goal = () => slots[count] ?? exitPoint;
  const away = () =>
    home.id >= medalCount ||
    (home.id !== Math.max(0, count - 1) && home.id !== count) ||
    span?.to >= medalCount;
  const nearest = (p) => islands.reduce((a, b) => (flat(a, p) < flat(b, p) ? a : b));
  const landingSpot = (p) => (flying ? (descending ? home : nearest(p)) : null);
  function recover(p) {
    if (!count && !home.id) p.copy(spawn);
    else {
      p.copy(home.id === count - 1 ? slots[home.id] : home);
      p.y += 0.6;
    }
    vy = elapsed = 0;
    ride = span = null;
    falling = flying = descending = false;
    snap = true;
    landingY = home.y;
    props.boat.position.copy(routes[4].start);
    returnTime = 0;
    friends.reset(p);
  }
  function interact(p, back) {
    if (finished || ride || descending || falling) return;
    if (back && (away() || flying)) {
      home = islands[Math.max(0, count - 1)];
      recover(p);
      burst(p);
    } else if (!back && hasWings()) {
      if (flying) {
        home = nearest(p);
        descending = true;
      } else {
        span = null;
        flying = true;
        vy = 0;
      }
    }
  }
  function fly(p, delta, dt) {
    if (descending) {
      const target = new V(home.x, home.y + 0.6, home.z);
      p.lerp(target, 1 - Math.exp(-dt * 5));
      if (p.distanceTo(target) < 0.12) {
        p.copy(target);
        flying = descending = false;
        landingY = home.y;
        burst(p);
      }
    } else {
      p.y = damp(p.y, 23, 3, dt);
      if (p.y > 17) {
        p.x = clamp(p.x + delta.x * 2.35, -31, 31);
        p.z = clamp(p.z + delta.z * 2.35, -87, 11);
      }
    }
    return false;
  }
  function burst(p) {
    burstAt.copy(p);
    age = 0;
  }
  function rideTick(p, dt) {
    elapsed += dt;
    // Cover the last step onto the launch pad instead of teleporting to its centre.
    if (elapsed < 0) {
      const t = smoothstep(elapsed, -0.2, 0);
      p.lerpVectors(boarding, ride.start, t);
      p.y += t * 0.6 + Math.sin(Math.PI * t) * (ride.type === 'spring' ? 0.61 : 0.13);
      return;
    }
    const duration =
      ride.type === 'spring' ? Math.max(durations.spring, ride.length * 0.16) : durations[ride.type];
    const t = clamp(elapsed / duration, 0, 1);
    const u = ride.type === 'spring' ? t : smoothstep(t, 0, 1);
    p.copy(ride.point(u));
    if (ride.type === 'lift') props.boat.position.copy(p);
    p.y += 0.6;
    if (t === 1) {
      if (ride.type === 'lift' && !ride.reverse) returnTime = 2;
      home = islands[ride.to];
      span = null;
      landingY = ride.end.y;
      ride = null;
      falling = false;
      vy = 0;
    }
  }
  function move(p, delta, jump, dt, hold) {
    if (finished) return false;
    if (ride) {
      rideTick(p, dt);
      return false;
    }
    if (flying) return fly(p, delta, dt);
    const next = goal(),
      speed = Math.hypot(delta.x, delta.z);
    const toward = (dir) => (speed ? (delta.x * dir.x + delta.z * dir.z) / speed : 0);
    let dx = delta.x,
      dz = delta.z;
    // The central trail still works with a single key. On a side trail,
    // cardinal keys follow the nearest matching path in either direction.
    const forward =
      dz < 0 &&
      Math.abs(dx) < 1e-6 &&
      !away() &&
      p.z >= next.z - 0.8 &&
      (!span || span.to === count) &&
      (span || home.id === count || flat(p, home) < 3.35);
    let aim;
    if (forward) {
      span = routes[count - 1] ?? null;
      aim = next;
    } else if (speed) {
      if (span && Math.abs(toward(span.dir)) < 0.55) span = null;
      if (!span) {
        let best = 0.82;
        for (const path of home.paths) {
          const dot = toward(path.dir);
          const side = Math.abs((p.x - home.x) * path.dir.z - (p.z - home.z) * path.dir.x);
          if (
            dot > best &&
            side < 3.1 &&
            (p.x - home.x) * path.dir.x + (p.z - home.z) * path.dir.z > -1.65
          ) {
            span = path;
            best = dot;
          }
        }
      }
      if (span) aim = toward(span.dir) > 0 ? islands[span.to] : islands[span.from];
    }
    if (aim) {
      // Centre on the entrance first when approaching a fork from the side.
      const target =
        span && aim !== islands[span.from] && flat(p, home) < home.r - 0.95 && !forward ? span.start : aim;
      const f = Math.min(1, speed / Math.max(0.001, flat(p, target)));
      dx = (target.x - p.x) * f;
      dz = (target.z - p.z) * f;
    }
    if (
      span &&
      durations[span.type] &&
      dx * span.dir.x + dz * span.dir.z > 0 &&
      flat(span.start, p) < 1.55 &&
      Math.abs(p.y - span.start.y) < 2.9
    ) {
      ride = span;
      boarding.copy(p);
      elapsed = -0.2;
      falling = false;
      vy = 0;
      if (ride.type === 'lift') returnTime = 0;
      rideTick(p, dt);
      return false;
    }
    p.x += dx;
    p.z += dz;
    const floor = ground(p);
    if (jump && !falling) {
      vy = 8;
      falling = true;
    }
    vy -= dt * (hold && vy < 0 ? 11 : 22);
    p.y += dt * vy;
    const foot = floor + 0.6;
    if (vy <= 0 && p.y <= foot + 0.055 && p.y >= foot - 0.87) {
      p.y = foot;
      landingY = floor;
      const island = islands.find((a) => flat(p, a) < a.r - 0.45);
      if (island && island !== home) {
        home = island;
        span = null;
      }
      if (span && flat(p, home) < 1.4 && toward(span.dir) < 0) span = null;
      if (garden.collect(p)) burst(p);
      vy = 0;
      falling = false;
    } else falling = true;
    if (p.y < landingY - 3.4) recover(p);
    return !falling;
  }
  function effects(dt) {
    time += dt;
    age += dt;
    props.tick(time);
    sky(reduced ? 0 : dt);
    tickBridges(dt);
    if (returnTime > 0) {
      returnTime = Math.max(0, returnTime - dt);
      props.boat.position.copy(routes[4].end);
      props.boat.position.y += (2 - returnTime) * 7;
      if (!returnTime) props.boat.position.copy(routes[4].start);
    }
    sparks.visible = age < 0.73;
    if (sparks.visible) {
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4;
        fleck.position.copy(burstAt);
        fleck.position.x += cos(a) * age * 2.8;
        fleck.position.z += sin(a) * age * 2.8;
        fleck.position.y += age * (3.3 + (i % 5) - 7.5 * age);
        fleck.rotation.set(a + age * 7, age * 3, i);
        fleck.scale.setScalar(1 - age / 0.73);
        fleck.updateMatrix();
        sparks.setMatrixAt(i, fleck.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
  }
  const focus = spawn.clone();
  let lead = 0,
    tilt = 0,
    oldFar,
    oldFov,
    view;
  function frameCamera(camera, p, dt) {
    if (!view) {
      view = camera;
      oldFar = camera.far;
      oldFov = camera.fov;
    }
    const fov = camera.aspect < 0.86 ? 59 : 50;
    if (camera.far !== 220 || camera.fov !== fov) {
      camera.far = 220;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const align = snap || dt >= 1;
    const s = align ? 1 : 1 - Math.exp(-dt * 12);
    snap = false;
    focus.lerp(p, s);
    const target = goal();
    const explore = away() || flying || ride?.reverse || span?.reverse;
    const offset = explore ? 0 : clamp((target.x - p.x) * 0.33, -2.6, 2.6);
    lead = align ? offset : damp(lead, offset, 5, dt);
    let pitch = count === 3 || count === 5 ? 0.42 : 1;
    if (count === 0) pitch = 0;
    if (count === 8) pitch = 1.92;
    if (explore) pitch = flying ? 1.92 : 1.58;
    tilt = align ? pitch : damp(tilt, pitch, 3, dt);
    const zoom = clamp(0.74 / camera.aspect, 1, 1.61) * (1 + 0.19 * smoothstep(tilt, 0, 1.58));
    // Look down the chute instead of through the crest behind the rider.
    const overhead = smoothstep(tilt, 1, 1.92);
    camera.position.set(
      focus.x + lead * 0.4,
      focus.y + (3.72 + tilt * 2.22 + overhead * 2.8) * zoom,
      focus.z + (7.05 + tilt * 0.48 - overhead * 4.12) * zoom,
    );
    camera.lookAt(focus.x + lead, focus.y + 0.75 - tilt * 0.54, focus.z - 4.1 + overhead * 1.72);
    camera.updateMatrixWorld();
    const leavingLift = returnTime > 0;
    // Send the balloon up and out of view after landing, clear of the next bridge.
    props.boat.visible = home.id === 4 || ride?.type === 'lift' || leavingLift;
    drawMap(p, count, garden.found, landingSpot(p));
  }
  return {
    sky: true,
    spawn,
    slots,
    exitPoint,
    move,
    frameCamera,
    effects,
    burst,
    recover,
    name: '🎈 ' + t('skyTitle'),
    instructions: t('skyIntro'),
    exitHint: t('enterExit'),
    describe: (text) => text,
    interact,
    guide() {
      if (ride || descending) return '';
      if (flying) return t('skyFlying');
      if (hasWings() && away()) return t('skyWings');
      if (home.id >= medalCount && home.paths.some((path) => path.type === 'spring') && !garden.found.size)
        return t('skyFlower');
      if (away()) return t('skyHunt', garden.found.size);
      if (count === 1) return t('skyFork');
      return t(guideKeys[count]);
    },
    get butterflyCount() {
      return garden.found.size;
    },
    get flying() {
      return flying;
    },
    get actionPrompt() {
      return !ride && !descending && hasWings() && !flying ? 'wings' : null;
    },
    get actionLabel() {
      return !ride && !descending && hasWings() ? t(flying ? 'skyLand' : 'skyFly') : '';
    },
    get switchLabel() {
      return !ride && !descending && (away() || flying) ? t('skyReturn') : '';
    },
    get exploring() {
      return away() || flying;
    },
    get steps() {
      return count;
    },
    get waypoint() {
      return goal();
    },
    get airborne() {
      return falling;
    },
    get riding() {
      return !!ride || flying;
    },
    get exitOpen() {
      return count === medalCount;
    },
    get finished() {
      return finished;
    },
    advance() {
      if (count === medalCount) return;
      count++;
      home = islands[count - 1];
      span = null;
      landingY = home.y;
      if (count === 5) {
        friends.release();
        rescue(icon);
      }
      props.gate.visible = count === medalCount;
    },
    follow(pivot, dt) {
      const p = pivot.position;
      garden.tick(time, p, landingSpot(p));
      const floor = ground(p);
      props.shade.visible = Number.isFinite(floor) && !ride && !flying && floor <= p.y;
      if (props.shade.visible) props.shade.position.set(p.x, floor + 0.052, p.z);
      friends.follow(p, dt);
    },
    enterExit(p) {
      if (finished || count !== medalCount || p.distanceTo(exitPoint) > 1.38) return false;
      finished = true;
      return true;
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
      if (view) {
        view.far = oldFar;
        view.fov = oldFov;
        view.updateProjectionMatrix();
      }
    },
  };
}
