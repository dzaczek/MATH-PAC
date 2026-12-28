import { MathUtils } from 'three';
import { expedition, group, flat } from './expedition.js';
import { t } from './i18n.js';
import { at, floor, slotsAt, entries, castleRoute } from './malbork-route.js';
import { malborkLand } from './malbork-land.js';
import { malborkMiddle } from './malbork-middle.js';
import { malborkHigh } from './malbork-high.js';
import { malborkVault } from './malbork-vault.js';
import { malborkMachines } from './malbork-machines.js';
import { heraldry, shieldHunt } from './malbork-guide.js';

const crank = at(-4, 55),
  bell = at(-89, -79),
  plate = at(0, -8);
const { smoothstep } = MathUtils;

export function createMalbork(scene, index, team, rescue) {
  let state;
  const course = expedition(scene, index, team, rescue, {
    kind: 'malbork',
    spawn: at(0, 104, 0.6),
    slots: slotsAt.map(([x, z]) => at(x, z)),
    exitPoint: at(0, -95, 0.6),
    sky: 0x84d8ff,
    fog: 0xffe6c6,
    near: 68,
    far: 240,
    build({ root, steps, goal, slots, spawn }) {
      const outside = group(root),
        inside = group(root);
      const regions = [malborkLand(outside), malborkMiddle(outside), malborkHigh(outside)];
      const machines = malborkMachines(outside);
      const vault = malborkVault(inside, outside);
      const route = castleRoute([...regions, vault, machines].flatMap((region) => region.blocks));
      const hunt = shieldHunt(root),
        signs = heraldry(root, machines, hunt);
      let underground = false,
        guided = false,
        checkpoint = null,
        bridge = false,
        gate = false,
        rang = false,
        box = 3;
      let height = 0,
        speed = 0,
        here = spawn,
        aim = slots[0],
        lastLayout = '',
        cue = null;
      function layout() {
        const key = [machines.bridgeReady, machines.gateReady, vault.unlocked, Math.round(box), gate].join(
          '/',
        );
        if (lastLayout === key) return;
        lastLayout = key;
        route.rebuild(
          machines.bridgeReady,
          machines.gateReady,
          vault.unlocked,
          gate ? null : Math.round(box),
        );
      }
      function changeFloor(down) {
        underground = down;
        outside.visible = !down;
        inside.visible = down;
        scene.background.set(down ? 0x17142d : 0x84d8ff);
        scene.fog.color.set(down ? 0x392247 : 0xffe6c6);
        scene.fog.near = down ? 28 : 68;
        scene.fog.far = down ? 105 : 240;
        height = speed = 0;
        guided = false;
      }
      function pushing(p) {
        return steps() === 5 && !gate && Math.abs(p.x) < 1.32 && p.z >= box + 1.45 && p.z <= box + 2.52;
      }
      function task(p) {
        if (steps() === 3 && !bridge && flat(p, crank) < 4) return 'bridge';
        if (steps() === 7 && !rang && flat(p, bell) < 5) return 'bell';
        if (underground && flat(p, entries[1]) < 3.6) return 'up';
        if (!underground && steps() >= 8 && flat(p, entries[0]) < 3.6) return 'down';
        return '';
      }
      function objective(p) {
        if (underground) {
          if (steps() === 10) return entries[1];
          if (steps() === 9 && !vault.unlocked) return vault.target ?? vault.plates[vault.count] ?? p;
        } else {
          if (steps() === 3 && !machines.bridgeReady) return crank;
          if (steps() === 5 && !machines.gateReady)
            return gate ? plate : pushing(p) ? plate : at(0, box + 2);
          if (steps() === 7 && !rang) return bell;
          if (steps() === 8 || steps() === 9) return entries[0];
        }
        return goal();
      }
      function update(p) {
        here = p;
        layout();
        const dest = objective(p);
        aim = pushing(p) ? plate : route.waypoint(p, dest);
      }
      const pending = () => (bridge && !machines.bridgeReady) || (gate && !machines.gateReady);
      function command(key) {
        return {
          bridge: '⚙️ ' + t('malBridge'),
          bell: '🔔 ' + t('malBell'),
          up: '☀️ ' + t('malUp'),
          down: '🔥 ' + t('malDown'),
        }[key];
      }
      changeFloor(false);
      update(spawn);
      state = {
        get shieldCount() {
          return hunt.count;
        },
        get underground() {
          return underground;
        },
        get guided() {
          return guided;
        },
        get checkpoint() {
          return checkpoint;
        },
        get airborne() {
          return height > 0;
        },
        get actionLabel() {
          return command(task(here));
        },
        get switchLabel() {
          return guided ? 'Ⅱ ' + t('engineStop') : '🦅 ' + t('malFalcon');
        },
        target: () => aim,
        takeCue() {
          const sound = cue;
          cue = null;
          return sound;
        },
        guide(p) {
          const action = task(p);
          if (action) return 'F · ' + command(action);
          if (!guided && hunt.near(p)) return '⤒ ' + t('malJump');
          if (pending()) return '⚙️ ' + t('unlocked');
          if (steps() === 3 && !bridge) return t('malBridge');
          if (steps() === 5 && !gate) return t('crate');
          if (steps() === 7 && !rang) return t('malBell');
          if (underground && steps() === 9 && !vault.unlocked)
            return t('malPlate', Math.min(3, vault.count + 1));
          if (!underground && (steps() === 8 || steps() === 9)) return t('malDown');
          if (steps() === 10) return t(underground ? 'malUp' : 'enterExit');
          return t('nextNum', index * 10 + steps() + 1);
        },
        interact(p, alt) {
          if (alt) {
            guided = !guided;
            update(p);
            return;
          }
          const action = task(p);
          if (!action) return;
          guided = false;
          if (action === 'bridge') checkpoint = 'lock';
          else if (action === 'bell') {
            machines.ring();
            rang = true;
            cue = 'bell';
          } else {
            changeFloor(action === 'down');
            p.copy(entries[Number(underground)]);
            p.x += underground ? 4 : -4;
            p.y += 0.6;
            cue = 'switch';
          }
          update(p);
        },
        solveCheckpoint() {
          if (checkpoint === 'lock') {
            bridge = true;
            machines.setBridge(true);
            cue = 'switch';
          }
          checkpoint = null;
          update(here);
        },
        advance(n) {
          guided = false;
          if (n === 9) checkpoint = 'treasure';
          update(here);
        },
        recover(p) {
          changeFloor(steps() >= 9);
          p.copy(slots[steps() - 1] ?? spawn);
          p.y = floor(p.x, p.z) + 0.6;
          update(p);
        },
        move(p, d, jump, dt) {
          update(p);
          if (d.x || d.z || jump) guided = false;
          let dx = d.x * 1.65,
            dz = d.z * 1.65;
          const dest = objective(p);
          const actionable = task(p);
          if (
            guided &&
            actionable &&
            dest === { bridge: crank, bell, down: entries[0], up: entries[1] }[actionable]
          )
            guided = false;
          if (guided && !pending()) {
            const factor = Math.min(1, (dt * 13) / Math.max(0.001, flat(p, aim)));
            dx = (aim.x - p.x) * factor;
            dz = (aim.z - p.z) * factor;
          }
          if (jump && !height) speed = 10;
          height = Math.max(0, height + (speed -= dt * 28) * dt);
          if (!height) speed = 0;
          if (route.walkable(p.x + dx, p.z)) p.x += dx;
          if (pushing(p) && dz < 0 && p.z + dz < box + 2) {
            box = p.z + dz - 2;
            if (box <= -9.6) box = -10;
            p.x = MathUtils.damp(p.x, 0, 15, dt);
            machines.setCrate(0, box);
            if (box <= -10) {
              gate = true;
              machines.setGate(true);
              cue = 'switch';
            }
            layout();
          }
          if (route.walkable(p.x, p.z + dz)) p.z += dz;
          p.y = floor(p.x, p.z) + 0.6 + height;
          if (hunt.collect(p, height)) {
            course.burst(p);
            cue = 'flag';
          }
          update(p);
          return height < 0.82 && (steps() !== 7 || rang) && (steps() !== 9 || vault.unlocked);
        },
        tick(p, time, dt) {
          hunt.tick(p, time);
          if (!underground) for (const r of regions) r.tick?.(p, time, dt);
          machines.tick(p, time, dt);
          const lit = vault.count;
          vault.tick(p, time, dt, steps());
          if (vault.count > lit) cue = 'flag';
          update(p);
          signs(
            p,
            time,
            dt,
            aim,
            objective(p),
            guided,
            underground,
            steps(),
            machines.bridgeReady,
            machines.gateReady,
            vault,
          );
        },
        frame(camera, p, zoom) {
          const vista = underground ? 0 : smoothstep(p.z, 55, 104) * (1 - smoothstep(Math.abs(p.x), 8, 30));
          const abbey = underground
            ? 0
            : (1 - smoothstep(Math.abs(p.x), 9, 25)) *
              smoothstep(-p.z, 42, 55) *
              (1 - smoothstep(-p.z, 66, 79));
          camera.position.set(
            p.x,
            p.y + (10 + 5 * abbey - 1.6 * vista) * zoom,
            p.z + (14 + 16 * vista + 9 * abbey) * zoom,
          );
          camera.lookAt(p.x, p.y + (underground ? 0 : 1.75 + vista * 6.45 + abbey * 4), p.z - 3.1);
        },
      };
      return state;
    },
  });
  course.takeCue = state.takeCue;
  course.exitHint = t('malUp') + '. ' + t('enterExit');
  Object.defineProperties(course, {
    shieldCount: { get: () => state.shieldCount },
    guided: { get: () => state.guided },
    underground: { get: () => state.underground },
  });
  return course;
}
