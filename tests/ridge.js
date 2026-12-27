import * as T from 'three';
import { buildStage } from '../modes.js';
import { stagePlan } from '../stages.js';

const dt = 1 / 60;
const stride = 7.5 * dt;

function check(ok, message) {
  if (!ok) throw Error('Ice Ridge · ' + message);
}

// Exercise the map's actual fifth stage. The first run uses ordinary direction
// keys all the way to the portal. The second takes the two downhill rides.
export function verifyRidge(scene) {
  const plan = stagePlan(4);
  const { fog, background } = scene;
  const children = scene.children.length;
  for (const sled of [false, true]) {
    const rescued = [];
    const c = buildStage(plan, scene, ['🐶'], (icon) => rescued.push(icon));
    const pivot = new T.Group();
    const p = pivot.position.copy(c.spawn);
    const camera = new T.PerspectiveCamera(45, sled ? 360 / 720 : 16 / 9, 0.1, 100);
    let frames = 0;
    function tick(x = 0, z = 0) {
      c.effects(dt);
      const collect = c.move(p, { x, z }, false, dt);
      c.follow(pivot, dt);
      check(Number.isFinite(p.lengthSq()), 'invalid position');
      if (frames++ % 30 === 0) {
        if (c.orbitView) c.orbitView.frame(camera, p);
        else c.ridgeView(camera, p, 1, 0, 0.79, 1, 0);
        check(
          p
            .clone()
            .project(camera)
            .toArray()
            .every((n) => Math.abs(n) < 1),
          'camera lost player',
        );
      }
      return collect;
    }
    function walk(x, z, number = null) {
      for (let frame = 0; frame < 1100; frame++) {
        const dx = Math.abs(x - p.x) > 0.12 ? Math.sign(x - p.x) : 0;
        const dz = Math.abs(z - p.z) > 0.12 ? Math.sign(z - p.z) : 0;
        const speed = dx && dz ? stride * Math.SQRT1_2 : stride;
        const collect = tick(dx * speed, dz * speed);
        check(!c.riding, 'unexpected ride towards ' + (number ?? [x, z]));
        if (Math.hypot(x - p.x, z - p.z) > 0.3) continue;
        if (number === null || (collect && Math.abs(p.y - c.slots[c.steps].y - 0.6) < 0.7)) return;
      }
      throw Error('Ice Ridge · blocked towards ' + (number ?? [x, z]) + ' at ' + p.toArray());
    }
    function rideTo(dest) {
      check(c.riding, 'missing ride to ' + dest.toArray());
      for (let i = 0; i < 720 && c.riding; i++) tick();
      check(!c.riding && p.distanceTo(dest) < 1, 'arrival at ' + dest.toArray());
    }
    try {
      check(c.ridge && !c.exitOpen && !c.enterExit(c.exitPoint), 'stage dispatch or early portal');
      check(c.slots.length === 10 && c.steps === 0, 'start');
      check(c.instructions && c.exitHint && c.name, 'stage labels');
      if (sled) {
        walk(6, 42);
        c.interact(p, false);
        for (let i = 0; i < 80; i++) tick(stride);
        check(c.localFlight && p.y > c.spawn.y + 2, 'takeoff');
        const above = p.clone();
        c.interact(p, true);
        check(c.orbitView && p.y > 100, 'orbit launch');
        for (let i = 0; i < 60; i++) tick(stride);
        c.interact(p, false);
        check(!c.orbitView && c.localFlight && p.distanceTo(above) < 0.1, 'return to valley');
        c.interact(p, true);
        c.recover(p);
        check(!c.orbitView && !c.riding && p.equals(c.spawn), 'orbit recovery');
      }
      for (const [i, slot] of c.slots.entries()) {
        const guide = c.describe(c.guide(p, true));
        check(guide && !/undefined|\{\d+\}/.test(guide), 'guidance to ' + plan.objectives[i]);
        if (i === 1 && !sled) {
          walk(-6, 36);
          walk(-6, 8);
        }
        if (i === 1 && sled) {
          for (let j = 0; j < 40 && !c.riding; j++) tick(0, -stride);
          rideTo(slot);
        }
        // Use the castle gate and the crystal arcade instead of crossing their walls.
        if (i === 4) walk(-48, -14);
        if (i === 5 && sled) {
          walk(0, -23);
          c.interact(p, false);
          rideTo(new T.Vector3(0, 18.6, -35));
        }
        if (i === 6 && sled) {
          c.interact(p, false);
          rideTo(slot);
        }
        if (i === 7) walk(48, -17);
        if (i === 8) walk(38, -4);
        walk(slot.x, slot.z, plan.objectives[i]);
        c.advance();
        check(c.steps === i + 1, 'count at ' + plan.objectives[i]);
        if (i === 4) check(c.checkpoint === 'frost', 'missing midpoint story');
        if (c.checkpoint) c.solveCheckpoint();
        if (i === 1 && sled) {
          walk(0, 13);
          c.interact(p, false);
          for (let j = 0; j < 600 && !c.checkpoint; j++) tick();
          check(c.riding && c.checkpoint === 'train', 'missing train ticket');
          c.solveCheckpoint(-1);
          const label = c.switchLabel;
          c.interact(p, true);
          check(label && c.switchLabel && label !== c.switchLabel, 'track switch');
          for (let j = 0; j < 270 && c.switchLabel; j++) tick();
          check(c.riding && !c.switchLabel, 'train departure');
          c.interact(p, false);
          for (let j = 0; j < 600 && c.riding; j++) tick();
          check(!c.riding && p.x > 20, 'requested stop');
          c.recover(p);
          check(c.steps === 2 && p.distanceTo(slot) < 1, 'train recovery');
        }
        if (i === 2 && sled) {
          for (const [x, y, z] of [
            [-38, 7.6, -4],
            [-6, 18.6, -41],
            [38, 4.6, -4],
            [-9, 0.6, 9],
          ]) {
            c.interact(p, false);
            rideTo(new T.Vector3(x, y, z));
          }
          c.recover(p);
          check(c.steps === 3 && !c.riding && p.distanceTo(slot) < 1, 'gondola recovery');
          walk(-18, 5);
          c.interact(p, false);
          rideTo(new T.Vector3(-47, 7.6, 4.5));
        }
      }
      check(rescued.length === 1 && rescued[0] === plan.animal, 'rescue');
      walk(c.exitPoint.x, c.exitPoint.z);
      check(c.exitOpen && c.enterExit(p) && !c.enterExit(p) && c.finished, 'portal');
    } finally {
      c.dispose();
    }
    check(camera.fov === 45 && camera.far === 100, 'stale camera');
    check(
      scene.fog === fog && scene.background === background && scene.children.length === children,
      'scene cleanup',
    );
  }
}
