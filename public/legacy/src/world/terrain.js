// OVERDRIVE ENGINE — terrain heightfield shared by render mesh and physics raycasts.

export const ROAD = {
  radius: 200,      // circuit center-line radius (loop track)
  halfWidth: 8,     // asphalt half-width
};

// --- deterministic value noise -------------------------------------------

function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function valueNoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  const u = smooth(xf), v = smooth(yf);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x, y, octaves = 4) {
  let sum = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq);
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum; // ~0..1
}

function smoothstep(e0, e1, x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Distance from the road center-line (circular circuit). */
export function distanceFromRoad(x, z) {
  return Math.abs(Math.hypot(x, z) - ROAD.radius);
}

/**
 * World height at (x, z). The circuit corridor is flattened to y = 0,
 * hills grow smoothly with distance from the road.
 */
export function terrainHeight(x, z) {
  const d = distanceFromRoad(x, z);
  const flat = smoothstep(ROAD.halfWidth + 2, ROAD.halfWidth + 34, d); // 0 on road
  const amplitude = 2 + 14 * smoothstep(0, 70, d);
  const hills = (fbm(x * 0.012 + 13.7, z * 0.012 + 4.2) - 0.42) * 2 * amplitude;
  return hills * flat;
}

/** Surface normal via finite differences. */
export function terrainNormal(x, z, out) {
  const e = 0.6;
  const hL = terrainHeight(x - e, z);
  const hR = terrainHeight(x + e, z);
  const hD = terrainHeight(x, z - e);
  const hU = terrainHeight(x, z + e);
  out.set(hL - hR, 2 * e, hD - hU).normalize();
  return out;
}
