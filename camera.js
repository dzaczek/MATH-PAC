import * as T from 'three';

export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const quarter = Math.PI / 2;
const up = new T.Vector3(0, 1, 0);

export function createRig(renderer, camera, sun, zoom) {
  const canvas = renderer.domElement;
  canvas.style.touchAction = 'none';
  let yaw = 0,
    angle = 0,
    pitch = 0.79,
    drag,
    preview = 0,
    distance = 17;
  const focus = new T.Vector3();
  const back = new T.Vector3();
  function turn(sign) {
    angle = Math.round(angle / quarter) * quarter + sign * quarter;
    preview = 0;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) {
      drag = null;
      turn(0);
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, angle, pitch };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || !e.isPrimary) return;
    preview = 0;
    angle = drag.angle - ((e.clientX - drag.x) * Math.PI * 2) / innerWidth;
    pitch = T.MathUtils.clamp(drag.pitch + ((e.clientY - drag.y) * 2) / innerHeight, 0.48, 1.29);
  });
  canvas.addEventListener('lostpointercapture', (e) => {
    if (e.isPrimary && drag) {
      drag = null;
      turn(0);
    }
  });
  // Keep pinch gestures on the scene. Simultaneous movement and jump presses are controls.
  let pinch;
  function separation(touches) {
    const [a, b] = touches;
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (e.targetTouches.length === 2) pinch = separation(e.targetTouches);
    },
    { passive: true },
  );
  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (e.targetTouches.length !== 2 || pinch === undefined) return;
      const distance = separation(e.targetTouches);
      zoom((pinch - distance) * 0.005);
      pinch = distance;
    },
    { passive: true },
  );
  for (const event of ['touchend', 'touchcancel'])
    canvas.addEventListener(event, () => {
      pinch = undefined;
    });
  canvas.addEventListener('wheel', (e) => zoom(e.deltaY * 0.0009), { passive: true });
  document.getElementById('turn-left').onclick = () => turn(-1);
  document.getElementById('turn-right').onclick = () => turn(1);
  document.getElementById('center-view').onclick = () => {
    angle = 0;
    pitch = 0.79;
    preview = 0;
  };
  let frames = 0,
    elapsed = 0;
  function adapt(dt) {
    if (document.hidden) return;
    dt = Math.min(0.25, dt);
    elapsed += dt;
    frames++;
    if (elapsed < 2.5) return;
    const fps = frames / elapsed;
    const ratio = renderer.getPixelRatio();
    const next = T.MathUtils.clamp(
      ratio + (fps < 35 ? -0.25 : fps > 56 ? 0.125 : 0),
      0.8,
      Math.min(devicePixelRatio, 2),
    );
    if (Math.abs(ratio - next) > 0.05) renderer.setPixelRatio(next);
    if (fps < 26) renderer.shadowMap.enabled = false;
    else if (fps > 56 && ratio >= 1) renderer.shadowMap.enabled = true;
    elapsed = frames = 0;
  }
  return {
    turn,
    adapt,
    get heading() {
      return Math.round(angle / quarter) * quarter;
    },
    reset() {
      yaw = angle = preview = 0;
      pitch = 0.79;
      drag = null;
    },
    fly() {
      preview = reduced ? 0 : 1.75;
    },
    move(p, course, scale, dt, moving, target) {
      sun.position.copy(p).add(back.set(-8, 17, 7));
      sun.target.position.copy(p);
      sun.target.updateMatrixWorld();
      if (course.frameCamera) {
        course.frameCamera(camera, p, dt);
        return;
      }
      if (course.monsters) {
        const zoom = T.MathUtils.clamp(Math.max(1, 0.83 / camera.aspect) * scale, 0.88, 1.95);
        focus.lerp(p, dt >= 1 ? 1 : 1 - Math.exp(-dt * 11));
        camera.position.copy(focus).addScaledVector(back.set(0, 17, 12), zoom);
        camera.lookAt(focus);
        camera.updateMatrixWorld();
        return;
      }
      if (course.express) {
        const narrow = Math.max(0, 1 / camera.aspect - 1);
        const wider = (course.trackCount - 2) / 2;
        const zoomOut = 1 + Math.min(1.8, narrow) * (0.58 + wider * 0.54);
        focus.lerp(p, dt >= 1 ? 1 : 1 - Math.exp(-dt * 8));
        const side = camera.aspect < 0.93 ? 1.1 : 5.85 - wider * 3.5;
        camera.position.set(focus.x + side, focus.y + 9.7 * zoomOut, focus.z + 13 * zoomOut);
        camera.lookAt(focus.x * 0.85, focus.y - 1.6, focus.z - 6.1);
        camera.updateMatrixWorld();
        course.frameView(zoomOut, camera.aspect);
        return;
      }
      if (course.rocket) {
        const radius = T.MathUtils.clamp(Math.max(19, 17 / camera.aspect) * scale, 15, 51);
        const aim = p.clone();
        if (target) aim.x += T.MathUtils.clamp((target.x - p.x) * 0.42, -4.5, 4.5);
        aim.y *= 0.82;
        focus.lerp(aim, dt >= 1 ? 1 : 1 - Math.exp(-dt * 12));
        camera.position.copy(focus).addScaledVector(back.set(0, 0, 1), radius);
        camera.lookAt(focus);
        camera.updateMatrixWorld();
        return;
      }
      if (moving) preview = 0;
      preview = Math.max(0, preview - dt);
      const fly = T.MathUtils.smoothstep(preview, 0, 1.75);
      yaw = T.MathUtils.damp(yaw, angle, reduced ? 90 : 13, dt);
      // Show both loops in profile and restore the chosen camera before disembarking.
      const loop = course.loopView;
      const weight = loop
        ? T.MathUtils.smoothstep(Math.min(loop.progress, 1 - loop.progress), 0.025, 0.18)
        : 0;
      const side = loop ? Math.atan2(loop.side.x, loop.side.z) : 0;
      const turnToSide = 0.5 * Math.atan2(Math.sin(2 * (side - yaw)), Math.cos(2 * (side - yaw)));
      const rail = course.railView;
      const railWeight = rail
        ? T.MathUtils.smoothstep(Math.min(rail.progress, 1 - rail.progress), 0, 0.12)
        : 0;
      const heading = yaw + fly * 0.52 + (reduced ? 0 : weight * turnToSide + railWeight * 0.48);
      back.set(Math.sin(heading), 0, Math.cos(heading));
      const extra = course.airborne ? 1.14 : course.riding ? 1.08 + weight * 0.68 + railWeight * 0.38 : 1;
      const radius = scale * (camera.aspect < 0.8 ? 23 : 17.5) * extra * (course.openLand ? 1.28 : 1);
      distance = dt >= 1 ? radius : T.MathUtils.damp(distance, radius, 4, dt);
      const aim = p.clone().addScaledVector(back, course.openLand ? 0 : -1.7);
      if (course.localFlight) aim.y -= 3.8;
      if (target) {
        const lead = target.clone().sub(p);
        lead.y = 0;
        aim.add(lead.multiplyScalar(0.21).clampLength(0, 1.9));
      }
      if (rail) aim.lerp(p.clone().addScaledVector(rail.dir, -1.7), railWeight);
      if (loop && !reduced) {
        for (const center of loop.centers) {
          const near = 1 - T.MathUtils.smoothstep(p.distanceTo(center), 9, 17);
          aim.lerp(center, 0.79 * near * weight);
        }
      }
      if (fly)
        aim.add(
          course.overview
            .clone()
            .sub(aim)
            .multiplyScalar(fly * 0.44)
            .clampLength(0, 12),
        );
      focus.lerp(aim, dt >= 1 || preview > 1.68 ? 1 : 1 - Math.exp(-dt * 10));
      const elevation = T.MathUtils.lerp(pitch + (0.99 - pitch) * fly, 0.32, reduced ? 0 : weight);
      const r = distance * (1 + fly * 1.35);
      camera.position
        .copy(focus)
        .addScaledVector(back, r * Math.cos(elevation))
        .addScaledVector(up, r * Math.sin(elevation));
      camera.lookAt(focus);
      camera.updateMatrixWorld();
      course.view(p, this.heading);
    },
  };
}
