// OVERDRIVE ENGINE — core: renderer, scene, fixed-timestep loop, system registry.

import * as THREE from 'three';

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(68, 1, 0.1, 2500);

    this.systems = [];
    this.fixedStep = 1 / 120;
    this._accumulator = 0;
    this._lastTime = 0;
    this._raf = 0;
    this.running = false;

    // telemetry for the quality manager / HUD
    this.fps = 60;
    this.frameMs = 16.6;

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.resize();
  }

  add(system) {
    this.systems.push(system);
    return system;
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.onResize) this.onResize(w, h);
  }

  // qualidade gráfica: escala de resolução do render (1 = nativo do display)
  setPixelRatio(scale = 1) {
    this._qualityScale = scale;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * scale);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._lastTime = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      this._raf = requestAnimationFrame(loop);

      let dt = (now - this._lastTime) / 1000;
      this._lastTime = now;
      if (dt > 0.25) dt = 0.25; // tab was backgrounded
      this.frameMs = this.frameMs * 0.9 + dt * 1000 * 0.1;
      this.fps = 1000 / Math.max(1, this.frameMs);

      // fixed-timestep physics, variable rendering
      this._accumulator += dt;
      let steps = 0;
      while (this._accumulator >= this.fixedStep && steps < 8) {
        for (const s of this.systems) if (s.fixedUpdate) s.fixedUpdate(this.fixedStep);
        this._accumulator -= this.fixedStep;
        steps++;
      }
      if (steps === 8) this._accumulator = 0; // avoid spiral of death

      for (const s of this.systems) if (s.update) s.update(dt);
      this.renderer.render(this.scene, this.camera);
    };
    this._raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this._raf);
  }
}
