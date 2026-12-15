// OVERDRIVE — physics smoke tests (node --test tests/)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VehiclePhysics } from '../public/legacy/src/physics/VehiclePhysics.js';
import { terrainHeight, terrainNormal, ROAD } from '../public/legacy/src/world/terrain.js';

const FLAT = () => 0;
const FLAT_NORMAL = (x, z, out) => out.set(0, 1, 0);

function makeCar() {
  const p = new VehiclePhysics();
  p.reset(0, 0, 1.4, 0);
  return p;
}

function settle(p, steps = 240) {
  const input = { steer: 0, throttle: 0, brake: 0, handbrake: false };
  for (let i = 0; i < steps; i++) p.update(1 / 120, input, FLAT, FLAT_NORMAL);
}

test('suspension settles the car at rest height', () => {
  const p = makeCar();
  settle(p);
  assert.ok(Math.abs(p.velocity.length()) < 0.15, `still moving: ${p.velocity.length()}`);
  assert.ok(p.position.y > 0.3 && p.position.y < 1.2, `rest height: ${p.position.y}`);
  assert.ok(!p.airborne, 'car should be grounded after settling');
});

test('throttle accelerates the car forward', () => {
  const p = makeCar();
  settle(p);
  const input = { steer: 0, throttle: 1, brake: 0, handbrake: false };
  for (let i = 0; i < 360; i++) p.update(1 / 120, input, FLAT, FLAT_NORMAL); // 3 s
  assert.ok(p.forwardSpeed > 8, `too slow after 3s: ${p.forwardSpeed} m/s`);
  assert.ok(p.position.z > 5, `did not move forward: z=${p.position.z}`);
});

test('braking brings the car back to a stop', () => {
  const p = makeCar();
  settle(p);
  const gas = { steer: 0, throttle: 1, brake: 0, handbrake: false };
  for (let i = 0; i < 360; i++) p.update(1 / 120, gas, FLAT, FLAT_NORMAL);
  const topSpeed = p.forwardSpeed;
  const brake = { steer: 0, throttle: 0, brake: 1, handbrake: false };
  for (let i = 0; i < 480; i++) p.update(1 / 120, brake, FLAT, FLAT_NORMAL); // 4 s
  assert.ok(p.forwardSpeed < topSpeed * 0.25, `brakes weak: ${p.forwardSpeed} vs ${topSpeed}`);
});

test('steering changes heading while driving', () => {
  const p = makeCar();
  settle(p);
  const yaw0 = Math.atan2(
    2 * (p.quaternion.w * p.quaternion.y + p.quaternion.x * p.quaternion.z),
    1 - 2 * (p.quaternion.y * p.quaternion.y + p.quaternion.x * p.quaternion.x)
  );
  const input = { steer: 1, throttle: 1, brake: 0, handbrake: false };
  for (let i = 0; i < 480; i++) p.update(1 / 120, input, FLAT, FLAT_NORMAL); // 4 s
  const yaw1 = Math.atan2(
    2 * (p.quaternion.w * p.quaternion.y + p.quaternion.x * p.quaternion.z),
    1 - 2 * (p.quaternion.y * p.quaternion.y + p.quaternion.x * p.quaternion.x)
  );
  const turn = Math.atan2(Math.sin(yaw1 - yaw0), Math.cos(yaw1 - yaw0));
  assert.ok(Math.abs(turn) > 0.35, `barely turned: ${turn} rad`);
});

test('reverse engages when braking at standstill', () => {
  const p = makeCar();
  settle(p);
  const input = { steer: 0, throttle: 0, brake: 1, handbrake: false };
  for (let i = 0; i < 360; i++) p.update(1 / 120, input, FLAT, FLAT_NORMAL);
  assert.ok(p.forwardSpeed < -0.3, `no reverse: ${p.forwardSpeed}`);
});

test('car never falls through the terrain', () => {
  const p = new VehiclePhysics();
  p.reset(ROAD.radius, 0, 3, 0); // drop from height
  for (let i = 0; i < 600; i++) {
    p.update(1 / 120, { steer: 0, throttle: 0.5, brake: 0, handbrake: false }, terrainHeight, terrainNormal);
    const ground = terrainHeight(p.position.x, p.position.z);
    assert.ok(p.position.y >= ground - 0.05, `fell through at step ${i}: ${p.position.y} < ${ground}`);
  }
});

test('road corridor is flat', () => {
  for (let a = 0; a < Math.PI * 2; a += 0.3) {
    const x = Math.cos(a) * ROAD.radius;
    const z = Math.sin(a) * ROAD.radius;
    assert.ok(Math.abs(terrainHeight(x, z)) < 1e-6, `road not flat at ${a}`);
  }
  // edge of the asphalt also flat
  const h = terrainHeight(ROAD.radius + ROAD.halfWidth, 0);
  assert.ok(Math.abs(h) < 1e-6, `shoulder not flat: ${h}`);
});

test('hills exist away from the road', () => {
  let maxH = 0;
  for (let x = -500; x <= 500; x += 25) {
    for (let z = -500; z <= 500; z += 25) {
      maxH = Math.max(maxH, Math.abs(terrainHeight(x, z)));
    }
  }
  assert.ok(maxH > 3, `terrain too flat: max ${maxH}`);
});
