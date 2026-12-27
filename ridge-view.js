import * as T from 'three';
import { reduced } from './camera.js';
const { sin, cos, hypot } = Math;
const { damp, clamp, smoothstep, lerp } = T.MathUtils;
const V = T.Vector3;

// Keep a small window through foreground roofs, trees and railings when turning the camera.
export function visibility(root, player) {
  const done = new Set();
  root.traverse((m) => {
    const mat = m.material;
    if (!m.isMesh || !mat || mat.isShaderMaterial || mat.transparent || done.has(mat)) return;
    done.add(mat);
    mat.customProgramCacheKey = () => 'ridge-sight';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.ridgeHero = { value: player };
      shader.vertexShader =
        'varying vec3 ridgePos;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
      vec4 ridgeWorld=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        ridgeWorld=instanceMatrix*ridgeWorld;
      #endif
      ridgePos=(modelMatrix*ridgeWorld).xyz;
      #include <project_vertex>`,
        );
      shader.fragmentShader =
        'varying vec3 ridgePos; uniform vec3 ridgeHero;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
      vec3 ray=normalize(cameraPosition-ridgeHero);
      vec3 relative=ridgePos-ridgeHero;
      float along=dot(ray,relative);
      if(along>.52 && relative.y>-.36){
        float opacity=smoothstep(.86,1.77,length(relative-along*ray));
        if(fract(dot(floor(gl_FragCoord.xy),vec2(.75488,.56984)))>=opacity)discard;
      }
      #include <color_fragment>`,
        );
    };
  });
}

export function ridgeCamera(ground) {
  const focus = new V(),
    back = new V();
  let active = null,
    far,
    fov,
    height = 0,
    tilt = 0.185,
    range = 13;
  return {
    move(camera, p, dt, yaw, pitch, zoom, flight, ride, aboard) {
      if (!active) {
        active = camera;
        far = camera.far;
        fov = camera.fov;
        camera.far = 320;
        camera.fov = 54;
        camera.updateProjectionMatrix();
      }
      const close = 1 - smoothstep(hypot(p.x, p.z - 43), 6, 16);
      const start = flight || aboard || ride ? 0 : close;
      const chase = ride === 'spiral' || ride === 'sled' || ride === 'spring';
      const village =
        flight || chase || aboard
          ? 0
          : 1 - smoothstep(Math.min(hypot(p.x, p.z + 43), hypot(Math.abs(p.x) - 48, p.z + 4)), 7, 19);
      const rink = flight || aboard || chase ? 0 : 1 - smoothstep(hypot(p.x, p.z - 8), 2, 11);
      const desired = flight
        ? 0.87
        : chase
          ? 0.54
          : aboard
            ? 0.44
            : lerp(0.51, 0.175, start) - 0.14 * village + 0.44 * rink;
      const size = flight ? 31 : chase ? 18 : aboard ? 16 : lerp(14, 12.5, start);
      const snap = dt >= 1;
      const narrow = clamp(1 / camera.aspect - 1, 0, 1.4);
      const targetTilt = clamp(desired + pitch - 0.79, 0.12, 1.23);
      tilt = snap ? targetTilt : damp(tilt, targetTilt, 5, dt);
      const radius =
        size * clamp(zoom, 0.68, 1.7) * (1 + narrow * (0.25 + 0.46 * start)) * (1 + 0.37 * village);
      range = snap ? radius : damp(range, radius, 6, dt);
      back.set(sin(yaw), 0, cos(yaw));
      focus.lerp(p, snap ? 1 : 1 - Math.exp(-dt * (chase ? 16 : 12)));
      const rise = flight ? -3 : lerp(1, Math.min(3.92, range * 0.197), start) + 2.35 * village;
      height = snap ? rise : damp(height, rise, 7, dt);
      camera.position.copy(focus).addScaledVector(back, range * cos(tilt));
      camera.position.y += range * sin(tilt) + height;
      // Look over high terrain behind the player rather than through it.
      for (let j = 2; j <= 8; j++) {
        const u = j / 8;
        const h = ground(lerp(focus.x, camera.position.x, u), lerp(focus.z, camera.position.z, u));
        camera.position.y = Math.max(camera.position.y, focus.y + (h + 0.55 - focus.y) / u);
      }
      camera.lookAt(focus.x, focus.y + height, focus.z);
      camera.updateMatrixWorld();
    },
    dispose() {
      if (active) {
        active.far = far;
        active.fov = fov;
        active.updateProjectionMatrix();
      }
    },
  };
}

export function trailMap(ground, train, cable, launch) {
  const board = document.getElementById('map');
  const ctx = board.getContext('2d'),
    w = board.width,
    h = board.height;
  const atlas = document.createElement('canvas');
  atlas.width = w;
  atlas.height = h;
  const base = atlas.getContext('2d');
  const x = (q) => w * (0.5 + q.x / 144),
    y = (q) => h * (0.5 + q.z / 118);
  for (let i = 0; i < w; i += 2)
    for (let j = 0; j < h; j += 2) {
      const alt = ground((i / w - 0.5) * 144, (j / h - 0.5) * 118);
      base.fillStyle = ['#32648b', '#447b9d', '#66a3bc', '#95c9d8', '#ceeefa'][
        Math.min(4, Math.floor(alt / 3))
      ];
      base.fillRect(i, j, 2, 2);
    }
  function line(points, color, close) {
    base.beginPath();
    for (const p of points) base.lineTo(x(p), y(p));
    if (close) base.closePath();
    base.strokeStyle = color;
    base.lineWidth = 2;
    base.stroke();
  }
  for (const pair of train.routes)
    pair.forEach((track, i) => line(track.points, i ? '#ffd36a' : '#6adeff'));
  base.setLineDash([6, 3]);
  line(cable.stops, '#ffb4db', true);
  base.font = '20px sans-serif';
  base.textAlign = 'center';
  for (const [a, b, g] of [
    [-48, -4, '🏰'],
    [0, -45, '🔭'],
    [48, -4, '💎'],
    [-9, 9, '🚡'],
    [launch.x, launch.z, '🚀'],
  ])
    base.fillText(g, x({ x: a }), y({ z: b }) + 6);
  return (p, target, hints, angle, orbit) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(angle);
    const fit = Math.abs(Math.sin(angle)) > 0.5 ? h / w : 1;
    ctx.scale(fit, fit);
    ctx.translate(-w / 2, -h / 2);
    function dot(q, c, r) {
      ctx.beginPath();
      ctx.arc(x(q), y(q), r, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#122648';
      ctx.stroke();
      ctx.fillStyle = c;
      ctx.fill();
    }
    if (orbit) {
      ctx.font = '44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🪐', w / 2, h / 2 + 12);
      dot({ x: p.x * 2, z: p.z * 2 }, '#ffec44', 9);
    } else {
      ctx.drawImage(atlas, 0, 0);
      dot(train.engine.position, '#f66047', 5);
      if (hints) dot(target, '#56ffc9', 9);
      dot(p, '#ffed50', 8);
    }
    ctx.restore();
  };
}

export function trailLights(group, ground) {
  const glow = new T.InstancedMesh(
    new T.OctahedronGeometry(0.15),
    new T.MeshBasicMaterial({ color: 0x0aa7ae }),
    26,
  );
  const flash = new T.InstancedMesh(new T.OctahedronGeometry(0.13), new T.MeshBasicMaterial(), 28);
  const helper = new T.Object3D(),
    origin = new V();
  for (let i = 0; i < flash.count; i++)
    flash.setColorAt(i, new T.Color([0xffdb51, 0x52ffcf, 0xff6694, 0xffffff][i % 4]));
  glow.frustumCulled = flash.frustumCulled = false;
  group.add(glow, flash);
  let age = 2;
  return {
    burst(p) {
      origin.copy(p);
      age = 0;
    },
    update(p, target, t, dt, visible) {
      glow.visible = visible;
      if (visible) {
        const distance = hypot(p.x - target.x, p.z - target.z);
        const length = Math.min(23, distance - 1);
        glow.count = Math.max(0, Math.floor((length - 1.6) / 0.83));
        for (let i = 0; i < glow.count; i++) {
          const d = 1.6 + (i + (reduced ? 0 : (t * 1.6) % 1)) * 0.83;
          helper.position.lerpVectors(p, target, d / distance);
          helper.position.y = ground(helper.position.x, helper.position.z) + 0.23;
          helper.scale.set(0.74, 0.67, 1.36);
          helper.rotation.set(0, Math.atan2(target.x - p.x, target.z - p.z), 0);
          helper.updateMatrix();
          glow.setMatrixAt(i, helper.matrix);
        }
        glow.instanceMatrix.needsUpdate = true;
      }
      age += dt;
      flash.visible = age < 0.8;
      if (!flash.visible) return;
      for (let i = 0; i < flash.count; i++) {
        helper.position
          .copy(origin)
          .addScaledVector(new V(cos(i * 2.4), 0.84 + (i % 5) * 0.27 - age * 2.3, sin(i * 2.4)), age * 3.4);
        helper.scale.setScalar(1.35 - age * 1.5);
        helper.rotation.set(i, age * 4, i);
        helper.updateMatrix();
        flash.setMatrixAt(i, helper.matrix);
      }
      flash.instanceMatrix.needsUpdate = true;
    },
  };
}
