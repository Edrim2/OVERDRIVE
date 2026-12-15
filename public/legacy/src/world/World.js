// OVERDRIVE ENGINE — world: terrain mesh, circuit road, vegetation, lighting, sky.

import * as THREE from 'three';
import { ROAD, terrainHeight, distanceFromRoad } from './terrain.js';

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class World {
  constructor(scene, quality) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);

    scene.background = new THREE.Color(0x87b5e0);
    scene.fog = new THREE.Fog(0x9ec6e8, 220, 900);

    this._buildLights(quality);
    this._buildTerrain(quality);
    this._buildRoad();
    this._buildVegetation(quality);
    this._buildSunOrb();
  }

  _buildLights(quality) {
    const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x3f5a35, 0.85);
    this.group.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
    sun.name = 'sun';
    sun.position.set(80, 140, 60);
    sun.castShadow = quality.shadows;
    sun.shadow.mapSize.set(quality.shadowMapSize || 2048, quality.shadowMapSize || 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 420;
    const s = 90;
    sun.shadow.camera.left = -s;
    sun.shadow.camera.right = s;
    sun.shadow.camera.top = s;
    sun.shadow.camera.bottom = -s;
    sun.shadow.bias = -0.0007;
    this.group.add(sun);
    this.sun = sun;
  }

  _buildTerrain(quality) {
    const size = 1400;
    const seg = quality.terrainSegments || 168;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const grassA = new THREE.Color(0x4d7c3a);
    const grassB = new THREE.Color(0x6f9b4e);
    const rock = new THREE.Color(0x8a8f7a);
    const sand = new THREE.Color(0xb9a87c);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = terrainHeight(x, z);
      pos.setY(i, h);

      const d = distanceFromRoad(x, z);
      if (d < ROAD.halfWidth + 4) {
        tmp.copy(sand); // shoulder
      } else if (h > 12) {
        tmp.copy(rock); // higher ground
      } else {
        tmp.copy(grassA).lerp(grassB, (Math.sin(x * 0.05) * Math.cos(z * 0.05) + 1) / 2);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      metalness: 0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  _buildRoad() {
    const segments = 256;
    const half = ROAD.halfWidth;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const cx = Math.cos(a) * ROAD.radius;
      const cz = Math.sin(a) * ROAD.radius;
      const nx = Math.cos(a);
      const nz = Math.sin(a);
      positions.push(cx + nx * half, 0.03, cz + nz * half);
      positions.push(cx - nx * half, 0.03, cz - nz * half);
      const v = (i / segments) * 40;
      uvs.push(0, v, 1, v);
      if (i < segments) {
        const k = i * 2;
        indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.9 });
    const road = new THREE.Mesh(geo, mat);
    road.receiveShadow = true;
    this.group.add(road);

    // edge lines (white ribbons along both shoulders)
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.7 });
    for (const side of [1, -1]) {
      const w = 0.18;
      const lp = [];
      const li = [];
      const lu = [];
      for (let i = 0; i <= segments; i++) {
        const a = (i / segments) * Math.PI * 2;
        const off = side * (half - 0.35);
        const cx = Math.cos(a) * (ROAD.radius + off);
        const cz = Math.sin(a) * (ROAD.radius + off);
        const nx = Math.cos(a);
        const nz = Math.sin(a);
        lp.push(cx + nx * w, 0.05, cz + nz * w, cx - nx * w, 0.05, cz - nz * w);
        const v = (i / segments) * 60;
        lu.push(0, v, 1, v);
        if (i < segments) {
          const k = i * 2;
          li.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
      const lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      lg.setAttribute('uv', new THREE.Float32BufferAttribute(lu, 2));
      lg.setIndex(li);
      lg.computeVertexNormals();
      const lm = new THREE.Mesh(lg, lineMat);
      lm.receiveShadow = true;
      this.group.add(lm);
    }

    // center dashes
    const dashGeo = new THREE.BoxGeometry(0.22, 0.02, 3.2);
    const dashMat = new THREE.MeshStandardMaterial({ color: 0xf5d547, roughness: 0.6 });
    const dashCount = 90;
    const dashes = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
    const m = new THREE.Matrix4();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < dashCount; i++) {
      const a = (i / dashCount) * Math.PI * 2;
      const x = Math.cos(a) * ROAD.radius;
      const z = Math.sin(a) * ROAD.radius;
      const q = new THREE.Quaternion().setFromAxisAngle(up, -a);
      m.compose(new THREE.Vector3(x, 0.05, z), q, new THREE.Vector3(1, 1, 1));
      dashes.setMatrixAt(i, m);
    }
    dashes.instanceMatrix.needsUpdate = true;
    this.group.add(dashes);
  }

  _buildVegetation(quality) {
    const rand = seededRandom(1337);
    const count = quality.trees || 220;
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.4, 6);
    trunkGeo.translate(0, 1.2, 0);
    const leafGeo = new THREE.ConeGeometry(1.7, 3.6, 7);
    leafGeo.translate(0, 3.9, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b432c, roughness: 1 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6b31, roughness: 0.9 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, count);
    trunks.castShadow = true;
    leaves.castShadow = true;
    trunks.receiveShadow = true;
    leaves.receiveShadow = true;

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    let placed = 0;
    let guard = 0;
    while (placed < count && guard++ < count * 40) {
      const angle = rand() * Math.PI * 2;
      const radius = 40 + rand() * 520;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (distanceFromRoad(x, z) < ROAD.halfWidth + 9) continue;
      const y = terrainHeight(x, z);
      if (y > 14) continue; // no trees on rocky peaks
      const scale = 0.75 + rand() * 0.9;
      q.setFromAxisAngle(up, rand() * Math.PI * 2);
      p.set(x, y - 0.1, z);
      s.set(scale, scale, scale);
      m.compose(p, q, s);
      trunks.setMatrixAt(placed, m);
      leaves.setMatrixAt(placed, m);
      placed++;
    }
    trunks.count = placed;
    leaves.count = placed;
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    this.group.add(trunks, leaves);

    // rocks
    const rockCount = 60;
    const rockGeo = new THREE.IcosahedronGeometry(0.8, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7d7f7a, roughness: 1 });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rocks.castShadow = true;
    rocks.receiveShadow = true;
    let rp = 0;
    guard = 0;
    while (rp < rockCount && guard++ < rockCount * 40) {
      const angle = rand() * Math.PI * 2;
      const radius = 30 + rand() * 540;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (distanceFromRoad(x, z) < ROAD.halfWidth + 6) continue;
      const y = terrainHeight(x, z);
      const scale = 0.4 + rand() * 1.6;
      q.setFromAxisAngle(up, rand() * Math.PI * 2);
      p.set(x, y - 0.2, z);
      s.set(scale, scale * 0.7, scale);
      m.compose(p, q, s);
      rocks.setMatrixAt(rp++, m);
    }
    rocks.count = rp;
    rocks.instanceMatrix.needsUpdate = true;
    this.group.add(rocks);
  }

  _buildSunOrb() {
    const geo = new THREE.SphereGeometry(28, 16, 16);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfff6d0, fog: false });
    const orb = new THREE.Mesh(geo, mat);
    orb.position.set(520, 380, 380);
    this.group.add(orb);
  }

  /** Keep the shadow frustum around the car. */
  update(carPosition) {
    if (!this.sun) return;
    this.sun.position.set(carPosition.x + 80, carPosition.y + 140, carPosition.z + 60);
    this.sun.target.position.copy(carPosition);
    this.sun.target.updateMatrixWorld();
  }
}
