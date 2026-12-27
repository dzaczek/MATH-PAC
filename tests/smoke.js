import * as T from 'three';
import { layout } from '../worlds.js';
import { language, locales, localize, t } from '../i18n.js';
import { task } from '../lessons.js';
import { createCourse } from '../course.js';
const result = document.getElementById('result');
try {
  const scene = new T.Scene();
  const savedLanguage = language;
  for (const code of Object.keys(locales)) {
    localize(code, false);
    for (let i = 0; i < 500; i++) {
      const q = task(i);
      if (!q.question || /undefined|\{\d+\}/.test(q.question + ' ' + (q.clue || '')))
        throw Error(code + ' ' + i);
    }
    for (let i = 0; i < 11; i++) {
      const course = createCourse(scene, i);
      if (course.name !== t('world' + i) || !course.instructions || !course.exitHint || !t('success' + i))
        throw Error(code + ' ' + i);
      course.dispose();
    }
  }
  localize(savedLanguage, false);

  for (let l = 0; l < 500; l++) {
    if (l % 25 === 0) {
      result.textContent = 'Sprawdzam etap ' + (l + 1);
      await new Promise((r) => setTimeout(r, 0));
    }
    for (const assist of [true, false]) {
      const q = task(l, assist);
      const valid = q.goal
        ? q.choices.every((v) => q.choices.includes(q.goal - v) && q.goal !== 2 * v)
        : q.even
          ? q.choices.filter((n) => n % 2 === 0).length === 2
          : q.choices.includes(q.correct);
      if (!valid) throw Error('Zadanie ' + (l + 1));
    }
    const c = createCourse(scene, l);
    const { nodes, theme } = layout(l);
    const path = theme === 5 ? [0, 1, 2, 3, 4, 5, 6, 11, 7, 8, 9] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    let frames = 0;
    let p = c.spawn.clone();
    p.z = nodes[0].z;
    for (let i = 1; i < path.length; i++) {
      const a = nodes[path[i - 1]],
        b = nodes[path[i]];
      const diff = b.y - a.y;
      const horizontal = Math.hypot(a.x - b.x, a.z - b.z);

      let jumped = false,
        success = false;
      for (let k = 0; k < 790; k++) {
        const d = Math.hypot(b.x - p.x, b.z - p.z);
        const progress = horizontal - d;
        const ferry = theme === 5 && a.i === 3;
        const jump = !jumped && !ferry && diff <= 1.8 && diff > -2.5 && progress >= 1.35;
        jumped ||= jump;
        // Board the shuttle at the near stop and disembark at the far stop.
        const phase = Math.cos((++frames * 1.25) / 60);
        const step = ferry
          ? progress < 2.6
            ? 0.125
            : progress < 4.8 && phase > 0.79
              ? 0.125
              : (progress > 12.5 && phase < -0.64) || progress >= 15
                ? 0.125
                : 0
          : d < 0.33
            ? 0
            : 0.125;
        const v = { x: (step * (b.x - p.x)) / (d || 1), z: (step * (b.z - p.z)) / (d || 1) };
        c.effects(1 / 60);
        const landed = c.move(p, v, jump, 1 / 60);
        if (d < 0.6 && landed && Math.abs(p.y - b.y - 0.6) < 0.01) {
          success = true;
          break;
        }
      }
      if (!success) throw Error('Etap ' + (l + 1) + ' przejście ' + a.i + ' → ' + b.i);
    }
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

  let gems = 0;
  let c = createCourse(scene, 0, null, () => gems++);
  let p = c.spawn.clone();
  function run(n, x, z) {
    for (let i = 0; i < n; i++) {
      c.effects(1 / 60);
      c.move(p, { x: x * 0.125, z: z * 0.125 }, false, 1 / 60);
    }
  }
  run(16, 0, -1);
  run(60, -1, 0);
  run(18, 0, 1);
  run(12, -1, 0);
  run(26, 0, -1);
  if (gems !== 1) throw Error('mission');
  c.dispose();

  result.textContent = 'OK · 500 tras z portalami, 1000 zadań, upadki i misja ratunkowa';
} catch (error) {
  result.textContent = 'BŁĄD · ' + error.message;
  throw error;
}
