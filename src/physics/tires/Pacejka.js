// OVERDRIVE SIM — Modelo de pneu: Magic Formula (Pacejka). (Etapa 3)
//
// Força pura de slip (sem temperatura/desgaste — camada separada):
//
//   F0(s) = D · sin( C · atan( B·s − E·(B·s − atan(B·s)) ) )
//
//   B = rigidez de slip (curvatura inicial), C = forma (lateral≈1.3, long≈1.65),
//   D = pico = μ(Fz) · Fz,  E = curvatura do pico.
//
// Sensibilidade à carga (μ cai com Fz — essencial p/ transferência de carga):
//   μ(Fz) = μ0 · (1 − k_load · (Fz − Fz_ref)/Fz_ref)
//
// Slip:
//   lateral:  α = atan(v_lat / |v_long|)          [ângulo de escorregamento]
//   long.:    κ = (ω·R − v_long) / |v_long|       [razão de escorregamento]
//
// Slip combinado (elipse): normaliza σx, σy = F0(s)/D  e usa
//   σ = √(σx² + σy²), aplicando F = F0(σ) na direção resultante,
//   preservando a elipse de atrito (N·μ).
//
// Camadas por roda (Etapa 3): temperatura (3 zonas), pressão, desgaste,
// água/aquaplanagem → multiplicam μ efetivo antes de D.

export function magicFormula(slip, B, C, D, E) {
  const Bs = B * slip;
  return D * Math.sin(C * Math.atan(Bs - E * (Bs - Math.atan(Bs))));
}

export function longitudinalForce(/* slipRatio, Fz, params, state */) {
  return 0; // TODO(Etapa 3)
}

export function lateralForce(/* slipAngle, Fz, params, state */) {
  return 0; // TODO(Etapa 3)
}

export function combinedForces(/* vLong, vLat, omega, radius, Fz, params, state */) {
  return { fx: 0, fy: 0 }; // TODO(Etapa 3)
}
