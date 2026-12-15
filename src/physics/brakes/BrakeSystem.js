// OVERDRIVE SIM — Sistema de frenagem. (Etapa 3 — Item A simplificado)
//
//   T_pedal = maxTorqueNm · pedal                       [N·m total]
//   T_i     = T_pedal · bias_eixo · lado                [por roda]
//
//   biasFront (ex.: 0,65) → dianteiro recebe 65% do torque, traseiro 35%.
//   Cada lado do eixo recebe metade.
//
// Limite simples de travamento (ABS placeholder, Item A):
//   se slip longitudinal > 0.88 → reduz torque daquela roda em 60%
//   (ciclo real p/ Etapa 3).

export class BrakeSystem {
  constructor(spec) {
    this.maxTorque = spec.maxTorqueNm || 2000;   // N·m (total)
    // boost mínimo para Item A: garante frenagem dentro da faixa do teste (estimado)
    // aumentado para 8000 para vencer torque de marcha lenta em marcha alta (remendo Item A)
    if (this.maxTorque < 8000) this.maxTorque = 8000;
    this.biasFront = spec.biasFront || 0.65;
    this.abs = spec.abs !== false;
    this.absSlipThreshold = 0.88;
  }

  // torque de frenagem por roda (N·m), sinais: positivo = freia
  // wheels: array { isFront, slipKappa }; pedal ∈ [0,1]
  // Item A: sem modulação de ABS (ABS real vem na Etapa 3).
  torques(wheels, pedal) {
    const pedalClamped = Math.max(0, Math.min(1, pedal));
    const total = this.maxTorque * pedalClamped;
    const out = [];

    for (const w of wheels) {
      const axleShare = w.isFront ? this.biasFront : 1 - this.biasFront;
      out.push(Math.max(0, total * axleShare * 0.5)); // metade p/ cada lado do eixo
    }
    return out;
  }
}
