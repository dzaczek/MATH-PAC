import { Group, PerspectiveCamera } from 'three';
import { buildStage } from '../modes.js';
import { stagePlan } from '../stages.js';

// Play each switch direction through the same controls used by the game.
export function verifyTiny(scene) {
  const plan = stagePlan(19);
  const children = scene.children.length,
    sky = scene.background,
    fog = scene.fog;
  for (const branch of [-1, 1]) {
    const pivot = new Group(),
      camera = new PerspectiveCamera(45, branch === 1 ? 1.7 : 0.5, 0.1, 100);
    const dt = branch === 1 ? 1 / 60 : 1 / 25;
    const pets = [],
      puzzles = [];
    const c = buildStage(plan, scene, [], (pet) => pets.push(pet));
    const p = pivot.position.copy(c.spawn);
    function check(ok, msg) {
      if (!ok) throw Error('Tiny ' + msg + ' at ' + p.toArray().map(Math.round) + ' after ' + c.steps);
    }
    let highest = 0;
    function tick(x = 0, z = 0, jump = false, hold = false) {
      c.effects(dt);
      const collect = c.move(p, { x: x * dt * 7.5, z: z * dt * 7.5 }, jump, dt, hold);
      c.follow(pivot, dt);
      c.frameCamera(camera, p, dt);
      check(
        p.y >= 0.59 &&
          p
            .clone()
            .project(camera)
            .toArray()
            .every((v) => Math.abs(v) < 1),
        'camera',
      );
      if (c.steps === 9 && c.riding) highest = Math.max(highest, p.y);
      if (c.exitOpen) c.enterExit(p);
      else {
        const g = c.slots[c.steps];
        const distance = Math.hypot(g.x - p.x, g.y + (g.flying ? 0 : 0.6) - p.y, g.z - p.z);
        if (collect && distance < 1.1) c.advance();
      }
      if (c.checkpoint) {
        puzzles.push(c.checkpoint);
        const before = p.clone();
        c.move(p, { x: 1, z: 1 }, true, dt, false);
        check(p.equals(before), 'movement in lesson');
        c.solveCheckpoint(branch);
      }
      check(!/undefined|\{\d+\}/.test(c.guide(p)), 'guide');
    }
    function wait(seconds) {
      for (let i = 0; i < seconds / dt && !c.finished; i++) tick();
    }
    function walk(axis, to) {
      for (let i = 0; i < 10 / dt && !c.finished && Math.abs(to - p[axis]) > 0.39; i++) {
        const s = Math.sign(to - p[axis]);
        tick(axis === 'x' ? s : 0, axis === 'z' ? s : 0);
      }
      check(c.finished || Math.abs(to - p[axis]) < 0.4, 'unreachable ' + axis + '=' + to);
    }
    function visit(x, z, n) {
      walk('x', x);
      walk('z', z);
      wait(0.64);
      check(c.steps === n, 'number ' + n);
    }
    try {
      check(c.kind === 'tiny' && plan.objectives[0] === 191 && !c.enterExit(c.exitPoint), 'entry');

      function train() {
        check(c.actionPrompt === 'train', 'station cue');
        c.interact(p, true);
        check(c.transferring && !c.actionPrompt, 'cue while transferring');
        wait(5);
        check(c.actionPrompt === 'train' && !c.transferring, 'boarding cue');
        c.interact(p, true);
        check(c.riding && !c.actionPrompt, 'cue while riding');
        wait(14);
        check(!c.riding, 'still on train');
      }
      check(!c.actionPrompt, 'cue before ladder');
      visit(-82, 22, 1);
      visit(-82, -9, 2);
      train();
      check(c.steps === 3, 'first train');
      c.recover(p);
      check(c.actionPrompt === 'wings', 'missing wings cue');
      c.interact(p, false);
      check(c.flying && !c.actionPrompt, 'wings cue after takeoff');
      visit(-19, -16, 4);
      walk('x', -34);
      walk('z', 29);
      visit(8, 28, 5);
      walk('x', 23);
      walk('z', -18);
      visit(13, -18, 6);
      visit(57, -25, 7);
      visit(61, 2, 8);
      train();
      check(c.steps === 9, 'second train');
      c.interact(p, false);
      walk('z', 32);
      walk('x', 62);
      visit(86, 27, 10);
      walk('z', 32);
      walk('x', 42);
      walk('x', 30);
      walk('z', 45);
      wait(2);
      check(c.finished && !c.actionPrompt, 'exit');
      check(pets.length === 1, 'rescue');
      check(branch === 1 ? highest > 23 : highest < 23, 'rail branch');
      check(puzzles.join() === 'wings,train', 'missing quiz');
    } finally {
      c.dispose();
      check(scene.children.length === children && scene.background === sky && scene.fog === fog, 'cleanup');
    }
  }
}
