import {
  type Vec3,
  type BodyState,
  bodyOfKey,
  T,
  L,
  SEAL_NIGHTS,
  trapKey,
  rollApartment,
  ITEMS,
  itemKindOf,
  RESIDENT_KEY,
  residentRoll,
  APT_ID,
  liftRestMs,
  gearOf,
  STUN_MS,
  bodyKey,
  isRareLook,
  babyLook,
  DOG_LETHAL_THROW,
  LETHAL_FALL,
} from '@game/shared';
import { isVec, TRAP_LOUD } from './kit.js';
import type { Room } from '../room.js';

/** I corpi: chi muore, chi viene sollevato e lanciato dal Forte. */
export class Bodies {
  constructor(private readonly room: Room) {}

  /** da dove è partito un bambino lanciato dal Forte (per Homerun) */
  private kidFrom = new Map<string, Vec3>();
  /** da dove è partito un cane lanciato dal Forte: oltre DOG_LETHAL_THROW metri muore */
  private dogFrom = new Map<string, Vec3>();
  /** quando si rialza chi è steso (ms): cani, passanti, randagi (gli abitanti stanno in rUntil) */
  private bUntil = new Map<string, number>();
  /** chi ha steso o lanciato ognuno: dice lui dove si è fermato */
  authors = new Map<string, string>();
  /** da quando ognuno tiene sollevato qualcuno (ms) */
  private liftAt = new Map<string, number>();

  /** la notte ricomincia da zero */
  reset() {
    this.kidFrom.clear();
    this.dogFrom.clear();
    this.bUntil.clear();
    this.authors.clear();
    this.liftAt.clear();
  }

  /**
   * Un bambino già fuori (lanciato, posato, a terra) finito sotto la macchina, o lanciato a più di 5 m che ha
   * sbattuto contro qualcosa: sparisce nel fumo rosso per tutti, come quelli investiti per strada (Davide, 16
   * dicembre). Lo dice chi guida, o chi l'ha lanciato (con dove: vale anche per l'Homerun).
   */
  kidMist(userId: string, key: unknown, pos?: unknown) {
    if (!this.room.clients.has(userId) || typeof key !== 'string' || !/^(bimbo|neonato):/.test(key))
      return;
    const b = this.room.world.bodies[key];
    if (!b || b.gone) return;
    if ([...this.room.clients.values()].some((c) => c.state.lift?.body === key)) return;
    if (this.room.car.seats[0] !== userId && this.authors.get(key) !== userId) return;
    if (this.authors.get(key) === userId && isVec(pos)) this.kidHomerun(key, pos, userId);
    this.authors.delete(key);
    this.kidFrom.delete(key);
    this.set(key, { ...b, gone: true }, userId);
  }

  set(key: string, state: BodyState | null, by: string) {
    if (state) this.room.world.bodies[key] = state;
    else delete this.room.world.bodies[key];
    this.room.broadcast({ t: 'body', body: key, state, by });
  }

  kill(key: string, by: string) {
    const { kind, id } = bodyOfKey(key);
    this.bUntil.delete(key);
    if (kind === 'casa') {
      if (this.room.world.rmode[id]?.mode === 'morto') return;
      this.room.residents.setMode(id, { mode: 'morto' }, by, 1e9);
      this.room.residents.wake.delete(id);
      this.room.toast(
        T(() =>
          L(
            `In quella casa c’è scappato il morto: da domani la milizia ci mette i sigilli, per ${SEAL_NIGHTS} notti.`,
            `Someone died in that flat: from tomorrow the police seal it off, for ${SEAL_NIGHTS} nights.`,
            `En esa casa ha habido un muerto: desde mañana la milicia la precinta durante ${SEAL_NIGHTS} noches.`,
          ),
        ),
      );
    }
    if (kind === 'cane') {
      // non abbaia più
      const dog = trapKey(id, rollApartment(this.room.world.lootSeed, id).traps.indexOf('cane'));
      if (!this.room.world.sprung.includes(dog)) this.room.world.sprung.push(dog);
    }
    this.set(key, { ...this.room.world.bodies[key], dead: true }, by);
  }

  /** il Forte riprende fiato fino a */
  private tiredUntil = new Map<string, number>();

  /**
   * il Forte tira su qualcuno: un abitante, un cane, un passante, o chi è già a terra.
   * Un bambino lo prende in braccio chiunque, anche di giorno (Phil, 16-12-2026)
   */
  lift(userId: string, key: string) {
    const c = this.room.clients.get(userId);
    if (!c || typeof key !== 'string') return;
    const kid = ['bimbo', 'neonato'].includes(bodyOfKey(key).kind);
    if (!kid && (this.room.phase !== 'night' || c.state.role !== 'forte')) return;
    // sparito nel fumo rosso: non c'è più niente da prendere
    if (this.room.world.bodies[key]?.gone) return;
    if (c.state.arrested || c.state.down || c.state.lift || this.room.car.seats.includes(userId))
      return;
    // mezzo secondo di tolleranza: il conto lo tiene anche il client
    if (Date.now() < (this.tiredUntil.get(userId) ?? 0) - 500) return;
    if ([...this.room.clients.values()].some((o) => o.state.lift?.body === key)) return;
    const busy = Object.entries(this.room.world.items).some(
      ([i, s]) =>
        s.at === 'held' && s.by === userId && ITEMS[itemKindOf(this.room.world.lootSeed, i)!].hands,
    );
    if (busy) return;
    const { kind, id } = bodyOfKey(key);
    switch (kind) {
      case 'casa': {
        const now = this.room.world.rmode[id]?.mode;
        if (
          !RESIDENT_KEY.test(id) ||
          now === 'legato' ||
          !residentRoll(this.room.world.lootSeed, id)
        )
          return;
        if (now === 'morto') break;
        this.room.residents.setMode(id, { mode: 'in-braccio', target: userId }, userId, 1e9);
        // adesso è sveglio di sicuro (ma con una mano sulla bocca)
        this.room.world.residents[id] = 2;
        this.room.broadcast({ t: 'resident', apt: id, level: 2, by: userId });
        break;
      }
      case 'cane':
        if (!APT_ID.test(id) || !rollApartment(this.room.world.lootSeed, id).traps.includes('cane'))
          return;
        break;
      case 'passante':
      case 'randagio':
      case 'bimbo':
        if (!/^\d{1,3}$/.test(id)) return;
        break;
      case 'neonato': {
        // un bambino di una culla: «<casa>.<n>»
        const m = /^(.+)\.(\d{1,2})$/.exec(id);
        if (!m || !APT_ID.test(m[1]!)) return;
        break;
      }
      case 'milite':
        if (!this.room.npcs.some((n) => n.id === id && n.mode === 'down')) return;
        break;
      case 'compagno': {
        const o = this.room.clients.get(id);
        if (!o || id === userId || o.state.arrested || !o.state.down) return;
        break;
      }
      default:
        return;
    }
    if (
      kind !== 'casa' &&
      kind !== 'milite' &&
      kind !== 'compagno' &&
      !this.room.world.bodies[key]?.dead
    ) {
      // i bambini restano giù fino alla notte dopo (freshWorld): niente sveglia
      if (!kid) this.bUntil.set(key, Infinity);
      this.set(key, {}, userId);
    }
    this.liftAt.set(userId, Date.now());
    c.state.lift = { body: key, pos: c.state.pos };
  }

  /** lo lancia (o lo posa: vel piccola) */
  hurl(userId: string, pos: Vec3, vel: Vec3) {
    const c = this.room.clients.get(userId);
    const key = c?.state.lift?.body;
    if (!c || !key || !isVec(pos) || !isVec(vel)) return;
    // un bambino lo lancia solo il Forte: gli altri lo posano e basta
    // un bambino lo lancia solo il Forte (e vola al doppio): gli altri lo posano e basta
    const kid = /^(bimbo|neonato):/.test(key);
    const still = kid && c.state.role !== 'forte';
    if (kid && !still && Math.hypot(...vel) > 5) this.kidFrom.set(key, pos);
    else this.kidFrom.delete(key);
    // un cane lanciato (non posato): da dove parte, per vedere in landed quanto è volato
    if (/^(cane|randagio):/.test(key) && Math.hypot(...vel) > 5) this.dogFrom.set(key, pos);
    else this.dogFrom.delete(key);
    const k = still ? 0 : Math.min(1, (kid ? 48 : 24) / Math.max(0.01, Math.hypot(...vel)));
    c.state.lift = undefined;
    this.tiredUntil.set(userId, Date.now() + liftRestMs(gearOf(this.room.gang, userId)));
    this.authors.set(key, userId);
    this.room.broadcast({
      t: 'hurl',
      body: key,
      pos,
      vel: [vel[0] * k, vel[1] * k, vel[2] * k],
      by: userId,
    });
    const { kind, id } = bodyOfKey(key);
    if (kind === 'casa' && this.room.world.rmode[id]?.mode === 'in-braccio')
      this.room.residents.setMode(id, { mode: 'a-terra', at: pos }, userId, STUN_MS + 5000);
    if (this.bUntil.has(key)) this.bUntil.set(key, Date.now() + STUN_MS + 5000);
  }

  /** chi porta qualcuno esce, viene preso o cade: lo lascia lì */
  dropLift(userId: string) {
    const lift = this.room.clients.get(userId)?.state.lift;
    if (lift) this.hurl(userId, lift.pos, [0, 0, 0]);
    for (const c of this.room.clients.values())
      if (c.state.lift?.body === bodyKey('compagno', userId)) c.state.lift = undefined;
  }

  /** Homerun: un bambino dal balcone (almeno 3 m più in alto) ad almeno 50 m in orizzontale */
  private kidHomerun(key: string, pos: Vec3, userId: string) {
    const { kind, id } = bodyOfKey(key);
    const from = this.kidFrom.get(key);
    this.kidFrom.delete(key);
    if (from && from[1] - pos[1] >= 3 && Math.hypot(pos[0] - from[0], pos[2] - from[2]) >= 50) {
      this.room.trophies.give('homerun', userId);
      if (kind === 'neonato' && isRareLook(babyLook(id, this.room.world.lootSeed)))
        this.room.trophies.give('homerunRaro', userId);
    }
  }

  /** si è fermato. fall: quanto è caduto giù da un balcone (0 se no): da troppo in alto muore, sennò resta stordito STUN_MS da adesso */
  landed(userId: string, key: string, pos: Vec3, fall: number) {
    if (
      typeof key !== 'string' ||
      (this.room.phase !== 'night' && !key.startsWith('bimbo:')) ||
      this.authors.get(key) !== userId ||
      !isVec(pos)
    )
      return;
    this.authors.delete(key);
    const { kind, id } = bodyOfKey(key);
    // un bambino non muore mai: da qualunque altezza resta solo stordito
    if (kind === 'bimbo' || kind === 'neonato') {
      fall = 0;
      this.kidHomerun(key, pos, userId);
    }
    // un compagno non muore: si rialza dove l'ha visto finire chi l'ha lanciato
    if (kind === 'compagno')
      return this.room.broadcast({ t: 'body', body: key, state: { pos }, by: userId });
    // un cane lanciato lontano muore anche in piano
    const from = this.dogFrom.get(key);
    this.dogFrom.delete(key);
    const far = !!from && Math.hypot(pos[0] - from[0], pos[2] - from[2]) > DOG_LETHAL_THROW;
    const lethal = fall > LETHAL_FALL || far;
    if (kind === 'milite') {
      if (lethal)
        this.room.broadcast({ t: 'body', body: key, state: { dead: true, pos }, by: userId });
      return;
    }
    const was = this.room.world.bodies[key];
    if (lethal && !was?.dead) {
      if (kind === 'casa' && residentRoll(this.room.world.lootSeed, id)?.kind === 'nonna')
        this.room.trophies.give('nonnaVolo', userId);
      this.kill(key, userId);
    }
    // gli abitanti si possono essere rialzati nel frattempo
    const lying =
      kind !== 'casa' || ['a-terra', 'morto'].includes(this.room.world.rmode[id]?.mode ?? '');
    if (!lying || (kind !== 'casa' && !this.room.world.bodies[key])) return;
    this.set(key, { ...this.room.world.bodies[key], pos }, userId);
    if (this.room.world.bodies[key]!.dead) return;
    if (kind === 'casa') this.room.residents.rUntil.get(id)!.until = Date.now() + STUN_MS;
    else if (this.bUntil.has(key)) this.bUntil.set(key, Date.now() + STUN_MS);
  }

  /** chi era steso si rialza, e un compagno non si tiene in braccio per sempre */
  tick(now: number) {
    for (const [key, until] of this.bUntil)
      if (now >= until) {
        // si rialza; il cane, offeso, ricomincia ad abbaiare
        this.bUntil.delete(key);
        const at = this.room.world.bodies[key]?.pos;
        this.set(key, null, '');
        if (key.startsWith('cane:')) {
          this.room.alarm.raise(TRAP_LOUD.cane * 0.5);
          if (at) this.room.alarm.lastNoise = at;
        }
      }
    // un compagno non si tiene in braccio per sempre
    for (const c of this.room.clients.values())
      if (
        c.state.lift?.body.startsWith('compagno:') &&
        now - (this.liftAt.get(c.state.id) ?? now) > 12000
      )
        this.dropLift(c.state.id);
  }
}
