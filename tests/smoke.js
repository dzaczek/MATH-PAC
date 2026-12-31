import { verifyMystery } from './mystery.js';
import { verifyTiny } from './tiny.js';
import { verifyMalbork } from './malbork.js';
import { verifySwiss } from './swiss.js';
import { verifyRidge } from './ridge.js';
import { makeSwitches } from '../rail-logic.js';
import { createExpress } from '../express.js';
import { stagePlan } from '../stages.js';
import { verifyCampaign, verifyNewCourses } from './campaign.js';
import { createLandCourse } from '../open-land.js';
import { landVariant } from '../land-layout.js';
import { createRocketCourse } from '../rocket-course.js';
import { animalTrain, animalIcons, rescueIcon } from '../animals.js';
import * as T from 'three';
import { layout } from '../worlds.js';
import { language, locales, localize, t } from '../i18n.js';
import { task, journeyTask, lesson, profile } from '../lessons.js';
import { createCourse } from '../course.js';
const result = document.getElementById('result');

async function verifyCountingPictures() {
  const html = await (await fetch('../index.html')).text();
  const panel = new DOMParser().parseFromString(html, 'text/html').getElementById('lesson');
  const saved = { mute: profile.mute, countingPictures: profile.countingPictures };
  document.body.append(panel);
  try {
    profile.mute = true;
    // Only try wrong answers so testing never writes to the player's profile.
    for (const show of [true, false]) {
      profile.countingPictures = show;
      for (const kind of ['tunnel', 'grove']) {
        const q = journeyTask(0, kind);
        lesson(0, () => {}, kind);
        const row = panel.querySelector('#illustration');
        const count = q.a + (q.plus ? q.b : 0);
        if (row.hidden === show || row.childElementCount !== (show ? count : 0))
          throw Error('Counting pictures ' + kind);
        const wrong = [...panel.querySelectorAll('#answers button')].find(
          (button) => Number(button.textContent) !== q.correct,
        );
        wrong.click();
        wrong.click();
        const clue = panel.querySelector('#clue-text').textContent;
        if (show !== (clue === t(q.plus ? 'countAll' : 'countLeft')))
          throw Error('Counting instructions ' + kind);
        if (!show && (panel.querySelector('#answers .clue') || !clue.includes(q.clue)))
          throw Error('Unexpected answer hint ' + kind);
      }
    }
  } finally {
    panel.remove();
    Object.assign(profile, saved);
  }
}

try {
  await verifyCountingPictures();
  const scene = new T.Scene();
  verifySwiss(scene);
  verifyMalbork(scene);
  verifyTiny(scene);
  verifyMystery(scene);
  const savedLanguage = language;
  function verifyStory(q) {
    if (q.goal) return;
    const result = q.plus ? q.a + q.b : q.a - q.b;
    if (
      !q.clue ||
      !q.art ||
      q.correct !== result ||
      result < 0 ||
      result > 10 ||
      !q.question.includes(String(q.a)) ||
      !q.question.includes(String(q.b)) ||
      !q.choices.includes(result)
    )
      throw Error('Story ' + q.question);
  }
  for (const code of Object.keys(locales)) {
    localize(code, false);
    const dir = ['ar', 'ur'].includes(code) ? 'rtl' : 'ltr';
    if (document.documentElement.dir !== dir || document.documentElement.lang !== code)
      throw Error('Language direction ' + code);
    verifyCampaign(code);
    verifyNewCourses(scene);
    verifyRidge(scene);
    for (let i = 0; i < 500; i++) {
      for (const gate of ['lock', 'treasure', 'torch', 'ore', 'lantern', 'book', 'roomStars']) verifyStory(journeyTask(i, gate));
      const q = task(i);
      verifyStory(q);
      if (!q.question || /undefined|\{\d+\}/.test(q.question + ' ' + (q.clue || '')))
        throw Error(code + ' ' + i);
    }
    for (const kind of [
      'river',
      'grove',
      'crane',
      'tunnel',
      'chute',
      'mail',
      'fan',
      'flight',
      'loops',
      'frost',
      'train',
      'wings',
    ]) {
      const q = journeyTask(0, kind);
      verifyStory(q);
      if (/undefined|\{\d+\}/.test(q.question + q.clue + t(kind))) throw Error(code + ' ' + kind);
    }
    for (let i = 0; i < 11; i++) {
      const course = createCourse(scene, i);
      if (course.name !== t('world' + i) || !course.instructions || !course.exitHint || !t('success' + i))
        throw Error(code + ' ' + i);
      course.dispose();
    }
  }
  localize(savedLanguage, false);

  let totalStops = 0;
  for (let l = 0; l < 500; l++) {
    if (l % 25 === 0) {
      result.textContent = 'Sprawdzam etap ' + (l + 1);
      await new Promise((r) => setTimeout(r, 0));
    }
    for (const assist of [true, false]) {
      const q = task(l, assist);
      const valid = q.goal
        ? q.choices.every((v) => q.choices.includes(q.goal - v) && q.goal !== 2 * v)
        : q.choices.includes(q.correct) && /^\d+ [+−] \d+ = \?$/.test(q.visual);
      if (!valid) throw Error('Zadanie ' + (l + 1));
    }
    const c = createCourse(scene, l);
    const { nodes, theme, journeys } = layout(l);
    let stops = 0;
    const path = theme === 5 ? [0, 1, 2, 3, 4, 5, 6, 11, 7, 8, 9] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const vessel = scene.getObjectByName('ferry');
    let p = c.spawn.clone();
    p.z = nodes[0].z;
    for (let i = 1; i < path.length; i++) {
      const a = nodes[path[i - 1]],
        b = nodes[path[i]];
      const span = journeys.find((s) => s.a === a && s.b === b);
      const diff = b.y - a.y;
      const horizontal = Math.hypot(a.x - b.x, a.z - b.z);

      let jumped = false,
        success = false;
      for (let k = 0; k < (span ? 1800 : 790); k++) {
        const d = Math.hypot(b.x - p.x, b.z - p.z);
        const progress = horizontal - d;
        const ferry = (theme === 5 && a.i === 3) || (theme === 6 && a.i === 0);
        const jump = !jumped && !ferry && !span && diff <= 1.8 && diff > -2.5 && progress >= 1.35;
        jumped ||= jump;
        let step = d < 0.33 ? 0 : 0.125;
        if (ferry) {
          const center = Math.abs(vessel.position.x - a.x);
          const half = vessel.geometry.parameters.width / 2;
          const nearGap = center - half - a.w / 2;
          const farGap = horizontal - center - half - b.w / 2;
          if (Math.min(nearGap, farGap) < 0) throw Error('Pomost w platformie ' + (l + 1));
          // Walk to the centre, ride without jumping, then walk ashore.
          if (progress < a.w / 2 - 0.5 || (nearGap < 0.06 && progress < center)) step = 0.125;
          else if (farGap >= 0.06 && d > b.w / 2) step = 0;
        }
        const v = { x: (step * (b.x - p.x)) / (d || 1), z: (step * (b.z - p.z)) / (d || 1) };
        if (span?.kind === 'grove' && d > 2) {
          const f = T.MathUtils.clamp((progress - 3) / (horizontal - 6), 0, 1);
          const offset = (l % 2 ? 1 : -1) * 3.1 * Math.sin(Math.PI * f) ** 0.7;
          if (a.x === b.x) v.x = T.MathUtils.clamp(a.x + offset - p.x, -0.125, 0.125);
          else v.z = T.MathUtils.clamp(a.z + offset - p.z, -0.125, 0.125);
        }
        c.effects(1 / 60);
        const landed = c.move(p, v, jump, 1 / 60);
        if (c.checkpoint) {
          if (c.checkpoint !== span?.kind) throw Error('checkpoint ' + l);
          const q = journeyTask(l, c.checkpoint);
          verifyStory(q);
          if (!q.choices.includes(q.correct)) throw Error('puzzle');
          const pause = p.clone();
          c.move(p, v, false, 1 / 60);
          if (!pause.equals(p)) throw Error('pause');
          c.solveCheckpoint();
          stops++;
        }
        if (d < 0.6 && landed && Math.abs(p.y - b.y - 0.6) < 0.01) {
          success = true;
          break;
        }
      }
      if (!success)
        throw Error(
          'Etap ' + (l + 1) + ' przejście ' + a.i + ' → ' + b.i + ' ' + p.toArray() + ' ' + span?.kind,
        );
    }
    totalStops += stops;
    if (stops !== journeys.length) throw Error('Pominięta zagadka ' + (l + 1));
    for (let i = 0; i < 9; i++) c.advance();
    if (c.exitOpen || c.enterExit(p)) throw Error('Przedwczesne otwarcie ' + (l + 1));
    c.advance();
    for (let i = 0; i < 4; i++) {
      c.view(p, (i * Math.PI) / 2);
      if (!c.guide(p, true) || c.exitHint.includes('undefined')) throw Error('Camera ' + l);
    }
    if (!c.exitOpen || c.enterExit(p)) throw Error('Błąd otwierania ' + (l + 1));
    let entered = false;
    for (let i = 0; i < 200; i++) {
      const delta = c.exitPoint.clone().sub(p).normalize().multiplyScalar(0.125);
      c.effects(1 / 60);
      c.move(p, delta, false, 1 / 60);
      if (c.enterExit(p)) {
        entered = true;
        break;
      }
    }
    if (!entered || c.enterExit(p)) throw Error('Portal ' + (l + 1));
    c.dispose();
  }

  for (let l = 0; l < 6; l++) {
    const c = createCourse(scene, l);
    const p = c.spawn.clone();
    for (let i = 0; i < 140; i++)
      c.move(p, { x: l === 5 && i < 48 ? -0.125 : 0, z: l !== 5 && i < 48 ? 0.125 : 0 }, false, 1 / 60);
    if (p.y !== c.spawn.y || p.distanceTo(c.spawn) > 3.5) throw Error('fall ' + l);
    c.dispose();
  }

  // The ice world's first lift must reach the next ledge before the player steps off.
  {
    const c = createCourse(scene, 4);
    const [a, b] = layout(4).nodes;
    const lift = scene.getObjectByName('lift-0-1');
    const p = c.spawn.clone();
    p.z = a.z;
    let docked = false;
    for (let frame = 0; frame < 140; frame++) {
      c.effects(1 / 60);
      c.move(p, { x: 0.125, z: 0 }, false, 1 / 60);
      lift.updateWorldMatrix(true, false);
      const bounds = new T.Box3().setFromObject(lift);
      if (bounds.max.x >= b.x - b.w / 2 && bounds.min.y <= b.y + 0.001 && bounds.max.y >= b.y) {
        docked = true;
        break;
      }
      if (p.x > bounds.max.x) throw Error('Zejście z windy nad przepaścią');
    }
    if (!docked) throw Error('Przerwa między windą a podestem');
    c.dispose();
  }

  // Hold a barrier in the centre of its lane to test solid contact and jump clearance.
  {
    const c = createCourse(scene, 0);
    const { a } = layout(0).journeys[0];
    const edge = a.x + a.w / 2;
    const p = new T.Vector3(edge + 2, a.y + 0.6, a.z);
    const walk = { x: 0.125, z: 0 };
    for (let i = 0; i < 30; i++) c.move(p, walk, false, 1 / 60);
    if (p.x >= edge + 4.2) throw Error('Barrier collision');
    for (let i = 0; i < 25; i++) c.move(p, walk, i === 0, 1 / 60);
    if (p.x <= edge + 5) throw Error('Barrier jump');
    c.dispose();
  }

  // The chosen switch must take the locomotive to the matching side of the junction.
  for (const branch of [-1, 1]) {
    const c = createCourse(scene, 10);
    const { a, b, kind } = layout(10).journeys[0];
    const dir = new T.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
    const side = dir.clone().cross(new T.Vector3(0, 1, 0));
    const origin = new T.Vector3(a.x, a.y + 0.6, a.z);
    const p = origin.clone();
    let max = 0;
    for (let i = 0; i < 1800; i++) {
      c.effects(1 / 60);
      c.move(p, dir.clone().multiplyScalar(0.125), false, 1 / 60);
      if (c.checkpoint) c.solveCheckpoint(branch);
      max = Math.max(max, branch * side.dot(p.clone().sub(origin)));
      if (Math.hypot(p.x - b.x, p.z - b.z) < 0.3) break;
    }
    if (kind !== 'train' || max < 7 || Math.hypot(p.x - b.x, p.z - b.z) > 0.3)
      throw Error('Switch ' + branch);
    c.dispose();
  }

  // Retrieve a missed number by travelling back. Choose opposite channels on the river.
  for (const level of [0, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    const c = createCourse(scene, level);
    const { a, b, kind } = layout(level).journeys[0];
    const p = new T.Vector3(a.x, a.y + 0.6, a.z);
    const dir = new T.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
    const side = dir.clone().cross(new T.Vector3(0, 1, 0));
    let puzzles = 0;
    for (const sign of [1, -1]) {
      const target = sign === 1 ? b : a;
      let offset = 0;
      for (let i = 0; i < 1800; i++) {
        c.effects(1 / 60);
        const delta = dir.clone().multiplyScalar(sign * 0.125);
        if (c.riding && kind === 'river') delta.addScaledVector(side, -sign * 0.125);
        c.move(p, delta, false, 1 / 60);
        if (c.checkpoint) {
          puzzles++;
          c.solveCheckpoint();
        }
        if (kind === 'river')
          offset = Math.max(offset, -sign * side.dot(p.clone().sub(new T.Vector3(a.x, a.y, a.z))));
        if (Math.hypot(p.x - target.x, p.z - target.z) < 0.3) break;
      }
      if (Math.hypot(p.x - target.x, p.z - target.z) > 0.3 || (kind === 'river' && offset < 4))
        throw Error('Return ' + kind);
      for (let i = 0; i < 35; i++) c.move(p, { x: 0, z: 0 }, false, 1 / 60);
    }
    if (puzzles !== 1) throw Error('Repeated puzzle');
    c.dispose();
  }

  // Check all number ranges with both extreme random inputs. The signs must not
  // reveal a constant winning side or let the engine move on an equal number.
  for (let level = 0; level < 500; level++) {
    const plan = stagePlan(level, 'rail');
    if (plan.kind !== 'rail') throw Error('Rail selection');
    for (const seed of [0, 0.999]) {
      const forks = makeSwitches(level, () => seed);
      const counts = forks.map((q) => q.choices.length);
      if (
        forks.length !== 10 ||
        ![2, 3, 4].every((n) => counts.includes(n)) ||
        counts.some((n) => n < 2 || n > 4)
      )
        throw Error('Track counts');
      const winners = forks.map((q) => q.choices.findIndex((v) => v > q.value));
      for (const [i, q] of forks.entries()) {
        const answers = q.choices.filter((v) => v > q.value);
        if (
          answers.length !== 1 ||
          answers[0] !== plan.objectives[i] ||
          q.value !== level * 10 + i ||
          new Set(q.choices).size !== q.choices.length ||
          q.choices.some((v) => !Number.isInteger(v) || v < 0)
        )
          throw Error('Rail comparison ' + level);
        if (i > 1 && winners.slice(i - 2, i + 1).every((v) => v === winners[i])) throw Error('Streak');
      }
    }
  }
  for (const level of [0, 10, 499]) {
    let rescued = 0;
    const c = createExpress(scene, level, [], () => rescued++);
    const p = c.spawn.clone();
    const step = () => {
      c.effects(0.04);
      if (c.move(p, { x: 0, z: 0 }, false, 0.04)) {
        c.advance();
        c.advance();
      }
    };
    for (let i = 0; i < 10; i++) {
      const n = level * 10 + i;
      const { choices } = c.question;
      const track = choices.indexOf(n + 1);
      const wrong = (track + 1) % choices.length;
      const sign = c.signs[track];
      const start = c.station;
      const axis = new T.Vector3(Math.cos(start.yaw), 0, Math.sin(start.yaw));
      const arrival = c.branches[track].end;
      if (
        c.signs.length !== choices.length ||
        c.signs.some(
          (s, k) =>
            k &&
            s
              .clone()
              .sub(c.signs[k - 1])
              .dot(axis) < 5,
        )
      )
        throw Error('Track spacing');
      if (new Set(c.branches.map((b) => b.name)).size !== choices.length) throw Error('Duplicate scenery');
      for (const [k, line] of c.branches.entries()) {
        if (!line.at(0).equals(start.position) || line.size < 90) throw Error('Disconnected line');
        for (const other of c.branches.slice(k + 1)) {
          if (line.end.position.distanceTo(other.end.position) < 40) throw Error('Shared destination');
        }
      }
      if (!c.describe(c.guide()).includes(choices.join(', '))) throw Error('Missing spoken sign');
      if (c.choose(-1) || c.choose(choices.length) || c.choose(0.5) || c.mistakes)
        throw Error('Invalid track');
      if (c.engineValue !== n || !c.waiting || c.enterExit(c.exitPoint))
        throw Error('Early express departure');
      const before = p.clone();
      if (!c.choose(wrong)) throw Error('Missing retry');
      if (c.choose(wrong) !== t('railHint', n) || c.mistakes !== 2) throw Error('Second hint');
      for (let j = 0; j < 20; j++) step();
      if (!p.equals(before) || c.engineValue !== n || !c.waiting) throw Error('Wrong track');
      if (!c.choose(track) || c.choose(wrong) || c.choose(track)) throw Error('Double input');
      if (i === 2) {
        for (let j = 0; j < 20; j++) step();
        c.recover(p);
        if (!p.equals(before) || !c.waiting || c.engineValue !== n) throw Error('Express recovery');
        c.choose(track);
      }
      let missedBy = Infinity;
      for (let j = 0; j < 260 && c.riding; j++) {
        step();
        missedBy = Math.min(missedBy, Math.hypot(p.x - sign.x, p.z - sign.z));
        if (i === 5 && c.engineValue === n + 1) c.recover(p);
        if (c.engineValue > n + 1) throw Error('Incorrect rail');
      }
      if (
        c.station !== arrival ||
        p.distanceTo(arrival.position.clone().add(new T.Vector3(0, 3, 0))) > 0.001
      )
        throw Error('Incorrect destination');
      if (c.riding || missedBy > 0.4 || c.engineValue !== n + 1) throw Error('Rail arrival');
    }
    if (!c.exitOpen || !c.enterExit(p) || c.enterExit(p) || rescued !== 1) throw Error('Rail finish');
    c.dispose();
  }

  // Play the three landscapes on foot, including the mirrored versions. Only steer and jump.
  const detours = {
    0: { 3: [[-18.4, 1, -14.6]], 4: [[-5, 0, -12]] },
    4: {
      2: [
        [-46, 0, 8],
        [-46, 1.35, 4],
        [-46, 2.7, 1],
        [-46, 4.05, -2],
        [-46, 5.4, -5],
      ],
      3: [[-18, 0, 0]],
      4: [[-11, 3, -5]],
      5: [[-3, 6, -5]],
      6: [[3, 6, -5]],
      7: [[11, 3, -5]],
    },
    8: {
      3: [[-13, 2.38, -3]],
      4: [[-4, 3.76, -8]],
      6: [[5, 5.83, 1]],
      9: [[7, 0, -11]],
      10: [
        [9, 0, -9],
        [9, 0, 8],
      ],
    },
  };
  for (const level of [0, 4, 8, 11, 15, 19]) {
    const land = createLandCourse(scene, level);
    const pos = land.spawn.clone(),
      dir = level >= 11 ? -1 : 1;
    for (const [i, target] of [...land.slots, land.exitPoint].entries()) {
      const hops = detours[level % 11][i] || [];
      for (const dest of [...hops.map(([x, y, z]) => new T.Vector3(x * dir, y, z)), target]) {
        for (let j = 0; j < 800; j++) {
          const delta = dest.clone().sub(pos);
          delta.y = 0;
          const jump = !land.airborne && (delta.length() > 1.3 || dest.y > pos.y);
          land.effects(1 / 60);
          land.move(pos, delta.clampLength(0, 0.125), jump, 1 / 60);
          if (Math.hypot(pos.x - dest.x, pos.z - dest.z, pos.y - dest.y - 0.6) < 0.7) break;
          if (j === 799) throw Error('Land walk ' + level + ' at ' + i);
        }
      }
      if (i === 10) break;
      land.advance();
      if (land.checkpoint) land.solveCheckpoint();
    }
    if (!land.enterExit(pos)) throw Error('Land portal ' + level);
    land.dispose();
  }

  // Unstick a player without collecting the next number, losing an animal or replaying a puzzle.
  for (const [factory, index] of [
    [createCourse, 2],
    [createLandCourse, 4],
    [createRocketCourse, 5],
  ]) {
    const c = factory(scene, index, [], () => {});
    const p = new T.Vector3(50, 80, -30);
    c.recover(p);
    if (!p.equals(c.spawn)) throw Error('Recover start ' + index);
    c.advance();
    p.setScalar(77);
    c.recover(p);
    const q = c.slots[0];
    if (
      Math.hypot(p.x - q.x, p.y - q.y - (c.rocket ? 0 : 0.6), p.z - q.z) > 0.001 ||
      c.riding ||
      c.exitOpen
    )
      throw Error('Recover ' + index);
    c.dispose();
  }

  // The ferry and lift can also be taken back. A slide only runs downhill.
  for (const [level, a, b] of [
    [0, [-6.7, 0.6, -4], [6.7, 0.6, -4]],
    [4, [0, 0.6, 0.65], [0, 7.2, -3.7]],
    [8, [0, 7.12, 2.5], [13, 0.6, 5]],
    [19, [0, 7.12, 2.5], [-13, 0.6, 5]],
  ]) {
    const c = createLandCourse(scene, level),
      pos = new T.Vector3(...a);
    for (const to of level < 8 ? [b, a] : [b]) {
      c.interact(pos);
      if (!c.riding) throw Error('Shortcut unavailable ' + level);
      for (let f = 0; f < 360 && c.riding; f++) {
        c.effects(1 / 60);
        if (c.move(pos, { x: 0, z: 0 }, false, 1 / 60)) throw Error('Pickup on shortcut');
      }
      if (c.riding || pos.distanceTo(new T.Vector3(...to)) > 0.01) throw Error('Shortcut exit ' + level);
    }
    c.dispose();
  }

  // Travel the whole cable circuit. The space trip is optional and reversible,
  // even when launched while the rocket is already over a distant landmark.
  for (const level of [4, 15]) {
    const c = createLandCourse(scene, level),
      sign = level === 4 ? 1 : -1;
    const pos = new T.Vector3(-10 * sign, 0.6, 12);
    const step = (x = 0, z = 0) => {
      c.effects(1 / 60);
      return c.move(pos, { x, z }, false, 1 / 60);
    };
    for (const [x, z] of [
      [-46, 8],
      [0, -35],
      [46, 8],
      [-10, 12],
    ]) {
      c.interact(pos);
      if (!c.riding) throw Error('Missing gondola');
      for (let f = 0; f < 425 && c.riding; f++) if (step()) throw Error('Gondola pickup');
      if (c.riding || Math.hypot(pos.x - sign * x, pos.z - z) > 2) throw Error('Gondola stop');
    }
    pos.set(6 * sign, 0.6, 10);
    c.interact(pos);
    for (let i = 0; i < 195; i++) step(0.125 * sign, 0);
    const above = pos.clone();
    if (Math.abs(above.x) < 49) throw Error('Ridge limits');
    c.interact(pos, true);
    if (!c.orbitView || !c.localFlight || pos.y < 100) throw Error('Orbit start');
    const camera = new T.PerspectiveCamera(45, 0.48, 0.1, 100);
    const start = pos.clone();
    for (let j = 0; j < 600; j++) {
      const target = [0, 3, -2, 2, -3, 1, 3, 0][Math.floor(j / 75)];
      step((2 * Math.PI) / (600 * 0.087), T.MathUtils.clamp(pos.y - start.y - target, -0.125, 0.125));
      if (j % 25 === 0) {
        c.orbitView.frame(camera, pos);
        if (
          !pos
            .clone()
            .project(camera)
            .toArray()
            .every((n) => Math.abs(n) < 1)
        )
          throw Error('Orbit camera');
      }
    }
    if (pos.distanceTo(start) > 0.01 || !c.orbitView.guide().includes('8 / 8'))
      throw Error('Orbit crystals');
    c.interact(pos);
    if (c.orbitView || !c.localFlight || pos.distanceTo(above) > 0.01) throw Error('Orbit return');
    c.interact(pos, true);
    c.recover(pos);
    if (!pos.equals(c.spawn) || c.riding || c.orbitView) throw Error('Orbit recovery');
    c.dispose();
  }

  // Check both tracks, boarding from a platform, requesting a stop, flying and landing.
  for (const level of [0, 4, 8, 11, 15, 19, 22, 26, 30, 499]) {
    if (landVariant(level) < 0) throw Error('Missing open world ' + level);
    const c = createLandCourse(scene, level);
    const p = c.spawn.clone();
    const step = (x = 0, z = 0, jump = false) => {
      c.effects(1 / 30);
      return c.move(p, { x, z }, jump, 1 / 30);
    };
    if (c.slots.length !== 10 || new Set(c.slots.map((q) => q.toArray().join())).size !== 10)
      throw Error('Land slots ' + level);
    c.interact(p);
    if (c.checkpoint !== 'train') throw Error('Train task ' + level);
    c.solveCheckpoint(-1);
    // Complete a circuit. Switch to the high line at B and request a stop on the last leg.
    for (let i = 0; i < 4; i++) {
      if (!c.switchLabel) throw Error('Station ' + i);
      if (i === 1) c.interact(p, true);
      for (let j = 0; j < 160 && c.switchLabel; j++) step();
      if (c.switchLabel) throw Error('Departure ' + i);
      if (i === 3) c.interact(p);
      let high = 0;
      for (let j = 0; j < 340 && c.riding && !c.switchLabel; j++) {
        step();
        high = Math.max(high, p.y);
        if (!Number.isFinite(p.length())) throw Error('Rail pose');
      }
      if (i === 0 ? high > 3 : high < 6) throw Error('Track switch ' + level);
    }
    if (c.riding || p.distanceTo(c.spawn) > 3.5) throw Error('Get off ' + level);
    for (let i = 0; i < 170; i++) step();
    c.interact(p);
    for (let i = 0; i < 260 && !c.riding; i++) step();
    if (!c.riding || c.checkpoint) throw Error('Call train ' + level);
    c.recover(p);
    if (c.riding || !p.equals(c.spawn)) throw Error('Recovery during train ride');
    const sign = Math.floor(level / 11) % 2 ? -1 : 1;
    p.set(6 * sign, 0.6, 10);
    c.interact(p);
    for (let i = 0; i < 40; i++) step(0.12 * sign, 0);
    if (!c.localFlight || p.y < 9 || Math.abs(p.x) < 14) throw Error('Launch ' + level);
    c.interact(p);
    for (let i = 0; i < 48; i++) step();
    if (c.riding || c.airborne || p.y < 0.59) throw Error('Landing ' + level);
    if (c.enterExit(c.exitPoint)) throw Error('Early portal');
    for (const slot of c.slots) {
      p.copy(slot);
      p.y += 0.6;
      if (!step() || Math.abs(p.y - slot.y - 0.6) > 0.01) throw Error('Land pickup ' + level);
      c.advance();
    }
    if (!c.enterExit(c.exitPoint) || c.enterExit(c.exitPoint)) throw Error('Land exit');
    c.dispose();
  }

  // Full flight uses the same numbered objectives, rescue and portal as a walking level.
  for (const level of [0, 7, 49, 499]) {
    let rescued = 0;
    const c = createRocketCourse(scene, level, ['🐶'], () => rescued++);
    const pivot = new T.Group();
    const p = pivot.position.copy(c.spawn);
    let stops = 0;
    c.launch();
    for (const slot of [...c.slots, c.exitPoint]) {
      const target = slot.clone();
      for (let f = 0; f < 450 && p.distanceTo(target) > 1.2; f++) {
        const d = target.clone().sub(p).setZ(0).clampLength(0, 0.125);
        c.effects(1 / 60);
        c.move(p, { x: d.x, z: -d.y }, false, 1 / 60, level === 7);
        c.follow(pivot, 1 / 60);
      }
      if (p.distanceTo(target) > 1.25)
        throw Error('Rocket target ' + level + ' ' + p.toArray() + ' -> ' + target.toArray());
      if (slot === c.exitPoint) break;
      if (c.exitOpen) throw Error('Early rocket portal');
      c.advance();
      if (c.checkpoint) {
        const before = p.clone();
        c.move(p, { x: 0.125, z: 0 }, false, 1 / 60);
        if (!p.equals(before)) throw Error('Rocket pause');
        c.solveCheckpoint();
        stops++;
      }
    }
    if (!c.enterExit(p) || c.enterExit(p) || stops !== 1 || rescued !== 1)
      throw Error('Rocket exit ' + level);
    c.dispose();
  }

  const pos = new T.Vector3();
  const train = animalTrain(new T.Group(), pos, ['🐶', '🦊', '🐢'], { x: 6, y: 0, z: 0 }, rescueIcon(0));
  if (new Set(animalIcons).size !== 22) throw Error('animal collection');
  for (let i = 0; i < 80; i++) {
    pos[i < 60 ? 'x' : 'z'] += 0.1;
    train.follow(pos, 1 / 60);
  }
  train.release();
  for (let i = 0; i < 50; i++) train.follow(pos, 1 / 60);
  if (train.members.map((m) => m.name).join('') !== '🐶🦊🐢🐰') throw Error('rescue order');
  [
    [6, 0.96],
    [5.92, 0],
    [4.88, 0],
    [3.84, 0],
  ].forEach(([x, z], i) => {
    const m = train.members[i];
    if (!m.visible || Math.hypot(m.position.x - x, m.position.z - z) > 0.05) throw Error('corner ' + i);
  });
  pos.y += 1.4;
  train.follow(pos, 1 / 60);
  if (train.members[0].position.y < 0.35) throw Error('jump');
  train.reset(pos);
  train.follow(pos, 1 / 60);
  if (train.members.some((m) => m.visible)) throw Error('old trail');
  let gems = 0;
  let c = createCourse(scene, 0, ['🐶'], (icon) => {
    if (icon === '🐰') gems++;
  });
  const pivot = new T.Group();
  let p = pivot.position.copy(c.spawn);
  function run(n, x, z) {
    for (let i = 0; i < n; i++) {
      c.effects(1 / 60);
      c.move(p, { x: x * 0.125, z: z * 0.125 }, false, 1 / 60);
      c.follow(pivot, 1 / 60);
    }
  }
  run(16, 0, -1);
  run(60, -1, 0);
  run(18, 0, 1);
  run(12, -1, 0);
  run(26, 0, -1);
  if (gems !== 1) throw Error('mission');
  c.dispose();

  result.textContent =
    'OK · 500 etapów, 19 trybów, Tajemniczy pokój, Kraina zabawek, Malbork, Węgry, Szwajcaria, Aare, łódź podwodna i kosmos 3D, kopalnia z dwiema windami i spływem, lot na skrzydłach, dżungla, wersje językowe · ' +
    Object.keys(locales).length +
    ', 22 wyspy, 30 połączeń w obie strony, lot po zebraniu 4 motyli, trasa ze sterowaniem i z samą strzałką ↑, powroty do flag, 500 tras platformowych, 6 pieszych przejść i 10 prób kolei, 3 przejazdy ekspresu, 3 śluzy, 2 przejazdy kolejką linową, 2 okrążenia planety, Lodowy Grzbiet pieszo i pojazdami, 4 loty, 1000 zadań, ' +
    totalStops +
    ' zagadek na trasie, powroty, upadki i ratowanie zwierząt';
} catch (error) {
  result.textContent = 'BŁĄD · ' + error.message;
  throw error;
}
