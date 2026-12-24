import * as THREE from 'three';
import { settings } from '../ui/settings';
import { clayShared } from './clay';

// La scena viene resa a 240 righe, uguali per tutti [deciso: Phil], in due passaggi:
// 1. la luce: l'ombra negli angoli e sotto le cose (dalla profondità), e le parti troppo chiare che si piegano invece
//    di bruciarsi. Le scene si disegnano con più finezza di quella dello schermo, se no le luci forti si tagliano;
//    In mezzo il diaframma della videocamera si apre e si chiude da solo;
// 2. il nastro: crominanza sbavata e in ritardo,
// righe che tremano, banda di tracking, disturbo del cambio testina in basso, grana, vignetta.

/** righe della videocamera */
const LINES = 240;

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
  // girato diverso in ogni quadretto di quattro per quattro, che il passaggio dopo poi ammorbidisce
  vec2 cell = mod(floor(vUv*uRes), 4.0);
  float turn = (cell.x*4.0 + mod(cell.x + cell.y*2.0, 4.0))*0.3927;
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
void main(){
  vec3 col = texture2D(tDiffuse, vUv).rgb;
  float z = away(vUv), sum = 0.0, w = 0.0;
  for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) {
    vec2 uv = vUv + (vec2(x, y) + 0.5)/uRes;
    float k = 1.0/(0.02 + abs(away(uv) - z)/z);
    sum += texture2D(tOpen, uv).r*k; w += k;
  }
  // negli angoli resta il colore, solo più scuro e un poco più caldo
  col *= mix(vec3(0.3, 0.26, 0.27), vec3(1.0), sum/w);
  col *= texture2D(tIris, vec2(0.5)).r*2.0;
  // sopra 0,7 la luce si piega: prima si tagliava, e i muri chiari diventavano macchie bianche
  float top = max(max(col.r, col.g), col.b);
  if (top > 0.7) {
    float to = 0.7 + 0.3*(1.0 - exp((0.7 - top)/0.3));
    // un po' tutti i colori insieme, un po' ognuno per sé: le luci forti sbiadiscono appena
    vec3 each = mix(col, 0.7 + 0.3*(1.0 - exp((0.7 - col)/0.3)), step(0.7, col));
    col = mix(each, col*to/top, 0.65);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

/**
 * Il diaframma della videocamera: guarda quanto è chiara l'immagine (di più al centro) e si apre o si chiude con calma.
 * Esce da un androne e il cortile per un attimo è troppo chiaro. Di notte si apre appena: il buio resta buio.
 */
const iris = /* glsl */ `
uniform sampler2D tDiffuse, tLast; uniform float uEase, uWide; varying vec2 vUv;
void main(){
  float sum = 0.0, w = 0.0;
  for (int x = 0; x < 12; x++) for (int y = 0; y < 8; y++) {
    vec2 uv = (vec2(x, y) + 0.5)/vec2(12.0, 8.0);
    float k = 1.0 - 0.8*smoothstep(0.1, 0.6, length(uv - 0.5));
    sum += log(0.02 + min(dot(texture2D(tDiffuse, uv).rgb, vec3(0.3, 0.59, 0.11)), 1.5))*k; w += k;
  }
  float want = clamp(pow(0.27/exp(sum/w), 0.45), 0.84, uWide);
  // metà, che così ci sta anche dove si salvano solo numeri fino a 1
  gl_FragColor = vec4(vec3(mix(texture2D(tLast, vec2(0.5)).r, want*0.5, uEase)), 1.0);
}`;

const frag = /* glsl */ `
uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; uniform float uGlitch;
varying vec2 vUv;
float rand(vec2 co){ return fract(sin(dot(co, vec2(12.9898,78.233)))*43758.5453); }
vec3 toYIQ(vec3 c){ return vec3(dot(c,vec3(0.299,0.587,0.114)), dot(c,vec3(0.596,-0.274,-0.322)), dot(c,vec3(0.211,-0.523,0.312))); }
vec3 toRGB(vec3 c){ return vec3(c.x+0.956*c.y+0.621*c.z, c.x-0.272*c.y-0.647*c.z, c.x-1.106*c.y+1.703*c.z); }
float luma(vec2 uv){ return dot(texture2D(tDiffuse, uv).rgb, vec3(0.299, 0.587, 0.114)); }
void main(){
  vec2 uv = vUv, e = 1.0/uRes;
  float line = floor(uv.y*uRes.y);
  float frame = floor(uTime*30.0);
  float jit = (rand(vec2(line, frame)) - 0.5)*0.0018;
  float bandY = fract(uTime*0.05 + 0.35);
  float band = 1.0 - smoothstep(0.0, 0.025, abs(uv.y - bandY));
  jit += band*0.012*(rand(vec2(line, frame+1.0)) - 0.3);
  if (uv.y < 0.03) jit += (0.03 - uv.y)*0.9*(0.6 + rand(vec2(line, frame)));
  // disturbo forte (urti, porte sfondate, arresti): righe strappate e immagine che salta
  jit += uGlitch*0.06*(rand(vec2(floor(line/6.0), frame)) - 0.5)*step(0.55, rand(vec2(floor(line/12.0), frame+3.0)));
  uv.y = fract(uv.y + uGlitch*uGlitch*0.08*(rand(vec2(frame, 1.0)) - 0.5));
  uv.x += jit;

  // i contorni ripassati dalla videocamera: un filo scuro da una parte e chiaro dall'altra, più forte a destra
  float y = luma(uv);
  float edge = y - 0.6*luma(uv - vec2(1.3*e.x, 0.0)) - 0.4*luma(uv + vec2(1.3*e.x, 0.0));
  y += clamp(edge*0.45, -0.07, 0.07);
  // il colore: in ritardo, largo, e a cavallo di due righe
  vec2 iq = vec2(0.0);
  for (int k = 1; k <= 5; k++)
    iq += toYIQ(texture2D(tDiffuse, uv + vec2(-1.4*float(k), k%2 == 0 ? 0.75 : -0.25)*e).rgb).yz*(k == 5 ? 0.5 : 1.0);
  iq /= 4.5;

  // la grana sta sulle righe del nastro, allungata: tanta nel buio, dove la videocamera alza il volume, poca nel chiaro
  vec2 spot = vec2(floor(uv.x*uRes.x*0.8), line);
  float dark = 1.0 - smoothstep(0.0, 0.55, y);
  y += (rand(spot + frame*vec2(1.7, 3.1)) - 0.5)*mix(0.045, 0.085, dark);
  vec2 blob = floor(spot/vec2(7.0, 2.0)) + frame*vec2(2.3, 1.1);
  iq += (vec2(rand(blob), rand(blob + 31.0)) - 0.5)*mix(0.015, 0.04, dark);
  vec3 col = toRGB(vec3(y, iq*1.15));

  // dove il nastro ha perso un granello: un trattino bianco, ogni tanto
  float hole = rand(vec2(line, frame + 19.0));
  float at = (uv.x - rand(vec2(line, frame + 23.0)))*uRes.x;
  if (hole > 0.99985 && at > 0.0) col += 0.55*exp(-at/14.0);

  col += band*0.12*rand(vec2(spot.x, frame));
  col += uGlitch*0.25*(rand(vec2(line, frame+7.0)) - 0.4);
  col = mix(col, col.brg, uGlitch*0.25*step(0.7, rand(vec2(line, frame+11.0))));
  col *= 0.93 + 0.07*sin(uv.y*uRes.y*3.14159);
  col *= smoothstep(1.15, 0.35, length((vUv - 0.5)*vec2(1.25, 1.0)));
  col = col*0.88 + vec3(0.035, 0.03, 0.045);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export function createVhs(renderer: THREE.WebGLRenderer) {
  const smooth = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const fine =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float');
  /** la scena, con la profondità */
  const raw = new THREE.WebGLRenderTarget(1, 1, {
    type: fine ? THREE.HalfFloatType : THREE.UnsignedByteType,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const open = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  /** quanto è aperto il diaframma: il valore di adesso e quello di prima, che si scambiano */
  let [now, last] = [0, 1].map(
    () => new THREE.WebGLRenderTarget(1, 1, { type: raw.texture.type, depthBuffer: false }),
  ) as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  /** la scena con la luce a posto: qui sopra va l'inventario, poi il nastro */
  const target = new THREE.WebGLRenderTarget(1, 1, smooth);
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
      uEase: { value: 1 },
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
    },
    depthTest: false,
    depthWrite: false,
  });
  const mat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: frag,
    uniforms: {
      tDiffuse: { value: target.texture },
      uTime: { value: 0 },
      uRes: res,
      uGlitch: { value: 0 },
    },
    depthTest: false,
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
      res.value.set(cols, LINES);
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
      irisMat.uniforms.uEase!.value = first ? 1 : 1 - Math.exp(-dt * 2.2);
      irisMat.uniforms.uWide!.value = THREE.MathUtils.lerp(1.4, 1.12, clayShared.uNight.value);
      pass(now, irisMat);
      lightMat.uniforms.tIris!.value = now.texture;
      pass(target, lightMat);
      overlay?.(renderer);
      pass(null, mat);
    },
  };
}
