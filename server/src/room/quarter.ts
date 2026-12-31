import {
  type Vec3,
  APT_ID,
  bodyKey,
  shedGuard,
  residentRoll,
  BLAME_MIN,
  GUARD_AIM_MS,
  PARTY_CALM_MS,
  PARTY_CHECK_MS,
  borrowed,
  partyVilla,
  ALARM_DEAF,
  placeOfKeeper,
  roundOf,
} from '@game/shared';
import { isVec, RES_SHOT_ALARM } from './kit.js';
import type { Room } from '../room.js';

/** quanto piange un bambino della culla (ms), quanto rumore fa (al secondo, come i giocatori) e quanto sveglia */
const CRY_MS = 12000;
const CRY_NOISE = 2.4;
const CRY_WAKE = 1.2;
/** la rissa alla festa: quanto sale subito l'allarme, e dopo quanto chiama il miliziano invitato [proposta] */
const PARTY_RAISE = 20;
/** quanto ci mette la portinaia a fare il numero della milizia [proposta] */
const PORTER_PHONE_MS = 9000;
const PARTY_CALL_MS = 45000;
/** con gli spari ci pensa molto prima [proposta] */
const PARTY_PANIC_CALL_MS = 20000;
/** il nonno del capanno: quanti colpi ha la doppietta [proposta] */
const GUARD_SHOTS = 2;

/** Chi altro veglia nel quartiere: portinaie, nonni dei capanni, la festa di nozze, i bambini che piangono. */
export class Quarter {
  constructor(private readonly room: Room) {}

  /** la festa finita in rissa: quando il miliziano invitato si decide a chiamare i colleghi (ms, 0 = no) */
  private partyCall = 0;
  /** l'ultima volta che hanno visto chi inseguono, e da quando può andare a vedere un altro invitato (ms) */
  private partySeenAt = 0;
  private partyCheckAt = 0;
  /** le portinaie che hanno alzato la cornetta stanotte (palazzo → quando arriva la chiamata, 0 = già fatta) */
  porters = new Map<number, { at: number; pos: Vec3; by: string }>();
  /** i nonni dei capanni svegli stanotte: a chi mirano, da quando, quanti colpi */
  private guards = new Map<string, { target: string; start: number; shots: number }>();
  /** i bambini delle culle fatti addormentare coi piombini: per stanotte non piangono più */
  naps = new Set<string>();
  /** i bambini delle culle che piangono: fino a quando, dove, di che casa, e chi li ha svegliati */
  cries = new Map<string, { until: number; pos: Vec3; apt: string; by: string; acc: number }>();

  /** la notte ricomincia da zero */
  reset() {
    this.partyCall = this.partySeenAt = this.partyCheckAt = 0;
    this.porters.clear();
    this.guards.clear();
    this.naps.clear();
    this.cries.clear();
  }

  /**
   * troppo rumore vicino a un bambino della culla (lo dice chi fa rumore): piange CRY_MS per tutti, e intanto fa
   * rumore anche lui (tick): l'allarme sale e chi dorme in quella casa si sveglia
   */
  cry(userId: string, key: string, pos: Vec3) {
    const c = this.room.free(userId);
    if (!c || !isVec(pos)) return;
    const m = /^neonato:(.+)\.\d{1,2}$/.exec(key);
    if (!m || !APT_ID.test(m[1]!) || this.room.world.bodies[key]?.gone) return;
    // addormentato coi piombini: dorme fino a domani
    if (this.naps.has(key)) return;
    if ((this.cries.get(key)?.until ?? 0) > Date.now()) return;
    this.cries.set(key, { until: Date.now() + CRY_MS, pos, apt: m[1]!, by: userId, acc: 0 });
    this.room.broadcast({ t: 'cry', key, secs: CRY_MS / 1000 });
  }

  /**
   * La portinaia sveglia ha visto userId (lo decide il suo client, come gli abitanti che vedono): alza la cornetta, e
   * dopo PORTER_PHONE_MS la milizia è chiamata. Una volta sola per palazzo a notte
   */
  porter(userId: string, bi: number) {
    const c = this.room.free(userId);
    if (!c || !Number.isInteger(bi)) return;
    if (this.porters.has(bi) || this.room.world.bodies[bodyKey('portinaia', bi)]) return;
    this.porters.set(bi, { at: Date.now() + PORTER_PHONE_MS, pos: c.state.pos, by: userId });
    this.room.alarm.lastNoise = c.state.pos;
    this.room.broadcast({ t: 'porter', bi, by: userId });
  }

  /** il nonno di guardia nel capanno: sveglio una volta per notte; col fucile mira a chi l'ha svegliato */
  guard(userId: string, apt: string) {
    const c = this.room.free(userId);
    if (!c || typeof apt !== 'string') return;
    const g = shedGuard(this.room.world.lootSeed, apt);
    if (!g || this.guards.has(apt)) return;
    this.guards.set(apt, { target: g.armed ? userId : '', start: Date.now(), shots: 0 });
    this.room.broadcast({ t: 'guard', apt, by: userId, aim: g.armed ? userId : undefined });
    // grida «ladri!»: la casa si sveglia (il padre per primo, gli altri lo seguono a catena)
    if (residentRoll(this.room.world.lootSeed, apt))
      this.room.residents.setLevel(apt, 2, userId, c.state.pos, true);
    this.room.alarm.raise(15);
    this.room.alarm.blame(userId, 'sveglia', BLAME_MIN, 'nonno');
    this.room.alarm.lastNoise = c.state.pos;
    this.room.alarm.lastShout = Date.now();
    this.room.broadcast({ t: 'shout', pos: c.state.pos });
  }

  /** il nonno del capanno ha sparato: lo dice chi era mirato, dopo il tempo della mira */
  guardShot(userId: string, apt: string, hit: boolean) {
    const c = this.room.clients.get(userId);
    const s = this.guards.get(apt);
    if (!c || !s || this.room.phase !== 'night' || s.target !== userId) return;
    if (Date.now() < s.start + GUARD_AIM_MS - 400) return;
    s.shots++;
    const ok = !!hit && !c.state.arrested;
    this.room.broadcast({ t: 'guardShot', apt, target: userId, hit: ok });
    this.room.alarm.gunshot(c.state.pos, RES_SHOT_ALARM);
    if (ok) this.room.takeOut(userId, `abitante:${apt}`, true);
    // un altro colpo, se ha mancato; poi ricarica e resta sulla porta del capanno a gridare
    if (!ok && s.shots < GUARD_SHOTS && !c.state.arrested) {
      s.start = Date.now();
      this.room.broadcast({ t: 'guard', apt, by: userId, aim: userId });
    } else s.target = '';
  }

  /**
   * Alla festa di nozze qualcuno ha visto un ladro: rissa. L'allarme sale un po' subito (le grida); la milizia la chiama
   * dopo PARTY_CALL_MS il miliziano invitato, che ha bevuto. Chi arriva a rissa già cominciata si aggiunge a chi
   * inseguono. Con uno sparo (`panic`) non insegue più nessuno: scappano tutti, e la chiamata parte prima
   */
  partyCaos(userId: string, at: Vec3, panic = false) {
    const c = this.room.free(userId);
    const { world, alarm } = this.room;
    if (!c || !isVec(at) || !partyVilla(world.lootSeed) || world.partyPanic) return;
    const now = Date.now();
    const known = !!world.partyWanted?.includes(userId);
    if (world.partyCaos && known && !panic) return;
    if (!known) (world.partyWanted ??= []).push(userId);
    const first = !world.partyCaos;
    world.partyCaos ??= userId;
    if (panic) world.partyPanic = true;
    this.partySeenAt = now;
    this.room.broadcast({ t: 'partyCaos', by: userId, at, ...(panic ? { panic } : {}) });
    alarm.lastNoise = at;
    if (first) alarm.blame(userId, 'festa', Math.max(BLAME_MIN, alarm.raise(PARTY_RAISE)));
    const call = now + (panic ? PARTY_PANIC_CALL_MS : PARTY_CALL_MS);
    this.partyCall = this.partyCall ? Math.min(this.partyCall, call) : call;
  }

  /** nella rissa: uno di quelli che inseguono lo vedono ancora */
  partySeen(userId: string) {
    const { world } = this.room;
    if (world.partyCaos && world.partyWanted?.includes(userId)) this.partySeenAt = Date.now();
  }

  /** un rumore forte in casa, o uno vestito male che non se ne va: un invitato (uno solo) va a vedere */
  partyCheck(userId: string, at: Vec3, me: boolean) {
    const { world } = this.room;
    if (!this.room.free(userId) || !isVec(at) || !partyVilla(world.lootSeed)) return;
    const now = Date.now();
    // chi va accompagnato fuori non aspetta il prossimo rumore
    if (world.partyCaos || now < this.partyCheckAt - (me ? PARTY_CHECK_MS - 6000 : 0)) return;
    this.partyCheckAt = now + PARTY_CHECK_MS;
    this.room.broadcast({ t: 'partyCheck', at, ...(me ? { by: userId } : {}) });
  }

  /** giacca e scarpe in prestito dallo stender: addosso fino all'alba (room.freshPlayers), e le vedono tutti */
  partyDress(userId: string) {
    const c = this.room.free(userId);
    if (!c || !partyVilla(this.room.world.lootSeed)) return;
    c.state.outfit = borrowed(c.state.outfit);
  }

  /** i bambini che piangono fanno rumore, ogni mezzo secondo come i giocatori */
  tickCries(now: number, dt: number) {
    for (const [key, k] of this.cries) {
      if (now >= k.until || this.room.world.bodies[key]?.gone) {
        this.cries.delete(key);
        continue;
      }
      k.acc += dt;
      if (k.acc < 0.5) continue;
      k.acc -= 0.5;
      if (CRY_NOISE / 2 > ALARM_DEAF) this.room.alarm.raise(CRY_NOISE / 2 - ALARM_DEAF);
      this.room.alarm.lastNoise = k.pos;
      if (this.room.clients.has(k.by)) this.room.residents.disturb(k.by, k.apt, CRY_WAKE / 2);
    }
  }

  /** la portinaia ha finito di comporre il numero; il miliziano della festa, finalmente, chiama i colleghi */
  tickCalls(now: number) {
    for (const [bi, p] of this.porters) {
      if (!p.at || now < p.at) continue;
      p.at = 0;
      const at = placeOfKeeper(bi);
      if (roundOf(bi) || at === 'torre' || at === 'battello') this.room.harbour.siren();
      this.room.alarm.report(now, p.pos, p.by);
    }
    // il ladro è sparito: si calmano, la musica riprende e nessuno telefona
    const { world } = this.room;
    if (world.partyCaos && !world.partyPanic && now - this.partySeenAt > PARTY_CALM_MS) {
      world.partyCaos = undefined;
      this.partyCall = 0;
      this.room.broadcast({ t: 'partyCalm' });
    }
    if (this.partyCall && now >= this.partyCall) {
      this.partyCall = 0;
      this.room.alarm.report(now, this.room.alarm.lastNoise, this.room.world.partyCaos);
    }
  }
}
