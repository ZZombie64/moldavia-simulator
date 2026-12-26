import * as THREE from 'three';
import { settings } from '../base/settings';
import { clayShared } from './clay';
import { pane } from './pane';

// La scena viene resa a 240 righe, uguali per tutti [deciso: Phil], in tre tempi:
// 1. la luce: l'ombra negli angoli e sotto le cose (dalla profondità), e le parti troppo chiare che si piegano invece
//    di bruciarsi. Le scene si disegnano con più finezza di quella dello schermo, se no le luci forti si tagliano;
//    in mezzo il diaframma della videocamera si apre e si chiude da solo;
// 2. il nastro, riga per riga: colore largo e in ritardo, contorni ripassati, righe che ondeggiano, grana, granelli
//    persi, disturbo del cambio testina in basso e ogni tanto una banda di tracking che passa;
// 3. il televisore: le 240 righe portate alla misura dello schermo, con l'aria fra una e l'altra, e gli angoli più scuri.
// L'opacità dice dove c'è l'immagine: è bucata solo sullo schermo del televisore del garage, quando ha un video (pane.ts).
// Il caso è fatto a numeri interi (HASH): con fract(sin(…)) dopo qualche minuto la grana diventava strisce diagonali.

/** righe della videocamera */
const LINES = 240;

/** punti del nastro per ogni punto della scena, in largo: il chiaro e lo scuro hanno il posto di sfumare */
const FINE = 1.5;

const HASH = /* glsl */ `
/** tre numeri a caso fra 0 e 1 da tre interi (pcg3d, Jarzynski e Olano): nessun disegno, a qualunque ora */
vec3 dice(int x, int y, int z){
  uvec3 v = uvec3(ivec3(x, y, z))*1664525u + 1013904223u;
  v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y;
  v ^= v >> 16u;
  v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y;
  return vec3(v >> 8u)/16777216.0;
}`;

const DEPTH = /* glsl */ `
uniform sampler2D tDepth; uniform vec4 uView; varying vec2 vUv;
/** metri dalla videocamera (uView: vicino, lontano, mezza apertura in largo e in alto) */
float away(vec2 uv){ return uView.x*uView.y/(uView.y - texture2D(tDepth, uv).r*(uView.y - uView.x)); }`;

/** quanto è chiuso ogni punto: guarda dodici punti attorno e conta quelli che gli stanno davanti */
const corners = /* glsl */ `
${DEPTH}
uniform vec2 uRes;
vec3 spot(vec2 uv){ return vec3((uv*2.0 - 1.0)*uView.zw, -1.0)*away(uv); }
void main(){
  vec3 p = spot(vUv);
  float z = -p.z;
  if (z > 70.0) { gl_FragColor = vec4(1.0); return; }
  vec2 e = 1.0/uRes;
  // la superficie dai due vicini meno lontani: sui bordi non si mescola con quello che sta dietro
  vec3 r = spot(vUv + vec2(e.x, 0.0)) - p, l = p - spot(vUv - vec2(e.x, 0.0));
  vec3 t = spot(vUv + vec2(0.0, e.y)) - p, b = p - spot(vUv - vec2(0.0, e.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
  float reach = 0.55;
  float wide = min(0.5*reach/(uView.w*z), 0.2);
  // girato diverso in ognuno dei sedici punti di un quadretto, che il passaggio dopo poi mescola tutti insieme
  vec2 cell = mod(floor(vUv*uRes), 4.0);
  float turn = (cell.x*4.0 + mod(cell.x*2.0 + cell.y, 4.0))*0.3927;
  float sum = 0.0;
  for (int i = 0; i < 12; i++) {
    float k = (float(i) + 0.5)/12.0;
    float a = k*17.6 + turn;
    vec2 uv = vUv + vec2(cos(a)*uRes.y/uRes.x, sin(a))*k*wide;
    vec3 v = spot(uv) - p;
    float d = dot(v, v);
    float f = max(reach*reach - d, 0.0);
    sum += f*f*f*max((dot(v, n) - 0.012*z - 0.01)/(0.01 + d), 0.0);
  }
  float r2 = reach*reach;
  float open = max(0.0, 1.0 - sum*5.0/(12.0*r2*r2*reach));
  gl_FragColor = vec4(vec3(mix(open, 1.0, smoothstep(35.0, 70.0, z))), 1.0);
}`;

const light = /* glsl */ `
${DEPTH}
uniform sampler2D tDiffuse, tOpen, tIris; uniform vec2 uRes;
uniform bool uPane; uniform mat4 uGlass; uniform vec2 uHalf;
void main(){
  vec3 col = texture2D(tDiffuse, vUv).rgb;
  float z = away(vUv), sum = 0.0, w = 0.0;
  for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) {
    vec2 uv = vUv + (vec2(x, y) + 0.5)/uRes;
    float k = 1.0/(0.02 + abs(away(uv) - z)/z);
    sum += texture2D(tOpen, uv).r*k; w += k;
  }
  // negli angoli resta il colore, solo più scuro e un poco più caldo; dove batte la luce (torcia, sole) molto meno, se no
  // attorno alle cose illuminate restava un alone di sporco
  float lit = smoothstep(0.15, 0.7, dot(col, vec3(0.3, 0.59, 0.11)));
  col *= mix(vec3(1.0), mix(vec3(0.34, 0.3, 0.3), vec3(1.0), sum/w), 1.0 - 0.55*lit);
  col *= texture2D(tIris, vec2(0.5)).r*2.0;
  // sopra 0,7 la luce si piega: prima si tagliava, e i muri chiari diventavano macchie bianche
  float top = max(max(col.r, col.g), col.b);
  if (top > 0.7) {
    float to = 0.7 + 0.3*(1.0 - exp((0.7 - top)/0.3));
    // un po' tutti i colori insieme, un po' ognuno per sé: le luci forti sbiadiscono appena
    vec3 each = mix(col, 0.7 + 0.3*(1.0 - exp((0.7 - col)/0.3)), step(0.7, col));
    col = mix(each, col*to/top, 0.65);
  }
  float there = 1.0;
  if (uPane) {
    vec3 p = (uGlass*vec4(vec3((vUv*2.0 - 1.0)*uView.zw, -1.0)*z, 1.0)).xyz;
    if (abs(p.z) < 0.03 && all(lessThan(abs(p.xy), uHalf))) there = 0.0;
  }
  gl_FragColor = vec4(col, there);
}`;

/**
 * Il diaframma della videocamera: guarda quanto è chiara l'immagine (di più al centro) e si apre o si chiude con calma.
 * Esce da un androne e il cortile per un attimo è troppo chiaro. Di notte si apre appena: il buio resta buio.
 * In rosso quanto è aperto, in verde la misura presa con comodo: un lampo di sparo passa prima che se ne accorga.
 */
const iris = /* glsl */ `
uniform sampler2D tDiffuse, tLast; uniform float uDt, uWide; varying vec2 vUv;
void main(){
  float sum = 0.0, w = 0.0;
  for (int x = 0; x < 12; x++) for (int y = 0; y < 8; y++) {
    vec2 uv = (vec2(x, y) + 0.5)/vec2(12.0, 8.0);
    float k = 1.0 - 0.8*smoothstep(0.1, 0.6, length(uv - 0.5));
    sum += log(0.02 + min(dot(texture2D(tDiffuse, uv).rgb, vec3(0.3, 0.59, 0.11)), 1.5))*k; w += k;
  }
  // metà, che così ci sta anche dove si salvano solo numeri fino a 1
  float want = clamp(pow(0.27/exp(sum/w), 0.45), 0.84, uWide)*0.5;
  vec2 was = texture2D(tLast, vec2(0.5)).rg;
  if (uDt < 0.0) { gl_FragColor = vec4(want, want, 0.0, 1.0); return; }
  float seen = mix(was.g, want, 1.0 - exp(-uDt*2.5));
  // si chiude più in fretta di come si apre, e le differenze da niente non le insegue
  float gap = seen - was.r;
  float speed = (gap < 0.0 ? 3.5 : 2.0)*smoothstep(0.0, 0.03, abs(gap));
  gl_FragColor = vec4(was.r + gap*(1.0 - exp(-uDt*speed)), seen, 0.0, 1.0);
}`;

/** il nastro: una riga di questo disegno è una riga registrata */
const tape = /* glsl */ `
${HASH}
uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; uniform float uGlitch;
varying vec2 vUv;
vec3 toYIQ(vec3 c){ return vec3(dot(c,vec3(0.299,0.587,0.114)), dot(c,vec3(0.596,-0.274,-0.322)), dot(c,vec3(0.211,-0.523,0.312))); }
vec3 toRGB(vec3 c){ return vec3(c.x+0.956*c.y+0.621*c.z, c.x-0.272*c.y-0.647*c.z, c.x-1.106*c.y+1.703*c.z); }
float luma(vec2 uv){ return dot(texture2D(tDiffuse, uv).rgb, vec3(0.299, 0.587, 0.114)); }
/** un numero a caso che cambia piano lungo x, da -0,5 a 0,5: cell è ogni quanto ne arriva uno nuovo */
float slide(float x, float cell, int y, int z){
  float k = x/cell; int i = int(floor(k)); float f = fract(k);
  return mix(dice(i, y, z).x, dice(i + 1, y, z).x, f*f*(3.0 - 2.0*f)) - 0.5;
}
void main(){
  vec2 uv = vUv, e = 1.0/uRes;
  int line = int(gl_FragCoord.y);
  int frame = int(uTime*30.0);
  vec3 row = dice(line, frame, 1);

  // le righe ondeggiano insieme alle vicine (il nastro non scorre mai proprio dritto), e ognuna trema un filo per sé
  float off = slide(float(line), 17.0, frame, 2)*0.0022 + (row.x - 0.5)*0.0007;
  // ogni quaranta secondi, più o meno, una banda di tracking sale lungo l'immagine e se ne va
  int turn = int(uTime/40.0);
  vec3 when = dice(turn, 5, 3);
  float bandY = (uTime - float(turn)*40.0 - when.x*28.0)/11.0;
  float band = 1.0 - smoothstep(0.0, 0.022, abs(uv.y - bandY));
  off += band*0.009*(row.y - 0.3);
  // il cambio testina: le ultime righe in basso scappano di lato
  float low = max(0.0, 6.0 - float(line))/6.0;
  off += low*low*0.03*(0.6 + row.z);
  // disturbo forte (urti, porte sfondate, arresti): righe strappate e immagine che salta
  off += uGlitch*0.06*(dice(line/6, frame, 4).x - 0.5)*step(0.55, dice(line/12, frame, 5).x);
  uv.y = fract(uv.y + uGlitch*uGlitch*0.08*(dice(1, frame, 6).x - 0.5));
  uv.x += off;

  // i contorni ripassati dalla videocamera: un filo scuro da una parte e chiaro dall'altra, più forte a destra
  float y = luma(uv);
  float edge = y - 0.6*luma(uv - vec2(1.4*e.x, 0.0)) - 0.4*luma(uv + vec2(1.4*e.x, 0.0));
  y += clamp(edge*0.4, -0.045, 0.06);
  // il colore: poche righe di finezza, un po' in ritardo, a cavallo di due righe
  vec2 iq = vec2(0.0);
  for (int k = -3; k <= 3; k++) {
    float g = exp(-float(k*k)/5.0);
    iq += toYIQ(texture2D(tDiffuse, uv + vec2(1.35*float(k) - 1.1, (k & 1) == 0 ? 0.5 : -0.5)*e).rgb).yz*g;
  }
  iq /= 3.891;

  // la grana sta sulle righe del nastro, allungata: di più nella penombra, dove la videocamera alza il volume, poca nel
  // chiaro e quasi niente nel nero, che deve restare nero
  float x = uv.x*uRes.x;
  float dark = 1.0 - smoothstep(0.05, 0.6, y);
  float loud = mix(0.03, 0.062, dark)*(0.35 + 0.65*smoothstep(0.0, 0.1, y));
  y += (slide(x, 1.1, line, frame*4 + 7) + 0.5*slide(x, 3.3, line, frame*4 + 8))*loud;
  // e il colore ha la sua, a macchie larghe e fiacche
  iq += vec2(slide(x, 11.0, line/2, frame*4 + 9), slide(x, 11.0, line/2, frame*4 + 10))*0.035*smoothstep(0.0, 0.25, y);
  vec3 col = toRGB(vec3(y, iq*1.12));

  // dove il nastro ha perso un granello: un trattino chiaro, ogni tanto
  vec3 hole = dice(line, frame, 11);
  float at = (uv.x - hole.y)*uRes.x;
  if (hole.x > 0.99993 && at > 0.0) col += 0.4*exp(-at/12.0);

  col += band*0.1*dice(int(x*0.7), line, frame).x;
  col += uGlitch*0.25*(row.z - 0.4);
  col = mix(col, col.brg, uGlitch*0.25*step(0.7, row.y));
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), texture2D(tDiffuse, uv).a);
}`;

/** il televisore: dalle righe del nastro ai punti dello schermo di chi gioca */
const tube = /* glsl */ `
uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTall; varying vec2 vUv;
void main(){
  // ogni riga è un po' più netta al centro che ai bordi, e fra una e l'altra passa un filo d'ombra: non si vede quando
  // lo schermo ha meno di tre punti per riga, dove farebbe solo un disegno storto
  float v = vUv.y*uRes.y - 0.5, f = fract(v);
  vec2 uv = vec2(vUv.x, (floor(v) + 0.5 + mix(f, f*f*(3.0 - 2.0*f), 0.6))/uRes.y);
  vec4 got = texture2D(tDiffuse, uv);
  vec3 col = got.rgb;
  float gap = 1.0 - abs(2.0*f - 1.0);
  float lines = 0.1*(gap - 0.5)*smoothstep(2.2, 3.0, uTall/uRes.y);
  float edge = 0.3*smoothstep(0.42, 0.95, length((vUv - 0.5)*vec2(1.25, 1.0)));
  col *= (1.0 - lines)*(1.0 - edge);
  // dove si vede il video, sotto: anche a lui le righe e gli angoli più scuri
  float there = max(got.a, max(0.0, lines)*2.0 + edge);
  // il nero di una cassetta non è mai nero del tutto, ma quasi
  gl_FragColor = vec4(col*0.975 + vec3(0.014, 0.012, 0.018), min(there, 1.0));
}`;

export function createVhs(renderer: THREE.WebGLRenderer) {
  const smooth = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const fine =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float');
  /** la scena, con la profondità; quattro prove per punto sui bordi: una videocamera non fa gli scalini */
  const raw = new THREE.WebGLRenderTarget(1, 1, {
    samples: 4,
    type: fine ? THREE.HalfFloatType : THREE.UnsignedByteType,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const open = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  /** quanto è aperto il diaframma: il valore di adesso e quello di prima, che si scambiano */
  let [now, last] = [0, 1].map(
    () => new THREE.WebGLRenderTarget(1, 1, { type: raw.texture.type, depthBuffer: false }),
  ) as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  /** la scena con la luce a posto: qui sopra va l'inventario, poi il nastro */
  const target = new THREE.WebGLRenderTarget(1, 1, { ...smooth, samples: 4 });
  const recorded = new THREE.WebGLRenderTarget(1, 1, { ...smooth, depthBuffer: false });
  const vertexShader =
    'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const res = { value: new THREE.Vector2() };
  const view = { value: new THREE.Vector4() };
  const cornersMat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: corners,
    uniforms: { tDepth: { value: raw.depthTexture }, uView: view, uRes: res },
    depthTest: false,
    depthWrite: false,
  });
  const irisMat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: iris,
    uniforms: {
      tDiffuse: { value: raw.texture },
      tLast: { value: last.texture },
      uDt: { value: -1 },
      uWide: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
  });
  const lightMat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: light,
    uniforms: {
      tDiffuse: { value: raw.texture },
      tDepth: { value: raw.depthTexture },
      tOpen: { value: open.texture },
      tIris: { value: now.texture },
      uView: view,
      uRes: res,
      uPane: { value: false },
      uGlass: { value: new THREE.Matrix4() },
      uHalf: { value: pane.half },
    },
    depthTest: false,
    depthWrite: false,
  });
  const mat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: tape,
    uniforms: {
      tDiffuse: { value: target.texture },
      uTime: { value: 0 },
      uRes: res,
      uGlitch: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
  });
  const tubeMat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: tube,
    uniforms: {
      tDiffuse: { value: recorded.texture },
      uRes: res,
      uTall: { value: LINES },
    },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const postCam = new THREE.Camera();

  let glitch = 0;
  let before = -1;
  const pass = (to: THREE.WebGLRenderTarget | null, m: THREE.ShaderMaterial) => {
    quad.material = m;
    renderer.setRenderTarget(to);
    renderer.render(postScene, postCam);
  };
  return {
    /** un colpo di disturbo che si spegne da solo */
    glitch(amount: number) {
      if (settings.glitch) glitch = Math.max(glitch, amount);
    },
    resize(w: number, h: number) {
      const cols = Math.round((LINES * w) / h);
      for (const t of [raw, open, target]) t.setSize(cols, LINES);
      recorded.setSize(Math.round(cols * FINE), LINES);
      res.value.set(cols, LINES);
      tubeMat.uniforms.uTall!.value = h;
    },
    /** overlay: si disegna sopra la scena prima del filtro (l'inventario, anche lui in VHS) */
    render(
      scene: THREE.Scene,
      camera: THREE.Camera,
      time: number,
      overlay?: (r: THREE.WebGLRenderer) => void,
    ) {
      // a tempo e non a fotogrammi: il disturbo dura uguale su ogni computer
      const first = before < 0;
      const dt = THREE.MathUtils.clamp(time - before, 0, 0.1);
      before = time;
      // dopo ore di gioco i numeri grandi rovinerebbero la grana
      mat.uniforms.uTime!.value = time % 600;
      glitch = Math.max(0, glitch - dt * 1.5);
      mat.uniforms.uGlitch!.value = glitch;
      renderer.setRenderTarget(raw);
      renderer.render(scene, camera);
      const eye = camera as THREE.PerspectiveCamera;
      const half = Math.tan(THREE.MathUtils.degToRad(eye.fov / 2));
      view.value.set(eye.near, eye.far, half * eye.aspect, half);
      pass(open, cornersMat);
      [now, last] = [last, now];
      irisMat.uniforms.tLast!.value = last.texture;
      irisMat.uniforms.uDt!.value = first ? -1 : dt;
      irisMat.uniforms.uWide!.value = THREE.MathUtils.lerp(1.4, 1.12, clayShared.uNight.value);
      pass(now, irisMat);
      lightMat.uniforms.tIris!.value = now.texture;
      lightMat.uniforms.uPane!.value = pane.on;
      if (pane.on) {
        pane.lay(eye);
        (lightMat.uniforms.uGlass!.value as THREE.Matrix4).multiplyMatrices(
          pane.toGlass,
          eye.matrixWorld,
        );
      }
      pass(target, lightMat);
      overlay?.(renderer);
      pass(recorded, mat);
      pass(null, tubeMat);
    },
  };
}
