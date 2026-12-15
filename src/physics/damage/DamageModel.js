// OVERDRIVE SIM — Dano e deformação. (Etapa 5)
//
// Colisão: pontos de contato do chassi vs terreno/objetos.
//   penalidade:  F = k·penetração + c·velocidade_de_separação  (limitada)
//   energia > limiar → dano.
//
// Efeitos do dano (parâmetros derivados da deformação):
//   - aerodinâmica: Cd↑ e balanço alterado (painel diant/tras deformados)
//   - motor: perda de potência acumulada; radiador → temperatura sobe mais
//   - direção: convergência desalinhada (puxa)
//   - câmbio/embreagem: falhas progressivas
//   - visual: malha deformada (vértices movidos na direção do impacto)

export class DamageModel {
  constructor(spec) {
    this.spec = spec;
    this.levels = { aero: 0, engine: 0, steering: 0, gearbox: 0 }; // 0..1
  }

  registerImpact(/* contactPoint, force */) {
    // TODO(Etapa 5)
  }

  applyToSpec(baseSpec) {
    return baseSpec; // TODO(Etapa 5): devolve spec degradado
  }
}
