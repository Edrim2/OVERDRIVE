// OVERDRIVE ENGINE — HUD: speedometer, gear/rpm, FPS, quality badge.

export class HUD {
  constructor(engine, qualityManager) {
    this.engine = engine;
    this.quality = qualityManager;
    this.speedEl = document.getElementById('hud-speed');
    this.gearEl = document.getElementById('hud-gear');
    this.rpmEl = document.getElementById('hud-rpm-fill');
    this.fpsEl = document.getElementById('hud-fps');
    this.qualityEl = document.getElementById('hud-quality');
    this._timer = 0;

    if (this.quality) {
      this.quality.onChange = (q) => {
        if (this.qualityEl) this.qualityEl.textContent = `QUALIDADE: ${q.name}`;
      };
      if (this.qualityEl) this.qualityEl.textContent = `QUALIDADE: ${this.quality.current.name}`;
    }
  }

  update(dt, vehicle) {
    this._timer -= dt;
    if (this._timer > 0) return;
    this._timer = 0.12;

    if (vehicle && this.speedEl) {
      const kmh = Math.round(vehicle.speed * 3.6);
      this.speedEl.textContent = String(kmh);
      if (this.gearEl) {
        this.gearEl.textContent = vehicle.gear === 0 ? 'R' : String(vehicle.gear);
      }
      if (this.rpmEl) {
        const pct = Math.min(100, (vehicle.rpm / 7800) * 100);
        this.rpmEl.style.width = `${pct}%`;
        this.rpmEl.style.background = vehicle.rpm > 6600 ? '#ff3b30' : '#38d96b';
      }
    }
    if (this.fpsEl) {
      this.fpsEl.textContent = `${Math.round(this.engine.fps)} FPS`;
    }
  }
}
