import * as THREE from 'three';
import { L, nightSecs } from '@game/shared';
import type { VillaInfo } from '../world/apartments/villa';

// Le villette nel gioco (docs/design.md, «Le villette», colpo 1: dalla cantina). La casa è un appartamento come gli
// altri (world/apartments/villa.ts); qui c'è quello che ha in più:
// - la finestrella della cantina: ci si passa accucciati e a mani libere (la roba in tasca e nelle borse sì),
//   strisciando; si entra «in silenzio»: la casa è aperta (la roba si prende) ma la porta resta chiusa
//   (`shut` sul server) finché qualcuno non tira il chiavistello da dentro;
// - la botola fra la cantina e la casa (in cucina, o in camera secondo la pianta): si scende e si sale con la scala a
//   pioli, anche con la roba pesante in mano (la damigiana si porta su e fuori dalla porta);
// - nella casa con la soffitta l'abbaino: su per la grondaia a mani libere, si arriva sul pianerottolo sopra la
//   famiglia; la scala di legno per scendere scricchiola. Nella casa da finire si sale dal ponteggio al piano grezzo;
// - il muro di cinta del funzionario: si scavalca dalla scala appoggiata dietro, senza toccare il cancello; in cucina,
//   dietro il calendario, la combinazione della sua cassaforte;
// - il televisore del nonno, sempre acceso: copre il rumore nel soggiorno;
// Il cane alla catena in cortile è la trappola «cane» degli appartamenti (items/traps.ts, apt.chain in villa.ts).

/** quanto si sente in casa il rumore fatto in cantina */
export const VILLA_CELLAR_HEARING = 0.15;
/** quanto del rumore passa sopra il televisore acceso, vicino al televisore [proposta] */
const TV_MASK = 0.5;
/** finite le trasmissioni resta il fruscio, che copre meno; e a che secondo della notte finiscono [proposta] */
const TV_HISS_MASK = 0.75;
export const TV_OFF_AIR = nightSecs(2.5);
const TV_REACH = 4.5;
/**
 * `tetto`: su per la grondaia (o il ponteggio) e dentro da sopra; `gronda`: fuori da lì e giù; `muro` e `muroFuori`: di là
 * e di qua dal muro di cinta del funzionario; `calendario`: dietro c'è la combinazione della cassaforte
 */
export type VillaAct =
  | 'dentro'
  | 'fuori'
  | 'giu'
  | 'su'
  | 'chiavistello'
  | 'tetto'
  | 'gronda'
  | 'muro'
  | 'muroFuori'
  | 'calendario';
/** i modi di entrare e uscire a mani libere, senza passare dalla porta */
export const isClimb = (a: VillaAct) =>
  a === 'tetto' || a === 'gronda' || a === 'muro' || a === 'muroFuori';
export const isSneak = (a: VillaAct) => a === 'dentro' || a === 'fuori' || isClimb(a);
/** quanto si fa sentire la lamiera del tetto, e la scala di legno (al secondo, in piedi e accucciati) [proposta] */
export const ROOF_NOISE = 1.5;
export const STAIR_CREAK = { standing: 1.6, crouching: 0.25 };
/** quanto si sente da un piano all'altro (stare nella stanza accanto vale 0,5) [proposta] */
export const OTHER_FLOOR = 0.35;

export function createVillas(list: VillaInfo[], seconds: () => number) {
  const byApt = new Map(list.map((v) => [v.apt, v]));
  /** dove si guarda per strisciare e per la botola */
  const winPoint = (v: VillaInfo) =>
    v.windowOut
      .clone()
      .lerp(v.hatch, 0.25)
      .setY(v.windowOut.y + 0.3);

  return {
    of: (apt: string) => byApt.get(apt),
    /** il televisore acceso copre il rumore vicino (1 = niente, meno = copre) */
    tvMask(v: VillaInfo, p: THREE.Vector3) {
      return Math.abs(p.y - v.tv.y) < 1.5 && Math.hypot(p.x - v.tv.x, p.z - v.tv.z) < TV_REACH
        ? seconds() < TV_OFF_AIR
          ? TV_MASK
          : TV_HISS_MASK
        : 1;
    },
    /**
     * Cosa posso fare lì dove sono: strisciare dentro o fuori dalla finestrella, scendere o salire dalla
     * botola. look(p, reach) dice se sto guardando quel punto
     */
    target(
      feet: THREE.Vector3,
      look: (p: THREE.Vector3, reach: number) => boolean,
      knows: (apt: string) => boolean = () => true,
    ) {
      for (const v of list) {
        const w = v.wall;
        if (w) {
          if (feet.distanceToSquared(w.out) < 2.6 && look(w.ladder, 2.4))
            return { villa: v, what: 'muro' as VillaAct, point: w.ladder };
          if (feet.distanceToSquared(w.in) < 2.2 && look(w.top, 2.4))
            return { villa: v, what: 'muroFuori' as VillaAct, point: w.top };
        }
        if (v.calendar && !knows(v.apt) && v.inHouse(feet) && look(v.calendar, 1.9))
          return { villa: v, what: 'calendario' as VillaAct, point: v.calendar };
        const up = v.dormer;
        if (up) {
          if (feet.distanceToSquared(up.out) < 2.6 && look(up.pipe, 2.4))
            return { villa: v, what: 'tetto' as VillaAct, point: up.pipe };
          if (feet.distanceToSquared(up.in) < 1.7 && look(up.window, 2.2))
            return { villa: v, what: 'gronda' as VillaAct, point: up.window };
        }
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
    prompt(what: VillaAct, crouching: boolean, busy: boolean, v?: VillaInfo) {
      if (busy && isClimb(what))
        return L(
          'Con le mani piene non ci si arrampica',
          'You can’t climb with your hands full',
          'Con las manos llenas no se puede trepar',
        );
      if (busy && (what === 'dentro' || what === 'fuori'))
        return L(
          'Con le mani piene dalla finestrella non si passa',
          'You can’t get through the little window with your hands full',
          'Con las manos llenas no pasas por el ventanuco',
        );
      switch (what) {
        case 'dentro':
          return crouching
            ? L(
                'E · striscia dentro dalla finestrella',
                'E · crawl in through the cellar window',
                'E · cuélate por el ventanuco',
              )
            : L(
                'Accucciati per passare dalla finestrella',
                'Crouch to get through the window',
                'Agáchate para pasar por el ventanuco',
              );
        case 'fuori':
          return L(
            'E · striscia fuori dalla finestrella',
            'E · crawl out through the window',
            'E · sal por el ventanuco',
          );
        case 'giu':
          return L(
            'E · apri la botola e scendi in cantina',
            'E · open the hatch and go down to the cellar',
            'E · abre la trampilla y baja al sótano',
          );
        case 'su':
          return L(
            'E · sali in casa dalla botola',
            'E · climb up through the hatch',
            'E · sube a la casa por la trampilla',
          );
        case 'muro':
          return L(
            'E · su per la scala, scavalca il muro',
            'E · up the ladder and over the wall',
            'E · sube la escalera y salta el muro',
          );
        case 'muroFuori':
          return L(
            'E · scavalca il muro ed esci',
            'E · climb back over the wall',
            'E · salta el muro y sal',
          );
        case 'calendario':
          return L(
            'E · guarda dietro il calendario',
            'E · look behind the calendar',
            'E · mira detrás del calendario',
          );
        case 'tetto':
          if (v?.dormer?.via === 'ponteggio')
            return L(
              'E · sali dal ponteggio al piano da finire',
              'E · climb the scaffolding to the unfinished floor',
              'E · sube por el andamio a la planta sin terminar',
            );
          return L(
            'E · arrampicati sulla grondaia ed entra dall’abbaino',
            'E · climb the drainpipe and get in through the dormer',
            'E · trepa por el canalón y entra por la buhardilla',
          );
        case 'gronda':
          if (v?.dormer?.via === 'ponteggio')
            return L(
              'E · scendi dal ponteggio',
              'E · climb down the scaffolding',
              'E · baja por el andamio',
            );
          return L(
            'E · esci dall’abbaino e cala giù dalla grondaia',
            'E · out through the dormer and down the drainpipe',
            'E · sal por la buhardilla y baja por el canalón',
          );
        case 'chiavistello':
          return L(
            'E · tira il chiavistello e apri la porta',
            'E · slide the bolt and open the door',
            'E · descorre el cerrojo y abre la puerta',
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
        case 'tetto':
          return v.dormer ? { at: v.dormer.in, face: v.tv } : null;
        case 'muro':
          return v.wall ? { at: v.wall.in, face: v.hatchUp } : null;
        case 'muroFuori':
          return v.wall
            ? { at: v.wall.out, face: v.wall.out.clone().multiplyScalar(2).sub(v.wall.in) }
            : null;
        case 'gronda':
          return v.dormer
            ? { at: v.dormer.out, face: v.dormer.out.clone().multiplyScalar(2).sub(v.tv) }
            : null;
        default:
          return null;
      }
    },
    dispose() {},
  };
}
