// OVERDRIVE ENGINE — input: keyboard + virtual touch controls.

export class InputManager {
  constructor() {
    this.state = {
      steer: 0,       // -1..1
      throttle: 0,    // 0..1
      brake: 0,       // 0..1
      handbrake: false,
    };
    this.keys = new Set();
    this.onAction = null; // (action) => void  — 'reset', 'camera', 'horn'...
    this._stick = { active: false, id: null, originX: 0, value: 0 };
    this._touch = { throttle: false, brake: false, handbrake: false };

    this._bindKeyboard();
    this._bindTouch();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'KeyR' && this.onAction) this.onAction('reset');
      if (e.code === 'KeyC' && this.onAction) this.onAction('camera');
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  _bindTouch() {
    // steering stick (left side)
    const zone = document.getElementById('stick-zone');
    const knob = document.getElementById('stick-knob');
    if (zone) {
      const setKnob = (x) => {
        if (knob) knob.style.transform = `translateX(${x * 42}px)`;
      };
      zone.addEventListener('pointerdown', (e) => {
        zone.setPointerCapture(e.pointerId);
        this._stick.active = true;
        this._stick.id = e.pointerId;
        const rect = zone.getBoundingClientRect();
        this._stick.originX = rect.left + rect.width / 2;
        e.preventDefault();
      });
      zone.addEventListener('pointermove', (e) => {
        if (!this._stick.active || e.pointerId !== this._stick.id) return;
        const dx = e.clientX - this._stick.originX;
        const v = Math.max(-1, Math.min(1, dx / 55));
        this._stick.value = v;
        setKnob(v);
        e.preventDefault();
      });
      const end = (e) => {
        if (e.pointerId !== this._stick.id) return;
        this._stick.active = false;
        this._stick.value = 0;
        setKnob(0);
      };
      zone.addEventListener('pointerup', end);
      zone.addEventListener('pointercancel', end);
    }

    // pedals (right side)
    const bindButton = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      const down = (e) => {
        this._touch[key] = true;
        el.classList.add('pressed');
        e.preventDefault();
      };
      const up = (e) => {
        this._touch[key] = false;
        el.classList.remove('pressed');
        e.preventDefault();
      };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    };
    bindButton('btn-gas', 'throttle');
    bindButton('btn-brake', 'brake');
    bindButton('btn-handbrake', 'handbrake');

    const cam = document.getElementById('btn-camera');
    if (cam) cam.addEventListener('pointerdown', (e) => {
      if (this.onAction) this.onAction('camera');
      e.preventDefault();
    });
    const reset = document.getElementById('btn-reset');
    if (reset) reset.addEventListener('pointerdown', (e) => {
      if (this.onAction) this.onAction('reset');
      e.preventDefault();
    });
  }

  /** Called once per frame; merges keyboard + touch into a single state. */
  sample() {
    const k = this.keys;
    const kbSteer =
      (k.has('ArrowLeft') || k.has('KeyA') ? -1 : 0) +
      (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0);
    const kbThrottle = k.has('ArrowUp') || k.has('KeyW') ? 1 : 0;
    const kbBrake = k.has('ArrowDown') || k.has('KeyS') ? 1 : 0;

    this.state.steer = this._stick.active ? this._stick.value : kbSteer;
    this.state.throttle = Math.max(kbThrottle, this._touch.throttle ? 1 : 0);
    this.state.brake = Math.max(kbBrake, this._touch.brake ? 1 : 0);
    this.state.handbrake = k.has('Space') || this._touch.handbrake;
    return this.state;
  }
}
