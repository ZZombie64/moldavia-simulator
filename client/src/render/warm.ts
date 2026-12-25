import * as THREE from 'three';
import { clayMaterial } from './clay';

// Gli shader si preparano tutti prima del menu. Three.js li compila la prima volta che servono, e il fotogramma si
// ferma ad aspettarli: entrando in banca, al primo sparo, al primo sbuffo di fumo. Quelli di chi è già nella scena si
// trovano da soli, anche se è nascosto; qui sotto c'è un campione di quelli che nascono a partita cominciata.

/** i campioni restano vivi: buttandone il materiale, Three.js butterebbe anche lo shader */
const samples = new THREE.Group();

function fill() {
  const plain = new THREE.PlaneGeometry();
  const tinted = plain.clone();
  // i colori in quattro byte di world/batch.ts
  tinted.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(16), 4, true));
  // quelli dei personaggi, tre numeri per punto
  const skin = plain.clone();
  skin.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3));
  // i coni non hanno le direzioni
  const bare = plain.clone().deleteAttribute('normal');
  const twoSided = () => {
    const m = clayMaterial({ vertexColors: true });
    m.side = THREE.DoubleSide;
    return m;
  };
  const glass = { transparent: true, depthWrite: false };
  samples.add(
    // luccichii, corde, corrieri
    new THREE.Mesh(plain, clayMaterial()),
    new THREE.Mesh(tinted, clayMaterial({ vertexColors: true })),
    new THREE.Mesh(tinted, clayMaterial({ vertexColors: true, opacity: 0.5 })),
    // le mani di chi gioca e i pupazzi (assets/pupazzo.ts)
    new THREE.Mesh(skin, twoSided()),
    new THREE.SkinnedMesh(skin, twoSided()),
    // schegge, bossoli, fori e sangue (combat/gunfx.ts)
    new THREE.InstancedMesh(tinted, clayMaterial({ vertexColors: true }), 1),
    // la banca: raggi, coni delle telecamere, il buio dietro le finestre
    new THREE.Mesh(plain, new THREE.MeshBasicMaterial(glass)),
    new THREE.Mesh(
      bare,
      new THREE.MeshBasicMaterial({ ...glass, side: THREE.DoubleSide, forceSinglePass: true }),
    ),
    new THREE.Mesh(plain, new THREE.MeshBasicMaterial({ side: THREE.BackSide })),
    // le luci dei blocchi, nella fuga
    new THREE.Mesh(plain, new THREE.MeshBasicMaterial()),
  );
}

/** oltre, si comincia lo stesso (ms): gli shader che mancano si compilano quando servono, come una volta */
const PATIENCE = 8000;

/** compila tutto insieme e aspetta che sia pronto, senza fermare la pagina */
export async function warmShaders(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
) {
  if (!samples.children.length) fill();
  scene.add(samples);
  const ready = renderer.compileAsync(scene, camera);
  scene.remove(samples);
  const done = await Promise.race([
    ready.then(() => true).catch(() => false),
    new Promise<boolean>((r) => setTimeout(() => r(false), PATIENCE)),
  ]);
  if (!done) return;
  // la prima volta che uno shader si usa, Three.js chiede com'è andata e la pagina aspetta la scheda video: si fa qui
  for (const p of renderer.info.programs ?? []) p.getUniforms();
}
