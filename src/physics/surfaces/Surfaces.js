// OVERDRIVE SIM — Superfícies, pista e clima. (Etapa 4)
//
// Cada superfície define:
//   mu            coeficiente de atrito base (multiplicador no D do Pacejka)
//   rollingRes    resistência à rolagem
//   vibration     amplitude de ruído/vibração (direção + áudio)
//   compliance    cedência (grama/terra afunda, zebra é rígida e irregular)
//
// Tabela inicial: asfalto_seco, asfalto_molhado, zebra, grama, terra, cascalho, areia.
//
// Evolução da pista (borracha):
//   μ_loca = μ · (1 + Δμ_rubber · cobertura)     [cresce com voltas/tráfego]
//
// Clima:
//   chuva(t): profundidade de água w(t) = ∫ intensidade dt − drenagem
//   aquaplanagem: se w > sulcos_pneu(v) → μ_colapso parcial (função de v)
//   T_ar afeta resfriamento dos pneus; T_pista afeta μ e pressão dos pneus.

export const SURFACES = {
  asfalto_seco: { mu: 1.0, rollingRes: 0.015, vibration: 0.05, compliance: 0.0 },
  asfalto_molhado: { mu: 0.72, rollingRes: 0.018, vibration: 0.08, compliance: 0.0 },
  zebra: { mu: 0.95, rollingRes: 0.02, vibration: 1.0, compliance: 0.15 },
  grama: { mu: 0.55, rollingRes: 0.06, vibration: 0.35, compliance: 0.5 },
  terra: { mu: 0.6, rollingRes: 0.055, vibration: 0.5, compliance: 0.6 },
  cascalho: { mu: 0.5, rollingRes: 0.08, vibration: 0.8, compliance: 0.7 },
  areia: { mu: 0.4, rollingRes: 0.12, vibration: 0.3, compliance: 0.9 },
};

export class Weather {
  constructor() {
    // TODO(Etapa 4): airTemp, trackTemp, rainIntensity(t), waterDepth(t)
  }
}
