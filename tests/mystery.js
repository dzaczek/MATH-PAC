import { Group, PerspectiveCamera } from 'three';
import { buildStage } from '../modes.js';
import { stagePlan } from '../stages.js';

export function verifyMystery(scene) {
  for (const portrait of [false, true]) {
    const dt = portrait ? 1 / 25 : 1 / 60;
    const initial = scene.children.length;
    const pets = [],
      puzzles = [];
    const c = buildStage(stagePlan(20), scene, [], (icon) => pets.push(icon));
    const pivot = new Group(),
      p = pivot.position.copy(c.spawn);
    const camera = new PerspectiveCamera(53, portrait ? 0.48 : 1.7, 0.1, 260);
    function check(ok, why) {
      if (!ok)
        throw Error(
          'Mystery ' + why + ' after ' + c.steps + ' at ' + p.toArray().map((n) => n.toFixed(1)),
        );
    }
    function tick(x = 0, z = 0, jump = false) {
      c.effects(dt);
      const canPick = c.move(p, { x: x * dt * 7.5, z: z * dt * 7.5 }, jump, dt, false);
      c.follow(pivot, dt);
      c.frameCamera(camera, p, dt);
      check(
        p.y >= 0.59 &&
          p
            .clone()
            .project(camera)
            .toArray()
            .every((n) => Math.abs(n) < 1),
        'camera',
      );
      if (c.exitOpen) c.enterExit(p);
      else {
        const dest = c.slots[c.steps];
        if (
          canPick &&
          Math.hypot(dest.x - p.x, dest.z - p.z, dest.y + (dest.flying ? 0 : 0.6) - p.y) < 1.1
        )
          c.advance();
      }
      if (c.checkpoint) {
        puzzles.push(c.checkpoint);
        const saved = p.clone();
        c.move(p, { x: 1, z: 0 }, true, dt);
        check(saved.equals(p), 'paused for puzzle');
        c.solveCheckpoint();
      }
    }
    function reach(x, z, jump = false) {
      for (let frame = 0; frame < 160; frame++) {
        const dx = x - p.x,
          dz = z - p.z;
        const d = Math.hypot(dx, dz);
        if (c.finished || (d < 0.22 && !c.airborne)) return;
        tick(d > 0.22 ? dx / d : 0, d > 0.22 ? dz / d : 0, jump && frame === 0);
      }
      check(false, 'reach ' + x + ',' + z);
    }
    function until(test, limit) {
      for (let i = 0; i < limit / dt && !test(); i++) tick();
      check(test(), 'timeout');
    }
    try {
      check(c.kind === 'mystery' && !c.enterExit(p), 'start');
      check(!c.switchLabel, 'no guide button');
      c.interact(p, true);
      for (let i = 0; i < 30; i++) tick();
      check(p.equals(c.spawn) && !c.steps, 'G must not move player');
      reach(11, 12.4);
      reach(11, 1.3);
      for (const [x, z] of [
        [5.7, -3.5],
        [-2.4, -10.9],
        [1, -16.6],
        [-2.7, -25.3],
        [-12, -25],
        [-20, -22],
        [-28, -23],
        [-36, -27],
        [-43, -31],
        [-51.6, -32.5],
      ])
        reach(x, z, true);
      check(c.steps === 4, 'books');
      for (let i = 4; i <= 7; i++) {
        reach(i % 2 ? -37 : -55, i === 4 ? -33 : -36);
        tick(0, -1);
        until(() => !c.airborne, 2);
        const dest = c.slots[i];
        reach(dest.x, dest.z);
        check(c.steps === i + 1, 'ladder');
      }
      c.interact(p, true);
      tick();
      check(!c.riding && c.actionPrompt === 'plane', 'boarding requires F');
      c.interact(p, false);
      check(c.riding, 'flight');
      until(() => !c.riding, 11);
      check(c.steps === 9, 'airborne number');
      c.recover(p);
      reach(42.2, -23.6);
      check(c.exitOpen, 'exit unlocked');
      reach(c.exitPoint.x, c.exitPoint.z);
      until(() => c.finished, 3);
      check(pets.length === 1 && puzzles.join() === 'book,roomStars' && !c.enterExit(p), 'rewards');
    } finally {
      c.dispose();
      check(scene.children.length === initial, 'cleanup');
    }
  }
}
