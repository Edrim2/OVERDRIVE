// OVERDRIVE SIM — Telemetria única. (Etapa 3, item 1 — Item A implementado agora)
//
// Fonte única da verdade: apenas o Vehicle grava aqui. HUD, som, interior e
// câmeras só LEEM. Nenhum desses recalcula física.
//
// Unidades SI internamente; conversão p/ km/h, psi, °C é feita na interface.

export class Telemetry {
  constructor() {
    this.reset();
  }

  reset() {
    this.timestamp = 0;          // s, tempo de simulação (determinístico)
    this.dt = 0;                 // s, passo do último update

    // chassi
    this.speedMps = 0;           // m/s
    this.speedKmh = 0;           // km/h (interface)
    this.velocity = { x: 0, y: 0, z: 0 };
    this.accel = { x: 0, y: 0, z: 0 };      // m/s² do chassi (gravidade excluída)
    this.gLong = 0;              // m/s² ao longo do eixo do carro (+ frente)
    this.gLat = 0;               // m/s² lateral (+ esquerda)
    this.gVert = 0;              // m/s² vertical
    this.euler = { roll: 0, pitch: 0, yaw: 0 }; // graus

    // motor / câmbio
    this.rpm = 0;
    this.rpmPct = 0;             // 0..1 do limite
    this.gear = 1;               // 1..N, 0 = ponto morto, -1 = ré
    this.throttle = 0;           // 0..1
    this.brake = 0;              // 0..1
    this.steer = 0;              // −1..1 (volante)
    this.clutch = 0;             // 0..1

    // rodas (índice: 0=FL, 1=FR, 2=RL, 3=RR)
    this.wheels = [
      { slipKappa: 0, slipAlpha: 0, normalForceN: 0, compressionM: 0, omegaRadS: 0 },
      { slipKappa: 0, slipAlpha: 0, normalForceN: 0, compressionM: 0, omegaRadS: 0 },
      { slipKappa: 0, slipAlpha: 0, normalForceN: 0, compressionM: 0, omegaRadS: 0 },
      { slipKappa: 0, slipAlpha: 0, normalForceN: 0, compressionM: 0, omegaRadS: 0 },
    ];

    // subsistemas (pré-calculados pelo Vehicle, lidos por som/HUD/interior)
    this.engineTempC = 90;       // estimado, Item A (térmico completo Etapa 3)
    this.oilPressureBar = 2.5;   // estimado
    this.fuelLevel = 1.0;        // 0..1
    this.brakeTempC = [90, 90, 90, 90]; // estimado
    this.absActive = [false, false, false, false];
    this.tcActive = false;
    this.handbrake = false;
    this.airborne = false;

    // eventos (disparados pelo Vehicle, lidos uma vez por consumidor e limpos)
    this.events = {
      gearShift: false,      // troca de marcha
      absPulse: [false, false, false, false],
      wheelSpin: [false, false, false, false],
      impact: null,          // { point, forceN } ou null
    };
  }

  // consome evento: retorna true se havia evento não lido (p/ som etc.)
  takeEvent(kind) {
    const ev = this.events;
    if (kind === 'gearShift') { const v = ev.gearShift; ev.gearShift = false; return v; }
    if (kind === 'absPulse') {
      const v = [...ev.absPulse];
      ev.absPulse.fill(false);
      return v;
    }
    if (kind === 'wheelSpin') {
      const v = [...ev.wheelSpin];
      ev.wheelSpin.fill(false);
      return v;
    }
    if (kind === 'impact') { const v = ev.impact; ev.impact = null; return v; }
    return false;
  }
}
