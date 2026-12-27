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
      if (moving) preview = 0;
      preview = Math.max(0, preview - dt);
      const fly = T.MathUtils.smoothstep(preview, 0, 1.75);
      yaw = T.MathUtils.damp(yaw, angle, reduced ? 90 : 13, dt);
      const heading = yaw + fly * 0.52;
      back.set(Math.sin(heading), 0, Math.cos(heading));
      const extra = course.airborne ? 1.14 : course.riding ? 1.08 : 1;
      const radius = scale * (camera.aspect < 0.8 ? 23 : 17.5) * extra;
      distance = dt >= 1 ? radius : T.MathUtils.damp(distance, radius, 4, dt);
      const aim = p.clone().addScaledVector(back, -1.7);
      if (target) {
        const lead = target.clone().sub(p);
        lead.y = 0;
        aim.add(lead.multiplyScalar(0.21).clampLength(0, 1.9));
      }
      aim.lerp(course.overview, fly * 0.44);
      focus.lerp(aim, dt >= 1 || preview > 1.68 ? 1 : 1 - Math.exp(-dt * 10));
      const elevation = pitch + (0.99 - pitch) * fly;
      const r = distance * (1 + fly * 1.35);
      camera.position
        .copy(focus)
        .addScaledVector(back, r * Math.cos(elevation))
        .addScaledVector(up, r * Math.sin(elevation));
      camera.lookAt(focus);
      camera.updateMatrixWorld();
      sun.position.copy(p).add(new T.Vector3(-8, 17, 7));
      sun.target.position.copy(p);
      sun.target.updateMatrixWorld();
      course.view(p, this.heading);
    },
  };
}
