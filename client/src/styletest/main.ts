import * as THREE from 'three';
import { buildScene } from './scene';
import { clayMaker, setupClayLights } from './clay';
import { tickClay } from '../render/clay';
import { cartonMaker } from './carton';
import { bakeDirty, dirtyMaker } from './dirty';
import { createVhs } from '../render/vhs';

THREE.ColorManagement.enabled = false;

const STYLES = {
  clay: '1 · PLASTILINA',
  carton: '2 · CARTONE E COLLAGE',
  dirty: '3 · LUCE DIPINTA SUI VERTICI',
} as const;
type Style = keyof typeof STYLES;

const params = new URLSearchParams(location.search);
const style: Style =
  (params.get('style') as Style) in STYLES ? (params.get('style') as Style) : 'clay';
document.getElementById('label')!.textContent = STYLES[style];

const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setPixelRatio(1);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07080c);
const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 50);
const camBase = new THREE.Vector3(1.0, 1.4, 3.05);
const lookAt = new THREE.Vector3(-1.1, 0.45, 0.6);

const maker = style === 'clay' ? clayMaker : style === 'carton' ? cartonMaker : dirtyMaker;
const world = buildScene(maker);
if (style === 'dirty') bakeDirty(world);
if (style === 'clay') setupClayLights();
scene.add(world);

const vhs = createVhs(renderer);
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  vhs.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

addEventListener('keydown', (e) => {
  const next = (['clay', 'carton', 'dirty'] as Style[])[Number(e.key) - 1];
  if (next) location.search = `?style=${next}`;
});

// sovrimpressione della videocamera
const clock = document.getElementById('clock')!;
const start = new Date(1996, 10, 14, 2, 37, 12).getTime();
const two = (n: number) => String(n).padStart(2, '0');

renderer.setAnimationLoop((ms) => {
  const t = ms / 1000;
  tickClay(t);
  // camera a mano
  camera.position.set(
    camBase.x + Math.sin(t * 0.7) * 0.02 + Math.sin(t * 2.3) * 0.006,
    camBase.y + Math.sin(t * 1.1) * 0.015,
    camBase.z,
  );
  camera.lookAt(lookAt.x + Math.sin(t * 0.5) * 0.03, lookAt.y + Math.sin(t * 0.9) * 0.02, lookAt.z);
  vhs.render(scene, camera, t);
  const d = new Date(start + ms);
  clock.innerHTML = `NOI 14 1996<br>${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
});
