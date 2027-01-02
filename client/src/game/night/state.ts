import type * as THREE from 'three';
import type { BlockAlarm, PlayerState } from '@game/shared';
import type { Ragdoll } from '../../characters/ragdoll';
import type { Sidecar } from '../../vehicles/sidecar';
import type { ApartmentInfo } from '../../world/apartments/apartment';
import type { Focus, Liftable } from './aim';

/** quanto si resta a terra (s), poi ci si rialza */
export const DOWN_TIME = 3;

/** Quello che cambia durante una notte (o un giorno) per chi gioca: lo leggono e lo scrivono tutti i pezzi in night/. */
export class NightState {
  /** tutti i giocatori dall'ultimo snapshot (io compreso) */
  others: PlayerState[] = [];
  /** i palazzi svegli, dall'ultimo snapshot */
  blocks: BlockAlarm[] = [];
  /** fino a quando lampeggia la cornetta dopo che qualcuno ha chiamato */
  calledUntil = 0;

  /** preso (o morto): da quanto, e chi si guarda */
  arrested = false;
  deadMe = false;
  arrestT = 0;
  watching = 0;
  /** di giorno, colpito da una guardia o preso dalla milizia all'ufficio: quando si torna alla base */
  officeHome = 0;

  /** a terra (investito, colpito, caduto dall'alto): il mio ragdoll, poi mi rialzo lì */
  down: { rag: Ragdoll; t: number; from: THREE.Vector3 | null } | null = null;
  readonly ragdolls: { r: Ragdoll; t: number; id: string; life?: number }[] = [];
  /** gamba nella tagliola finché non la si apre; poi si zoppica per un po' (s) */
  snared = false;
  limp = 0;
  /** le scarpe nella colla, e il secchio in testa: secondi che restano */
  glued = 0;
  bucket = 0;
  /** ho appena fatto qualcosa che alla festa si nota (preso della roba): secondi che restano */
  strangeT = 0;
  /** e che roba era (id) */
  strangeId = '';
  carryWalk = 1;
  /** l'armadio dove sono nascosto */
  hideout: ApartmentInfo | null = null;
  /** il posto sul divano o in poltrona, nel garage */
  couch: number | null = null;
  /** `player.riding`, ma non su un mezzo: nell'armadio o sul divano */
  get tucked() {
    return !!this.hideout || this.couch !== null;
  }

  /** falso mentre c'è un pannello o la pausa: i tasti non fanno niente */
  enabled = true;
  invOpen = false;
  mapOn = false;
  holdE = false;
  /** quello che si ha davanti e si può usare, e chi potrei sollevare (Forte) */
  focus: Focus | null = null;
  liftable: Liftable | null = null;
  /** quello che si fa tenendo premuto E (scasso, disarmo, cassaforte…) */
  picking: { key: string; time: number; done: number } | null = null;

  /** su che mezzo sono (lo dice il server) */
  readonly ride = {
    moped: false,
    /** sulla moto col sidecar, sul furgone delle armi o sull'auto della fuga: quale, in `which` */
    sidecar: false,
    which: null as Sidecar | null,
    /** visuale da fuori (V) */
    chase: false,
    /** l'ultimo posto dove sono stato seduto in macchina */
    seat: 0,
    /** appena sceso: finché il server non se ne accorge non si risale da soli */
    exitUntil: 0,
  };
}
