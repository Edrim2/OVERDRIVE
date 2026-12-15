// OVERDRIVE SIM — validação da ficha técnica (schema mínimo).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const car = JSON.parse(readFileSync(join(here, '..', 'public', 'cars', 'hatch.json'), 'utf8'));

test('ficha: massa e geometria coerentes', () => {
  const d = car.dimensions;
  assert.ok(d.massKg > 500 && d.massKg < 3000, 'massa plausível');
  assert.ok(d.weightDistributionFront > 0.45 && d.weightDistributionFront < 0.7, 'distribuição FWD plausível');
  assert.ok(d.cgHeightM > 0.3 && d.cgHeightM < 0.8, 'altura do CG plausível');
  assert.ok(d.wheelbaseM > 2 && d.trackFrontM > 1, 'dimensões plausíveis');
});

test('ficha: curva de torque monotônica em rpm e com pico na faixa certa', () => {
  const curve = car.engine.torqueCurve;
  assert.ok(curve.length >= 8, 'curva com pontos suficientes');
  let prevRpm = 0;
  for (const [rpm, tq] of curve) {
    assert.ok(rpm > prevRpm, 'rpm crescente');
    assert.ok(tq > 50 && tq < 600, `torque plausível: ${tq}`);
    prevRpm = rpm;
  }
  const peak = Math.max(...curve.map((c) => c[1]));
  assert.ok(peak >= 180 && peak <= 210, `pico ~191 N·m, obtido ${peak}`);
});

test('ficha: potência ~145 cv na rotação especificada', () => {
  const at6200 = car.engine.torqueCurve.find(([rpm]) => rpm === 6200);
  assert.ok(at6200, 'ponto a 6200 rpm existe');
  const powerW = at6200[1] * ((6200 * Math.PI) / 30);
  const cv = powerW / 735.5;
  assert.ok(cv > 138 && cv < 152, `145 cv esperado, obtido ${cv.toFixed(1)}`);
});

test('ficha: câmbio com 6 marchas, final e ré', () => {
  const g = car.gearbox;
  assert.equal(g.ratios.length, 6);
  assert.ok(g.ratios.every((r, i, a) => i === 0 || r < a[i - 1]), 'razões decrescentes');
  assert.ok(g.finalDrive > 2 && g.finalDrive < 6, 'final plausível');
  assert.ok(g.reverse > 1, 'ré presente');
  assert.equal(g.layout, 'FWD');
});

test('ficha: pneu com raio de rolamento coerente com o tamanho', () => {
  const t = car.tires;
  const expected =
    (t.rimDiameterIn * 25.4) / 2000 + t.widthM * t.aspectRatio; // metade do aro + parede
  assert.ok(
    Math.abs(t.rollingRadiusM - expected) < 0.01,
    `raio rolamento ${t.rollingRadiusM} vs calculado ${expected.toFixed(4)}`
  );
});

test('ficha: Pacejka com parâmetros em faixas sanas', () => {
  const p = car.tires.pacejka;
  for (const m of [p.lateral, p.longitudinal]) {
    assert.ok(m.B > 1 && m.B < 30, 'B sanável');
    assert.ok(m.C > 0.8 && m.C < 2.5, 'C sanável');
    assert.ok(m.E >= -1 && m.E <= 2, 'E sanável');
    assert.ok(m.mu0 > 0.8 && m.mu0 < 2.5, 'μ0 sanável');
  }
  assert.ok(p.loadSensitivityK > 0 && p.loadSensitivityK < 0.3, 'sensibilidade à carga presente');
});

test('ficha: suspensão com curso, molas e amortecedores separados', () => {
  for (const axle of [car.suspension.front, car.suspension.rear]) {
    assert.ok(axle.travelMm >= 100 && axle.travelMm <= 200, 'curso plausível');
    assert.ok(axle.springRateNPerMm > 10, 'taxa de mola presente');
    assert.ok(axle.bumpDampNsPerM > 0 && axle.reboundDampNsPerM > 0, 'amortecimento presente');
    assert.ok(axle.reboundDampNsPerM > axle.bumpDampNsPerM, 'extensão > compressão');
    assert.ok('camberGainDegPerMm' in axle && 'toeDeg' in axle, 'geometria definida');
  }
  assert.ok(car.suspension.front.antiRollBarNmPerMm > 0, 'estabilizadora dianteira');
});
