// OVERDRIVE SIM — Quaternion puro (sem Three.js).
// Convenção: (w, x, y, z), Hamilton. q ⊗ p compõe rotações.
// q̇ = ½ · (ω_quat ⊗ q), com ω_quat = (0, ωx, ωy, ωz).

import { Vec3 } from './Vec3.js';

export class Quat {
  constructor(w = 1, x = 0, y = 0, z = 0) { this.w = w; this.x = x; this.y = y; this.z = z; }

  set(w, x, y, z) { this.w = w; this.x = x; this.y = y; this.z = z; return this; }
  copy(q) { this.w = q.w; this.x = q.x; this.y = q.y; this.z = q.z; return this; }
  clone() { return new Quat(this.w, this.x, this.y, this.z); }

  // magnitude normalizada
  normalize() {
    const m = Math.sqrt(this.w * this.w + this.x * this.x + this.y * this.y + this.z * this.z);
    if (m > 0) { this.w /= m; this.x /= m; this.y /= m; this.z /= m; }
    return this;
  }

  // q ⊗ p (Hamilton)
  multiply(p) {
    const w = this.w * p.w - this.x * p.x - this.y * p.y - this.z * p.z;
    const x = this.w * p.x + this.x * p.w + this.y * p.z - this.z * p.y;
    const y = this.w * p.y - this.x * p.z + this.y * p.w + this.z * p.x;
    const z = this.w * p.z + this.x * p.y - this.y * p.x + this.z * p.w;
    this.w = w; this.x = x; this.y = y; this.z = z; return this;
  }

  // rotaciona um vetor por este quaternion
  rotateVector(v) {
    // p' = q ⊗ (0, v) ⊗ conj(q)
    const qx = this.x, qy = this.y, qz = this.z, qw = this.w;
    const ix = qw * v.x + qy * v.z - qz * v.y;
    const iy = qw * v.y + qz * v.x - qx * v.z;
    const iz = qw * v.z + qx * v.y - qy * v.x;
    const iw = -qx * v.x - qy * v.y - qz * v.z;
    return new Vec3(
      iw * -qx + ix * qw - iy * qz + iz * qy,
      iw * -qy + ix * qz + iy * qw - iz * qx,
      iw * -qz - ix * qy + iy * qx + iz * qw
    );
  }

  // integra orientação: q += ½·(ω_quat ⊗ q)·dt ; normaliza
  integrate(omega, dt) {
    const wx = omega.x, wy = omega.y, wz = omega.z;
    const dw = 0.5 * (-this.x * wx - this.y * wy - this.z * wz) * dt;
    const dx = 0.5 * (this.w * wx + this.y * wz - this.z * wy) * dt;
    const dy = 0.5 * (this.w * wy - this.x * wz + this.z * wx) * dt;
    const dz = 0.5 * (this.w * wz + this.x * wy - this.y * wx) * dt;
    this.w += dw; this.x += dx; this.y += dy; this.z += dz;
    return this.normalize();
  }

  // ângulo de rolamento/arfagem/guinada em torno dos eixos do mundo (graus)
  eulerDeg() {
    // roll (x), pitch (y), yaw (z) — aproximação suficiente p/ telemetria
    const sinr = 2 * (this.w * this.x + this.y * this.z);
    const cosr = 1 - 2 * (this.x * this.x + this.y * this.y);
    const roll = Math.atan2(sinr, cosr);

    const sinp = 2 * (this.w * this.y - this.z * this.x);
    const pitch = Math.asin(Math.max(-1, Math.min(1, sinp)));

    const siny = 2 * (this.w * this.z + this.x * this.y);
    const cosy = 1 - 2 * (this.x * this.x + this.z * this.z);
    const yaw = Math.atan2(siny, cosy);

    return { roll: roll * 180 / Math.PI, pitch: pitch * 180 / Math.PI, yaw: yaw * 180 / Math.PI };
  }

  static identity() { return new Quat(1, 0, 0, 0); }
  static fromAxisAngle(axis, angle) {
    const h = angle * 0.5;
    const s = Math.sin(h);
    return new Quat(Math.cos(h), axis.x * s, axis.y * s, axis.z * s).normalize();
  }
}
