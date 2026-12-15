// OVERDRIVE SIM — Geometria de suspensão. (Etapa 3)
//
// Dianteira McPherson:
//   - Camber em função do curso:  γ = γ0 + k_camber · x   (x > 0 = compressão)
//   - Kingpin/castor geram torque de auto-alinhamento Mz = Mz(α, Fy) → feedback
//   - Força lateral no pneu gera "jacking" (subida do chassi) pela geometria.
//
// Traseira eixo de torção:
//   - Torção por eixo: barra equivalente acopla L/R (já além da estabilizadora)
//   - Convergência em função do curso.
//
// Força vertical por roda:
//   F = mola(x) + amortecedor(ẋ) [compressão e extensão com curvas DIFERENTES]
//       + batente_progressivo(max(0, x − x_lim))   [mola progressiva no fim do curso]
//       ± barra_estabilizadora(x_L − x_R)
//
// Curso limitado: x ∈ [−curso_droop, +curso_bump]; além disso, batente rígido.

export class SuspensionCorner {
  constructor(spec) {
    this.spec = spec; // { travelMm, springRate, bumpDamp, reboundDamp, bumpStop, camber0, camberGain, toe }
    // TODO(Etapa 3): estado (curso, velocidade) e force(travel, velocity).
  }

  force(/* travel, velocity */) {
    return 0; // TODO(Etapa 3)
  }
}
