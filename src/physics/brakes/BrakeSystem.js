// OVERDRIVE SIM — Sistema de frenagem. (Etapa 3)
//
// Torque por roda:  T_i = T_pedaal · bias_i · |C_alvo|
// Distribuição fixa diant/traseira (JSON) + balanço dinâmico opcional.
//
// Modelo térmico (fading):
//   Ṫ = (P_inst − h·(T − T_ar)) / (m·c)     [P = T·ω, calor por atrito]
//   μ_freio(T) = μ0 · f(T): cai acima da faixa ideal (≈ 350–500 °C)
//
// ABS opcional: libera pressão quando slip longitudinal > limiar,
//   restabelece abaixo dele (ciclo por roda).

export class BrakeSystem {
  constructor(spec) {
    this.spec = spec; // { maxTorque, biasFront, thermalMass, cooling, abs }
    // TODO(Etapa 3): temperatura por roda, eficiência, estado ABS.
  }

  torque(/* wheel, pedal, speed */) {
    return 0; // TODO(Etapa 3)
  }
}
