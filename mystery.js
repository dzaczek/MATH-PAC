import { CatmullRomCurve3, MathUtils } from 'three';
import { V, flat, expedition } from './expedition.js';
import { t } from './i18n.js';
import { buildStudy } from './mystery-art.js';

// Floor-relative landmarks from the room scan, aligned with the window.
// 24 units per metre makes the 1.2-unit player five centimetres tall.
const perch = (x, h, z) => new V(x, h, z);
const feet = (v) => new V(v.x, v.y + 0.6, v.z);
const { clamp, smoothstep } = MathUtils;
const shelfZ = -36;
const shelves = [10.3, 19.5, 28.7, 37.9, 47.1];
const ladders = [-55, -37, -55, -37].map((x, i) => ({
  x,
  z: i ? -36 : -33,
  low: shelves[i],
  high: shelves[i + 1],
}));
const furniture = [
  // x, z, width, depth, top, corner radius. The sofa has a right chaise.
  [-5, 24, 62, 20, 10.6],
  [16, 7, 20, 16, 10.6],
  [-2.4, -10.9, 8, 9, 15.1],
  [-2.7, -24, 12, 12, 15.8, 6],
  [-2.7, -25.3, 7, 6, 18.4],
  [-51.6, -31, 17, 15, 10.3],
  [42.2, -23.6, 25, 25, 17.6, 12.5],
  [48.1, -40.2, 9, 9, 10.4],
  [43.4, -6, 9, 9, 10.4],
];
const books = [
  [5.7, -3.5, 8, 6, 12.6],
  [1, -16.6, 7, 5, 16],
  [-12, -25, 7.5, 7, 16],
  [-20, -22, 8, 7, 13],
  [-28, -23, 8, 7, 10.7],
  [-36, -27, 9, 7, 9.1],
  [-43, -31, 6, 7, 9.7],
  [-29, 11, 8, 6, 7.4],
  [-28, 5, 7, 6, 4],
  [-38, -19, 7, 7, 4.6],
  [-44, -22, 8, 6, 7.3],
  [32, -4, 6, 6, 4],
  [37, -6, 5, 6, 7.4],
  [42, -12, 8, 5, 14],
  [52, -35, 6, 6, 14],
  [53, -4, 6, 6, 5.4],
];
const solids = [...books, furniture[0], furniture[1], furniture[4], furniture[5]];
function supports([x, z, w, d, , radius], p) {
  if (radius) return Math.hypot(p.x - x, p.z - z) <= radius + 0.24;
  return Math.abs(p.x - x) <= w / 2 + 0.22 && Math.abs(p.z - z) <= d / 2 + 0.22;
}

export function createMystery(scene, index, team, rescue) {
  const spawn = new V(11.1, 11.2, 23);
  const path = new CatmullRomCurve3([
    new V(-48, 47.7, -36),
    new V(-43, 51, -18),
    new V(-24, 46, 4),
    new V(2, 38, 9),
    new V(24, 30, 1),
    new V(38, 23, -13),
    new V(36, 18.2, -21),
  ]);
  const slots = [
    perch(11.1, 10.6, 12.4),
    perch(-2.4, 15.1, -10.9),
    perch(-2.7, 18.4, -25.3),
    perch(-51.6, 10.3, -32.5),
    perch(-37, 19.5, shelfZ),
    perch(-55, 28.7, shelfZ),
    perch(-37, 37.9, shelfZ),
    perch(-48, 47.1, shelfZ),
    Object.assign(path.getPointAt(0.53), { flying: true }),
    perch(42.2, 17.6, -23.6),
  ];
  const exitPoint = new V(48, 18.2, -29);
  const ledges = shelves.slice(1).map((h) => [-46, -38, 34, 8, h]);
  const decks = [...furniture, ...books, ...ledges];
  // Select the highest surface crossed on the way down. A shelf overhead
  // never traps the player or snaps them to the roof of the bookcase.
  function ground(p) {
    let h = 0;
    for (const deck of decks) {
      if (deck[4] > h && deck[4] + 0.6 <= p.y + 0.32 && supports(deck, p)) h = deck[4];
    }
    return h + 0.6;
  }
  let cue;
  const course = expedition(scene, index, team, rescue, {
    kind: 'mystery',
    spawn,
    slots,
    exitPoint,
    sky: 0x7664c5,
    fog: 0xffdfdf,
    near: 77,
    far: 194,
    build({ root, steps, goal }) {
      const art = buildStudy(root, { furniture, books, ladders, ledges, path });
      let vy = 0,
        air = false,
        here = spawn,
        climbing = null,
        progress = null,
        checkpoint = null,
        landed = false;
      const atLaunch = () => steps() === 8 && here.distanceTo(feet(slots[7])) < 4 && progress === null;
      const target = () => (steps() === 8 && progress === null ? slots[7] : goal());
      function launch() {
        progress = 0;
        vy = 0;
        climbing = null;
        cue = 'switch';
      }
      function fly(p, dt) {
        // Stop precisely at the airborne number, even after a dropped frame.
        const next = progress + dt / 10;
        progress = Math.min(steps() === 8 ? 0.53 : 1, next);
        path.getPointAt(progress, p);
        if (progress === 1) {
          progress = null;
          landed = true;
          air = false;
          cue = 'flag';
        }
      }
      function climb(p, dt) {
        const l = climbing;
        p.y = Math.min(p.y + dt * 8.5, l.high + 0.6);
        p.x = l.x;
        p.z = MathUtils.lerp(l.z, shelfZ, smoothstep(p.y - 0.6, l.high - 2, l.high));
        if (p.y >= l.high + 0.6) {
          climbing = null;
          cue = 'switch';
        }
      }
      function manual(p, d, jump, dt, hold) {
        const floor = ground(p);
        if (p.y <= floor + 0.05 && vy <= 0) {
          if (d.z < 0) {
            climbing = ladders.find((l) => flat(l, p) < 2.25 && Math.abs(l.low + 0.6 - p.y) < 0.4);
            if (climbing) {
              vy = 0;
              climb(p, dt);
              return;
            }
          }
          if (jump || hold) vy = 17.6;
        }
        // Clip the two axes separately so walking into an edge slides along it.
        for (const axis of ['x', 'z']) {
          const old = p[axis];
          p[axis] = axis === 'x' ? clamp(old + d.x * 1.48, -64, 57) : clamp(old + d.z * 1.48, -44, 30);
          if ((p.x < -27 && p.z < -37.7) || (p.x < -56 && p.z > -15 && p.z < 11)) p[axis] = old;
          for (const block of solids) {
            if (p.y + 0.32 < block[4] + 0.6 && supports(block, p)) {
              const next = p[axis];
              p[axis] = old;
              if (!supports(block, p)) break;
              p[axis] = next;
            }
          }
        }
        vy = Math.max(-29, vy - dt * (hold && vy < 0 ? 18 : 30));
        const y = ground(p);
        p.y = Math.max(y, p.y + vy * dt);
        if (p.y <= y) vy = 0;
        air = p.y > y + 0.03;
      }
      function recover(p) {
        vy = 0;
        air = false;
        climbing = progress = null;
        if (steps() === 9) {
          path.getPointAt(1, p);
          landed = true;
        } else p.copy(steps() ? feet(slots[steps() - 1]) : spawn);
        here = p;
      }
      return {
        get airborne() {
          return air || !!climbing || progress !== null;
        },
        get riding() {
          return progress !== null;
        },
        get checkpoint() {
          return checkpoint;
        },
        get actionLabel() {
          return atLaunch() ? t('mysteryFly') : null;
        },
        get actionPrompt() {
          return atLaunch() ? 'plane' : null;
        },
        guide() {
          if (progress !== null) return '✈  ' + t('nextNum', index * 10 + steps() + 1);
          if (atLaunch()) return 'F · ' + t('mysteryFly');
          const ladder = ladders[steps() - 4];
          if (
            climbing ||
            (ladder && Math.abs(here.y - ladder.low - 0.6) < 0.4 && flat(here, ladder) < 3)
          )
            return '🪜 ' + t('climb') + ' ↑';
          return steps() < 2 ? t('controls') : t('nextNum', index * 10 + steps() + 1);
        },
        target,
        interact(p, alt) {
          if (!alt && atLaunch()) launch();
        },
        move(p, d, jump, dt, hold) {
          here = p;
          if (progress !== null) fly(p, dt);
          else if (climbing) climb(p, dt);
          else manual(p, d, jump, dt, hold);
          return true;
        },
        advance(n) {
          if (n === 3 || n === 6) checkpoint = n === 3 ? 'book' : 'roomStars';
        },
        solveCheckpoint() {
          checkpoint = null;
        },
        recover,
        tick(p, time) {
          art.tick(p, time, target(), ground(p) - 0.6, progress, landed, steps());
        },
        frame(camera, p, zoom) {
          const library = smoothstep(-p.x, 23, 38) * smoothstep(-p.z, 21, 31);
          const flight = progress === null ? 0 : Math.sin(progress * Math.PI);
          const rise = 13 - 7 * library + flight * 23;
          camera.position.set(p.x - 10 * flight, p.y + rise * zoom, p.z + (20 + flight * 24) * zoom);
          camera.lookAt(p.x, p.y + 1.3 + library * 1.15 - flight * 11, p.z - 4 - flight * 9);
        },
      };
    },
  });
  course.takeCue = () => {
    const result = cue;
    cue = null;
    return result;
  };
  return course;
}
