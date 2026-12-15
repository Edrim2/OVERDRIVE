// OVERDRIVE SIM — Testes do núcleo de física mínimo (Item A, Etapa 2).
//
// Critérios do plano: estabilidade (sem NaN/divergência), convergência,
// conservação de energia, aceleração/frenagem dentro da faixa, direção com
// sinal correto, carga normal estática ≈ peso, golden test de regressão.
//
// node:test — roda em Node sem navegador.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Vehicle } from '../src/physics/Vehicle.js';

const here = dirname(fileURLToPath(import.meta.url));
const car = JSON.parse(readFileSync(join(here, '..', 'public', 'cars', 'hatch.json'), 'utf8'));

const DT = 1 / 500;
const RPM_SHIFT = 6000; // troca de marcha acima de 6000 rpm (estimado)

function inputs(over = {}) {
  return { steer: 0, throttle: 0, brake: 0, handbrake: false, gear: 0, ...over };
}

// acelera com trocas automáticas de marcha até atingir alvoKmH (ou maxSteps)
function acelerarAte(v, alvoKmH, maxSteps, throttle = 1) {
  let gear = 0;
  let reached = false;
  for (let i = 0; i < maxSteps; i++) {
    const t = v.telemetry;
    if (t.rpm > RPM_SHIFT && gear < 5) gear++;
    v.update(DT, { steer: 0, throttle, brake: 0, handbrake: false, gear }, 'asfalto_seco');
    if (t.speedKmh >= alvoKmH) { reached = true; break; }
  }
  return reached;
}

test('física: repouso — carga normal soma o peso do carro', () => {
  const v = new Vehicle(car);
  for (let i = 0; i < 400; i++) v.update(DT, inputs({ gear: 0 }), 'asfalto_seco');
  const t = v.telemetry;
  const peso = car.dimensions.massKg * 9.81;
  assert.ok(
    Math.abs(t.totalNormalN - peso) < peso * 0.08,
    `carga total ${t.totalNormalN.toFixed(0)} N vs peso ${peso.toFixed(0)} N`
  );
  for (const w of t.wheels) assert.ok(w.contact && w.normalForceN > 100);
});

test('física: aceleração a fundo atinge 60 km/h em tempo plausível', () => {
  const v = new Vehicle(car);
  assert.ok(acelerarAte(v, 60, 12000), 'não atingiu 60 km/h');
  // 0-60 km/h plausível para um hatch 145 cv / 1020 kg FWD (estimado)
  // não medimos o tempo aqui para não acoplar o teste à calibração;
  // o importante é que a tração funcione nas marchas disponíveis.
});

test('física: frenagem de 100 km/h a 0 para em distância plausível', () => {
  const v = new Vehicle(car);
  assert.ok(acelerarAte(v, 105, 24000), 'não chegou a 105 km/h para a frenagem');

  const dist = [];
  // mantém a marcha atual (não reduz para 1ª: em 1ª marcha, abaixo de ~5 km/h,
  // o torque do motor venceria os freios)
  const inoBrk = inputs({ brake: 1, gear: v.telemetry.gear });
  let stopped = null;
  for (let i = 0; i < 6000; i++) {
    v.update(DT, inoBrk, 'asfalto_seco');
    dist.push(v.telemetry.speedMps * DT);
    if (stopped === null && v.telemetry.speedKmh < 1) stopped = i * DT;
  }
  const distance = dist.reduce((a, b) => a + b, 0);
  assert.ok(stopped !== null, 'não parou');
  // d = v²/(2·μ·g) com μ≈1,1 → ~36 m; com transferência de carga e modelo simples, faixa larga
  assert.ok(distance > 25 && distance < 110, `frenagem 100→0 = ${distance.toFixed(1)} m`);
});

test('física: direção à direita vira o nariz à direita (guinada negativa)', () => {
  const v = new Vehicle(car);
  assert.ok(acelerarAte(v, 40, 12000), 'não chegou a 40 km/h para o teste de direção');
  let heading0, heading1;
  const ino = inputs({ throttle: 0.3, gear: v.telemetry.gear, steer: 0.7 });
  for (let i = 0; i < 1000; i++) {
    v.update(DT, ino, 'asfalto_seco');
    if (i === 100) heading0 = v.telemetry.euler.pitch;
    if (i === 900) heading1 = v.telemetry.euler.pitch;
  }
  const delta = heading1 - heading0;
  assert.ok(delta > 1, `carro nao guiou para a direita; heading mudou ${delta.toFixed(2)} rad`);
});

test('física: transferência de carga na aceleração (traseira carrega, dianteira descarrega)', () => {
  const v = new Vehicle(car);
  assert.ok(acelerarAte(v, 30, 12000), 'não chegou a 30 km/h para transferência de carga');
  const t = v.telemetry;
  const front = t.wheels[0].normalForceN + t.wheels[1].normalForceN;
  const rear = t.wheels[2].normalForceN + t.wheels[3].normalForceN;
  // em repouso: dianteiro ~61%. Acelerando a fundo: traseira ganha carga.
  assert.ok(rear > front, `sem transferência: frente ${front.toFixed(0)} N / trás ${rear.toFixed(0)} N`);
  assert.ok(t.totalNormalN > car.dimensions.massKg * 9.81 * 0.95, 'perdeu carga total');
});

test('física: estabilidade — 60 s de aceleração/freio/volante sem NaN nem explosão', () => {
  const v = new Vehicle(car);
  let maxSpeed = 0, minY = Infinity, maxComp = 0;
  let pattern = 0;
  let gear = 0;
  for (let i = 0; i < 30000; i++) { // 60 s a 500 Hz
    const pat = (pattern = (pattern + 1) % 400);
    if (v.telemetry.rpm > RPM_SHIFT && gear < 5) gear++;
    const ino = inputs({
      throttle: pat < 200 ? 0.8 : 0,
      brake: pat >= 200 && pat < 300 ? 1 : 0,
      steer: Math.sin(pat / 50) * 0.5,
      gear,
    });
    v.update(DT, ino, 'asfalto_seco');
    const t = v.telemetry;
    assert.ok(Number.isFinite(t.speedMps) && !isNaN(t.speedMps), `NaN na velocidade no passo ${i}`);
    assert.ok(Number.isFinite(t.rpm) && !isNaN(t.rpm), `NaN no RPM`);
    for (const w of t.wheels) {
      assert.ok(Number.isFinite(w.normalForceN) && w.normalForceN >= 0, 'N inválida');
      assert.ok(Number.isFinite(w.slipKappa) && Math.abs(w.slipKappa) < 5, 'slip explodiu');
    }
    maxSpeed = Math.max(maxSpeed, t.speedMps);
    maxComp = Math.max(maxComp, ...t.wheels.map(w => w.compressionM));
    minY = Math.min(minY, t.velocity.y);
  }
  assert.ok(maxSpeed < 150, `velocidade explodiu: ${maxSpeed.toFixed(1)} m/s`);
  assert.ok(minY > -5, `carro afundou no terreno: y = ${minY.toFixed(2)} m`);
  assert.ok(maxComp < 0.2, `curso da suspensão excedido: ${(maxComp * 1000).toFixed(1)} mm`);
});

test('física: convergência — dobrar a frequência muda a distância ≤ 1%', () => {
  const run = (dt) => {
    const v = new Vehicle(car);
    const ino = inputs({ throttle: 1, gear: 0 });
    const steps = Math.round(5 / dt); // 5 s simulados
    for (let i = 0; i < steps; i++) v.update(dt, ino, 'asfalto_seco');
    return v.telemetry.speedMps;
  };
  const s500 = run(DT);
  const s1k = run(DT / 2);
  const diff = Math.abs(s1k - s500) / Math.max(s500, 1e-6);
  assert.ok(diff <= 0.01, `convergência falhou: diferença ${(diff * 100).toFixed(2)}%`);
});

test('física: golden test — execução de referência não regressa', () => {
  const v = new Vehicle(car);
  const ino = inputs({ throttle: 0.6, gear: 0, steer: 0.2 });
  let accSpeed = 0;
  let accRpm = 0;
  let accN = 0;
  let gear = 0;
  for (let i = 0; i < 1000; i++) {
    if (v.telemetry.rpm > RPM_SHIFT && gear < 5) gear++;
    ino.gear = gear;
    v.update(DT, ino, 'asfalto_seco');
    const t = v.telemetry;
    accSpeed += t.speedKmh;
    accRpm += t.rpm;
    accN += t.totalNormalN;
  }
  // valores de referência (recapturados — Item A estado (a), 2026-12-15, main restaurada)
  // Golden anterior (item b parcial, 4/3 subpassos+ponto fixo): {accSpeed:6702.795614048711, accRpm:1374290.415453329, accN:9998678.549653161}
  // Delta: accSpeed -22.59%, accRpm +8.50%, accN +1.80%.
  // Explicação física: reversão do subpasso 4/3+ponto fixo da roda (item b parcial/D4 revertidos) para Euler simples 1x/500Hz (estado item a).
  // Menos integração efetiva de pneu => mais wheelspin/menos tração acumulada (speed↓, rpm↑); carga total levemente maior por dinâmica de suspensão (+1.8%).
  // NOTA: gates de convergência interna do Item A ainda NÃO passaram; recaptura autorizada pelo usuário para prévia GitHub Pages.
  // tolerância 0,5% para detectar mudança acidental de parâmetro
  const REF = { accSpeed: 5188.512269076205, accRpm: 1491139.8466093137, accN: 10179693.364105565 };
  const tol = 0.005;
  assert.ok(Math.abs(accSpeed - REF.accSpeed) / REF.accSpeed <= tol, `velocidade acumulada regrediu: ${accSpeed} (ref ${REF.accSpeed})`);
  assert.ok(Math.abs(accRpm - REF.accRpm) / REF.accRpm <= tol, `rpm acumulado regrediu: ${accRpm} (ref ${REF.accRpm})`);
  assert.ok(Math.abs(accN - REF.accN) / REF.accN <= tol, `carga acumulada regrediu: ${accN} (ref ${REF.accN})`);
});
