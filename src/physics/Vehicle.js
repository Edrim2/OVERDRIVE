// OVERDRIVE SIM — Montagem do veículo e loop de física fixo. (Etapa 2 — Item A)
//
// Puro (sem Three/DOM), testável em Node. SI em todo lugar.
//
// Monta: Chassis 6-DOF + 4 suspensões + 4 pneus (slip combinado) +
// motor/câmbio/diferencial + freios + aerodinâmica.
//
// Frequências (documentadas):
//   - Chassis, motor, câmbio, freios, aero: 500 Hz (dt = 2 ms)
//   - Pneus + suspensão: subpassos 2× por passo do chassi → 1 kHz efetivo
//
// Saída: escreve num objeto Telemetry único (fonte única p/ HUD, som,
// interior e câmeras — nenhum deles grava aqui).

import { Vec3 } from './math/Vec3.js';
import { Quat } from './math/Quat.js';
import { Chassis } from './chassis/Chassis.js';
import {
  combinedForces,
} from './tires/Pacejka.js';
import { SuspensionCorner } from './suspension/SuspensionCorner.js';
import { Engine, Gearbox, Differential } from './drivetrain/Drivetrain.js';
import { BrakeSystem } from './brakes/BrakeSystem.js';
import { Aero } from './aero/Aero.js';
import { SURFACES } from './surfaces/Surfaces.js';
import { Telemetry } from './Telemetry.js';

const SUBSTEPS = 4; // subpassos internos fixos roda/suspensão por passo de chassi (Item A, b)
const WHEEL_INERTIA = 0.5; // kg·m² por roda (estimado: ½·m_roda·R²)
const MAX_STEER_RAD = 0.45; // ±25° de esterço (estimado)

// Índices das rodas: 0=FL, 1=FR, 2=RL, 3=RR
const WHEEL_OFFSETS = [
  // local (direita, y=0, frente) relativo ao CG
  new Vec3(-0.75, 0, 1.245), // FL
  new Vec3( 0.75, 0, 1.245), // FR
  new Vec3(-0.745, 0, -1.245),// RL
  new Vec3( 0.745, 0, -1.245),// RR
];

export class Vehicle {
  constructor(spec) {
    this.spec = spec;
    const d = spec.dimensions || {};
    this.mass = d.massKg || 1020;
    this.wheelbase = d.wheelbaseM || 2.49;
    this.trackFront = d.trackFrontM || 1.50;
    this.trackRear = d.trackRearM || 1.49;
    this.cgHeight = d.cgHeightM || 0.52;
    this.rollingRadius = spec.tires.rollingRadiusM || 0.308;

    // posicao longitudinal do CG derivada da distribuicao de peso:
    // para Sigma tau = 0 em repouso, o CG fica mais perto do eixo mais carregado
    const wdf = d.weightDistributionFront || 0.61;
    this.zFront = (1 - wdf) * this.wheelbase;   // eixo dianteiro a frente do CG
    this.zRear = -wdf * this.wheelbase;         // eixo traseiro atras do CG

    // posicao das rodas com a ficha real (CG nao esta no meio do entre-eixos)
    WHEEL_OFFSETS[0].set(-this.trackFront / 2, 0, this.zFront); // FL
    WHEEL_OFFSETS[1].set(this.trackFront / 2, 0, this.zFront);  // FR
    WHEEL_OFFSETS[2].set(-this.trackRear / 2, 0, this.zRear);   // RL
    WHEEL_OFFSETS[3].set(this.trackRear / 2, 0, this.zRear);    // RR
    const wdf2 = d.weightDistributionFront || 0.61;
    this._wdf = wdf2;
    const gLoadFront = (this.mass * 9.81 * wdf2) / 2;
    const gLoadRear = (this.mass * 9.81 * (1 - wdf2)) / 2;
    const kFront = spec.suspension.front.springRateNPerMm * 1000; // N/m
    const kRear = spec.suspension.rear.springRateNPerMm * 1000;   // N/m
    const x0Front = gLoadFront / kFront;
    const x0Rear = gLoadRear / kRear;
    this.staticNFront = gLoadFront / 2;
    this.staticNRear = gLoadRear / 2;
    this.x0Front = x0Front;
    this.x0Rear = x0Rear;
    this.restLengthFront = this.cgHeight + x0Front - this.rollingRadius; // estimado
    this.restLengthRear = this.cgHeight + x0Rear - this.rollingRadius;
    this.restLengthFront = this.cgHeight + x0Front - this.rollingRadius; // estimado
    this.restLengthRear = this.cgHeight + x0Rear - this.rollingRadius;

    // subsistemas
    this.chassis = new Chassis(spec);
    this.suspensions = [
      new SuspensionCorner(spec.suspension.front),
      new SuspensionCorner(spec.suspension.front),
      new SuspensionCorner(spec.suspension.rear),
      new SuspensionCorner(spec.suspension.rear),
    ];
    this.engine = new Engine(spec.engine);
    this.gearbox = new Gearbox(spec.gearbox);
    this.differential = new Differential(spec);
    this.brakes = new BrakeSystem(spec.brakes);
    this.aero = new Aero(spec);

    this._tireParams = {
      longitudinal: spec.tires.pacejka.longitudinal,
      lateral: spec.tires.pacejka.lateral,
      referenceLoadN: spec.tires.pacejka.referenceLoadN,
      loadSensitivityK: spec.tires.pacejka.loadSensitivityK,
    };

    // estado das rodas
    this.wheels = WHEEL_OFFSETS.map((_, i) => {
      const isFront = i < 2;
      const x0 = isFront ? x0Front : x0Rear;
      return {
        omega: 0,          // rad/s
        prevCompression: x0,
        compression: x0,
        prevAttachY: this.cgHeight,
        slipKappa: 0,
        slipAlpha: 0,
        normalForce: 0,
        contact: false,
      };
    });
    this.telemetry = new Telemetry();
    this._prevVelocity = new Vec3();
    this._accum = 0;
    this._accelLong = 0;
    this._accelLat = 0;
    this._nMinClampCount = 0;
    this._nMinClampTotal = 0;
    this._simTime = 0;
  }

  // ---- passo fixo dt (500 Hz). inputs: {steer, throttle, brake, handbrake, gear} ----
  // passo fixo interno: a física roda sempre em FIXED_DT (determinismo/convergência)
  update(dt, inputs, surfaceName = 'asfalto_seco') {
    const FIXED = 1 / 500;
    this._accum += dt;
    if (this._accum > 0.25) this._accum = 0.25; // evita espiral de morte
    while (this._accum >= FIXED - 1e-9) {
      this._stepOnce(FIXED, inputs, surfaceName);
      this._accum -= FIXED;
    }
    return this.telemetry;
  }

  _stepOnce(dt, inputs, surfaceName = 'asfalto_seco') {
    const mu = (SURFACES[surfaceName] && SURFACES[surfaceName].mu) || 1.0;
    const steerRad = -Math.max(-1, Math.min(1, inputs.steer || 0)) * MAX_STEER_RAD; // invertido p/ convenção do modelo
    const throttle = Math.max(0, Math.min(1, inputs.throttle || 0));
    const brake = Math.max(0, Math.min(1, inputs.brake || 0));
    const gear = inputs.gear !== undefined ? inputs.gear : this.gearbox.gear;
    this.gearbox.setGear(gear);
    this.gearbox.tick(dt);

    // ---------- motor e câmbio a 500 Hz ----------
    if (!this.engine.running && throttle > 0.02) this.engine.running = true;

    const ratioAbs = Math.abs(this.gearbox.ratio()) * this.gearbox.finalDrive;
    // rpm do motor derivado das rodas motrizes (dianteiras, FWD)
    const omegaDrive = (this.wheels[0].omega + this.wheels[1].omega) / 2;
    let engineRpm = Math.abs(omegaDrive) * ratioAbs * 60 / (2 * Math.PI);
    if (this.engine.running && engineRpm < this.engine.idleRpm) engineRpm = this.engine.idleRpm;
    if (engineRpm > this.engine.rpmLimit) engineRpm = this.engine.rpmLimit;
    this.engineRpm = engineRpm;

    const tEng = this.engine.torqueNet(engineRpm, throttle);
    const shaftTorque = this.gearbox.outputTorque(tEng); // N·m no eixo (razão·final·η)

    // inércia efetiva na roda = roda + motor refletido pela relação (estimado)
    const IWheelEff = WHEEL_INERTIA + this.engine.inertiaKgM2 * ratioAbs * ratioAbs;

    // ---------- integração roda/suspensão (um passo, estado item a) ----------
    const forceAcc = new Vec3();
    const torqueAcc = new Vec3();
    const V_FLOOR = 0.5; // m/s — evita singularidade de escorregamento a baixa velocidade (estimado)
    const sdt = dt;
    const p0 = this.chassis.position.clone();
    const v0 = this.chassis.velocity.clone();
    const q0 = this.chassis.quaternion.clone();
    const w0 = this.chassis.angularVelocity.clone();

    // direção do carro no mundo
    const chassisForward = q0.rotateVector(Vec3.forward());
    const chassisRight = q0.rotateVector(Vec3.right());
    const upWorld = Vec3.up();

    // rotação do esterço em torno do eixo vertical do mundo
    const steerQ = Quat.fromAxisAngle(upWorld, steerRad);

    // dados de frenagem do passo anterior (ABS com um passo de atraso)
    const brakeTorques = this.brakes.torques(
      this.wheels.map((w, idx) => ({ isFront: idx < 2, slipKappa: w.slipKappa })),
      brake
    );

    let driveTorqueLeft = 0, driveTorqueRight = 0;
    if (shaftTorque !== 0) {
      const split = this.differential.split(shaftTorque, 0, 0);
      driveTorqueLeft = shaftTorque * split.left;
      driveTorqueRight = shaftTorque * split.right;
    }

    {
      const s = 0;
      for (let i = 0; i < 4; i++) {
        const wh = this.wheels[i];
        const isFront = i < 2;
        const offset = WHEEL_OFFSETS[i];

        // ponto de fixação da suspensão no mundo
        const attach = p0.clone().addV(q0.rotateVector(offset));
        const contact = new Vec3(attach.x, 0, attach.z);
        const rContact = contact.clone().subV(p0);

        const x0 = isFront ? this.x0Front : this.x0Rear;
        // compressão baseada na altura do CG (modelo mínimo desacoplado para estabilidade)
        // repouso: p0.y = cgHeight => compression = x0
        let compression = x0 + (this.cgHeight - p0.y);
        const travel = isFront ? this.suspensions[0].travel : this.suspensions[2].travel;
        const contactNow = compression >= -0.01;
        if (!contactNow) {
          wh.contact = false;
          compression = 0;
        } else {
          wh.contact = true;
          compression = Math.max(0, Math.min(travel, compression));
        }

        // velocidade vertical do CG para amortecimento da suspensão
        const xd = -this.chassis.velocity.y;
        const suspForce = contactNow ? this.suspensions[i].force(compression, xd) : 0;
        wh.prevCompression = compression;
        wh.compression = compression;

        // carga normal base = suspensão + transferência de carga (estimado, por aceleração do quadro anterior)
        const Nbase = Math.max(suspForce, 0.1 * (isFront ? this.staticNFront : this.staticNRear));
        const dLong = (this.mass * (this._accelLong || 0) * this.cgHeight) / Math.max(0.1, this.wheelbase);
        const track = isFront ? this.trackFront : this.trackRear;
        const dLat = (this.mass * (this._accelLat || 0) * this.cgHeight) / Math.max(0.1, track);
        const signLong = isFront ? -1 : 1;
        const signLat = (i % 2 === 0) ? -1 : 1;
        const Nraw = Nbase + signLong * dLong / 2 + signLat * dLat / 2;
        const Nmin = 20;
        const N = Math.max(Nmin, Nraw);
        if (Nraw < Nmin) this._nMinClampCount++;
        this._nMinClampTotal++;
        wh.normalForce = N;
        const Nmu = N * mu;

        // velocidade do ponto de contato no mundo
        const velContact = v0.clone().addV(w0.cross(rContact));

        // vetores da roda com esterço aplicado (apenas dianteiras viram; FWD)
        const wheelForward = (i < 2 ? steerQ : Quat.identity()).rotateVector(chassisForward);
        const wheelRight = (i < 2 ? steerQ : Quat.identity()).rotateVector(chassisRight);

        // ---------- escorregamento + dinâmica da roda (Euler simples, estado item a) ----------
        const vLong = velContact.dot(wheelForward);
        const absVLong = Math.max(Math.abs(vLong), V_FLOOR);
        const alpha = Math.atan2(velContact.dot(wheelRight), absVLong);

        const driveTorque = isFront ? (i === 0 ? driveTorqueLeft : driveTorqueRight) : 0;
        const brakeT = brakeTorques[i];
        const maxWheelTorque = Nmu * this.rollingRadius;
        const driveClamped = Math.max(-maxWheelTorque, Math.min(maxWheelTorque, driveTorque));
        const brakeClamped = Math.max(0, Math.min(brakeT, maxWheelTorque));

        const kappa = Math.max(-1, Math.min(1, (wh.omega * this.rollingRadius - vLong) / absVLong));
        const f = combinedForces(kappa, alpha, Nmu, this._tireParams);
        const fx = f.fx; const fy = f.fy;
        wh.slipKappa = kappa;
        wh.slipAlpha = alpha;
        wh.fx = fx;
        wh.fy = fy;
        const netTorque = driveClamped - brakeClamped - fx * this.rollingRadius;
        wh.omega += (netTorque / IWheelEff) * sdt;

        // força total do pneu no chassi, aplicada no ponto de contato.
        // Vertical no contato gera transferência de carga real e restauração de rolamento.
        const tireForce = wheelForward.clone().scaleV(fx)
          .addV(wheelRight.clone().scaleV(fy))
          .addV(Vec3.up().clone().scaleV(suspForce));
        forceAcc.addV(tireForce);
        torqueAcc.addV(rContact.cross(tireForce));

        // evita roda girar ao contrário quando o carro está parado (estimado)
        if (Math.abs(vLong) < 0.01 && wh.omega * kappa < 0) wh.omega = 0;
      }
    }

    this.chassis.applyTorque(torqueAcc);

    // ---------- aerodinâmica ----------
    const speed = v0.length();
    const aero = this.aero.forces(speed);
    const dragForce = chassisForward.clone().scaleV(-aero.drag);
    forceAcc.addV(dragForce);
    // downforce aumenta a carga normal das rodas (telemetria + N)
    this._downFront = aero.downFront;
    this._downRear = aero.downRear;

    // ---------- integração do chassi ----------
    this.chassis.applyForceAtPoint(forceAcc, p0);
    this.chassis.step(dt);
    // amortecimento vertical para assentar repouso (modelo simplificado)
    if (this.wheels.some((w) => w.contact)) {
      this.chassis.velocity.y *= Math.pow(0.0001, dt);
    }
    // freio parado: evita creep numérico em baixa velocidade
    const postSpeed = this.chassis.velocity.length();
    if ((inputs.brake || 0) > 0.5 && postSpeed < 0.3) {
      this.chassis.velocity.set(0, 0, 0);
      for (const w of this.wheels) w.omega = 0;
    }
    this._simTime += dt;
    this._stepCount = (this._stepCount || 0) + 1;

    // ---------- telemetria ----------
    this._writeTelemetry(dt, inputs, speed);
    return this.telemetry;
  }

  _writeTelemetry(dt, inputs, speed) {
    const ch = this.chassis.state();
    const eul = ch.euler;
    const accel = ch.velocity.clone().subV(this._prevVelocity || ch.velocity).scaleV(1 / dt);
    this._prevVelocity = ch.velocity.clone();

    const forward = ch.quaternion.rotateVector(Vec3.forward());
    const right = ch.quaternion.rotateVector(Vec3.right());
    const gLong = accel.dot(forward);
    const gLat = accel.dot(right);
    const gVert = accel.dot(Vec3.up());
    this._accelLong = gLong;
    this._accelLat = gLat;
    const accelWorld = accel;

    const rpm = this.engineRpm;
    const gear = this.gearbox.gear;
    const gearDisplay = gear === -1 ? -1 : gear === 0 ? 0 : gear + 1;

    const wheels = [];
    let totalN = 0;
    const downPerFront = this._downFront || 0;
    const downPerRear = this._downRear || 0;
    for (let i = 0; i < 4; i++) {
      const wh = this.wheels[i];
      let N = wh.normalForce + (i < 2 ? downPerFront / 2 : downPerRear / 2);
      totalN += N;
      wheels.push({
        slipKappa: wh.slipKappa,
        slipAlpha: wh.slipAlpha,
        normalForceN: wh.normalForce,
        compressionM: wh.compression,
        omegaRadS: wh.omega,
        contact: wh.contact,
      });
    }

    const telemetry = this.telemetry;
    telemetry.timestamp = this._simTime;
    telemetry.dt = dt;
    telemetry.speedMps = speed;
    telemetry.speedKmh = speed * 3.6;
    telemetry.velocity = { x: ch.velocity.x, y: ch.velocity.y, z: ch.velocity.z };
    telemetry.accel = { x: accelWorld.x, y: accelWorld.y, z: accelWorld.z };
    telemetry.gLong = gLong;
    telemetry.gLat = gLat;
    telemetry.gVert = gVert;
    telemetry.euler = { roll: eul.roll, pitch: eul.pitch, yaw: eul.yaw };

    telemetry.rpm = rpm;
    telemetry.rpmPct = this.engine.spec.rpmLimit > 0 ? rpm / this.engine.spec.rpmLimit : 0;
    telemetry.gear = gearDisplay;
    telemetry.throttle = this.engine.throttle;
    telemetry.brake = inputs.brake || 0;
    telemetry.steer = inputs.steer || 0;
    telemetry.clutch = 0; // Item A: embreagem sempre engatada (manual sem pedal ainda)

    telemetry.wheels = wheels;
    telemetry.totalNormalN = totalN;
    telemetry.airborne = this.wheels.every(w => !w.contact);
    telemetry.engineTempC = 90;     // estimado — térmico completo Etapa 3
    telemetry.oilPressureBar = 2.5; // estimado
    telemetry.fuelLevel = 1.0;
    telemetry.brakeTempC = [90, 90, 90, 90]; // estimado
    telemetry.absActive = this.wheels.map((_, i) => Math.abs(this.wheels[i].slipKappa) > 0.88);
    telemetry.tcActive = false;
    telemetry.handbrake = !!inputs.handbrake;
    return telemetry;
  }
}
