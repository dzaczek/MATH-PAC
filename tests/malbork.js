import * as T from 'three';
import { buildStage } from '../modes.js';
import { stagePlan } from '../stages.js';

function check(value, context) {
  if (!value) throw Error('Malbork · ' + context);
}

// Exercise the same motion and goal checks as a player. Only the arithmetic
// dialog is skipped here. Both direct steering and the falcon must work.
export function verifyMalbork(scene = new T.Scene()) {
  const plan = stagePlan(18);
  check(plan.kind === 'malbork' && plan.objectives[0] === 181, 'campaign entry');
  const { fog, background } = scene;
  const children = scene.children.length;
  for (const assisted of [false, true]) {
    const rescued = [],
      puzzles = [],
      actions = [],
      plates = [
        [163, -70],
        [144, -57],
        [133, -70],
      ];
    const c = buildStage(plan, scene, ['🐶'], (icon) => rescued.push(icon));
    const camera = new T.PerspectiveCamera(42, assisted ? 360 / 760 : 16 / 9, 0.1, 100);
    const pivot = new T.Group();
    const p = pivot.position.copy(c.spawn);
    const dt = assisted ? 1 / 25 : 1 / 60;
    const stride = 7.5 * dt;
    const context = () =>
      (assisted ? 'falcon' : 'walk') + ' after ' + c.steps + ' at ' + p.toArray().map(Math.round);
    function tick(x = 0, z = 0, jump = false) {
      c.effects(dt);
      const collect = c.move(p, { x, z }, jump, dt, false);
      c.follow(pivot, dt);
      c.frameCamera(camera, p, dt);
      const projected = p.clone().project(camera);
      check(
        projected.toArray().every((n) => Math.abs(n) < 1),
        'lost hero ' + context(),
      );
      if (c.steps === 9 && plates.length && Math.hypot(p.x - plates[0][0], p.z - plates[0][1]) < 3)
        plates.shift();
      if (c.exitOpen) {
        c.enterExit(p);
      } else {
        const target = c.slots[c.steps];
        if (collect && Math.hypot(target.x - p.x, target.z - p.z, target.y + 0.6 - p.y) < 1.1) {
          const before = c.steps;
          c.advance();
          check(c.steps === before + 1, 'pickup ' + context());
        }
      }
      const guide = c.guide(p);
      check(guide && !/undefined|\{\d+\}/.test(guide), 'missing guide ' + context());
    }
    function walkToward(target) {
      const x = target.x - p.x,
        z = target.z - p.z;
      const dx = Math.abs(x) > 0.2 ? Math.sign(x) : 0;
      const dz = Math.abs(z) > 0.2 ? Math.sign(z) : 0;
      const step = dx && dz ? stride * Math.SQRT1_2 : stride;
      tick(step * dx, step * dz);
    }
    function detour(x, z) {
      for (let i = 0; i < 8 / dt && Math.hypot(x - p.x, z - p.z) > 0.4; i++) walkToward({ x, z });
      check(Math.hypot(x - p.x, z - p.z) < 0.5, 'shield path ' + context());
    }
    function jumpForShield(expected) {
      check(c.shieldCount === expected - 1, 'shield without jump');
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 1 / dt; i++) tick(0, 0, i === 0);
        check(c.shieldCount === expected, 'shield count ' + context());
      }
    }
    try {
      check(c.name === plan.name && !c.exitOpen && !c.enterExit(c.exitPoint), 'closed portal');
      tick();
      if (!assisted) {
        scene.updateMatrixWorld(true);
        scene.traverse((node) => {
          check(node.matrixWorld.elements.every(Number.isFinite), 'invalid transform');
          if (node.isInstancedMesh)
            check(node.instanceMatrix.array.every(Number.isFinite), 'invalid instances');
          if (node.geometry?.attributes.position)
            check(node.geometry.attributes.position.array.every(Number.isFinite), 'invalid geometry');
        });
        // Even a jump into the moat must not bypass the raised drawbridge.
        for (let i = 0; i < 8 / dt; i++) tick(0, -stride, i % 60 === 0);
        check(p.z >= 51 && p.y > 0, 'moat crossing');
        c.recover(p);
        detour(-27, 101);
        jumpForShield(1);
      }
      let recovered = 0;
      for (let i = 0; i < 190 / dt && !c.finished; i++) {
        if (!assisted && c.steps === 4 && c.shieldCount === 1) {
          detour(-29, 23);
          detour(18, 23);
          jumpForShield(2);
        }
        if (!assisted && c.steps === 6 && c.shieldCount === 2) {
          detour(21, -57);
          detour(21, -90);
          jumpForShield(3);
        }
        if (c.checkpoint) {
          puzzles.push(c.checkpoint);
          const before = p.clone();
          tick(stride, stride);
          check(before.equals(p), 'movement during puzzle');
          c.solveCheckpoint();
        }
        if (!assisted && [5, 9, 10].includes(c.steps) && recovered !== c.steps) {
          recovered = c.steps;
          c.recover(p);
          tick();
          const inVault = recovered >= 9;
          check(c.steps === recovered && c.underground === inVault, 'return ' + context());
        }
        if (c.actionLabel && [3, 7, 8, 10].includes(c.steps) && !actions.includes(c.steps)) {
          actions.push(c.steps);
          c.interact(p, false);
          tick();
          continue;
        }
        if (assisted) {
          if (!c.guided) {
            check(c.switchLabel, 'falcon unavailable ' + context());
            c.interact(p, true);
          }
          tick();
        } else walkToward(c.target);
      }
      check(
        c.finished && c.steps === 10,
        'stuck ' + context() + ' towards ' + c.target.toArray().map(Math.round),
      );
      check(actions.join() === '3,7,8,10', 'mechanisms ' + actions);
      check(puzzles.join() === 'lock,treasure', 'questions ' + puzzles);
      check(!plates.length, 'vault sequence');
      check(c.shieldCount === (assisted ? 0 : 3), 'optional shields');
      check(rescued.length === 1 && rescued[0] === plan.animal, 'companion');
      check(!c.underground && c.exitOpen && !c.enterExit(p), 'final portal');
    } finally {
      c.dispose();
    }
    check(camera.fov === 42 && camera.far === 100, 'camera cleanup');
    check(
      scene.fog === fog && scene.background === background && scene.children.length === children,
      'scene cleanup',
    );
  }
}
