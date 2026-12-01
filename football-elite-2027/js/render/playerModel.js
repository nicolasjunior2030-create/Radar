// Carrega o jogador criado no Blender (assets/models/player.glb), aplica o
// shader de uniformes por zona e controla as animações (AnimationMixer).
import * as THREE from 'three';
import { GLTFLoader, SkeletonUtils } from 'three';

export const HAIR_STYLES = ['curto', 'raspado', 'black', 'medio', 'moicano', 'coque', 'cacheado', 'careca'];
export const SKIN_TONES = ['#f3d2b5', '#e8b996', '#d29a6f', '#b97d52', '#9a5f3a', '#7a4628', '#5a321c', '#3f2416'];
export const HAIR_COLORS = ['#141010', '#2b1d14', '#4a3020', '#7a5230', '#b58a4c', '#d9b36a', '#8c2e16', '#cfcfcf'];
export const PATTERNS = ['liso', 'listras', 'faixas', 'metades', 'faixa diagonal', 'mangas', 'risca fina', 'xadrez'];

let asset = null;

export async function loadPlayerAsset(url = 'assets/models/player.glb', onProgress) {
  if (asset) return asset;
  let gltf;
  if (typeof window !== 'undefined' && window.__PLAYER_GLB_B64) {
    // build empacotada: modelo embutido em base64 (hospedagens que não servem .glb)
    const bin = Uint8Array.from(atob(window.__PLAYER_GLB_B64), (c) => c.charCodeAt(0));
    gltf = await new GLTFLoader().parseAsync(bin.buffer, '');
    if (onProgress) onProgress(1);
  } else {
    gltf = await new GLTFLoader().loadAsync(url, (e) => {
      if (onProgress && e.total) onProgress(e.loaded / e.total);
    });
  }
  const root = gltf.scene;
  const skinned = [];
  root.traverse((o) => { if (o.isSkinnedMesh) skinned.push(o); });
  // Converte COLOR_0 (zona codificada no canal R) para um atributo 'zone'
  for (const sm of skinned) {
    const geo = sm.geometry;
    const col = geo.getAttribute('color');
    if (!col) continue;
    const zone = new Float32Array(col.count);
    for (let i = 0; i < col.count; i++) zone[i] = Math.round(col.getX(i) * 15);
    geo.setAttribute('zone', new THREE.BufferAttribute(zone, 1));
    geo.deleteAttribute('color');
    geo.computeBoundingSphere();
    geo.boundingSphere.radius = 1.6; // poses extremas (mergulho) não somem por frustum culling
  }
  const clips = {};
  for (const c of gltf.animations) {
    // Só rotações + posição dos quadris; nada de escala nem ossos de cabelo
    c.tracks = c.tracks.filter((t) => !t.name.endsWith('.scale') && !t.name.startsWith('hair_') &&
      (t.name.endsWith('.quaternion') || t.name.startsWith('hips.position')));
    clips[c.name] = c;
  }
  asset = { root, clips };
  return asset;
}

const ZONE_GLSL_COMMON = /* glsl */`
  uniform vec3 uSkin, uShirt, uShirt2, uShorts, uSocks, uSocks2, uBoots, uBoots2, uHair, uHands, uSleeve;
  uniform float uPattern;
  varying float vZone;
  varying vec3 vBind;
`;

/**
 * Material do jogador. Uma cor por zona do modelo:
 * 0 pele · 1 camisa · 2 calção · 3 meião · 4 chuteira · 5 cabelo · 6 pupila
 * 7 mãos/luvas · 8 sola · 9 antebraço/manga longa · 10 branco dos olhos
 */
export function createKitMaterial(look, quality = 'high') {
  const uniforms = {
    uSkin: { value: new THREE.Color(look.skin) },
    uShirt: { value: new THREE.Color(look.shirt) },
    uShirt2: { value: new THREE.Color(look.shirt2) },
    uShorts: { value: new THREE.Color(look.shorts) },
    uSocks: { value: new THREE.Color(look.socks) },
    uSocks2: { value: new THREE.Color(look.socks2 || look.shirt2) },
    uBoots: { value: new THREE.Color(look.boots || '#111111') },
    uBoots2: { value: new THREE.Color(look.boots2 || '#e8ff3a') },
    uHair: { value: new THREE.Color(look.hair) },
    uHands: { value: new THREE.Color(look.gloves || look.skin) },
    uSleeve: { value: new THREE.Color(look.longSleeve ? look.shirt : look.skin) },
    uPattern: { value: look.pattern || 0 },
  };
  const Mat = quality === 'low' ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const mat = new Mat(Mat === THREE.MeshStandardMaterial ? { color: 0xffffff, roughness: 0.78, metalness: 0.0 } : { color: 0xffffff });
  mat.userData.uniforms = uniforms;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float zone;\nvarying float vZone;\nvarying vec3 vBind;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvZone = zone;\nvBind = position;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${ZONE_GLSL_COMMON}`)
      .replace('#include <color_fragment>', /* glsl */`
        #include <color_fragment>
        int z = int(vZone + 0.5);
        vec3 kc = uSkin;
        float rough = 0.62;
        if (z == 1) {
          // padrões da camisa calculados na pose de referência (X = lado, Y = altura, Z = frente)
          int pat = int(uPattern + 0.5);
          float m = 0.0;
          vec3 p = vBind;
          if (pat == 1) m = step(0.5, fract(p.x * 7.5 + 0.25));
          else if (pat == 2) m = step(0.5, fract(p.y * 7.0));
          else if (pat == 3) m = step(0.0, p.x);
          else if (pat == 4) m = step(abs(p.x * 0.9 + (p.y - 1.18) * 0.85), 0.07);
          else if (pat == 5) m = step(0.205, abs(p.x));
          else if (pat == 6) m = step(0.86, fract(p.x * 18.0));
          else if (pat == 7) m = mod(floor(p.x * 9.0) + floor(p.y * 9.0), 2.0);
          // gola e barra da manga em cor secundária
          m = max(m, step(1.455, p.y) * step(abs(p.x), 0.1));
          float armT = abs(p.x);
          m = max(m, step(0.268, armT) * step(armT, 0.285) * step(1.2, p.y));
          kc = mix(uShirt, uShirt2, m);
          rough = 0.82;
        } else if (z == 2) {
          kc = mix(uShorts, uShirt2, step(0.098, abs(abs(vBind.x) - 0.0)) * step(abs(vBind.x), 0.11) * 0.0);
          // faixa lateral do calção
          float side = step(0.15, abs(vBind.x)) * step(0.7, vBind.y) * step(abs(vBind.z), 0.02);
          kc = mix(uShorts, uShirt2, side);
          rough = 0.8;
        } else if (z == 3) {
          kc = mix(uSocks, uSocks2, step(0.40, vBind.y) * step(vBind.y, 0.44));
          rough = 0.9;
        } else if (z == 4) {
          kc = mix(uBoots, uBoots2, step(0.5, fract(vBind.z * 14.0 + vBind.y * 9.0)) * step(0.06, vBind.y) * 0.85);
          rough = 0.35;
        } else if (z == 5) { kc = uHair; rough = 0.9; }
        else if (z == 6) { kc = vec3(0.03); rough = 0.2; }
        else if (z == 7) { kc = uHands; }
        else if (z == 8) { kc = uBoots2; rough = 0.5; }
        else if (z == 9) { kc = uSleeve; }
        else if (z == 10) { kc = vec3(0.92); rough = 0.3; }
        diffuseColor.rgb = kc;
      `);
    if (sh.fragmentShader.includes('#include <roughnessmap_fragment>')) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = rough;');
    }
  };
  mat.customProgramCacheKey = () => 'kit-' + quality;
  return mat;
}

export function setKitColors(mat, look) {
  const u = mat.userData.uniforms;
  u.uSkin.value.set(look.skin);
  u.uShirt.value.set(look.shirt);
  u.uShirt2.value.set(look.shirt2);
  u.uShorts.value.set(look.shorts);
  u.uSocks.value.set(look.socks);
  u.uSocks2.value.set(look.socks2 || look.shirt2);
  u.uBoots.value.set(look.boots || '#111111');
  u.uBoots2.value.set(look.boots2 || '#e8ff3a');
  u.uHair.value.set(look.hair);
  u.uHands.value.set(look.gloves || look.skin);
  u.uSleeve.value.set(look.longSleeve ? look.shirt : look.skin);
  u.uPattern.value = look.pattern || 0;
}

// --- Números das camisas (atlas 10x10 desenhado em canvas) -------------------
let numberAtlas = null;
function getNumberAtlas() {
  if (numberAtlas) return numberAtlas;
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let n = 0; n < 100; n++) {
    const x = (n % 10) * 102.4 + 51.2, y = Math.floor(n / 10) * 102.4 + 54;
    g.font = '800 italic 78px "Barlow Condensed", Arial Narrow, sans-serif';
    g.lineWidth = 7;
    g.strokeStyle = 'rgba(0,0,0,0.55)';
    g.strokeText(String(n), x, y);
    g.fillStyle = '#fff';
    g.fillText(String(n), x, y);
  }
  numberAtlas = new THREE.CanvasTexture(c);
  numberAtlas.colorSpace = THREE.SRGBColorSpace;
  numberAtlas.anisotropy = 4;
  return numberAtlas;
}

function numberPlane(num, color, w, h) {
  const geo = new THREE.PlaneGeometry(w, h);
  const u0 = (num % 10) / 10, v0 = 1 - (Math.floor(num / 10) + 1) / 10;
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * 0.1, v0 + uv.getY(i) * 0.1);
  const mat = new THREE.MeshBasicMaterial({ map: getNumberAtlas(), color, transparent: true, alphaTest: 0.35, depthWrite: false });
  return new THREE.Mesh(geo, mat);
}

/**
 * Instância de jogador: Object3D com malha skinnada, material, número e animação.
 */
export class PlayerAvatar {
  constructor(look, opts = {}) {
    if (!asset) throw new Error('player asset not loaded');
    this.root = new THREE.Group();
    this.model = SkeletonUtils.clone(asset.root);
    this.root.add(this.model);
    this.material = createKitMaterial(look, opts.quality || 'high');
    this.mesh = null;
    this.bones = {};
    // nível de detalhe: malha leve (LOD) na qualidade baixa
    const wantLow = (opts.quality || 'high') === 'low';
    const drop = [];
    this.model.traverse((o) => { if (o.isSkinnedMesh && (o.name.includes('Low') !== wantLow)) drop.push(o); });
    if (drop.length < 2) drop.forEach((o) => o.removeFromParent());
    this.model.traverse((o) => {
      if (o.isSkinnedMesh) {
        this.mesh = o;
        o.material = this.material;
        o.castShadow = !!opts.shadows;
        o.receiveShadow = false;
        o.frustumCulled = true;
      }
      if (o.isBone) this.bones[o.name.replace(/[^\w.]/g, '')] = o;
    });
    // nomes vindos do glTF: "thigh.L" vira "thighL" no three.js
    const b = (n) => this.bones[n] || this.bones[n.replace('.', '')];
    this.bone = b;
    this.setHair(look.hairStyle ?? 0);
    this.setBuild(look.build ?? 0);
    const s = look.height ? look.height / 1.8 : 1;
    this.root.scale.setScalar(s);
    // números (costas e frente)
    const chest = b('chest');
    if (chest && look.number != null) {
      const back = numberPlane(look.number, look.numberColor || '#ffffff', 0.26, 0.26);
      back.position.set(0, 0.06, -0.118);
      back.rotation.y = Math.PI;
      chest.add(back);
      const front = numberPlane(look.number, look.numberColor || '#ffffff', 0.085, 0.085);
      front.position.set(0.06, 0.07, 0.128);
      chest.add(front);
      this.numberMeshes = [back, front];
    }
    this.mixer = new THREE.AnimationMixer(this.model);
    this.actions = {};
    this.locoNames = ['idle', 'walk', 'jog', 'sprint', 'dribble', 'jockey', 'gk_ready'];
    for (const n of this.locoNames) {
      const a = this.action(n);
      a.play();
      a.setEffectiveWeight(n === 'idle' ? 1 : 0);
    }
    this.loco = { idle: 1 };
    this.oneShot = null;
    this.oneShotW = 0;
    this.lookYaw = 0;
  }

  action(name) {
    if (!this.actions[name]) {
      const clip = asset.clips[name];
      if (!clip) return null;
      const a = this.mixer.clipAction(clip);
      this.actions[name] = a;
    }
    return this.actions[name];
  }

  setHair(style) {
    for (let i = 0; i < HAIR_STYLES.length - 1; i++) {
      const bone = this.bone('hair_' + HAIR_STYLES[i]);
      if (bone) bone.scale.setScalar(i === style ? 1 : 0.0001);
    }
  }

  setBuild(build) {
    // build: -1 (franzino) .. +1 (forte)
    const w = 1 + build * 0.07;
    for (const n of ['chest', 'spine', 'upperarm.L', 'upperarm.R', 'thigh.L', 'thigh.R']) {
      const bn = this.bone(n);
      if (bn) bn.scale.set(w, 1, w);
    }
  }

  setLook(look) {
    setKitColors(this.material, look);
    this.setHair(look.hairStyle ?? 0);
    if (this.numberMeshes && look.number != null) {
      for (const m of this.numberMeshes) {
        const n = look.number;
        const uv = m.geometry.getAttribute('uv');
        const u0 = (n % 10) / 10, v0 = 1 - (Math.floor(n / 10) + 1) / 10;
        const base = [[0, 1], [1, 1], [0, 0], [1, 0]];
        for (let i = 0; i < 4; i++) uv.setXY(i, u0 + base[i][0] * 0.1, v0 + base[i][1] * 0.1);
        uv.needsUpdate = true;
        m.material.color.set(look.numberColor || '#ffffff');
      }
    }
  }

  /** Locomoção: pesos alvo por estado (ex.: {jog: 1}) e velocidade p/ sincronizar passadas. */
  setLocomotion(weights, speed = 0) {
    this.loco = weights;
    const ts = this.actions;
    if (ts.walk) ts.walk.timeScale = THREE.MathUtils.clamp(speed / 1.6, 0.6, 1.6);
    if (ts.jog) ts.jog.timeScale = THREE.MathUtils.clamp(speed / 5.0, 0.6, 1.4);
    if (ts.dribble) ts.dribble.timeScale = THREE.MathUtils.clamp(speed / 4.6, 0.6, 1.5);
    if (ts.sprint) ts.sprint.timeScale = THREE.MathUtils.clamp(speed / 8.2, 0.75, 1.3);
    if (ts.jockey) ts.jockey.timeScale = THREE.MathUtils.clamp(0.6 + speed / 3, 0.5, 1.5);
  }

  /** Animação única (chute, carrinho...). dur opcional força a duração. */
  play(name, { dur = null, fade = 0.08, loop = false, speed = 1 } = {}) {
    const a = this.action(name);
    if (!a) return 0;
    if (this.oneShot && this.oneShot !== a) this.oneShot.stop();
    a.reset();
    a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    a.clampWhenFinished = true;
    const d = a.getClip().duration;
    a.timeScale = dur ? d / dur : speed;
    a.play();
    this.oneShot = a;
    this.oneShotLoop = loop;
    this.oneShotFade = fade;
    this.oneShotEnd = loop ? Infinity : (dur || d / speed);
    this.oneShotT = 0;
    return dur || d / speed;
  }

  stopOneShot() {
    if (this.oneShot) this.oneShotEnd = Math.min(this.oneShotEnd, this.oneShotT);
  }

  get busy() { return !!this.oneShot && this.oneShotT < this.oneShotEnd; }

  update(dt) {
    // peso da animação única: entra rápido, sai suave
    if (this.oneShot) {
      this.oneShotT += dt;
      const fadeOut = 0.16;
      if (this.oneShotT < this.oneShotEnd) {
        this.oneShotW = Math.min(1, this.oneShotW + dt / this.oneShotFade);
      } else {
        this.oneShotW = Math.max(0, this.oneShotW - dt / fadeOut);
        if (this.oneShotW <= 0) { this.oneShot.stop(); this.oneShot = null; }
      }
      if (this.oneShot) this.oneShot.setEffectiveWeight(this.oneShotW);
    }
    const rest = 1 - (this.oneShot ? this.oneShotW : 0);
    let total = 0;
    for (const n of this.locoNames) total += this.loco[n] || 0;
    total = total || 1;
    for (const n of this.locoNames) {
      const a = this.actions[n];
      const target = ((this.loco[n] || 0) / total) * rest;
      const cur = a.getEffectiveWeight();
      a.setEffectiveWeight(cur + (target - cur) * Math.min(1, dt * 10));
    }
    this.mixer.update(dt);
    // cabeça acompanha a bola (pós-processamento procedural)
    if (this.lookYaw && !this.oneShot) {
      const h = this.bone('head');
      if (h) h.rotateOnAxis(new THREE.Vector3(0, 1, 0), this.lookYaw * 0.6);
    }
  }

  dispose() {
    this.mixer.stopAllAction();
    this.material.dispose();
    if (this.numberMeshes) for (const m of this.numberMeshes) { m.geometry.dispose(); m.material.dispose(); }
  }
}
