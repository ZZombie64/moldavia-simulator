import * as THREE from 'three';
import { HAZE, clayShared } from './clay';
import { createHorizonTower } from './horizonTower';

// L'orizzonte: oltre la scarpata, gli altri quartieri, le colline e la torre della TV. È una fascia dipinta in
// plastilina (generata a parte, `public/orizzonte-giorno.png` e `-notte.png`: tre giri della stessa veduta, la torre
// in uno solo)
// su un anello che segue la videocamera come il cielo, così non ci si arriva mai e la vista (260 m) non lo taglia.
// È l'unica cosa visibile senza clayMaterial, perché è un fondale e non un modello; però prende la luce e la
// nebbia della plastilina (clayShared): di giorno cambia con l'ora come il resto, e verso sera lascia il posto alla
// veduta di notte, con le finestre e i lampioni accesi.

/** raggio dell'anello: dentro il far della videocamera (260 m) */
export const RADIUS = 230;
/** l'immagine è 4096 × 375: l'altezza segue, così le proporzioni restano quelle dipinte */
export const HEIGHT = ((2 * Math.PI * RADIUS) / 4096) * 375;
/** il bordo basso (il campo giallo) sta sotto la scarpata: si vede solo da sopra il terreno in su */
export const BASE = -10;

export const vertex = /* glsl */ `
varying vec2 vUv; varying vec3 vDir;
void main() {
  vUv = uv;
  vDir = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const fragment = /* glsl */ `
${HAZE}
uniform sampler2D uDay, uDark;
uniform vec3 uAmbient, uMoonCol;
uniform float uNight;
varying vec2 vUv; varying vec3 vDir;
void main() {
  // da dentro l'anello la veduta si legge al contrario: si gira
  vec2 uv = vec2(1.0 - vUv.x, vUv.y);
  vec4 d = texture2D(uDay, uv);
  vec4 n = texture2D(uDark, uv);
  // al tramonto è ancora quella di giorno; quando si fa buio si accendono le finestre
  float k = smoothstep(0.35, 0.9, uNight);
  if (mix(d.a, n.a, k) < 0.5) discard;
  vec3 fog = haze(normalize(vDir));
  // di giorno: la luce della plastilina e la foschia della lontananza, che sale verso sera
  vec3 day = d.rgb * clamp(uAmbient * 1.15 + uMoonCol * 0.55, 0.0, 1.2);
  day = mix(day, fog, 0.25 + 0.6 * uNight);
  // di notte la veduta ha già le sue luci: solo un velo di foschia
  vec3 dark = mix(n.rgb, fog, 0.25);
  gl_FragColor = vec4(mix(day, dark, k), 1.0);
}`;

export function createHorizon(scene: THREE.Scene) {
  const load = (url: string) => {
    const t = new THREE.TextureLoader().load(url);
    t.wrapS = THREE.RepeatWrapping;
    // pixel netti da vicino, come la PSX; da lontano le mipmap evitano lo sfarfallio
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestMipmapLinearFilter;
    return t;
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    side: THREE.BackSide,
    uniforms: {
      uDay: { value: load('/orizzonte-giorno.png') },
      uDark: { value: load('/orizzonte-notte.png') },
      // gli stessi oggetti della plastilina: si aggiornano insieme (render/sky.ts)
      uAmbient: clayShared.uAmbient,
      uMoonCol: clayShared.uMoonCol,
      uFogColor: clayShared.uFogColor,
      uGlow: clayShared.uGlow,
      uMoonDir: clayShared.uMoonDir,
      uNight: clayShared.uNight,
    },
  });
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(RADIUS, RADIUS, HEIGHT, 96, 1, true),
    material,
  );
  mesh.frustumCulled = false;
  mesh.userData.backdrop = true;
  // prima di ogni disegno si mette attorno a chi guarda (vale anche per gli specchi)
  mesh.onBeforeRender = (_r, _s, camera) => {
    const m = camera.matrixWorld.elements;
    mesh.position.set(m[12]!, BASE + HEIGHT / 2, m[14]!);
    mesh.updateMatrixWorld();
  };
  scene.add(mesh);
  // la torre rotonda, dietro la collina (render/horizonTower.ts)
  createHorizonTower(scene, material);
  return mesh;
}
