import * as T from 'three';
import { t } from './i18n.js';
import { expedition, V, group, kit, glow } from './expedition.js';

const { clamp, damp, smoothstep } = T.MathUtils;

// X and Y are stick inputs. The engine independently controls travel along Z.
// A missed pickup brakes the vehicle before the marker leaves the chase view.
export function voyage(scene, index, team, rescue, { kind, sky, fog, near, far, layout, decorate }) {
  const space = kind === 'orbit';
  // Leave clearance for the hull, camera and the reef along both walls.
  const limitX = space ? 15 : 12;
  const spawn = new V(0, 0, 0);
  const slots = layout.map(([x, y, d]) => Object.assign(new V(x, y, -d), { flying: true }));
  const exitPoint = new V(0, 0, slots.at(-1).z - 21);
  return expedition(scene, index, team, rescue, {
    kind,
    spawn,
    slots,
    exitPoint,
    sky,
    fog,
    near,
    far,
    build({ root, goal, steps }) {
      const art = decorate(root, slots);
      const velocity = new V();
      const path = [spawn, ...slots, exitPoint];
      const previous = () => path[steps()];
      let engine = 0,
        started = false,
        boost = false,
        waiting = false,
        puzzle = false;
      const dots = group(root),
        lights = kit(dots);
      for (let i = 0; i < 8; i++)
        lights.piece('gem', glow(space ? 0xffdc50 : 0x84ffde), 0, 0, -0.12 * (i + 1), 0.115, 0.115, 0.008);
      lights.bake();
      function recover(p) {
        p.copy(previous());
        velocity.setScalar(0);
        engine = 0;
        started = waiting = boost = false;
      }
      function launch() {
        if (!started) {
          engine = 1;
          started = true;
        }
      }
      return {
        get aiming() {
          return waiting;
        },
        get airborne() {
          return true;
        },
        get checkpoint() {
          return puzzle ? 'flight' : null;
        },
        solveCheckpoint() {
          puzzle = false;
        },
        launch,
        get actionLabel() {
          return t(engine === 1 ? 'engineStop' : 'engineGo');
        },
        get switchLabel() {
          return t(engine === -1 ? 'engineStop' : 'engineBack');
        },
        interact(p, reverse) {
          const direction = reverse ? -1 : 1;
          started = true;
          engine = engine === direction ? 0 : direction;
          if (!engine) velocity.z = 0;
        },
        guide(p) {
          if (!started) return t('voyageStart');
          if (engine === -1) return t('voyageBack');
          if (!engine) return t('voyageHold');
          if (waiting) {
            const dx = goal().x - p.x,
              dy = goal().y - p.y;
            const [arrow, label] =
              Math.abs(dx) > Math.abs(dy)
                ? dx > 0
                  ? ['→', 'right']
                  : ['←', 'left']
                : dy > 0
                  ? ['↑', 'up']
                  : ['↓', 'down'];
            return arrow + ' ' + t(label);
          }
          if (steps() === slots.length) return t('enterExit');
          return t(space ? 'orbitGuide' : 'diveGuide');
        },
        recover,
        move(p, d, jump, dt, hold) {
          if (d.x || d.z || jump || hold) launch();
          const target = goal();
          const input = space ? 1.38 : 1.04;
          boost = space && hold;
          if (!space && jump) art.scan();
          const power = space ? (boost ? 19 : 10) : 6.8;
          velocity.x = damp(velocity.x, (input * d.x) / dt, 11, dt);
          velocity.y = damp(velocity.y, (-input * d.z) / dt, 11, dt);
          velocity.z = damp(velocity.z, -engine * power, 7, dt);
          p.x = clamp(p.x + velocity.x * dt, -limitX, limitX);
          p.y = clamp(p.y + velocity.y * dt, space ? -8 : -7, 8);
          const error = Math.hypot(target.x - p.x, target.y - p.y);
          const stop = target.z + (error > 2.65 ? 5 : 0);
          const back = Math.min(2, previous().z + 2);
          p.z = clamp(p.z + velocity.z * dt, Math.min(p.z, stop), back);
          waiting = engine === 1 && p.z <= stop + 0.001 && error > 2.65;
          if (waiting || p.z === back) velocity.z = 0;
          if (engine === -1 && p.z === back) engine = 0;
          if (engine === 1 && p.z - target.z < 5.4 && error <= 2.65) {
            p.x = damp(p.x, target.x, 14, dt);
            p.y = damp(p.y, target.y, 14, dt);
          }
          art.contact?.(p, velocity);
          return true;
        },
        advance(n) {
          art.clear(n - 1);
          waiting = false;
          if (space && n === 5) puzzle = true;
        },
        tick(p, time, dt) {
          const target = goal();
          const distance = p.distanceTo(target);
          dots.visible = distance > 5 && (space || art.scanning());
          if (dots.visible) {
            dots.position.copy(p);
            dots.lookAt(target);
            dots.rotateY(Math.PI);
            dots.scale.z = distance;
          }
          const ship = art.ship;
          ship.position.copy(p);
          ship.position.y -= space ? 0.82 : 0.61;
          ship.rotation.set(velocity.y * 0.026, -velocity.x * 0.034, -velocity.x * 0.027, 'YXZ');
          art.tick(p, time, dt, boost, velocity);
        },
        frame(camera, p, zoom) {
          const target = goal(),
            dx = target.x - p.x,
            dy = target.y - p.y;
          const close = 1 - smoothstep(p.z - target.z, 5, 20);
          // Pull back to include both the pilot and a missed gate, even in portrait.
          const span = Math.abs(dx) / (camera.aspect * Math.tan((camera.fov * Math.PI) / 360));
          const pull =
            close * Math.max(Math.hypot(dx, dy) * 0.56, Math.abs(dy) * 0.95, (0.64 * span - 8) / zoom);
          const pan = close * 0.46 * dx;
          const lift = close * 0.46 * dy;
          camera.position.set(
            p.x + pan - velocity.x * 0.075,
            p.y + lift + (space ? 3.5 : 2.55) * zoom,
            p.z + ((space ? 8.6 : 7.8) + pull) * zoom + 1.65 * (1.65 - zoom),
          );
          camera.lookAt(
            p.x + pan + (1 - close) * clamp(dx * 0.36, -4.5, 4.5),
            p.y + lift + 0.15 - (1.65 - zoom) * 1.5 + (1 - close) * clamp(dy * 0.3, -2.3, 2.3),
            p.z - 9 + close * 4,
          );
          camera.rotateZ(-velocity.x * 0.006);
        },
      };
    },
  });
}
