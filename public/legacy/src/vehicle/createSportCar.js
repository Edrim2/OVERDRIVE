// OVERDRIVE ENGINE — sport car built from primitives (no external assets).

import * as THREE from 'three';

export function createSportCar() {
  const group = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({
    color: 0xd21f2b,
    metalness: 0.55,
    roughness: 0.32,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x14161a,
    metalness: 0.3,
    roughness: 0.7,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x0d1b2a,
    metalness: 0.9,
    roughness: 0.08,
    transparent: true,
    opacity: 0.85,
  });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffe9a8,
    emissiveIntensity: 1.4,
    roughness: 0.4,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff0000,
    emissiveIntensity: 1.2,
    roughness: 0.4,
  });

  // chassis (two stacked boxes for a tapered look)
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 4.3), paint);
  body.position.y = 0.05;
  body.castShadow = true;
  group.add(body);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.3, 1.5), paint);
  hood.position.set(0, 0.32, 1.25);
  hood.castShadow = true;
  group.add(hood);

  // cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 1.9), glass);
  cabin.position.set(0, 0.6, -0.25);
  cabin.castShadow = true;
  group.add(cabin);

  // rear spoiler
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.42), dark);
  wing.position.set(0, 0.72, -2.05);
  wing.castShadow = true;
  group.add(wing);
  const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.12), dark);
  strutL.position.set(-0.7, 0.55, -2.05);
  const strutR = strutL.clone();
  strutR.position.x = 0.7;
  group.add(strutL, strutR);

  // front splitter + rear diffuser
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.35), dark);
  splitter.position.set(0, -0.18, 2.1);
  group.add(splitter);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.3), dark);
  diffuser.position.set(0, -0.16, -2.08);
  group.add(diffuser);

  // lights
  const headL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.1), lightMat);
  headL.position.set(-0.58, 0.2, 2.16);
  const headR = headL.clone();
  headR.position.x = 0.58;
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.08), tailMat);
  tailL.position.set(-0.55, 0.3, -2.16);
  const tailR = tailL.clone();
  tailR.position.x = 0.55;
  group.add(headL, headR, tailL, tailR);

  // wheels
  const tireGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.26, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.27, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.95 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xb9c0c9,
    metalness: 0.9,
    roughness: 0.25,
  });

  const wheels = [];
  const positions = [
    [-0.85, -0.12, 1.25],  // FL
    [0.85, -0.12, 1.25],   // FR
    [-0.85, -0.12, -1.25], // RL
    [0.85, -0.12, -1.25],  // RR
  ];
  for (const [x, y, z] of positions) {
    const holder = new THREE.Group(); // steering pivot
    holder.position.set(x, y, z);
    const spinGroup = new THREE.Group(); // roll pivot
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    spinGroup.add(tire, rim);
    holder.add(spinGroup);
    group.add(holder);
    wheels.push({ holder, spin: spinGroup });
  }

  // simple brake-disc glow indicators omitted for phase 1
  return { group, wheels };
}
