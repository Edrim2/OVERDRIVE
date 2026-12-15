import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { combinedForces, loadSensitivityMu } from '../src/physics/tires/Pacejka.js';

const here = dirname(fileURLToPath(import.meta.url));
const car = JSON.parse(readFileSync(join(here, '..', 'public', 'cars', 'hatch.json'), 'utf8'));

function paramsForCar() {
  return {
    longitudinal: car.tires.pacejka.longitudinal,
    lateral: car.tires.pacejka.lateral,
    referenceLoadN: car.tires.pacejka.referenceLoadN,
    loadSensitivityK: car.tires.pacejka.loadSensitivityK,
  };
}

test('Pacejka: força combinada dentro da elipse μ*Fz (todo o escorregamento)', () => {
  const params = paramsForCar();
  const loads = [500, 1500, 2500, 3500, 5000, 8000]; // N
  const eps = 1e-6;
  let maxRatio = 0;
  let worst = null;

  for (const fz of loads) {
    const Dlon = loadSensitivityMu(params.longitudinal.mu0, fz, params.referenceLoadN, params.loadSensitivityK) * fz;
    const Dlat = loadSensitivityMu(params.lateral.mu0, fz, params.referenceLoadN, params.loadSensitivityK) * fz;
    for (let k = -1; k <= 1.0001; k += 0.02) {
      for (let a = -1; a <= 1.0001; a += 0.02) {
        const { fx, fy } = combinedForces(k, a, fz, params);
        const ratio = Math.hypot(fx / Math.max(Dlon, 1e-6), fy / Math.max(Dlat, 1e-6));
        if (ratio > maxRatio) maxRatio = ratio, worst = { k, a, fz, fx, fy, Dlon, Dlat, ratio };
        assert.ok(ratio <= 1 + eps, `elipse excedida: ratio=${ratio} k=${k} a=${a} fz=${fz}`);
        assert.ok(Number.isFinite(fx) && Number.isFinite(fy), 'força não finita');
      }
    }
  }
  assert.ok(maxRatio <= 1 + eps, `pico ratio ${maxRatio}`);
  // sanity: o pico deve estar perto de 1 (modelo usa a elipse)
  assert.ok(maxRatio > 0.95, `modelo não atingiu pico esperado (ratio max ${maxRatio})`);
  console.log(`  pacejka maxRatio=${maxRatio.toFixed(6)} worst=`, JSON.stringify(worst));
});
