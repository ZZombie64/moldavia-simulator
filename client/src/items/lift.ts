import * as THREE from 'three';
import {
  bodyKey,
  bodyOfKey,
  type BodyState,
  type ClientMessage,
  type PlayerState,
  type Vec3,
} from '@game/shared';
import { sfx } from '../audio/sfx';
import type { Militia } from '../npc/militia';
import type { Ragdoll } from '../characters/ragdoll';
import type { Residents } from '../npc/residents';
import type { StreetBodies } from '../npc/streetBodies';
import type { Traps } from './traps';
import type { Cribs } from './cribs';

// Il Forte solleva la gente (R) e la lancia (clic): abitanti, cani, passanti, agenti e compagni a terra.
// I bambini (per strada e nelle culle) li prende in braccio chiunque, anche di giorno; lanciarli può solo il
// Forte, e volano più forte degli adulti (KID_THROW). Quando volano urlano.
// Chi è in braccio a chi lo decide il server (PlayerState.lift); qui si trova il ragdoll giusto, lo si
// tira verso le mani di chi lo porta e lo si fa volare. Chi lancia guarda dove finisce e lo dice al
// server (`landed`): solo chi vola giù da un balcone muore, gli altri restano storditi. Dopo ogni
// lancio il Forte riprende fiato (liftRestMs: 60 s, 30 con gli steroidi).
// Lo stesso conto serve per chi è stato impallinato: così i morti stanno nello stesso posto per tutti.

/** quanto forte lancia (m/s) */
const THROW = 16;
/** quanto forte vola un bambino (m/s): deciso da Davide */
const KID_THROW = 36.2;
const isKid = (key: string) => {
  const { kind } = bodyOfKey(key);
  return kind === 'bimbo' || kind === 'neonato';
};
const arr = (v: THREE.Vector3): Vec3 => [v.x, v.y, v.z];
/**
 * un bambino lanciato che sbatte contro qualcosa (muro, terra, macchina…) dopo più di tanti metri da dove l'hanno
 * lanciato sparisce nel fumo rosso (Davide, 16 dicembre)
 */
const KID_MIST_DIST = 5;

export interface LiftDeps {
  selfId: string;
  /** il mio ruolo è il Forte, di notte: solleva tutti */
  strong: boolean;
  /** il mio ruolo è adesso il Forte (anche di giorno): può lanciare un bambino */
  thrower(): boolean;
  /** quanto riprende fiato dopo un lancio (ms): 60 s, 30 con gli steroidi */
  restMs(): number;
  send(m: ClientMessage): void;
  residents: Residents;
  traps: Traps;
  militia: Militia;
  street: StreetBodies;
  cribs: Cribs;
  /** la festa di nozze di stanotte, se c'è (game/party.ts): gli invitati colpiti */
  party: {
    rag(i: number): Ragdoll | null;
    drop(i: number, push?: (at: THREE.Vector3) => THREE.Vector3): Ragdoll | null;
  } | null;
  /** le portinaie delle scale (game/porters.ts): quella colpita */
  porters: {
    rag(bi: number): Ragdoll | null;
    drop(bi: number, push?: (at: THREE.Vector3) => THREE.Vector3): Ragdoll | null;
  } | null;
  /** il ragdoll di un giocatore a terra (anche il mio) */
  mate(id: string): Ragdoll | null;
  matesDown(): { id: string; rag: Ragdoll }[];
  /** il punto è su un balcone, o appena fuori dalla ringhiera */
  overBalcony(p: THREE.Vector3): boolean;
  inBuilding(x: number, z: number): boolean;
  /** qualcosa che sbatte fa rumore (solo chi ha lanciato lo dice ai vicini) */
  noise(amount: number): void;
}

export function createLift(d: LiftDeps) {
  let players: PlayerState[] = [];
  let mine: string | null = null;
  let letGoAt = 0;
  /** in volo (o che cadono): mine = l'ho steso io, e dico io dove si ferma */
  const air = new Map<
    string,
    {
      mine: boolean;
      from: THREE.Vector3;
      t: number;
      still: number;
      thrown: boolean;
      balcony: boolean;
    }
  >();
  /** quando ho di nuovo fiato per sollevarne un altro */
  let readyAt = 0;

  const get = (key: string): Ragdoll | null => {
    const { kind, id } = bodyOfKey(key);
    switch (kind) {
      case 'casa':
        return d.residents.rag(id);
      case 'cane':
        return d.traps.dogRag(id);
      case 'milite':
        return d.militia.rag(id);
      case 'compagno':
        return d.mate(id);
      case 'neonato':
        return d.cribs.rag(key);
      case 'invitato':
        return d.party?.rag(Number(id)) ?? null;
      case 'portinaia':
        return d.porters?.rag(Number(id)) ?? null;
      default:
        return d.street.get(key);
    }
  };
  /** come get, ma chi è ancora in piedi va giù */
  const limp = (
    key: string,
    push: (at: THREE.Vector3) => THREE.Vector3 = () => new THREE.Vector3(),
  ) => {
    const { kind, id } = bodyOfKey(key);
    if (kind === 'casa') return d.residents.drop(id, push);
    if (kind === 'cane') return d.traps.downDog(id, push);
    if (kind === 'passante' || kind === 'randagio' || kind === 'bimbo')
      return d.street.fell(key, push);
    if (kind === 'neonato') return d.cribs.take(key, push);
    if (kind === 'invitato') return d.party?.drop(Number(id), push) ?? null;
    if (kind === 'portinaia') return d.porters?.drop(Number(id), push) ?? null;
    return get(key);
  };
  const isLifted = (key: string) => key === mine || players.some((p) => p.lift?.body === key);
  const watch = (key: string, from: THREE.Vector3, isMine: boolean, thrown: boolean) =>
    air.set(key, { mine: isMine, from: from.clone(), t: 0, still: 0, thrown, balcony: false });

  return {
    get,
    isLifted,
    /** chi tengo io */
    get held() {
      return mine;
    },
    get heldPos(): Vec3 | undefined {
      const r = mine && get(mine);
      return r ? arr(r.torso) : undefined;
    },
    /** secondi prima di poterne sollevare un altro */
    get wait() {
      return Math.max(0, readyAt - performance.now()) / 1000;
    },
    /** chi potrei sollevare, e dove sta */
    targets(): { key: string; pos: THREE.Vector3 }[] {
      if (mine) return [];
      const kids = [...d.street.kids(), ...d.cribs.liftable()];
      if (!d.strong) return kids.filter((t) => !isLifted(t.key));
      return [
        ...kids,
        ...d.residents.liftable().map((r) => ({ key: bodyKey('casa', r.apt), pos: r.pos })),
        ...d.traps
          .dogsUp()
          .map((g) => ({ key: bodyKey('cane', g.apt), pos: g.pos.clone().setY(g.pos.y + 0.4) })),
        ...d.traps.dogsDown().map((g) => ({ key: bodyKey('cane', g.apt), pos: g.rag.torso })),
        ...d.militia.downed().map((c) => ({ key: bodyKey('milite', c.id), pos: c.pos })),
        ...d.matesDown().map((m) => ({ key: bodyKey('compagno', m.id), pos: m.rag.torso })),
        ...d.street.liftable(),
      ].filter((t) => !isLifted(t.key));
    },
    take(key: string) {
      d.send({ t: 'lift', body: key });
    },
    /** lo lancio dove guardo; senza direzione lo poso. false se non tengo nessuno */
    hurl(dir?: THREE.Vector3) {
      const key = mine;
      if (!key) return false;
      // un bambino lo lancia solo il Forte: gli altri lo posano
      if (!d.thrower()) dir = undefined;
      const r = get(key);
      mine = null;
      letGoAt = performance.now();
      readyAt = letGoAt + d.restMs();
      const vel = dir
        ? dir
            .clone()
            .multiplyScalar(isKid(key) ? KID_THROW : THROW)
            .add(new THREE.Vector3(0, 2.5, 0))
        : new THREE.Vector3();
      const at = r?.torso ?? new THREE.Vector3();
      d.send({ t: 'hurl', pos: arr(at), vel: arr(vel) });
      if (!r) return true;
      r.fling(at, vel);
      watch(key, at, true, true);
      if (dir) sfx.heave(arr(at));
      if (dir && isKid(key)) sfx.wail(arr(at));
      return true;
    },
    /** uno preso da un colpo d'arma: se l'ho preso io, guardo dove si ferma */
    shot(key: string, push: (at: THREE.Vector3) => THREE.Vector3, isMine: boolean) {
      const was = get(key);
      const r = limp(key, push);
      if (!r || isLifted(key)) return;
      // già a terra: il colpo lo sposta ancora
      if (was) r.fling(r.torso, push(r.torso).multiplyScalar(r.isDog ? 1 : 0.6));
      watch(key, r.torso, isMine, false);
    },
    onHurl(m: { body: string; pos: Vec3; vel: Vec3; by: string }) {
      const me = m.by === d.selfId;
      if (me && m.body !== mine) return; // l'ho già fatto volare io
      if (me) {
        mine = null; // me l'ha tolto il server
        readyAt = performance.now() + d.restMs();
      }
      const at = new THREE.Vector3(...m.pos);
      limp(m.body)?.fling(at, new THREE.Vector3(...m.vel));
      players = players.map((p) => (p.id === m.by ? { ...p, lift: undefined } : p));
      watch(m.body, at, me, true);
      if (Math.hypot(...m.vel) > 5) {
        sfx.heave(m.pos);
        if (isKid(m.body)) sfx.wail(m.pos);
      }
    },
    /** stato dal server: se da me si è fermato altrove, lo si rimette dov'è davvero */
    onBody(key: string, state: BodyState | null, by: string) {
      const { kind, id } = bodyOfKey(key);
      // un bambino a terra colpito: sparisce nel fumo rosso
      if (state?.gone) {
        air.delete(key);
        const at = kind === 'neonato' ? d.cribs.vanish(key) : d.street.vanishBody(key);
        if (at) d.street.mist(at);
        return;
      }
      if (!state) {
        air.delete(key);
        if (kind === 'cane') d.traps.riseDog(id);
        else if (kind === 'passante' || kind === 'randagio' || kind === 'bimbo') d.street.rise(key);
        return;
      }
      if (kind === 'milite') return;
      // un abitante è steso solo se lo dice il suo stato (rmode): qui può esserci ancora il posto di prima
      const r = kind === 'casa' ? get(key) : limp(key);
      if (!r || !state.pos || by === d.selfId || isLifted(key)) return;
      const at = new THREE.Vector3(...state.pos);
      if (r.torso.distanceTo(at) > 0.6) r.settle(at.setY(at.y + 0.1));
    },
    applySnapshot(list: PlayerState[]) {
      players = list.filter((p) => p.id !== d.selfId);
      const me = list.find((p) => p.id === d.selfId)?.lift?.body ?? null;
      if (me === null) mine = null;
      else if (me !== mine && performance.now() - letGoAt > 700) {
        mine = me;
        sfx.heave();
      }
    },
    /** prima del passo di fisica: chi è in braccio segue le mani (hold: le mie) */
    pre(dt: number, hold: THREE.Vector3) {
      if (mine) limp(mine)?.pull(hold, dt);
      for (const p of players)
        if (p.lift) limp(p.lift.body)?.pull(new THREE.Vector3(...p.lift.pos), dt);
    },
    /** dopo la fisica: botte contro i muri, e dove si ferma chi ho steso io */
    post(dt: number) {
      for (const [key, a] of [...air]) {
        const r = get(key);
        if (!r || isLifted(key)) {
          air.delete(key);
          continue;
        }
        a.t += dt;
        const at = r.torso;
        a.balcony ||= a.thrown && d.overBalcony(at);
        const hit = r.takeThud();
        if (
          a.mine &&
          a.thrown &&
          isKid(key) &&
          hit > 3.5 &&
          at.distanceTo(a.from) > KID_MIST_DIST
        ) {
          air.delete(key);
          d.send({ t: 'kidMist', body: key, pos: arr(at) });
          continue;
        }
        if (hit > 3.5) {
          sfx.thud(arr(at), Math.min(1, hit / 14));
          if (a.mine && a.thrown) d.noise(Math.min(6, hit * 0.5));
        }
        a.still = r.velocity.length() < 0.4 ? a.still + dt : 0;
        if (a.still < 0.35 && a.t < 7) continue;
        air.delete(key);
        if (!a.mine) continue;
        const fall = a.from.y - at.y;
        let end = at;
        // uscito dal palazzo senza passare da un balcone: è un muro bucato dalla fisica, si rimette dentro
        if (
          a.thrown &&
          !a.balcony &&
          fall > 2.5 &&
          d.inBuilding(a.from.x, a.from.z) &&
          !d.inBuilding(at.x, at.z)
        ) {
          r.settle(a.from);
          end = a.from;
        }
        d.send({ t: 'landed', body: key, pos: arr(end), fall: a.balcony ? fall : 0 });
      }
    },
    /** chi ho lanciato io ed è ancora in volo: chi si trova in mezzo va giù (come con un televisore) */
    movers: () =>
      [...air]
        .filter(([, a]) => a.mine && a.thrown && a.t < 3)
        .flatMap(([key]) => {
          const r = get(key);
          return r ? [{ id: key, pos: r.torso, vel: r.velocity, mass: r.isDog ? 6 : 12 }] : [];
        }),
  };
}

export type Lift = ReturnType<typeof createLift>;
