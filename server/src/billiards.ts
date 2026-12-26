import {
  BILLIARD_WIN,
  L,
  Rolling,
  T,
  garageOf,
  nearBilliard,
  newTable,
  respot,
  type GangState,
  type GarageAction,
  type ServerMessage,
  type TableState,
  type TableWin,
  type Txt,
  type Vec3,
} from '@game/shared';

/** Quello che il biliardo chiede alla stanza */
export interface BilliardsHost {
  readonly gang: GangState;
  /** dov'è e come si chiama chi gioca, se è ancora qui */
  who(id: string): { name: string; pos: Vec3 } | undefined;
  tell(m: ServerMessage): void;
  won(id: string): void;
}

type Asked<K extends GarageAction['do']> = Extract<GarageAction, { do: K }>;

/** La partita a biliardo (shared/src/billiards.ts): a chi tocca, i punti, chi ha vinto. Non si salva. */
export class Billiards {
  table: TableState = newTable();
  /** fin quando rotolano le palle dell'ultimo tiro (ms) */
  private busy = 0;

  constructor(private readonly host: BilliardsHost) {}

  get news(): ServerMessage {
    return { t: 'table', table: this.table };
  }
  private here(id: string) {
    const p = this.host.who(id);
    return !!p && nearBilliard(p.pos);
  }
  private get bought() {
    const { gang } = this.host;
    return garageOf(gang) === 3 && !!gang.luxury?.includes('biliardo');
  }

  /** prende la stecca: da adesso conta nei turni */
  join(id: string): null {
    if (!this.bought || !this.here(id) || id in this.table.score) return null;
    this.table.score[id] = 0;
    this.host.tell(this.news);
    return null;
  }

  /** chi deve tirare, se non è lui ed è ancora qui; se se n'è andato, tocca a chi c'è */
  private holder(id: string) {
    const { turn } = this.table;
    return turn !== null && turn !== id && this.here(turn) ? this.host.who(turn) : undefined;
  }

  /** la stecca di chi mira, per chi guarda */
  aim(id: string, { dx, dz, pull }: Asked<'aim'>): null {
    if (!this.bought || !this.here(id) || this.holder(id) || Date.now() < this.busy) return null;
    const len = Math.sqrt(dx * dx + dz * dz);
    if (![dx, dz, pull].every(Number.isFinite) || !(len > 1e-6)) return null;
    this.host.tell({ t: 'cue', by: id, dx: dx / len, dz: dz / len, pull: clamp(pull, 0, 1) });
    return null;
  }

  /** la piramide da capo: solo se al tavolo non c'è nessun altro che gioca */
  rerack(id: string): Txt | null {
    if (!this.bought || !this.here(id) || Date.now() < this.busy) return null;
    if (Object.keys(this.table.score).some((o) => o !== id && this.here(o)))
      return T(() =>
        L(
          'C’è una partita in corso: la piramide si rifà quando finisce',
          'There’s a game on: the balls get racked when it’s over',
          'Hay una partida en marcha: el triángulo se rehace al terminar',
        ),
      );
    this.table = { ...newTable(), score: { [id]: 0 } };
    this.host.tell(this.news);
    return null;
  }

  shoot(id: string, { dx, dz, power, side, top }: Asked<'shot'>): Txt | null {
    this.join(id);
    if (!this.bought || !this.here(id)) return null;
    const len = Math.sqrt(dx * dx + dz * dz);
    if (
      ![dx, dz, power, side, top].every(Number.isFinite) ||
      !(len > 1e-6) ||
      Date.now() < this.busy
    )
      return null;
    const { table } = this;
    const holder = this.holder(id);
    if (holder) {
      const { name } = holder;
      return T(() => L(`Tocca a ${name}`, `It’s ${name}’s turn`, `Le toca a ${name}`));
    }
    // l'effetto sta dentro la palla
    const off = Math.max(1, Math.sqrt(side * side + top * top));
    const shot = {
      by: id,
      dx: dx / len,
      dz: dz / len,
      power: clamp(power, 0, 1),
      side: side / off,
      top: top / off,
    };
    const from = table.balls;
    const roll = new Rolling(from, shot).finish();
    const { balls, potted } = roll;
    const foul = potted.includes(0);
    if (foul) {
      // battente in buca: torna sul panno, e quello che è entrato con lei non vale
      for (const i of potted) if (i) respot(balls, i, -0.5);
      respot(balls, 0, 0.62);
    } else table.score[id]! += potted.length;
    table.balls = balls;
    table.turn = potted.length && !foul ? id : this.next(id);
    table.shots++;
    const won = this.settle(id);
    this.busy = Date.now() + roll.seconds * 1000;
    this.host.tell({ t: 'table', table: this.table, shot, from, ...(won && { won }) });
    return null;
  }

  /** dopo di lui, il primo che è ancora attorno al tavolo; se non c'è nessuno, di nuovo lui */
  private next(id: string) {
    const all = Object.keys(this.table.score);
    const at = all.indexOf(id);
    return [...all.slice(at + 1), ...all.slice(0, at)].find((o) => this.here(o)) ?? id;
  }

  /** otto punti, o panno vuoto (in tre o più può capitare): partita finita, si rifà la piramide */
  private settle(id: string): TableWin | null {
    const { score, balls, turn, shots } = this.table;
    const empty = balls.every((b, i) => !i || !b);
    if (score[id]! < BILLIARD_WIN && !empty) return null;
    const [best] = Object.entries(score).sort((a, b) => b[1] - a[1])[0]!;
    // da soli si vince sempre: non conta
    if (Object.keys(score).length > 1) this.host.won(best);
    const still = Object.keys(score).filter((p) => this.here(p));
    this.table = {
      ...newTable(),
      score: Object.fromEntries(still.map((p) => [p, 0])),
      turn,
    };
    return { id: best, n: score[best]!, shots };
  }
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
