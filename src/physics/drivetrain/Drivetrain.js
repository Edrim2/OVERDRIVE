// OVERDRIVE SIM — Motor, câmbio e diferencial. (Etapa 2–3 — Item A)
//
// Motor: curva de torque estática (interpolação linear do JSON) + freio-motor.
// A rotação do motor é derivada das rodas motrizes pela relação de marcha
// (embreagem engatada, Item A: sem modelagem de patinação de embreagem).
//
//   T_eng(rpm, throttle) = T_curva(rpm)·throttle − T_freio_motor(rpm)·(1 − throttle)
//   corte de ignição acima de rpmLimit
//
// Câmbio:
//   T_roda = T_eng · razão_marcha · final_drive · η
//
// Diferencial: aberto (Item A); LSD/bloqueado p/ Etapa 3.

export function engineTorqueAt(rpm, torqueCurve) {
  if (rpm <= 0) return 0;
  let i = 0;
  while (i + 1 < torqueCurve.length && torqueCurve[i + 1][0] < rpm) i++;
  const [r0, t0] = torqueCurve[i];
  const [r1, t1] = torqueCurve[i + 1] || [rpm, t0];
  if (r1 === r0) return t0;
  const fr = (rpm - r0) / (r1 - r0);
  return t0 + (t1 - t0) * fr;
}

// freio-motor quando o acelerador está solto (estimado)
export function engineBrakeTorque(rpm, rpmIdle) {
  if (rpm <= rpmIdle) return 0;
  return 0.015 * rpm * rpm / 1e6; // ≈ 6 N·m a 6500 rpm, suave
}

export class Engine {
  constructor(spec) {
    this.spec = spec;
    this.torqueCurve = spec.torqueCurve || [[0, 0]];
    this.rpmLimit = spec.rpmLimit || 6500;
    this.idleRpm = spec.idleRpm || 850;
    this.inertiaKgM2 = spec.inertiaKgM2 || 0.18;
    this.running = false;
    this.throttle = 0;
  }

  // torque líquido do motor em N·m para um dado rpm e acelerador (0..1)
  torqueNet(rpm, throttle) {
    throttle = Math.max(0, Math.min(1, throttle));
    let t;
    if (rpm >= this.rpmLimit) {
      t = 0; // corte de ignição
    } else {
      t = engineTorqueAt(rpm, this.torqueCurve) * throttle;
    }
    if (throttle < 0.05) t -= engineBrakeTorque(rpm, this.idleRpm);
    return t;
  }
}

export class Gearbox {
  constructor(spec) {
    this.ratios = spec.ratios || [1];
    this.finalDrive = spec.finalDrive || 1;
    this.efficiency = spec.efficiency || 1;
    this.reverse = spec.reverse || 1;
    this.gear = 0; // 0 = primeira (índice), marcha ré = -1
    this.shiftTimeS = spec.shiftTimeS || 0;
    this._shiftTimer = 0;
  }

  setGear(gearIndex) {
    if (gearIndex >= -1 && gearIndex < this.ratios.length && gearIndex !== this.gear) {
      this.gear = gearIndex;
      this._shiftTimer = this.shiftTimeS; // corte de torque durante a troca
    }
  }

  tick(dt) {
    if (this._shiftTimer > 0) this._shiftTimer = Math.max(0, this._shiftTimer - dt);
  }

  ratio() {
    if (this.gear === -1) return -this.reverse;
    return this.ratios[this.gear] || 1;
  }

  outputTorque(engineTorque) {
    if (this._shiftTimer > 0) return 0; // corte de tempo de troca
    return engineTorque * this.ratio() * this.finalDrive * this.efficiency;
  }

  wheelSpeedFromRpm(rpm, rollingRadiusM) {
    const ratio = this.ratio();
    const omegaEng = rpm * 2 * Math.PI / 60;
    return omegaEng / (Math.abs(ratio) * this.finalDrive) * rollingRadiusM;
  }

  rpmFromWheelSpeed(wheelSpeedMps, rollingRadiusM) {
    const ratio = this.ratio();
    const omegaWheel = wheelSpeedMps / rollingRadiusM;
    return omegaWheel * Math.abs(ratio) * this.finalDrive * 60 / (2 * Math.PI);
  }
}

export class Differential {
  constructor(spec) {
    this.type = spec.differential.type || 'open';
    this.preload = spec.differential.lsd?.preloadNm || 0;
    this.powerRamp = spec.differential.lsd?.powerRamp || 0;
    this.coastRamp = spec.differential.lsd?.coastRamp || 0;
  }

  split(engineTorque, diffOmegaLeft, diffOmegaRight) {
    const total = Math.abs(engineTorque);
    if (this.type === 'locked') return { left: 0.5, right: 0.5 };
    if (this.type === 'lsd') {
      const lock = Math.min(1, this.preload + this.powerRamp * total / 1000);
      const delta = Math.abs(diffOmegaLeft - diffOmegaRight);
      const bias = 0.5 + Math.sign(diffOmegaLeft - diffOmegaRight) * Math.min(delta / 50, 0.3) * lock;
      return { left: Math.max(0, Math.min(1, bias)), right: Math.max(0, Math.min(1, 1 - bias)) };
    }
    return { left: 0.5, right: 0.5 }; // aberto
  }
}
