// Each miniature is assembled from shared atlas primitives. The slot changes
// accent colours so two excursions of the same kind can share a page.
export const bases = {
  mystery: [0x9862ee, 0x563980],
  tiny: [0xffc867, 0x964271],
  malbork: [0x93d86a, 0x7d4630],
  hungary: [0x33c8eb, 0x3271b5],
  swiss: [0x9ceb7a, 0x37926c],
  aare: [0x27e3cf, 0x307eba],
  mine: [0x685384, 0x432750],
  cloud: [0xb2edff, 0x6d9ce0],
  jungle: [0x70ca41, 0x22584b],
  sky: [0x9be354, 0x985132],
  rail: [0x90d867, 0x956042],
  river: [0x3fcaf8, 0x146bad],
  monsters: [0x85e58f, 0x36557d],
  dive: [0x36dcdb, 0x2764bb],
  orbit: [0x6a60ae, 0x292a5f],
  climb: [0x86c363, 0x805434],
  race: [0x646e8c, 0x954c30],
  castle: [0x8687ce, 0x514278],
  ice: [0xbaf4ff, 0x4288d5],
};

export function excursion(put, mode, i) {
  const red = 0xf2444f,
    gold = 0xffc526,
    dark = 0x172b4d,
    cream = 0xfff8d7,
    blue = 0x227bd4;
  const accent = i % 2 ? red : blue;
  function box(...args) {
    return put('cube', ...args);
  }
  function sphere(...args) {
    return put('ball', ...args);
  }
  function wheel(x, y, z, r) {
    put('disc', x, y, z, r, 1, r, dark).rotation.x = Math.PI / 2;
    put('disc', x, y, z + Math.sign(z) * 0.11, r * 0.52, 0.24, r * 0.52, gold).rotation.x = Math.PI / 2;
  }
  switch (mode) {
    case 'mystery':
      [0x177e93, red, 0x6053ca].forEach((c, j) => {
        const y = 0.28 + j * 0.42, x = j === 1 ? -0.16 : 0.1;
        box(x, y, 0, 1.9, 0.35, 1.15, cream);
        for (const dy of [-0.18, 0.18]) box(x, y + dy, 0, 2.06, 0.08, 1.24, c);
        box(x - 0.95, y, 0, 0.19, 0.4, 1.24, c);
        box(x + 0.57, y, 0.6, 0.21, 0.42, 0.05, gold);
      });
      sphere(0, 1.64, 0, 1.2, 1.07, 0.78, 0xa35839);
      for (const s of [-1, 1]) {
        sphere(s * 0.25, 1.68, 0.32, 0.53, 0.53, 0.19, cream);
        sphere(s * 0.25, 1.68, 0.42, 0.24, 0.27, 0.12, dark);
        put('cone', s * 0.39, 2.05, 0, 0.33, 0.4, 0.33, 0xa35839, -s * 0.4);
      }
      box(0, 1.49, 0.46, 0.18, 0.18, 0.12, gold, Math.PI / 4);
      return true;
    case 'tiny':
      box(0, 0.63, -0.3, 2.25, 1, 0.6, 0xab54a5);
      box(0, 0.38, 0.25, 2.25, 0.48, 1.15, 0xf45c90);
      for (const s of [-1, 1]) {
        box(0.99 * s, 0.73, 0.19, 0.4, 0.55, 1.3, 0xf982a9);
        sphere(s * 0.28, 1.74, 0, 0.39, 0.39, 0.22, 0xbb682d);
        sphere(s * 0.33, 0.78, 0.55, 0.31, 0.31, 0.35, 0xda8538);
      }
      sphere(0, 1.05, 0.24, 0.77, 0.94, 0.62, 0xd78a44);
      sphere(0, 1.48, 0.21, 0.94, 0.83, 0.72, 0xf8ad53);
      sphere(0, 1.37, 0.54, 0.42, 0.3, 0.2, cream);
      for (const s of [-1, 1]) sphere(0.18 * s, 1.53, 0.56, 0.11, 0.13, 0.09, dark);
      sphere(0, 1.41, 0.63, 0.13, 0.11, 0.08, dark);
      return true;
    case 'malbork':
      box(0, 0.52, 0, 2.1, 1, 0.95, 0xb2472a);
      box(0, 0.44, 0.49, 0.5, 0.88, 0.06, dark);
      box(0, 0.12, 0.87, 0.61, 0.12, 0.8, 0xda9b4e);
      for (const side of [-1, 1]) {
        const x = side * 0.79;
        box(x, 0.8, 0, 0.62, 1.58, 0.81, 0xdd7040);
        box(x, 1.18, 0.43, 0.21, 0.4, 0.06, dark);
        put('cone', x, 1.93, 0, 0.85, 0.96, 0.91, 0xad251a);
        box(x, 1.51, 0, 0.68, 0.11, 0.86, cream);
      }
      box(0, 1.43, 0, 0.06, 1.02, 0.08, dark);
      box(0.24, 1.7, 0, 0.47, 0.42, 0.12, cream);
      for (const a of [0, Math.PI / 2]) box(0.24, 1.7, 0.08, 0.28, 0.09, 0.04, dark, a);
      return true;
    case 'hungary':
      sphere(0, 0.35, 0.29, 2.45, 0.54, 0.84, red);
      sphere(0, 0.46, 0.29, 1.94, 0.36, 0.86, cream);
      sphere(0, 0.54, 0.29, 1.1, 0.32, 0.62, dark);
      box(0, 0.98, 0.62, 2, 0.08, 0.08, dark, 0.55);
      for (const s of [-1, 1])
        sphere(0.92 * s, 0.98 + 0.56 * s, 0.62, 0.56, 0.27, 0.15, gold).rotation.z = 0.55;
      box(-0.66, 0.98, -0.21, 0.06, 1.66, 0.06, dark);
      [red, cream, 0x189459].forEach((c, j) => box(-0.24, 1.72 - j * 0.21, -0.19, 0.86, 0.21, 0.08, c));
      return true;
    case 'swiss':
      put('cone', -0.5, 0.94, -0.22, 1.8, 2.1, 1.6, 0x699ec0);
      put('cone', -0.5, 1.62, -0.22, 0.71, 0.83, 0.64, cream);
      sphere(0.6, 1.36, 0.2, 1.19, 1.4, 1.19, red);
      box(0.6, 0.37, 0.2, 0.58, 0.45, 0.52, gold);
      for (const a of [0, Math.PI / 2]) box(0.6, 1.39, 0.8, 0.68, 0.21, 0.08, cream, a);
      return true;
    case 'aare':
      for (const s of [-1, 1]) {
        put('cone', s * 0.72, 0.66, -0.32, 1.36, 1.43, 1.21, 0x47875e);
        put('cone', s * 0.72, 1.16, -0.32, 0.52, 0.52, 0.51, cream);
      }
      box(0, 0.27, 0.54, 1.95, 0.36, 0.95, red);
      box(0, 0.57, 0.47, 0.12, 1.7, 0.12, dark);
      box(0.38, 1.22, 0.47, 0.83, 0.76, 0.12, red);
      for (const a of [0, Math.PI / 2]) box(0.38, 1.22, 0.56, 0.47, 0.14, 0.08, cream, a);
      return true;
    case 'dive':
      sphere(0, 0.66, 0, 2.4, 1.12, 1.1, gold);
      sphere(0.61, 0.74, 0.24, 0.93, 0.8, 0.71, blue);
      for (const x of [-0.65, -0.19]) sphere(x, 0.7, 0.53, 0.32, 0.32, 0.2, dark);
      box(-0.29, 1.35, 0, 0.19, 0.68, 0.18, gold);
      box(-0.15, 1.65, 0, 0.48, 0.19, 0.21, dark);
      box(-1.1, 0.64, 0.03, 0.19, 0.93, 0.19, red);
      return true;
    case 'mine':
      sphere(0, 0.63, -0.25, 2.38, 1.96, 1.53, 0x584463);
      box(0, 0.62, 0.55, 1.32, 1.18, 0.18, 0x201e34);
      for (const s of [-1, 1]) {
        box(s * 0.69, 0.69, 0.68, 0.22, 1.35, 0.22, 0xbb6a35);
        box(s * 0.39, 0.18, 0.91, 0.08, 0.08, 1.18, gold);
        put('cone', s * 0.98, 0.62, 0.12, 0.58, 1.3, 0.52, 0x30ffec, -s * 0.35);
      }
      box(0, 1.36, 0.71, 1.9, 0.22, 0.29, 0xff963d);
      sphere(0, 1.13, 0.77, 0.31, 0.32, 0.25, gold);
      return true;
    case 'cloud':
      for (let j = -2; j <= 2; j++) sphere(j * 0.45, 0.45, 0, 1.2, 1.36 - 0.4 * Math.abs(j), 1, cream);
      put('ring', 0, 1.17, 0.23, 0.8, 0.82, 1, gold);
      for (const s of [-1, 1])
        for (let n = 0; n < 3; n++)
          sphere(
            s * (0.99 - n * 0.09),
            1.52 - n * 0.23,
            0.26,
            1.14 - n * 0.14,
            0.28,
            0.45,
            n % 2 ? 0x4fcafc : cream,
            s * 0.53,
          );
      return true;
    case 'jungle':
      for (const x of [-0.65, 0.43]) {
        const h = x < 0 ? 1 : 1.55;
        box(x, h / 2, 0, 0.24, h, 0.28, 0x95512e);
        for (let i = 0; i < 6; i++)
          sphere(
            x + 0.43 * Math.cos(i),
            h,
            0.37 * Math.sin(i),
            1.05,
            0.51,
            0.86,
            i % 2 ? 0x218349 : 0xa1eb3f,
            0.33 * Math.cos(i),
          );
        sphere(x, h - 0.16, 0.48, 0.34, 0.39, 0.32, red);
      }
      return true;
    case 'sky':
      for (const s of [-1, 1]) {
        sphere(s * 0.79, 0.09, 0.16, 0.98, 0.44, 0.74, 0xfffcf8);
        box(s * 0.21, 0.64, 0, 0.048, 0.5, 0.048, dark);
      }
      box(0, 0.35, 0, 0.58, 0.39, 0.45, 0xbb5424);
      box(0, 0.5, 0, 0.66, 0.095, 0.5, gold);
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        sphere(0.42 * Math.cos(a), 1.41, 0.42 * Math.sin(a), 0.77, 1.58, 0.77, j % 2 ? red : cream);
      }
      box(0, 0.78, 0, 0.65, 0.17, 0.55, gold);
      return true;
    case 'rail':
      for (const a of [-1, 1]) {
        box(0, 0.15, a * 0.36, 2.4, 0.11, 0.11, dark);
        for (const x of [-0.61, 0, 0.61]) wheel(x, 0.46, a * 0.4, 0.26);
      }
      box(0, 0.65, 0, 2, 0.19, 0.84, gold);
      box(-0.54, 1.08, 0, 0.82, 0.88, 0.79, accent);
      box(-0.54, 1.56, 0, 1.05, 0.17, 0.98, dark);
      for (const a of [-1, 1]) box(-0.54, 1.17, a * 0.4, 0.49, 0.39, 0.04, cream);
      put('disc', 0.39, 0.96, 0, 0.37, 4.9, 0.37, accent).rotation.z = Math.PI / 2;
      put('disc', 0.93, 0.96, 0, 0.27, 0.54, 0.27, dark).rotation.z = Math.PI / 2;
      box(0.59, 1.46, 0, 0.26, 0.45, 0.26, dark);
      box(0.59, 1.7, 0, 0.4, 0.15, 0.4, gold);
      sphere(0.46, 1.91, 0, 0.27, 0.26, 0.32, cream);
      sphere(0.15, 2.01, 0, 0.32, 0.29, 0.42, cream);
      return true;
    case 'river':
      for (const z of [-0.76, 0.76]) box(0.13, 0.135, z, 1.23, 0.045, 0.1, cream);
      box(0, 0.36, 0, 1.6, 0.37, 0.74, 0xac552a);
      box(0, 0.54, 0, 1.88, 0.18, 0.84, gold);
      for (const s of [-1, 1]) box(s * 0.89, 0.48, 0, 0.48, 0.34, 0.7, 0xce7532, s * 0.54);
      box(-0.18, 1.15, 0, 0.1, 1.13, 0.1, dark);
      for (let j = 0; j < 5; j++)
        box(0.27 - 0.072 * j, 0.76 + j * 0.2, 0, 0.87 - 0.145 * j, 0.205, 0.12, j % 2 ? red : cream);
      box(0.05, 1.84, 0, 0.54, 0.23, 0.12, red);
      box(0.23, 0.68, 0.56, 0.11, 1.41, 0.11, 0x793f30, -0.91);
      return true;
    case 'monsters':
      for (const s of [-1, 1]) {
        sphere(0.49 * s, 0.32, 0.17, 0.63, 0.41, 0.8, 0x7046c5);
        put('cone', 0.61 * s, 1.59, 0, 0.53, 0.74, 0.53, gold, -s * 0.54);
      }
      sphere(0, 1, 0, 1.9, 1.69, 1.64, 0xa747e6);
      for (const s of [-1, 1]) {
        sphere(0.34 * s, 1.28, 0.68, 0.63, 0.72, 0.4, cream);
        sphere(0.32 * s, 1.3, 0.87, 0.27, 0.36, 0.19, dark);
      }
      box(0, 0.85, 0.77, 0.71, 0.18, 0.12, dark);
      for (const s of [-1, 1]) put('cone', s * 0.25, 0.82, 0.87, 0.19, 0.27, 0.2, cream, Math.PI);
      return true;
    case 'climb':
      for (let j = 0; j < 3; j++) {
        const x = -0.73 + 0.67 * j,
          h = 0.47 + 0.44 * j;
        box(x, h / 2, 0, 0.65, h, 0.91, 0xc97948);
        box(x, h, 0, 0.75, 0.19, 1, j === 2 ? cream : 0x9fe366);
      }
      box(0.47, 1.73, 0, 0.08, 0.78, 0.08, dark);
      box(0.76, 1.99, 0, 0.6, 0.35, 0.08, red);
      return true;
    case 'orbit':
      sphere(0.63, 0.65, -0.27, 0.86, 0.86, 0.86, gold);
      put('ring', 0.63, 0.65, -0.27, 0.67, 0.67, 0.67, 0x8be8ff).rotation.set(1.34, 0.4, 0);
      sphere(-0.3, 1.21, 0.23, 0.88, 1.72, 0.88, cream);
      put('cone', -0.3, 1.95, 0.23, 0.72, 0.75, 0.72, red);
      for (const a of [-1, 1]) box(-0.3 + 0.39 * a, 0.78, 0.22, 0.29, 0.74, 0.32, red, a * 0.46);
      sphere(-0.3, 1.32, 0.61, 0.44, 0.44, 0.2, blue);
      put('cone', -0.3, 0.35, 0.23, 0.54, 0.71, 0.54, gold, Math.PI);
      return true;
    case 'race':
      box(0, 0.7, 0, 2.08, 0.61, 0.94, red);
      box(-0.18, 1.15, 0, 1.08, 0.48, 0.81, 0x60cefe);
      box(-0.18, 1.44, 0, 1.21, 0.15, 0.87, red);
      box(-0.96, 1.1, 0, 0.24, 0.14, 1.07, gold);
      for (const a of [-1, 1]) {
        for (const s of [-1, 1]) wheel(0.67 * s, 0.5, a * 0.49, 0.36);
        box(1.04, 0.74, a * 0.27, 0.1, 0.23, 0.29, cream);
      }
      return true;
    case 'ice':
      for (const a of [-1, 1]) {
        box(-0.09, 0.22, a * 0.43, 1.85, 0.13, 0.15, dark);
        box(0.99, 0.36, a * 0.43, 0.56, 0.14, 0.15, dark, 0.56);
        for (const x of [-0.69, 0.55]) box(x, 0.42, a * 0.43, 0.16, 0.41, 0.15, red);
      }
      box(-0.13, 0.66, 0, 1.83, 0.23, 1.08, gold);
      box(-0.98, 0.93, 0, 0.19, 0.62, 1, red, 0.16);
      sphere(0, 1.2, 0, 0.96, 1.02, 1, dark);
      sphere(0.18, 1.32, 0.36, 0.65, 0.59, 0.34, cream);
      for (const a of [-1, 1]) sphere(0.18 + a * 0.13, 1.38, 0.52, 0.11, 0.13, 0.11, dark);
      sphere(0.22, 1.22, 0.55, 0.27, 0.16, 0.19, gold);
      sphere(0, 1.72, 0, 0.86, 0.49, 0.86, red);
      sphere(0, 1.98, 0, 0.24, 0.24, 0.24, cream);
      return true;
    default:
      return false;
  }
}
