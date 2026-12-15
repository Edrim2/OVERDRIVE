// OVERDRIVE SIM — Aerodinâmica. (Etapa 2 — Item A)
//
//   F_arrasto  = −½ · ρ · Cd · A · v² · v̂              [opõe-se à velocidade]
//   F_down_eixo = +½ · ρ · Cl_eixo · A · v²            [sobre o eixo, p/ baixo]
//
//   ρ = 1.225 · (288 / T_ar_K) · (p_hPa / 1013)         [kg/m³]
//
// Item A: ar constante (15 °C, 1013 hPa); downforce aplicada como carga
// adicional nas rodas de cada eixo (telemetria). Dano/altura p/ Etapa 3+.

const RHO0 = 1.225;   // kg/m³ a 15 °C, nível do mar
const T0 = 288.15;    // K
const P0 = 1013;      // hPa

export class Aero {
  constructor(spec) {
    this.cd = spec.aero?.cd ?? 0.32;
    this.frontalArea = spec.dimensions?.frontalAreaM2 ?? 2.1;
    this.clFront = spec.aero?.clFront ?? 0.02;
    this.clRear = spec.aero?.clRear ?? 0.05;
    this.airTempC = 15;   // estimado, Item A
    this.pressureHpa = 1013;
  }

  // densidade do ar p/ condições atuais
  density() {
    return RHO0 * (T0 / (this.airTempC + 273.15)) * (this.pressureHpa / P0);
  }

  // forças a aplicar no chassi (mundo) e carga downforce por eixo (N)
  forces(speedMps) {
    const rho = this.density();
    const v2 = speedMps * speedMps;
    const drag = 0.5 * rho * this.cd * this.frontalArea * v2; // N
    const downFront = 0.5 * rho * this.clFront * this.frontalArea * v2;
    const downRear = 0.5 * rho * this.clRear * this.frontalArea * v2;
    return { drag, downFront, downRear };
  }
}
