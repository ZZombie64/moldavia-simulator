import * as THREE from 'three';
import { settings } from '../base/settings';
import { HAZE, clayShared } from './clay';
import { SNOISE } from './noise';

// Ora del giorno → luce della plastilina: ambiente, sole o luna, nebbia e cielo, quanto brillano
// finestre e lampioni. Solo uniform dei materiali plastilina (niente luci di Three.js).

type C = [number, number, number];

/**
 * chiavi della giornata: ora, ambiente, sole/luna, nebbia e cielo basso, notte (0 giorno pieno, 1 notte fonda), cielo in
 * alto, chiarore attorno al sole
 */
const KEYS: { h: number; amb: C; sun: C; fog: C; night: number; zen: C; glow: C }[] = [
  {
    h: 0,
    amb: [0.11, 0.11, 0.15],
    sun: [0.24, 0.27, 0.4],
    fog: [0.035, 0.045, 0.085],
    night: 1,
    zen: [0.012, 0.016, 0.045],
    glow: [0.02, 0.026, 0.045],
  },
  {
    h: 5,
    amb: [0.11, 0.11, 0.15],
    sun: [0.24, 0.27, 0.4],
    fog: [0.035, 0.045, 0.085],
    night: 1,
    zen: [0.012, 0.016, 0.045],
    glow: [0.02, 0.026, 0.045],
  },
  {
    h: 6.1,
    amb: [0.3, 0.26, 0.3],
    sun: [0.55, 0.38, 0.32],
    fog: [0.45, 0.32, 0.35],
    night: 0.6,
    zen: [0.2, 0.24, 0.4],
    glow: [0.45, 0.25, 0.1],
  },
  {
    h: 7.5,
    amb: [0.42, 0.42, 0.44],
    sun: [0.95, 0.8, 0.58],
    fog: [0.55, 0.62, 0.72],
    night: 0.1,
    zen: [0.27, 0.41, 0.66],
    glow: [0.25, 0.2, 0.1],
  },
  {
    h: 12,
    amb: [0.48, 0.5, 0.52],
    sun: [1.05, 0.98, 0.8],
    fog: [0.6, 0.7, 0.82],
    night: 0,
    zen: [0.24, 0.44, 0.76],
    glow: [0.1, 0.09, 0.06],
  },
  {
    h: 17.5,
    amb: [0.45, 0.44, 0.44],
    sun: [1.12, 0.86, 0.56],
    fog: [0.62, 0.64, 0.7],
    night: 0,
    zen: [0.29, 0.41, 0.65],
    glow: [0.22, 0.16, 0.07],
  },
  {
    h: 20,
    amb: [0.3, 0.22, 0.25],
    sun: [0.92, 0.5, 0.31],
    fog: [0.6, 0.38, 0.32],
    night: 0.45,
    zen: [0.2, 0.2, 0.38],
    glow: [0.45, 0.2, 0.05],
  },
  {
    h: 21.5,
    amb: [0.16, 0.14, 0.2],
    sun: [0.32, 0.27, 0.42],
    fog: [0.12, 0.1, 0.2],
    night: 0.85,
    zen: [0.045, 0.05, 0.13],
    glow: [0.08, 0.05, 0.07],
  },
  {
    h: 23,
    amb: [0.11, 0.11, 0.15],
    sun: [0.24, 0.27, 0.4],
    fog: [0.035, 0.045, 0.085],
    night: 1,
    zen: [0.012, 0.016, 0.045],
    glow: [0.02, 0.026, 0.045],
  },
  {
    h: 24,
    amb: [0.11, 0.11, 0.15],
    sun: [0.24, 0.27, 0.4],
    fog: [0.035, 0.045, 0.085],
    night: 1,
    zen: [0.012, 0.016, 0.045],
    glow: [0.02, 0.026, 0.045],
  },
];

const lerp3 = (a: C, b: C, t: number) => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * t) as C;

// La cupola: dal colore della foschia a quello dell'alto, il sole o la luna, le stelle, qualche nuvola di plastilina
// che scorre piano. Segue la videocamera e sta dietro a tutto; in basso è uguale alla nebbia (HAZE), così le cose
// lontane ci si perdono dentro.
const dome = /* glsl */ `
${SNOISE}
${HAZE}
uniform vec3 uZenith, uMoonCol; uniform float uNight, uSeed, uDrift, uDisc, uSmoke;
varying vec3 vDir;
float hash(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72)))*43758.55); }
void main(){
  vec3 d = normalize(vDir);
  float up = clamp(d.y, 0.0, 1.0);
  vec3 low = haze(d);
  vec3 col = mix(low, uZenith + uGlow*0.15, pow(up, 0.55));
  // le stelle: una cella ogni tanto, che trema a passo uno
  float dark = smoothstep(0.75, 1.0, uNight);
  vec3 q = d*90.0, cell = floor(q);
  float s = hash(cell);
  float dot1 = 1.0 - smoothstep(0.12, 0.42, length(fract(q) - 0.5));
  col += dark*step(0.985, s)*dot1*smoothstep(0.05, 0.35, up)*vec3(0.75, 0.78, 0.9)
    *(0.55 + 0.45*hash(cell + uSeed));
  // il disco, appena ammaccato come una pallina schiacciata
  float a = dot(d, uMoonDir) + 0.0004*snoise(d*30.0);
  float size = mix(0.9975, 0.9986, uNight);
  float disc = smoothstep(size, size + 0.0005, a)*uDisc;
  vec3 face = mix(vec3(1.0, 0.86, 0.6), vec3(0.86, 0.87, 0.8)*(0.88 + 0.16*snoise(d*70.0)), step(0.7, uNight));
  col = mix(col, face, disc);
  // le nuvole: grumi schiacciati, chiari dalla parte del sole
  vec2 c = d.xz/(d.y + 0.16);
  vec3 at = vec3(c*0.75 + vec2(uDrift, uDrift*0.35), 3.0);
  float puff = snoise(at) + 0.42*snoise(at*2.6) + 0.16*snoise(at*6.0);
  float cloud = smoothstep(0.42, 0.72, puff)*smoothstep(0.03, 0.2, d.y);
  float lit = clamp(0.62 + 0.5*(puff - snoise(at + vec3(uMoonDir.xz*0.25, 0.0))) + 0.2*max(dot(d, uMoonDir), 0.0), 0.35, 1.15);
  vec3 body = (low*0.65 + uMoonCol*0.55 + uGlow*0.5)*lit;
  col = mix(col, body, cloud*mix(0.85, 0.5, uNight));
  gl_FragColor = vec4(mix(col, uFogColor, uSmoke), 1.0);
}`;

function createDome(scene: THREE.Scene) {
  const uniforms = {
    uZenith: { value: new THREE.Vector3() },
    uDrift: { value: 0 },
    uDisc: { value: 1 },
    uSmoke: { value: 0 },
    uFogColor: clayShared.uFogColor,
    uGlow: clayShared.uGlow,
    uMoonDir: clayShared.uMoonDir,
    uMoonCol: clayShared.uMoonCol,
    uNight: clayShared.uNight,
    uSeed: clayShared.uSeed,
  };
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(200, 24, 16),
    new THREE.ShaderMaterial({
      vertexShader: `varying vec3 vDir;
void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
      fragmentShader: dome,
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  mesh.userData.backdrop = true;
  mesh.onBeforeRender = (_r, _s, camera) => {
    const m = camera.matrixWorld.elements;
    mesh.position.set(m[12]!, m[13]!, m[14]!);
    mesh.updateMatrixWorld();
    // la posizione cambia dopo che Three.js ha già fatto i conti per questo disegno
    mesh.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
  };
  scene.add(mesh);
  return uniforms;
}

export function createSky(scene: THREE.Scene) {
  scene.background = new THREE.Color();
  const dome = createDome(scene);
  let night = 1;
  return {
    /** 0 = giorno pieno, 1 = notte fonda */
    get night() {
      return night;
    },
    /** ora decimale (0–24), luminosità dalle impostazioni */
    set(hour: number, brightness: number) {
      const h = ((hour % 24) + 24) % 24;
      let i = 0;
      while (i < KEYS.length - 2 && KEYS[i + 1]!.h <= h) i++;
      const a = KEYS[i]!,
        b = KEYS[i + 1]!;
      const t = THREE.MathUtils.smoothstep(h, a.h, b.h);
      night = a.night + (b.night - a.night) * t;
      clayShared.uAmbient.value.set(...lerp3(a.amb, b.amb, t)).multiplyScalar(brightness);
      clayShared.uMoonCol.value.set(...lerp3(a.sun, b.sun, t)).multiplyScalar(brightness);
      const fog = lerp3(a.fog, b.fog, t);
      clayShared.uFogColor.value.set(...fog);
      scene.background = (scene.background as THREE.Color).setRGB(...fog);
      // di giorno l'aria è limpida, di notte la foschia chiude la vista
      clayShared.uFogNear.value = 50 + (1 - night) * 70;
      clayShared.uFogFar.value = 160 + (1 - night) * 90;
      // chi vede meno lontano (impostazioni): la foschia si chiude prima, e nasconde dove finisce la città
      if (settings.view < clayShared.uFogFar.value) {
        clayShared.uFogNear.value *= settings.view / clayShared.uFogFar.value;
        clayShared.uFogFar.value = settings.view;
      }
      // fra il tramonto e la luna (e all'alba) la luce si spegne un momento: il cambio di direzione non si vede
      const swap = THREE.MathUtils.smoothstep(Math.abs(night - 0.7), 0, 0.12);
      clayShared.uMoonCol.value.multiplyScalar(swap);
      clayShared.uGlow.value.set(...lerp3(a.glow, b.glow, t)).multiplyScalar(swap);
      dome.uZenith.value.set(...lerp3(a.zen, b.zen, t));
      dome.uDisc.value = swap;
      dome.uDrift.value = h * 1.1;
      dome.uSmoke.value = 0;
      // il sole gira da est a ovest; di notte la luna sta alta
      const sunA = ((h - 6) / 12) * Math.PI;
      if (night < 0.7)
        clayShared.uMoonDir.value
          .set(Math.cos(sunA), Math.max(0.25, Math.sin(sunA)), 0.35)
          .normalize();
      else clayShared.uMoonDir.value.set(0.4, 0.8, 0.3).normalize();
      clayShared.uNight.value = night;
    },
    /** dopo set(), solo per questo fotogramma: fumo attorno alla videocamera (0..1) */
    smoke(k: number) {
      const grey = new THREE.Vector3(0.7, 0.69, 0.64).multiplyScalar(1 - night * 0.62);
      const m = Math.min(1, k * 1.5);
      dome.uSmoke.value = m;
      clayShared.uGlow.value.multiplyScalar(1 - m);
      clayShared.uFogColor.value.lerp(grey, m);
      (scene.background as THREE.Color).lerp(new THREE.Color(grey.x, grey.y, grey.z), m);
      // da trenta metri di visibilità a un palmo dal naso
      clayShared.uFogFar.value = 30 * (1 / 30) ** k;
      clayShared.uFogNear.value = clayShared.uFogFar.value * 0.12;
    },
  };
}

export type Sky = ReturnType<typeof createSky>;
