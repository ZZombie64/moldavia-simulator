import {
  GAS,
  bankClear,
  bankFree,
  bankRoute,
  bankSees,
  roomAt,
  roomOf,
  type BankDoorway,
  type BankPlan,
  type DrillDoor,
  type GuardKind,
  type GuardMode,
  type HeistWhy,
  type RoomId,
} from '@game/shared';

// Come combattono le guardie e la milizia quando è scattato l'allarme (il resto del colpo sta in heist.ts). Ognuno ha un
// compito: chi tiene il fuoco da lontano, chi va avanti, chi aggira passando da un'altra porta. Scelgono un posto da cui
// si vede il bersaglio, meglio se dietro un mobile, e mai lo stesso di un compagno; sparano a raffiche, si abbassano, si
// spostano. Se il trapano resta solo lo fermano, e a chi sta sempre nello stesso angolo tirano un lacrimogeno.

export interface XZ {
  x: number;
  z: number;
}
export interface Foe extends XZ {
  id: string;
  crouch: boolean;
  torch?: boolean;
  /** quanto si sentono i suoi passi (suole) */
  hush?: number;
}
export interface Guard extends XZ {
  k: string;
  kind: GuardKind;
  yaw: number;
  mode: GuardMode;
  hp: number;
  /** il giro: stanza corrente nella lista, la strada che sta facendo, fin quando sta fermo */
  loop: RoomId[];
  step: number;
  path: XZ[];
  wait: number;
  /** quanto ha capito di quello che vede (0–1), e di chi */
  notice: number;
  by: string;
  callAt: number;
  handsUntil: number;
  /** tenuta ferma da dietro fino a; quando ha sentito l'ultima cosa, e quando si muove per andare a vedere */
  heldUntil: number;
  heardAt: number;
  pause: number;
  /** l'ultimo posto dove ha visto qualcuno, il corpo che va a guardare, fino a quando resta sul chi vive */
  seen: XZ | null;
  body: string;
  alert: number;
  /** in combattimento: il compito, dove va a mettersi, cosa sta facendo e fino a quando */
  job: 'fuoco' | 'avanti' | 'fianco';
  spot: (XZ & { cover: boolean }) | null;
  doing: 'va' | 'spara' | 'giu' | 'sabota';
  until: number;
  /** colpi che restano nella raffica, raffiche da questo posto, quando parte il prossimo colpo */
  burst: number;
  rounds: number;
  nextShot: number;
  target: string;
  lostAt: number;
  /** in silenzio: il posto fisso (l'operatore), la telecamera rotta che va a guardare, dove si volta mentre sta fermo */
  post?: XZ & { yaw: number };
  cam?: number;
  turn?: number;
  /** perché sta chiamando, e quando la ronda se ne va */
  why?: HeistWhy;
  leaves?: number;
}

export interface Battle {
  plan: BankPlan;
  /** porte aperte, e porte per cui passano loro (hanno le chiavi) */
  open(): string[];
  ways(): string[];
  shoot(g: Guard, target: string, hit: boolean, dmg: number): void;
  gas(from: Guard, at: XZ): void;
  /** il trapano che gira: su quale porta, se c'è */
  drill(): DrillDoor | null;
  jam(): void;
  move(g: Guard, speed: number, dt: number): boolean;
}

const TAU = Math.PI * 2;
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** la gente guarda verso −z girata di yaw */
export const yawTo = (dx: number, dz: number) => Math.atan2(-dx, -dz);
const gap = (a: XZ, b: XZ) => Math.hypot(a.x - b.x, a.z - b.z);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** quanto spazio si tiene ognuno (m) */
export const ELBOW = 0.75;
const RANGE = 17;
const STAND = 1.5;
const LOW = 0.95;
/** a che distanza lavora chi ha quel compito */
const IDEAL = { fuoco: 9, avanti: 4, fianco: 6 } as const;
interface Arm {
  run: number;
  /** colpi per raffica, ms fra un colpo e l'altro, mira, danno */
  burst: [number, number];
  gap: number;
  aim: number;
  dmg: [number, number];
}
const ARMS: Record<GuardKind, Arm> = {
  vecchio: { run: 2.7, burst: [1, 2], gap: 480, aim: 0.56, dmg: [9, 13] },
  giovane: { run: 3.4, burst: [2, 3], gap: 400, aim: 0.58, dmg: [9, 13] },
  capo: { run: 3.1, burst: [2, 3], gap: 360, aim: 0.66, dmg: [10, 14] },
  milite: { run: 3.4, burst: [3, 4], gap: 130, aim: 0.6, dmg: [6, 9] },
  assalto: { run: 3, burst: [4, 6], gap: 110, aim: 0.6, dmg: [7, 10] },
};
/** quanto regge ognuno */
export const HP: Record<GuardKind, number> = {
  vecchio: 60,
  giovane: 60,
  capo: 80,
  milite: 80,
  assalto: 150,
};
const SABOTAGE_MS = 3500;
/** chi resta lì (entro CAMP metri) per tanto si prende il lacrimogeno */
const CAMP = 2.6;
const CAMP_MS = 11000;
const GAS_EVERY_MS = 17000;

export class Assault {
  private coverSpots: XZ[] | null = null;
  /** dove sta fermo ognuno di chi gioca, e da quando */
  private camps = new Map<string, XZ & { at: number }>();
  private nextGas = 0;
  /** da questa ondata in poi hanno i lacrimogeni */
  gasOn = false;

  constructor(private readonly b: Battle) {}

  /** i posti accanto ai mobili: lì ci si abbassa e non ci si vede */
  private covers() {
    if (this.coverSpots) return this.coverSpots;
    const { plan } = this.b;
    const all = plan.doors.map((d) => d.id);
    const out: XZ[] = [];
    for (const c of plan.covers)
      for (const [dx, dz] of [
        [c.hx + 0.48, 0],
        [-c.hx - 0.48, 0],
        [0, c.hz + 0.48],
        [0, -c.hz - 0.48],
      ] as const) {
        const p = { x: c.x + dx, z: c.z + dz };
        if (roomAt(plan, p.x, p.z) && bankFree(plan, all, p)) out.push(p);
      }
    return (this.coverSpots = out);
  }

  private sees(a: XZ, b: XZ, headY: number) {
    return gap(a, b) < RANGE && bankSees(this.b.plan, this.b.open(), a, b, headY);
  }

  /** un posto da cui colpire il bersaglio, che nessun compagno ha già preso */
  private choose(g: Guard, t: Foe, all: Guard[]) {
    const { plan } = this.b;
    const want = IDEAL[g.job];
    const mates = all.filter((o) => o !== g);
    const taken = mates.map((o) => o.spot ?? o);
    const angles = mates
      .filter((o) => o.target === t.id)
      .map((o) => Math.atan2((o.spot ?? o).z - t.z, (o.spot ?? o).x - t.x));
    const list = this.covers().filter((p) => gap(p, t) < 14);
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * TAU;
      const d = want * rand(0.6, 1.4);
      const p = { x: t.x + Math.cos(a) * d, z: t.z + Math.sin(a) * d };
      if (roomAt(plan, p.x, p.z)) list.push(bankClear(plan, p));
    }
    const scored = list
      .filter((p) => gap(p, t) > 1.8 && !taken.some((o) => gap(o, p) < 1.3))
      .map((p) => {
        const cover = !bankSees(plan, this.b.open(), t, p, LOW);
        const a = Math.atan2(p.z - t.z, p.x - t.x);
        const near = Math.min(Math.PI, ...angles.map((o) => Math.abs(wrap(o - a))));
        const v =
          Math.abs(gap(p, t) - want) * 0.8 +
          gap(p, g) * (g.job === 'fianco' ? 0.12 : 0.3) +
          (this.sees(p, t, t.crouch ? LOW : STAND) ? 0 : 7) -
          (cover ? 2.6 : 0) -
          // da lati diversi: chi aggira ci tiene di più
          near * (g.job === 'fianco' ? 2.6 : 0.9) +
          Math.random() * 1.2;
        return { x: p.x, z: p.z, cover, v };
      })
      .sort((p, q) => p.v - q.v);
    for (const p of scored.slice(0, 8)) {
      const path = this.route(g, p, g.job === 'fianco');
      if (!path) continue;
      g.spot = { x: p.x, z: p.z, cover: p.cover };
      g.path = path;
      return true;
    }
    // non ci si arriva da nessuna parte: verso di lui, fin dove si può
    g.path = this.route(g, bankClear(plan, t), false) ?? [];
    g.spot = null;
    return g.path.length > 0;
  }
  /** la strada; chi aggira evita la porta più vicina al bersaglio, se ce n'è un'altra */
  private route(g: Guard, to: XZ, around: boolean) {
    const { plan } = this.b;
    if (around) {
      const room = roomAt(plan, to.x, to.z)?.id;
      const straight = bankRoute(plan, this.b.ways(), g, to);
      const door = plan.doors
        .filter((d) => d.id !== 'bancone' && (d.a === room || d.b === room))
        .find((d: BankDoorway) => straight?.some((p) => gap(p, d) < 1));
      const other = door && bankRoute(plan, this.b.ways(), g, to, door);
      if (other) return other;
      return straight;
    }
    return bankRoute(plan, this.b.ways(), g, to);
  }

  private go(g: Guard, t: Foe, all: Guard[], now: number) {
    g.doing = 'va';
    g.rounds = 0;
    g.until = now + 7000;
    this.choose(g, t, all);
  }
  private stand(g: Guard, now: number) {
    const arm = ARMS[g.kind];
    g.doing = 'spara';
    g.burst = Math.round(rand(...arm.burst));
    // il tempo di alzare l'arma: si vede, e ci si può buttare giù
    g.nextShot = Math.max(g.nextShot, now + rand(380, 700));
    g.lostAt = 0;
  }

  /** colpito: chi è allo scoperto si sposta, chi ha un riparo ci si butta dietro */
  hurt(g: Guard, now: number) {
    if (g.doing === 'sabota') g.until = now + SABOTAGE_MS;
    if (g.kind === 'assalto' || g.doing !== 'spara' || Math.random() < 0.45) return;
    if (g.spot?.cover) {
      g.doing = 'giu';
      g.until = now + rand(1100, 2200);
    } else g.until = 0;
  }

  tick(all: Guard[], people: Foe[], now: number, dt: number) {
    if (people.length) this.drillTeam(all, people, now);
    for (const g of all) this.act(g, all, people, now, dt);
    this.spread(all, people);
    this.smoke(all, people, now);
  }

  /** il trapano lasciato solo: ci va il più vicino */
  private drillTeam(all: Guard[], people: Foe[], now: number) {
    const door = this.b.drill();
    const busy = all.find((g) => g.doing === 'sabota');
    if (!door) {
      if (busy) busy.doing = 'va';
      return;
    }
    const at = this.b.plan.trapani[door];
    if (busy || people.some((p) => gap(p, at) < 3.5)) return;
    const g = all.filter((q) => q.kind !== 'vecchio').sort((a, b) => gap(a, at) - gap(b, at))[0];
    if (!g) return;
    const path = this.route(g, bankClear(this.b.plan, at), false);
    if (!path) return;
    g.doing = 'sabota';
    g.spot = null;
    g.path = path;
    g.until = now + SABOTAGE_MS;
  }

  private act(g: Guard, all: Guard[], people: Foe[], now: number, dt: number) {
    const arm = ARMS[g.kind];
    if (!people.length) {
      // non si vede più nessuno: si passa la banca, da un riparo all'altro
      if (g.path.length) {
        g.mode = 'corre';
        g.doing = 'va';
        if (this.b.move(g, arm.run * 0.7, dt)) g.until = now + rand(1500, 4500);
      } else {
        g.mode = g.spot?.cover ? 'coperto' : 'fermo';
        // (il tempo rimasto da un'altra cosa che stava facendo non conta)
        if (now < g.until && g.until < now + 4500) return;
        const free = this.covers().filter((p) => !all.some((o) => gap(o.spot ?? o, p) < 1.3));
        const p = free[Math.floor(Math.random() * free.length)];
        g.path = (p && this.route(g, p, false)) || [];
        // dietro una porta ancora chiusa: subito un altro posto
        g.spot = p && g.path.length ? { ...p, cover: true } : null;
        g.until = now + (g.spot ? rand(1500, 4500) : 150);
      }
      return;
    }
    // il bersaglio: chi si vede ed è più vicino, senza andare tutti sullo stesso
    const seen = people.filter((p) => this.sees(g, p, p.crouch ? LOW : STAND));
    const cost = (p: Foe) =>
      gap(p, g) +
      all.filter((o) => o !== g && o.target === p.id).length * 1.5 -
      (p.id === g.target ? 2.5 : 0);
    const t = (seen.length ? seen : people).reduce((a, p) => (cost(p) < cost(a) ? p : a));
    if (t.id !== g.target) {
      g.target = t.id;
      if (g.doing === 'spara') g.nextShot = Math.max(g.nextShot, now + 350);
    }
    const eye = seen.includes(t);
    const face = (k: number) => {
      g.yaw += wrap(yawTo(t.x - g.x, t.z - g.z) - g.yaw) * Math.min(1, dt * k);
    };
    switch (g.doing) {
      case 'sabota': {
        const door = this.b.drill();
        if (!door) return void this.go(g, t, all, now);
        const at = this.b.plan.trapani[door];
        // qualcuno è tornato lì, o ce l'ha addosso: prima si pensa a lui
        if (eye && gap(g, t) < 5) return void this.stand(g, now);
        if (g.path.length) {
          g.mode = 'corre';
          this.b.move(g, arm.run, dt);
          g.until = now + SABOTAGE_MS;
          return;
        }
        g.mode = 'sabota';
        g.yaw += wrap(yawTo(at.x - g.x, at.z - g.z) - g.yaw) * Math.min(1, dt * 7);
        if (now < g.until) return;
        this.b.jam();
        return void this.go(g, t, all, now);
      }
      case 'giu':
        g.mode = 'coperto';
        face(4);
        if (now < g.until) return;
        // due o tre raffiche da un posto, poi si cambia: più vicino, o di lato
        if (g.rounds >= 3) return void this.go(g, t, all, now);
        return this.stand(g, now);
      case 'spara': {
        face(8);
        g.mode = 'spara';
        if (!eye) {
          g.lostAt ||= now;
          if (now - g.lostAt > 900) this.go(g, t, all, now);
          return;
        }
        g.lostAt = 0;
        if (now < g.nextShot) return;
        this.fire(g, t, arm, now);
        if (g.burst > 0) return;
        g.rounds++;
        if (g.spot?.cover && g.rounds < 3) {
          g.doing = 'giu';
          g.until = now + rand(800, 1700);
        } else if (g.rounds >= 2) this.go(g, t, all, now);
        else {
          g.burst = Math.round(rand(...arm.burst));
          g.nextShot = now + rand(650, 1100);
        }
        return;
      }
      case 'va': {
        if (!g.path.length || now > g.until) {
          if (eye) return this.stand(g, now);
          if (now > g.until || !g.spot || gap(g, g.spot) < 0.3) this.go(g, t, all, now);
          if (!g.path.length) {
            g.mode = 'fermo';
            return face(4);
          }
        }
        g.mode = 'corre';
        this.b.move(g, arm.run * (eye && gap(g, t) < 9 ? 0.8 : 1), dt);
        // mentre corre, se se lo trova davanti spara dall'anca
        if (eye && gap(g, t) < 10 && now >= g.nextShot) {
          face(8);
          g.burst = 1;
          this.fire(g, t, arm, now, 0.55);
          g.nextShot = now + rand(420, 800);
          // troppo vicino per continuare a correre
          if (gap(g, t) < 2.6) this.stand(g, now);
        }
        return;
      }
    }
  }

  private fire(g: Guard, t: Foe, arm: Arm, now: number, k = 1) {
    g.burst--;
    g.nextShot = now + arm.gap;
    const p = Math.max(0.08, (arm.aim - gap(g, t) * 0.027 - (t.crouch ? 0.14 : 0)) * k);
    this.b.shoot(g, t.id, Math.random() < p, Math.round(rand(...arm.dmg)));
  }

  /** non si sta uno addosso all'altro, né addosso a chi gioca */
  spread(all: Guard[], people: XZ[] = []) {
    const { plan } = this.b;
    const open = this.b.ways();
    const push = (g: Guard, x: number, z: number) => {
      const p = { x: g.x + x, z: g.z + z };
      if (!bankFree(plan, open, p, 0.24)) return false;
      g.x = p.x;
      g.z = p.z;
      return true;
    };
    for (let i = 0; i < all.length; i++) {
      const a = all[i]!;
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j]!;
        const d = gap(a, b);
        if (d >= ELBOW) continue;
        // proprio nello stesso punto: ognuno da una parte sua
        const ang = d > 0.01 ? Math.atan2(b.z - a.z, b.x - a.x) : i * 2.4;
        const m = (ELBOW - d) * 0.5;
        const [x, z] = [Math.cos(ang) * m, Math.sin(ang) * m];
        const one = push(b, x, z),
          two = push(a, -x, -z);
        // uno dei due è contro il muro: si sposta l'altro, o scivolano di lato
        if (!one && !two) push(b, -z, x) || push(b, z, -x) || push(a, z, -x) || push(a, -z, x);
        else if (!one) push(a, -x, -z);
        else if (!two) push(b, x, z);
      }
      for (const p of people) {
        const d = gap(a, p);
        if (d < 0.7 && d > 0.01)
          push(a, ((a.x - p.x) / d) * (0.7 - d), ((a.z - p.z) / d) * (0.7 - d));
      }
    }
  }

  /** chi sta da troppo nello stesso angolo: un lacrimogeno, e deve muoversi */
  private smoke(all: Guard[], people: Foe[], now: number) {
    for (const p of people) {
      const c = this.camps.get(p.id);
      if (!c || gap(c, p) > CAMP) this.camps.set(p.id, { x: p.x, z: p.z, at: now });
    }
    if (!this.gasOn || now < this.nextGas) return;
    const p = people.find((q) => now - this.camps.get(q.id)!.at > CAMP_MS);
    if (!p) return;
    const by = all.find(
      (g) =>
        (g.kind === 'milite' || g.kind === 'assalto') &&
        gap(g, p) > GAS.r + 1 &&
        this.sees(g, p, STAND),
    );
    if (!by) return;
    this.nextGas = now + GAS_EVERY_MS;
    this.camps.set(p.id, { x: p.x, z: p.z, at: now });
    this.b.gas(by, { x: p.x, z: p.z });
  }

  /** le stanze da cui si vede entrare la prossima squadra: in fila fuori dalla porta */
  static doorway(plan: BankPlan, d: BankDoorway, i: number, n: number): XZ {
    const r = roomOf(plan, d.a);
    const side = (i - (n - 1) / 2) * 0.95;
    const deep = 1 + (i % 2) * 0.8;
    return d.axis === 'x'
      ? { x: d.x + side, z: d.z + Math.sign((r.z0 + r.z1) / 2 - d.z) * deep }
      : { x: d.x + Math.sign((r.x0 + r.x1) / 2 - d.x) * deep, z: d.z + side };
  }
}
