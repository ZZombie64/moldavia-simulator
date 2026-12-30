import * as THREE from 'three';
import { bridgeLift } from '@game/shared';
import { assetMesh } from '../assets';
import { BRIDGE, EDGE, LAKE_BED, LAKE_WATER, LIFT_SPAN, bridgeHinges } from '../world/navi/layout';
import type { Physics } from '../world/physics';

// Il ponte levatoio che si muove (shared/src/bridge.ts dice quando). Le due campate di fred alle teste del ponte girano
// sul perno coi loro collisori: chi ci sta sopra mentre si alzano finisce in acqua. Il resto del ponte è fermo, cotto nella
// città (world/navi/navi.ts). Col ponte su il lago a piedi non si attraversa: dalla riva del quartiere la corrente
// ributta indietro, da Navi si torna a nuoto ma si perde quello che si ha in mano e nelle borse.

/** alzato del tutto, come la variante «su» del modello */
const ANGLE = (72 * Math.PI) / 180;
/** il perno sta poco sotto la strada */
const HINGE_Y = -0.3;
/** i collisori della campata col ponte giù, rispetto al perno: centro e mezze misure (dal modello, larghi il ponte) */
const WIDE = BRIDGE.half / 3.5;
const DECK = [
  { at: [9, 0.015, 0], half: [9, 0.315, BRIDGE.half] },
  { at: [9, 0.9, 3.35 * WIDE], half: [9, 0.6, 0.15 * WIDE] },
  { at: [9, 0.9, -3.35 * WIDE], half: [9, 0.6, 0.15 * WIDE] },
] as const;
/** la corrente: un muro invisibile appena al largo della riva del quartiere */
const CURRENT_X = BRIDGE.x0 + 22;
/** il largo: chi torna a nuoto da qui in mezzo ci lascia la roba */
const DEEP = { x0: CURRENT_X + 4, x1: BRIDGE.x1 - 30 };

export interface BridgeDeps {
  scene: THREE.Scene;
  phys: Physics;
  night: boolean;
  paid: boolean;
  hour: number;
}

export function createBridge(d: BridgeDeps) {
  const Z = new THREE.Vector3(0, 0, 1);
  const Y = new THREE.Vector3(0, 1, 0);
  const spans = bridgeHinges().map(({ x, yaw }) => {
    const m = assetMesh('ponte-levatoio', { variant: 'giu', stretch: [1, 1, WIDE] });
    // solo la campata: la spalla coi piloni è cotta nella città
    for (const c of [...m.group.children]) if (c !== m.tags.ponte) m.group.remove(c);
    m.group.position.set(x, 0, BRIDGE.z);
    m.group.rotation.y = yaw;
    d.scene.add(m.group);
    return {
      group: m.group,
      deck: m.tags.ponte!,
      hinge: new THREE.Vector3(x, HINGE_Y, BRIDGE.z),
      turn: new THREE.Quaternion().setFromAxisAngle(Y, yaw),
      solids: DECK.map(({ at, half }) => ({
        at: new THREE.Vector3(...at),
        body: d.phys.box(x, -20, BRIDGE.z, half[0], half[1], half[2]),
      })),
    };
  });
  const current = d.phys.box(
    CURRENT_X,
    (LAKE_BED - 1 + 3) / 2,
    (EDGE.north + EDGE.south) / 2,
    0.4,
    (3 - LAKE_BED + 1) / 2,
    (EDGE.south - EDGE.north) / 2 + 6,
  );
  current.setEnabled(false);
  let lift = -1;
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  /** solo Navi: nel colpo il guardiano alza la campata sua, così salendoci sopra si salta */
  const pose = (next: number, naviOnly = false) => {
    if (next === lift) return;
    lift = next;
    // parte e arriva piano
    const full = ANGLE * lift * lift * (3 - 2 * lift);
    for (const s of spans) {
      const angle = naviOnly && s.hinge.x < BRIDGE.x1 ? 0 : full;
      s.deck.rotation.z = angle;
      q.setFromAxisAngle(Z, angle).premultiply(s.turn);
      for (const c of s.solids) {
        p.copy(c.at).applyQuaternion(q).add(s.hinge);
        c.body.setTranslation(p);
        c.body.setRotation(q);
      }
    }
  };
  pose(bridgeLift(d.night, d.paid, d.hour));
  /** la garitta del guardiano, sulla testa di Navi */
  const hut = (() => {
    const at = assetMesh('ponte-levatoio', { variant: 'fermo', stretch: [1, 1, WIDE] }).anchors[
      'garitta'
    ]!.clone();
    return at.applyAxisAngle(Y, Math.PI).add(new THREE.Vector3(BRIDGE.x1, 1.3, BRIDGE.z));
  })();

  return {
    hut,
    /** quanto è alzato: 0 giù, 1 su */
    get lift() {
      return lift;
    },
    /** forced: nel colpo in banca comanda la missione, non l'orologio */
    update(paid: boolean, hour: number, feet: THREE.Vector3, forced?: number, afloat = false) {
      pose(forced ?? bridgeLift(d.night, paid, hour), forced !== undefined);
      // la corrente ferma solo chi parte dal quartiere: chi torna da Navi passa
      // in barca nemmeno (docs/porto.md)
      // nel colpo niente corrente: si torna saltando, e non deve chiudersi addosso all'auto
      current.setEnabled(forced === undefined && !afloat && lift > 0.5 && feet.x < CURRENT_X - 0.5);
    },
    /** nell'acqua alta, col ponte su: si nuota, e la roba va a fondo */
    swimming: (feet: THREE.Vector3) =>
      lift > 0.5 && feet.y < LAKE_WATER - 0.6 && feet.x > DEEP.x0 && feet.x < DEEP.x1,
    /** davanti alla testa del ponte dalla parte del quartiere, col ponte su */
    waiting: (feet: THREE.Vector3) =>
      lift > 0.5 &&
      feet.x > BRIDGE.x0 - 8 &&
      feet.x < CURRENT_X &&
      Math.abs(feet.z - BRIDGE.z) < BRIDGE.half + 6,
    /** la metà della campata dalla parte del quartiere: da lì viene il rumore dei cavi */
    noiseAt: new THREE.Vector3(BRIDGE.x0 + LIFT_SPAN, 1, BRIDGE.z),
    dispose() {
      for (const s of spans) {
        d.scene.remove(s.group);
        for (const c of s.solids) d.phys.world.removeCollider(c.body, false);
      }
      d.phys.world.removeCollider(current, false);
    },
  };
}
