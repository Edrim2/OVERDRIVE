// OVERDRIVE SIM — Modelo de pneu simplificado (Etapa 2 — Item A).
//
// Baseado na estrutura da Magic Formula (Pacejka); o modelo completo com
// térmico/pressão/desgaste fica p/ Etapa 3. Aqui, só a parte geométrica.
//
// SI: forças em N, ângulos em rad, cargas em N, slip adimensional.
//
//   F0(s) = D · sin( C · atan( B·s − E·(B·s − atan(B·s)) ) )
//
//   D = μ(Fz) · Fz                      [pico da curva]
//   μ(Fz) = μ0 · (1 − k_load · (Fz − Fz_ref)/Fz_ref)   [sensibilidade à carga]
//
//   longitudinal: κ = (ω·R − v_long) / |v_long|
//   lateral:      α = atan2(v_lat, |v_long|)
//
// Slip combinado (elipse de atrito, aproximação documentada como estimado):
//   σx = Fx_puro / D_lon,  σy = Fy_puro / D_lat,  σ = √(σx² + σy²)
//   se σ > 1 → escala (κ, α) por 1/σ   (mantém na elipse)

const EPS = 1e-4; // evita divisão por zero em v_long ≈ 0

export function loadSensitivityMu(mu0, fz, refLoad, kLoad) {
  // μ cai linearmente com a carga acima da referência (essencial p/
  // transferência de carga gerar sub/sobre-esterço)
  const mu = mu0 * (1 - kLoad * (fz - refLoad) / refLoad);
  return Math.max(0.15, Math.min(mu0, mu)); // clamp sanitário
}

export function magicFormula(slip, B, C, D, E) {
  const Bs = B * slip;
  return D * Math.sin(C * Math.atan(Bs - E * (Bs - Math.atan(Bs))));
}

// Força longitudinal pura em função da razão de escorregamento κ
export function longitudinalForce(kappa, fz, params) {
  const { B, C, E, mu0 } = params.longitudinal;
  const mu = loadSensitivityMu(mu0, fz, params.referenceLoadN, params.loadSensitivityK);
  const D = mu * fz;
  // além de |κ| ≈ 0,5 a força não cresce mais: satura no atrito de deslizamento,
  // o que impede a roda de girar livremente (estimado)
  const k = Math.max(-0.5, Math.min(0.5, kappa));
  return magicFormula(k, B, C, D, E);
}

// Força lateral pura em função do ângulo de escorregamento α
export function lateralForce(alpha, fz, params) {
  const { B, C, E, mu0 } = params.lateral;
  const mu = loadSensitivityMu(mu0, fz, params.referenceLoadN, params.loadSensitivityK);
  const D = mu * fz;
  const a = Math.max(-0.5, Math.min(0.5, alpha));
  return magicFormula(a, B, C, D, E);
}

// Slip combinado: limita (Fx, Fy) à elipse de atrito N·μ
// Normalização direta na elipse (garante |F| <= μ*Fz em qualquer combinação).
export function combinedForces(kappa, alpha, fz, params) {
  const lon = longitudinalForce(kappa, fz, params);
  const lat = lateralForce(alpha, fz, params);

  const Dlon = loadSensitivityMu(params.longitudinal.mu0, fz, params.referenceLoadN, params.loadSensitivityK) * fz;
  const Dlat = loadSensitivityMu(params.lateral.mu0, fz, params.referenceLoadN, params.loadSensitivityK) * fz;

  const sx = Dlon > 1e-6 ? lon / Dlon : 0;
  const sy = Dlat > 1e-6 ? lat / Dlat : 0;
  const sigma = Math.hypot(sx, sy);

  if (sigma > 1) {
    const k = 1 / sigma;
    return { fx: lon * k, fy: lat * k };
  }
  return { fx: lon, fy: lat };
}

// Velocidade do ponto de contato da roda no mundo:
//   v_contato = v_chassi + ω × r,  r = vetor CG → ponto de contato
// Slips a partir daí (chamado pelo Vehicle a cada subpasso):
export function wheelSlips(wheelVelocityWorld, contactRelWorld, angularVelocityWorld,
                           wheelForwardWorld, wheelRightWorld, wheelAngularSpeed, radius) {
  const r = contactRelWorld;
  const vel = wheelVelocityWorld.clone().addV(angularVelocityWorld.cross(r));
  const vLong = vel.dot(wheelForwardWorld);
  const vLat = vel.dot(wheelRightWorld);
  const absVLong = Math.max(Math.abs(vLong), EPS);

  const kappa = Math.max(-1, Math.min(1, (wheelAngularSpeed * radius - vLong) / absVLong)); // >0 = aceleração da roda, limitado a ±1 (deslizamento pleno)
  const alpha = Math.atan2(vLat, absVLong);                      // sinal pela geometria

  return { kappa, alpha, vLong, vLat, absVLong };
}
