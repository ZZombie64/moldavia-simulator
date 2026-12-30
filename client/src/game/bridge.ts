import * as THREE from 'three';
import { bridgeLift } from '@game/shared';
import { assetMesh } from '../assets';
import { BRIDGE, EDGE, LAKE_BED, LAKE_WATER, LIFT_SPAN, bridgeHinges } from '../world/navi/layout';
import type { Physics } from '../world/physics';

// Il ponte levatoio che si muove (shared/src/bridge.ts dice quando). Si alza solo la campata dalla parte di Navi [deciso da
// Phil, 30 dicembre], sul perno coi suoi collisori: chi ci sta sopra scivola a Navi o salta di qua. Quella del quartiere
// resta giù, e il resto è fermo, cotto nella città (world/navi/navi.ts). Col ponte su il lago non si attraversa: a chi viene
// dal quartiere, dalla riva o cadendo dal ponte, la corrente non lascia toccare Navi. Da Navi si torna a nuoto, ma si perde
// quello che si ha in mano e nelle borse.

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
/** la corrente: un muro invisibile appena al largo della riva del quartiere, sotto il ponte (sopra si cammina) */
const CURRENT_X = BRIDGE.x0 + 22;
/** il varco che si apre: da qui a Navi. Ai suoi lati e prima, in acqua, la corrente ferma chi è caduto dal ponte */
const GAP_X = BRIDGE.x1 - LIFT_SPAN;
const GAP_HALF = BRIDGE.half + 1;
/** la corrente arriva fin qui: sotto la strada del ponte */
const CURRENT_TOP = -0.9;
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
  const water = (x0: number, x1: number, z0: number, z1: number) => {
    const c = d.phys.box(
      (x0 + x1) / 2,
      (LAKE_BED - 1 + CURRENT_TOP) / 2,
      (z0 + z1) / 2,
      (x1 - x0) / 2,
      (CURRENT_TOP - LAKE_BED + 1) / 2,
      (z1 - z0) / 2,
    );
    c.setEnabled(false);
    return c;
  };
  const [north, south] = [EDGE.north - 6, EDGE.south + 6];
  const [gap0, gap1] = [BRIDGE.z - GAP_HALF, BRIDGE.z + GAP_HALF];
  const shoreCurrent = water(CURRENT_X - 0.4, CURRENT_X + 0.4, north, south);
  const naviCurrent = [
    water(GAP_X - 1.4, GAP_X - 0.6, north, gap0),
    water(GAP_X - 1.4, GAP_X - 0.6, gap1, south),
    water(GAP_X - 1, BRIDGE.x1, gap0 - 0.8, gap0),
    water(GAP_X - 1, BRIDGE.x1, gap1, gap1 + 0.8),
    water(BRIDGE.x1 - 1, BRIDGE.x1, gap0, gap1),
  ];
  /** l'ultima terra toccata: a chi viene da Navi la corrente non fa niente */
  let fromNavi = false;
  /** le transenne della milizia davanti al varco, per chi arriva dal quartiere */
  const fence = new THREE.Group();
  const fenceSolids = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((i) => {
    const z = BRIDGE.z + i * 2.75;
    const m = assetMesh('transenna-milizia', {}).group;
    m.position.set(GAP_X - 2, 0, z);
    fence.add(m);
    const c = d.phys.box(GAP_X - 2, 0.55, z, 0.25, 0.55, 1.2);
    c.setEnabled(false);
    return c;
  });
  fence.visible = false;
  d.scene.add(fence);
  let lift = -1;
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const pose = (next: number) => {
    if (next === lift) return;
    lift = next;
    // parte e arriva piano
    const full = ANGLE * lift * lift * (3 - 2 * lift);
    for (const s of spans) {
      const angle = s.hinge.x < BRIDGE.x1 ? 0 : full;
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
      pose(forced ?? bridgeLift(d.night, paid, hour));
      // all'asciutto di là (la banchina, una nave), o di nuovo sulla riva del quartiere
      const overGap = Math.abs(feet.z - BRIDGE.z) < GAP_HALF && feet.x < BRIDGE.x1;
      if (feet.x > GAP_X + 6 && feet.y > LAKE_WATER + 0.9 && !overGap) fromNavi = true;
      else if (feet.x < BRIDGE.x0 + 4) fromNavi = false;
      // la corrente ferma solo chi parte dal quartiere: chi torna da Navi passa, e in barca nemmeno (docs/porto.md)
      // nel colpo niente corrente: si torna saltando, e non deve chiudersi addosso all'auto
      const pulls = forced === undefined && !afloat && lift > 0.5 && !fromNavi;
      shoreCurrent.setEnabled(pulls && feet.x < CURRENT_X - 0.5);
      for (const c of naviCurrent) c.setEnabled(pulls);
      // le transenne sull'orlo, quando il ponte è su del tutto: prima di là si può ancora saltare
      const shut = forced === undefined && lift === 1;
      if (shut === fence.visible) return;
      fence.visible = shut;
      for (const c of fenceSolids) c.setEnabled(shut);
    },
    /** nell'acqua alta, col ponte su: si nuota, e la roba va a fondo */
    swimming: (feet: THREE.Vector3) =>
      lift > 0.5 && feet.y < LAKE_WATER - 0.6 && feet.x > DEEP.x0 && feet.x < DEEP.x1,
    /** sul ponte dalla parte del quartiere, o alla sua testa, con la campata di Navi su */
    waiting: (feet: THREE.Vector3) =>
      lift > 0.5 &&
      !fromNavi &&
      feet.x > BRIDGE.x0 - 8 &&
      feet.x < BRIDGE.x1 &&
      Math.abs(feet.z - BRIDGE.z) < BRIDGE.half + 6,
    /** la campata di Navi: da lì viene il rumore dei cavi */
    noiseAt: new THREE.Vector3(GAP_X + LIFT_SPAN / 2, 1, BRIDGE.z),
    dispose() {
      for (const s of spans) {
        d.scene.remove(s.group);
        for (const c of s.solids) d.phys.world.removeCollider(c.body, false);
      }
      d.scene.remove(fence);
      for (const c of [shoreCurrent, ...naviCurrent, ...fenceSolids])
        d.phys.world.removeCollider(c, false);
    },
  };
}
