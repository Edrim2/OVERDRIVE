// OVERDRIVE SIM — Motor, câmbio e diferencial. (Etapa 2–3)
//
// Motor:
//   T_motor(ω)  = curva interpolada (JSON) · carga_acionador − freio_motor(ω)
//   limitador:  corta ignição acima de rpm_limite (com histerese)
//   inércia:    ω̇ = (T_motor − T_carga_via_embreagem) / I_motor
//
// Câmbio:
//   T_roda = T_motor · razão_marcha · final_drive · η
//   troca: corte de torque durante tempo de troca (shiftTime)
//
// Diferencial (LSD opcional):
//   split aberto:      T_L = T_R = T_eixo/2
//   bloqueado:         T_L − T_R limitado pelo torque de bloqueio
//   LSD:               bloqueio = preload + rampa_power·T_entrada
//                        (limitado por atrito dos discos e Δω L/R)
//   power/coast ramps controlam o bloqueio acelerando vs freio-motor.

export class Engine {
  constructor(spec) {
    this.spec = spec; // { torqueCurve [[rpm, N·m]], rpmLimit, inertia }
    // TODO(Etapa 2): rpm, throttle, temperatura, consumo.
  }

  torqueAt(/* rpm */) {
    return 0; // TODO(Etapa 2) — interpolação da curva
  }
}

export class Gearbox {
  constructor(spec) {
    this.spec = spec; // { ratios: [], finalDrive, shiftTime }
  }
}

export class Differential {
  constructor(spec) {
    this.spec = spec; // { type: 'open'|'lsd'|'locked', preload, powerRamp, coastRamp }
  }
}
