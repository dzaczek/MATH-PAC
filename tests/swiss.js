import * as T from 'three';
import { buildStage } from '../modes.js';
import { stagePlan } from '../stages.js';
import { height, lakes, water } from '../swiss-map.js';

function check(ok, message) {
  if (!ok) throw Error('Switzerland · ' + message);
}

function checkGeometry(scene) {
  scene.updateMatrixWorld(true);
  scene.traverse((node) => {
    check(node.matrixWorld.elements.every(Number.isFinite), 'invalid world transform ' + node.name);
    if (node.isInstancedMesh)
      check(node.instanceMatrix.array.every(Number.isFinite), 'invalid instance ' + node.name);
    const positions = node.geometry?.attributes.position;
    if (positions) check(positions.array.every(Number.isFinite), 'invalid vertices ' + node.name);
  });
}

// Walk to stations and board through the normal action. A second run uses
// the guided balloon and summit ski run to verify that every pickup and the exit can be reached.
export function verifySwiss(scene = new T.Scene()) {
  const plan = stagePlan(16);
  check(plan.kind === 'swiss', 'stage dispatch');
  const { fog, background } = scene;
  const children = scene.children.length;
  for (const guided of [false, true]) {
    const rescued = [];
    const c = buildStage(plan, scene, ['🐶'], (icon) => rescued.push(icon));
    const camera = new T.PerspectiveCamera(45, guided ? 16 / 9 : 360 / 760, 0.1, 100);
    const pivot = new T.Group();
    const p = pivot.position.copy(c.spawn);
    const dt = 1 / 30;
    const stride = 7.5 * dt;

    function tick(x = 0, z = 0) {
      c.effects(dt);
      const collect = c.move(p, { x, z }, false, dt, false);
      c.follow(pivot, dt);
      check(Number.isFinite(p.lengthSq()), 'invalid player position');
      c.frameCamera(camera, p, dt);
      const ndc = p.clone().project(camera);
      check(
        ndc.toArray().every((n) => Math.abs(n) < 1),
        'lost player at ' + p.toArray(),
      );
      return collect;
    }

    function walk(target) {
      for (let i = 0; i < 1200; i++) {
        const x = Math.abs(target.x - p.x) > 0.35 ? Math.sign(target.x - p.x) : 0;
        const z = Math.abs(target.z - p.z) > 0.35 ? Math.sign(target.z - p.z) : 0;
        const speed = x && z ? stride * Math.SQRT1_2 : stride;
        const collect = tick(x * speed, z * speed);
        if (Math.hypot(p.x - target.x, p.z - target.z) < 0.65) return collect;
      }
      throw Error('Switzerland · stuck at ' + p.toArray() + ' towards ' + [target.x, target.z]);
    }

    function ride(stop) {
      walk(stop);
      c.interact(p, false);
      check(c.riding, 'cannot board ' + stop.kind);
      const start = p.clone();
      const last = p.clone();
      let length = 0;
      for (let i = 0; i < 1800 && c.riding; i++) {
        tick();
        length += p.distanceTo(last);
        last.copy(p);
        check(p.y >= height(p.x, p.z), 'underground on ' + stop.kind + ' at ' + p.toArray());
      }
      check(!c.riding && p.distanceTo(start) > 40, 'missing arrival ' + stop.kind);
      return length;
    }

    try {
      check(c.name === plan.name && c.steps === 0 && !c.exitOpen, 'start');
      tick();
      if (!guided) {
        checkGeometry(scene);
        check(c.switchLabel, 'missing balloon control');
        c.interact(p, true);
        for (let i = 0; i < 60; i++) tick(-stride);
        check(c.riding && p.y > c.spawn.y + 5 && p.x < c.spawn.x - 10, 'free flight');
        c.interact(p, true);
        for (let i = 0; i < 180 && c.riding; i++) tick();
        check(!c.riding && Math.abs(p.y - height(p.x, p.z) - 0.6) < 0.2, 'balloon landing');
        check(lakes.length >= 2, 'missing lake');
        for (const lake of lakes) {
          walk(lake);
          check(c.riding && water(p.x, p.z) && p.y > 0 && p.y < 2, 'lake crossing');
        }
        c.recover(p);
        check(p.equals(c.spawn) && !c.riding, 'recovery');
        // Leave the first coaster high above the valley. The camera must
        // follow the safe landing immediately, even in portrait orientation.
        walk(c.stops.find((stop) => stop.kind === 'red'));
        c.interact(p, false);
        for (let i = 0; i < 135; i++) tick();
        check(c.riding && p.y > height(p.x, p.z) + 10, 'coaster climb');
        c.interact(p, false);
        tick();
        check(!c.riding && Math.abs(p.y - height(p.x, p.z) - 0.6) < 0.2, 'coaster landing');
        c.recover(p);
        for (const kind of ['red', 'blue']) {
          const stations = c.stops.filter((s) => s.kind === kind);
          check(stations.length >= 4, 'station count ' + kind);
          let length = 0;
          for (const [i, stop] of stations.entries()) {
            length += ride(stop);
            const next = stations[(i + 1) % stations.length];
            check(Math.hypot(p.x - next.x, p.z - next.z) < 6, 'wrong station ' + kind + i);
          }
          check(length > 1000, 'short line ' + kind);
        }
        const slopes = c.stops.filter((s) => s.kind === 'ski');
        const cable = c.stops.find((s) => s.kind === 'cable');
        check(slopes.length >= 2 && cable, 'ski or cable station missing');
        for (const ski of slopes) {
          ride(ski);
          check(p.y < height(ski.x, ski.z) - 35, 'ski descent');
          ride(cable);
          check(p.y > height(cable.x, cable.z) + 35, 'cable ascent');
        }
        c.recover(p);
      }

      for (const [i, slot] of [...c.slots, c.exitPoint].entries()) {
        const guide = c.guide(p);
        check(guide && !/undefined|\{\d+\}/.test(guide), 'guidance ' + i);
        const target = new T.Vector3(slot.x, slot.y + (i === 10 ? 0 : 0.6), slot.z);
        let ready;
        if (guided) {
          c.interact(p, false);
          for (let n = 0; n < 800 && c.riding; n++) tick();
          ready = tick();
        } else ready = walk(target);
        check(
          (i === 10 || ready) && p.distanceTo(target) < 1.1,
          (guided ? 'balloon ' : 'walk ') + i + ' at ' + p.toArray(),
        );
        if (i === 10) break;
        check(!c.exitOpen && !c.enterExit(c.exitPoint), 'early portal');
        c.advance();
        check(c.steps === i + 1, 'progress ' + i);
        if (c.checkpoint) c.solveCheckpoint();
        if (i === 4) {
          c.recover(p);
          check(c.steps === 5 && p.distanceTo(target) < 1.1, 'recovery at glacier');
        }
      }
      check(rescued.length === 1 && rescued[0] === plan.animal, 'rescue');
      check(c.exitOpen && c.enterExit(p) && c.finished && !c.enterExit(p), 'portal');
    } finally {
      c.dispose();
    }
    check(camera.fov === 45 && camera.far === 100, 'camera cleanup');
    check(
      scene.fog === fog && scene.background === background && scene.children.length === children,
      'scene cleanup',
    );
  }
}
