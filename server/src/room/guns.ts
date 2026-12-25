import {
  type Weapon,
  type Vec3,
  type ShotHit,
  isStreetMan,
  inOffice,
  WEAPONS,
  weaponOf,
  gearOf,
  gunLoud,
  SHOT_ECHO_MS,
  BLAME_MIN,
  bodyKey,
  residentRoll,
  RESIDENT_KEY,
  APT_ID,
  rollApartment,
  partyVilla,
} from '@game/shared';
import { isVec } from './kit.js';
import type { Room } from '../room.js';

/** quanti invitati ci sono alla festa, al massimo (client/src/game/party.ts) */
const PARTY_GUESTS = 40;

/** Gli spari della banda: colpi contati, chi è preso davvero. */
export class Guns {
  constructor(private readonly room: Room) {}

  /** colpi sparati stanotte, "giocatore:arma" */
  shots = new Map<string, number>();

  /** l'Armato spara: botto che sveglia mezzo quartiere; i colpi sono contati, arma per arma */
  /** nel colpo spara chiunque, con le 9mm */
  private heistShot(
    userId: string,
    weapon: Weapon,
    from: Vec3,
    to: Vec3,
    hits: ShotHit[],
    wantQuiet: boolean,
  ) {
    const c = this.room.clients.get(userId);
    if (!c || c.state.arrested || !isVec(from) || !isVec(to) || !Array.isArray(hits)) return;
    const auto = weapon === 'mitra9';
    if (weapon !== 'pistola9' && !(auto && this.room.heist!.state.men[userId]?.role === 'armato'))
      return;
    const res = this.room.heist!.shot(userId, from, to, hits, auto, wantQuiet);
    if (!res) return;
    const cops = hits
      .slice(0, 1)
      .filter((h) => h?.who === 'cop' && typeof h.id === 'string')
      .filter(
        (h) =>
          h.who === 'cop' &&
          (!isStreetMan(h.id) || this.room.heist!.escape.shot(h.id, auto ? 26 : 36)),
      )
      // una gomma non sanguina: con l'id cambiato i client non la cercano fra i corpi
      .map((h) => (h.who === 'cop' && h.id.includes('#') ? { ...h, id: `${h.id}!` } : h));
    this.room.broadcast({
      t: 'shot',
      weapon,
      from,
      to,
      by: userId,
      hits: [...res.good, ...cops],
      quiet: res.quiet,
    });
  }

  shot(
    userId: string,
    weapon: Weapon,
    from: Vec3,
    to: Vec3,
    hits: ShotHit[],
    saw?: unknown,
    quiet = false,
  ) {
    const c = this.room.clients.get(userId);
    if (this.room.phase === 'night' && this.room.heist)
      return this.heistShot(userId, weapon, from, to, hits, quiet);
    // di giorno si spara solo dentro l'ufficio NAVI (Davide, 19 dicembre)
    const day = this.room.phase === 'lobby' && !!c && inOffice(c.state.pos);
    if (
      !c ||
      c.state.arrested ||
      (this.room.phase !== 'night' && !day) ||
      c.state.role !== 'armato'
    )
      return;
    if (!isVec(from) || !isVec(to) || !Object.hasOwn(WEAPONS, weapon) || !Array.isArray(hits))
      return;
    if (weapon !== weaponOf(gearOf(this.room.gang, userId))) return;
    const w = WEAPONS[weapon];
    const key = `${userId}:${weapon}`;
    const n = this.shots.get(key) ?? 0;
    if (n >= w.ammo) return;
    this.shots.set(key, n + 1);
    if (!day && weapon !== 'piombini') this.room.job.setups?.shot(from);
    if (day) {
      // nell'ufficio: niente vicini né allarme del quartiere, solo chi è lì dentro
      const good = this.room.office.shot(
        hits.slice(0, weapon === 'fucile' ? 6 : 1),
        weapon === 'piombini',
      );
      this.room.broadcast({ t: 'shot', weapon, from, to, by: userId, hits: good });
      return;
    }
    // col silenziatore fatto in casa di Prigozhin, il 20% in meno (Phil, 16 dicembre)
    const loud = w.alarm * gunLoud(gearOf(this.room.gang, userId));
    this.room.alarm.level = Math.min(100, this.room.alarm.level + loud);
    // i piombini fanno solo «pof»: niente eco dello sparo e niente «X ha sparato» (Davide, 16 dicembre)
    if (weapon !== 'piombini') {
      this.room.alarm.shotUntil = Date.now() + SHOT_ECHO_MS;
      this.room.alarm.lastNoise = from;
      this.room.alarm.blame(userId, 'sparo', Math.max(BLAME_MIN, loud));
    }
    // chi spara dice chi ha preso (abitanti e cani non hanno corpi), qui si controlla che regga
    // a piombini si può colpire anche il bambino ancora nella culla (lo fa addormentare)
    const cut = hits.slice(0, weapon === 'fucile' ? 6 : 1);
    // dentro l'ufficio NAVI (o colpendo chi c'è dentro): le guardie lo sentono, chi è colpito va giù
    const office =
      inOffice(c.state.pos) || cut.some((h) => h?.who === 'office')
        ? this.room.office.shot(
            cut.filter((h) => h?.who === 'office'),
            weapon === 'piombini',
          )
        : [];
    const good = [
      ...cut.filter(
        (h) =>
          this.validHit(h, userId) ||
          (weapon === 'piombini' && h?.who === 'lyingKid' && this.inCrib(h.key)),
      ),
      ...office,
    ];
    this.room.broadcast({ t: 'shot', weapon, from, to, by: userId, hits: good });
    if (weapon === 'piombini') return this.bbShot(userId, good, saw);
    for (const h of good) {
      // i bambini non muoiono: spariscono nel fumo rosso su ogni schermo (lo fa il client col messaggio shot)
      // un bambino a terra colpito: sparisce anche lui, e resta via (chi arriva dopo non lo vede)
      if (h.who === 'lyingKid') {
        this.room.bodies.set(h.key, { ...this.room.world.bodies[h.key], gone: true }, userId);
        continue;
      }
      if (h.who === 'player' || h.who === 'cop' || h.who === 'kid' || h.who === 'office') continue;
      // un colpo d'arma uccide: abitanti, cani, passanti, randagi. Da solo non chiama la milizia
      const key =
        h.who === 'resident'
          ? bodyKey('casa', h.apt)
          : h.who === 'dog'
            ? bodyKey('cane', h.apt)
            : h.who === 'guest'
              ? bodyKey('invitato', h.i)
              : h.who === 'porter'
                ? bodyKey('portinaia', h.bi)
                : bodyKey(h.who === 'walker' ? 'passante' : 'randagio', (h as { i: number }).i);
      this.room.bodies.authors.set(key, userId);
      // la portinaia a terra non finisce il numero: la milizia non arriva (se l'ha già chiamata, è già chiamata), e non
      // richiama più (porter guarda il suo corpo)
      const dialing = h.who === 'porter' ? this.room.quarter.porters.get(h.bi) : undefined;
      if (dialing) dialing.at = 0;
      // un invitato colpito: alla festa scoppia il finimondo
      if (h.who === 'guest') this.room.quarter.partyCaos(userId, to);
      if (
        h.who === 'resident' &&
        weapon === 'fucile' &&
        residentRoll(this.room.world.lootSeed, h.apt)?.kind === 'nonno'
      )
        this.room.trophies.give('nonnoFucile', userId);
      if (h.who === 'dog' || h.who === 'stray')
        this.room.trophies.tally('dogs', 10, 'dogMan', userId);
      this.room.bodies.kill(key, userId);
    }
  }

  /**
   * La pistola a piombini (Davide, 16 dicembre): uccide solo i cani. Le persone colpite urlano (lo fa il client col
   * messaggio shot) e non si fanno niente. I bambini (anche nella culla) vanno giù, smettono di piangere e si
   * riaddormentano fino a domani (Davide, 16 dicembre). Chi è colpito o ti ha visto sparare capisce che è
   * finta: non alza più le mani e fa come se non fossi armato (va al telefono, ti insegue…).
   */
  private bbShot(userId: string, hits: ShotHit[], saw: unknown) {
    const c = this.room.clients.get(userId)!;
    const fake = new Set<string>();
    if (Array.isArray(saw))
      for (const apt of saw.slice(0, 20))
        if (typeof apt === 'string' && RESIDENT_KEY.test(apt)) fake.add(apt);
    for (const h of hits) {
      if (h.who === 'resident') fake.add(h.apt);
      // un bambino (della culla o già fuori): ragdoll, smette di piangere e si riaddormenta. Non si fa niente
      if (h.who === 'lyingKid') {
        this.room.quarter.naps.add(h.key);
        this.room.quarter.cries.delete(h.key);
        this.room.broadcast({ t: 'cry', key: h.key, secs: 0 });
        this.room.bodies.authors.set(h.key, userId);
        if (!this.room.world.bodies[h.key]) this.room.bodies.set(h.key, {}, userId);
        continue;
      }
      // un invitato impallinato urla: alla festa scoppia il finimondo lo stesso
      if (h.who === 'guest') this.room.quarter.partyCaos(userId, c.state.pos);
      if (h.who !== 'dog' && h.who !== 'stray') continue;
      const key =
        h.who === 'dog' ? bodyKey('cane', h.apt) : bodyKey('randagio', (h as { i: number }).i);
      this.room.bodies.authors.set(key, userId);
      this.room.trophies.tally('dogs', 10, 'dogMan', userId);
      this.room.bodies.kill(key, userId);
    }
    for (const apt of fake) {
      const resident = residentRoll(this.room.world.lootSeed, apt);
      const now = this.room.world.rmode[apt];
      if (!resident || (now && ['legato', 'in-braccio', 'morto', 'a-terra'].includes(now.mode)))
        continue;
      this.room.residents.fakeGun.add(apt);
      // si sveglia, abbassa le mani e fa come con chi non è armato
      if ((this.room.world.residents[apt] ?? 0) < 2)
        this.room.residents.setLevel(apt, 2, userId, c.state.pos);
      if (now?.mode === 'mani-su') this.room.residents.setMode(apt, null, userId);
      this.room.residents.spot(userId, apt, c.state.pos);
    }
  }

  /** un bambino ancora nella sua culla, che nessuno ha in braccio */
  private inCrib(key: unknown) {
    if (typeof key !== 'string') return false;
    const m = /^neonato:(.+)\.\d{1,2}$/.exec(key);
    return (
      !!m &&
      APT_ID.test(m[1]!) &&
      !this.room.world.bodies[key] &&
      ![...this.room.clients.values()].some((c) => c.state.lift?.body === key)
    );
  }

  private validHit(h: ShotHit, by: string) {
    if (!h || typeof h !== 'object') return false;
    switch (h.who) {
      case 'resident':
        return (
          RESIDENT_KEY.test(h.apt) &&
          !!residentRoll(this.room.world.lootSeed, h.apt) &&
          this.room.world.rmode[h.apt]?.mode !== 'morto'
        );
      case 'dog':
        return (
          APT_ID.test(h.apt) &&
          rollApartment(this.room.world.lootSeed, h.apt).traps.includes('cane') &&
          !this.room.world.bodies[bodyKey('cane', h.apt)]?.dead
        );
      case 'kid':
        return Number.isInteger(h.i) && h.i >= 0 && h.i < 200;
      case 'lyingKid': {
        // a terra e non in braccio a qualcuno
        const b =
          typeof h.key === 'string' &&
          /^(bimbo|neonato):/.test(h.key) &&
          this.room.world.bodies[h.key];
        return (
          !!b &&
          !b.gone &&
          ![...this.room.clients.values()].some((c) => c.state.lift?.body === h.key)
        );
      }
      case 'guest':
        // alla festa di nozze, se stanotte c'è
        return (
          Number.isInteger(h.i) &&
          h.i >= 0 &&
          h.i < PARTY_GUESTS &&
          !!partyVilla(this.room.world.lootSeed) &&
          !this.room.world.bodies[bodyKey('invitato', h.i)]?.dead
        );
      case 'porter':
        // la scala con la portinaia la sa solo la pianta del client: qui basta che sia un palazzo e lei ancora viva
        return (
          Number.isInteger(h.bi) &&
          h.bi >= 0 &&
          h.bi < 200 &&
          !this.room.world.bodies[bodyKey('portinaia', h.bi)]?.dead
        );
      case 'walker':
      case 'stray':
        return (
          Number.isInteger(h.i) &&
          h.i >= 0 &&
          h.i < 200 &&
          !this.room.world.bodies[bodyKey(h.who === 'walker' ? 'passante' : 'randagio', h.i)]?.dead
        );
      case 'player':
        return (
          h.id !== by &&
          !!this.room.clients.get(h.id) &&
          !this.room.clients.get(h.id)!.state.arrested
        );
      case 'cop':
        return this.room.npcs.some((n) => n.id === h.id && !n.out);
      default:
        return false;
    }
  }
}
