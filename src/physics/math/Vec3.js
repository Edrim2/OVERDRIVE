// OVERDRIVE SIM — Vetor 3D puro (sem Three.js).
// Física deve ser testável em Node: nenhuma dependência de DOM/Three aqui.
// Operações imutáveis por padrão (retornam novos vetores) exceto os métodos
// com sufixo mutante (addV, subV...) para desempenho em loops de física.

export class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }

  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vec3(this.x, this.y, this.z); }

  add(v)   { return new Vec3(this.x + v.x, this.y + v.y, this.z + v.z); }
  addV(v)  { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  sub(v)   { return new Vec3(this.x - v.x, this.y - v.y, this.z - v.z); }
  subV(v)  { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  scale(s) { return new Vec3(this.x * s, this.y * s, this.z * s); }
  scaleV(s){ this.x *= s; this.y *= s; this.z *= s; return this; }

  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  cross(v) {
    return new Vec3(
      this.y * v.z - this.z * v.y,
      this.z * v.x - this.x * v.z,
      this.x * v.y - this.y * v.x
    );
  }
  crossV(v) {
    const x = this.y * v.z - this.z * v.y;
    const y = this.z * v.x - this.x * v.z;
    const z = this.x * v.y - this.y * v.x;
    this.x = x; this.y = y; this.z = z; return this;
  }

  length() { return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z); }
  lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
  normalize() {
    const l = this.length();
    if (l > 0) this.scaleV(1 / l);
    return this;
  }
  dist(v) { return Math.sqrt(this.distSq(v)); }
  distSq(v) {
    const dx = this.x - v.x, dy = this.y - v.y, dz = this.z - v.z;
    return dx * dx + dy * dy + dz * dz;
  }
  lerp(v, t) {
    return new Vec3(
      this.x + (v.x - this.x) * t,
      this.y + (v.y - this.y) * t,
      this.z + (v.z - this.z) * t
    );
  }

  equals(v, eps = 1e-9) {
    return Math.abs(this.x - v.x) <= eps &&
           Math.abs(this.y - v.y) <= eps &&
           Math.abs(this.z - v.z) <= eps;
  }

  static zero() { return new Vec3(0, 0, 0); }
  static up()   { return new Vec3(0, 1, 0); }
  static forward() { return new Vec3(0, 0, 1); }
  static right() { return new Vec3(1, 0, 0); }
}
