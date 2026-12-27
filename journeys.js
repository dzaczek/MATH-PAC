import * as T from 'three';
const { sin, cos, PI } = Math;
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
const gold = 0xffbd30,
  blue = 0x1ac8fc,
  red = 0xe53e43,
  steel = 0x243353;
function round(parent, x, y, z, r, h, color) {
  const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 18), new T.MeshStandardMaterial({ color }));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

export function railway({ root, span, craft, part, world }) {
  const L = span.length,
    join = 0.24;
  const bend = (f) => 7.8 * sin(PI * T.MathUtils.clamp((f - join) / (1 - 2 * join), 0, 1)) ** 2;
  const path = (x, branch) => new T.Vector3(x, 0, branch * bend(x / L));
  const heading = (x, branch) => -Math.atan2(branch * (bend((x + 0.05) / L) - bend((x - 0.05) / L)), 0.1);
  span.channels = [-1, 1].map((s) =>
    Array.from({ length: 81 }, (_, i) => world((L * i) / 80, 0, s * bend(i / 80))),
  );
  const count = Math.ceil(L / 1.1),
    step = L / count;
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * step;
    for (const s of [-1, 1]) {
      if (s > 0 && (x / L < join || x / L > 1 - join)) continue;
      const z = s * bend(x / L),
        angle = heading(x, s);
      const plank = (y, offset, w, h, d, c) => {
        const m = part(x + sin(angle) * offset, y, z + cos(angle) * offset, w, h, d, c);
        m.rotation.y = angle;
      };
      plank(-0.61, 0, step * 1.52, 0.62, 2.38, steel);
      plank(-0.25, 0, 0.36, 0.15, 2.22, 0xae6842);
      for (const side of [-1, 1]) {
        plank(-0.1, side * 0.67, step * 1.55, 0.18, 0.13, 0xe8ecf1);
        if (Math.abs(z) > 1.3) plank(-0.45, side * 1.19, step * 1.53, 0.22, 0.11, s > 0 ? gold : blue);
      }
      if (i % 6 === 0) part(x, -6, z, 1.14, 11, 1.47, 0x596687);
    }
  }
  const switches = [];
  for (const sign of [-1, 1]) {
    const x = L * (sign < 0 ? join : 1 - join);
    const lever = new T.Group();
    root.add(lever);
    lever.position.set(x, 0.5, 2);
    part(0, 0.66, 0, 0.14, 1.32, 0.14, steel, lever);
    const knob = round(lever, 0, 1.34, 0, 0.3, 0.43, red);
    part(x, 0.22, 2, 0.81, 0.45, 0.82, steel);
    const blade = new T.Group();
    root.add(blade);
    blade.position.set(x, 0.025, 0);
    for (const z of [-0.64, 0.64]) part(-sign * 1.55, 0, z, 3.1, 0.08, 0.13, 0xffea70, blade);
    switches.push({ lever, knob, blade, sign });
  }
  for (const s of [-1, 1]) {
    const color = s > 0 ? gold : blue;
    for (const f of [0.37, 0.5, 0.63]) {
      const arch = new T.Mesh(
        new T.TorusGeometry(2.48, 0.21, 8, 28, PI),
        new T.MeshStandardMaterial({ color }),
      );
      arch.position.set(f * L, 0.85, bend(f) * s);
      arch.rotation.y = PI / 2 + heading(f * L, s);
      root.add(arch);
      for (const side of [-1, 1]) {
        const z = side * 2.48;
        part(
          f * L + z * sin(heading(f * L, s)),
          0.12,
          bend(f) * s + z * cos(heading(f * L, s)),
          0.48,
          1.48,
          0.48,
          color,
        );
      }
    }
  }
  const { cars, animate } = trainModel(root, craft, part);
  let selected = 1,
    throwAngle = 0;
  span.selectTrack = (s) => {
    selected = s === -1 ? -1 : 1;
  };
  span.tick = (dt) => {
    throwAngle = T.MathUtils.damp(throwAngle, span.solved ? selected : 0, 9, dt);
    for (const { lever, knob, blade, sign } of switches) {
      lever.rotation.x = 0.83 * throwAngle;
      blade.rotation.y = sign * 0.12 * throwAngle;
      if (span.solved) knob.material.color.setHex(selected > 0 ? gold : blue);
    }
  };
  span.duration = 13;
  span.travel = (f, _, reverse) => {
    const sign = reverse ? -1 : 1;
    const x = reverse ? 1.6 + f * (L - 10) : 8.4 + f * (L - 10);
    cars.forEach((car, i) => {
      const u = x - sign * i * 3.1;
      car.position.copy(path(u, selected));
      car.rotation.y = heading(u, selected) + (reverse ? PI : 0);
    });
    animate(sign * x, (reverse ? 1 - f : f) * 15);
  };
  span.position = () => world(craft.position.x, 0.83, craft.position.z);
}

export function wings({ root, span, craft, height, part, world }) {
  const path = (f) =>
    new T.Vector3(
      span.length * f,
      height * smooth(0, 1, f) + 11 * sin(PI * f),
      6 * sin(2 * PI * f) * sin(PI * f),
    );
  const feathers = [];
  for (const side of [-1, 1]) {
    const wing = new T.Group();
    craft.add(wing);
    wing.position.set(0, 0.53, 0.42 * side);
    for (let i = 0; i < 6; i++) {
      const m = new T.Mesh(
        new T.SphereGeometry(1, 12, 8),
        new T.MeshStandardMaterial({
          color: [0xffe989, 0xffc442, 0xfffdef, 0xc0fbff, 0x5bcdff, 0x7886ff][i],
        }),
      );
      m.scale.set(0.39, 0.115, 1.56 - i * 0.14);
      m.position.set(0.7 - i * 0.32, 0, side * (1.38 - i * 0.12));
      m.rotation.y = -side * (0.14 + i * 0.055);
      wing.add(m);
    }
    feathers.push({ wing, side });
  }

  for (let i = 1; i <= 12; i++) {
    const p = path(i / 13);
    for (const j of [-1, 0, 1]) {
      const m = new T.Mesh(
        new T.DodecahedronGeometry(1, 1),
        new T.MeshStandardMaterial({ color: i % 2 ? 0xffefe8 : 0xe4f6ff }),
      );
      m.position.set(p.x + j * 1.8, p.y - 2.6 - Math.abs(j) * 0.4, p.z + (i % 2 ? 1 : -1) * 8);
      m.scale.set(2.1, 1.4, 2.2);
      root.add(m);
    }
  }
  let time = 0;
  span.tick = (dt) => {
    time += dt;
    for (const { wing, side } of feathers) wing.rotation.x = side * 0.51 * sin(8 * time);
  };
  span.trace = Array.from({ length: 81 }, (_, i) => {
    const p = path(i / 80);
    return world(p.x, p.y, p.z);
  });
  span.duration = 12;
  span.travel = (f, steer, reverse, climb = 0) => {
    const p = path(f),
      weight = sin(PI * f);
    p.z += steer * 5 * weight;
    p.y += climb * weight * 4;
    craft.position.copy(p);
    craft.rotation.y = reverse ? PI : 0;
    craft.rotation.x = steer * 0.29 * weight;
  };
}

export function trainModel(root, craft, part, freight = false) {
  // The locomotive and carriages independently follow the selected rails.
  const cars = [craft, ...Array.from({ length: freight ? 4 : 2 }, () => new T.Group())];
  root.add(...cars.slice(1));
  const wheels = [];
  cars.forEach((car, i) => {
    const tint = [red, blue, gold, 0x37b998, red][i];
    part(0, 0.47, 0, 2.85, 0.29, 1.68, steel, car);
    part(0, 0.7, 0, 2.84, 0.26, 1.73, tint, car);
    for (const x of [-0.92, 0.92])
      for (const z of [-0.77, 0.77]) {
        const wheel = round(car, x, 0.3, z, 0.32, 0.19, steel);
        wheel.rotation.x = PI / 2;
        part(0, 0, 0, 0.1, 0.23, 0.49, 0xffcf56, wheel);
        wheels.push(wheel);
      }
    part(-1.5, 0.44, 0, 0.36, 0.12, 0.32, steel, car);
    if (i === 3) {
      for (const z of [-0.47, 0, 0.47]) {
        const log = round(car, 0, 1 + (z === 0 ? 0.37 : 0), z, 0.29, 2.67, 0xad582b);
        log.rotation.z = Math.PI / 2;
      }
      for (const x of [-0.86, 0.86]) part(x, 1.22, 0, 0.12, 0.92, 1.59, 0x325171, car);
    } else if (i) {
      part(0, 1.29, 0, 2.58, 1.08, 1.48, tint, car);
      for (const x of [-0.75, 0, 0.75]) part(x, 1.43, 0, 0.55, 0.52, 1.51, 0xdafbff, car);
      part(0, 1.95, 0, 2.78, 0.22, 1.72, steel, car);
    } else {
      if (freight) {
        const boiler = round(car, 0.41, 1.26, 0, 0.56, 1.85, steel);
        boiler.rotation.z = PI / 2;
        for (const x of [-0.34, 0.73, 1.34]) round(car, x, 1.26, 0, 0.583, 0.08, gold).rotation.z = PI / 2;
        round(car, 1.42, 1.28, 0, 0.26, 0.18, 0xfffcbd).rotation.z = PI / 2;
        part(-0.91, 1.4, 0, 1.03, 1.48, 1.47, red, car);
        part(-0.91, 1.68, 0, 0.61, 0.52, 1.52, 0xabedff, car);
        part(-0.91, 2.18, 0, 1.29, 0.17, 1.72, steel, car);
        part(1.47, 0.47, 0, 0.23, 0.5, 1.87, red, car);
      }
      part(-1.16, 1.26, 0, 0.24, 0.92, 1.66, red, car);
      round(car, 0.98, freight ? 1.95 : 1.16, 0, 0.22, 0.83, steel);
      round(car, 0.98, freight ? 2.36 : 1.6, 0, 0.31, 0.17, gold);
      for (const z of [-0.66, 0.66]) part(0.1, 0.93, z, 2.37, 0.19, 0.1, gold, car);
    }
  });
  const smoke = Array.from({ length: 5 }, () => {
    const puff = new T.Mesh(
      new T.DodecahedronGeometry(1),
      new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }),
    );
    craft.add(puff);
    return puff;
  });
  function animate(travel, phase) {
    wheels.forEach((m) => (m.rotation.y = travel / 0.32));
    smoke.forEach((m, i) => {
      const u = (i / 5 + phase) % 1;
      m.position.set(0.98 - u * 1.4, (freight ? 2.5 : 1.76) + u * 1.94, 0.1 * sin(u * 6));
      m.scale.setScalar(0.095 + 0.3 * u);
      m.material.opacity = 0.8 * (1 - u);
    });
  }
  return { cars, animate };
}
