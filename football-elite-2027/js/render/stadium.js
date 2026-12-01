// Estádio 3D procedural: gramado, linhas, traves com redes animadas, placas de
// LED, arquibancadas em anel (bowl), torcida instanciada animada na GPU,
// cobertura, refletores, túnel, bancos de reservas, telão e céu por horário.
import * as THREE from 'three';
import { mergeGeometries } from 'three';
import { PITCH } from '../game/constants.js';
import { makeRng } from '../core/util.js';
import {
  grassTexture, grassDetailTexture, netTexture, adBoardTexture, seatTexture,
  crowdAtlas, glowTexture, boxesTexture, skylineTexture,
} from './textures.js';

const STYLE = {
  bowl: { A: 63, B: 45, R: 16, corners: true, roof: true, profile: [[0, 0, 'wall'], [0, 1.3, 'seats'], [20, 10.5, 'boxes'], [20, 13.2, 'seats'], [38, 25, 'wall'], [39, 28.5, 'roof']] },
  classic: { A: 64, B: 45, R: 10, corners: false, roof: false, towers: true, profile: [[0, 0, 'wall'], [0, 1.6, 'seats'], [28, 15, 'wall'], [28.5, 17, 'end']] },
  english: { A: 59, B: 42, R: 3, corners: true, roof: true, profile: [[0, 0, 'wall'], [0, 1.1, 'seats'], [14, 7.5, 'boxes'], [14, 9.5, 'seats'], [27, 18, 'wall'], [27.5, 21.5, 'roof']] },
  steep: { A: 62, B: 44, R: 12, corners: true, roof: true, profile: [[0, 0, 'wall'], [0, 1.4, 'seats'], [16, 12.5, 'boxes'], [16, 15, 'seats'], [31, 31, 'wall'], [32, 34, 'roof']] },
  futuristic: { A: 64, B: 46, R: 22, corners: true, roof: true, led: true, profile: [[0, 0, 'wall'], [0, 1.4, 'seats'], [21, 11, 'boxes'], [21, 14, 'seats'], [40, 27, 'wall'], [41, 31, 'roof']] },
};

const TIME = {
  day: {
    sky: ['#3d7fd6', '#a9cdf4', '#e8f1fb'], sunDir: [0.35, 0.82, 0.45], sun: '#fff4e0', sunI: 2.6,
    hemi: ['#cfe4ff', '#55703c'], hemiI: 1.15, exposure: 1.0, floods: 0, fog: '#b8d2ee',
  },
  sunset: {
    sky: ['#2b2d6e', '#d0627a', '#ffb36b'], sunDir: [-0.75, 0.24, 0.55], sun: '#ffb27a', sunI: 2.4,
    hemi: ['#ffa98a', '#3b3044'], hemiI: 0.9, exposure: 1.05, floods: 0.5, fog: '#c98a7a',
  },
  night: {
    sky: ['#03050c', '#0a1428', '#16233d'], sunDir: [0.2, 0.9, 0.35], sun: '#f2f6ff', sunI: 2.3,
    hemi: ['#3a4e78', '#1a2414'], hemiI: 0.75, exposure: 1.08, floods: 1, fog: '#0b1222',
  },
};

export class Stadium {
  constructor(opts = {}) {
    this.opts = {
      style: 'bowl', time: 'night', quality: 'high', crowdDensity: 1, homeColor: '#c8102e', awayColor: '#0b4fa8',
      seat: '#20324f', stand: '#1b2333', accent: '#c8ff2e', grassPattern: 0, ...opts,
    };
    this.group = new THREE.Group();
    this.group.name = 'stadium';
    this.disposables = [];
    this.time = 0;
    this.excite = 0.25;
    this.st = STYLE[this.opts.style] || STYLE.bowl;
    this.tod = TIME[this.opts.time] || TIME.night;
    this.buildSky();
    this.buildGround();
    this.buildLines();
    this.goals = [this.buildGoal(1), this.buildGoal(-1)];
    this.buildBoards();
    this.buildStands();
    this.buildCrowd();
    this.buildFlags();
    this.buildDugouts();
    this.buildLights();
    this.buildScreen();
  }

  track(o) { this.disposables.push(o); return o; }

  // ------------------------------------------------------------------ céu
  buildSky() {
    const [top, mid, hor] = this.tod.sky;
    const mat = this.track(new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: {
        cTop: { value: new THREE.Color(top) }, cMid: { value: new THREE.Color(mid) }, cHor: { value: new THREE.Color(hor) },
        sunDir: { value: new THREE.Vector3(...this.tod.sunDir).normalize() }, sunCol: { value: new THREE.Color(this.tod.sun) },
        night: { value: this.opts.time === 'night' ? 1 : 0 },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
      fragmentShader: `uniform vec3 cTop,cMid,cHor,sunCol,sunDir; uniform float night; varying vec3 vDir;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
        void main(){ float y = clamp(vDir.y,0.0,1.0);
          vec3 c = mix(cHor, cMid, smoothstep(0.0,0.25,y)); c = mix(c, cTop, smoothstep(0.25,0.9,y));
          float s = max(dot(normalize(vDir), sunDir), 0.0);
          c += sunCol * (pow(s, 64.0)*0.8 + pow(s,6.0)*0.18) * (1.0-night);
          if (night > 0.5) { vec3 q = floor(vDir*420.0); float st = step(0.9965, h(q)) * smoothstep(0.08,0.4,y); c += vec3(st*0.9); }
          gl_FragColor = vec4(c,1.0);
          #include <colorspace_fragment>
        }`,
    }));
    const sky = new THREE.Mesh(this.track(new THREE.SphereGeometry(600, 24, 12)), mat);
    sky.renderOrder = -10;
    sky.frustumCulled = false;
    this.group.add(sky);
    this.sky = sky;
    // horizonte com prédios
    const stex = this.track(skylineTexture(this.opts.time === 'night'));
    stex.repeat.x = 4;
    const ring = new THREE.Mesh(this.track(new THREE.CylinderGeometry(260, 260, 45, 48, 1, true)),
      this.track(new THREE.MeshBasicMaterial({ map: stex, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false,
        color: this.opts.time === 'day' ? '#ffffff' : this.opts.time === 'sunset' ? '#9a6a7a' : '#ffffff' })));
    ring.position.y = 20;
    ring.renderOrder = -9;
    this.group.add(ring);
  }

  // ------------------------------------------------------------- gramado
  buildGround() {
    const q = this.opts.quality;
    const map = this.track(grassTexture(q, this.opts.grassPattern));
    const detail = this.track(grassDetailTexture());
    const Mat = q === 'low' ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
    const mat = this.track(new Mat(Mat === THREE.MeshStandardMaterial ? { map, roughness: 0.95, metalness: 0 } : { map }));
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uDetail = { value: detail };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed,1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDetail; varying vec3 vWp;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          float dt = texture2D(uDetail, vWp.xz * 0.6).r * 0.6 + texture2D(uDetail, vWp.xz * 0.11).r * 0.4;
          diffuseColor.rgb *= mix(0.78, 1.18, dt);`);
    };
    const grass = new THREE.Mesh(this.track(new THREE.PlaneGeometry(130, 92)), mat);
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = q === 'high';
    this.group.add(grass);
    this.grass = grass;
    // entorno (pista escura) até as arquibancadas
    const outer = new THREE.Mesh(this.track(new THREE.PlaneGeometry(400, 400)),
      this.track(new THREE.MeshLambertMaterial({ color: this.opts.time === 'night' ? '#16251a' : '#2b4a2a' })));
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = -0.02;
    this.group.add(outer);
  }

  buildLines() {
    const w = 0.12, y = 0.012;
    const geos = [];
    const strip = (x1, z1, x2, z2) => {
      const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
      const g = new THREE.PlaneGeometry(len + w, w);
      g.rotateX(-Math.PI / 2);
      g.rotateY(-Math.atan2(dz, dx));
      g.translate((x1 + x2) / 2, y, (z1 + z2) / 2);
      geos.push(g);
    };
    const arc = (cx, cz, r, a0, a1, seg = 48) => {
      const g = new THREE.RingGeometry(r - w / 2, r + w / 2, seg, 1, a0, a1 - a0);
      g.rotateX(-Math.PI / 2);
      g.translate(cx, y, cz);
      geos.push(g);
    };
    const { HL, HW, BOX_D, BOX_HW, SIX_D, SIX_HW, PEN_SPOT, CIRCLE_R } = PITCH;
    strip(-HL, -HW, HL, -HW); strip(-HL, HW, HL, HW);
    strip(-HL, -HW, -HL, HW); strip(HL, -HW, HL, HW);
    strip(0, -HW, 0, HW);
    arc(0, 0, CIRCLE_R, 0, Math.PI * 2, 64);
    const spot = (x, z) => { const g = new THREE.CircleGeometry(0.16, 12); g.rotateX(-Math.PI / 2); g.translate(x, y, z); geos.push(g); };
    spot(0, 0);
    for (const s of [-1, 1]) {
      const gx = s * HL;
      strip(gx, -BOX_HW, gx - s * BOX_D, -BOX_HW); strip(gx, BOX_HW, gx - s * BOX_D, BOX_HW); strip(gx - s * BOX_D, -BOX_HW, gx - s * BOX_D, BOX_HW);
      strip(gx, -SIX_HW, gx - s * SIX_D, -SIX_HW); strip(gx, SIX_HW, gx - s * SIX_D, SIX_HW); strip(gx - s * SIX_D, -SIX_HW, gx - s * SIX_D, SIX_HW);
      spot(gx - s * PEN_SPOT, 0);
      // meia-lua: parte do círculo fora da área
      const cx = gx - s * PEN_SPOT, dx = BOX_D - PEN_SPOT, a = Math.acos(dx / CIRCLE_R);
      if (s > 0) arc(cx, 0, CIRCLE_R, Math.PI - a, Math.PI + a, 24);
      else arc(cx, 0, CIRCLE_R, -a, a, 24);
      // escanteios (geometria em XY: a rotação -90° em X inverte o sinal de Z)
      for (const zs of [-1, 1]) {
        const ccx = gx, ccz = zs * HW;
        const start = s > 0 ? (zs > 0 ? 0 : Math.PI * 1.5) : (zs > 0 ? Math.PI * 0.5 : Math.PI);
        arc(ccx, ccz, 1, start, start + Math.PI / 2, 8);
      }
    }
    const merged = mergeGeometries(geos.map((g) => g.toNonIndexed ? g.toNonIndexed() : g));
    geos.forEach((g) => g.dispose());
    const mat = this.track(new THREE.MeshLambertMaterial({ color: '#f2f2ec', polygonOffset: true, polygonOffsetFactor: -2 }));
    const lines = new THREE.Mesh(this.track(merged), mat);
    lines.receiveShadow = this.opts.quality === 'high';
    this.group.add(lines);
  }

  // ------------------------------------------------------------ traves/rede
  buildGoal(side) {
    const g = new THREE.Group();
    const { GOAL_HW, GOAL_H, POST_R } = PITCH;
    const depth = 2.0, backH = 2.0;
    const postMat = this.track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.1 }));
    const postGeo = this.track(new THREE.CylinderGeometry(POST_R, POST_R, GOAL_H + POST_R, 12));
    for (const zs of [-1, 1]) {
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(0, (GOAL_H + POST_R) / 2, zs * GOAL_HW);
      p.castShadow = true;
      g.add(p);
    }
    const bar = new THREE.Mesh(this.track(new THREE.CylinderGeometry(POST_R, POST_R, GOAL_HW * 2 + POST_R * 2, 12)), postMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, GOAL_H, 0);
    bar.castShadow = true;
    g.add(bar);
    // estrutura de trás (fina, escura)
    const frameMat = this.track(new THREE.MeshLambertMaterial({ color: '#c9c9c9' }));
    const tube = (a, b) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const m = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.025, 0.025, d.length(), 6)), frameMat);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      g.add(m);
    };
    for (const zs of [-1, 1]) {
      tube(new THREE.Vector3(0, GOAL_H, zs * GOAL_HW), new THREE.Vector3(depth, backH, zs * GOAL_HW));
      tube(new THREE.Vector3(depth, backH, zs * GOAL_HW), new THREE.Vector3(depth, 0, zs * GOAL_HW));
      tube(new THREE.Vector3(depth, 0, zs * GOAL_HW), new THREE.Vector3(0, 0, zs * GOAL_HW));
    }
    tube(new THREE.Vector3(depth, backH, -GOAL_HW), new THREE.Vector3(depth, backH, GOAL_HW));
    // rede: planos com atributo de direção "para fora" para o efeito de estufar
    const pos = [], out = [], uv = [], idx = [];
    const quad = (p00, p10, p01, p11, nu, nv, o, uScale, vScale) => {
      const base = pos.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv;
        for (let k = 0; k < 3; k++) {
          const a = p00[k] + (p10[k] - p00[k]) * u, b = p01[k] + (p11[k] - p01[k]) * u;
          pos.push(a + (b - a) * v);
        }
        out.push(...o); uv.push(u * uScale, v * vScale);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
        idx.push(a, b, d, a, d, c);
      }
    };
    const NS = 6.5; // malhas por metro
    const W2 = GOAL_HW * 2;
    quad([depth, 0, -GOAL_HW], [depth, 0, GOAL_HW], [depth, backH, -GOAL_HW], [depth, backH, GOAL_HW], 18, 6, [1, 0, 0], W2 * NS / 4, backH * NS / 4);
    quad([0, GOAL_H, -GOAL_HW], [0, GOAL_H, GOAL_HW], [depth, backH, -GOAL_HW], [depth, backH, GOAL_HW], 18, 5, [0.3, 1, 0], W2 * NS / 4, depth * NS / 4);
    for (const zs of [-1, 1]) {
      quad([0, 0, zs * GOAL_HW], [depth, 0, zs * GOAL_HW], [0, GOAL_H, zs * GOAL_HW], [depth, backH, zs * GOAL_HW], 6, 6, [0, 0, zs], depth * NS / 4, GOAL_H * NS / 4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aOut', new THREE.Float32BufferAttribute(out, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    this.track(geo);
    const ntex = this.track(netTexture());
    const uniforms = { uHit: { value: new THREE.Vector3(9, 9, 9) }, uAmp: { value: 0 } };
    const netMat = this.track(new THREE.MeshLambertMaterial({ map: ntex, side: THREE.DoubleSide, alphaTest: 0.45, color: '#ffffff' }));
    netMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOut; uniform vec3 uHit; uniform float uAmp;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float dd = distance(position, uHit);
          transformed += normalize(aOut) * uAmp * exp(-dd*dd*0.9);`);
    };
    const net = new THREE.Mesh(geo, netMat);
    g.add(net);
    g.userData.net = { uniforms, amp: 0 };
    g.position.set(side * PITCH.HL, 0, 0);
    g.scale.x = side; // espelha para o lado oposto (rede para fora do campo)
    this.group.add(g);
    return g;
  }

  /** Estufa a rede. point em coordenadas do mundo. */
  netImpact(side, point, strength = 1) {
    const g = this.goals[side > 0 ? 0 : 1];
    const local = g.worldToLocal(point.clone());
    const u = g.userData.net.uniforms;
    u.uHit.value.copy(local);
    g.userData.net.amp = Math.min(0.7, 0.18 + strength * 0.02);
    g.userData.net.vel = 0;
  }

  // ------------------------------------------------------- placas de LED
  buildBoards() {
    const tex = this.track(adBoardTexture());
    this.adTex = tex;
    const mat = this.track(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    mat.color.setScalar(this.opts.time === 'night' ? 1.0 : 0.85);
    const backMat = this.track(new THREE.MeshLambertMaterial({ color: '#0b0d12' }));
    const h = 0.95;
    const segs = [
      // [x1,z1,x2,z2] com face voltada para o campo
      [-50, -38.5, 50, -38.5], [50, 38.5, -50, 38.5],
      [57.5, -30, 57.5, -5.5], [57.5, 5.5, 57.5, 30],
      [-57.5, 30, -57.5, 5.5], [-57.5, -5.5, -57.5, -30],
    ];
    const geos = [];
    for (const [x1, z1, x2, z2] of segs) {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const g = new THREE.PlaneGeometry(len, h);
      const uv = g.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / 32);
      g.rotateY(-Math.atan2(z2 - z1, x2 - x1));
      // a frente do plano olha para +Z local; após a rotação aponta para o lado esquerdo do segmento
      g.translate((x1 + x2) / 2, h / 2, (z1 + z2) / 2);
      geos.push(g);
    }
    const m = new THREE.Mesh(this.track(mergeGeometries(geos)), mat);
    this.group.add(m);
    const back = new THREE.Mesh(m.geometry, backMat);
    back.scale.set(1.0, 1.0, 1.0);
    back.position.y = 0;
    back.material.side = THREE.BackSide;
    this.group.add(back);
    geos.forEach((g) => g.dispose());
  }

  // ------------------------------------------------------- arquibancadas
  pathSamples(step = 2.0) {
    const { A, B, R } = this.st;
    const pts = [];
    const straight = (x1, z1, x2, z2, nx, nz, part) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const n = Math.max(1, Math.ceil(len / step));
      for (let i = 0; i < n; i++) {
        const t = i / n;
        pts.push({ x: x1 + (x2 - x1) * t, z: z1 + (z2 - z1) * t, nx, nz, part });
      }
    };
    const corner = (cx, cz, a0) => {
      const n = Math.max(2, Math.ceil((R * Math.PI / 2) / step));
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * Math.PI / 2;
        pts.push({ x: cx + Math.cos(a) * R, z: cz + Math.sin(a) * R, nx: Math.cos(a), nz: Math.sin(a), part: 'corner' });
      }
    };
    // sentido anti-horário visto de cima (x -> z)
    straight(A, -(B - R), A, B - R, 1, 0, 'end+');
    corner(A - R, B - R, 0);
    straight(A - R, B, -(A - R), B, 0, 1, 'side+');
    corner(-(A - R), B - R, Math.PI / 2);
    straight(-A, B - R, -A, -(B - R), -1, 0, 'end-');
    corner(-(A - R), -(B - R), Math.PI);
    straight(-(A - R), -B, A - R, -B, 0, -1, 'side-');
    corner(A - R, -(B - R), Math.PI * 1.5);
    return pts;
  }

  buildStands() {
    const prof = this.st.profile;
    const pts = this.pathSamples(this.opts.quality === 'low' ? 3 : 2);
    const N = pts.length;
    const buckets = { wall: [], seats: [], boxes: [], roof: [], end: [] };
    // comprimento acumulado (para UV)
    const acc = [0];
    for (let i = 1; i <= N; i++) {
      const a = pts[i - 1], b = pts[i % N];
      acc.push(acc[i - 1] + Math.hypot(b.x - a.x, b.z - a.z));
    }
    const P = (p, d, h) => [p.x + p.nx * d, h, p.z + p.nz * d];
    for (let i = 0; i < N; i++) {
      const a = pts[i], b = pts[(i + 1) % N];
      if (!this.st.corners && (a.part === 'corner' || b.part === 'corner')) continue;
      for (let j = 0; j < prof.length - 1; j++) {
        const [d0, h0, type] = prof[j];
        const [d1, h1] = prof[j + 1];
        if (this.opts.cutNear && a.nz > 0.35 && prof[j + 1][2] === 'roof') continue;
        const segLen = Math.hypot(d1 - d0, h1 - h0);
        const bucket = buckets[type] || buckets.wall;
        const v0 = 0, v1 = type === 'seats' ? segLen / 3.2 : 1;
        const u0 = acc[i] / 5.12, u1 = acc[i + 1] / 5.12;
        bucket.push([P(a, d0, h0), P(b, d0, h0), P(b, d1, h1), P(a, d1, h1), [u0, v0, u1, v1]]);
      }
      // laterais abertas (estilo clássico): fecha as pontas
    }
    const toGeo = (quads, roof = false) => {
      if (!quads.length) return null;
      const pos = [], uv = [];
      for (const [p0, p1, p2, p3, [u0, v0, u1, v1]] of quads) {
        // roof: inverte orientação para a face de baixo ficar visível
        const tri = roof ? [p0, p2, p1, p0, p3, p2] : [p0, p1, p2, p0, p2, p3];
        const tuv = roof ? [[u0, v0], [u1, v1], [u1, v0], [u0, v0], [u0, v1], [u1, v1]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]];
        tri.forEach((p) => pos.push(...p));
        tuv.forEach((t) => uv.push(...t));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      return this.track(g);
    };
    const night = this.opts.time === 'night';
    const seatTex = this.track(seatTexture(this.opts.seat, this.opts.stand));
    seatTex.wrapS = seatTex.wrapT = THREE.RepeatWrapping;
    const mats = {
      seats: this.track(new THREE.MeshLambertMaterial({ map: seatTex, side: THREE.DoubleSide })),
      wall: this.track(new THREE.MeshLambertMaterial({ color: this.opts.stand, side: THREE.DoubleSide })),
      end: this.track(new THREE.MeshLambertMaterial({ color: this.opts.stand, side: THREE.DoubleSide })),
      boxes: this.track(new THREE.MeshBasicMaterial({ map: this.track(boxesTexture(this.opts.accent)), side: THREE.DoubleSide })),
      roof: this.track(new THREE.MeshLambertMaterial({ color: night ? '#1a1f2b' : '#c9ced6', side: THREE.DoubleSide })),
    };
    mats.boxes.map.wrapS = THREE.RepeatWrapping;
    for (const [type, quads] of Object.entries(buckets)) {
      const g = toGeo(quads, type === 'roof');
      if (!g) continue;
      const m = new THREE.Mesh(g, mats[type]);
      this.group.add(m);
    }
    // cobertura: aba que avança sobre a arquibancada
    if (this.st.roof) {
      const top = prof[prof.length - 1];
      const roofIn = top[0] - 22, roofH = top[1] + 2.5;
      const quads = [];
      const near = (pt) => this.opts.cutNear && pt.nz > 0.35;
      for (let i = 0; i < N; i++) {
        const a = pts[i], b = pts[(i + 1) % N];
        if (near(a) || near(b)) continue;
        quads.push([P(a, top[0], top[1]), P(b, top[0], top[1]), P(b, roofIn, roofH), P(a, roofIn, roofH), [0, 0, 1, 1]]);
      }
      const g = toGeo(quads, false);
      const roofMat = this.track(new THREE.MeshLambertMaterial({ color: night ? '#0f131c' : '#dde2ea', side: THREE.DoubleSide, transparent: !night, opacity: night ? 1 : 0.92 }));
      this.group.add(new THREE.Mesh(g, roofMat));
      // faixa de luz na borda da cobertura
      const edge = [];
      for (let i = 0; i < N; i++) {
        const a = pts[i], b = pts[(i + 1) % N];
        if (near(a) || near(b)) continue;
        edge.push([P(a, roofIn, roofH - 0.6), P(b, roofIn, roofH - 0.6), P(b, roofIn, roofH), P(a, roofIn, roofH), [0, 0, 1, 1]]);
      }
      const ecol = this.st.led ? this.opts.accent : '#ffffff';
      const em = this.track(new THREE.MeshBasicMaterial({ color: night || this.st.led ? ecol : '#9aa3ad', side: THREE.DoubleSide, toneMapped: false }));
      this.group.add(new THREE.Mesh(toGeo(edge), em));
      this.roofEdge = { pts, d: roofIn, h: roofH - 0.3 };
    }
    // anel de LED (estilo futurista) entre os anéis
    if (this.st.led) {
      const bx = prof.find((p) => p[2] === 'boxes');
      const ring = [];
      for (let i = 0; i < N; i++) {
        const a = pts[i], b = pts[(i + 1) % N];
        ring.push([P(a, bx[0] - 0.05, bx[1] - 0.55), P(b, bx[0] - 0.05, bx[1] - 0.55), P(b, bx[0] - 0.05, bx[1] - 0.05), P(a, bx[0] - 0.05, bx[1] - 0.05), [0, 0, 1, 1]]);
      }
      this.ledMat = this.track(new THREE.MeshBasicMaterial({ color: this.opts.accent, side: THREE.DoubleSide, toneMapped: false }));
      this.group.add(new THREE.Mesh(toGeo(ring), this.ledMat));
    }
    this.standPts = pts;
  }

  // -------------------------------------------------------------- torcida
  buildCrowd() {
    const q = this.opts.quality;
    const target = Math.round((q === 'low' ? 3500 : q === 'medium' ? 9000 : 16000) * this.opts.crowdDensity);
    if (target <= 0) return;
    const rng = makeRng(99);
    const pts = this.standPts;
    const prof = this.st.profile;
    const seatsSegs = [];
    for (let j = 0; j < prof.length - 1; j++) if (prof[j][2] === 'seats') seatsSegs.push([prof[j], prof[j + 1]]);
    // capacidade total
    const cand = [];
    const N = pts.length;
    for (let i = 0; i < N; i++) {
      const a = pts[i], b = pts[(i + 1) % N];
      if (!this.st.corners && (a.part === 'corner' || b.part === 'corner')) continue;
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const per = Math.max(1, Math.round(len / 0.62));
      for (const [s0, s1] of seatsSegs) {
        const slen = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);
        const rows = Math.floor(slen / 0.82);
        for (let r = 0; r < rows; r++) {
          const t = (r + 0.5) / rows;
          const d = s0[0] + (s1[0] - s0[0]) * t, h = s0[1] + (s1[1] - s0[1]) * t;
          for (let k = 0; k < per; k++) {
            const u = (k + 0.5) / per;
            cand.push([a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, a.nx, a.nz, d, h, a.part]);
          }
        }
      }
    }
    const prob = Math.min(1, target / cand.length);
    const chosen = cand.filter(() => rng() < prob);
    const count = chosen.length;
    const geo = new THREE.PlaneGeometry(0.62, 0.62);
    geo.translate(0, 0.31, 0);
    const ig = new THREE.InstancedBufferGeometry().copy(geo);
    geo.dispose();
    const offs = new Float32Array(count * 3), dirs = new Float32Array(count * 2), cols = new Float32Array(count * 3), extra = new Float32Array(count * 3);
    const home = new THREE.Color(this.opts.homeColor), away = new THREE.Color(this.opts.awayColor);
    const neutral = ['#e8e8e8', '#202020', '#3a5a9a', '#7a2a2a', '#d0c080', '#2a6a3a'].map((c) => new THREE.Color(c));
    const skins = [0.95, 0.8, 0.62, 0.45, 0.3];
    chosen.forEach((c, i) => {
      const [x, z, nx, nz, d, h, part] = c;
      offs[i * 3] = x + nx * d; offs[i * 3 + 1] = h + 0.2; offs[i * 3 + 2] = z + nz * d;
      dirs[i * 2] = -nx; dirs[i * 2 + 1] = -nz;
      // setor visitante atrás de um dos gols
      const awaySector = part === 'end-' || (part === 'corner' && x < -40 && z < 0);
      const r = rng();
      const col = r < 0.72 ? (awaySector ? away : home) : r < 0.8 ? (awaySector ? home : away) : neutral[Math.floor(rng() * neutral.length)];
      const shade = 0.75 + rng() * 0.35;
      cols[i * 3] = col.r * shade; cols[i * 3 + 1] = col.g * shade; cols[i * 3 + 2] = col.b * shade;
      extra[i * 3] = skins[Math.floor(rng() * skins.length)];
      extra[i * 3 + 1] = Math.floor(rng() * 4);
      extra[i * 3 + 2] = rng() * 6.283;
    });
    ig.setAttribute('aOff', new THREE.InstancedBufferAttribute(offs, 3));
    ig.setAttribute('aDir', new THREE.InstancedBufferAttribute(dirs, 2));
    ig.setAttribute('aCol', new THREE.InstancedBufferAttribute(cols, 3));
    ig.setAttribute('aExtra', new THREE.InstancedBufferAttribute(extra, 3));
    ig.instanceCount = count;
    const atlas = this.track(crowdAtlas());
    const night = this.opts.time === 'night';
    this.crowdUniforms = { uTime: { value: 0 }, uExcite: { value: 0.2 }, uAtlas: { value: atlas }, uLight: { value: night ? 0.62 : 0.95 } };
    const mat = this.track(new THREE.ShaderMaterial({
      uniforms: this.crowdUniforms,
      vertexShader: `
        attribute vec3 aOff; attribute vec2 aDir; attribute vec3 aCol; attribute vec3 aExtra;
        uniform float uTime, uExcite;
        varying vec2 vUv; varying vec3 vCol; varying float vSkin; varying float vVar;
        void main(){
          float ph = aExtra.z;
          float jump = max(0.0, sin(uTime * (6.0 + fract(ph)*3.0) + ph)) * uExcite * 0.35;
          float sway = sin(uTime * 1.3 + ph) * 0.03;
          float var = aExtra.y;
          if (uExcite > 0.55 && fract(ph * 7.31) < uExcite) var = mod(var, 2.0) + 1.0;
          vec3 right = normalize(vec3(-aDir.y, 0.0, aDir.x));
          vec3 p = aOff + right * (position.x + sway) + vec3(0.0, position.y + jump, 0.0);
          vUv = uv; vCol = aCol; vSkin = aExtra.x; vVar = var;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D uAtlas; uniform float uLight;
        varying vec2 vUv; varying vec3 vCol; varying float vSkin; varying float vVar;
        void main(){
          vec2 uv = vec2((vVar + vUv.x) * 0.25, vUv.y);
          vec4 t = texture2D(uAtlas, uv);
          float a = max(t.r, t.g);
          if (a < 0.5) discard;
          vec3 skin = vec3(0.86, 0.66, 0.5) * vSkin + vec3(0.05);
          vec3 c = mix(vCol, skin, step(t.r, t.g)) * uLight * (0.75 + 0.25 * vUv.y);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
      side: THREE.DoubleSide,
    }));
    const crowd = new THREE.Mesh(ig, mat);
    crowd.frustumCulled = false;
    this.group.add(crowd);
    this.track(ig);
    this.crowd = crowd;
    this.crowdCount = count;
    // flashes de câmeras
    if (q !== 'low') {
      const fc = 260;
      const fp = new Float32Array(fc * 3), fs = new Float32Array(fc);
      for (let i = 0; i < fc; i++) {
        const c = chosen[Math.floor(rng() * count)];
        fp[i * 3] = c[0] + c[2] * c[4]; fp[i * 3 + 1] = c[5] + 1.0; fp[i * 3 + 2] = c[1] + c[3] * c[4];
        fs[i] = rng() * 100;
      }
      const fg = this.track(new THREE.BufferGeometry());
      fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
      fg.setAttribute('aSeed', new THREE.Float32BufferAttribute(fs, 1));
      this.flashUniforms = { uTime: { value: 0 }, uRate: { value: night ? 0.02 : 0.006 }, uTex: { value: this.track(glowTexture()) } };
      const fm = this.track(new THREE.ShaderMaterial({
        uniforms: this.flashUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `attribute float aSeed; uniform float uTime, uRate; varying float vA;
          float h(float n){ return fract(sin(n)*43758.5453); }
          void main(){ float slot = floor(uTime * 8.0 + aSeed); float on = step(1.0 - uRate * 3.0, h(slot * 1.7 + aSeed));
            vA = on; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = on * 900.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform sampler2D uTex; varying float vA; void main(){ if (vA < 0.5) discard; gl_FragColor = texture2D(uTex, gl_PointCoord) * vec4(1.0,1.0,1.0,1.0); }`,
      }));
      const flashes = new THREE.Points(fg, fm);
      flashes.frustumCulled = false;
      this.group.add(flashes);
    }
  }

  buildFlags() {
    this.flags = [];
    const pole = this.track(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6));
    const pmat = this.track(new THREE.MeshLambertMaterial({ color: '#f5f5f5' }));
    const fgeo = this.track(new THREE.PlaneGeometry(0.45, 0.32));
    fgeo.translate(0.225, 0, 0);
    const fmat = this.track(new THREE.MeshLambertMaterial({ color: this.opts.accent, side: THREE.DoubleSide }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const g = new THREE.Group();
      const p = new THREE.Mesh(pole, pmat);
      p.position.y = 0.75;
      g.add(p);
      const f = new THREE.Mesh(fgeo, fmat);
      f.position.y = 1.32;
      g.add(f);
      g.position.set(sx * PITCH.HL, 0, sz * PITCH.HW);
      this.group.add(g);
      this.flags.push(f);
    }
  }

  buildDugouts() {
    const z = -this.st.B + 0.5;
    const shellMat = this.track(new THREE.MeshStandardMaterial({ color: '#9fb6c8', transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide }));
    const seatMat = this.track(new THREE.MeshLambertMaterial({ color: this.opts.seat }));
    const baseMat = this.track(new THREE.MeshLambertMaterial({ color: '#2a2f38' }));
    for (const sx of [-1, 1]) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(this.track(new THREE.BoxGeometry(9, 0.3, 2.2)), baseMat);
      base.position.y = 0.15;
      g.add(base);
      const seats = new THREE.Mesh(this.track(new THREE.BoxGeometry(8.6, 0.55, 0.6)), seatMat);
      seats.position.set(0, 0.55, -0.6);
      g.add(seats);
      const shell = new THREE.Mesh(this.track(new THREE.CylinderGeometry(1.6, 1.6, 9, 16, 1, true, 0, Math.PI)), shellMat);
      shell.rotation.z = Math.PI / 2;
      shell.rotation.y = Math.PI / 2;
      shell.scale.set(1, 1, 0.75);
      shell.position.set(0, 0.3, -0.2);
      g.add(shell);
      g.position.set(sx * 9, 0, z + 2.6);
      this.group.add(g);
    }
    // túnel de entrada inflável
    const tg = new THREE.Group();
    const tube = new THREE.Mesh(this.track(new THREE.CylinderGeometry(1.7, 1.7, 6, 18, 1, true, -Math.PI / 2, Math.PI)),
      this.track(new THREE.MeshLambertMaterial({ color: '#141a26', side: THREE.DoubleSide })));
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0, 0);
    tg.add(tube);
    const stripe = new THREE.Mesh(this.track(new THREE.TorusGeometry(1.72, 0.08, 6, 24, Math.PI)),
      this.track(new THREE.MeshBasicMaterial({ color: this.opts.accent, toneMapped: false })));
    stripe.position.z = 3;
    tg.add(stripe);
    const hole = new THREE.Mesh(this.track(new THREE.PlaneGeometry(3.2, 2.6)), this.track(new THREE.MeshBasicMaterial({ color: '#020304' })));
    hole.position.set(0, 1.3, -2.9);
    tg.add(hole);
    tg.position.set(0, 0, z + 2.9);
    this.group.add(tg);
  }

  // ------------------------------------------------------------ iluminação
  buildLights() {
    const q = this.opts.quality;
    const tod = this.tod;
    const hemi = new THREE.HemisphereLight(tod.hemi[0], tod.hemi[1], tod.hemiI);
    this.group.add(hemi);
    const sun = new THREE.DirectionalLight(tod.sun, tod.sunI);
    sun.position.set(...tod.sunDir).multiplyScalar(90);
    sun.target.position.set(0, 0, 0);
    this.group.add(sun, sun.target);
    if (q === 'high' && this.opts.shadows !== false) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      const c = sun.shadow.camera;
      c.left = -62; c.right = 62; c.top = 44; c.bottom = -44; c.near = 10; c.far = 220;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.02;
    }
    this.sun = sun;
    if (this.opts.time !== 'day') {
      const fill = new THREE.DirectionalLight('#dfe8ff', 0.9 * tod.floods);
      fill.position.set(-40, 50, -50);
      this.group.add(fill);
    }
    // refletores: brilhos aditivos (sprites) nos postes/cobertura
    if (tod.floods > 0) {
      const glow = this.track(glowTexture());
      const smat = this.track(new THREE.SpriteMaterial({ map: glow, color: '#ffffff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 * tod.floods }));
      const add = (x, y, z, s) => { const sp = new THREE.Sprite(smat); sp.position.set(x, y, z); sp.scale.setScalar(s); this.group.add(sp); };
      if (this.st.towers) {
        const towerMat = this.track(new THREE.MeshLambertMaterial({ color: '#3a3f48' }));
        const panelMat = this.track(new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const x = sx * (this.st.A - 4), z = sz * (this.st.B - 4);
          const t = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.35, 0.6, 48, 8)), towerMat);
          t.position.set(x, 24, z);
          this.group.add(t);
          const panel = new THREE.Mesh(this.track(new THREE.BoxGeometry(6, 4, 0.4)), panelMat);
          panel.position.set(x, 48, z);
          panel.lookAt(0, 0, 0);
          this.group.add(panel);
          add(x, 48, z, 26);
        }
      } else if (this.roofEdge) {
        const { pts, d, h } = this.roofEdge;
        for (let i = 0; i < pts.length; i += Math.max(1, Math.floor(pts.length / 36))) {
          const p = pts[i];
          if (this.opts.cutNear && p.nz > 0.35) continue;
          add(p.x + p.nx * d, h, p.z + p.nz * d, 9);
        }
      }
    }
  }

  // ------------------------------------------------------------- telão
  buildScreen() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    this.screenCanvas = c;
    this.screenTex = this.track(new THREE.CanvasTexture(c));
    this.screenTex.colorSpace = THREE.SRGBColorSpace;
    const mat = this.track(new THREE.MeshBasicMaterial({ map: this.screenTex, toneMapped: false }));
    const prof = this.st.profile;
    const top = prof[prof.length - 2];
    const scr = new THREE.Mesh(this.track(new THREE.PlaneGeometry(16, 5)), mat);
    const x = this.st.A + top[0] * 0.85;
    scr.position.set(x - 2, top[1] - 1, 0);
    scr.rotation.y = -Math.PI / 2;
    this.group.add(scr);
    const frame = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.4, 5.6, 16.6)), this.track(new THREE.MeshLambertMaterial({ color: '#0b0d12' })));
    frame.position.set(x - 1.75, top[1] - 1, 0);
    this.group.add(frame);
    this.setScreen('FOOTBALL ELITE', '2027');
  }

  setScreen(line1, line2, color = this.opts.accent) {
    const g = this.screenCanvas.getContext('2d');
    g.fillStyle = '#05070d';
    g.fillRect(0, 0, 512, 160);
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 160);
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.font = '800 italic 64px "Barlow Condensed", Arial Narrow, sans-serif';
    g.fillText(line1, 256, 72);
    g.fillStyle = color;
    g.font = '700 italic 44px "Barlow Condensed", Arial Narrow, sans-serif';
    g.fillText(line2, 256, 128);
    this.screenTex.needsUpdate = true;
  }

  setExcitement(v) { this.excite = v; }

  update(dt) {
    this.time += dt;
    if (this.adTex) this.adTex.offset.x = (this.time * 0.035) % 1;
    if (this.crowdUniforms) {
      this.crowdUniforms.uTime.value = this.time;
      const u = this.crowdUniforms.uExcite;
      u.value += (this.excite - u.value) * Math.min(1, dt * 2.5);
    }
    if (this.flashUniforms) {
      this.flashUniforms.uTime.value = this.time;
      this.flashUniforms.uRate.value = (this.opts.time === 'night' ? 0.012 : 0.004) * (1 + this.excite * 3);
    }
    for (const g of this.goals) {
      const n = g.userData.net;
      if (n.amp > 0.001) {
        n.vel = (n.vel || 0) - n.amp * 60 * dt;
        n.vel *= Math.exp(-6 * dt);
        n.amp = Math.max(0, n.amp + n.vel * dt);
        n.uniforms.uAmp.value = n.amp;
      } else n.uniforms.uAmp.value = 0;
    }
    for (let i = 0; i < this.flags.length; i++) this.flags[i].rotation.y = Math.sin(this.time * 2.2 + i) * 0.35;
    if (this.ledMat) {
      const h = (this.time * 0.05) % 1;
      if (this.excite > 0.7) this.ledMat.color.setHSL(h, 0.9, 0.55);
    }
  }

  dispose() {
    for (const d of this.disposables) d.dispose && d.dispose();
    this.group.removeFromParent();
  }
}
