import {
  type Vec3,
  type BlameWhat,
  type ResidentKind,
  BLAME_FADE,
  BLAME_MIN,
  BLAME_GAP_MS,
  BACKUP,
  streetCars,
  type NoiseCause,
  ALARM_DEAF,
  isNoiseCause,
  SHOT_ECHO_MS,
  ALARM_DECAY,
  ALARM_SHOUT,
  ALARM_CALL,
} from '@game/shared';
import { isVec } from './kit.js';
import type { Room } from '../room.js';

/** L’allarme del vicinato: rumori, colpe, chiamate alla milizia e rinforzi. */
export class Alarm {
  constructor(private readonly room: Room) {}

  /** l'allarme più alto di stanotte (per «Nessuno ha visto niente») */
  peak = 0;
  // rischio: allarme del vicinato, chiamate alla milizia, agenti (simulati dal capo)
  level = 0;
  /** fino a quando il rumore che arriva è l'eco di uno sparo (vedi raise) */
  private shotUntil = 0;
  /** di chi è la colpa: barra dell'allarme alzata per giocatore e causa (cala col tempo), e l'ultima scritta */
  private blames = new Map<string, { n: number; at: number; last: number }>();
  /** quanto ognuno ha alzato la barra di recente (cala come lei): chi ne ha di più ha fatto chiamare la milizia */
  private guilt = new Map<string, { n: number; at: number }>();
  lastNoise: Vec3 = [0, 0, 0];
  lastShout = 0;
  lastCall = 0;
  private calls = 0;
  /** quante di quelle erano rinforzi, quante in questo inseguimento, e quando c'è stato l'ultimo e si inseguiva */
  private backups = 0;
  private chase = { sent: 0, at: 0, seen: 0 };

  /**
   * Alza l'allarme dei vicini. Nei secondi dopo uno sparo il resto del baccano non conta (SHOT_ECHO_MS):
   * il colpo l'ha già alzato di tanto per conto suo.
   */
  raise(amount: number) {
    if (Date.now() < this.shotUntil) return 0;
    this.add(amount);
    return amount;
  }

  /** alza la barra e basta, anche durante l'eco di uno sparo */
  add(amount: number) {
    this.level = Math.min(100, this.level + amount);
  }

  /** uno sparo vero: alza la barra, copre il resto del baccano per un po', e la milizia sa dove venire */
  gunshot(pos: Vec3, amount: number) {
    this.add(amount);
    this.shotUntil = Date.now() + SHOT_ECHO_MS;
    this.lastNoise = pos;
  }

  /** parte una volante */
  police(pos: Vec3, backup = false) {
    this.room.broadcast({
      t: 'call',
      pos,
      id: `m${this.calls++}`,
      ...(backup ? { backup } : {}),
    });
  }

  /** qualcuno ha chiamato la milizia, per colpa di by: non più di tre volte a notte (i rinforzi non contano) */
  report(now: number, pos: Vec3, by: string | undefined) {
    if (this.tired) return;
    this.lastCall = now;
    this.police(pos);
    if (by && this.room.clients.has(by)) this.room.broadcast({ t: 'blame', by, what: 'milizia' });
  }
  private get tired() {
    return this.calls - this.backups >= 3;
  }

  /** la notte ricomincia da zero */
  reset() {
    this.level = this.peak = this.shotUntil = 0;
    this.blames.clear();
    this.guilt.clear();
    this.calls = this.backups = this.lastCall = this.lastShout = 0;
    this.chase = { sent: 0, at: 0, seen: 0 };
  }

  /** la barra cala da sola col silenzio */
  decay(dt: number) {
    this.level = Math.max(0, this.level - ALARM_DECAY * dt);
    this.peak = Math.max(this.peak, this.level);
  }

  /** troppo baccano: qualcuno grida dalla finestra */
  shout(now: number) {
    if (this.level < ALARM_SHOUT || now - this.lastShout <= 12000) return;
    this.lastShout = now;
    this.room.broadcast({ t: 'shout', pos: this.lastNoise });
  }

  /** ancora di più: chiamano la milizia */
  callPolice(now: number) {
    if (this.level < ALARM_CALL || now - this.lastCall <= 60000 || this.tired) return;
    this.level -= 25;
    this.report(now, this.lastNoise, this.guiltiest());
  }

  /**
   * Di chi è la colpa: by ha alzato la barra dei vicini di amount facendo what. Si somma per giocatore e causa;
   * quando arriva a BLAME_MIN esce scritto a tutti (non più di una volta ogni BLAME_GAP_MS per la stessa cosa).
   */
  blame(by: string, what: BlameWhat, amount: number, who?: ResidentKind) {
    if (!by || this.room.phase !== 'night' || !(amount > 0) || !this.room.clients.has(by)) return;
    const now = Date.now();
    const fade = (x: { n: number; at: number }) =>
      Math.max(0, x.n - ((now - x.at) / 1000) * BLAME_FADE);
    const g = this.guilt.get(by);
    this.guilt.set(by, { n: (g ? fade(g) : 0) + amount, at: now });
    const key = `${by}|${what}`;
    const b = this.blames.get(key) ?? { n: 0, at: now, last: 0 };
    b.n = fade(b) + amount;
    b.at = now;
    if (b.n >= BLAME_MIN && now - b.last >= BLAME_GAP_MS) {
      b.last = now;
      b.n = 0;
      this.room.broadcast({ t: 'blame', by, what, ...(who ? { who } : {}) });
    }
    this.blames.set(key, b);
  }

  /** una volante insegue un mezzo: per radio ne arrivano altre, una ogni tanto (nel colpo ci pensa fuga.ts) */
  backup(now: number) {
    if (this.room.heist) return;
    const c = this.chase;
    const riding = (id: string) =>
      this.room.car.seats.includes(id) ||
      this.room.bikes.moped.rider === id ||
      this.room.bikes.sidecar?.rider === id ||
      this.room.bikes.own?.rider === id;
    const on = this.room.npcs.filter((n) => n.seat === 0 && n.mode === 'chase' && !n.lost);
    const lead = on.find((n) => n.prey && riding(n.prey));
    if (!lead) {
      if (now - c.seen > BACKUP.calm) c.sent = 0;
      // il primo rinforzo non arriva insieme alla prima volante
      c.at = Math.max(c.at, now + BACKUP.every / 2);
      return;
    }
    c.seen = now;
    if (now < c.at || c.sent >= BACKUP.most || on.length >= streetCars(this.room.clients.size))
      return;
    c.at = now + BACKUP.every;
    c.sent++;
    this.backups++;
    const pos = this.room.clients.get(lead.prey!)?.state.pos ?? lead.pos;
    this.police(pos, true);
  }

  /** chi ha alzato di più la barra di recente (per dire di chi è la colpa della milizia) */
  private guiltiest() {
    const now = Date.now();
    let best = '';
    let most = 0;
    for (const [id, g] of this.guilt) {
      const n = g.n - ((now - g.at) / 1000) * BLAME_FADE;
      if (n > most && this.room.clients.has(id)) [best, most] = [id, n];
    }
    return best;
  }

  noise(userId: string, pos: Vec3, amount: number, why?: NoiseCause) {
    const c = this.room.free(userId);
    if (!c || !(amount > 0) || !isVec(pos)) return;
    // nel colpo in banca l'allarme è quello della banca (heist.ts): il quartiere dorme
    if (this.room.heist) return;
    if (amount <= ALARM_DEAF) return;
    const up = this.raise(Math.min(amount - ALARM_DEAF, 30));
    this.blame(userId, isNoiseCause(why) ? why : 'rumore', up);
    this.lastNoise = pos;
  }
}
