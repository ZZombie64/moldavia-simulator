import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { clayDecal, clayMaterial, clayShared, tickClay } from '../render/clay';
import { updateLights, type PointLight } from '../render/lights';
import { createVhs } from '../render/vhs';
import { StaticBatch } from '../world/batch';
import type { BuildContext } from '../world/context';
import type { Physics } from '../world/physics';
import { loadModels } from './blender';
import { loadPupazzo, pupazzoArm, pupazzoMesh, type PupazzoOpts } from './pupazzo';
import { assetMesh, ASSETS, buildKit, stampAsset, type Category } from './index';

// Galleria di sviluppo: tutti gli asset della libreria, ogni variante, in file per categoria.
// http://localhost:5173/assets.html

THREE.ColorManagement.enabled = false;

const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setPixelRatio(1);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0.55, 0.68, 0.82);
const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 400);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

const vhs = createVhs(renderer);
let vhsOn = false;

// luce di un pomeriggio d'estate
clayShared.uNight.value = 0;
clayShared.uAmbient.value.set(0.42, 0.42, 0.46);
clayShared.uMoonCol.value.set(0.95, 0.88, 0.75);
clayShared.uMoonDir.value.set(0.5, 0.8, 0.35).normalize();
clayShared.uFogColor.value.set(0.55, 0.68, 0.82);
clayShared.uFogNear.value = 300;
clayShared.uFogFar.value = 400;

const lights: PointLight[] = [];
const ctx: BuildContext = {
  clay: new StaticBatch(),
  glow: new StaticBatch(),
  decal: new StaticBatch(),
  phys: { box: () => undefined, still: () => undefined } as unknown as Physics,
  lights,
  heightAt: () => 0,
};

const ORDER: Category[] = [
  'soggiorno',
  'cucina',
  'camera',
  'bagno',
  'ingresso',
  'palazzo',
  'garage',
  'cortile',
  'mercato',
  'strada',
  'veicoli',
  'persone',
  'bottino',
];
const GAP = 1.0;
const labels: {
  el: HTMLDivElement;
  pos: THREE.Vector3;
  cat: Category;
  center: THREE.Vector3;
  r: number;
}[] = [];
const rowZ = new Map<Category, number>();
let z = 0;
await loadModels();

for (const cat of ORDER) {
  const list = ASSETS.filter((a) => a.cat === cat).flatMap((a) =>
    (a.variants ?? ['']).map((variant) => ({ a, variant })),
  );
  let x = 0;
  let depth = 0;
  const row: {
    id: string;
    variant: string;
    name: string;
    face: boolean;
    min: THREE.Vector3;
    max: THREE.Vector3;
  }[] = [];
  for (const { a, variant } of list) {
    // ingombro dai pezzi (con le varianti a caso fissate)
    const k = buildKit(a.id, { variant: variant || undefined });
    const min = new THREE.Vector3(Infinity, Infinity, Infinity);
    const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
    for (const p of k.parts) {
      if (p.layer === 'hidden') continue;
      const r =
        p.shape === 'box'
          ? p.size.map((s) => s / 2)
          : [p.size[0], p.size[1] / (p.shape === 'sphere' ? 1 : 2), p.size[2]];
      // girato: la sfera che lo contiene; dritto: le sue misure (un pezzo lungo non alza tutto)
      const e = p.rot?.some((v) => v) ? Math.hypot(...r) : 0;
      const [ex, ey, ez] = e ? [e, e, e] : r;
      min.min(new THREE.Vector3(p.pos[0] - ex!, p.pos[1] - ey!, p.pos[2] - ez!));
      max.max(new THREE.Vector3(p.pos[0] + ex!, p.pos[1] + ey!, p.pos[2] + ez!));
    }
    row.push({
      id: a.id,
      variant,
      name: a.name + (variant && a.variants!.length > 1 ? ` · ${variant}` : ''),
      face: a.front === '-z',
      min,
      max,
    });
    depth = Math.max(depth, a.front === '-z' ? max.z - min.z : max.x - min.x);
  }
  for (const it of row) {
    // davanti verso la camera (+z del mondo): yaw -90° per i mobili (+x), 180° per persone e animali (-z)
    const w = it.face ? it.max.x - it.min.x : it.max.z - it.min.z;
    const px = it.face ? x + it.max.x : x - it.min.z;
    const mid = it.face ? -(it.min.x + it.max.x) / 2 : (it.min.z + it.max.z) / 2;
    const lift = it.min.y < -0.25 ? -it.min.y : 0; // le lampade da soffitto partono dal soffitto
    stampAsset(ctx, it.id, px, lift, z, it.face ? Math.PI : -Math.PI / 2, {
      variant: it.variant || undefined,
    });
    const el = document.createElement('div');
    el.className = 'label';
    el.textContent = it.name;
    el.title = it.id;
    document.body.appendChild(el);
    const h = Math.max(it.max.y + lift, 0.4);
    const center = new THREE.Vector3(px + mid, h / 2, z);
    labels.push({
      el,
      pos: new THREE.Vector3(center.x, Math.min(h, 3.5) + 0.25, z),
      cat,
      center,
      r: Math.max(w, h),
    });
    el.onclick = () => focus(center, Math.max(w, h, 1));
    x += w + GAP;
  }
  // pedana della categoria, col nome
  ctx.clay.box(x / 2 - GAP / 2, -0.05, z, x + 1, 0.1, depth + 1.5, [0.5, 0.48, 0.44]);
  rowZ.set(cat, z);
  z -= depth + 8;
}

// il pupazzo della banda è fatto in Blender e ha le ossa: non si cuoce, sta davanti alla fila delle persone
await loadPupazzo();
(['intero', 'senza-testa', 'seduto'] as const).forEach((variant: PupazzoOpts['variant'], i) => {
  const { group } = pupazzoMesh({ colors: { tuta: [0.13, 0.2, 0.52] }, n: i, variant });
  const center = new THREE.Vector3(1 + i * 1.5, 0.9, rowZ.get('persone')! + 3);
  group.position.set(center.x, 0, center.z);
  group.rotation.y = Math.PI;
  scene.add(group);
  const el = document.createElement('div');
  el.className = 'label';
  el.textContent = `Pupazzo della banda · ${variant}`;
  document.body.appendChild(el);
  labels.push({ el, pos: center.clone().setY(2.2), cat: 'persone', center, r: 2 });
});

const sceneGroup = new THREE.Group();
sceneGroup.add(ctx.clay.build(clayMaterial({ vertexColors: true, amp: 0.01, freq: 4 })));
sceneGroup.add(ctx.glow.build(clayMaterial({ vertexColors: true, unlit: true, amp: 0, freq: 1 })));
sceneGroup.add(ctx.decal.build(clayDecal({ vertexColors: true, amp: 0.01, freq: 4 })));
scene.add(sceneGroup);

function focus(c: THREE.Vector3, r: number) {
  controls.target.copy(c);
  camera.position.set(c.x + r * 0.6, c.y + r * 0.7, c.z + r * 1.6 + 1);
}

// barra delle categorie
const bar = document.getElementById('cats')!;
for (const cat of ORDER) {
  const b = document.createElement('button');
  const n = labels.filter((l) => l.cat === cat).length;
  b.textContent = `${cat} (${n})`;
  b.onclick = () => {
    const ls = labels.filter((l) => l.cat === cat);
    const a = ls[0]!.center,
      bb = ls[ls.length - 1]!.center;
    const mid = a.clone().add(bb).multiplyScalar(0.5);
    controls.target.copy(mid);
    const span = Math.max(bb.x - a.x, 4);
    camera.position.set(mid.x, 1.5 + span * 0.12, rowZ.get(cat)! + span * 0.32 + 2.5);
  };
  bar.appendChild(b);
}
const vb = document.createElement('button');
vb.textContent = 'VHS';
vb.onclick = () => {
  vhsOn = !vhsOn;
  vb.classList.toggle('on', vhsOn);
};
bar.appendChild(vb);
document.getElementById('count')!.textContent =
  `${ASSETS.length} asset, ${labels.length} con le varianti`;
(bar.firstChild as HTMLButtonElement).click();

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  vhs.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

const v = new THREE.Vector3();
const t0 = performance.now();
renderer.setAnimationLoop(() => {
  const t = (performance.now() - t0) / 1000;
  controls.update();
  tickClay(t);
  updateLights(lights, camera.position);
  if (vhsOn) vhs.render(scene, camera, t);
  else renderer.render(scene, camera);
  for (const l of labels) {
    v.copy(l.pos).project(camera);
    const d = camera.position.distanceTo(l.pos);
    const show = v.z < 1 && d < 25;
    l.el.style.display = show ? 'block' : 'none';
    if (show)
      l.el.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`;
  }
});

Object.assign(window, {
  __gallery: {
    scene,
    camera,
    controls,
    labels,
    focus,
    /** per i test: un asset mobile da guardare da solo, da dentro e da fuori */
    assetMesh,
    pupazzoMesh,
    pupazzoArm,
    /** per i test: un fotogramma subito (la scheda in background non anima) */
    render: () => {
      controls.update();
      if (vhsOn) vhs.render(scene, camera, 0);
      else renderer.render(scene, camera);
    },
  },
});
