import * as THREE from 'three';
import { assetMesh } from '../assets';
import { inHand, raiseArm } from '../assets/gente';

// L'arma in mano a un civile (abitanti armati, nonno del capanno, guardie dell'ufficio): più grande del vero e con un
// luccichio sulla canna, perché si capisca da lontano e al buio che è armato. Fermo o in giro la tiene davanti al
// petto; quando mira la porta alla spalla, la canna segue il bersaglio e il luccichio diventa rosso.

export type CivilGunKind = 'pistolaVecchia' | 'fucileCaccia';
type Tags = Record<string, THREE.Group>;

const LOOK: Record<CivilGunKind, { scale: number; grip: [number, number] }> = {
  pistolaVecchia: { scale: 2, grip: [-0.07, 0.062] },
  fucileCaccia: { scale: 1.2, grip: [-0.21, 0.125] },
};

let star: THREE.Texture | null = null;
/** una stellina a quattro punte, chiara al centro */
function starTexture() {
  if (star) return star;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const halo = g.createRadialGradient(32, 32, 0, 32, 32, 20);
  halo.addColorStop(0, 'rgba(255,255,255,1)');
  halo.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#fff';
  for (const [w, h] of [
    [3, 31],
    [31, 3],
  ] as const) {
    g.beginPath();
    g.moveTo(32 - w, 32);
    g.lineTo(32, 32 - h);
    g.lineTo(32 + w, 32);
    g.lineTo(32, 32 + h);
    g.fill();
  }
  return (star = new THREE.CanvasTexture(c));
}

/** le braccia quando mira: un po' sopra le spalle */
const RAISE = 1.85;

const want = new THREE.Quaternion();
const turn = new THREE.Euler();
const at = new THREE.Vector3();
const eye = new THREE.Vector3();

/** mette l'arma in mano; null se il modello non ha le mani */
export function civilGun(tags: Tags, kind: CivilGunKind) {
  const { scale, grip } = LOOK[kind];
  const long = kind === 'fucileCaccia';
  const model = assetMesh(`bottino-${kind}`);
  model.group.position.set(-grip[0], -grip[1], 0);
  const obj = new THREE.Group();
  obj.add(model.group);
  obj.scale.setScalar(scale);
  if (!inHand(tags, obj)) return null;
  const tip = (model.anchors['bocca'] ?? new THREE.Vector3()).clone().add(model.group.position);
  const mat = new THREE.SpriteMaterial({
    map: starTexture(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glint = new THREE.Sprite(mat);
  glint.position.copy(tip).setX(tip.x + 0.02);
  obj.add(glint);
  // non luccicano tutte insieme
  const phase = Math.random() * 3;
  const arm = tags['braccio-d']!,
    elbow = tags['avambraccio-d']!;
  /** gira l'arma rispetto al corpo (canna in avanti = 0), qualunque cosa faccia il braccio */
  const point = (up: number, side: number) => {
    // la canna del modello guarda +x, il corpo guarda −z
    want.setFromEuler(turn.set(0, Math.PI / 2 + side, up, 'YZX'));
    obj.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert().multiply(want);
  };
  let bright = 0;
  // da vicino non copre la faccia, da lontano resta un puntino che si nota
  glint.onBeforeRender = (_r, _s, camera) => {
    const far = glint
      .getWorldPosition(at)
      .distanceTo(eye.setFromMatrixPosition(camera.matrixWorld));
    glint.scale.setScalar((bright * THREE.MathUtils.clamp(far * 0.22, 0.12, 1.6)) / scale);
    glint.updateMatrixWorld();
  };
  /** il luccichio, in metri a cinque passi */
  const shine = (size: number, red: number) => {
    glint.visible = size > 0.01;
    bright = size;
    mat.color.setRGB(1, 1 - red * 0.75, 0.85 - red * 0.75);
  };
  shine(0, 0);

  return {
    obj,
    /** in giro, o fermo: il fucile di traverso sul petto con due mani, la pistola pronta davanti */
    carry() {
      if (long) {
        arm.rotation.set(0.35, 0, 0.1);
        elbow.rotation.x = 1.15;
        raiseArm(tags, 's', 1.35, -0.3);
        point(0.62, 0.95);
      } else {
        arm.rotation.set(0.3, 0, 0.05);
        elbow.rotation.x = 1.2;
        point(0.12, 0.1);
      }
      // ogni tanto la canna prende la luce
      const t = (performance.now() / 1000 + phase) % 2.4;
      shine(t < 0.5 ? 0.34 * Math.sin((t / 0.5) * Math.PI) : 0, 0);
    },
    /** punta: `up` = quanto in su o in giù (rad), `k` 0–1 quanto manca allo sparo */
    aim(up: number, k: number) {
      const left = tags['braccio-s'],
        fore = tags['avambraccio-s'];
      if (long) {
        // il calcio alla spalla: destra piegata sull'impugnatura, sinistra tesa sotto le canne
        arm.rotation.set(0.95 + up * 0.5, 0.35, 0, 'YXZ');
        elbow.rotation.set(1.15 + up * 0.5, 0, 0);
        left?.rotation.set(1.6 + up, -0.55, 0, 'YXZ');
        fore?.rotation.set(0.15, 0, 0);
      } else {
        // la pistola a due mani, davanti alla faccia
        arm.rotation.set(RAISE + up, 0.5, 0, 'YXZ');
        elbow.rotation.set(0, 0, 0);
        left?.rotation.set(RAISE - 0.06 + up, -0.62, 0, 'YXZ');
        fore?.rotation.set(0, 0, 0);
      }
      point(up, 0);
      const blink = 0.75 + 0.25 * Math.sin((performance.now() / 1000) * (12 + 22 * k));
      shine((0.55 + 0.45 * k) * blink, k);
    },
    /** lungo il fianco: il braccio lo muove chi cammina */
    low() {
      obj.rotation.set(0, -Math.PI / 2, -Math.PI / 2);
      shine(0, 0);
    },
    /** la bocca della canna, nel mondo */
    muzzle() {
      obj.updateWorldMatrix(true, false);
      return obj.localToWorld(tip.clone());
    },
    drop() {
      obj.removeFromParent();
      mat.dispose();
    },
  };
}
export type CivilGun = NonNullable<ReturnType<typeof civilGun>>;
