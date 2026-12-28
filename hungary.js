import { MathUtils } from 'three';
import { expedition, group, kit, glow, V } from './expedition.js';
import { t } from './i18n.js';
import { center, channel, halfWidth, danube, currents, bridges } from './danube.js';

const { clamp, damp, lerp, smoothstep } = MathUtils;
const riverPoint = (distance, x = 0, y = 0) => new V(center(distance) + x, y, -distance);

function kayak(root) {
  const hull = group(root);
  const k = kit(hull);
  const white = 0xfff3cf,
    red = 0xe42936,
    black = 0x20344c;
  // Taper both ends around the cockpit, with a white waterline and green deck.
  for (let i = -16; i <= 16; i++) {
    const u = i / 16,
      w = 1.68 * (1 - 0.95 * u * u);
    const y = 0.23 * u ** 4;
    k.piece('box', red, 0, y - 0.71, u * 2.35, w, 0.39, 0.17);
    k.piece('box', white, 0, y - 0.49, u * 2.35, w, 0.09, 0.17);
    k.piece('box', Math.abs(i) > 13 ? red : 0x088b66, 0, y - 0.39, u * 2.35, w * 0.97, 0.13, 0.17);
  }
  k.piece('oval', black, 0, -0.32, 0, 1.52, 0.23, 2.13);
  k.piece('box', black, 0, -0.18, 0.79, 1.17, 0.54, 0.24, 0, 0.2);
  for (const z of [-1.52, 1.52]) {
    for (const s of [-1, 1]) k.piece('box', white, 0, -0.23, z, 1.04, 0.05, 0.058, 0, 0, s * 0.54);
  }
  k.bake();
  const paddle = group(hull, 0, 0.01, -0.53);
  const o = kit(paddle);
  o.piece('log', black, 0, 0, 0, 0.084, 4.2, 0.084, Math.PI / 2);
  for (const s of [-1, 1]) {
    o.piece('oval', 0xffb716, s * 1.95, 0, 0, 1.18, 0.13, 0.52);
    o.piece('oval', 0xff5929, s * 1.96, 0.052, 0, 0.93, 0.049, 0.12);
    o.piece('oval', 0xffce36, s * 0.66, 0, 0, 0.29);
  }
  o.bake();
  const wash = group(root);
  const foam = kit(wash);
  for (let i = 0; i < 32; i++) {
    const u = i / 32;
    foam.piece(
      'oval',
      glow(i % 3 ? 0xc0fbff : 0xffffff),
      (i % 2 ? 1 : -1) * (0.78 + u * 1.33),
      0.066,
      4.7 * u,
      0.13 + u * 0.16,
      0.07,
      0.45,
    );
  }
  foam.bake();
  let stroke = 0;
  return (p, dt, speed, steer, boosted) => {
    stroke += dt * (speed === 0 ? 0 : 3.1 + speed * 0.28);
    hull.position.copy(p);
    const ahead = center(-p.z + 1) - center(-p.z - 1);
    hull.rotation.set(
      0.025 * Math.cos(stroke),
      -Math.atan(ahead * 0.5 + steer * 0.42),
      0.042 * Math.sin(stroke) - 0.085 * steer,
      'YXZ',
    );
    paddle.rotation.set(0.32, 0.54 * Math.cos(stroke), 0.48 * Math.sin(stroke), 'YXZ');
    wash.visible = speed > 1;
    wash.position.set(p.x, 0, p.z);
    wash.rotation.y = hull.rotation.y;
    wash.scale.set(1 + 0.05 * Math.sin(2 * stroke), 1, boosted ? 1.52 : 0.95);
  };
}

export function createHungary(scene, index, team, rescue) {
  const slots = [0, -4, 4, 0, -5, 4, -3, 4, -4, 2].map((x, i) => riverPoint(20 + 48 * i, x));
  return expedition(scene, index, team, rescue, {
    kind: 'hungary',
    slots,
    spawn: riverPoint(0, 0, 0.8),
    exitPoint: riverPoint(500, 0, 0.8),
    sky: 0x83dcff,
    fog: 0xfff3d9,
    near: 39,
    far: 151,
    build({ root, steps, goal, spawn }) {
      const paddle = kayak(root);
      const animate = danube(root, slots);
      let moving = false,
        anchored = false,
        speed = 0,
        steer = 0,
        lane = 0,
        side = 0,
        boost = 0,
        waiting = false,
        checkpoint = null;
      function launch() {
        if (!anchored) moving = true;
      }
      function board(p) {
        const d = -p.z;
        lane = p.x - center(d);
        paddle(p, 0, 0, 0, false);
      }
      board(spawn);
      return {
        launch,
        get riding() {
          return true;
        },
        get checkpoint() {
          return checkpoint;
        },
        advance(n) {
          waiting = false;
          if (n === 3 || n === 7) {
            checkpoint = n === 3 ? 'wings' : 'river';
            speed = boost = 0;
          }
        },
        solveCheckpoint() {
          checkpoint = null;
        },
        get actionLabel() {
          return '⚡ ' + t('boost');
        },
        get switchLabel() {
          return (anchored ? '▶ ' : 'Ⅱ ') + t(anchored ? 'engineGo' : 'engineStop');
        },
        interact(p, alt) {
          if (alt) {
            anchored = !anchored;
            boost = speed = 0;
          } else {
            anchored = false;
            boost = 2.7;
          }
          moving = true;
        },
        guide(p) {
          if (anchored) return 'G · ' + t('engineGo');
          if (!moving) return t('aareStart');
          if (waiting) return (goal().x > p.x ? '→ ' : '← ') + t('aareWait');
          if (!side && channel(-p.z + 11) > 0.05) return t('aareFork');
          return t('aareGuide');
        },
        recover(p) {
          p.copy(slots[steps() - 1] ?? spawn);
          p.y = 0.8;
          moving = anchored = waiting = false;
          steer = side = speed = boost = 0;
          board(p);
        },
        move(p, d, jump, dt) {
          if (d.z || d.x) launch();
          if (jump) {
            moving = true;
            anchored = false;
            boost = 2.7;
          }
          const target = goal();
          const distance = -p.z;
          steer = damp(steer, Math.sign(d.x), 8, dt);
          boost = Math.max(0, boost - dt);
          const throttle = d.z > 0 ? 3.5 : boost ? 20 : d.z < 0 ? 14 : 9;
          speed = damp(speed, !moving || anchored ? 0 : throttle, 5, dt);
          const next = Math.min(-target.z, distance + speed * dt);
          const island = Math.max(channel(next - 2), channel(next), channel(next + 2));
          lane += d.x * 1.55;
          // Carry a choice all the way around the island. Both routes rejoin
          // before the next number, so neither choice can strand the kayak.
          if (island > 0 && !side) side = Math.sign(lane) || Math.sign(d.x) || 1;
          if (!island) side = 0;
          if (side) lane = side * Math.max(side * lane, 5.9 * Math.sqrt(island));
          const limit = halfWidth(next) - 3;
          lane = clamp(lane, -limit, limit);
          for (const [at, x] of currents) {
            if (distance < at && next >= at && Math.abs(lane - x) < 2.05) boost = 2.25;
          }
          const remaining = -target.z - next;
          waiting = remaining === 0;
          if (waiting) speed = 0;
          // Catch a missed buoy by paddling sideways, even with the brake on.
          if (remaining < 1.6 && Math.abs(center(next) + lane - target.x) < 1.55)
            lane = damp(lane, target.x - center(next), 18, dt);
          p.set(center(next) + lane, 0.8, -next);
          return true;
        },
        tick(p, time, dt) {
          paddle(p, time ? dt : 0, speed, steer, boost > 0);
          animate(p, time);
        },
        frame(camera, p, zoom) {
          const d = -p.z,
            target = goal(),
            gap = Math.abs(target.x - p.x);
          const close = (1 - smoothstep(p.z - target.z, 0, 13)) * smoothstep(gap, 1, 6);
          const mid = (target.x + p.x) * 0.5;
          const eye = d - 9 * zoom;
          const tilt = close * (2 + gap * (zoom - 1) * 1.3);
          // Dip under the bridge decks, including in the taller phone view.
          const under = Math.max(
            ...bridges.map((at) => smoothstep(d - at, -9, 0) * (1 - smoothstep(d - at, 17, 28))),
          );
          const city = smoothstep(d, 310, 345) * (1 - smoothstep(d, 368, 396)) * (1 - close);
          const high = p.y + 5.25 * zoom + tilt;
          camera.position.set(
            lerp(center(eye) + 0.67 * (p.x - center(d)), mid, close) - city * 2,
            lerp(high, 4.9, under),
            -eye + close * 3 + city * 2,
          );
          camera.lookAt(
            lerp(p.x + 0.5 * (center(d + 7) - center(d)), mid, close) + city * 1.5,
            p.y - 0.25 + city * 1.65,
            p.z - 5,
          );
        },
      };
    },
  });
}
