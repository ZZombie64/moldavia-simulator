import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { L } from '@game/shared';
import { assetMesh } from '../assets';
import type { Stairwell } from '../world/city/building';
import type { Physics } from '../world/physics';

// La scala crollata (docs/design.md, «Tipi di scala»): una rampa a metà palazzo è venuta giù e al piede del mucchio
// di macerie, larga quanto la rampa, c'è la barricata di rottami. Intera chiude tutto; il Forte la sfonda tenendo
// premuto E (lungo, room.barricade) e da lì resta aperta per tutti fino alla notte dopo: dal buco in mezzo
// si sale sulle macerie. Le macerie si scavalcano solo a mani vuote: con qualcosa in braccio o trascinato il
// buco per te resta chiuso (un urto solo nella tua fisica), e la roba pesante va calata dal balcone. La rampa crollata e il cartello sono nella città (stairwell.ts), qui solo
// quello che cambia nella notte.

/**
 * quanto ci mette il Forte a sfondarla, e quanto rumore fa al secondo (Phil, 22 dicembre: a 8 era troppo)
 * [proposta, i numeri]
 */
export const BARRICADE_TIME = 12;
export const BARRICADE_NOISE = 2;
/** da quanto vicino alla faccia della barricata si può lavorarci */
const REACH = 1.3;
/**
 * mezza larghezza, altezza e mezza profondità della barricata; mezzo buco della sfondata; alto il buco. Il buco del
 * modello è alto 2,1, l'urto sopra parte da 2,5: nel buco si sale già sui primi gradoni delle macerie
 */
const BW = 0.7,
  BH = 2.8,
  BD = 0.4,
  GAP = 0.5,
  HOLE = 2.5;

interface Barricade {
  bi: number;
  /** al centro della base, al piede delle macerie */
  at: THREE.Vector3;
  whole: THREE.Object3D;
  broken: THREE.Object3D;
  /** l'urto della barricata intera */
  wall: RAPIER.Collider;
  /** gli urti della sfondata: ai lati e sopra il buco */
  rest: RAPIER.Collider[];
  /** l'urto che chiude il buco per chi ha le mani piene */
  hands: RAPIER.Collider;
  down: boolean;
}

export interface BarricadeDeps {
  scene: THREE.Scene;
  wells: Stairwell[];
  phys: Physics;
}

export function createBarricades(d: BarricadeDeps) {
  const list: Barricade[] = [];
  for (const w of d.wells) {
    if (!w.collapse) continue;
    const at = w.collapse.barricade;
    const mesh = (variant: string) => {
      const m = assetMesh('barricata-rottami', { variant });
      m.group.position.copy(at);
      // il davanti del modello (+x) guarda il pianerottolo, verso il fronte del palazzo (+z)
      m.group.rotation.y = -Math.PI / 2;
      d.scene.add(m.group);
      return m.group;
    };
    const box = (dx: number, y0: number, y1: number, hx: number) =>
      d.phys.box(at.x + dx, at.y + (y0 + y1) / 2, at.z, hx, (y1 - y0) / 2, BD);
    const half = (BW - GAP) / 2;
    list.push({
      bi: w.bi,
      at,
      whole: mesh('intera'),
      broken: mesh('sfondata'),
      wall: box(0, 0, BH, BW),
      rest: [box(-(GAP + half), 0, BH, half), box(GAP + half, 0, BH, half), box(0, HOLE, BH, GAP)],
      hands: box(0, 0, HOLE, GAP),
      down: false,
    });
  }
  const show = (b: Barricade) => {
    b.whole.visible = !b.down;
    b.broken.visible = b.down;
    b.wall.setEnabled(!b.down);
    for (const c of b.rest) c.setEnabled(b.down);
    b.hands.setEnabled(b.down && full);
  };
  let full = false;
  for (const b of list) show(b);
  /** la barricata intera che ho davanti, a portata di mano (da tutte e due le parti) */
  const facing = (p: THREE.Vector3) =>
    list.find(
      (b) =>
        !b.down &&
        Math.abs(p.x - b.at.x) < BW &&
        Math.abs(p.z - b.at.z) < BD + REACH &&
        p.y > b.at.y - 1.2 &&
        p.y < b.at.y + 1,
    ) ?? null;
  /** sono davanti al buco della barricata sfondata (da una parte o dall'altra) */
  const atHole = (p: THREE.Vector3) =>
    list.find(
      (b) =>
        b.down &&
        Math.abs(p.x - b.at.x) < GAP + 0.5 &&
        Math.abs(p.z - b.at.z) < BD + 0.9 &&
        p.y > b.at.y - 0.5 &&
        p.y < b.at.y + 1.4,
    ) ?? null;

  return {
    list,
    /** dal mondo del server: quali sono sfondate */
    sync(down: readonly number[] | undefined) {
      const changed: number[] = [];
      for (const b of list) {
        const now = !!down?.includes(b.bi);
        if (now === b.down) continue;
        b.down = now;
        show(b);
        changed.push(b.bi);
      }
      return changed;
    },
    /** il numero del palazzo della barricata intera che ho davanti, o null */
    facing(p: THREE.Vector3) {
      return facing(p)?.bi ?? null;
    },
    /** con le mani piene il mucchio non si scavalca: il muro invisibile c'è solo per me, nella mia fisica */
    update(handsFull: boolean) {
      if (handsFull === full) return;
      full = handsFull;
      for (const b of list) show(b);
    },
    /** cosa scrivere a schermo lì vicino */
    prompt(p: THREE.Vector3, strong: boolean, handsFull: boolean) {
      if (facing(p))
        return strong
          ? L(
              'TIENI E · sfonda la barricata (fa un po’ di rumore)',
              'HOLD E · smash the barricade (a bit noisy)',
              'MANTÉN E · revienta la barricada (hace algo de ruido)',
            )
          : L(
              'Una barricata di rottami: la sfonda solo il Forte',
              'A junk barricade: only the Muscle can smash it',
              'Una barricada de trastos: solo la revienta el Forzudo',
            );
      if (handsFull && atHole(p))
        return L(
          'Con le mani piene dalle macerie non si passa: la roba va calata dal balcone',
          'You can’t climb the rubble with your hands full: lower the loot from a balcony',
          'Con las manos llenas no se pasa por los escombros: baja el botín por un balcón',
        );
      return '';
    },
    /** dove fa rumore chi la sfonda (per i suoni degli altri) */
    at(bi: number) {
      return list.find((b) => b.bi === bi)?.at ?? null;
    },
    dispose() {
      for (const b of list) {
        d.scene.remove(b.whole, b.broken);
        for (const c of [b.wall, ...b.rest, b.hands]) d.phys.world.removeCollider(c, false);
      }
    },
  };
}
