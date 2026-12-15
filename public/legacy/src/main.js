// OVERDRIVE — main entry point: wires engine, world, vehicle, camera, input, HUD.

import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { QualityManager } from './core/QualityManager.js';
import { InputManager } from './input/InputManager.js';
import { VehiclePhysics } from './physics/VehiclePhysics.js';
import { createSportCar } from './vehicle/createSportCar.js';
import { World } from './world/World.js';
import { terrainHeight, terrainNormal, ROAD } from './world/terrain.js';
import { ChaseCamera } from './camera/ChaseCamera.js';
import { HUD } from './ui/HUD.js';

const canvas = document.getElementById('game-canvas');
const engine = new Engine(canvas);

// start on a mid quality level; the manager adapts within 3 seconds
const quality = new QualityManager(engine, 1);
const world = new World(engine.scene, quality.current);

const physics = new VehiclePhysics();
const car = createSportCar();
engine.scene.add(car.group);

// spawn on the circuit, facing the driving direction
const spawnA = Math.PI * 0.25;
const spawnR = ROAD.radius;
physics.reset(
  Math.cos(spawnA) * spawnR,
  Math.sin(spawnA) * spawnR,
  1.4,
  -spawnA + Math.PI / 2
);

const chase = new ChaseCamera(engine.camera);
const input = new InputManager();
const hud = new HUD(engine, quality);

input.onAction = (action) => {
  if (action === 'reset') {
    const a = Math.atan2(physics.position.z, physics.position.x);
    physics.reset(Math.cos(a) * ROAD.radius, Math.sin(a) * ROAD.radius, 1.6, -a + Math.PI / 2);
  } else if (action === 'camera') {
    chase.toggle();
  }
};

// ---- systems ---------------------------------------------------------------

const syncSystem = {
  fixedUpdate(dt) {
    physics.update(dt, input.sample(), terrainHeight, terrainNormal);
  },
  update(dt) {
    // visuals
    car.group.position.copy(physics.position);
    car.group.quaternion.copy(physics.quaternion);
    for (let i = 0; i < 4; i++) {
      const w = physics.wheels[i];
      const v = car.wheels[i];
      // wheel local position from suspension state
      const attachY = w.local.y;
      const localY = attachY - (w.contact ? w.length : physics.config.suspensionRest);
      v.holder.position.y = localY;
      v.holder.rotation.y = w.steerable ? physics.steerAngle : 0;
      v.spin.rotation.x = w.spin;
    }
    world.update(physics.position);
    chase.update(dt, physics.position, physics.quaternion, physics.speed, terrainHeight);
    hud.update(dt, physics);
    quality.update(dt);
  },
};

engine.add(syncSystem);

// pause rendering when tab is hidden (saves battery on mobile)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) engine.stop();
  else engine.start();
});

engine.start();

// signal for automated smoke tests / debugging
window.OVERDRIVE = { engine, physics, quality, world, chase, input, version: '0.1.0-fase1' };
