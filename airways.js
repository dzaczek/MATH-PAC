import * as T from 'three';

const { PI, sin, cos } = Math;
const up = new T.Vector3(0, 1, 0);
const axis = new T.Vector3(0, 0, 1);
const smooth = (f) => T.MathUtils.smoothstep(f, 0, 1);

function ring(parent, radius, thickness, color) {
  const mesh = new T.Mesh(
    new T.TorusGeometry(radius, thickness, 6, 32),
    new T.MeshStandardMaterial({ color, roughness: 0.36 }),
  );
  parent.add(mesh);
  return mesh;
}

// Build the floor and the glass from the same moving frame as the passenger.
function skin(root, frames, radius, from, to, color, opacity = 1) {
  const vertices = [],
    indices = [];
  const count = Math.ceil((to - from) * 9);
  frames.forEach(({ center, right, normal }, i) => {
    for (let j = 0; j <= count; j++) {
      const angle = from + ((to - from) * j) / count;
      const p = center
        .clone()
        .addScaledVector(right, sin(angle) * radius)
        .addScaledVector(normal, -cos(angle) * radius);
      vertices.push(p.x, p.y, p.z);
      if (i && j) {
        const k = i * (count + 1) + j,
          a = k - count - 1;
        indices.push(a - 1, a, k, k, k - 1, a - 1);
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const surface = new T.MeshStandardMaterial({
    color,
    side: T.DoubleSide,
    roughness: 0.34,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
  });
  root.add(new T.Mesh(geo, surface));
}

function wind({ root, span, part, height }) {
  const rotors = [],
    gusts = [];
  const active = (i) => span.solved || i < 2;
  const step = (span.length - 4) / 3;
  const landing = (i) => new T.Vector3(2 + i * step, (height * i) / 3, i === 1 ? 4 : i === 2 ? -4 : 0);
  for (let i = 0; i < 4; i++) {
    const base = landing(i);
    const stand = new T.Group();
    stand.position.copy(base);
    root.add(stand);
    const rim = ring(stand, 1.76, 0.18, 0xffac20);
    rim.rotation.x = PI / 2;
    rim.material.color.setHex(active(i) ? 0xffac20 : 0x777e8a);
    const vent = new T.Mesh(
      new T.CylinderGeometry(1.82, 1.54, 0.8, 32),
      new T.MeshStandardMaterial({ color: 0x154374 }),
    );
    vent.position.y = -0.55;
    stand.add(vent);
    const rotor = new T.Group();
    stand.add(rotor);
    rotors.push({ rotor, rim });
    for (let blade = 0; blade < 6; blade++) {
      const a = (blade * PI) / 3;
      const m = part(
        0.95 * cos(a),
        0,
        0.95 * sin(a),
        1.22,
        0.13,
        0.46,
        blade % 2 ? 0x44f6ef : 0xf7ffff,
        rotor,
      );
      m.rotation.y = -a;
    }
    const hub = new T.Mesh(
      new T.CylinderGeometry(0.42, 0.42, 0.33, 16),
      new T.MeshStandardMaterial({ color: 0xff7c28 }),
    );
    stand.add(hub);
    for (let k = 0; k < 8; k++) {
      const v = part(0, 0, 0, 0.065, 0.75, 0.065, 0x68edff, stand);
      v.visible = active(i);
      gusts.push({ v, k, i });
    }
  }
  let time = 0;
  span.tick = (dt) => {
    time += dt;
    rotors.forEach(({ rotor, rim }, i) => {
      if (active(i)) {
        rotor.rotation.y += dt * 6;
        rim.material.color.setHex(0xffac20);
      }
    });
    for (const { v, k, i } of gusts) {
      v.visible = active(i);
      if (!v.visible) continue;
      const f = (time * 0.85 + k / 8) % 1;
      const a = time * 2 + k * 2.4;
      v.position.set(1.42 * cos(a), 0.45 + f * 5, 1.42 * sin(a));
      v.scale.y = 0.98 * sin(PI * f);
    }
  };
  span.duration = 7.6;
  return (f) => {
    const n = Math.min(2, Math.floor(f * 3)),
      t = f * 3 - n;
    const p = landing(n).lerp(landing(n + 1), smooth((t - 0.18) / 0.72));
    p.y += 0.16 + 5.25 * sin(PI * t);
    return p;
  };
}

export function airway(setup) {
  const { root, span, craft, height, part, world } = setup;
  const { kind, length } = span;
  let sample;
  if (kind === 'fan') {
    sample = wind(setup);
    span.travel = (f) => craft.position.copy(sample(f));
  } else {
    const tunnel = kind === 'tunnel',
      mail = kind === 'mail';
    const radius = tunnel ? 1.95 : mail ? 1.23 : 1.04;
    const trim = tunnel ? 0xffc15e : mail ? 0x00dfed : 0xffbf22;
    const shell = tunnel ? 0x375681 : mail ? 0x2353a1 : 0xef3786;
    // End tangents meet both decks horizontally.
    const points = Array.from({ length: 65 }, (_, i) => {
      const f = i / 64;
      const bulge = sin(PI * f) ** 2;
      const z = mail ? 6 * bulge : (tunnel ? 5.2 : 6.3) * sin(2 * PI * f) * sin(PI * f);
      const y = height * smooth(f) + (mail ? 7.2 * bulge : tunnel ? -2 * bulge : 0);
      return new T.Vector3(f * length, y + radius, z);
    });
    const curve = new T.CatmullRomCurve3(points);
    function frame(f) {
      const center = curve.getPointAt(f),
        tangent = curve.getTangentAt(f);
      const right = tangent.clone().cross(up).normalize();
      const normal = right.clone().cross(tangent);
      return { center, tangent, right, normal };
    }
    const frames = Array.from({ length: 121 }, (_, i) => frame(i / 120));
    const lip = tunnel ? 1.18 : mail ? 0.79 : 1.38;
    skin(root, frames, radius, -lip, lip, shell);
    for (const sign of [-1, 1]) skin(root, frames, radius, sign * lip, sign * (lip + 0.095), trim);
    skin(
      root,
      frames,
      radius,
      lip + 0.095,
      2 * PI - lip - 0.095,
      mail ? 0x68efff : 0x83dcff,
      tunnel ? 0.14 : 0.18,
    );
    const ribs = [];
    const lamps = new T.Group();
    root.add(lamps);
    const lampMaterial = new T.MeshStandardMaterial({ color: 0x56628d });
    if (tunnel) {
      span.tick = (dt) => {
        if (!span.solved) return;
        lampMaterial.color.setHex(0xffdd59);
        lampMaterial.emissive.setHex(0xffb429);
        lampMaterial.emissiveIntensity = Math.min(1.6, lampMaterial.emissiveIntensity + dt * 2);
      };
    } else if (!mail) {
      const shutter = new T.Mesh(
        new T.CircleGeometry(radius, 32),
        new T.MeshStandardMaterial({ color: 0x7233ab, side: T.DoubleSide }),
      );
      const stop = frames[60];
      shutter.position.copy(stop.center);
      shutter.quaternion.setFromUnitVectors(axis, stop.tangent);
      root.add(shutter);
      span.tick = (dt) => {
        if (!span.solved) return;
        shutter.scale.setScalar(Math.max(0, shutter.scale.x - dt * 3));
        shutter.visible = shutter.scale.x > 0;
      };
    } else {
      span.tick = () => {
        if (span.solved) for (const rib of ribs) rib.material.emissive.setHex(0x00b389);
      };
    }
    for (let i = 0; i <= 120; i += 10) {
      const { center, tangent } = frames[i];
      const rib = ring(root, radius + 0.025, i % 120 === 0 ? 0.19 : 0.075, i % 20 === 0 ? trim : shell);
      rib.quaternion.setFromUnitVectors(axis, tangent);
      rib.position.copy(center);
      ribs.push(rib);
      if (tunnel) {
        for (const sign of [-1, 1]) {
          const pos = center.clone().addScaledVector(frames[i].right, sign * 2.12);
          part(pos.x, pos.y - 1.42, pos.z, 0.56, 3.54, 0.56, 0x363064);
          const lamp = part(pos.x, pos.y + 0.41, pos.z, 0.54, 0.74, 0.54, 0xffbe44, lamps);
          if (i >= 40) lamp.material = lampMaterial;
        }
      }
    }
    if (mail) {
      for (const sign of [-1, 1]) {
        const end = ring(craft, 0.91, 0.12, 0xff5436);
        end.position.z = 0.83 * sign;
      }
      part(0, -0.7, 0, 1.1, 0.19, 1.85, 0xf05439, craft);
      for (const sign of [-1, 1]) {
        part(0.88 * sign, 0, 0, 0.11, 0.14, 1.72, 0xffcf4f, craft);
        part(0.96 * sign, 0, 0, 0.08, 0.72, 1.08, 0xfff8dd, craft);
        for (const half of [-1, 1])
          part(1.016 * sign, 0.14, 0.245 * half, 0.045, 0.064, 0.61, 0xe74136, craft).rotation.x =
            -half * 0.58;
      }
    }
    span.duration = tunnel ? curve.getLength() / 7 : mail ? 4.7 : 5.7;
    sample = (f) => frame(f).center.addScaledVector(up, -radius);
    span.travel = (f) => {
      const u = tunnel ? f : mail ? smooth(f) : f * (0.57 + 0.43 * f);
      const { center, tangent } = frame(u);
      if (mail) {
        craft.position.copy(center);
        craft.quaternion.setFromUnitVectors(axis, tangent);
      } else craft.position.copy(center).addScaledVector(up, -radius);
      for (const rib of ribs) rib.visible = rib.position.distanceToSquared(center) > 2.1;
    };
    if (mail) span.position = () => world(craft.position.x, craft.position.y - 0.64, craft.position.z);
  }
  span.tick(0);
  span.trace = Array.from({ length: 41 }, (_, i) => {
    const p = sample(i / 40);
    return world(p.x, p.y, p.z);
  });
}
