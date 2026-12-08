"use client";

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { PuffMesh } from "@/lib/inflate";

export type InflateMaterial = "fabric" | "vinyl" | "clay" | "chrome";
export type InflateMotion = "spin" | "swing" | "still";

export type InflateLook = {
  material: InflateMaterial;
  color: string;
  bg: string;
  transparent: boolean;
  motion: InflateMotion;
  speed: number;
  wobble: number;
  tilt: number;
  shadow: boolean;
  light: number;
};

function twillTexture() {
  const s = 128;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = "#b8b8b8";
  ctx.lineWidth = 2;
  for (let i = -s; i < s * 2; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + s, s);
    ctx.stroke();
  }
  ctx.strokeStyle = "#5a5a5a";
  ctx.lineWidth = 1;
  for (let i = -s; i < s * 2; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i + 3, 0);
    ctx.lineTo(i + 3 + s, s);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 10);
  return t;
}

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(5,5,26,0.42)");
  g.addColorStop(0.5, "rgba(5,5,26,0.12)");
  g.addColorStop(1, "rgba(5,5,26,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

type Target = { renderer: THREE.WebGLRenderer; env: THREE.Texture };

export class InflateEngine {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  group = new THREE.Group();
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  key = new THREE.DirectionalLight(0xffffff, 1.6);
  private bump = twillTexture();
  private targets = new Map<THREE.WebGLRenderer, Target>();
  look: InflateLook | null = null;

  constructor() {
    this.camera.position.set(0, 0.15, 6.2);
    this.camera.lookAt(0, 0, 0);
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial());
    this.group.add(this.mesh);
    this.scene.add(this.group);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = -1.25;
    this.scene.add(this.shadow);
    this.key.position.set(3, 4, 5);
    this.scene.add(this.key);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  }

  attach(renderer: THREE.WebGLRenderer) {
    if (this.targets.has(renderer)) return;
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.targets.set(renderer, { renderer, env });
  }

  setMesh(m: PuffMesh) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(m.positions, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(m.uvs, 2));
    g.setIndex(new THREE.BufferAttribute(m.indices, 1));
    g.computeVertexNormals();
    g.computeBoundingBox();
    const old = this.mesh.geometry;
    this.mesh.geometry = g;
    old.dispose();
  }

  setLook(l: InflateLook) {
    this.look = l;
    const old = this.mesh.material;
    const color = new THREE.Color(l.color);
    const m = new THREE.MeshPhysicalMaterial({ color });
    if (l.material === "fabric") {
      Object.assign(m, { roughness: 0.88, metalness: 0, sheen: 0.7, sheenRoughness: 0.5, bumpMap: this.bump, bumpScale: 1.2 });
      m.sheenColor = color.clone().lerp(new THREE.Color("#ffffff"), 0.3);
    } else if (l.material === "vinyl") {
      Object.assign(m, { roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
    } else if (l.material === "clay") {
      Object.assign(m, { roughness: 1, metalness: 0 });
    } else {
      Object.assign(m, { roughness: 0.12, metalness: 1 });
    }
    m.envMapIntensity = l.material === "chrome" ? 1.2 : 0.9;
    this.mesh.material = m;
    old.dispose();
    this.key.intensity = 0.4 + (l.light / 100) * 2.2;
    this.shadow.visible = l.shadow;
  }

  pose(t: number) {
    const l = this.look;
    if (!l) return;
    const sp = l.speed / 100;
    const tilt = (l.tilt / 100) * 0.5;
    this.group.rotation.x = -tilt * 0.6;
    if (l.motion === "spin") this.group.rotation.y = t * sp * 0.9;
    else if (l.motion === "swing") this.group.rotation.y = Math.sin(t * sp * 1.3) * 0.7;
    else this.group.rotation.y = -0.35;
    const w = (l.wobble / 100) * 0.06;
    const s = 1 + Math.sin(t * sp * 2.4) * w;
    this.group.scale.set(1 / Math.sqrt(s), 1 / Math.sqrt(s), s);
    this.group.position.y = Math.sin(t * sp * 1.2) * w * 2;
    this.shadow.scale.setScalar(1 - Math.sin(t * sp * 1.2) * w * 2);
  }

  render(renderer: THREE.WebGLRenderer, w: number, h: number, t: number) {
    this.attach(renderer);
    const target = this.targets.get(renderer)!;
    const l = this.look;
    this.scene.environment = target.env;
    this.scene.background = l && !l.transparent ? new THREE.Color(l.bg) : null;
    renderer.setClearColor(0x000000, 0);
    this.camera.aspect = w / h;
    // keep the object framed on tall or wide canvases
    this.camera.position.z = 6.2 * Math.max(1, 1 / Math.max(0.3, w / h));
    this.camera.updateProjectionMatrix();
    this.pose(t);
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.targets.forEach((tg) => tg.env.dispose());
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.bump.dispose();
  }
}
