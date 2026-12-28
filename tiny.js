import { MathUtils } from 'three';
import { expedition, group, glow, V, flat } from './expedition.js';
import { t } from './i18n.js';
import { makeRoom } from './tiny-room.js';
import { toys, wings, honey, milk } from './tiny-art.js';
import { railway, stations, railMap, branchMap, ticket, disembark } from './tiny-rail.js';

const { clamp, damp, smoothstep } = MathUtils;
const air = (x, y, z) => Object.assign(new V(x, y, z), { flying: true });
const onRail = (i) => (i === 2 ? 0 : i === 8 ? 2 : null);

function chart({ surfaces, walls, floors }) {
  const ctx = document.getElementById('map').getContext('2d');
  const x = (u) => 140 + 1.31 * u,
    z = (v) => 94 + 1.31 * v;
  const base = document.createElement('canvas');
  base.width = 280;
  base.height = 180;
  const pen = base.getContext('2d');
  pen.fillStyle = '#393458';
  pen.fillRect(0, 0, 280, 180);
  floors.forEach((f, i) => {
    pen.beginPath();
    for (const [u, v] of f) pen.lineTo(x(u * 0.2), z(v * 0.2));
    pen.closePath();
    pen.fillStyle = ['#ffd3c5', '#bedaff', '#a2e8dd', '#ffe5ae', '#dcc0ff'][i];
    pen.fill();
  });
  for (const a of surfaces) {
    pen.fillStyle = a.h < 7 ? '#cc7950' : a.h < 11 ? '#da6292' : a.h < 16 ? '#239b99' : '#8053b8';
    pen.fillRect(x(a.x - a.w / 2), z(a.z - a.d / 2), 1.31 * a.w, 1.31 * a.d);
  }
  pen.fillStyle = '#45365b';
  for (const a of walls)
    if (!a.door) pen.fillRect(x(a.x - a.w / 2) - 1, z(a.z - a.d / 2) - 1, 1.31 * a.w + 2, 1.31 * a.d + 2);
  pen.beginPath();
  railMap.forEach((p) => pen.lineTo(x(p.x), z(p.z)));
  pen.lineWidth = 5;
  pen.strokeStyle = '#483055';
  pen.stroke();
  pen.setLineDash([3, 3]);
  pen.lineWidth = 2;
  pen.strokeStyle = '#fff5c9';
  pen.stroke();
  pen.beginPath();
  branchMap.forEach((p) => pen.lineTo(x(p.x), z(p.z)));
  pen.setLineDash([]);
  pen.strokeStyle = '#c67905';
  pen.lineWidth = 4;
  pen.stroke();
  for (const { pos: p } of stations) {
    pen.fillStyle = '#331c53';
    pen.fillRect(x(p.x) - 6, z(p.z) - 6, 12, 12);
    pen.fillStyle = '#ffde48';
    pen.fillRect(x(p.x) - 4, z(p.z) - 4, 8, 8);
  }
  function dot(p, r, c, edge) {
    ctx.beginPath();
    ctx.arc(x(p.x), z(p.z), r, 0, 2 * Math.PI);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const firstRoom = t('tinyRoom', 1),
    secondRoom = t('tinyRoom', 2),
    bathroom = t('tinyBathroom'),
    hall = t('tinyHall'),
    kitchen = t('tinyKitchen'),
    living = t('tinyLiving');
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  return (p, target) => {
    const area =
      p.x < -49.5
        ? firstRoom
        : p.z > 16 && p.x > 53
          ? bathroom
          : p.x < 0 && p.z < 21
            ? secondRoom
            : p.z > 14 || p.x < 0
              ? hall
              : p.x < 25
                ? kitchen
                : living;
    ctx.drawImage(base, 0, 0);
    ctx.beginPath();
    ctx.moveTo(x(p.x), z(p.z));
    ctx.lineTo(x(target.x), z(target.z));
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);
    dot(target, 9, '#98ff65', '#165947');
    dot(p, 6, '#ed184c', 'white');
    ctx.fillStyle = '#272042';
    ctx.fillRect(58, 153, 164, 27);
    ctx.fillStyle = 'white';
    ctx.fillText(area, 140, 172, 156);
  };
}

function signs(root, slots) {
  const marker = group(root),
    k = toys(marker);
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1])
      k.piece('box', glow(i ? honey : milk), s * 0.32, 0, -0.8 * i, 0.87, 0.17, 0.35, 0, 0, 0.62 * s);
  k.bake();
  const landing = group(root),
    l = toys(landing);
  l.piece('ring', glow(0xffe042), 0, 0, 0, 3.7, 3.7, 4.4, 0, Math.PI / 2);
  l.bake();
  const hoops = [4, 7].map((i) => {
    const p = slots[i],
      node = group(root, p.x, p.y, p.z),
      h = toys(node);
    h.piece('ring', glow(0xffca34), 0, 0, 0, 6.8);
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      h.piece(
        'star',
        glow(j % 2 ? milk : 0xff7caa),
        Math.sin(a) * 3.42,
        Math.cos(a) * 3.42,
        0.09,
        0.81,
        0.81,
        0.23,
        -a,
      );
    }
    h.bake();
    return { i, node };
  });
  return (p, time, dest, steps, ground, flying, riding) => {
    for (const h of hoops) {
      h.node.visible = steps <= h.i;
      h.node.rotation.z = time * 0.38;
    }
    const dx = dest.x - p.x,
      dz = dest.z - p.z,
      r = flat(p, dest);
    marker.visible = !riding && r > 2.7;
    marker.rotation.y = Math.atan2(dx, dz);
    const a = Math.min(0.91, (3.4 + 0.23 * Math.sin(time * 3)) / Math.max(r, 0.01));
    marker.position.set(p.x + a * dx, p.y + 0.26 + clamp((dest.y - p.y) * a, -0.27, 1), p.z + a * dz);
    landing.visible = flying;
    landing.position.set(p.x, ground + 0.22, p.z);
  };
}

export function createTiny(scene, index, team, rescue) {
  const decor = group(scene);
  const room = makeRoom(decor);
  const top = (x, z) => new V(x, room.height(x, z), z);
  const slots = [
    top(-82, 22),
    top(-82, -9),
    Object.assign(ticket(0), { flying: true }),
    top(-19, -16),
    air(8, 19, 28),
    top(13, -18),
    top(57, -25),
    air(61, 23, 2),
    Object.assign(ticket(2), { flying: true }),
    top(86, 27),
  ];
  let state;
  const course = expedition(scene, index, team, rescue, {
    kind: 'tiny',
    spawn: new V(-82, 0.6, 38),
    slots,
    exitPoint: new V(30, 0.6, 45),
    sky: 0xffc7ba,
    fog: 0xffd5ec,
    near: 57,
    far: 196,
    build({ root, steps, goal, spawn }) {
      root.add(decor);
      const train = railway(root),
        butterfly = wings(root),
        map = chart(room),
        guide = signs(root, slots);
      let flying = false,
        ladder = null,
        trip = null,
        vy = 0,
        here = spawn,
        checkpoint = null,
        cue = null,
        usedPad = null,
        airborne = false;
      const station = () => {
        const required = onRail(steps());
        if (required !== null) return required;
        let best = 0;
        for (let i = 1; i < stations.length; i++)
          if (flat(here, stations[i].pos) < flat(here, stations[best].pos)) best = i;
        return best;
      };
      const atStop = () =>
        flat(here, stations[station()].pos) < 5.4 && Math.abs(here.y - stations[station()].pos.y) < 3;
      function target() {
        if (trip) return stations[trip.index].pos;
        if (!train.moving && onRail(steps()) !== null) return stations[station()].pos;
        if (steps() === 1 && !flying && here.y < 7) return new V(-82, 9, 17);
        return room.waypoint(here, goal());
      }
      function release() {
        train.stop();
        usedPad = null;
        ladder = null;
        trip = null;
        flying = false;
        vy = 0;
      }
      function flyToStation(p, i) {
        const dest = stations[i].pos;
        const path = room.route(p, dest);
        trip = {
          index: i,
          path,
          start: p.clone(),
          elapsed: 0,
          duration: Math.max(0.5, flat(p, path[0]) / 25),
        };
        flying = true;
      }
      function arrive(p, dt) {
        const { index, start, duration } = trip;
        trip.elapsed += dt;
        const a = smoothstep(trip.elapsed / duration, 0, 1),
          dest = trip.path[0];
        p.lerpVectors(start, dest, a);
        p.y += 0.6 * a + Math.min(9, 3 + flat(start, dest) * 0.23) * Math.sin(Math.PI * a);
        p.y = Math.max(p.y, room.height(p.x, p.z, p.y) + 0.6);
        if (a >= 1) {
          trip.path.shift();
          if (trip.path.length) {
            trip.start = p.clone();
            trip.elapsed = 0;
            trip.duration = Math.max(0.5, flat(p, trip.path[0]) / 25);
            return;
          }
          trip = null;
          flying = false;
          train.park(index);
          disembark(p, index);
          cue = 'flag';
        }
      }
      function walk(p, d, jump, dt, hold) {
        const floor = room.height(p.x, p.z, p.y) + 0.6;
        const underCabinet = room.underCabinet(p.x, p.z);
        const belowLintel = p.y <= 40 && room.underDoor(p.x, p.z);
        if (!flying && !ladder && d.z < 0 && !jump) {
          ladder = room.ladders.find(
            (a) => Math.abs(p.x - a.x) < 1.86 && p.z >= a.z - 0.04 && p.z < a.z + 2.18 && p.y < a.h + 0.49,
          );
        }
        if (ladder) {
          if (jump || d.x || d.z > 0) {
            ladder = null;
          } else {
            p.x = damp(p.x, ladder.x, 14, dt);
            p.z = ladder.z + 0.83;
            vy = 0;
            if (d.z < 0) p.y += 11 * dt;
            if (p.y >= ladder.h + 0.6) {
              p.set(ladder.x, ladder.h + 0.6, ladder.z - 0.77);
              ladder = null;
              cue = 'bubble';
            }
            return;
          }
        }
        if (!flying) {
          const pad = room.springs.find((v) => flat(v, p) < 2.32);
          if (!pad) usedPad = null;
          if (p.y <= floor + 0.03) {
            if (pad && (usedPad !== pad || jump)) {
              usedPad = pad;
              room.detail.bounce(pad);
              vy = 34;
              cue = 'shield';
            } else if (jump) vy = 15.8;
          }
          vy = Math.max(-28, vy - 30 * dt);
          p.y = Math.max(floor, p.y + vy * dt);
          if (p.y === floor && vy < 0) vy = 0;
        } else {
          // Ease onto the target altitude when the child is close to the right number.
          const dest = target(),
            r = flat(p, dest);
          const altitude = dest.y + (dest.flying || steps() === 10 ? 0 : 0.6);
          const goalHeight = hold ? 37 : r < 10 ? altitude : Math.max(floor + 4, p.y - 4 * dt);
          p.y += clamp(goalHeight - p.y, -16 * dt, 16 * dt);
          vy = 0;
        }
        if (underCabinet && p.y > 25) {
          p.y = 25;
          vy = 0;
        }
        if (belowLintel && p.y > 40) {
          p.y = 40;
          vy = 0;
        }
        const factor = flying ? 2.36 : 1.75;
        let dx = d.x * factor,
          dz = d.z * factor;
        const dest = target();
        if (flying && !hold && flat(p, dest) < 4 && Math.abs(p.y - dest.y) > 1.2) {
          dx *= 0.18;
          dz *= 0.18;
        }
        function step(axis, amount, min, max) {
          const old = p[axis];
          p[axis] = clamp(old + amount, min, max);
          const y = room.height(p.x, p.z, p.y) + 0.6;
          if (y > p.y + (flying ? 0.15 : 0.93)) p[axis] = old;
          else p.y = Math.max(p.y, y);
        }
        step('x', dx, -99, 99);
        step('z', dz, -56, 52);
        if (flying) {
          // A flight can clear a tall edge without the player having to time a jump.
          const obstacle = room.height(p.x + dx, p.z + dz, p.y);
          if (obstacle + 0.6 > p.y) p.y = Math.min(37, obstacle + 1.4, p.y + dt * 30);
        }
      }
      function prompt() {
        if (trip || train.moving || checkpoint || steps() === 10) return null;
        if (onRail(steps()) !== null) return 'train';
        if (flying || ladder || steps() < 2) return null;
        return goal().flying || goal().y > here.y + 4 ? 'wings' : null;
      }
      state = {
        get actionPrompt() {
          return prompt();
        },
        get airborne() {
          return airborne || flying;
        },
        get riding() {
          return train.moving;
        },
        get flying() {
          return flying;
        },
        get transferring() {
          return !!trip;
        },
        get checkpoint() {
          return checkpoint;
        },
        get actionLabel() {
          return flying ? '🪶 ' + t('landHere') : t('wings');
        },
        get switchLabel() {
          if (train.moving) return '🚂 ' + t('getOff');
          if (trip) return 'Ⅱ ' + t('engineStop');
          return atStop() ? t('trainChoice') : t('tinyStation');
        },
        target,
        takeCue() {
          const c = room.detail.takeCue();
          const sound = cue || c;
          cue = null;
          return sound;
        },
        guide(p) {
          if (train.moving) return t('trainRiding');
          if (trip) return t('towards', trip.index + 1);
          if (prompt() === 'train') return 'G · ' + (atStop() ? t('train') : t('tinyStation'));
          if (flying) return t('tinyFlight');
          if (steps() === 0 || ladder || (steps() === 1 && p.y < 8)) return t('controls');
          if (prompt() === 'wings') return 'F · ' + t('wings');
          return t('nextNum', index * 10 + steps() + 1);
        },
        interact(p, alt) {
          here = p;
          if (!alt) {
            const open = !flying;
            release();
            flying = open;
            cue = 'switch';
            return;
          }
          if (trip || train.moving) {
            release();
            flying = true;
            return;
          }
          const i = station();
          release();
          if (!atStop()) flyToStation(p, i);
          else {
            train.leave(i);
            train.step(p, 0);
          }
          cue = 'switch';
        },
        advance(n) {
          if (n === 4) checkpoint = 'wings';
          if (n === 9) checkpoint = 'train';
        },
        solveCheckpoint(branch) {
          if (checkpoint === 'train') train.switchTrack(branch);
          checkpoint = null;
        },
        recover(p) {
          release();
          const i = steps() - 1;
          const stop = onRail(i);
          if (stop !== null) {
            train.park(stop + 1);
            disembark(p, stop + 1);
          } else if (i >= 0) {
            p.copy(slots[i]);
            flying = !!slots[i].flying;
            if (!flying) p.y += 0.6;
          } else p.copy(spawn);
          here = p;
        },
        move(p, d, jump, dt, hold) {
          here = p;
          if (trip) {
            arrive(p, dt);
            return false;
          }
          if (train.moving) {
            train.step(p, dt);
            return onRail(steps()) !== null;
          }
          walk(p, d, jump, dt, hold);
          airborne = p.y > room.height(p.x, p.z, p.y) + 0.64;
          return onRail(steps()) === null;
        },
        tick(p, time) {
          room.tick(p, time);
          train.draw(p, time);
          butterfly(p, flying, time);
          const dest = target();
          guide(p, time, dest, steps(), room.height(p.x, p.z, p.y), flying, train.moving);
          map(p, dest);
        },
        frame(camera, p, zoom) {
          const bird = smoothstep(p.y, 5, 28),
            ride = train.moving ? 1 : 0;
          const vista = smoothstep(p.z, 16, 36) * (1 - smoothstep(Math.abs(p.x + 82), 6, 21)) * (1 - bird);
          const lift = (15 + bird * 7 + ride * 3 + 2 * vista) * zoom;
          camera.position.set(p.x, p.y + lift, p.z + (18 + bird * 3 + ride * 4 + 4 * vista) * zoom);
          camera.lookAt(p.x, p.y + 2.6 - bird * 3 + 4.42 * vista, p.z - 3.5);
        },
      };
      return state;
    },
  });
  course.takeCue = state.takeCue;
  Object.defineProperties(course, {
    flying: { get: () => state.flying },
    transferring: { get: () => state.transferring },
  });
  return course;
}
