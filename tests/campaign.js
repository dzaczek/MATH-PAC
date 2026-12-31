import { t } from '../i18n.js';
import { islands, routes, butterflies, flat } from '../sky-route.js';
import * as T from 'three';
import { stagePlan, stageCount, modes, defaultMode } from '../stages.js';
import { buildStage } from '../modes.js';
import { landVariant } from '../land-layout.js';
import { checkpointStep } from '../checkpoints.js';
import { createMonsters } from '../monsters.js';
import { riverQuestions } from '../river-logic.js';
import { riverCenter } from '../aare.js';
import { center as danubeCenter } from '../danube.js';
import { createRiver } from '../river.js';
import { createRace, createIce } from '../racer.js';
import { createDive, createClimb, createCastle } from '../exploration.js';

function check(value, context) {
  if (!value) throw Error(context);
}

const opening = [
  'adventure',
  'rail',
  'river',
  'monsters',
  'adventure',
  'orbit',
  'dive',
  'climb',
  'race',
  'castle',
  'rail',
  'ice',
  'mine',
  'cloud',
  'jungle',
  'aare',
  'swiss',
  'hungary',
  'malbork',
  'tiny',
  'mystery',
];

export function verifyCampaign(code) {
  check(stageCount === 500 && new Set(modes).size === 19, 'Campaign size');
  let previous;
  for (let i = 0; i < stageCount; i++) {
    const plan = stagePlan(i);
    const context = code + ' stage ' + (i + 1);
    check(plan.mode === defaultMode(i) && modes.includes(plan.mode) && plan.mode !== previous, context);
    if (i < opening.length) check(plan.mode === opening[i], 'Opening ' + context);
    previous = plan.mode;
    const terrain = i === 0 ? 'sky' : landVariant(i) >= 0 ? 'land' : 'platform';
    for (const mode of modes) {
      const chosen = stagePlan(i, mode);
      const kind = mode === 'adventure' ? terrain : mode;
      check(chosen.kind === kind && chosen.mode === mode && chosen.index === i, context + ' ' + mode);
      check(
        [chosen.name, chosen.description, chosen.markers, chosen.icon, chosen.type, chosen.animal].every(
          (s) => typeof s === 'string' && s.length && !/undefined|\{\d+\}/.test(s),
        ),
        'Missing labels ' + context + ' ' + mode,
      );
      check(
        chosen.objectives.length === 10 && chosen.objectives.every((n, k) => n === i * 10 + k + 1),
        'Objectives ' + context + ' ' + mode,
      );
      if (mode === plan.mode)
        check(chosen.kind === plan.kind && chosen.name === plan.name, 'Manual ' + context);
    }
    const forks = riverQuestions(i, code, () => (i % 2 ? 0 : 0.999));
    check(
      forks.length === 3 &&
        forks.every((q, k) => q.stop === k * 4) &&
        [2, 3, 4].every((n) => forks.some((q) => q.choices.length === n)),
      'Channel count ' + context,
    );
    for (const { a, b, op, answer, choices, story } of forks) {
      const operands = story.match(/\d+/g).map(Number);
      check(
        operands.includes(a) && operands.includes(b) && (op === '+' || op === '-'),
        'River story ' + story,
      );
      check(
        answer === (op === '+' ? a + b : a - b) &&
          choices.includes(answer) &&
          choices.length === new Set(choices).size &&
          [a, b, ...choices].every((n) => Number.isInteger(n) && n >= 0 && n <= 10),
        'River answers ' + story,
      );
    }
  }
}

const dt = 1 / 60;
const stride = 7.5 * dt;

// Exercise the actual default stage selected by the map, including the builder dispatch.
function firstStage(scene, level, team, rescue) {
  const plan = stagePlan(level);
  return buildStage(plan, scene, team, (animal) => {
    check(animal === plan.animal, 'Sky rescue');
    rescue(animal);
  });
}

// Exercise each new course through its public movement and pickup API.
export function verifyNewCourses(scene) {
  [0, 0, 0, 3, 3, 3, 6, 6, 6, 9, 10].forEach((flag, n) =>
    check(checkpointStep(n) === flag, 'Checkpoint ' + n),
  );
  for (const [factory, level, play] of [
    [firstStage, 0, collect],
    [firstStage, 0, assistedSky],
    [firstStage, 0, exploreSky],
    [firstStage, 12, visitMine],
    [firstStage, 13, visitCloud],
    [firstStage, 14, visitJungle],
    [createRiver, 2, paddle],
    [createMonsters, 0, hunt],
    [createMonsters, 3, hunt],
    [createMonsters, 499, hunt],
    [createDive, 6, steerVoyage],
    [firstStage, 5, steerVoyage],
    [firstStage, 15, paddleAare],
    [firstStage, 17, paddleDanube],
    [createClimb, 7, collect],
    [createRace, 8, collect],
    [createCastle, 9, collect],
    [createIce, 11, collect],
  ]) {
    const children = scene.children.length;
    let rescued = 0;
    const c = factory(scene, level, ['🐶'], () => rescued++);
    const cameras = [16 / 9, 320 / 680].map((aspect) => new T.PerspectiveCamera(45, aspect, 0.1, 100));
    const pivot = new T.Group();
    const p = pivot.position.copy(c.spawn);
    let frames = 0;
    function tick(x = 0, z = 0, jump = false, glide = false) {
      c.effects(dt);
      const canCollect = c.move(p, { x, z }, jump, dt, glide);
      c.follow(pivot, dt);
      check(Number.isFinite(p.length()), 'Pose ' + c.name);
      if (c.frameCamera && frames++ % 60 === 0) {
        for (const camera of cameras) {
          c.frameCamera(camera, p, 1);
          const point = p.clone().project(camera);
          check(
            point.toArray().every((n) => Math.abs(n) < 1),
            'Camera ' + c.name + ' ' + point.toArray(),
          );
        }
      }
      return canCollect;
    }
    try {
      check(
        c.name && c.instructions && c.exitHint && c.steps === 0 && !c.enterExit(c.exitPoint),
        'Start ' + c.name,
      );
      const guide = c.describe(c.guide(p, true));
      check(guide && !/undefined|\{\d+\}/.test(guide), 'Missing guide ' + c.name);
      play(c, p, tick, level);
      check(
        c.steps === 10 && c.exitOpen && c.enterExit(p) && c.finished && !c.enterExit(p),
        'Portal ' + c.name,
      );
      check(rescued === 1, 'Rescues ' + c.name + ' ' + rescued);
    } finally {
      c.dispose();
    }
    check(children === scene.children.length, 'Leftover scenery ' + c.name);
  }
}

function steerVoyage(c, p, tick) {
  check(
    c.slots.every((a, i) => a.flying && a.z < (c.slots[i - 1] ?? c.spawn).z),
    '3D gates',
  );
  for (let i = 0; i < 42; i++) tick(stride, -stride);
  check(p.x > 2 && p.y > 2 && p.z < -2, 'Independent axes ' + c.name);
  c.interact(p, false);
  const old = p.z;
  for (let i = 0; i < 35; i++) tick(-stride);
  check(p.z === old, 'Stop engine ' + c.name);
  c.interact(p, true);
  for (let i = 0; i < 22; i++) tick();
  check(p.z > old + 1, 'Reverse ' + c.name);
  c.recover(p);
  for (let i = 0; i < 230; i++) tick(stride, stride);
  check(p.z >= c.slots[0].z + 4.9, 'Missed gate ' + c.name);
  check(c.aiming && c.guide(p).includes('←'), 'Missed gate steering ' + c.name);
  const portrait = new T.PerspectiveCamera(45, 320 / 680, 0.1, 100);
  const desktop = new T.PerspectiveCamera(45, 16 / 9, 0.1, 100);
  c.frameCamera(portrait, p, 1);
  for (const point of [p, c.slots[0]]) {
    const ndc = point.clone().project(portrait);
    check(Math.abs(ndc.x) < 0.85 && Math.abs(ndc.y) < 0.8, 'Missed gate out of view ' + c.name);
  }
  for (const [i, target] of [...c.slots, c.exitPoint].entries()) {
    // Overshoot vertically at the reef's 63 and the rocket's 55.
    if ((c.dive && i === 2) || (c.rocket && i === 4)) {
      const above = c.dive;
      for (let n = 0; n < 340 && !c.aiming; n++) {
        const y = above ? target.y + 3 : -8;
        tick(
          T.MathUtils.clamp(target.x - p.x, -stride, stride),
          T.MathUtils.clamp(p.y - y, -stride, stride),
        );
      }
      check(c.aiming && c.guide(p).includes(above ? '↓' : '↑'), 'Vertical guidance ' + c.name);
      for (const camera of [portrait, desktop]) {
        c.frameCamera(camera, p, 1);
        for (const point of [p, target]) {
          const q = point.clone().project(camera);
          check(Math.abs(q.x) < 0.85 && Math.abs(q.y) < 0.8, 'Vertical gate ' + c.name + ' ' + q.toArray());
        }
      }
    }
    if (i === 10) {
      c.interact(p, false);
      check(c.guide(p) === t('voyageHold'), 'Restart at portal ' + c.name);
      c.interact(p, false);
    }
    for (let n = 0; n < 550 && p.distanceTo(target) > 0.95; n++) {
      const d = new T.Vector3(target.x - p.x, 0, p.y - target.y).clampLength(0, stride);
      tick(d.x, d.z, n === 0, i % 2 === 1);
    }
    check(p.distanceTo(target) < 1.1, 'Gate ' + i + ' ' + c.name + ' ' + p.toArray());
    if (i === 10) break;
    c.advance();
    if (c.checkpoint) c.solveCheckpoint();
    if (i === 6) {
      c.recover(p);
      check(p.equals(target), 'Voyage checkpoint ' + c.name);
    }
  }
}

function paddleDanube(c, p, tick) {
  const start = c.switchLabel;
  check(c.actionLabel && start, 'Kayak controls');
  c.interact(p, true);
  for (let n = 0; n < 40; n++) tick(0, -stride);
  check(p.equals(c.spawn) && c.switchLabel !== start, 'Kayak brake');
  c.interact(p, false);
  for (let n = 0; n < 40; n++) tick();
  check(-p.z > 8, 'Kayak boost');
  const forks = [],
    tasks = [];
  const phone = new T.PerspectiveCamera(45, 320 / 680, 0.1, 100);
  for (const [i, target] of [...c.slots, c.exitPoint].entries()) {
    const across = () => Math.hypot(target.x - p.x, target.z - p.z);
    for (let n = 0; n < 650 && across() > 0.64; n++) {
      const before = -p.z;
      const turn = [2, 5, 8].indexOf(i);
      const force = turn >= 0 && p.z - target.z > 22;
      tick(
        force ? (turn === 1 ? -stride : stride) : T.MathUtils.clamp(target.x - p.x, -stride, stride),
        -stride,
      );
      for (const at of [92, 236, 380]) if (before < at && -p.z >= at) forks.push(p.x - danubeCenter(-p.z));
    }
    check(across() < 0.65, 'Danube buoy ' + i);
    if (i === 10) break;
    c.advance();
    if (c.checkpoint) {
      tasks.push(c.checkpoint);
      const dock = p.clone();
      tick(stride, -stride);
      check(p.equals(dock), 'Drift during kayak puzzle');
      c.solveCheckpoint();
    }
    if (i === 0) {
      c.recover(p);
      tick();
      check(across() < 0.01, 'Danube recovery');
      for (let n = 0; n < 300; n++) tick(stride, -stride);
      c.frameCamera(phone, p, 1);
      check(p.z === c.target.z && c.guide(p).includes('←'), 'Missed Danube buoy');
      for (const point of [p, c.target])
        check(Math.abs(point.clone().project(phone).x) < 0.92, 'Danube bank');
    }
  }
  check(forks.length === 3 && forks[0] > 5 && forks[1] < -5 && forks[2] > 5, 'Danube channels ' + forks);
  check(tasks.join() === 'wings,river', 'Danube arithmetic');
}

function paddleAare(c, p, tick) {
  for (let i = 0; i < 30; i++) tick();
  check(p.equals(c.spawn), 'Aare idle drift');
  let i = 0;
  const forks = [];
  const phone = new T.PerspectiveCamera(45, 320 / 680, 0.1, 100);
  for (const target of [...c.slots, c.exitPoint]) {
    // At the two far banks, keep the full number and raft on a narrow phone.
    if (i === 6 || i === 7) {
      const side = i === 6 ? 1 : -1;
      for (let n = 0; n < 360 && p.z > target.z; n++) tick(side * stride, -stride);
      check(p.z === target.z && c.guide(p).includes(side > 0 ? '←' : '→'), 'Aare missed buoy ' + i);
      c.frameCamera(phone, p, 1);
      for (const point of [p, target])
        check(Math.abs(point.clone().project(phone).x) < 0.72, 'Aare bank ' + i);
    }
    for (let n = 0; n < 700; n++) {
      const across = target.x - p.x;
      const branch = [2, 5, 8].indexOf(i);
      const side = branch === 1 ? -1 : 1;
      const nearFork = branch >= 0 && p.z - target.z > 12;
      const before = p.z;
      tick(nearFork ? side * stride : T.MathUtils.clamp(across, -stride, stride), -stride);
      const middle = target.z + 15;
      if (branch >= 0 && before > middle && p.z <= middle) {
        forks.push(p.x - riverCenter(-p.z));
        c.frameCamera(phone, p, 1);
        check(Math.abs(p.clone().project(phone).x) < 0.8, 'Raft out of view ' + i);
      }
      if (Math.hypot(p.x - target.x, p.z - target.z, p.y - target.y - (i === 10 ? 0 : 0.6)) < 1) break;
    }
    check(Math.hypot(p.x - target.x, p.z - target.z) < 1, 'Aare ' + i + ' ' + p.toArray());
    if (i === 10) break;
    c.advance();
    if (i === 4) c.recover(p);
    i++;
  }
  check(forks.length === 3 && forks[0] > 5 && forks[1] < -5 && forks[2] > 5, 'Aare channels ' + forks);
}

function paddle(c, p, tick, level) {
  let locks = 0;
  for (let i = 0; i < 10; i++) {
    const before = p.clone();
    const moored = () => c.waiting && p.x === before.x && p.z === before.z;
    let sign;
    if (c.question) {
      locks++;
      const { choices, answer, story } = c.question;
      const correct = choices.indexOf(answer);
      sign = c.signs[correct];
      check(c.describe(c.guide()) === story && c.lockNumber === locks, 'Canal voice ' + i);
      check(
        c.signs.length === choices.length && c.signs.every((s, k) => !k || s.x > c.signs[k - 1].x),
        'Canal signs ' + i,
      );
      check(c.waiting && c.steps === i && !c.choose(-1) && !c.choose(choices.length), 'Invalid canal ' + i);
      for (let attempt = 0; attempt < 3; attempt++) {
        const retry = c.choose((correct + 1) % choices.length);
        check(
          retry.endsWith(story) && c.describe(retry) === retry && !tick() && moored(),
          'River retry ' + i,
        );
      }
      check(c.choose(correct) && !c.choose(correct) && !c.waiting, 'Double paddle ' + i);
      if (i === 4) {
        for (let k = 0; k < 30; k++) tick(stride);
        c.recover(p);
        check(moored() && c.steps === i, 'River recovery');
        c.choose(correct);
      }
    } else {
      check(c.riding && !c.waiting && !c.choose(0), 'Open water ' + i);
      if (i === 3) {
        for (let k = 0; k < 30; k++) tick(stride);
        c.recover(p);
        check(c.riding && c.steps === i && p.z === before.z, 'Open water recovery');
      }
    }
    let pickups = 0,
      nearest = Infinity;
    for (let k = 0; k < 480 && c.riding && c.steps === i; k++) {
      if (tick(i % 2 ? stride : -stride)) {
        pickups++;
        c.advance();
        c.advance();
      }
      if (sign) nearest = Math.min(nearest, Math.hypot(p.x - sign.x, p.z - sign.z));
    }
    if (sign) check(nearest < 1.1, 'Wrong canal ' + i);
    for (let k = 0; k < 480 && c.riding && c.steps === i + 1 && c.section === i; k++) {
      check(!tick(i % 2 ? stride : -stride), 'Duplicate river step');
    }
    check(pickups === 1 && c.steps === i + 1 && c.engineValue === level * 10 + i + 1, 'River bank ' + i);
  }
  check(locks === 3 && c.starCount >= 10, 'Three locks with star pickups');
}

// Place the player at the contact point to isolate comparison rules from the
// random wander of each creature. A lost pickup after a rescue may be replayed.
function hunt(c, p, tick, level) {
  const initial = Math.max(1, level * 10);
  function meet(sign) {
    const creature = c.creatures.find((m) => Math.sign(m.value - c.engineValue) === sign);
    check(creature, 'Missing monster ' + sign + ' at step ' + c.steps);
    p.copy(creature.position);
    return tick();
  }
  function eat() {
    const n = c.steps;
    check(
      c.creatures.every((m) => m.value >= 0 && m.value <= 5000),
      'Monster range ' + level,
    );
    check(meet(-1), 'Cannot eat at step ' + n);
    c.advance();
    c.advance();
    check(c.steps === n + 1 && c.engineValue === initial + c.steps, 'Growth ' + n);
  }
  check(!meet(0) && c.steps === 0, 'Equal size');
  check(c.takeMessage().includes(String(initial)) && !c.takeMessage(), 'Missing or repeated equality hint');
  for (let n = 0; n < 5; n++) eat();
  c.recover(p);
  check(c.steps === 3 && c.protected, 'Monster recovery');
  const flag = p.clone();
  for (let k = 0; k < 200; k++) tick();
  eat();
  eat();
  check(
    !meet(1) && c.steps === 3 && c.engineValue === initial + 3 && c.protected && p.distanceTo(flag) < 0.01,
    'Predator rollback',
  );
  check(c.takeMessage().includes(String(initial + 5)) && !c.takeMessage(), 'Predator comparison');
  check(!meet(1) && c.catches === 1 && c.protected && c.steps === 3, 'Spawn protection');
  for (let n = 3; n < 10; n++) eat();
  p.copy(c.exitPoint);
}

function visitMine(c, p, tick) {
  const stops = [];
  function run(x = 0, z = 0) {
    const ready = tick(x, z);
    const target = c.slots[c.steps];
    if (ready && target && p.distanceTo(new T.Vector3().copy(target).setY(target.y + 0.6)) < 1.1)
      c.advance();
    if (c.checkpoint) {
      stops.push(c.checkpoint);
      const before = p.clone();
      tick(stride);
      check(before.equals(p), 'Mine quiz did not stop movement');
      c.solveCheckpoint();
    }
  }
  function walk(x, z) {
    for (let i = 0; i < 200; i++) {
      const delta = new T.Vector3(x - p.x, 0, z - p.z).clampLength(0, stride);
      if (c.riding || delta.length() < 0.05) return;
      run(delta.x, delta.z);
    }
    throw Error('Blocked mine path ' + p.toArray());
  }
  function transport(y) {
    check(c.riding, 'Not aboard ' + p.toArray());
    for (let i = 0; i < 490 && c.riding; i++) run();
    check(!c.riding && Math.abs(p.y - y) < 0.01, 'Mine arrival ' + p.toArray());
  }
  walk(0, -6);
  walk(-10, -6);
  walk(0, -6);
  walk(0, -13);
  walk(8, -13);
  walk(0, -13);
  walk(0, -20);
  transport(2.6);
  walk(0, -27);
  walk(-8, -27);
  walk(0, -27);
  walk(0, -33);
  for (let i = 0; i < 270; i++) run();
  check(c.steps === 5 && c.riding, 'Mine cart pickup');
  c.recover(p);
  transport(2.6);
  walk(0, -74);
  walk(9, -74);
  walk(0, -74);
  walk(0, -81);
  transport(-7.4);
  check(stops.join() === 'ore,lantern', 'Mine puzzles');
  walk(0, -88);
  walk(-7, -88);
  walk(0, -88);
  walk(0, -94);
  for (let i = 0; i < 250; i++) run();
  check(c.steps === 7 && c.riding && p.z === c.slots[7].z, 'Missed river number');
  let reset = false;
  for (let i = 0; i < 1200 && p.distanceTo(c.exitPoint) > 1; i++) {
    const dx = (c.slots[c.steps] ?? c.exitPoint).x - p.x;
    run(T.MathUtils.clamp(dx, -stride, stride));
    if (c.steps === 9 && !reset) {
      c.recover(p);
      reset = true;
    }
  }
  check(reset, 'River recovery');
}

function visitCloud(c, p, tick) {
  for (let i = 0; i < 30; i++) tick();
  check(p.equals(c.spawn), 'Moved before taking off');
  for (let i = 0; i < 150; i++) tick(stride, -stride);
  check(p.z === c.slots[0].z + 5 && p.y > c.spawn.y && p.x > c.spawn.x, 'Flight steering and missed ring');
  c.recover(p);
  c.interact(p, false);
  tick();
  c.interact(p, false);
  const z = p.z;
  for (let i = 0; i < 30; i++) tick(-stride);
  check(z === p.z && p.x < 0, 'Hover control');
  c.interact(p, false);
  for (let i = 0; i < 11; i++) {
    const aim = c.slots[i] ?? c.exitPoint;
    for (let j = 0; j < 320 && p.distanceTo(aim) > 1; j++) {
      const d = new T.Vector3(aim.x - p.x, 0, p.y - aim.y).clampLength(0, stride);
      tick(d.x, d.z, false, i % 2 === 0);
    }
    check(p.distanceTo(aim) <= 1, 'Cloud ring ' + i);
    if (i < 10) c.advance();
  }
}

function visitJungle(c, p, tick) {
  for (let i = 0; i < 80; i++) tick(stride, 0, i === 0);
  check(p.y > 0, 'Tree edge');
  c.recover(p);
  for (let i = 0; i < 80; i++) tick(0, 0, i === 0);
  c.advance();
  for (let i = 0; i < 80; i++) tick(stride, 0, i === 0);
  check(p.x > 8 && c.steps === 1, 'Jungle detour');
  c.recover(p);
  for (let i = 0; i < 1800 && p.distanceTo(c.exitPoint) > 0.9; i++) {
    const ready = tick(0, 0, false, true);
    if (!ready || c.steps === 10) continue;
    const goal = c.slots[c.steps];
    if (Math.hypot(p.x - goal.x, p.z - goal.z, p.y - goal.y - 0.6) < 1.1) c.advance();
  }
}

function exploreSky(c, p, tick, level) {
  const seen = new Set();
  function walk(id) {
    const target = islands[id];
    for (let i = 0; i < 520; i++) {
      const delta = new T.Vector3().subVectors(target, p).setY(0).clampLength(0, stride);
      if (tick(delta.x, delta.z) && flat(target, p) < 0.15 && Math.abs(p.y - target.y - 0.6) < 0.08) return;
    }
    throw Error('Cannot reach sky island ' + id + ' from ' + p.toArray());
  }
  // Take every path out and back, including upstream on both garden slides.
  function visit(id) {
    for (const { to } of islands[id].paths) {
      const edge = [id, to].sort().join('-');
      if (seen.has(edge)) continue;
      seen.add(edge);
      walk(to);
      visit(to);
      walk(id);
    }
  }
  check(!c.actionLabel && !c.actionPrompt, 'Flight unlocked early');
  visit(0);
  check(seen.size === routes.length && c.butterflyCount === butterflies.length, 'Garden coverage');
  walk(10);
  walk(11);
  for (let i = 0; i < 50; i++) tick(0, stride);
  for (let i = 0; i < 80; i++) tick();
  check(flat(p, islands[11]) < 0.1 && c.butterflyCount === 4, 'Garden fall');
  check(c.actionPrompt === 'wings', 'Flight cue after unlocking the wings');
  c.interact(p, false);
  for (let i = 0; i < 90; i++) tick();
  check(c.flying && p.y > 20 && c.actionLabel && !c.actionPrompt, 'Wings');
  for (let i = 0; i < 177; i++) tick(stride);
  c.interact(p, false);
  for (let i = 0; i < 120; i++) tick();
  check(!c.flying && flat(p, islands[17]) < 0.1 && c.switchLabel, 'Flight landing ' + p.toArray());
  c.interact(p, true);
  check(p.equals(c.spawn) && !c.steps && c.butterflyCount === 4, 'Return to numbers');
  collect(c, p, tick, level, true);
}

function assistedSky(c, p, tick, level) {
  check(c.sky && c.name.includes(stagePlan(level).name), 'Sky course and map disagree');
  for (let i = 0; i < 60; i++) tick();
  check(p.equals(c.spawn), 'Moving before input');

  // Hold Up all the way to the portal. No steering, jumping or action button.
  const rides = new Set();
  function forward() {
    const ready = tick(0, -stride);
    if (c.riding) {
      check(!ready, 'Pickup during sky ride');
      rides.add(c.steps);
    }
    return ready;
  }
  collect(c, p, forward, level, true);
  check([...rides].join() === '3,5,8', 'Missing spring, lift or slide');
}

function fallFromIsland(c, p, tick, target) {
  // Walk sideways off the fifth island, then release the keys and wait for rescue.
  for (let f = 0; f < 180 && p.y >= target.y - 0.1; f++) tick(stride);
  check(p.y < target.y - 0.1, 'Sky fall did not start');
  for (let f = 0; f < 240 && p.distanceTo(target) > 0.01; f++) tick();
  check(
    p.distanceTo(target) < 0.01 && c.steps === 5 && !c.riding && !c.airborne,
    'Sky fall recovery ' + p.toArray(),
  );
}

function collect(c, p, tick, level, forwardOnly = false) {
  const name = c.name + ' stage ' + (level + 1) + (forwardOnly ? ' holding Up' : '');
  check(c.slots.length === 10, 'Slots ' + name);
  let gates = 0;
  for (const [i, slot] of [...c.slots, c.exitPoint].entries()) {
    const target = new T.Vector3(slot.x, slot.y + (i === 10 ? 0 : 0.6), slot.z);
    const context = name + ' slot ' + (i + 1);
    if (i === 1 && (c.race || c.ice)) {
      // Deliberately miss one gate. Lateral steering must still work when stopped.
      for (let k = 0; k < 420; k++) tick();
      check(
        Math.abs(p.z - target.z) < 0.01 && p.distanceTo(target) > 1.1 && c.steps === 1,
        'Missed gate ' + context,
      );
    }
    let reached = false;
    for (let f = 0; f < 1200; f++) {
      const d = (c.waypoint ?? target).clone().sub(p);
      if (c.race || c.ice) {
        const error = (slot.lane ?? 0) - c.lane;
        d.set(Math.abs(error) < 0.35 ? 0 : Math.sign(error), 0, 0);
      } else d.y = 0;
      d.clampLength(0, stride);
      const ready = tick(d.x, d.z, false, !!c.climb);
      if (c.checkpoint) {
        gates++;
        const before = p.clone();
        tick(stride);
        check(p.equals(before), 'Puzzle moved player ' + context);
        c.solveCheckpoint();
        check(!c.checkpoint, 'Locked gate ' + context);
      }
      if (i === 10 ? !c.riding && p.distanceTo(target) < 0.85 : ready && p.distanceTo(target) < 1.1) {
        reached = true;
        break;
      }
    }
    check(reached, 'Unreachable ' + context + ' pos ' + p.toArray());
    if (i === 10) break;
    check(!c.enterExit(c.exitPoint) && !c.exitOpen, 'Early portal ' + context);
    c.advance();
    check(c.steps === i + 1, 'Progress ' + context);
    if (forwardOnly) continue;
    if (i === 4 && c.sky) fallFromIsland(c, p, tick, target);
    if (i === 3) {
      p.setScalar(77);
      c.recover(p);
      check(p.distanceTo(target) < 0.01 && c.steps === 4, 'Recovery ' + context);
    }
  }
  if (c.castle) check(gates === 3, 'Castle gates ' + gates);
}
