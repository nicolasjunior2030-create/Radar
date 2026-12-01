// Efeitos de partículas leves (instanciados, animados na CPU com poucos objetos).
import * as THREE from 'three';

/** Chuva de papel picado nas cores do time após gols e títulos. */
export class Confetti {
  constructor(scene, quality = 'high') {
    this.max = quality === 'low' ? 300 : 900;
    const geo = new THREE.PlaneGeometry(0.12, 0.08);
    this.mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, this.max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.parts = [];
    this.dummy = new THREE.Object3D();
    this.color = new THREE.Color();
  }

  burst(center, c1, c2, scale = 1) {
    const n = Math.min(this.max, Math.round(this.max * 0.8 * scale));
    this.parts = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 18 * scale;
      this.parts.push({
        p: new THREE.Vector3(center.x + Math.cos(a) * r, 14 + Math.random() * 14, center.z + Math.sin(a) * r),
        v: new THREE.Vector3((Math.random() - 0.5) * 3, -1.5 - Math.random() * 1.5, (Math.random() - 0.5) * 3),
        r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        w: (Math.random() - 0.5) * 12,
        c: Math.random() < 0.45 ? c1 : Math.random() < 0.7 ? c2 : '#ffffff',
        life: 6 + Math.random() * 3,
      });
    }
    this.parts.forEach((pt, i) => this.mesh.setColorAt(i, this.color.set(pt.c)));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt) {
    if (!this.parts.length) { this.mesh.count = 0; return; }
    let alive = 0;
    const d = this.dummy;
    for (let i = 0; i < this.parts.length; i++) {
      const pt = this.parts[i];
      pt.life -= dt;
      pt.p.addScaledVector(pt.v, dt);
      pt.p.x += Math.sin(pt.life * 3 + i) * dt * 0.8;
      if (pt.p.y < 0.02) { pt.p.y = 0.02; pt.v.set(0, 0, 0); }
      pt.r.x += pt.w * dt; pt.r.y += pt.w * 0.7 * dt;
      d.position.copy(pt.p);
      d.rotation.copy(pt.p.y > 0.03 ? pt.r : new THREE.Euler(-Math.PI / 2, 0, pt.r.z));
      d.scale.setScalar(pt.life > 0 ? 1 : 0);
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
      if (pt.life > 0) alive++;
    }
    this.mesh.count = this.parts.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (!alive) this.parts = [];
  }

  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mat.dispose(); }
}

/** Poeira luminosa / faíscas flutuantes para o menu. */
export class FloatingParticles {
  constructor(scene, count = 400, area = [120, 40, 90], color = '#c8ff2e') {
    const pos = new Float32Array(count * 3), seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * area[0];
      pos[i * 3 + 1] = Math.random() * area[1];
      pos[i * 3 + 2] = (Math.random() - 0.5) * area[2];
      seed[i] = Math.random() * 100;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.uniforms = { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uH: { value: area[1] } };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aSeed; uniform float uTime, uH; varying float vA;
        void main(){ vec3 p = position; p.y = mod(p.y + uTime * (0.6 + fract(aSeed)*0.8), uH);
          p.x += sin(uTime*0.4 + aSeed)*1.5; p.z += cos(uTime*0.3 + aSeed*1.3)*1.5;
          vec4 mv = modelViewMatrix * vec4(p,1.0); vA = 0.35 + 0.65*abs(sin(uTime*1.5 + aSeed));
          gl_PointSize = (2.0 + fract(aSeed*3.7)*4.0) * 60.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uColor; varying float vA; void main(){ float d = length(gl_PointCoord-0.5); if(d>0.5) discard; gl_FragColor = vec4(uColor, (1.0-d*2.0)*vA*0.8); }`,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }
  update(dt) { this.uniforms.uTime.value += dt; }
  dispose() { this.points.removeFromParent(); this.points.geometry.dispose(); this.mat.dispose(); }
}

/** Fogos de artifício simples (menu e títulos). */
export class Fireworks {
  constructor(scene, count = 600) {
    this.count = count;
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(count * 3);
    this.col = new Float32Array(count * 3);
    this.vel = new Float32Array(count * 3);
    this.life = new Float32Array(count);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.mat = new THREE.PointsMaterial({ size: 0.9, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.next = 0;
    this.timer = 0;
    this.c = new THREE.Color();
  }

  explode(x, y, z, color) {
    this.c.set(color);
    const n = 70;
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % this.count;
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = 9 + Math.random() * 5;
      const r = Math.sqrt(1 - u * u);
      this.pos.set([x, y, z], i * 3);
      this.vel.set([Math.cos(a) * r * s, u * s, Math.sin(a) * r * s], i * 3);
      this.col.set([this.c.r, this.c.g, this.c.b], i * 3);
      this.life[i] = 1.6 + Math.random() * 0.6;
    }
  }

  update(dt, auto = true, colors = ['#c8ff2e', '#2bd9ff', '#ffffff', '#ff3d8b']) {
    this.timer -= dt;
    if (auto && this.timer < 0) {
      this.timer = 0.6 + Math.random() * 1.4;
      this.explode((Math.random() - 0.5) * 120, 45 + Math.random() * 25, -60 - Math.random() * 30, colors[Math.floor(Math.random() * colors.length)]);
    }
    for (let i = 0; i < this.count; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      this.vel[i * 3 + 1] -= 6 * dt;
      for (let k = 0; k < 3; k++) { this.vel[i * 3 + k] *= Math.exp(-1.6 * dt); this.pos[i * 3 + k] += this.vel[i * 3 + k] * dt; }
      const f = Math.max(0, this.life[i] / 2);
      if (this.life[i] <= 0) this.pos[i * 3 + 1] = -100;
      this.col[i * 3] *= 0.995 + f * 0.005; this.col[i * 3 + 1] *= 0.995 + f * 0.005; this.col[i * 3 + 2] *= 0.995 + f * 0.005;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }

  dispose() { this.points.removeFromParent(); this.points.geometry.dispose(); this.mat.dispose(); }
}
