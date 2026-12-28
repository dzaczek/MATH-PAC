import { CatmullRomCurve3, Curve } from 'three';
import { group, glow, V } from './expedition.js';
import { toys, ink, honey, milk, coral, mint, grape } from './tiny-art.js';

const { PI, sin } = Math;
const knots = [
  [-69, 0, -21],
  [-68, 5, -11],
  [-68, 9, 13],
  [-62, 10, 32],
  [-50, 11, 34],
  [-36, 11, 31],
  [-35, 10, 21],
  [-35, 6, 0],
  [-35, 0, -18],
  [-36, 6, -34],
  [-42, 15, -32],
  [-40, 19, -9],
  [-34, 21, 20],
  [-28, 23, 29],
  [-12, 23, 29],
  [0, 23, 28],
  [16, 23, 28],
  [23, 23, 23],
  [23, 23, 13],
  [25, 23, -7],
  [30, 22, -31],
  [44, 19, -43],
  [70, 16, -44],
  [83, 10, -32],
  [81, 0, -7],
  [77, 5, 0],
  [69, 13, -5],
  [45, 16, -7],
  [29, 14, -4],
  [23, 12, 8],
  [23, 10, 19],
  [27, 5, 31],
  [31, 0, 39],
  [39, 4, 43],
  [46, 12, 36],
  [40, 14, 30],
  [28, 12, 28],
  [13, 10, 28],
  [0, 10, 28],
  [-18, 9, 30],
  [-38, 6, 37],
  [-59, 4, 40],
  [-69, 3, 33],
  [-72, 3, 10],
  [-71, 3, -12],
  [-69, 3, -33],
  [-64, 4, -35],
  [-65, 3, -27],
].map((a) => new V(...a));
const curve = new CatmullRomCurve3(knots, true);
curve.arcLengthDivisions = knots.length * 60;
const lengths = curve.getLengths();
export const stations = [0, 8, 24, 32].map((i) => ({ pos: knots[i], distance: lengths[i * 60] }));
// Step out beside the carriage, clear of the locomotive on curved platforms.
export function disembark(p, station) {
  p.copy(stations[station].pos);
  p.y += 0.6;
  if (station === 1) p.x += 3.2;
  else if (station === 2) p.x -= 3.2;
  else p.z += 2.68;
}
const total = curve.getLength();
const at = (d) => curve.getPointAt((((d % total) + total) % total) / total);
// The engine passes the switch only after the passenger reaches the quiz.
const split = (stations[2].distance + stations[3].distance) / 2 + 5;
const merge = stations[3].distance - 2;
function gold(d) {
  const p = at(d);
  if (d > split && d < merge) {
    const arc = sin((PI * (d - split)) / (merge - split)) ** 2;
    p.x += 3 * arc;
    p.y += 13 * arc;
  }
  return p;
}
// Measure the extra length of the viaduct so couplings stay together uphill.
class Viaduct extends Curve {
  getPoint(t) {
    return gold(split + t * (merge - split));
  }
}
const viaduct = new Viaduct(),
  span = viaduct.getLength(),
  extra = span - (merge - split);
function upper(d) {
  if (d < split) return at(d);
  if (d > split + span) return at(d - extra);
  return viaduct.getPointAt((d - split) / span);
}
const passenger = (d, path = at) => path(d).add(new V(0, 2.1, 0));
export const ticket = (i) => passenger((stations[i].distance + stations[i + 1].distance) / 2);
export const railMap = Array.from({ length: 133 }, (_, i) => at((total * i) / 132));
export const branchMap = Array.from({ length: 25 }, (_, i) => gold(split + ((merge - split) * i) / 24));

function buildTrack(root) {
  const sections = [];
  const n = Math.ceil(total / 0.87);
  function position(i, offset, up, path = at) {
    const d = (total * i) / n,
      p = path(d),
      dir = path(d + 0.1).sub(path(d - 0.1));
    return p.add(new V(dir.z, 0, -dir.x).normalize().multiplyScalar(offset)).add(new V(0, up, 0));
  }
  let k;
  for (const path of [at, gold]) {
    const first = path === at ? 0 : Math.floor((split * n) / total);
    const last = path === at ? n : Math.ceil((merge * n) / total);
    for (let i = first; i < last; i++) {
      if ((i - first) % 12 === 0) {
        const node = group(root);
        k = toys(node);
        sections.push({ node, k, centre: path((total * (i + 6)) / n) });
      }
      for (const s of [-1, 1]) {
        const colour =
          path === gold
            ? glow(0xffcb29)
            : (i * total) / n > split && (i * total) / n < merge
              ? 0x227ef5
              : 0xffd368;
        k.beam(
          position(i, s * 0.84, 0.4, path),
          position(i + 1, s * 0.84, 0.4, path),
          0.16,
          colour,
          'box',
          0.19,
        );
      }
      k.beam(
        position(i, -1.34, 0.16, path),
        position(i, 1.34, 0.16, path),
        0.23,
        path === gold ? honey : i % 3 ? 0x844039 : 0xbf6d36,
        'box',
        0.48,
      );
      const p = path((total * i) / n);
      if (i % 9 === 0 && p.y > 4.5) {
        k.piece('star', glow(0xffd951), p.x, p.y - 0.77, p.z, 1.31, 1.31, 0.26);
      }
    }
  }
  for (const s of sections) s.k.bake();
  const signs = toys(root);
  for (const [i, { pos: p }] of stations.entries()) {
    signs.piece('ring', glow(0xffcf38), p.x, p.y + 0.13, p.z, 7.9, 7.9, 5, 0, PI / 2);
    const x = p.x + (i % 2 ? 3.86 : -3.86);
    signs.piece('log', ink, x, p.y + 2, p.z, 0.26, 4);
    signs.piece('soft', 0x163872, x, p.y + 4, p.z, 2.8, 2.54, 0.48);
    signs.piece('star', glow(0xffdf54), x, p.y + 4, p.z + 0.27, 2, 2, 0.13);
  }
  signs.bake();
  return (p, on) => {
    for (const { node, centre: c } of sections) {
      const cut = !on && c.y > p.y + 1 && Math.abs(c.x - p.x) < 6.5 && c.z > p.z - 4 && c.z < p.z + 24;
      if (node.userData.cut === cut) continue;
      node.userData.cut = cut;
      for (const m of node.children) {
        m.material.transparent = cut;
        m.material.opacity = cut ? 0.12 : 1;
        m.material.depthWrite = !cut;
        m.material.needsUpdate = true;
      }
    }
  };
}

function wagon(root, i) {
  const node = group(root),
    k = toys(node),
    b = k.piece;
  const color = [coral, mint, grape, honey][i];
  b('soft', ink, 0, 0.76, 0, 2.49, 0.54, 3.8);
  b('soft', color, 0, 1, 0, 2.34, 0.25, 3.67);
  for (const s of [-1, 1]) {
    for (const z of [-1.17, 1.17]) {
      b('log', ink, 1.13 * s, 0.54, z, 1.13, 0.37, 1.13, PI / 2);
      b('log', coral, 1.34 * s, 0.54, z, 0.79, 0.07, 0.79, PI / 2);
      b('oval', honey, 1.39 * s, 0.54, z, 0.18, 0.35, 0.35);
    }
    b('log', ink, 0, 0.74, s * 1.98, 0.24, 0.68, 0.24, 0, PI / 2);
  }
  if (!i) {
    b('log', coral, 0, 1.75, 0.65, 1.58, 2.42, 1.58, 0, PI / 2);
    for (const z of [-0.3, 1.12, 1.82]) b('log', honey, 0, 1.75, z, 1.66, 0.14, 1.66, 0, PI / 2);
    b('log', glow(0xfff396), 0, 1.83, 1.94, 0.97, 0.16, 0.97, 0, PI / 2);
    b('log', ink, 0, 2.8, 0.85, 0.58, 1.27);
    b('log', honey, 0, 3.35, 0.85, 0.97, 0.26);
    b('soft', 0x136ca6, 0, 2, -1.14, 2.18, 2, 1.48);
    for (const s of [-1, 1]) b('soft', glow(0x9cfff7), s * 1.09, 2.42, -1.14, 0.11, 0.84, 0.9);
    b('soft', coral, 0, 3.18, -1.14, 2.67, 0.43, 1.77);
    b('star', honey, 0, 2.17, -1.91, 1.05, 1.05, 0.14);
  } else {
    for (const s of [-1, 1]) {
      b('soft', color, s * 1.08, 1.33, 0, 0.24, 0.69, 3.61);
      b('soft', honey, s * 1.08, 1.71, 0, 0.27, 0.11, 3.6);
      b('soft', color, 0, 1.33, s * 1.66, 2.24, 0.75, 0.22);
    }
    if (i === 2) for (let j = -1; j < 2; j++) b('oval', [milk, coral, honey][j + 1], 0, 1.73, j, 0.99);
    if (i === 3) b('star', glow(0xffda49), 0, 2.08, 0, 2, 2, 0.54);
  }
  k.bake();
  return node;
}

export function railway(root) {
  const track = buildTrack(root);
  const cars = [0, 1, 2, 3].map((i) => wagon(root, i));
  const puffs = Array.from({ length: 5 }, () => {
    const node = group(root),
      k = toys(node);
    k.piece('oval', milk, 0, 0, 0, 1);
    k.bake();
    return node;
  });
  let d = 0,
    end = 0,
    station = 0,
    path = at;
  function draw(p, time) {
    track(p, end > d);
    cars.forEach((car, i) => {
      const u = d + 4.18 * (1 - i);
      car.position.copy(path(u));
      car.position.y += 0.39;
      car.lookAt(car.position.clone().add(path(u + 1).sub(path(u - 1))));
    });
    puffs.forEach((ball, i) => {
      const f = (time * 1.2 + i * 0.2) % 1;
      ball.position.copy(path(d + 5 - 3.1 * f));
      ball.position.y += 4 + f * 3;
      ball.position.x += sin(4 * f) * 0.44;
      ball.scale.setScalar(0.29 + 0.61 * sin(f * PI));
    });
  }
  return {
    get moving() {
      return d < end;
    },
    draw,
    switchTrack(branch) {
      if (branch === 1 && path === at && d < split) {
        path = upper;
        end += extra;
      }
    },
    park(i) {
      path = at;
      station = i;
      d = end = stations[i].distance;
    },
    leave(i) {
      path = at;
      d = stations[i].distance;
      station = (i + 1) % stations.length;
      end = stations[station].distance || total;
    },
    step(p, dt) {
      d = Math.min(end, d + dt * 13);
      p.copy(passenger(d, path));
      if (d === end) {
        disembark(p, station);
      }
    },
    stop() {
      end = d;
    },
  };
}
