import * as T from 'three';

const { sin, cos, PI } = Math;

// Project each edge onto the same slope used by the walker. Only the raised
// facets and snow crust extend beyond the underlying mountain.
export function ridgeCrags(group, ground) {
  const pos = [],
    rgb = [];
  const color = new T.Color();
  let seed = 414;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function face(a, b, c, tint, shade = 1) {
    color.set(tint).multiplyScalar(shade);
    for (const p of [a, b, c]) {
      pos.push(...p);
      rgb.push(color.r, color.g, color.b);
    }
  }
  const point = (x, z, h) => [x, ground(x, z) + h, z];
  function band(a, b, colors) {
    for (let i = 0; i < a.length; i++) {
      const n = (i + 1) % a.length,
        c = colors[i % colors.length];
      face(a[i], a[n], b[i], c, 0.77 + rand() * 0.21);
      face(b[i], a[n], b[n], c, 0.84 + rand() * 0.26);
    }
  }
  const white = [0xecffff, 0xc0eaff, 0x88c5fa, 0xd9faff];
  function crag(x, z, w, d) {
    const rim = Array.from({ length: 7 }, (_, i) => {
      const a = (i * PI * 2) / 7,
        r = 0.73 + 0.31 * rand();
      return [cos(a) * r * w, sin(a) * r * d];
    });
    const ring = (s, offset, h) => rim.map(([dx, dz]) => point(x + dx * s, z + dz * s + offset * d, h));
    const ledge = ring(0.82, -0.09, 0.62);
    const top = ring(0.61, -0.23, 0.81);
    band(ring(1, 0, -0.19), ledge, [0x436db7, 0x24457e, 0x172b6a, 0x457db9, 0x4777bb, 0x356aa9, 0x649bd2]);
    band(ledge, top, [0x6bbbe7, 0x4c9fdd, 0x8fe6fb]);
    band(top, ring(0, -0.25, 0.84), white);
  }
  function pine(x, z, h) {
    const y = ground(x, z);
    function ring(r, t) {
      return Array.from({ length: 7 }, (_, i) => {
        const a = (i * PI * 2) / 7;
        return [x + r * h * sin(a), y + t * h, z + r * h * cos(a)];
      });
    }
    band(ring(0.06, -0.12), ring(0.06, 0.52), [0x5b4171]);
    for (let k = 0; k < 3; k++) {
      const r = 0.31 - k * 0.058,
        t = 0.21 + k * 0.25;
      band(ring(r, t), ring(0, t + 0.48), [0x124572, 0x126a79, 0x16877c, 0x12697c]);
      band(ring(0.91 * r, t + 0.092), ring(0, t + 0.53), white);
    }
  }
  const water = [0x188ad8, 0x3ccfeb, 0x87faff, 0x3de6fc, 0x0776cd, 0x53c7ff, 0xa0fffb];
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const z = -23 - j * 2.08;
      const limit = Math.sqrt(26 ** 2 - (z + 45) ** 2);
      for (let x = 10.6; x < limit; x += 3.8) {
        if (rand() < 0.21) continue;
        crag(s * (x + rand()), z + 0.62 * rand(), 1.72 + rand(), 1.1 + 0.71 * rand());
      }
    }
    for (const [x, z, h] of [
      [5.8, -23, 3.8],
      [9.2, -25, 2.4],
      [14.5, -25, 4.4],
      [16, -26, 2.7],
      [19.1, -31, 4],
      [12.4, -34, 3.3],
      [13.7, -35, 2.5],
      [8.6, -35.8, 2.4],
      [18, -36, 3.7],
      [10.7, -21.7, 2.7],
    ]) {
      pine(x * s, z, h * (0.78 + 0.3 * rand()));
    }
    const stream = (i, j) => {
      const z = -35.6 + j * 0.4;
      const x = 7.1 + 0.45 * sin(z * 0.58 + s) + (i - 3.5) * (0.29 + 0.056 * cos(z));
      return point(x * s, z, 0.17 + 0.048 * sin(i * 7 + j * 0.41));
    };
    for (let j = 0; j < 37; j++)
      for (let i = 0; i < 7; i++) {
        const a = stream(i, j),
          b = stream(i + 1, j),
          c = stream(i, j + 1),
          d = stream(i + 1, j + 1);
        const tint = rand() < 0.054 ? 0xe9ffff : water[i];
        face(a, b, c, tint);
        face(b, c, d, tint, 0.97);
        if (j % 8 === 1) {
          const tip = stream(i + 0.5, j + 1.6 + rand() * 2.9);
          tip[1] += 0.15;
          face([a[0], a[1] + 0.09, a[2]], [b[0], b[1] + 0.09, b[2]], tip, white[i % 4]);
        }
      }
    const end = stream(3.5, 37);
    const pool = Array.from({ length: 18 }, (_, i) => {
      const a = (i * PI) / 9;
      return point(end[0] + 1.7 * cos(a), end[2] + 0.82 * sin(a), 0.13);
    });
    band(
      pool,
      pool.map(() => end),
      water,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      crag(end[0] + 1.53 * cos(a), end[2] + 0.72 * sin(a), 0.34, 0.32);
    }
    for (let j = 0; j < 18; j++) {
      const z = -23 - j * 0.7;
      const x = 7.1 + 0.45 * sin(z * 0.58 + s) + (j % 2 ? 1 : -1) * 1.55;
      crag(s * x, z, 0.54, 0.75);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  group.add(new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })));
}
