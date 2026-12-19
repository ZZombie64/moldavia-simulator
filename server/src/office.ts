import {
  OFFICE_AIM_MS,
  OFFICE_FINE_CAUGHT,
  OFFICE_FINE_SHOT,
  OFFICE_GUARD_COOL_MS,
  OFFICE_GUARD_SHOTS,
  OFFICE_DOOR,
  OFFICE_DOOR_REACH,
  OFFICE_KEY,
  OFFICE_RAID_MS,
  OFFICE_SEATS,
  freshOffice,
  inOffice,
  officeCallMs,
  officeGuards,
  officeKey,
  type OfficeAction,
  type OfficeState,
  type ServerMessage,
  type ShotHit,
  type Vec3,
} from '@game/shared';

// L'ufficio NAVI (shared/src/office.ts). Di giorno: l'allarme, chi alza le mani, chi telefona alla milizia, le
// guardie che sparano se la banda ammazza qualcuno, chi muore. Di notte: la porta da scassinare e le guardie, che
// sparano a chi vedono dentro. Il server tiene lo stato e decide; dove sono le persone lo calcola ogni client
// dall'ora del server, uguale per tutti.

/** Quello che l'ufficio chiede alla stanza. */
export interface OfficeHost {
  isDay(): boolean;
  isNight(): boolean;
  /** di notte: la porta a vetri è stata scassinata (la roba dentro ora si prende) */
  unlocked(by: string): void;
  /** i giocatori e dove sono */
  people(): { id: string; pos: Vec3 }[];
  broadcast(msg: ServerMessage): void;
  /** colpito o preso. Di giorno si risveglia alla base e la banda paga; di notte è fuori come in una casa */
  out(id: string, why: 'preso' | 'sparato', fine: number): void;
}

/** chi è appena stato tolto di mezzo non lo si ritocca finché non è tornato alla base (ms) */
const OUT_GRACE_MS = 8000;

export class Office {
  state: OfficeState = freshOffice();
  /** colpi sparati da ogni guardia, e quando può di nuovo prendere la mira */
  private fired = new Map<number, number>();
  private readyAt = new Map<number, number>();
  /** chi è stato appena preso o colpito */
  private outUntil = new Map<string, number>();

  constructor(private readonly host: OfficeHost) {}

  /** ogni giorno l'ufficio riapre come nuovo; di notte resta chiuso */
  reset() {
    this.state = freshOffice();
    this.fired.clear();
    this.readyAt.clear();
    this.outUntil.clear();
  }

  private alive(k: string) {
    return !this.state.dead.includes(k);
  }

  /** gli impiegati: urla, chi scappa e chi telefona (solo di giorno, di notte non c'è nessuno) */
  private alarm(now: number) {
    if (this.host.isDay() && !this.state.alert) this.state.alert = now;
  }

  /** le guardie tirano fuori la pistola e sparano a chi della banda vedono */
  private hostile(now: number) {
    if (!this.state.hostile) this.state.hostile = now;
  }

  private guards() {
    return officeGuards(this.host.isNight());
  }

  /** quello che dice un client: la guardia lo vede, punta l'arma a un impiegato, la guardia gli ha sparato */
  act(userId: string, pos: Vec3, act: OfficeAction) {
    const night = this.host.isNight();
    if (!act || typeof act !== 'object' || this.state.raided) return;
    if (!this.host.isDay() && !night) return;
    const now = Date.now();
    const s = this.state;
    if ((this.outUntil.get(userId) ?? 0) > now) return;
    // la porta a vetri, di notte, da davanti
    if (act.a === 'unlock') {
      if (!night || s.open) return;
      if (Math.hypot(pos[0] - OFFICE_DOOR.x, pos[2] - OFFICE_DOOR.z) > OFFICE_DOOR_REACH) return;
      s.open = true;
      this.host.unlocked(userId);
      return;
    }
    if (!inOffice(pos)) return;
    switch (act.a) {
      case 'seen': {
        const g = act.g;
        if (!Number.isInteger(g) || g < 0 || g >= this.guards() || !this.alive(officeKey('g', g)))
          return;
        // di notte chi è dentro è un ladro: la guardia che lo vede spara. Di giorno solo dopo che la banda ha
        // ammazzato qualcuno (Davide, 19 dicembre)
        if (night) this.hostile(now);
        if (!s.hostile || s.aims[g]) return;
        if ((this.readyAt.get(g) ?? 0) > now || (this.fired.get(g) ?? 0) >= OFFICE_GUARD_SHOTS)
          return;
        s.aims[g] = { target: userId, at: now };
        return;
      }
      case 'aim': {
        if (night) return;
        const w = act.w;
        if (!Number.isInteger(w) || w < 0 || w >= OFFICE_SEATS.length) return;
        if (!this.alive(officeKey('w', w)) || s.hands[w]) return;
        // puntato: alza le mani (e se stava facendo il numero, lo lascia lì). Grida: l'allarme scatta
        s.hands[w] = now;
        this.alarm(now);
        return;
      }
      case 'gshot': {
        const g = act.g;
        const aim = Number.isInteger(g) ? s.aims[g] : undefined;
        if (!aim || aim.target !== userId || now < aim.at + OFFICE_AIM_MS - 400) return;
        delete s.aims[g];
        this.fired.set(g, (this.fired.get(g) ?? 0) + 1);
        this.readyAt.set(g, now + OFFICE_GUARD_COOL_MS);
        const hit = act.hit === true;
        this.host.broadcast({ t: 'officeShot', g, target: userId, hit });
        if (hit) this.takeOut(userId, 'sparato', now);
        return;
      }
    }
  }

  /** un colpo dell'Armato dentro l'ufficio: chi va giù (a piombini nessuno). Restituisce i colpi buoni */
  shot(hits: ShotHit[], bb: boolean) {
    const now = Date.now();
    const night = this.host.isNight();
    this.alarm(now);
    // di notte uno sparo lì dentro sveglia tutte le guardie
    if (night) this.hostile(now);
    const workers = night ? 0 : OFFICE_SEATS.length;
    const good = hits.filter(
      (h): h is Extract<ShotHit, { who: 'office' }> =>
        !!h &&
        h.who === 'office' &&
        typeof h.k === 'string' &&
        OFFICE_KEY.test(h.k) &&
        Number(h.k.slice(1)) < (h.k[0] === 'w' ? workers : this.guards()) &&
        this.alive(h.k),
    );
    // una guardia impallinata capisce lo stesso: tira fuori la pistola
    if (good.some((h) => h.k[0] === 'g')) this.hostile(now);
    if (bb) return good;
    // qualcuno è morto: le guardie sparano
    if (good.length) this.hostile(now);
    for (const h of good) {
      this.state.dead.push(h.k);
      if (h.k[0] === 'g') delete this.state.aims[Number(h.k.slice(1))];
    }
    return good;
  }

  private takeOut(id: string, why: 'preso' | 'sparato', now: number) {
    if ((this.outUntil.get(id) ?? 0) > now) return;
    this.outUntil.set(id, now + OUT_GRACE_MS);
    for (const [g, a] of Object.entries(this.state.aims))
      if (a.target === id) delete this.state.aims[Number(g)];
    this.host.out(id, why, why === 'preso' ? OFFICE_FINE_CAUGHT : OFFICE_FINE_SHOT);
  }

  tick(now: number) {
    const day = this.host.isDay();
    if (!day && !this.host.isNight()) return;
    const s = this.state;
    // chi telefona e nessuno ha fermato finisce il numero: la milizia è per strada
    if (day && s.alert && !s.police)
      for (let i = 0; i < OFFICE_SEATS.length; i++) {
        if (OFFICE_SEATS[i]!.react !== 'telefona' || s.hands[i]) continue;
        if (!this.alive(officeKey('w', i)) || now < s.alert + officeCallMs(i)) continue;
        s.police = now + OFFICE_RAID_MS;
        s.caller = i;
        break;
      }
    if (s.police && !s.raided && now >= s.police) s.raided = true;
    // la milizia è dentro: chi c'è (o ci entra) è preso
    if (s.raided)
      for (const p of this.host.people()) if (inOffice(p.pos)) this.takeOut(p.id, 'preso', now);
    // la guardia che mira chi se n'è andato, o chi non risponde, lascia perdere
    for (const [g, a] of Object.entries(s.aims))
      if (now > a.at + OFFICE_AIM_MS + 2500) delete s.aims[Number(g)];
  }
}
