import * as T from 'three';

const { sin, cos, PI } = Math;
const { smoothstep } = T.MathUtils;
const heights = { peaks: 8, reef: -10, gorge: 6, jungle: -4 };
const destinations = Object.keys(heights);
export const signDistance = 18;

export function forward(yaw) {
  return new T.Vector3(sin(yaw), 0, -cos(yaw));
}
export function right(yaw) {
  return new T.Vector3(cos(yaw), 0, sin(yaw));
}

// Integrate the heading along the track. Only the first four metres are shared.
// Distance is measured from the switch, independently of the train speed.
function branch(start, turn, name, index) {
  const size = 90 + (index % 3) * 6;
  const bearing = start.yaw + turn;
  const yaw = T.MathUtils.clamp(bearing * 0.66, -1.02, 1.02);
  const points = [start.position.clone()];
  for (let d = 1; d <= size; d++) {
    const s = d - 0.5;
    const angle = start.yaw + turn * smoothstep(s, 4, 13) + (yaw - bearing) * smoothstep(s, 55, size - 8);
    const p = points[d - 1].clone().add(forward(angle));
    p.y = start.position.y + heights[name] * smoothstep(d, 18, size - 18);
    points.push(p);
  }
  const curve = new T.CatmullRomCurve3(points);
  const at = (d) => curve.getPoint(T.MathUtils.clamp(d / size, 0, 1));
  const tangent = (d) => curve.getTangent(T.MathUtils.clamp(d / size, 0, 1));
  return { name, size, at, tangent, sign: at(signDistance), end: { position: points[size], yaw } };
}

export function buildRailway(questions, level) {
  let station = { position: new T.Vector3(), yaw: 0 };
  const stops = [station];
  const forks = [];
  // The train can only leave on a valid answer. Build just its next junction,
  // but give all visible alternatives separate lines and distant destinations.
  const firstPair = questions[0].choices[0] > questions[0].value ? ['peaks', 'reef'] : ['reef', 'peaks'];
  const trip = [
    ...firstPair,
    'gorge',
    'jungle',
    firstPair[1],
    'gorge',
    firstPair[0],
    'jungle',
    ...firstPair,
  ];
  for (const [i, q] of questions.entries()) {
    const n = q.choices.length;
    const winner = q.choices.indexOf(q.value + 1);
    const others = destinations.filter((d) => d !== trip[i]);
    const tracks = q.choices.map((_, k) => {
      const name =
        k === winner
          ? trip[i]
          : i === 0
            ? firstPair[1]
            : others[(i + level + (k < winner ? k : k - 1)) % others.length];
      const turn = (((2 * k) / (n - 1) - 1) * [0, 0, 46, 54, 60][n] * PI) / 180;
      return branch(station, turn, name, i);
    });
    forks.push(tracks);
    station = tracks[winner].end;
    stops.push(station);
  }
  return { stops, forks };
}
