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
};

const vert = /* glsl */ `
${SNOISE}
uniform float uSeed, uAmp, uFreq;
varying vec3 vN; varying vec3 vW; varying vec3 vTint;
float disp(vec3 p){ return snoise(p*uFreq + uSeed*7.13)*uAmp + snoise(p*uFreq*3.1 - uSeed*3.7)*uAmp*0.35; }
void main(){
  vec4 local = vec4(position, 1.0);
  vec3 nrm = normal;
  #ifdef USE_INSTANCING
    local = instanceMatrix*local;
    nrm = mat3(instanceMatrix)*nrm;
  #endif
  vec3 wp = (modelMatrix*local).xyz;
  vec3 n = normalize(mat3(modelMatrix)*nrm);
  vec3 t = normalize(abs(n.y) < 0.99 ? cross(n, vec3(0,1,0)) : cross(n, vec3(1,0,0)));
  vec3 b = cross(n, t);
  float e = 0.01;
  vec3 p0 = wp + n*disp(wp);
  vec3 pt = wp + t*e + n*disp(wp + t*e);
  vec3 pb = wp + b*e + n*disp(wp + b*e);
  vN = normalize(cross(pt - p0, pb - p0));
  if (dot(vN, n) < 0.0) vN = -vN;
  vW = p0;
  vTint = vec3(1.0);
  #ifdef USE_COLOR
    vTint *= color;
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
varying vec3 vN; varying vec3 vW; varying vec3 vTint;
void main(){
  vec3 col;
  if (uUnlit > 0.5) {
    col = uColor*vTint*(1.0 + 0.06*snoise(vW*9.0))*mix(0.45, 1.0, uNight);
  } else {
    vec3 q = vW*30.0;
    vec3 bump = vec3(snoise(q), snoise(q + 17.0), snoise(q + 41.0));
    float thumb = sin(length(vW.xz*vec2(55.0, 40.0)) + snoise(vW*4.0)*6.0);
    vec3 n = normalize(vN + 0.10*bump + 0.05*thumb*vec3(0.0, 1.0, 0.0));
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
  gl_FragColor = vec4(col, 1.0);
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
}

export function clayMaterial(o: ClayOptions = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    vertexColors: o.vertexColors ?? false,
    uniforms: {
      ...clayShared,
      uAmp: { value: o.amp ?? 0.008 },
      uFreq: { value: o.freq ?? 5 },
      uColor: { value: new THREE.Vector3(...(o.color ?? [1, 1, 1])) },
      uUnlit: { value: o.unlit ? 1 : 0 },
    },
  });
}

/** Avanza il "ribollire" della plastilina a passo uno. */
export function tickClay(seconds: number) {
  clayShared.uSeed.value = Math.floor(seconds * 12) % 64;
}
