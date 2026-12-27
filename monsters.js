import * as T from 'three';
import { checkpointStep } from './checkpoints.js';
import { animalTrain, rescueIcon } from './animals.js';
import { language, t } from './i18n.js';
import { cast, meadow } from './monster-art.js';

const width = 11,
  depth = 11,
  radius = 2.1;
const home = [
  [0, 0],
  [-5, 3],
  [6, 5],
  [-8, -8],
  [3, -7],
  [5, -1],
  [-5, -5],
  [9, 2],
];
const { clamp } = T.MathUtils;
const { sin, cos, hypot } = Math;
const text = {
  goal: [
    'Zjedz potworka z liczbą mniejszą niż {0}.',
    'Eat a monster with a number smaller than {0}.',
    'Friss ein Monster mit einer Zahl kleiner als {0}.',
    'Mange un monstre avec un nombre inférieur à {0}.',
  ],
  equal: [
    'Oboje macie {0}. Odbijacie się!',
    'You both have {0}. Bounce!',
    'Ihr habt beide {0}. Ihr prallt ab!',
    'Vous avez tous les deux {0}. Vous rebondissez !',
  ],
  caught: [
    '{0} to więcej niż {1}. Wracasz do flagi z ochroną.',
    '{0} is greater than {1}. You’re back at the flag with a shield.',
    '{0} ist größer als {1}. Zurück zur Fahne mit Schutzschild.',
    '{0} est plus grand que {1}. Retour au drapeau avec un bouclier.',
  ],
  shield: [
    'Niebieskie pola z tarczą cię chronią.',
    'The blue shield zones keep you safe.',
    'Die blauen Felder mit dem Schild schützen dich.',
    'Les zones bleues avec un bouclier te protègent.',
  ],
  danger: [
    'Uciekaj! {0} to więcej niż {1}.',
    'Run! {0} is greater than {1}.',
    'Lauf! {0} ist größer als {1}.',
    'Fuis ! {0} est plus grand que {1}.',
  ],
  finish: [
    'Brawo! Wejdź do złotego portalu.',
    'Great! Enter the golden portal.',
    'Super! Geh ins goldene Portal.',
    'Bravo ! Entre dans le portail doré.',
  ],
};
function say(key, ...args) {
  return text[key][{ pl: 0, en: 1, de: 2, fr: 3 }[language]].replace(/\{(\d+)\}/g, (_, n) => args[n]);
}
function dist(a, b) {
  return hypot(a.x - b.x, a.z - b.z);
}
function bound(p) {
  p.x = clamp(p.x, -width, width);
  p.z = clamp(p.z, -depth, depth);
}
function separate(p, other, gap) {
  const d = dist(p, other);
  if (d >= gap) return;
  if (!d) {
    p.z += gap;
    return;
  }
  p.x += (p.x - other.x) * (gap / d - 1);
  p.z += (p.z - other.z) * (gap / d - 1);
}

export function createMonsters(scene, level, team = [], rescue = () => {}) {
  const prev = [scene.background, scene.fog];
  scene.background = new T.Color(0x9deaff);
  scene.fog = new T.Fog(0xd0ffff, 35, 81);
  const root = new T.Group();
  scene.add(root);
  const spawn = new T.Vector3(0, 0.8, 5),
    exitPoint = new T.Vector3(0, 1, -10);
  const pools = [spawn, new T.Vector3(-7, 0, -3), new T.Vector3(7, 0, -3)];
  const { gate, flag } = meadow(root, level, width, depth, pools, radius, exitPoint);
  const icon = rescueIcon(level);
  const friends = animalTrain(root, spawn, team, { x: -2, y: 0.2, z: -7.9 }, icon, 1.15);
  const start = Math.max(1, level * 10);
  let steps = 0,
    catches = 0,
    time = 0,
    shield = 3,
    bounce = 0,
    pending = null,
    finished = false,
    rescued = false,
    message = '';
  const player = spawn.clone();
  const amount = () => start + steps;
  const safe = (p) => pools.some((pool) => dist(pool, p) < radius);
  const guarded = () => shield > 0 || safe(player);
  // Numbers persist while a monster is alive. Today's equal becomes edible
  // with the next bite and the nearest larger value becomes the new equal.
  const creatures = home.map(([x, z], i) => ({
    position: new T.Vector3(x, 0.8, z),
    value: Math.max(0, start + [-1, -2, -3, -4, -5, 0, 1, 2][i]),
    chasing: false,
  }));
  const art = cast(root, creatures);
  function snapshot() {
    flag.position.set(player.x - 0.8, 0, player.z - 0.6);
    flag.visible = steps < 10;
    return {
      player: player.clone(),
      roster: creatures.map((m) => ({ position: m.position.clone(), value: m.value })),
    };
  }
  let saved = snapshot();
  function draw(dt = 0) {
    gate.rotation.z = time * 0.7;
    gate.visible = steps === 10;
    art.draw(player, amount(), guarded(), time, dt, steps === 10);
  }
  draw();
  function recover(p) {
    steps = checkpointStep(steps);
    p.copy(saved.player);
    player.copy(p);
    for (const [i, m] of creatures.entries()) {
      m.position.copy(saved.roster[i].position);
      m.value = saved.roster[i].value;
      m.chasing = false;
    }
    shield = 3;
    bounce = 0;
    message = '';
    pending = null;
    friends.reset(p);
    draw();
  }

  let warnAfter = 0;
  function steer(m, i, dt) {
    const kind = Math.sign(m.value - amount());
    const p = m.position;
    const d = dist(p, player);
    const wasChasing = m.chasing;
    m.chasing = kind > 0 && !guarded() && d < (m.chasing ? 6.6 : 5);
    if (m.chasing && !wasChasing && time >= warnAfter) {
      message = say('danger', m.value, amount());
      warnAfter = time + 5;
    }
    const flee = (kind < 0 && d < 4.2) || (kind > 0 && guarded() && d < 3);
    const phase = i * 2.7 + level + time * 0.69;
    let dx = 0.85 * cos(phase),
      dz = 0.82 * sin(phase * 1.3);
    if ((m.chasing || flee) && d > 0.001) {
      const speed = (m.chasing ? 2.2 : -1.6) / d;
      dx = (player.x - p.x) * speed;
      dz = (player.z - p.z) * speed;
    }
    p.x += dt * dx;
    p.z += dt * dz;
    // Leave room between numbers without moving a colliding creature out
    // of reach. Big monsters cannot camp inside the blue sanctuaries.
    if (d > 2) {
      for (const other of creatures) if (m !== other) separate(p, other.position, 3.2);
    }
    if (kind > 0) for (const pool of pools) separate(p, pool, radius + 0.9);
    bound(p);
  }
  function move(p, delta, jump, dt) {
    if (finished) return false;
    time += dt;
    bounce = Math.max(0, bounce - dt);
    shield = Math.max(0, shield - dt);
    p.x += delta.x;
    p.z += delta.z;
    p.y = 0.8 + steps * 0.02;
    bound(p);
    player.copy(p);
    if (steps === 10) return false;
    let nearest = null,
      distance = Infinity;
    for (const [i, m] of creatures.entries()) {
      steer(m, i, dt);
      const d = dist(m.position, p);
      const reach = (m.value > amount() ? 1.46 : 1.26) + steps * 0.022;
      if (d < reach && d < distance && !(m.value > amount() && guarded())) {
        nearest = m;
        distance = d;
      }
    }
    if (!nearest) return false;
    if (nearest.value < amount()) {
      message = '';
      pending = nearest;
      return true;
    }
    if (nearest.value === amount()) {
      if (!bounce) {
        separate(p, nearest.position, 2.2);
        bound(p);
        separate(nearest.position, p, 2.25);
        bound(nearest.position);
        player.copy(p);
        message = say('equal', amount());
        bounce = 0.95;
      }
    } else {
      catches++;
      const reply = say('caught', nearest.value, amount());
      recover(p);
      message = reply;
    }
    return false;
  }
  function advance() {
    if (!pending || steps === 10) return;
    const eaten = pending;
    pending = null;
    steps++;
    // Respawn the new chaser at a distant free edge of the meadow.
    let best = -1;
    for (let i = 0; i < 12; i++) {
      const point = new T.Vector3(10 * cos((i * Math.PI) / 6), 0.8, 10 * sin((i * Math.PI) / 6));
      const clearance = Math.min(
        dist(point, player) * 0.45,
        ...creatures.filter((m) => m !== eaten).map((m) => dist(m.position, point)),
        ...pools.map((pool) => dist(pool, point) - radius),
      );
      if (clearance > best) {
        best = clearance;
        eaten.position.copy(point);
      }
    }
    eaten.value = Math.min(5000, amount() + 2);
    for (const m of creatures) m.chasing = false;
    if (steps === 5 && !rescued) {
      rescued = true;
      friends.release();
      rescue(icon);
    }
    if (steps === checkpointStep(steps)) saved = snapshot();
    draw();
  }
  return {
    monsters: true,
    spawn,
    exitPoint,
    creatures,
    move,
    advance,
    recover,
    name: '👾 ' + t('monstersTitle'),
    instructions: t('monstersIntro') + ' ' + say('shield'),
    exitHint: say('finish'),
    get engineValue() {
      return amount();
    },
    get steps() {
      return steps;
    },
    get catches() {
      return catches;
    },
    get protected() {
      return guarded();
    },
    get target() {
      if (steps === 10) return exitPoint;
      let nearest = null;
      for (const m of creatures)
        if (m.value < amount() && (!nearest || dist(m.position, player) < dist(nearest, player)))
          nearest = m.position;
      return nearest;
    },
    get exitOpen() {
      return steps === 10;
    },
    get finished() {
      return finished;
    },
    enterExit(p) {
      if (finished || steps !== 10 || dist(p, exitPoint) > 1.65) return false;
      finished = true;
      return true;
    },
    guide() {
      if (steps === 10) return say('finish');
      const threat = creatures.find((m) => m.chasing);
      return threat ? say('danger', threat.value, amount()) : say('goal', amount());
    },
    describe(text) {
      return text;
    },
    takeMessage() {
      const reply = message;
      message = '';
      return reply;
    },
    burst(p) {
      art.burst(p);
    },
    effects() {},
    follow(pivot, dt) {
      friends.follow(pivot.position, dt);
      draw(dt);
    },
    dispose() {
      root.removeFromParent();
      root.traverse((m) => {
        if (m.isInstancedMesh) m.dispose();
        if (!m.isSprite) m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
      });
      [scene.background, scene.fog] = prev;
    },
  };
}
