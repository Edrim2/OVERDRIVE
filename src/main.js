// OVERDRIVE SIM — bootstrap (Etapa 1).
// Monta o motor de passo fixo e uma cena de validação do pipeline de render.

import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { createSportCar } from '../public/legacy/src/vehicle/createSportCar.js';

const canvas = document.getElementById('game-canvas');
const engine = new Engine(canvas);

const { scene } = engine;

// lighting
scene.background = new THREE.Color(0x0e1420);
scene.fog = new THREE.Fog(0x0e1420, 60, 260);
scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x27313f, 0.9));
const sun = new THREE.DirectionalLight(0xfff2d8, 2.0);
sun.name = 'sun';
sun.position.set(30, 50, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

// validation ground + placeholder chassis
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400),
  new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
scene.add(new THREE.GridHelper(400, 80, 0x2e3d52, 0x223044));

// carro procedural da Fase 1 (assets escritos do zero) — placeholder do modelo
const car = createSportCar();
car.group.position.y = 0.47; // rodas tocam o chão
scene.add(car.group);

engine.camera.position.set(8, 4, -10);
engine.camera.lookAt(0, 1, 0);

// slow turntable so the pipeline is visibly alive
engine.add({
  update(dt) {
    car.group.rotation.y += dt * 0.4;
    for (const w of car.wheels) w.spin.rotation.x += dt * 2.5;
    const t = performance.now() * 0.00012;
    engine.camera.position.set(Math.cos(t) * 11, 4.5, Math.sin(t) * 11);
    engine.camera.lookAt(0, 1, 0);

    const fpsEl = document.getElementById('hud-fps');
    if (fpsEl) fpsEl.textContent = `${Math.round(engine.fps)} FPS`;
  },
});

engine.start();

// handle backgrounding (battery on mobile)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) engine.stop();
  else engine.start();
});

window.OVERDRIVE = { engine, version: '0.1.0-etapa1' };
