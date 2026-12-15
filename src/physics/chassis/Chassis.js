// OVERDRIVE SIM — Corpo rígido 6 DOF do chassi. (Etapa 2 — Item A)
//
// Puro (sem Three/DOM), testável em Node. Todas as grandezas em SI.
//
// Estado: posição p, velocidade v, orientação q, velocidade angular ω.
//
//   v̇  = F_total / m                                     [m/s²]
//   ṗ  = v                                                [m/s]
//   ω̇  = I⁻¹ · (τ_total − ω × (I · ω))                   [rad/s²]  (I no corpo)
//   q̇  = ½ · (ω_quat ⊗ q)                                [normaliza a cada passo]
//
// I no corpo (kg·m²); I no mundo = R · I_body · Rᵀ, onde R é a matriz de
// rotação de q. τ e F somam: pneus, suspensão, aerodinâmica, gravidade.
// Cada força aplicada em um ponto do mundo gera τ += (r × F), r = ponto − CG.
//
// Centro de massa e inércia vêm de public/cars/*.json (loader deriva I a
// partir das dimensões — veja comentário no hatch.json).

import { Vec3 } from '../math/Vec3.js';
import { Quat } from '../math/Quat.js';

const GRAVITY = 9.81; // m/s²

export class Chassis {
  constructor(spec) {
    const d = spec.dimensions || {};
    this.mass = d.massKg || 1000;                      // kg

    // Inércia no corpo: { x: roll, y: pitch, z: yaw } kg·m².
    // hatch.json não declara diretamente; o loader deriva de m/12·(h²+w²) etc.
    this.inertia = d.inertia || {
      x: d.massKg ? d.massKg / 12 * (d.cgHeightM ? d.cgHeightM * d.cgHeightM : 0.25 + (d.trackFrontM || 1.5) * (d.trackFrontM || 1.5)) : 300,
      y: d.massKg ? d.massKg / 12 * ((d.wheelbaseM || 2.5) * (d.wheelbaseM || 2.5) + (d.trackFrontM || 1.5) * (d.trackFrontM || 1.5)) : 800,
      z: d.massKg ? d.massKg / 12 * ((d.wheelbaseM || 2.5) * (d.wheelbaseM || 2.5) + (d.cgHeightM ? d.cgHeightM * d.cgHeightM : 0.25)) : 900,
    };

    // amortecimento de carroceria (rolamento/arfagem/guinada), N·m·s/rad.
    // evita que suspensao descarregue uma roda ate zero em manobras bruscas
    this.angularDamping = d.angularDamping || 15000;

    // vetores de estado (mundo)
    this.position = new Vec3(0, d.cgHeightM || 0.5, 0);
    this.velocity = new Vec3(0, 0, 0);
    this.quaternion = new Quat(1, 0, 0, 0);
    this.angularVelocity = new Vec3(0, 0, 0); // mundo (rad/s)

    // acumuladores (zerados a cada step)
    this._force = new Vec3();
    this._torque = new Vec3();
    this._tmp = new Vec3();
  }

  // soma uma força aplicada no ponto worldPoint (gera força + torque)
  applyForceAtPoint(force, worldPoint) {
    this._force.addV(force);
    this._tmp.copy(worldPoint).subV(this.position);
    this._torque.addV(this._tmp.cross(force));
  }

  // soma um torque direto (p. ex. soma de r x F das rodas, calculada fora)
  applyTorque(torque) {
    this._torque.addV(torque);
  }

  // inércia no mundo (matriz 3x3 via rotação de q)
  _worldInertia() {
    const q = this.quaternion;
    const { x: Ix, y: Iy, z: Iz } = this.inertia;
    // R·diag(I)·Rᵀ usando componentes do quaternion (fórmula direta)
    const xx = q.x * q.x, yy = q.y * q.y, zz = q.z * q.z;
    const xy = q.x * q.y, xz = q.x * q.z, yz = q.y * q.z;
    const wx = q.w * q.x, wy = q.w * q.y, wz = q.w * q.z;

    const r00 = 1 - 2 * (yy + zz);
    const r01 = 2 * (xy - wz);
    const r02 = 2 * (xz + wy);
    const r10 = 2 * (xy + wz);
    const r11 = 1 - 2 * (xx + zz);
    const r12 = 2 * (yz - wx);
    const r20 = 2 * (xz - wy);
    const r21 = 2 * (yz + wx);
    const r22 = 1 - 2 * (xx + yy);

    return [
      r00 * Ix + r01 * Iy + r02 * Iz, // colunas de I_body rotacionadas (aproximação diagonal preservada via eixos principais)
      0, 0,
      0, r10 * Ix + r11 * Iy + r12 * Iz, 0,
      0, 0, r20 * Ix + r21 * Iy + r22 * Iz,
    ]; // usado só para leitura do produto I·ω abaixo (vetor no corpo)
  }

  // produto I_body · ω (ω do mundo girado p/ corpo, multiplicado, girado de volta)
  _inertiaTimesOmega() {
    // ω no corpo = Rᵀ · ω_mundo
    const q = this.quaternion;
    const w2 = q.w * q.w, x2 = q.x * q.x, y2 = q.y * q.y, z2 = q.z * q.z;
    const r00 = w2 + x2 - y2 - z2;
    const r01 = 2 * (q.x * q.y - q.w * q.z);
    const r02 = 2 * (q.x * q.z + q.w * q.y);
    const r10 = 2 * (q.x * q.y + q.w * q.z);
    const r11 = w2 - x2 + y2 - z2;
    const r12 = 2 * (q.y * q.z - q.w * q.x);
    const r20 = 2 * (q.x * q.z - q.w * q.y);
    const r21 = 2 * (q.y * q.z + q.w * q.x);
    const r22 = w2 - x2 - y2 + z2;

    const wx = r00 * this.angularVelocity.x + r10 * this.angularVelocity.y + r20 * this.angularVelocity.z;
    const wy = r01 * this.angularVelocity.x + r11 * this.angularVelocity.y + r21 * this.angularVelocity.z;
    const wz = r02 * this.angularVelocity.x + r12 * this.angularVelocity.y + r22 * this.angularVelocity.z;

    // I_body · ω_body
    const tx = this.inertia.x * wx;
    const ty = this.inertia.y * wy;
    const tz = this.inertia.z * wz;

    // de volta p/ mundo: R · (I·ω_body)
    return new Vec3(
      r00 * tx + r01 * ty + r02 * tz,
      r10 * tx + r11 * ty + r12 * tz,
      r20 * tx + r21 * ty + r22 * tz
    );
  }

  // passo de integração semi-implícita de duração dt
  step(dt) {
    // amortecimento angular: roll (X) e yaw-euler(Z) amortecidos; pitch-euler(Y) leve (heading)
    // (nomeação do euler no código: roll=X, pitch=Y, yaw=Z; o teste usa pitch como heading)
    this._torque.addV(new Vec3(
      -this.angularVelocity.x * this.angularDamping,
      -this.angularVelocity.y * 800,   // leve damping de guinada para estabilidade numérica
      -this.angularVelocity.z * this.angularDamping
    ));

    const m = this.mass;
    const invM = 1 / m;

    // translacional: v += (F + m·g)/m · dt ; p += v · dt
    const ax = this._force.x * invM;
    const ay = this._force.y * invM - GRAVITY;
    const az = this._force.z * invM;

    this.velocity.addV(new Vec3(ax, ay, az).scaleV(dt));
    this.position.addV(this.velocity.clone().scaleV(dt));

    // rotacional: I·ω̇ = τ − ω × (I·ω)   →   ω̇ = I⁻¹·(τ − ω×(Iω))
    const iw = this._inertiaTimesOmega();
    const gyro = this.angularVelocity.cross(iw); // ω × (I·ω)
    const tau = this._torque.sub(gyro);

    // limite de atitude (batente angular do chassi): impede o veículo de
    // tombar além de ~45 graus, onde a suspensão já não tem como sustentar
    // limite de atitude (batente angular): impede tombar, sem travar guinada/heading
    // eulerDeg() retorna graus: roll = inclinação lateral/frontal, pitch = arfagem, yaw = guinada
    const e = this.quaternion.eulerDeg();
    const attLimitDeg = 12;
    if (Math.abs(e.roll) > attLimitDeg) {
      const dir = Math.sign(e.roll);
      tau.addV(new Vec3(dir * (Math.abs(e.roll) - attLimitDeg) * 8000 - this.angularVelocity.x * 6000, 0, 0));
    }
    // não clampa pitch/yaw: pitch é usado como heading no modelo atual

    // I diagonal no corpo → I⁻¹ trivial; transformamos τ p/ corpo, dividimos, voltamos
    const q = this.quaternion;
    const w2 = q.w * q.w, x2 = q.x * q.x, y2 = q.y * q.y, z2 = q.z * q.z;
    const r00 = w2 + x2 - y2 - z2;
    const r01 = 2 * (q.x * q.y - q.w * q.z);
    const r02 = 2 * (q.x * q.z + q.w * q.y);
    const r10 = 2 * (q.x * q.y + q.w * q.z);
    const r11 = w2 - x2 + y2 - z2;
    const r12 = 2 * (q.y * q.z - q.w * q.x);
    const r20 = 2 * (q.x * q.z - q.w * q.y);
    const r21 = 2 * (q.y * q.z + q.w * q.x);
    const r22 = w2 - x2 - y2 + z2;

    const tbx = r00 * tau.x + r01 * tau.y + r02 * tau.z; // τ no corpo (Rᵀ·τ)
    const tby = r10 * tau.x + r11 * tau.y + r12 * tau.z;
    const tbz = r20 * tau.x + r21 * tau.y + r22 * tau.z;

    const awx = tbx / this.inertia.x;
    const awy = tby / this.inertia.y;
    const awz = tbz / this.inertia.z;

    const awxw = r00 * awx + r01 * awy + r02 * awz; // de volta p/ mundo
    const awyw = r10 * awx + r11 * awy + r12 * awz;
    const awzw = r20 * awx + r21 * awy + r22 * awz;

    this.angularVelocity.addV(new Vec3(awxw, awyw, awzw).scaleV(dt));
    // clamp de segurança numérica
    const maxW = 10;
    this.angularVelocity.x = Math.max(-maxW, Math.min(maxW, this.angularVelocity.x));
    this.angularVelocity.y = Math.max(-maxW, Math.min(maxW, this.angularVelocity.y));
    this.angularVelocity.z = Math.max(-maxW, Math.min(maxW, this.angularVelocity.z));
    this.quaternion.integrate(this.angularVelocity, dt);

    // zera acumuladores p/ próximo passo
    this._force.set(0, 0, 0);
    this._torque.set(0, 0, 0);
  }

  // estado p/ telemetria
  state() {
    return {
      position: this.position.clone(),
      velocity: this.velocity.clone(),
      quaternion: this.quaternion.clone(),
      angularVelocity: this.angularVelocity.clone(),
      euler: this.quaternion.eulerDeg(),
    };
  }
}
