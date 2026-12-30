import * as THREE from 'three';
import { SNOISE } from './noise';

// Materiale plastilina (lo stile scelto, vedi docs/stile/1-plastilina.jpg).
// - superficie deformata dal rumore che "ribolle" a 12 fps (uSeed)
// - impronte e ditate in superficie, luce avvolgente morbida, bordo chiaro
// - funziona con mesh normali, istanziate e con colori per vertice/istanza
// - più luci puntiformi (lampioni, lampadine, fari), torcia, sole o luna, nebbia
// - ombre vere (render/shadows.ts): dove una luce non arriva resta un po' del suo rimbalzo, mai nero pieno

export const MAX_LIGHTS = 12;
/** quante lampade possono avere la loro ombra: le righe del foglio delle ombre */
export const SHADED_LAMPS = 4;
export type RGB = [number, number, number];

/** Uniform condivisi da tutti i materiali plastilina: si aggiornano una volta per frame. */
export const clayShared = {
  uSeed: { value: 0 },
  uPointPos: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3()) },
  uPointCol: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3()) },
  uPointRange: { value: new Array<number>(MAX_LIGHTS).fill(1) },
  /** dove punta un faro e quanto è largo (coseno del bordo); w = -2: lampada, illumina tutto attorno */
  uPointDir: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4(0, 0, 0, -2)) },
  /** quanto conta la sua ombra (0: non ne ha) e in che riga del foglio sta */
  uPointShade: { value: new Array<number>(MAX_LIGHTS).fill(0) },
  uPointRow: { value: new Array<number>(MAX_LIGHTS).fill(0) },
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
  /** il chiarore del sole (o della luna) nella foschia, dalla sua parte */
  uGlow: { value: new THREE.Vector3() },
  // le ombre (render/shadows.ts); senza mappe la luce passa ovunque, come nella galleria e nell'inventario
  uSunMap: { value: null as THREE.Texture | null },
  uSunMatrix: { value: new THREE.Matrix4() },
  uSunShade: { value: 0 },
  /** la stessa cosa più larga e più grossa, per quello che sta lontano */
  uFarMap: { value: null as THREE.Texture | null },
  uFarMatrix: { value: new THREE.Matrix4() },
  /** i mezzi hanno una mappa loro, rifatta a ogni fotogramma: quella grande resta indietro e a 70 all'ora si vedeva */
  uCarMap: { value: null as THREE.Texture | null },
  uCarMatrix: { value: new THREE.Matrix4() },
  uCarShade: { value: 0 },
  /**
   * il mezzo della banda: dal mondo ai suoi assi, il centro del suo ingombro e mezza misura (0: nessuno). Lì dentro
   * bitorzoli e ditate stanno attaccati al mezzo e non al mondo: se no in corsa il cruscotto trema tutto
   */
  uRide: { value: new THREE.Matrix4() },
  uRideMid: { value: new THREE.Vector3() },
  uRideHalf: { value: new THREE.Vector3() },
  /** da dove a dove è la sua ombra a terra, sotto la pancia: conta solo la pianta (mezze misure) e a che altezza sta la terra */
  uRideFoot: { value: new THREE.Vector4() },
  uTorchMap: { value: null as THREE.Texture | null },
  uTorchMatrix: { value: new THREE.Matrix4() },
  uTorchShade: { value: 0 },
  /** con la torcia spenta la sua mappa serve a un faro: quale fra le luci puntiformi (-1: nessuno) */
  uBeam: { value: -1 },
  uLampMap: { value: null as THREE.Texture | null },
  /** 1 mentre si disegnano le mappe delle ombre: conta solo la sagoma */
  uPass: { value: 0 },
  /** fin dove i vertici si deformano, e se le superfici hanno le ditate (render/quality.ts) */
  uRough: { value: 45 },
  uGrain: { value: 1 },
};

/** il colore della foschia guardando da una parte: lo stesso per la plastilina, l'orizzonte e il cielo */
export const HAZE = /* glsl */ `
uniform vec3 uFogColor, uGlow, uMoonDir;
vec3 haze(vec3 dir){
  float s = max(dot(dir, uMoonDir), 0.0);
  return uFogColor + uGlow*(0.4*s*s*s + 0.6*pow(s, 20.0));
}`;

/** il colore più acceso che sta in quattro byte (le lampadine passano 1) */
const TINT_MAX = 16;
/**
 * Un colore in quattro byte invece di tre numeri interi: la tinta portata al massimo, e nel quarto quanto è accesa
 * (al quadrato, così anche i colori quasi neri restano precisi). Lo rilegge il vertex shader qui sotto.
 */
export function packTint(out: Uint8Array, at: number, r: number, g: number, b: number) {
  const top = Math.max(r, g, b);
  const a = top > 0 ? Math.min(255, Math.ceil(255 * Math.sqrt(top / TINT_MAX))) : 0;
  const k = a ? 255 / ((a / 255) ** 2 * TINT_MAX) : 0;
  out[at] = Math.min(255, Math.round(r * k));
  out[at + 1] = Math.min(255, Math.round(g * k));
  out[at + 2] = Math.min(255, Math.round(b * k));
  out[at + 3] = a;
}

const vert = /* glsl */ `
${SNOISE}
#include <skinning_pars_vertex>
uniform float uSeed, uAmp, uFreq, uPull, uRough, uPass;
uniform mat4 uRide; uniform vec3 uRideMid, uRideHalf;
varying vec3 vN; varying vec3 vW; varying vec3 vQ; varying vec3 vTint;
#if defined(USE_MIRROR) || defined(USE_DRAWN)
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
  // dove si legge il rumore: nel mondo per le cose ferme, sulla pelle per le persone, sul mezzo per il mezzo
  vec3 q = wp; mat3 turn = mat3(1.0);
  #ifdef USE_SKINNING
    q = position;
  #else
    vec3 on = (uRide*vec4(wp, 1.0)).xyz;
    if (all(lessThan(abs(on - uRideMid), uRideHalf))) { q = on; turn = mat3(uRide); }
  #endif
  vQ = q;
  // sei rumori per vertice, la parte più cara del disegno: solo dove i bitorzoli si vedono (calano piano)
  float amp = uAmp*(1.0 - smoothstep(uRough*0.6, uRough, distance(cameraPosition, wp)));
  if (amp > 0.0 && uPass < 0.5) {
    vec3 t = normalize(abs(n.y) < 0.99 ? cross(n, vec3(0,1,0)) : cross(n, vec3(1,0,0)));
    vec3 b = cross(n, t);
    float e = 0.01;
    p0 = wp + n*disp(q, amp);
    vec3 pt = wp + t*e + n*disp(q + turn*t*e, amp);
    vec3 pb = wp + b*e + n*disp(q + turn*b*e, amp);
    vN = normalize(cross(pt - p0, pb - p0));
    if (dot(vN, n) < 0.0) vN = -vN;
  }
  vW = p0;
  // strati sottili (tappeti, poster): avanti verso la camera lungo la linea di vista, così a schermo
  // restano identici ma vincono sempre sulla superficie sotto, anche dove la plastilina la gonfia
  if (uPass < 0.5) p0 += normalize(cameraPosition - p0) * uPull;
  vTint = vec3(1.0);
  #if defined(USE_MIRROR) || defined(USE_DRAWN)
    vUv = uv;
  #endif
  #ifdef USE_COLOR_ALPHA
    // quattro byte: tinta e quanto è accesa (packTint)
    vTint *= color.rgb * (color.a*color.a*${TINT_MAX.toFixed(1)});
  #elif defined(USE_COLOR)
    vTint *= color;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vTint *= instanceColor;
  #endif
  gl_Position = projectionMatrix*viewMatrix*vec4(p0, 1.0);
}`;

const frag = /* glsl */ `
${SNOISE}
${HAZE}
#define MAX_LIGHTS ${MAX_LIGHTS}
uniform vec3 uColor; uniform float uUnlit;
uniform vec3 uPointPos[MAX_LIGHTS]; uniform vec3 uPointCol[MAX_LIGHTS]; uniform float uPointRange[MAX_LIGHTS];
uniform int uPointCount;
uniform vec3 uSpotPos, uSpotDir, uSpotCol; uniform vec2 uSpotCos; uniform float uSpotRange;
uniform vec4 uPointDir[MAX_LIGHTS]; uniform float uPointShade[MAX_LIGHTS]; uniform float uPointRow[MAX_LIGHTS];
uniform sampler2DShadow uSunMap, uTorchMap, uLampMap, uCarMap, uFarMap;
uniform mat4 uFarMatrix, uCarMatrix, uRide; uniform float uCarShade; uniform vec4 uRideFoot;
uniform mat4 uSunMatrix, uTorchMatrix; uniform float uSunShade, uTorchShade, uPass; uniform int uBeam;
uniform vec3 uAmbient, uMoonCol; uniform float uFogNear, uFogFar, uNight;
uniform float uAlpha, uGrain;
varying vec3 vN; varying vec3 vW; varying vec3 vQ; varying vec3 vTint;
#if defined(USE_MIRROR) || defined(USE_DRAWN)
uniform sampler2D uMap;
varying vec2 vUv;
#endif

/** quattro letture attorno al punto: con quelle della scheda video l'ombra ha il bordo morbido */
float tap4(sampler2DShadow map, vec3 c, vec2 r){
  return 0.25*(texture(map, c + vec3(r.x, r.y*0.4, 0.0)) + texture(map, c + vec3(-r.x*0.4, r.y, 0.0))
    + texture(map, c + vec3(-r.x, -r.y*0.4, 0.0)) + texture(map, c + vec3(r.x*0.4, -r.y, 0.0)));
}
/** lontano: una mappa larga, che ai bordi lascia passare tutto */
float farShade(vec3 p){
  vec3 c = (uFarMatrix*vec4(p, 1.0)).xyz;
  vec2 e = abs(c.xy - 0.5);
  float edge = smoothstep(0.42, 0.49, max(e.x, e.y));
  if (edge >= 1.0) return 1.0;
  c.z -= 0.0012;
  return mix(tap4(uFarMap, c, 1.1/vec2(textureSize(uFarMap, 0))), 1.0, edge);
}
/** quanto sole arriva: oltre il riquadro della mappa vicina, quella lontana */
float sunShade(vec3 p){
  if (uSunShade < 0.5) return 1.0;
  vec3 c = (uSunMatrix*vec4(p, 1.0)).xyz;
  vec2 e = abs(c.xy - 0.5);
  float edge = smoothstep(0.42, 0.49, max(e.x, e.y));
  float far = edge > 0.0 ? farShade(p) : 1.0;
  if (edge >= 1.0) return far;
  c.z -= 0.0002;
  return mix(tap4(uSunMap, c, 1.1/vec2(textureSize(uSunMap, 0))), far, edge);
}
/** l'ombra dei mezzi, dalla mappa che li segue */
float carShade(vec3 p){
  if (uCarShade < 0.5) return 1.0;
  vec3 c = (uCarMatrix*vec4(p, 1.0)).xyz;
  if (any(greaterThan(abs(c - 0.5), vec3(0.495)))) return 1.0;
  c.z -= 0.0006;
  return tap4(uCarMap, c, vec2(1.6/1024.0));
}
/** sotto la pancia del mezzo il cielo e le lampade non arrivano: la terra lì è scura, e la macchina non galleggia */
float belly(vec3 p, float up){
  if (uRideFoot.x <= 0.0 || up < 0.5) return 1.0;
  vec3 c = (uRide*vec4(p, 1.0)).xyz;
  if (abs(c.y - uRideFoot.z) > 0.5) return 1.0;
  vec2 d = max(abs(c.xz) - uRideFoot.xy, 0.0);
  float k = 1.0 - smoothstep(0.0, 0.4, length(d));
  return 1.0 - 0.62*k*(1.0 - smoothstep(0.12, 0.5, abs(c.y - uRideFoot.z)));
}
float torchShade(vec3 p){
  if (uTorchShade < 0.5) return 1.0;
  vec4 c = uTorchMatrix*vec4(p, 1.0);
  if (c.w < 0.4) return 1.0;
  c.xyz /= c.w;
  if (any(greaterThan(abs(c.xy - 0.5), vec2(0.5)))) return 1.0;
  c.z -= 0.0008/c.w;
  return tap4(uTorchMap, c.xyz, vec2(1.2/512.0));
}
/** la faccia del foglio che guarda verso il punto (gli stessi versi di shadows.ts, FACES) */
float lampShade(int i, vec3 p){
  vec3 d = p - uPointPos[i], a = abs(d);
  float m, f; vec2 st;
  if (a.x >= a.y && a.x >= a.z) { m = a.x; f = d.x > 0.0 ? 0.0 : 1.0; st = vec2(d.x > 0.0 ? d.z : -d.z, d.y); }
  else if (a.y >= a.z) { m = a.y; f = d.y > 0.0 ? 2.0 : 3.0; st = vec2(d.y > 0.0 ? d.x : -d.x, d.z); }
  else { m = a.z; f = d.z > 0.0 ? 4.0 : 5.0; st = vec2(d.z > 0.0 ? -d.x : d.x, d.y); }
  if (m < 0.32) return 1.0;
  vec2 q = st/m*0.485 + 0.5;
  float n = 0.3, r = uPointRange[i];
  float k = m - 0.02 - 0.012*m;
  float z = 0.5 + 0.5*((r + n)/(r - n) - 2.0*r*n/((r - n)*k));
  vec2 cell = vec2(6.0, ${SHADED_LAMPS}.0);
  return tap4(uLampMap, vec3((vec2(f, uPointRow[i]) + q)/cell, z), 1.1/(256.0*cell));
}

void main(){
  if (uPass > 0.5) {
    if (uUnlit > 0.5 || uAlpha < 0.99) discard;
    gl_FragColor = vec4(1.0);
    return;
  }
  vec3 col;
  vec3 ink = uColor*vTint;
  #ifdef USE_DRAWN
    vec4 drawn = texture2D(uMap, vUv);
    if (drawn.a < 0.5) discard;
    ink *= drawn.rgb;
  #endif
  #ifdef USE_MIRROR
    // specchietto: l'immagine ripresa da dietro, capovolta, un po' opaca e bitorzoluta
    vec2 wob = vec2(snoise(vQ*12.0), snoise(vQ*12.0 + 5.0))*0.006;
    gl_FragColor = vec4(texture2D(uMap, vec2(1.0 - vUv.x, vUv.y) + wob).rgb*0.85*uColor, 1.0);
    return;
  #endif
  if (uUnlit > 0.5) {
    col = uColor*vTint*(1.0 + 0.06*snoise(vQ*9.0))*mix(0.45, 1.0, uNight);
  } else {
    vec3 n = normalize(vN);
    if (uGrain > 0.5) {
      vec3 q = vQ*30.0;
      vec3 bump = vec3(snoise(q), snoise(q + 17.0), snoise(q + 41.0));
      float thumb = sin(length(vQ.xz*vec2(55.0, 40.0)) + snoise(vQ*4.0)*6.0);
      n = normalize(vN + 0.10*bump + 0.05*thumb*vec3(0.0, 1.0, 0.0));
    }
    vec3 V = normalize(cameraPosition - vW);
    // il punto un filo fuori dalla superficie: se no si farebbe ombra da sola
    vec3 g = normalize(vN);
    vec3 out1 = vW + g*0.045;
    // il cielo da sopra, il rimbalzo tiepido da terra
    vec3 diffuse = uAmbient*mix(vec3(0.78, 0.72, 0.66), vec3(1.14, 1.18, 1.26), n.y*0.5 + 0.5);
    vec3 spec = vec3(0.0);
    float sun = max(dot(n, uMoonDir), 0.0);
    if (sun > 0.0) {
      float lit = min(sunShade(out1 + g*0.05), carShade(vW + g*0.03));
      diffuse += uMoonCol*sun*lit;
      // la plastilina è un po' unta: un lustro largo e fiacco
      spec += uMoonCol*pow(max(dot(reflect(-uMoonDir, n), V), 0.0), 12.0)*lit*0.06;
    }
    for (int i = 0; i < MAX_LIGHTS; i++) {
      if (i >= uPointCount) break;
      vec3 L = uPointPos[i] - vW; float d = length(L); L /= d;
      float att = clamp(1.0 - d/uPointRange[i], 0.0, 1.0); att *= att;
      if (att <= 0.0) continue;
      vec4 to = uPointDir[i];
      if (to.w > -1.5) att *= smoothstep(to.w, mix(to.w, 1.0, 0.6), dot(-L, to.xyz));
      if (i == uBeam) att *= mix(0.05, 1.0, torchShade(out1 + g*0.006*d));
      else if (uPointShade[i] > 0.0) att *= mix(1.0, mix(0.13, 1.0, lampShade(i, out1)), uPointShade[i]);
      diffuse += uPointCol[i]*max(0.0, (dot(n, L) + 0.45)/1.45)*att;
      spec += uPointCol[i]*pow(max(dot(reflect(-L, n), V), 0.0), 10.0)*att*0.075;
    }
    vec3 Ls = uSpotPos - vW; float ds = length(Ls); Ls /= ds;
    float cone = smoothstep(uSpotCos.y, uSpotCos.x, dot(-Ls, uSpotDir));
    float atts = clamp(1.0 - ds/uSpotRange, 0.0, 1.0); atts *= atts*cone;
    if (atts > 0.0) atts *= mix(0.06, 1.0, torchShade(out1));
    diffuse += uSpotCol*max(0.0, (dot(n, Ls) + 0.45)/1.45)*atts;
    // quello che la torcia rimbalza in giro: attorno a chi la tiene la stanza non resta nera
    float room = clamp(1.0 - ds/7.0, 0.0, 1.0);
    diffuse += uSpotCol*0.13*room*room*(0.7 + 0.3*dot(n, Ls));
    spec += uSpotCol*pow(max(dot(reflect(-Ls, n), V), 0.0), 14.0)*atts*0.06;
    diffuse *= belly(vW, g.y);
    vec3 base = ink*(1.0 + 0.08*snoise(vQ*5.0));
    float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0);
    col = base*diffuse + spec + base*rim*0.25*min(length(diffuse), 1.0);
  }
  vec3 far = vW - cameraPosition;
  float gone = length(far);
  col = mix(col, haze(far/gone), smoothstep(uFogNear, uFogFar, gone));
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
  /** un disegno sopra la superficie, illuminato come il resto; dove è trasparente non c'è niente */
  drawn?: THREE.Texture;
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
    defines: o.mirror ? { USE_MIRROR: 1 } : o.drawn ? { USE_DRAWN: 1 } : {},
    uniforms: {
      uAlpha: { value: alpha },
      uMap: { value: o.mirror ?? o.drawn ?? null },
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
