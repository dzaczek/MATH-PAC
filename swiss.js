import { MathUtils } from 'three';
import { expedition, flat } from './expedition.js';
import { t } from './i18n.js';
import { point, height, places, water } from './swiss-map.js';
import { swissCoaster } from './swiss-coaster.js';
import { swissAlpine } from './swiss-alpine.js';
import { swissFood } from './swiss-food.js';
import { swissLand } from './swiss-land.js';
import { swissTowns } from './swiss-towns.js';
import { atlas, travelArt, stamps, stationSigns } from './swiss-travel.js';

const route = [
  'village',
  'cheese',
  'pasture',
  'castle',
  'glacier',
  'summit',
  'ski',
  'chocolate',
  'palace',
  'harbor',
];
const stationNames = { ski: 'swissSki', cable: 'swissCable', red: 'swissCoaster', blue: 'swissCoaster' };

export function swiss(scene, index, team, rescue) {
  const stops = [];
  const course = expedition(scene, index, team, rescue, {
    kind: 'swiss',
    spawn: point(...places.spawn, 0.6),
    slots: route.map((place) => point(...places[place])),
    exitPoint: point(...places.exit, 0.6),
    sky: 0x84d8ff,
    fog: 0xc2eaff,
    near: 85,
    far: 380,
    build({ root, goal, steps, spawn, slots }) {
      const rail = swissCoaster(root);
      const alpine = swissAlpine(root);
      const scenery = [swissLand(root, rail.nearTrack), swissFood(root), swissTowns(root), rail, alpine];
      stops.push(...rail.stops, ...alpine.stops);
      const drawMap = atlas(stops, rail.tracks);
      const signs = stationSigns(root, stops);
      const travel = travelArt(root);
      const ride = () => (rail.active ? rail : alpine.active ? alpine : null);
      const station = (p) => rail.near(p) ?? alpine.near(p);
      const label = (s) => s.icon + ' ' + t(stationNames[s.kind]);
      const destination = () => {
        const i = steps();
        if (i === 10) return t('exit');
        const key = route[i] === 'ski' ? 'slopes' : route[i];
        return (
          stamps[i] + ' ' + t('swiss' + key[0].toUpperCase() + key.slice(1)) + ' · ' + (index * 10 + i + 1)
        );
      };
      let flight = null,
        altitude = 0,
        jumpSpeed = 0,
        heading = 0,
        near = null,
        floating = false;
      const automatic = () => flight === 'guided';
      function settle(p) {
        p.x = MathUtils.clamp(p.x, -200, 200);
        p.z = MathUtils.clamp(p.z, -190, 190);
        p.y = height(p.x, p.z) + 0.6 + altitude;
        floating = !flight && !altitude && water(p.x, p.z);
        near = flight || altitude ? null : station(p);
      }

      function fly(p, d, dt, hold) {
        if (automatic()) {
          const dest = goal();
          const distance = flat(p, dest);
          const fraction = Math.min(
            1,
            (dt * (6 + 25 * MathUtils.smoothstep(altitude, 12, 30))) / Math.max(0.001, distance),
          );
          p.x += (dest.x - p.x) * fraction;
          p.z += (dest.z - p.z) * fraction;
          // Ease down on approach so short flights don't need a full climb.
          const aim = Math.min(36, flat(p, dest) * 2.7);
          altitude += MathUtils.clamp(aim - altitude, -26 * dt, 25 * dt);
          if (distance < 0.01 && altitude === 0) flight = null;
        } else if (flight === 'land') {
          altitude = Math.max(0, altitude - dt * 28);
          if (altitude === 0) flight = null;
        } else {
          const speed = (hold ? 5.8 : 3.85) * (0.2 + 0.8 * MathUtils.smoothstep(altitude, 4, 20));
          p.x += d.x * speed;
          p.z += d.z * speed;
          altitude += MathUtils.clamp((hold ? 86 : 37) - altitude, -14 * dt, 19 * dt);
        }
      }

      return {
        get actionLabel() {
          if (ride()) return t('getOff');
          if (automatic() || flight === 'land') return '';
          if (near) return label(near);
          return '🎈 ' + (steps() === 10 ? t('exit') : t('skyReturn'));
        },
        get switchLabel() {
          if (ride() || flight === 'land') return '';
          return '🎈 ' + t(flight ? 'skyLand' : 'skyFly');
        },
        get riding() {
          return !!(flight || ride() || floating);
        },
        get airborne() {
          return altitude > 0;
        },
        guide(p) {
          near = flight || ride() || altitude ? null : station(p);
          if (alpine.active?.kind === 'ski') return t('swissSlalom');
          if (ride())
            return label(alpine.active ?? { icon: '🎢', kind: rail.active }) + ' · ' + t('getOff') + ' (F)';
          if (flight === 'manual') return t('swissFlight');
          if (near) return 'F · ' + label(near);
          return (floating ? '🚤 ' : automatic() ? '🎈 ' : '') + destination();
        },
        interact(p, alt) {
          if (ride()) {
            ride().cancel(p);
          } else if (alt) {
            flight = flight ? 'land' : 'manual';
          } else {
            const stop = flight || altitude ? null : station(p);
            if (stop) {
              (rail.stops.includes(stop) ? rail : alpine).start(stop, p);
            } else flight = 'guided';
          }
          near = null;
          floating = false;
          jumpSpeed = 0;
        },
        move(p, d, jump, dt, hold) {
          if (ride()) {
            ride().move(p, d, jump, dt, hold);
            if (!ride()) settle(p);
            return !ride();
          }
          if (flight) fly(p, d, dt, hold);
          else {
            if (d.x || d.z) heading = Math.atan2(d.x, d.z);
            const speed = floating ? 3 : 2.1;
            p.x += d.x * speed;
            p.z += d.z * speed;
            if (jump && !altitude) jumpSpeed = 12;
            jumpSpeed -= dt * 30;
            altitude = Math.max(0, altitude + jumpSpeed * dt);
            if (!altitude) jumpSpeed = 0;
            const target = goal();
            if (flat(p, target) < 2.1 && altitude < 0.75) {
              const pull = 1 - Math.exp(-dt * 20);
              p.x += (target.x - p.x) * pull;
              p.z += (target.z - p.z) * pull;
            }
          }
          settle(p);
          return !flight && altitude < 0.75;
        },
        tick(p, time, dt) {
          for (const region of scenery) region.tick(p, time, dt);
          travel(p, time, flight, floating, heading, goal(), !!ride());
          signs(p, !!ride() || !!flight);
          drawMap(p, goal());
        },
        frame(camera, p, zoom) {
          if (ride()) return ride().frame(camera, p, zoom);
          // Pull back to frame the towers as the player approaches the castle gates.
          const castle = Math.min(flat(p, slots[3]), flat(p, slots[8]));
          const vista = 1 - MathUtils.smoothstep(castle, 9, 38);
          const rise = MathUtils.smoothstep(altitude, 0, 15);
          camera.position.set(
            p.x,
            p.y + (7.4 + rise * 12 + vista * 3) * zoom,
            p.z + (12 + rise * 14 + vista * 14) * zoom,
          );
          camera.lookAt(p.x, p.y + 1.85 + rise * 1.7 + vista * 5.2, p.z - 3.4 - rise * 6);
        },
        recover(p) {
          ride()?.cancel(p);
          flight = null;
          altitude = jumpSpeed = 0;
          p.copy(slots[steps() - 1] ?? spawn);
          settle(p);
        },
      };
    },
  });
  course.stops = stops;
  return course;
}
