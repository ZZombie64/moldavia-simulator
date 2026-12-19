import {
  OFFICE_AIM_MS,
  OFFICE_FINE_CAUGHT,
  OFFICE_FINE_SHOT,
  OFFICE_GUARD_COOL_MS,
  OFFICE_GUARD_SHOTS,
  OFFICE_GUARDS,
  OFFICE_KEY,
  OFFICE_RAID_MS,
  OFFICE_SEATS,
  freshOffice,
  inOffice,
  officeCallMs,
  officeKey,
  type OfficeAction,
  type OfficeState,
  type ServerMessage,
  type ShotHit,
  type Vec3,
} from '@game/shared';

// L'ufficio NAVI di giorno (shared/src/office.ts): l'allarme, chi alza le mani, chi telefona alla milizia, le guardie
// che sparano, chi muore. Il server tiene lo stato e decide; dove sono le persone lo calcola ogni client dall'ora del
// server, uguale per tutti. Di notte l'ufficio è chiuso e qui non succede niente.

/** Quello che l'ufficio chiede alla stanza. */
export interface OfficeHost {
  isDay(): boolean;
  /** i giocatori e dove sono */
  people(): { id: string; pos: Vec3 }[];
  broadcast(msg: ServerMessage): void;
  /** di giorno, fuori per un momento: si risveglia alla base e la banda paga */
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

  private alarm(now: number) {
    if (!this.state.alert) this.state.alert = now;
  }

  /** quello che dice un client: la guardia lo vede, punta l'arma a un impiegato, la guardia gli ha sparato */
  act(userId: string, pos: Vec3, act: OfficeAction) {
    if (!this.host.isDay() || !act || typeof act !== 'object' || this.state.raided) return;
    const now = Date.now();
    const s = this.state;
    if ((this.outUntil.get(userId) ?? 0) > now || !inOffice(pos)) return;
    switch (act.a) {
      case 'seen': {
        const g = act.g;
        if (!Number.isInteger(g) || g < 0 || g >= OFFICE_GUARDS || !this.alive(officeKey('g', g)))
          return;
        // ti vede con l'arma in mano: allarme. Senza, ti spara solo se l'allarme c'è già
        if (act.gun === true) this.alarm(now);
        if (!s.alert || s.aims[g]) return;
        if ((this.readyAt.get(g) ?? 0) > now || (this.fired.get(g) ?? 0) >= OFFICE_GUARD_SHOTS)
          return;
        s.aims[g] = { target: userId, at: now };
        return;
      }
      case 'aim': {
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
    this.alarm(now);
    const good = hits.filter(
      (h): h is Extract<ShotHit, { who: 'office' }> =>
        !!h &&
        h.who === 'office' &&
        typeof h.k === 'string' &&
        OFFICE_KEY.test(h.k) &&
        Number(h.k.slice(1)) < (h.k[0] === 'w' ? OFFICE_SEATS.length : OFFICE_GUARDS) &&
        this.alive(h.k),
    );
    if (bb) return good;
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
    if (!this.host.isDay()) return;
    const s = this.state;
    // chi telefona e nessuno ha fermato finisce il numero: la milizia è per strada
    if (s.alert && !s.police)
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
