import * as THREE from 'three';
import { SNOISE } from './noise';

// Materiale plastilina (lo stile scelto, vedi docs/stile/1-plastilina.jpg).
// - superficie deformata dal rumore che "ribolle" a 12 fps (uSeed)
// - impronte e ditate in superficie, luce avvolgente morbida, bordo chiaro
// - funziona con mesh normali, istanziate e con colori per vertice/istanza
// - più luci puntiformi (lampioni, lampadine), torcia, luna, nebbia

export const MAX_LIGHTS = 8;
export type RGB = [number, number, number];

/** Uniform condivisi da tutti i materiali plastilina: si aggiornano una volta per frame. */
export const clayShared = {
  uSeed: { value: 0 },
  uPointPos: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3()) },
  uPointCol: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3()) },
  uPointRange: { value: new Array<number>(MAX_LIGHTS).fill(1) },
  uPointCount: { value: 0 },
  uSpotPos: { value: new THREE.Vector3() },
  uSpotDir: { value: new THREE.Vector3(0, 0, -1) },
  uSpotCol: { value: new THREE.Vector3() },
  uSpotCos: { value: new THREE.Vector2(0.97, 0.86) },
  uSpotRange: { value: 22 },
  uAmbient: { value: new THREE.Vector3(0.07, 0.07, 0.1) },
  uMoonDir: { value: new THREE.Vector3(1, 0.3, 0.4).normalize() },
  uMoonCol: { value: new THREE.Vector3(0.09, 0.12, 0.21) },
  uFogColor: { value: new THREE.Vector3(0.03, 0.035, 0.06) },
  uFogNear: { value: 1000 },
  uFogFar: { value: 2000 },
  /** 0 giorno pieno, 1 notte: di giorno finestre accese e lampadine brillano poco */
  uNight: { value: 1 },
  /** fin dove i vertici si deformano, e se le superfici hanno le ditate (render/quality.ts) */
  uRough: { value: 45 },
  uGrain: { value: 1 },
};

const vert = /* glsl */ `
${SNOISE}
#include <skinning_pars_vertex>
uniform float uSeed, uAmp, uFreq, uPull, uRough;
varying vec3 vN; varying vec3 vW; varying vec3 vTint;
#ifdef USE_MIRROR
varying vec2 vUv;
#endif
float disp(vec3 p, float amp){ return snoise(p*uFreq + uSeed*7.13)*amp + snoise(p*uFreq*3.1 - uSeed*3.7)*amp*0.35; }
void main(){
  vec4 local = vec4(position, 1.0);
  vec3 nrm = normal;
  // pelle con le ossa (il pupazzo, assets/pupazzo.ts)
  #ifdef USE_SKINNING
    mat4 bones = skinWeight.x*getBoneMatrix(skinIndex.x) + skinWeight.y*getBoneMatrix(skinIndex.y)
      + skinWeight.z*getBoneMatrix(skinIndex.z) + skinWeight.w*getBoneMatrix(skinIndex.w);
    bones = bindMatrixInverse*bones*bindMatrix;
    local = bones*local;
    nrm = mat3(bones)*nrm;
  #endif
  #ifdef USE_INSTANCING
    local = instanceMatrix*local;
    nrm = mat3(instanceMatrix)*nrm;
  #endif
  vec3 wp = (modelMatrix*local).xyz;
  vec3 n = normalize(mat3(modelMatrix)*nrm);
  vec3 p0 = wp;
  vN = n;
  // sei rumori per vertice, la parte più cara del disegno: solo dove i bitorzoli si vedono (calano piano)
  float amp = uAmp*(1.0 - smoothstep(uRough*0.6, uRough, distance(cameraPosition, wp)));
  if (amp > 0.0) {
    vec3 t = normalize(abs(n.y) < 0.99 ? cross(n, vec3(0,1,0)) : cross(n, vec3(1,0,0)));
    vec3 b = cross(n, t);
    float e = 0.01;
    p0 = wp + n*disp(wp, amp);
    vec3 pt = wp + t*e + n*disp(wp + t*e, amp);
    vec3 pb = wp + b*e + n*disp(wp + b*e, amp);
    vN = normalize(cross(pt - p0, pb - p0));
    if (dot(vN, n) < 0.0) vN = -vN;
  }
  vW = p0;
  // strati sottili (tappeti, poster): avanti verso la camera lungo la linea di vista, così a schermo
  // restano identici ma vincono sempre sulla superficie sotto, anche dove la plastilina la gonfia
  p0 += normalize(cameraPosition - p0) * uPull;
  vTint = vec3(1.0);
  #ifdef USE_MIRROR
    vUv = uv;
  #endif
  #ifdef USE_COLOR
    vTint *= color.rgb;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vTint *= instanceColor;
  #endif
  gl_Position = projectionMatrix*viewMatrix*vec4(p0, 1.0);
}`;

const frag = /* glsl */ `
${SNOISE}
#define MAX_LIGHTS ${MAX_LIGHTS}
uniform vec3 uColor; uniform float uUnlit;
uniform vec3 uPointPos[MAX_LIGHTS]; uniform vec3 uPointCol[MAX_LIGHTS]; uniform float uPointRange[MAX_LIGHTS];
uniform int uPointCount;
uniform vec3 uSpotPos, uSpotDir, uSpotCol; uniform vec2 uSpotCos; uniform float uSpotRange;
uniform vec3 uAmbient, uMoonDir, uMoonCol, uFogColor; uniform float uFogNear, uFogFar, uNight;
uniform float uAlpha, uGrain;
varying vec3 vN; varying vec3 vW; varying vec3 vTint;
#ifdef USE_MIRROR
uniform sampler2D uMap;
varying vec2 vUv;
#endif
void main(){
  vec3 col;
  #ifdef USE_MIRROR
    // specchietto: l'immagine ripresa da dietro, capovolta, un po' opaca e bitorzoluta
    vec2 wob = vec2(snoise(vW*12.0), snoise(vW*12.0 + 5.0))*0.006;
    gl_FragColor = vec4(texture2D(uMap, vec2(1.0 - vUv.x, vUv.y) + wob).rgb*0.85*uColor, 1.0);
    return;
  #endif
  if (uUnlit > 0.5) {
    col = uColor*vTint*(1.0 + 0.06*snoise(vW*9.0))*mix(0.45, 1.0, uNight);
  } else {
    vec3 n = normalize(vN);
    if (uGrain > 0.5) {
      vec3 q = vW*30.0;
      vec3 bump = vec3(snoise(q), snoise(q + 17.0), snoise(q + 41.0));
      float thumb = sin(length(vW.xz*vec2(55.0, 40.0)) + snoise(vW*4.0)*6.0);
      n = normalize(vN + 0.10*bump + 0.05*thumb*vec3(0.0, 1.0, 0.0));
    }
    vec3 V = normalize(cameraPosition - vW);
    vec3 diffuse = uAmbient + uMoonCol*max(dot(n, uMoonDir), 0.0);
    vec3 spec = vec3(0.0);
    for (int i = 0; i < MAX_LIGHTS; i++) {
      if (i >= uPointCount) break;
      vec3 L = uPointPos[i] - vW; float d = length(L); L /= d;
      float att = clamp(1.0 - d/uPointRange[i], 0.0, 1.0); att *= att;
      diffuse += uPointCol[i]*max(0.0, (dot(n, L) + 0.45)/1.45)*att;
      spec += uPointCol[i]*pow(max(dot(reflect(-L, n), V), 0.0), 10.0)*att*0.075;
    }
    vec3 Ls = uSpotPos - vW; float ds = length(Ls); Ls /= ds;
    float cone = smoothstep(uSpotCos.y, uSpotCos.x, dot(-Ls, uSpotDir));
    float atts = clamp(1.0 - ds/uSpotRange, 0.0, 1.0); atts *= atts;
    diffuse += uSpotCol*max(0.0, (dot(n, Ls) + 0.45)/1.45)*atts*cone;
    vec3 base = uColor*vTint*(1.0 + 0.08*snoise(vW*5.0));
    float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0);
    col = base*diffuse + spec + base*rim*0.25*min(length(diffuse), 1.0);
  }
  col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, distance(cameraPosition, vW)));
  gl_FragColor = vec4(col, uAlpha);
}`;

export interface ClayOptions {
  color?: RGB;
  /** ampiezza della deformazione in metri */
  amp?: number;
  /** frequenza del rumore: più alta = bitorzoli più piccoli */
  freq?: number;
  vertexColors?: boolean;
  /** colore pieno senza luce (finestre accese, lampadine) */
  unlit?: boolean;
  /** < 1: trasparente (vetri delle macchine) */
  opacity?: number;
  /** specchietto: mostra questa immagine (capovolta) invece della plastilina */
  mirror?: THREE.Texture;
  /**
   * metri di cui il pezzo si avvicina alla camera (solo in profondità): per gli strati appoggiati
   * su altro, vedi clayDecal
   */
  pull?: number;
}

export function clayMaterial(o: ClayOptions = {}) {
  const alpha = o.opacity ?? 1;
  return new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    vertexColors: o.vertexColors ?? false,
    transparent: alpha < 1,
    depthWrite: alpha >= 1,
    defines: o.mirror ? { USE_MIRROR: 1 } : {},
    uniforms: {
      uAlpha: { value: alpha },
      uMap: { value: o.mirror ?? null },
      ...clayShared,
      uAmp: { value: o.amp ?? 0.008 },
      uFreq: { value: o.freq ?? 5 },
      uColor: { value: new THREE.Vector3(...(o.color ?? [1, 1, 1])) },
      uUnlit: { value: o.unlit ? 1 : 0 },
      uPull: { value: o.pull ?? 0 },
    },
  });
}

/**
 * Materiale per gli strati sottili appoggiati sopra altro (layer 'decal': tappeti, poster, scritte,
 * strisce). `amp` è quanto si gonfia la superficie sotto: lo strato resta piano (così più strati
 * impilati non si incrociano) e viene avanti verso la camera di quel tanto, solo in profondità.
 * Niente polygonOffset: con la deformazione dei vertici non bastava (lo Z-fighting dei tappeti).
 */
export function clayDecal(o: ClayOptions = {}) {
  const under = o.amp ?? 0.008;
  // il rumore arriva a ~1.35·amp: tanto basta per stare sopra la superficie gonfia, più un filo
  return clayMaterial({ ...o, amp: 0, pull: o.pull ?? under * 1.4 + 0.008 });
}

/** Avanza il "ribollire" della plastilina a passo uno. */
export function tickClay(seconds: number) {
  clayShared.uSeed.value = Math.floor(seconds * 12) % 64;
}
