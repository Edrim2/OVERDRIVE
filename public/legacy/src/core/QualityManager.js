// OVERDRIVE ENGINE — adaptive quality: watches FPS and steps quality up/down.

export const QUALITY_LEVELS = [
  { name: 'BAIXA', pixelRatio: 0.7, shadows: false, shadowMapSize: 0, trees: 140, terrainSegments: 128 },
  { name: 'MÉDIA', pixelRatio: 1.0, shadows: true, shadowMapSize: 1024, trees: 220, terrainSegments: 168 },
  { name: 'ALTA', pixelRatio: 1.5, shadows: true, shadowMapSize: 2048, trees: 300, terrainSegments: 220 },
];

export class QualityManager {
  constructor(engine, startLevel = 2) {
    this.engine = engine;
    this.level = Math.min(startLevel, QUALITY_LEVELS.length - 1);
    this.minLevel = 0;
    this.maxLevel = QUALITY_LEVELS.length - 1;
    this._cooldown = 3; // seconds before re-evaluating
    this.onChange = null;
    this.apply();
  }

  get current() {
    return QUALITY_LEVELS[this.level];
  }

  apply() {
    const q = this.current;
    const dpr = window.devicePixelRatio || 1;
    this.engine.renderer.setPixelRatio(Math.min(dpr, 2) * q.pixelRatio);
    const sun = this.engine.scene.getObjectByName('sun');
    if (sun) {
      sun.castShadow = q.shadows;
      if (q.shadows && sun.shadow.mapSize.x !== q.shadowMapSize) {
        sun.shadow.mapSize.set(q.shadowMapSize, q.shadowMapSize);
        if (sun.shadow.map) {
          sun.shadow.map.dispose();
          sun.shadow.map = null;
        }
      }
    }
    this.engine.renderer.shadowMap.enabled = q.shadows;
    if (this.onChange) this.onChange(q, this.level);
  }

  setLevel(level) {
    const next = Math.max(this.minLevel, Math.min(this.maxLevel, level));
    if (next === this.level) return;
    this.level = next;
    this.apply();
  }

  update(dt) {
    this._cooldown -= dt;
    if (this._cooldown > 0) return;
    const fps = this.engine.fps;
    if (fps < 40 && this.level > this.minLevel) {
      this.setLevel(this.level - 1);
      this._cooldown = 4;
    } else if (fps > 57 && this.level < this.maxLevel) {
      this.setLevel(this.level + 1);
      this._cooldown = 8; // be conservative when upgrading
    } else {
      this._cooldown = 2;
    }
  }
}
