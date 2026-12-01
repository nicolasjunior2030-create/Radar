// Bola 3D com textura procedural e rotação física.
import * as THREE from 'three';
import { BALL_R } from '../game/constants.js';
import { ballTexture, radialTexture } from './textures.js';

export const BALL_DESIGNS = ['Elite Pro 27', 'Clássica', 'Noite Laranja'];

export class BallModel {
  constructor(design = 0, quality = 'high') {
    this.tex = ballTexture(design);
    const Mat = quality === 'low' ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
    this.mat = new Mat(Mat === THREE.MeshStandardMaterial ? { map: this.tex, roughness: 0.45, metalness: 0 } : { map: this.tex });
    this.geo = new THREE.SphereGeometry(BALL_R, quality === 'low' ? 16 : 24, quality === 'low' ? 12 : 16);
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.castShadow = quality === 'high';
    this.shadowTex = radialTexture('rgba(0,0,0,0.6)', 'rgba(0,0,0,0)');
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5),
      new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.renderOrder = 1;
    this.group = new THREE.Group();
    this.group.add(this.mesh, this.shadow);
    this._axis = new THREE.Vector3();
    this._q = new THREE.Quaternion();
  }

  /** pos/vel em metros (Vector3). Gira a bola de acordo com o deslocamento. */
  sync(pos, vel, dt, spin = 0) {
    this.mesh.position.copy(pos);
    const sp = Math.hypot(vel.x, vel.z);
    if (sp > 0.05) {
      this._axis.set(vel.z, 0, -vel.x).normalize();
      this._q.setFromAxisAngle(this._axis, (sp * dt) / BALL_R);
      this.mesh.quaternion.premultiply(this._q);
    }
    if (spin) {
      this._q.setFromAxisAngle(this._axis.set(0, 1, 0), spin * dt);
      this.mesh.quaternion.premultiply(this._q);
    }
    this.shadow.position.set(pos.x, 0.015, pos.z);
    const h = Math.max(0, pos.y - BALL_R);
    const s = 1 + h * 0.25;
    this.shadow.scale.setScalar(s);
    this.shadow.material.opacity = Math.max(0.15, 1 - h * 0.12);
  }

  setDesign(design) {
    this.tex.dispose();
    this.tex = ballTexture(design);
    this.mat.map = this.tex;
    this.mat.needsUpdate = true;
  }

  dispose() {
    this.tex.dispose(); this.mat.dispose(); this.geo.dispose();
    this.shadowTex.dispose(); this.shadow.geometry.dispose(); this.shadow.material.dispose();
  }
}
