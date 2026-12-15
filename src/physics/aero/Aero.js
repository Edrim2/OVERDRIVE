// OVERDRIVE SIM — Aerodinâmica. (Etapa 2)
//
//   F_arrasto  = ½ · ρ_ar · Cd · A · v²          (opõe-se à velocidade)
//   F_downforce_eixo = ½ · ρ_ar · Cl_eixo · A · v²   (sobre o eixo, p/ baixo)
//   ρ_ar ≈ 1.225 · (288K/T_ar) · (p/1013hPa)
//
// Depende de: dano (Cd/Cl por painel deformado), altura do chassi (ground effect
// simples: Cl sobe com menor altura) e inclinação (yaw).

export class Aero {
  constructor(spec) {
    this.spec = spec; // { cd, frontalArea, clFront, clRear }
  }

  forces(/* speed, rideHeight, damage */) {
    return { drag: 0, downforceFront: 0, downforceRear: 0 }; // TODO(Etapa 2)
  }
}
