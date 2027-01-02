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
  NEIGHBOUR,
  NOWHERE,
  type BlockAlarm,
  blockAt,
  blocksNear,
} from '@game/shared';
import { isVec } from './kit.js';
import type { Room } from '../room.js';

/** uno sparo lo sentono anche i palazzi qui attorno, la metà (m) */
const SHOT_REACH = 70;

/** quanto sono svegli in un palazzo */
interface Block {
  level: number;
  /** l'ultimo rumore che hanno sentito, e quando hanno gridato */
  noise: Vec3;
  shout: number;
  /** uno è al telefono: fino a quando, e quanto baccano ha sentito intanto */
  phone: { until: number; heard: number } | null;
  /** quante volte ha già messo giù, quante ha chiamato, e quando */
  spared: number;
  calls: number;
}

/**
 * L’allarme dei vicini: rumori, colpe, chiamate alla milizia e rinforzi. Ogni palazzo ha la sua barra [Phil, 2 gennaio]:
 * prima ce n'era una per tutta la città, e cambiare zona non serviva a niente.
 */
export class Alarm {
  constructor(private readonly room: Room) {}

  /** l'allarme più alto di stanotte (per «Nessuno ha visto niente») */
  peak = 0;
  private blocks = new Map<number, Block>();
  /** fino a quando il rumore che arriva è l'eco di uno sparo (vedi raise) */
  private shotUntil = 0;
  /** di chi è la colpa: barra dell'allarme alzata per giocatore e causa (cala col tempo), e l'ultima scritta */
  private blames = new Map<string, { n: number; at: number; last: number }>();
  /** quanto ognuno ha alzato la barra di recente (cala come lei): chi ne ha di più ha fatto chiamare la milizia */
  private guilt = new Map<string, { n: number; at: number }>();
  lastNoise: Vec3 = [0, 0, 0];
  lastCall = 0;
  private calls = 0;
  /** quante di quelle erano rinforzi, quante in questo inseguimento, e quando c'è stato l'ultimo e si inseguiva */
  private backups = 0;
  private chase = { sent: 0, at: 0, seen: 0 };

  /**
   * Alza l'allarme del palazzo che è lì. Nei secondi dopo uno sparo il resto del baccano non conta (SHOT_ECHO_MS):
   * il colpo l'ha già alzato di tanto per conto suo.
   */
  raise(amount: number, pos: Vec3 | undefined) {
    if (!(amount > 0) || Date.now() < this.shotUntil) return 0;
    this.add(amount, pos);
    return amount;
  }

  /** alza la barra e basta, anche durante l'eco di uno sparo */
  add(amount: number, pos: Vec3 | undefined) {
    const at = pos ?? this.lastNoise;
    this.lastNoise = at;
    this.hear(blockAt(at[0], at[2]), amount, at);
  }

  private block(bi: number, at: Vec3) {
    let b = this.blocks.get(bi);
    if (!b)
      this.blocks.set(
        bi,
        (b = { level: 0, noise: at, shout: 0, phone: null, spared: 0, calls: 0 }),
      );
    return b;
  }

  private hear(bi: number, amount: number, at: Vec3) {
    const b = this.block(bi, at);
    // dove avete già rubato, o dove hanno già chiamato, dormono con un occhio aperto
    const up = amount * (this.room.world.hot.includes(bi) ? NEIGHBOUR.hot : 1);
    b.level = Math.min(100, b.level + up);
    b.noise = at;
    if (b.phone) b.phone.heard += up;
  }

  /** uno sparo vero: alza la barra qui e un po' attorno, copre il resto del baccano, e la milizia sa dove venire */
  gunshot(pos: Vec3, amount: number) {
    this.add(amount, pos);
    for (const { bi } of blocksNear(pos[0], pos[2], SHOT_REACH).slice(1))
      this.hear(bi, amount / 2, pos);
    this.shotUntil = Date.now() + SHOT_ECHO_MS;
  }

  /** qualcuno ha già gridato lì: per un po' non gridano altri */
  shouted(pos: Vec3) {
    this.lastNoise = pos;
    this.block(blockAt(pos[0], pos[2]), pos).shout = Date.now();
  }

  /** un abitante che vi ha visti ha finito di telefonare: lui non mette giù */
  rang(now: number, pos: Vec3) {
    this.lastNoise = pos;
    const b = this.block(blockAt(pos[0], pos[2]), pos);
    b.level = Math.max(b.level, ALARM_CALL);
    b.phone = null;
    b.calls++;
    this.report(now, pos, this.guiltiest());
  }

  /** i palazzi che stanotte hanno chiamato */
  callers = () =>
    [...this.blocks].filter(([bi, b]) => bi !== NOWHERE && b.calls > 0).map(([bi]) => bi);

  /** per gli schermi: solo dove c'è qualcosa da sapere */
  net(now: number): BlockAlarm[] {
    return [...this.blocks]
      .filter(([, b]) => b.level >= 1 || b.phone)
      .map(([bi, b]) => ({
        b: bi,
        n: Math.round(b.level),
        at: b.noise,
        ...(b.phone ? { phone: Math.max(0, b.phone.until - now) } : {}),
      }));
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

  /** qualcuno ha chiamato la milizia, per colpa di by: non più di NEIGHBOUR.night volte a notte (i rinforzi non contano) */
  report(now: number, pos: Vec3, by: string | undefined) {
    if (this.tired) return;
    this.lastCall = now;
    this.police(pos);
    if (by && this.room.clients.has(by)) this.room.broadcast({ t: 'blame', by, what: 'milizia' });
  }
  private get tired() {
    return this.calls - this.backups >= NEIGHBOUR.night;
  }

  /** la notte ricomincia da zero */
  reset() {
    this.peak = this.shotUntil = 0;
    this.blocks.clear();
    this.blames.clear();
    this.guilt.clear();
    this.calls = this.backups = this.lastCall = 0;
    this.chase = { sent: 0, at: 0, seen: 0 };
  }

  /** le barre calano da sole col silenzio */
  decay(dt: number) {
    for (const b of this.blocks.values()) {
      b.level = Math.max(0, b.level - ALARM_DECAY * dt);
      this.peak = Math.max(this.peak, b.level);
    }
  }

  /** troppo baccano: qualcuno grida dalla finestra */
  shout(now: number) {
    for (const b of this.blocks.values()) {
      if (b.level < ALARM_SHOUT || now - b.shout <= 12000) continue;
      b.shout = now;
      this.room.broadcast({ t: 'shout', pos: b.noise });
    }
  }

  /** ancora di più: uno va al telefono. Chi sta zitto finché compone il numero lo fa tornare a letto */
  callPolice(now: number) {
    for (const b of this.blocks.values()) {
      if (!b.phone) {
        if (
          b.level >= ALARM_CALL &&
          b.calls < NEIGHBOUR.each &&
          !this.tired &&
          now - this.lastCall > NEIGHBOUR.gap
        )
          b.phone = { until: now + NEIGHBOUR.ms, heard: 0 };
        continue;
      }
      if (now < b.phone.until) continue;
      const loud = b.phone.heard >= (b.spared ? NEIGHBOUR.again : NEIGHBOUR.quiet);
      b.phone = null;
      if (!loud) {
        b.spared++;
        b.level = Math.min(b.level, NEIGHBOUR.calm);
        continue;
      }
      b.calls++;
      b.level = Math.min(b.level, ALARM_CALL) - 25;
      this.report(now, b.noise, this.guiltiest());
    }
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
      this.room.bikes.aboard(id);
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
    const up = this.raise(Math.min(amount - ALARM_DEAF, 30), pos);
    this.blame(userId, isNoiseCause(why) ? why : 'rumore', up);
  }
}
