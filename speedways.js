import * as T from 'three';
const { sin, cos, PI } = Math;
const tau = 2 * PI;
const xAxis = new T.Vector3(1, 0, 0),
  zAxis = new T.Vector3(0, 0, 1);
const blend = (f) => T.MathUtils.smoothstep(f, 0, 1);

export function rocketModel(craft) {
  const vehicle = new T.Group();
  craft.add(vehicle);
  const hull = (x, r1, r2, length, color) => {
    const m = new T.Mesh(
      new T.CylinderGeometry(r2, r1, length, 24),
      new T.MeshStandardMaterial({ color, roughness: 0.36 }),
    );
    m.rotation.z = -PI / 2;
    m.position.x = x;
    vehicle.add(m);
    return m;
  };
  hull(0, 0.66, 0.66, 3, 0xfff7da);
  hull(2, 0.66, 0.04, 1, 0xff412a);
  hull(1.23, 0.69, 0.69, 0.25, 0xff6a26);
  hull(-1.27, 0.71, 0.71, 0.38, 0xe63426);
  hull(-1.77, 0.56, 0.4, 0.54, 0x243b66);
  for (const sign of [-1, 1]) {
    const fin = new T.Mesh(
      new T.BoxGeometry(1.34, 0.16, 1.14),
      new T.MeshStandardMaterial({ color: 0xef4830 }),
    );
    fin.position.set(-1.12, -0.12, sign * 0.91);
    fin.rotation.y = -sign * 0.52;
    vehicle.add(fin);
    const window = hull(0.71, 0.28, 0.28, 0.08, 0x0d99dc);
    window.rotation.set(PI / 2, 0, 0);
    window.position.z = sign * 0.63;
  }
  const fire = hull(-2.87, 0.01, 0.46, 1.7, 0xffaa19);
  fire.material.emissive.setHex(0xfb6621);
  let time = 0;
  const tick = (dt, power = 1) => {
    time += dt;
    fire.scale.y = power * (0.94 + 0.2 * sin(time * 31));
    fire.position.x = -2.03 - 0.85 * fire.scale.y;
  };
  return { vehicle, tick };
}

function flight({ root, span, craft, height }) {
  const { vehicle, tick } = rocketModel(craft);
  span.tick = tick;
  const path = (f) =>
    new T.Vector3(
      2.6 + (span.length - 5.2) * f,
      height * blend(f) + 0.72 + 20 * sin(PI * f) ** 2,
      9 * sin(tau * f) * sin(PI * f),
    );
  for (let i = 1; i < 9; i++) {
    const f = i / 9;
    const hoop = new T.Mesh(
      new T.TorusGeometry(3, 0.11, 8, 36),
      new T.MeshBasicMaterial({ color: i % 2 ? 0xffce33 : 0x64ffee }),
    );
    hoop.position.copy(path(f));
    hoop.quaternion.setFromUnitVectors(
      zAxis,
      path(f + 0.001)
        .sub(path(f - 0.001))
        .normalize(),
    );
    root.add(hoop);
  }
  span.duration = 10.4;
  span.travel = (f, branch, reverse, climb = 0) => {
    const u = 0.55 * f + 0.45 * blend(f);
    craft.position.copy(path(u));
    craft.position.z += branch * 1.6 * sin(PI * f);
    craft.position.y += climb * 1.55 * sin(PI * f);
    const tangent = path(u + 0.001)
      .sub(path(u - 0.001))
      .normalize();
    if (reverse) tangent.negate();
    vehicle.quaternion.setFromUnitVectors(xAxis, tangent);
  };
  return path;
}

// A sideways pitch separates each loop's entrance and exit at the bottom.
function track({ root, span, craft, height, part, world }) {
  const ice = span.kind === 'frost',
    length = span.length,
    points = [];
  const point = (x, y, z) => points.push(new T.Vector3(x, y, z));
  if (ice) {
    for (let i = 0; i <= 120; i++) {
      const f = i / 120;
      point(
        length * f,
        height * blend(f) + 1.15 * sin(6 * PI * f) * sin(PI * f),
        8 * sin(4 * PI * f) * sin(PI * f),
      );
    }
  } else {
    span.centers = [world(0.27 * length, -2.4, 0), world(0.73 * length, -6.4, 0)];
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      point(f * length * 0.27, -10 * blend(f), -4 * blend(f));
    }
    for (let j = 0; j < 2; j++) {
      const x = length * (0.27 + j * 0.46);
      for (let i = 1; i <= 88; i++) {
        const f = i / 88;
        point(
          x + 7.6 * sin(tau * f),
          -10 - 4 * j + 7.6 * (1 - cos(tau * f)),
          (j ? -1 : 1) * (-4 + 8 * blend(f)),
        );
      }
      for (let i = 1; i <= 32; i++) {
        const f = i / 32;
        point(
          x + length * f * (j ? 0.27 : 0.46),
          -10 - 4 * j + (j ? height + 14 : -4) * blend(f),
          j ? -4 + 4 * blend(f) : 4 + 4 * sin(PI * f) ** 2,
        );
      }
    }
  }
  const curve = new T.CatmullRomCurve3(points);
  curve.arcLengthDivisions = 1200;
  const frame = (f) => {
    const tangent = curve.getTangentAt(f);
    const normal = zAxis.clone().cross(tangent).normalize();
    const right = tangent.clone().cross(normal);
    return { p: curve.getPointAt(f), normal, right, tangent };
  };
  const count = 440,
    frames = Array.from({ length: count + 1 }, (_, i) => frame(i / count));
  const width = ice ? 2.54 : 1.55;
  function ribbon(lo, h1, hi, h2, color) {
    const verts = [],
      indices = [];
    frames.forEach(({ p, normal, right }, i) => {
      for (const [z, y] of [
        [lo, h1],
        [hi, h2],
      ]) {
        const v = p.clone().addScaledVector(right, z).addScaledVector(normal, y);
        verts.push(v.x, v.y, v.z);
      }
      const k = i * 2;
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    root.add(
      new T.Mesh(
        geo,
        new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: ice ? 0.13 : 0.45 }),
      ),
    );
  }
  ribbon(-width, 0, width, 0, ice ? 0x78e4ff : 0x833ce2);
  for (const sign of [-1, 1]) {
    const z = sign * width;
    ribbon(z, 0, z, 0.46, ice ? 0xb7eaff : 0xff378b);
    ribbon(z - sign * 0.21, 0.46, z + sign * 0.08, 0.46, ice ? 0xffffff : 0xffcc37);
    ribbon(z * 0.75, 0.018, z * 0.79, 0.018, ice ? 0xeaffff : 0xffabde);
  }
  for (let i = 16; i < count; i += 16) {
    const { p, normal, right, tangent } = frames[i];
    for (const sign of [-1, 1]) {
      const pos = p
        .clone()
        .addScaledVector(right, sign * width)
        .addScaledVector(normal, 0.68);
      const post = part(pos.x, pos.y, pos.z, 0.14, 0.56, 0.17, i % 32 ? 0xff5d4c : 0xffdf53);
      post.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tangent, normal, right));
    }
  }
  const sled = new T.Group();
  craft.add(sled);
  part(0, 0.14, 0, 1.85, 0.21, 1.16, ice ? 0xff3932 : 0xffb024, sled);
  for (const s of [-1, 1]) part(0, 0.07, s * 0.46, 2.1, 0.13, 0.12, 0x183656, sled);
  span.duration = ice ? 12 : 17;
  span.travel = (f, branch) => {
    const u = 0.65 * f + 0.35 * blend(f);
    const { p, normal, right, tangent } = frame(u);
    if (ice) p.addScaledVector(right, branch * 1.48 * sin(PI * u));
    craft.position.copy(p);
    sled.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tangent, normal, right));
    span.seat = p.clone().addScaledVector(normal, 0.84);
  };
  return (f) => frame(f).p;
}

export function speedway(setup) {
  const { span, world } = setup;
  const path = (span.kind === 'flight' ? flight : track)(setup);
  span.trace = Array.from({ length: 121 }, (_, i) => {
    const p = path(i / 120);
    return world(p.x, p.y, p.z);
  });
  if (span.kind !== 'flight') span.position = () => world(span.seat.x, span.seat.y - 0.64, span.seat.z);
}
