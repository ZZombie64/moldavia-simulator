import * as THREE from 'three';
import { clayMaterial, type RGB } from './clay';
import { quality } from './quality';

// Tutto il fumo e tutta la polvere del gioco: spari, sigarette, marmitte, ruote, passi, intonaco, lacrimogeno,
// nebbiolina rossa. Un disegno solo a istanze. Ogni sbuffo è un grumo di plastilina con la luce vera (la torcia lo
// prende, il lampo lo accende) ma sfumato ai bordi: si apre, rallenta, si sfilaccia e sparisce. Non fa ombra e non
// copre chi ci sta dentro: a mezzo metro dagli occhi non si vede.
// Il materiale è quello di clay.ts con poche righe cambiate qui: se là cambia una di quelle righe, si ferma tutto
// all'avvio e lo dice.

/** quanti sbuffi insieme: oltre, il più vecchio lascia il posto */
const MAX = { low: 110, full: 340 };
/** il grumo del modello è largo così */
const LUMP = 0.34;

export interface Puff {
  /** quanto è largo quando nasce e quando sparisce (m) */
  from: number;
  to: number;
  /** quanto dura (s) */
  life: number;
  vel: THREE.Vector3;
  color?: RGB;
  /** quanto è fitto appena nato, 0–1 */
  thick?: number;
  /** m/s²: il fumo caldo sale, la polvere (negativo) scende */
  lift?: number;
  /** quanto lo frena l'aria */
  drag?: number;
  /** a che altezza c'è terra: ci si stende sopra invece di passarci attraverso */
  floor?: number;
  /** schiacciato: 1 tondo, 0.5 basso e largo */
  flat?: number;
  /** quanto resta un banco pieno invece di sfilacciarsi, 0–1 */
  whole?: number;
  /** conta per il gioco (il lacrimogeno): si vede tutto anche con la grafica bassa */
  must?: boolean;
}
interface Live extends Puff {
  at: THREE.Vector3;
  t: number;
  spin: number;
  turn: THREE.Euler;
}

const SMOKE: RGB = [0.74, 0.73, 0.71];

/** una riga dello shader della plastilina cambiata con un'altra */
const swap = (src: string, from: string, to: string) => {
  if (!src.includes(from)) throw new Error(`fumo: in clay.ts non c'è più «${from}»`);
  return src.replace(from, to);
};

function smokeMaterial() {
  const m = clayMaterial({ amp: 0.022, freq: 7, opacity: 0.5 });
  const vary = 'varying vec3 vN; varying vec3 vW; varying vec3 vQ; varying vec3 vTint;';
  m.vertexShader = swap(
    swap(
      m.vertexShader,
      vary,
      `${vary}\nattribute vec2 fade; varying vec2 vFade; varying vec3 vLump;`,
    ),
    'vTint = vec3(1.0);',
    `vTint = vec3(1.0);
  vFade = fade;
  vLump = position*11.0 + vec3(3.7, 1.9, 5.3)*float(gl_InstanceID % 97);`,
  );
  m.fragmentShader = swap(
    swap(
      swap(m.fragmentShader, vary, `${vary}\nvarying vec2 vFade; varying vec3 vLump;`),
      'if (uGrain > 0.5) {',
      'if (false) {',
    ),
    'gl_FragColor = vec4(col, uAlpha);',
    /* glsl */ `
  // il bordo sfuma, e col tempo si aprono i buchi: prima si sfilaccia, poi non c'è più
  float face = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
  float wisp = 0.5 + 0.36*snoise(vLump) + 0.18*snoise(vLump*2.6);
  float a = vFade.x*smoothstep(0.22, 0.9, face)*smoothstep(vFade.y - 0.35, vFade.y + 0.3, wisp);
  // attaccato agli occhi sarebbe un muro
  a *= smoothstep(0.2, 1.0, gone);
  if (a < 0.006) discard;
  gl_FragColor = vec4(col, a);`,
  );
  return m;
}

/** lump: il grumo, da Blender (`lampo-sparo` fumo) */
export function createSmoke(scene: THREE.Scene, lump: THREE.BufferGeometry) {
  const geo = lump.clone();
  const fade = new THREE.InstancedBufferAttribute(new Float32Array(MAX.full * 2), 2);
  fade.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('fade', fade);
  const mesh = new THREE.InstancedMesh(geo, smokeMaterial(), MAX.full);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX.full * 3), 3);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.name = 'fumo';
  mesh.count = 0;
  mesh.frustumCulled = false;
  // niente ombre, e sopra i vetri
  mesh.userData.backdrop = true;
  mesh.renderOrder = 2;
  scene.add(mesh);

  const live: Live[] = [];
  /** aria che si muove (m/s): fuori un filo, in casa ferma */
  const wind = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();

  return {
    wind,
    puff(at: THREE.Vector3, o: Puff) {
      const low = !quality().grain;
      // con la grafica bassa ne nasce uno ogni due
      if (low && !o.must && Math.random() < 0.5) return;
      if (live.length >= (low ? MAX.low : MAX.full)) {
        const old = live.findIndex((p) => !p.must);
        live.splice(Math.max(0, old), 1);
      }
      live.push({
        ...o,
        at: at.clone(),
        vel: o.vel.clone(),
        t: 0,
        spin: (Math.random() - 0.5) * 1.6,
        turn: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      });
    },
    update(dt: number) {
      let n = 0;
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i]!;
        p.t += dt;
        if (p.t >= p.life) live.splice(i, 1);
      }
      for (const p of live) {
        const k = p.t / p.life;
        const slow = Math.exp(-(p.drag ?? 2.4) * dt);
        p.vel.multiplyScalar(slow);
        p.vel.y += (p.lift ?? 0.25) * dt;
        p.at.addScaledVector(p.vel, dt).addScaledVector(wind, dt * Math.min(1, p.t));
        const size = p.from + (p.to - p.from) * (1 - (1 - k) ** 2);
        const flat = p.flat ?? 1;
        if (p.floor !== undefined && p.at.y < p.floor + size * flat * 0.3) {
          p.at.y = p.floor + size * flat * 0.3;
          p.vel.y = Math.max(0, p.vel.y);
        }
        p.turn.y += p.spin * dt;
        s.set(1, flat, 1).multiplyScalar(size / LUMP);
        // chi sta basso gira solo su se stesso, se no si alzerebbe di taglio
        if (flat < 1) q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, p.turn.y);
        else q.setFromEuler(p.turn);
        mesh.setMatrixAt(n, m.compose(p.at, q, s));
        const c = p.color ?? SMOKE;
        mesh.instanceColor!.setXYZ(n, c[0], c[1], c[2]);
        fade.setXY(
          n,
          (p.thick ?? 0.5) * Math.min(1, p.t * 14 + 0.25) * (1 - k * k),
          THREE.MathUtils.lerp(0.22 + k * 0.75, -0.15 + k * 0.4, p.whole ?? 0),
        );
        n++;
      }
      mesh.count = n;
      mesh.visible = n > 0;
      if (!n) return;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = fade.needsUpdate = true;
    },
    clear() {
      live.length = 0;
    },
    /** per le prove */
    get count() {
      return live.length;
    },
  };
}

export type Smoke = ReturnType<typeof createSmoke>;
