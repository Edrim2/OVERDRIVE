// OVERDRIVE SIM — Corpo rígido 6 DOF do chassi. (Etapa 2)
//
// Estado: posição p, velocidade v, orientação q, velocidade angular ω.
// Integração (passo fixo h = 1/400 s, semi-implícita):
//   v̇ = F_total / m
//   ẋ = v
//   ω̇ = I⁻¹ · (τ_total − ω × (I·ω))          [tensor I no corpo, convertido p/ mundo]
//   q̇ = ½ · (ω_quat ⊗ q)
//
// F_total/τ_total somam: pneus, suspensão, aerodinâmica, gravidade,
// colisão (pontos de contato com penalidade/mola) e motor (via tração).
//
// Centro de massa e inércia vêm de public/cars/*.json (ficha técnica).

export class Chassis {
  constructor(spec) {
    this.spec = spec;
    this.mass = spec.mass;            // kg
    this.inertia = spec.inertia;      // { x, y, z } no corpo (kg·m²)
    // TODO(Etapa 2): vetores de estado e métodos applyForce/applyTorque/step.
  }

  step(/* dt, forces, torques */) {
    // TODO(Etapa 2)
  }
}
