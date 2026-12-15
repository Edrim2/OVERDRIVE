// OVERDRIVE ENGINE — raycast vehicle physics (basic, expandable).
// 4 suspension/wheel rays against the terrain heightfield, tire forces with
// friction circle, anti-roll bars, aero drag, semi-implicit Euler integration.

import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const FWD = new THREE.Vector3(0, 0, 1);

export class VehiclePhysics {
  constructor(config = {}) {
    const c = (this.config = {
      mass: 1200,
      gravity: 9.81,
      wheelBase: 2.5,
      track: 1.7,
      // distance from CG down to the suspension attach point. The attach
      // (strut top ≈ 0.60 m) sits ABOVE the CG (0.52 m), hence negative:
      // static CG height = wheelRadius + (rest − staticComp) + comHeight
      //                  = 0.33 + 0.27 + (−0.08) = 0.52 m ✓ (ficha técnica)
      comHeight: -0.08,
      chassis: { length: 4.3, width: 1.8, height: 1.2 },
      wheelRadius: 0.33,
      suspensionRest: 0.34,
      springK: 44000,
      damperC: 4200,
      antiRollK: 12000,
      maxEngineForce: 8000,   // total (split between driven wheels)
      maxBrakeForce: 14000,   // total
      reverseForce: 4500,     // total
      dragCoef: 0.42,
      rollingRes: 0.015,
      grip: 1.45,
      lateralStiff: 14000,
      maxSteer: 0.55,
      steerSpeedFalloff: 0.055,
      ...config,
    });

    this.position = new THREE.Vector3(0, 1, 0);
    this.velocity = new THREE.Vector3();
    this.quaternion = new THREE.Quaternion();
    this.angularVelocity = new THREE.Vector3();

    // inertia (box approximation, body frame)
    const m = c.mass;
    const { length: L, width: W, height: H } = c.chassis;
    this.inertia = new THREE.Vector3(
      (m / 12) * (H * H + W * W),
      (m / 12) * (L * L + W * W),
      (m / 12) * (L * L + H * H)
    );

    const hx = c.track / 2;
    const hz = c.wheelBase / 2;
    const hy = c.comHeight;
    this.wheels = [
      this._makeWheel(-hx, -hy, hz, true, false),  // FL
      this._makeWheel(hx, -hy, hz, true, false),   // FR
      this._makeWheel(-hx, -hy, -hz, false, true), // RL
      this._makeWheel(hx, -hy, -hz, false, true),  // RR
    ];

    this.steerAngle = 0;
    this.speed = 0;
    this.forwardSpeed = 0;
    this.rpm = 800;
    this.gear = 1;
    this.airborne = true;

    // scratch vectors (never aliased)
    this._F = new THREE.Vector3();
    this._T = new THREE.Vector3();
    this._down = new THREE.Vector3();
    this._origin = new THREE.Vector3();
    this._wheelC = new THREE.Vector3();
    this._fwdW = new THREE.Vector3();
    this._rightW = new THREE.Vector3();
    this._r = new THREE.Vector3();
    this._rel = new THREE.Vector3();
    this._tire = new THREE.Vector3();
    this._tq = new THREE.Vector3();
    this._invQ = new THREE.Quaternion();
    this._nA = new THREE.Vector3();
    this._nB = new THREE.Vector3();
  }

  _makeWheel(x, y, z, steerable, driven) {
    return {
      local: new THREE.Vector3(x, y, z),
      steerable,
      driven,
      contact: false,
      normal: new THREE.Vector3(0, 1, 0),
      length: this.config.suspensionRest,
      prevLength: this.config.suspensionRest,
      compression: 0,
      normalForce: 0,
      spin: 0,
      worldPos: new THREE.Vector3(),
      contactPos: new THREE.Vector3(),
    };
  }

  reset(x = 0, z = 0, y = 1.2, yaw = 0) {
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.angularVelocity.set(0, 0, 0);
    this.quaternion.setFromAxisAngle(UP, yaw);
    for (const w of this.wheels) {
      w.length = w.prevLength = this.config.suspensionRest;
      w.compression = 0;
      w.contact = false;
    }
  }

  /**
   * @param dt fixed timestep (seconds)
   * @param input { steer: -1..1, throttle: 0..1, brake: 0..1, handbrake: bool }
   * @param heightAt (x,z) => y
   * @param normalAt (x,z,targetVec) => normal
   */
  update(dt, input, heightAt, normalAt) {
    const c = this.config;
    const F = this._F.set(0, -c.mass * c.gravity, 0);
    const T = this._T.set(0, 0, 0);
    const q = this.quaternion;
    const invQ = this._invQ.copy(q).invert();

    // steering with speed falloff
    const speed = this.velocity.length();
    const steerMax = c.maxSteer / (1 + speed * c.steerSpeedFalloff);
    const targetSteer = (input.steer || 0) * steerMax;
    const rate = 6 * dt;
    this.steerAngle += Math.max(-rate, Math.min(rate, targetSteer - this.steerAngle));

    // wheel rays
    const down = this._down.copy(UP).applyQuaternion(q).negate();
    const rayLen = c.suspensionRest + c.wheelRadius;
    let anyContact = false;

    for (const w of this.wheels) {
      const origin = this._origin.copy(w.local).applyQuaternion(q).add(this.position);
      w.prevLength = w.length;
      w.contact = false;

      if (down.y < -0.15) {
        // solve origin.y + down.y·t = h(origin + down·t) by fixed-point on h.
        // (t_{n+1} = (origin.y − h(p_n)) / −down.y — converges immediately on
        //  flat ground; the previous form oscillated between A and 0.)
        let t = (origin.y - heightAt(origin.x, origin.z)) / -down.y;
        for (let i = 0; i < 3; i++) {
          const px = origin.x + down.x * t;
          const pz = origin.z + down.z * t;
          const h = heightAt(px, pz);
          if (!Number.isFinite(h)) break;
          const tNew = (origin.y - h) / -down.y;
          if (Math.abs(tNew - t) < 1e-4) { t = tNew; break; }
          t = tNew;
        }
        if (!Number.isFinite(t) || t < 0) t = 0; // origin below terrain → penetration
        if (t <= rayLen) {
          w.contact = true;
          anyContact = true;
          const wheelCenter = this._wheelC.copy(origin).addScaledVector(down, t - c.wheelRadius);
          w.worldPos.copy(wheelCenter);
          w.contactPos.copy(origin).addScaledVector(down, t); // ground contact point
          w.length = Math.max(0, Math.min(c.suspensionRest, t - c.wheelRadius));
          w.compression = c.suspensionRest - w.length;
          normalAt(wheelCenter.x, wheelCenter.z, w.normal);

          const rawCompVel = (w.length - w.prevLength) / dt;
          const compVel = Math.max(-5, Math.min(5, rawCompVel)); // clamp: avoids landing spikes
          const N = Math.max(0, c.springK * w.compression - c.damperC * compVel);
          w.normalForce = N;
          // suspension force acts at the contact point → also creates torque
          this._r.copy(w.contactPos).sub(this.position);
          this._tire.copy(w.normal).multiplyScalar(N);
          F.add(this._tire);
          this._tq.crossVectors(this._r, this._tire);
          T.add(this._tq);

          // --- tire frame ---
          const steer = w.steerable ? this.steerAngle : 0;
          const wheelForward = this._fwdW.copy(FWD).applyQuaternion(q);
          if (steer) wheelForward.applyAxisAngle(UP, steer);
          wheelForward.addScaledVector(w.normal, -wheelForward.dot(w.normal)).normalize();
          const wheelRight = this._rightW.crossVectors(wheelForward, w.normal).normalize();

          // velocity at the contact point
          this._r.copy(w.contactPos).sub(this.position);
          this._rel.crossVectors(this.angularVelocity, this._r).add(this.velocity);
          const vLong = this._rel.dot(wheelForward);
          const vLat = this._rel.dot(wheelRight);

          // longitudinal: engine / brake / reverse / rolling resistance
          const throttle = input.throttle || 0;
          const brake = input.brake || 0;
          let fLong = 0;
          if (w.driven) fLong += throttle * c.maxEngineForce * 0.5;
          if (brake > 0) {
            if (this.forwardSpeed > 0.2) {
              fLong -= brake * c.maxBrakeForce * 0.25;
            } else if (throttle === 0) {
              fLong -= c.reverseForce * 0.25; // creep backwards
            }
          }
          if (Math.abs(vLong) > 0.05) {
            fLong -= c.rollingRes * N * Math.sign(vLong);
          }

          // lateral grip (rear grip drops when handbraking)
          const gripScale = input.handbrake && !w.steerable ? 0.35 : 1;
          let fLat = -vLat * c.lateralStiff;
          const maxLat = c.grip * N * gripScale;
          fLat = Math.max(-maxLat, Math.min(maxLat, fLat));

          // friction circle
          const maxTotal = c.grip * N * 1.1;
          const total = Math.hypot(fLong, fLat);
          if (total > maxTotal && total > 0) {
            const s = maxTotal / total;
            fLong *= s;
            fLat *= s;
          }

          this._tire.copy(wheelForward).multiplyScalar(fLong).addScaledVector(wheelRight, fLat);
          F.add(this._tire);
          this._tq.crossVectors(this._r, this._tire);
          T.add(this._tq);
        }
      }
      if (!w.contact) {
        w.length = c.suspensionRest;
        w.compression = 0;
        w.normalForce = 0;
      }
    }

    this.airborne = !anyContact;

    // anti-roll bars (front & rear axle pairs)
    if (this.wheels[0].contact && this.wheels[1].contact) this._antiRoll(this.wheels[0], this.wheels[1], F, T);
    if (this.wheels[2].contact && this.wheels[3].contact) this._antiRoll(this.wheels[2], this.wheels[3], F, T);

    // aero drag
    F.addScaledVector(this.velocity, -c.dragCoef * speed);

    // --- integration ---
    this.velocity.addScaledVector(F, dt / c.mass);
    this.position.addScaledVector(this.velocity, dt);

    // angular (body-frame diagonal inertia)
    const wLocal = this._fwdW.copy(this.angularVelocity).applyQuaternion(invQ);
    const tLocal = this._rightW.copy(T).applyQuaternion(invQ);
    const I = this.inertia;
    const wI = this._r.set(wLocal.x * I.x, wLocal.y * I.y, wLocal.z * I.z);
    const gyro = this._rel.set(
      wLocal.y * wI.z - wLocal.z * wI.y,
      wLocal.z * wI.x - wLocal.x * wI.z,
      wLocal.x * wI.y - wLocal.y * wI.x
    );
    wLocal.x += (tLocal.x - gyro.x) * dt / I.x;
    wLocal.y += (tLocal.y - gyro.y) * dt / I.y;
    wLocal.z += (tLocal.z - gyro.z) * dt / I.z;
    wLocal.clampLength(0, 8);
    this.angularVelocity.copy(wLocal).applyQuaternion(q);

    // q += 0.5 * (ω_quat ⊗ q) * dt   (ω as quaternion with w = 0)
    const av = this.angularVelocity;
    const rx = av.x * q.w + av.y * q.z - av.z * q.y;
    const ry = -av.x * q.z + av.y * q.w + av.z * q.x;
    const rz = av.x * q.y - av.y * q.x + av.z * q.w;
    const rw = -av.x * q.x - av.y * q.y - av.z * q.z;
    q.x += 0.5 * rx * dt;
    q.y += 0.5 * ry * dt;
    q.z += 0.5 * rz * dt;
    q.w += 0.5 * rw * dt;
    q.normalize();

    // never fall through the world
    const groundY = heightAt(this.position.x, this.position.z);
    if (this.position.y < groundY + 0.2) {
      this.position.y = groundY + 0.2;
      if (this.velocity.y < 0) this.velocity.y *= -0.2;
    }

    // HUD / wheel visuals state
    this.speed = this.velocity.length();
    this._fwdW.copy(FWD).applyQuaternion(q);
    this.forwardSpeed = this._fwdW.dot(this.velocity);
    this._updateDrivetrain(input);

    for (const w of this.wheels) {
      if (w.contact) {
        const rx = w.worldPos.x - this.position.x;
        const rz = w.worldPos.z - this.position.z;
        const contactSpeed = Math.hypot(
          this.velocity.x - this.angularVelocity.y * rz,
          this.velocity.z + this.angularVelocity.y * rx
        );
        w.spin += (contactSpeed / c.wheelRadius) * dt;
      } else {
        w.spin += (input.throttle || 0) * 12 * dt;
      }
    }
  }

  _antiRoll(a, b, F, T) {
    const c = this.config;
    const diff = a.compression - b.compression;
    // chassis is pushed UP on the more-compressed side (restoring roll moment)
    const nA = this._nA.copy(a.normal).multiplyScalar(diff * c.antiRollK);
    const nB = this._nB.copy(b.normal).multiplyScalar(-diff * c.antiRollK);
    F.add(nA).add(nB);
    this._r.copy(a.contactPos).sub(this.position);
    this._tq.crossVectors(this._r, nA);
    T.add(this._tq);
    this._r.copy(b.contactPos).sub(this.position);
    this._tq.crossVectors(this._r, nB);
    T.add(this._tq);
  }

  _updateDrivetrain(input) {
    const kmh = Math.abs(this.forwardSpeed) * 3.6;
    const gearMax = [0, 45, 80, 125, 175, 230, 300];
    let g = 1;
    while (g < gearMax.length - 1 && kmh > gearMax[g]) g++;
    this.gear = this.forwardSpeed < -0.5 ? 0 : g;
    const inGear = (kmh - gearMax[g - 1]) / (gearMax[g] - gearMax[g - 1]);
    const throttle = input.throttle || 0;
    this.rpm = Math.min(
      7800,
      900 + inGear * 6200 + throttle * 600 + (input.brake ? 400 : 0)
    );
  }
}
