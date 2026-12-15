// OVERDRIVE ENGINE — third-person chase camera with speed-based framing.

import * as THREE from 'three';

export class ChaseCamera {
  constructor(camera) {
    this.camera = camera;
    this.mode = 0; // 0 = chase, 1 = hood
    this._pos = new THREE.Vector3(0, 5, -10);
    this._look = new THREE.Vector3();
    this._forward = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
    this._first = true;
  }

  toggle() {
    this.mode = (this.mode + 1) % 2;
    this._first = true;
  }

  update(dt, carPos, carQuat, speed, heightAt) {
    const yaw = new THREE.Quaternion(carQuat.x, 0, carQuat.z, carQuat.w).normalize();
    this._forward.set(0, 0, 1).applyQuaternion(yaw);

    let desired;
    if (this.mode === 1) {
      // hood view
      desired = this._pos.copy(carPos)
        .addScaledVector(this._forward, 0.4)
        .add(this._up.clone().setY(1.35));
      this._look.copy(carPos).addScaledVector(this._forward, 40).add(this._up.clone().setY(1.1));
      this.camera.position.copy(desired);
      this.camera.lookAt(this._look);
      this.camera.fov += (75 - this.camera.fov) * Math.min(1, dt * 4);
      this.camera.updateProjectionMatrix();
      return;
    }

    const dist = 7.5 + Math.min(6, speed * 0.28);
    const height = 2.6 + Math.min(1.6, speed * 0.06);
    desired = this._pos.copy(carPos)
      .addScaledVector(this._forward, -dist)
      .addScaledVector(this._up, height);

    // keep camera above terrain
    if (heightAt) {
      const groundY = heightAt(desired.x, desired.z);
      desired.y = Math.max(desired.y, groundY + 1.2);
    }

    if (this._first) {
      this.camera.position.copy(desired);
      this._first = false;
    } else {
      const k = 1 - Math.exp(-6 * dt);
      this.camera.position.lerp(desired, k);
    }

    this._look.copy(carPos).addScaledVector(this._forward, 6).addScaledVector(this._up, 1.2);
    this.camera.lookAt(this._look);

    const targetFov = 68 + Math.min(14, speed * 0.45);
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 3);
    this.camera.updateProjectionMatrix();
  }
}
