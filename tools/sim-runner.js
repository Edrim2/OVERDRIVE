// OVERDRIVE SIM — Simulador headless: carrega a ficha e imprime métricas
// derivadas (usado por CI como teste de sanidade e para calibração manual).
//
// Uso: node tools/sim-runner.js [public/cars/hatch.json]

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const carPath = process.argv[2] || join(here, '..', 'public', 'cars', 'hatch.json');
const car = JSON.parse(readFileSync(carPath, 'utf8'));

const { engine: eng, gearbox, tires, dimensions } = car;
const rpmToRad = (rpm) => (rpm * Math.PI) / 30;

// potência máxima (P = T·ω)
let maxPower = 0;
for (const [rpm, tq] of eng.torqueCurve) {
  maxPower = Math.max(maxPower, tq * rpmToRad(rpm));
}

// velocidade teórica por marcha no corte
const vPerGear = gearbox.ratios.map((ratio) => {
  const wheelRad = rpmToRad(eng.rpmLimit) / (ratio * gearbox.finalDrive);
  return wheelRad * tires.rollingRadiusM;
});

// velocidade máxima limitada pela arrasto: P = ½ρ·Cd·A·v³ → v = (2P/(ρCdA))^(1/3)
const rho = 1.225;
const cdA = car.aero.cd * dimensions.frontalAreaM2;
const topSpeed = Math.cbrt((2 * maxPower) / (rho * cdA));

console.log(`— ${car.name} (${car.id}) —`);
console.log(`massa: ${dimensions.massKg} kg | peso diant./tras.: ${(dimensions.weightDistributionFront * 100).toFixed(0)}/${((1 - dimensions.weightDistributionFront) * 100).toFixed(0)}%`);
console.log(`potência máx.: ${(maxPower / 735.5).toFixed(1)} cv @ ${eng.rpmLimit} rpm (limite)`);
console.log(`torque pico: ${Math.max(...eng.torqueCurve.map((c) => c[1]))} N·m`);
console.log('v máx. teórica por marcha no corte (km/h):');
vPerGear.forEach((v, i) => console.log(`  ${i + 1}ª: ${(v * 3.6).toFixed(1)}`));
console.log(`v máx. limitada pelo arrasto: ${(topSpeed * 3.6).toFixed(1)} km/h`);

// massa por roda no repouso (transferência de carga parte daqui)
const mAxle = dimensions.massKg * dimensions.weightDistributionFront;
const perWheelF = (mAxle * 9.81) / 2;
const perWheelR = ((dimensions.massKg - mAxle) * 9.81) / 2;
console.log(`carga estática por roda: ${perWheelF.toFixed(0)} N (diant.) / ${perWheelR.toFixed(0)} N (tras.)`);
