import { ridgeCrags } from './ridge-crags.js';
import { skatingPark } from './ridge-park.js';
import * as T from 'three';
import { t } from './i18n.js';
import { animalTrain, rescueIcon } from './animals.js';
import { blocks } from './blocks.js';
import { railwayLoop } from './railway-loop.js';
import { rocketModel } from './speedways.js';
import { ridgeOrbit } from './ridge-orbit.js';
import { ridgeSky } from './ridge-sky.js';
import { ridgeLandmarks } from './ridge-landmarks.js';
import { ridgeVillage } from './ridge-village.js';
import { ridgeGondola } from './ridge-gondola.js';
import { ridgeRides, snowSurface } from './ridge-valley.js';
import { visibility, ridgeCamera, trailMap, trailLights } from './ridge-view.js';

const V = T.Vector3;
const { sin, cos, hypot, PI } = Math;
const { clamp, damp } = T.MathUtils;
const stations = ['ridgeBase', 'ridgeFort', 'ridgeSpace', 'ridgeLake'];
const route = [
  [0, 36],
  [0, 8],
  [-7.54, 8.65],
  [-48, -4],
  [-29, -24],
  [0, -43],
  [28, -24],
  [48, -4],
  [22, 0],
  [0, 0],
];
const flat = (p, q) => hypot(p.x - q.x, p.z - q.z);

export function createRidge(scene, level, team = [], rescue = () => {}) {
  const root = new T.Group(),
    land = new T.Group(),
    scenery = new T.Group();
  scene.add(root);
  root.add(land);
  land.add(scenery);
  const oldFog = scene.fog,
    oldSky = scene.background;
  scene.background = new T.Color(0x9dcbee);
  scene.fog = new T.Fog(0x9bbbe8, 31, 151);
  const sky = ridgeSky(scene, land);
  const ground = snowSurface(land);
  const point = (x, z) => new V(x, ground(x, z), z);
  const slots = route.map(([x, z]) => point(x, z));
  const spawn = new V(0, 9.6, 43),
    exitPoint = new V(0, 0.6, -9),
    launch = point(6, 42);
  ridgeCrags(scenery, ground);
  const park = skatingPark(land);
  const village = ridgeVillage(scenery, ground);
  const landmarks = ridgeLandmarks(scenery);
  const cable = ridgeGondola(scenery);
  const rides = ridgeRides(scenery, ground);
  const rail = blocks(scenery);
  const train = railwayLoop(scenery, rail.part, 1);
  rail.finish();
  const camera = ridgeCamera(ground);
  const lights = trailLights(root, ground);
  const drawMap = trailMap(ground, train, cable, launch);
  const player = spawn.clone();
  visibility(scenery, player);
  const icon = rescueIcon(level);
  const friends = animalTrain(root, spawn, team, slots[4].clone().add(new V(-3, 0.5, 1.8)), icon, 1.08);
  const hat = new T.Group(),
    portal = new T.Group(),
    craft = new T.Group();
  land.add(portal, hat);
  root.add(craft);
  function mesh(geo, color, x, y, z, parent = land) {
    const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color }));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  for (const [r, h, c] of [
    [2.55, 0.09, 0x263e69],
    [2.28, 0.2, 0xfab433],
    [2.05, 0.24, 0x405e8e],
  ]) {
    mesh(new T.CylinderGeometry(r, r, 0.15, 16), c, launch.x, launch.y + h, launch.z);
  }
  const shade = mesh(new T.CircleGeometry(0.52, 20), 0x293d72, 0, 0, 0);
  shade.rotation.x = -PI / 2;
  shade.material.transparent = true;
  shade.material.opacity = 0.29;
  const marker = mesh(new T.RingGeometry(0.9, 1.08, 36), 0xffcf45, 0, 0, 0);
  marker.rotation.x = -PI / 2;
  marker.visible = false;
  const rocket = rocketModel(craft);
  const orbit = ridgeOrbit(root, mesh, craft, scene);
  function dock() {
    craft.position.copy(launch);
    craft.position.y += 1.02;
    craft.rotation.set(0, 0.38, 0.09);
    marker.visible = false;
  }
  dock();
  visibility(craft, player);
  hat.position.copy(slots[4]);
  hat.position.y += 1.26;
  const rescueRing = mesh(new T.TorusGeometry(1.7, 0.1, 8, 36), 0xffbf22, 0, 0, 0, hat);
  rescueRing.material.emissive.set(0xa65206);
  portal.position.copy(exitPoint);
  portal.position.y += 1.13;
  for (const [r, c] of [
    [1.94, 0x71ffe4],
    [2.27, 0xffcf56],
  ]) {
    const m = mesh(new T.TorusGeometry(r, 0.115, 12, 56), c, 0, 0, 0, portal);
    m.material.emissive.set(c).multiplyScalar(0.57);
  }
  const vortex = mesh(new T.CircleGeometry(1.92, 48), 0x5e26ae, 0, 0, 0, portal);
  vortex.material.side = T.DoubleSide;
  vortex.material.emissive.set(0x6412b6);
  for (let i = 0; i < 30; i++) {
    const r = 0.18 + 0.051 * i;
    mesh(
      new T.OctahedronGeometry(0.06 + 0.002 * i),
      0xfdfafa,
      r * sin(0.46 * i),
      r * cos(0.46 * i),
      0.08,
      portal,
    );
  }
  portal.visible = false;
  let time = 0,
    count = 0,
    puzzle = null,
    finished = false,
    ticket = false,
    flight = false,
    air = false,
    extra = true,
    vy = 0,
    heading = 0,
    hints = true;
  const riding = () => !!(flight || rides.active || train.aboard || cable.active);
  const goal = () => slots[count] ?? exitPoint;
  // Approach through open archways. A straight trail here would lead into a tower.
  const westDoor = point(-48, -14),
    eastDoor = point(48, -17),
    eastStation = point(38, -4);
  function trailGoal(p) {
    if (count === 3 && p.x > -36 && p.z > -8) return cable.stops[1];
    if (count === 4 && p.z > -12.5 && p.x < -42) return westDoor;
    if (count === 7 && p.x < 46 && p.z < -12) return eastDoor;
    if (count === 8 && p.x > 40) return eastStation;
    return goal();
  }
  const pillars = [[0, -50.13, 4.14]];
  for (const s of [-1, 1]) {
    pillars.push([-48 + s * 6.54, 1.25, 2.1], [-48 + s * 7, -9, 2.58]);
    for (const [x, z, r] of [
      [6.4, -10.65, 1.76],
      [8.72, -9.83, 1.7],
      [s < 0 ? 6.14 : 8.27, 0.93, 1.6],
      [6.41, 2.97, 1.67],
    ])
      pillars.push([48 + s * x, z, r]);
  }
  function floorAt(x, z) {
    let h = Math.max(ground(x, z), village.floor(x, z));
    if (hypot(x - launch.x, z - launch.z) < 2.35) h = launch.y + 0.32;
    if (hypot(x + 18, z - 5) < 1.55) h = 0.6;
    if (hypot(x - 48, z + 4) < 6.3) h += 0.14;
    return h;
  }
  const nearRocket = () => flat(player, launch) < 3.15 && Math.abs(player.y - launch.y) < 2.5;
  const canOrbit = () => !orbit.active && (flight || (!riding() && nearRocket()));
  function nearRide() {
    if (flat(player, slots[5]) < 3.6 && player.y > 17) return 'spiral';
    if (flat(player, rides.launch) < 2.2) return 'spring';
    if (flat(player, rides.bottom) < 2.6) return 'lift';
    if (flat(player, slots[0]) < 2.1) return 'sled';
    return '';
  }
  function otherAction() {
    if (orbit.active) return '🌍 ' + t('orbitBack');
    if (flight) return '🪂 ' + t('landHere');
    if (rides.active || cable.active) return '';
    if (train.aboard)
      return train.waiting ? t('getOff') : train.leaving ? t('stayOn') : t('nextStop', train.destination);
    if (nearRocket()) return '🚀 ' + t('takeOff');
    const ride = nearRide();
    if (ride) return t('ridge_' + ride);
    const station = cable.near(player);
    if (station !== -1) return '🚡 ' + t(stations[(station + 1) % 4]);
    return null;
  }
  function action() {
    const other = otherAction();
    if (other !== null) return other;
    const i = train.near(player);
    if (i < 0) return '';
    return train.calling ? '🚂 ' + t('cancelCall') : t(train.waiting && train.stop === i ? 'train' : 'callTrain');
  }
  function interact(p, alt) {
    player.copy(p);
    if (finished || puzzle || rides.active || cable.active) return;
    if (alt) {
      if (train.aboard && train.waiting) train.setTrack(train.gold ? -1 : 1);
      else if (canOrbit()) {
        train.cancel();
        flight = true;
        land.visible = false;
        orbit.start(p);
        friends.reset(p);
      }
      return;
    }
    if (orbit.active) {
      orbit.leave(p);
      land.visible = true;
      friends.reset(p);
      return;
    }
    if (flight) {
      flight = false;
      dock();
      vy = 0;
      air = true;
      return;
    }
    if (!train.aboard) {
      if (nearRocket()) {
        train.cancel();
        flight = true;
        craft.rotation.z = 0;
        return;
      }
      const ride = nearRide();
      if (ride) {
        train.cancel();
        rides.start(ride, p);
        return;
      }
      if (cable.start(p)) {
        train.cancel();
        return;
      }
    }
    train.use(p);
    if (train.aboard && !ticket) puzzle = 'train';
  }
  function move(p, delta, jump, dt, glide = false) {
    if (finished || puzzle) return false;
    const wasAboard = train.aboard;
    train.move(p, dt);
    if (train.aboard || wasAboard) {
      if (train.aboard && !ticket) puzzle = 'train';
      air = false;
      vy = 0;
      return false;
    }
    if (cable.active || rides.active) {
      if (cable.active) cable.move(p, dt);
      else rides.move(p, dt);
      air = false;
      vy = 0;
      extra = true;
      return !riding();
    }
    if (orbit.active) {
      if (orbit.move(p, delta, dt, glide)) lights.burst(p);
      return false;
    }
    const speed = flight ? (glide ? 3.7 : 2.55) : 1;
    let x = clamp(p.x + delta.x * speed, -64.7, 64.7),
      z = clamp(p.z + delta.z * speed, -52.7, 52.7);
    if (!flight) {
      for (const [cx, cz, r] of pillars) {
        const dist = hypot(x - cx, z - cz);
        if (dist >= r) continue;
        const a = Math.atan2(z - cz, x - cx);
        x = cx + cos(a) * r;
        z = cz + sin(a) * r;
      }
      // Roof edges stop walkers but accept a player jumping or gliding down from above.
      const limit = Math.max(p.y - 0.04, floorAt(p.x, p.z) + 0.6);
      if (village.floor(x, p.z) > limit) x = p.x;
      if (village.floor(x, z) > limit) z = p.z;
    }
    const floor = floorAt(x, z);
    if (flight) {
      p.set(x, Math.max(floor + 1.6, damp(p.y, Math.max(31, floor + 14), 3.7, dt)), z);
      if (delta.x || delta.z) craft.rotation.y = -Math.atan2(delta.z, delta.x);
      craft.position.copy(p);
      craft.position.y -= 1;
      marker.position.set(x, floor + 0.14, z);
      marker.visible = true;
      return false;
    }
    if (count === 1 && Math.abs(x) < 1.9 && p.z >= 34.6 && z < 34.6 && p.y < 11) {
      rides.start('sled', p);
      return false;
    }
    if (jump && (!air || extra)) {
      extra = !air;
      air = true;
      vy = 10.6;
    }
    if (!air && p.y > floor + 1.23) {
      air = true;
      extra = true;
      vy = 0;
    }
    p.x = x;
    p.z = z;
    if (air) {
      vy -= 22 * dt;
      if (glide) vy = Math.max(-4.3, vy);
      p.y += vy * dt;
    }
    if (!air || p.y <= floor + 0.6) {
      p.y = floor + 0.6;
      air = false;
      extra = true;
      vy = 0;
    }
    if (park.play(p, lights.burst) && !air) {
      air = true;
      extra = true;
      vy = 8.8;
      lights.burst(p);
    }
    return true;
  }
  function recover(p) {
    train.cancel();
    cable.cancel();
    rides.cancel();
    if (orbit.active) orbit.leave(p);
    flight = air = false;
    extra = true;
    vy = 0;
    land.visible = true;
    dock();
    p.copy(count ? slots[count - 1] : spawn);
    if (count) p.y += 0.6;
    player.copy(p);
    friends.reset(p);
  }
  function guide(p, enabled) {
    hints = enabled;
    drawMap(p, goal(), enabled, orbit.active ? 0 : heading, orbit.active);
    if (orbit.active) return orbit.guide(enabled);
    if (flight) return t('landControls');
    if (train.aboard) return (train.gold ? '🟡 ' : '🔵 ') + t('towards', train.destination);
    if (train.calling) return t('trainRiding');
    if (cable.active) return '🚡 ' + t(stations[cable.destination]);
    if (rides.active) return '';
    if (nearRocket()) return t('ridgeFly');
    if (count === 1 && p.z < 32 && !riding()) return t('nextNum', 42);
    if (count === 10) return t('enterExit');
    if (count === 9 && p.x > 3 && p.x < 24 && Math.abs(p.z) < 6)
      return '❄️ ' + park.collected + ' / 3  ·  ' + t('icePark');
    return t(
      [
        'iceLaunch',
        'iceSlide',
        'iceCabin',
        'iceWest',
        'icePet',
        'icePeak',
        'iceSpiral',
        'iceEast',
        'iceStation',
        'iceFinish',
      ][count],
    );
  }
  return {
    ridge: true,
    openLand: true,
    spawn,
    slots,
    exitPoint,
    name: t('world4'),
    instructions: t('iceIntro5'),
    exitHint: t('enterExit'),
    describe: (text) => text,
    guide,
    interact,
    recover,
    burst: lights.burst,
    move(p, ...args) {
      const collect = move(p, ...args);
      player.copy(p);
      return collect;
    },
    effects(dt) {
      time += dt;
      rocket.tick(dt, flight ? 1 : 0);
      if (orbit.active) orbit.effects(time);
      else {
        park.tick(time);
        sky(time, player);
        landmarks(time, player);
        village(time, player);
        cable.tick(time, player);
        hat.rotation.y = time * 1.35;
        portal.rotation.z = time * 0.8;
      }
      lights.update(
        player,
        trailGoal(player),
        time,
        dt,
        !riding() && hints && (count !== 1 || player.z < 32),
      );
    },
    follow(pivot, dt) {
      const p = pivot.position;
      shade.visible = !riding();
      shade.position.set(p.x, floorAt(p.x, p.z) + 0.058, p.z);
      friends.follow(p, dt);
    },
    ridgeView(view, p, dt, yaw, pitch, scale, angle) {
      heading = angle;
      camera.move(view, p, dt, yaw, pitch, scale, flight, rides.active, cable.active || train.aboard);
    },
    get steps() {
      return count;
    },
    get airborne() {
      return !riding() && air;
    },
    get riding() {
      return riding();
    },
    get orbitView() {
      return orbit.active ? orbit : null;
    },
    get localFlight() {
      return flight;
    },
    get actionPrompt() {
      return !train.calling && otherAction() === null && train.near(player) >= 0 ? 'train' : null;
    },
    get actionLabel() {
      return action();
    },
    get switchLabel() {
      if (canOrbit()) return '🪐 ' + t('orbitTrip');
      return train.aboard && train.waiting
        ? train.gold
          ? '🔵 ' + t('blueRail')
          : '🟡 ' + t('goldRail')
        : '';
    },
    get checkpoint() {
      return puzzle;
    },
    solveCheckpoint(sign) {
      if (puzzle === 'train') {
        ticket = true;
        train.setTrack(sign);
      }
      if (puzzle === 'frost') {
        hat.visible = false;
        friends.release();
        rescue(icon);
      }
      puzzle = null;
    },
    advance() {
      if (count === 10) return;
      count++;
      if (count === 5) puzzle = 'frost';
      portal.visible = count === 10;
    },
    get exitOpen() {
      return count === 10;
    },
    get finished() {
      return finished;
    },
    enterExit(p) {
      if (finished || count !== 10 || riding() || p.distanceTo(exitPoint) > 1.65) return false;
      finished = true;
      return true;
    },
    dispose() {
      root.removeFromParent();
      camera.dispose();
      const resources = new Set();
      root.traverse((m) => {
        if (m.isInstancedMesh) resources.add(m);
        if (m.geometry && !m.isSprite) resources.add(m.geometry);
        for (const mat of [m.material].flat())
          if (mat) {
            resources.add(mat);
            if (mat.map) resources.add(mat.map);
          }
      });
      for (const r of resources) r.dispose();
      scene.fog = oldFog;
      scene.background = oldSky;
    },
  };
}
