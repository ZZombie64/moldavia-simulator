import * as THREE from 'three';
import { settings } from '../ui/settings';

// La scena viene resa a 240 righe (di più, se lo chiedono le impostazioni) e poi passata da qui: crominanza sbavata e in ritardo,
// righe che tremano, banda di tracking, disturbo del cambio testina in basso, grana, vignetta.

const frag = /* glsl */ `
uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; uniform float uGlitch; uniform float uVhs;
varying vec2 vUv;
float rand(vec2 co){ return fract(sin(dot(co, vec2(12.9898,78.233)))*43758.5453); }
vec3 toYIQ(vec3 c){ return vec3(dot(c,vec3(0.299,0.587,0.114)), dot(c,vec3(0.596,-0.274,-0.322)), dot(c,vec3(0.211,-0.523,0.312))); }
vec3 toRGB(vec3 c){ return vec3(c.x+0.956*c.y+0.621*c.z, c.x-0.272*c.y-0.647*c.z, c.x-1.106*c.y+1.703*c.z); }
void main(){
  vec2 uv = vUv;
  float line = floor(uv.y*uRes.y);
  float frame = floor(uTime*30.0);
  float jit = (rand(vec2(line, frame)) - 0.5)*0.0018*uVhs;
  float bandY = fract(uTime*0.05 + 0.35);
  float band = 1.0 - smoothstep(0.0, 0.025, abs(uv.y - bandY));
  jit += uVhs*band*0.012*(rand(vec2(line, frame+1.0)) - 0.3);
  if (uv.y < 0.03) jit += uVhs*(0.03 - uv.y)*0.9*(0.6 + rand(vec2(line, frame)));
  // disturbo forte (urti, porte sfondate, arresti): righe strappate e immagine che salta
  jit += uGlitch*0.06*(rand(vec2(floor(line/6.0), frame)) - 0.5)*step(0.55, rand(vec2(floor(line/12.0), frame+3.0)));
  uv.y = fract(uv.y + uGlitch*uGlitch*0.08*(rand(vec2(frame, 1.0)) - 0.5));
  uv.x += jit;

  float y = toYIQ(texture2D(tDiffuse, uv).rgb).x;
  vec2 cs = vec2(1.6/uRes.x, 0.0);
  vec2 iq = vec2(0.0);
  for (int k = 1; k <= 4; k++) iq += toYIQ(texture2D(tDiffuse, uv - cs*float(k)).rgb).yz;
  iq /= 4.0;
  // nastro pulito: il colore del punto, senza la sbavatura
  iq = mix(toYIQ(texture2D(tDiffuse, uv).rgb).yz, iq*1.15, uVhs);
  vec3 col = toRGB(vec3(y, iq));

  col += uVhs*band*0.12*rand(vec2(uv.x*uRes.x, frame));
  col += uGlitch*0.25*(rand(vec2(uv.y*uRes.y, frame+7.0)) - 0.4);
  col = mix(col, col.brg, uGlitch*0.25*step(0.7, rand(vec2(line, frame+11.0))));
  col += (rand(uv*uRes + uTime) - 0.5)*0.07*uVhs;
  col *= 1.0 - uVhs*0.07*(1.0 - sin(uv.y*uRes.y*3.14159));
  col *= mix(1.0, smoothstep(1.15, 0.35, length((vUv - 0.5)*vec2(1.25, 1.0))), uVhs);
  col = mix(col, col*0.88 + vec3(0.035, 0.03, 0.045), uVhs);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export function createVhs(renderer: THREE.WebGLRenderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });
  const mat = new THREE.ShaderMaterial({
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: frag,
    uniforms: {
      tDiffuse: { value: target.texture },
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2() },
      uGlitch: { value: 0 },
      uVhs: { value: 1 },
    },
    depthTest: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const postCam = new THREE.Camera();

  let glitch = 0;
  let size = [1, 1];
  const fit = () => {
    const lines = settings.lines;
    const cols = Math.round((lines * size[0]!) / size[1]!);
    target.setSize(cols, lines);
    mat.uniforms.uRes!.value.set(cols, lines);
  };
  return {
    /** un colpo di disturbo che si spegne da solo */
    glitch(amount: number) {
      if (settings.glitch) glitch = Math.max(glitch, amount);
    },
    resize(w: number, h: number) {
      size = [w, h];
      fit();
    },
    /** cambiate le impostazioni: righe dell'immagine e quanto è rovinato il nastro */
    apply() {
      mat.uniforms.uVhs!.value = settings.vhs;
      fit();
    },
    /** overlay: si disegna sopra la scena prima del filtro (l'inventario, anche lui in VHS) */
    render(
      scene: THREE.Scene,
      camera: THREE.Camera,
      time: number,
      overlay?: (r: THREE.WebGLRenderer) => void,
    ) {
      mat.uniforms.uTime!.value = time;
      glitch = Math.max(0, glitch - 0.025);
      mat.uniforms.uGlitch!.value = glitch;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      overlay?.(renderer);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCam);
    },
  };
}
