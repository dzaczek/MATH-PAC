import { pilot } from './sky-pilot.js';
import * as THREE from 'three';
const PACMAN_SPEED = 7.5;
// --- PACMAN ---
function winterClothes(parent, hat) {
  const outfit = new THREE.Group();
  parent.add(outfit);
  const yarn = new THREE.MeshStandardMaterial({ color: 0xe52447, roughness: 0.88 });
  const wool = new THREE.MeshStandardMaterial({ color: 0xfff6d8, roughness: 1 });
  function oval(x, y, z, w, h, d, material) {
    const piece = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), material);
    piece.position.set(x, y, z);
    piece.scale.set(w, h, d);
    outfit.add(piece);
    return piece;
  }
  if (!hat) {
    oval(0, 0.52, -0.082, 0.48, 0.32, 0.475, yarn);
    oval(0, 0.475, -0.05, 0.519, 0.102, 0.492, wool);
    oval(-0.07, 0.841, -0.16, 0.144, 0.146, 0.14, wool);
  }
  oval(0, -0.339, 0, 0.554, 0.136, 0.541, yarn);
  const tail = oval(-0.26, -0.357, -0.69, 0.13, 0.069, 0.45, yarn);
  tail.rotation.y = 0.27;
  outfit.visible = false;
  return (visible, t) => {
    outfit.visible = visible;
    if (visible) tail.rotation.x = 0.22 * Math.sin(6 * t);
  };
}

export class Hero {
  constructor(scene, hat) {
    this.radius = 0.6;
    this.pivot = new THREE.Group();
    this.pivot.position.y = this.radius + 0.2;
    scene.add(this.pivot);
    this.body = new THREE.Group();
    this.pivot.add(this.body);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcc00, roughness: 0.2, metalness: 0.1 });
    const insideMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const innerGeo = new THREE.SphereGeometry(this.radius * 0.95, 32, 32);
    this.innerMesh = new THREE.Mesh(innerGeo, insideMat);
    this.body.add(this.innerMesh);

    const hemisphereGeo = new THREE.SphereGeometry(this.radius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    this.topJaw = new THREE.Group();
    this.body.add(this.topJaw);
    const topMesh = new THREE.Mesh(hemisphereGeo, skinMat);
    this.topJaw.add(topMesh);

    this.bottomJaw = new THREE.Group();
    this.body.add(this.bottomJaw);
    const bottomMesh = new THREE.Mesh(hemisphereGeo, skinMat);
    bottomMesh.rotation.x = Math.PI;
    this.bottomJaw.add(bottomMesh);

    const eyeWhiteGeo = new THREE.SphereGeometry(0.12, 16, 16);
    const eyePupilGeo = new THREE.SphereGeometry(0.05, 16, 16);
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const blackMat = new THREE.MeshBasicMaterial({ color: 0x000000 });

    const createEye = (x, y, z) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(x, y, z);
      const white = new THREE.Mesh(eyeWhiteGeo, whiteMat);
      eyeGroup.add(white);
      const pupil = new THREE.Mesh(eyePupilGeo, blackMat);
      pupil.position.z = 0.1;
      pupil.position.y = 0.02;
      eyeGroup.add(pupil);
      return eyeGroup;
    };

    this.leftEye = createEye(0.25, 0.35, 0.35);
    this.leftEye.lookAt(0, 0.35, 2);
    this.topJaw.add(this.leftEye);
    this.rightEye = createEye(-0.25, 0.35, 0.35);
    this.rightEye.lookAt(0, 0.35, 2);
    this.topJaw.add(this.rightEye);

    this.velocity = { x: 0, z: 0 };
    this.mouthTimer = 0;
    this.idle = 0;
    this.reaction = 0;
    if (hat) {
      const color = [0, 0x39487e, 0xffab22, 0xdd4945][hat];
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.34, 0.33, 16),
        new THREE.MeshStandardMaterial({ color }),
      );
      cap.position.y = 0.66;
      this.body.add(cap);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.06, 18), cap.material);
      brim.position.y = 0.52;
      this.body.add(brim);
    }
    this.pilot = pilot(this, hat);
    this.winter = winterClothes(this.body, hat);
    this.body.traverse((m) => {
      if (m.isMesh) m.castShadow = true;
    });
  }

  update(dt, course, controls, heading, target) {
    this.winter(
      !!course.ridge || (course.kind === 'swiss' && this.pivot.position.y > 34),
      performance.now() * 0.001,
    );
    this.pilot(!!course.sky, performance.now() * 0.001, course.airborne || course.riding);
    const keys = course.express ? { a: false, d: false, w: false, s: false } : controls.keys;

    // Prędkość zależna od Delta Time (dt)
    const moveSpeed = PACMAN_SPEED * dt;

    this.velocity.x = (Number(keys.d) - Number(keys.a)) * moveSpeed;
    this.velocity.z = (Number(keys.s) - Number(keys.w)) * moveSpeed;

    if (this.velocity.x && this.velocity.z) {
      this.velocity.x *= Math.SQRT1_2;
      this.velocity.z *= Math.SQRT1_2;
    }
    const { x, z } = this.velocity;
    const yaw = course.rocket || course.frameCamera || course.monsters || course.orbitView ? 0 : heading;
    const c = Math.round(Math.cos(yaw)),
      s = Math.round(Math.sin(yaw));
    this.velocity.x = c * x + s * z;
    this.velocity.z = -s * x + c * z;
    const wasAir = course.airborne;
    const collecting = course.move(this.pivot.position, this.velocity, controls.takeJump(), dt, keys.glide);
    if (course.monsters) {
      this.pivot.scale.setScalar(1 + 0.04 * course.steps);
    }
    this.squash = wasAir && !course.airborne ? 0.19 : Math.max(0, (this.squash || 0) - dt);
    const squash = Math.sin((this.squash / 0.19) * Math.PI);
    this.idle = x || z ? 0 : this.idle + dt;
    const blink = Math.abs(Math.sin(performance.now() * 0.0012)) < 0.055;
    this.reaction = Math.sign(this.reaction) * Math.max(0, Math.abs(this.reaction) - dt);
    for (const eye of [this.leftEye, this.rightEye]) {
      eye.scale.y = blink ? 0.1 : this.reaction < 0 ? 1.38 : this.reaction > 0 ? 0.68 : 1;
      eye.children[1].position.x = 0.04 * Math.sin(this.idle * 3);
    }
    this.body.scale.set(1 + 0.15 * squash, 1 - 0.28 * squash, 1 + 0.15 * squash);
    this.body.position.y =
      -0.12 * squash +
      0.05 * Math.sin(this.idle * 3) +
      0.21 * Math.sin(Math.max(0, this.reaction) * Math.PI * 2);
    this.body.rotation.z = this.reaction < 0 ? 0.16 * Math.sin(this.reaction * 28) : 0;
    if (this.idle > 1 && target && !(course.sky && !course.steps)) {
      const dest = target,
        p = this.pivot.position;
      const face = Math.atan2(dest.x - p.x, dest.z - p.z) + 0.32 * Math.sin(this.idle * 2);
      const diff = face - this.body.rotation.y;
      this.body.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 3);
    }

    if (this.velocity.x !== 0 || this.velocity.z !== 0) {
      const angle = Math.atan2(this.velocity.x, this.velocity.z);
      this.body.rotation.y = angle;

      // Animacja buzi też powinna zależeć od czasu, nie klatek
      this.mouthTimer += dt * 15;
      const openAmount = (Math.sin(this.mouthTimer) + 1) * 0.3;
      this.topJaw.rotation.x = -openAmount;
      this.bottomJaw.rotation.x = openAmount;
    } else {
      this.topJaw.rotation.x = this.reaction > 0 ? -0.44 : -0.1;
      this.bottomJaw.rotation.x = 0.1;
    }
    if (course.sky && !course.steps && this.idle > 1)
      this.body.rotation.y = 0.23 * Math.sin(this.idle * 1.5);
    this.body.rotation.x = course.dive || course.rocket ? -Math.sign(z) * 0.21 : 0;
    if (
      course.dive ||
      course.rocket ||
      course.kind === 'aare' ||
      course.kind === 'hungary' ||
      course.kind === 'cloud' ||
      (course.kind === 'mine' && course.riding)
    )
      this.body.rotation.y = Math.PI - Math.sign(x) * 0.32;
    if (course.choose) this.body.rotation.y = (course.waiting ? 0.33 : Math.PI) - (course.heading ?? 0);
    if (course.race || course.ice) this.body.rotation.y = Math.PI - Math.sign(x) * 0.24;
    return collecting;
  }
}
