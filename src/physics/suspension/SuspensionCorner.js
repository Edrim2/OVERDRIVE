// OVERDRIVE SIM — Suspensão por roda (mola + amortecedor + batente). (Etapa 3 — Item A simplificado)
//
//   F = k·x + c(ẋ)·ẋ + batente(x)           [N, x > 0 = compressão]
//
// c(ẋ) = c_bump  quando comprimindo (ẋ > 0)
//      = c_rebound quando estendendo (ẋ < 0)
//
// Batente progressivo (compressão):
//   x > travel − bumpGap  →  F += k_prog · (x − (travel − bumpGap))²
//
// Batente de extensão (x < 0 → droop): rigidez rígida além do curso mínimo.
//
// Valores vindos de public/cars/*.json (suspension.front/rear).

export class SuspensionCorner {
  constructor(spec) {
    this.travel = spec.travelMm / 1000;                      // m, curso total
    this.springRate = spec.springRateNPerMm * 1000;          // N/mm → N/m
    this.bumpDamp = spec.bumpDampNsPerM || 0;                // N·s/m
    this.reboundDamp = spec.reboundDampNsPerM || 0;          // N·s/m
    this.bumpStopProgression = spec.bumpStopProgression || 3;// fator de rigidez do batente
    this.bumpStopGap = 0.02;                                 // m de batente ativo no fim do curso (estimado)

    // estado da roda
    this.compression = 0;                                    // m
    this.compressionVelocity = 0;                            // m/s
    this.lastForce = 0;                                      // N (última força da suspensão)
  }

  // retorna força vertical da suspensão (N) e atualiza estado
  force(compression, velocity) {
    const x = Math.max(0, Math.min(this.travel, compression)); // curso limitado [0, travel]
    const xd = velocity;                                       // m/s, >0 = comprimindo

    if (x <= 0) {
      // suspensão totalmente estendida: não exerce força
      this.compression = 0;
      this.compressionVelocity = 0;
      this.lastForce = 0;
      return 0;
    }

    const spring = this.springRate * x;
    const damper = (xd > 0 ? this.bumpDamp : this.reboundDamp) * xd;

    let bump = 0;
    const bumpStart = this.travel - this.bumpStopGap;
    if (x > bumpStart) {
      const over = x - bumpStart;
      // rigidez não linear crescente (estimado)
      bump = this.springRate * this.bumpStopProgression * over * over;
    }

    // cap para evitar explosão numérica (estimado: 6× carga estática máx)
    const f = Math.max(0, Math.min(spring + damper + bump, 18000));
    this.compression = x;
    this.compressionVelocity = xd;
    this.lastForce = f;
    return f;
  }

  // droop (extensão além do curso livre): batente rígido, pequena força restauradora
  droopForce(compression) {
    if (compression < 0) {
      return this.springRate * 4 * (-compression); // rigidez 4× fora do curso (estimado)
    }
    return 0;
  }
}
