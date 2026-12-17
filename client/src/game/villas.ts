import * as THREE from 'three';
import { L } from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import type { VillaInfo } from '../world/apartments/villa';

// Le villette nel gioco (docs/design.md, «Le villette», colpo 1: dalla cantina). La casa è un appartamento come gli
// altri (world/apartments/villa.ts); qui c'è quello che ha in più:
// - la finestrella della cantina: ci si passa accucciati e a mani libere (la roba in tasca e nelle borse sì),
//   strisciando; si entra «in silenzio»: la casa è aperta (la roba si prende) ma la porta resta chiusa
//   (`shut` sul server) finché qualcuno non tira il chiavistello da dentro;
// - la botola fra la cantina e la cucina: si scende e si sale con la scala a pioli;
// - il televisore del nonno, sempre acceso: copre il rumore nel soggiorno;
// - il cane alla catena in cortile: abbaia a chi gli entra nel cerchio della catena (non a Fred) e sveglia la casa.

/** quanto si sente in casa il rumore fatto in cantina */
export const VILLA_CELLAR_HEARING = 0.15;
/** quanto del rumore passa sopra il televisore acceso, vicino al televisore [proposta] */
const TV_MASK = 0.5;
const TV_REACH = 4.5;
/** il cerchio della catena: lì dentro il cane ti salta addosso e abbaia */
const CHAIN = 2.8;
/** ogni quanto abbaia (s), e quanto sveglia chi dorme in casa ogni volta [proposta] */
const BARK_EVERY = 1.4;
export const BARK_DISTURB = 2.5;

export type VillaAct = 'dentro' | 'fuori' | 'giu' | 'su' | 'chiavistello';

export function createVillas(scene: THREE.Scene, list: VillaInfo[], isDay: boolean) {
  const byApt = new Map(list.map((v) => [v.apt, v]));
  // i cani alla catena: di notte fuori dalla cuccia
  const dogs = list.map((v) => {
    const g = assetMesh('cane-cortile').group;
    g.position.copy(v.dog);
    g.rotation.y = v.dogYaw;
    g.visible = !isDay;
    scene.add(g);
    return { v, g, barkIn: 0, yaw: v.dogYaw };
  });
  /** dove si guarda per strisciare e per la botola */
  const winPoint = (v: VillaInfo) => v.windowOut.clone().lerp(v.hatch, 0.25).setY(0.3);

  return {
    of: (apt: string) => byApt.get(apt),
    /** il televisore acceso copre il rumore vicino (1 = niente, meno = copre) */
    tvMask(v: VillaInfo, p: THREE.Vector3) {
      return Math.abs(p.y - v.tv.y) < 1.5 && Math.hypot(p.x - v.tv.x, p.z - v.tv.z) < TV_REACH
        ? TV_MASK
        : 1;
    },
    /**
     * Cosa posso fare lì dove sono: strisciare dentro o fuori dalla finestrella, scendere o salire dalla
     * botola. look(p, reach) dice se sto guardando quel punto
     */
    target(feet: THREE.Vector3, look: (p: THREE.Vector3, reach: number) => boolean) {
      for (const v of list) {
        if (feet.distanceToSquared(v.windowOut) < 2.6 && look(winPoint(v), 2.2))
          return { villa: v, what: 'dentro' as VillaAct, point: winPoint(v) };
        if (v.inCellar(feet)) {
          if (feet.distanceToSquared(v.windowIn) < 4 && look(winPoint(v), 2.6))
            return { villa: v, what: 'fuori' as VillaAct, point: winPoint(v) };
          // si guarda su, verso il buco della botola in cima alla scala
          const ladder = v.hatch.clone().setY(v.hatch.y - 0.4);
          if (feet.distanceToSquared(v.hatchDown) < 2.2 && look(ladder, 2.6))
            return { villa: v, what: 'su' as VillaAct, point: ladder };
        }
        const lid = v.hatch;
        if (v.inHouse(feet) && feet.distanceToSquared(lid) < 2.2 && look(lid, 2.2))
          return { villa: v, what: 'giu' as VillaAct, point: lid };
      }
      return null;
    },
    /** la scritta per E */
    prompt(what: VillaAct, crouching: boolean, busy: boolean) {
      if (busy && (what === 'dentro' || what === 'fuori'))
        return L(
          'Con le mani piene dalla finestrella non si passa',
          'You can’t get through the little window with your hands full',
        );
      switch (what) {
        case 'dentro':
          return crouching
            ? L('E · striscia dentro dalla finestrella', 'E · crawl in through the cellar window')
            : L('Accucciati per passare dalla finestrella', 'Crouch to get through the window');
        case 'fuori':
          return L('E · striscia fuori dalla finestrella', 'E · crawl out through the window');
        case 'giu':
          return L('E · apri la botola e scendi in cantina', 'E · open the hatch, go down');
        case 'su':
          return L('E · sali in cucina dalla botola', 'E · climb up through the hatch');
        case 'chiavistello':
          return L(
            'E · tira il chiavistello e apri la porta',
            'E · slide the bolt and open the door',
          );
      }
    },
    /** dove si arriva (e verso dove si guarda) */
    landing(v: VillaInfo, what: VillaAct) {
      switch (what) {
        case 'dentro':
          return { at: v.windowIn, face: v.hatchDown };
        case 'fuori':
          return { at: v.windowOut, face: v.windowOut.clone().multiplyScalar(2).sub(v.windowIn) };
        case 'giu':
          return { at: v.hatchDown, face: v.windowIn };
        case 'su':
          return { at: v.hatchUp, face: v.tv };
        default:
          return null;
      }
    },
    /**
     * I cani alla catena: guardano chi si avvicina e abbaiano a chi entra nel cerchio. Torna la villetta a cui
     * il mio giocatore ha fatto abbaiare il cane (null se nessuna): chi gioca manda il rumore
     */
    update(dt: number, feet: THREE.Vector3, others: THREE.Vector3[], calm: boolean) {
      let barked: VillaInfo | null = null;
      for (const d of dogs) {
        d.barkIn -= dt;
        const near = [feet, ...others].reduce<THREE.Vector3 | null>(
          (a, p) => (p.distanceTo(d.v.dog) < (a?.distanceTo(d.v.dog) ?? CHAIN + 2) ? p : a),
          null,
        );
        if (near) {
          d.yaw = Math.atan2(-(near.x - d.g.position.x), -(near.z - d.g.position.z));
          d.g.rotation.y +=
            Math.atan2(Math.sin(d.yaw - d.g.rotation.y), Math.cos(d.yaw - d.g.rotation.y)) *
            Math.min(1, dt * 6);
        }
        const mine = feet.distanceTo(d.v.dog) < CHAIN;
        if (!near || near.distanceTo(d.v.dog) >= CHAIN || d.barkIn > 0) continue;
        d.barkIn = BARK_EVERY;
        // Fred lo calma come gli altri cani: con lui vicino il cane scodinzola e sta zitto
        if (calm && mine) continue;
        sfx.bark([d.v.dog.x, d.v.dog.y + 0.5, d.v.dog.z]);
        if (mine) barked = d.v;
      }
      return barked;
    },
    setDay(day: boolean) {
      for (const d of dogs) d.g.visible = !day;
    },
    dispose() {
      for (const d of dogs) d.g.removeFromParent();
    },
  };
}
