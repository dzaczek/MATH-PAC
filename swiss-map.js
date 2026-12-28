import * as T from 'three';

export const lakes = [
  { x: -62, z: 20, rx: 63, rz: 47 },
  { x: 90, z: 31, rx: 53, rz: 57 },
];

export const places = {
  spawn: [0, 141],
  village: [0, 126],
  cheese: [-65, 108],
  pasture: [-126, 75],
  castle: [-154, 0],
  glacier: [-110, -126],
  summit: [6, -165],
  ski: [48, -56],
  chocolate: [146, -65],
  palace: [160, 56],
  harbor: [66, 116],
  exit: [12, 123],
};

function shore(x, z) {
  let nearest = Infinity;
  for (const lake of lakes) {
    const dx = (x - lake.x) / lake.rx;
    const dz = (z - lake.z) / lake.rz;
    nearest = Math.min(nearest, dx * dx + dz * dz);
  }
  return nearest;
}

export const water = (x, z) => shore(x, z) <= 1;

export function height(x, z) {
  const { smoothstep } = T.MathUtils;
  const alpine = smoothstep(-z, 42, 165) * (1 - smoothstep(x, 80, 140));
  const meadow = 4.5 + 0.9 * Math.sin(x * 0.056 + z * 0.03) + 0.6 * Math.cos(z * 0.092);
  return meadow * smoothstep(shore(x, z), 1, 1.55) + alpine * 64;
}

export const point = (x, z, h = 0) => new T.Vector3(x, height(x, z) + h, z);
