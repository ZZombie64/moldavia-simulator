import {
  GAS,
  bankClear,
  bankFree,
  bankRoute,
  breachFoot,
  bankSees,
  roomAt,
  roomOf,
  doorOf,
  type BankBreach,
  type BankDoorway,
  type BankPlan,
  type DrillDoor,
  type GuardKind,
  type GuardMode,
  type HeistWhy,
  type RoomId,
  wrapAngle,
} from '@game/shared';

// Come combattono le guardie e la milizia quando è scattato l'allarme (il resto del colpo sta in heist.ts). Ognuno ha un
// compito: chi tiene il fuoco da lontano, chi va avanti, chi aggira passando da un'altra porta. Non sanno sempre dove
// siete: ricordano l'ultimo posto dove qualcuno vi ha visti o sentiti, e se lì non ci siete più vi cercano. Si coprono a
// vicenda (non si muovono mai tutti insieme), ricaricano, da feriti si mettono al riparo. Se il trapano resta solo lo
// fermano, e a chi sta sempre nello stesso angolo tirano un lacrimogeno. Due sono diversi dagli altri: lo scudo, che
// avanza coi compagni in coda, e il tank, che non si ripara mai e prima di sparare fa girare le canne.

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
  /** ripara: ferito, si va a nascondere · via: è la ritirata, e quando è alla porta è uscito (gone) */
  doing: Doing;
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
  /** quanto reggeva all'inizio, i colpi nel caricatore, da che parte tiene la soglia (così in due ci si passa) */
  full: number;
  mag: number;
  lane: number;
  /** la squadra con cui è entrato, e se la comanda; quando può dare il prossimo ordine */
  squad?: string;
  lead?: boolean;
  orderAt?: number;
  /** quante volte si è già fatto sotto (CLOSER) */
  pushed?: number;
  /** si è già messo al riparo una volta */
  fled?: boolean;
  gone?: boolean;
  /** dov'era l'ultima volta che si è mosso davvero, mentre andava da qualche parte */
  from?: XZ & { at: number };
  /** dove sta per tirare il lacrimogeno */
  aimGas?: XZ;
  /** quanto regge ancora lo scudo (0: spaccato), e quanti colpi in testa tiene la visiera del tank */
  shield?: number;
  visor?: number;
  /** sta ancora entrando: fino a quando scende dalla corda (0: è a terra), poi segue la sua strada (path) */
  enter?: { rope: number; run: number };
  /** l'ultima volta che ha sparato mirando davvero (vedi AIMERS) */
  aimedAt?: number;
}
type Doing =
  | 'va'
  | 'spara'
  | 'giu'
  | 'sabota'
  | 'ricarica'
  | 'lancia'
  | 'ordina'
  | 'ripara'
  | 'scalda'
  | 'stordito'
  | 'via';

export interface Battle {
  plan: BankPlan;
  /** i muri già saltati: da lì si può anche andarsene */
  holes(): BankBreach[];
  /** porte aperte, e porte per cui passano loro (hanno le chiavi) */
  open(): string[];
  ways(): string[];
  shoot(g: Guard, target: string, hit: boolean, dmg: number): void;
  gas(from: Guard, at: XZ): void;
  /** il trapano che gira: su quale porta, se c'è */
  drill(): DrillDoor | null;
  jam(): void;
  /** quanti siete */
  crew(): number;
  move(g: Guard, speed: number, dt: number): boolean;
}

const TAU = Math.PI * 2;
/** la gente guarda verso −z girata di yaw */
export const yawTo = (dx: number, dz: number) => Math.atan2(-dx, -dz);
const gap = (a: XZ, b: XZ) => Math.hypot(a.x - b.x, a.z - b.z);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** la pausa fra una raffica e l'altra */
const rest = (a: number, b: number) => rand(a, b) / PACE;

/** quanto spazio si tiene ognuno (m) */
export const ELBOW = 0.75;
const RANGE = 17;
const STAND = 1.5;
const LOW = 0.95;
/** a che distanza lavora chi ha quel compito */
const IDEAL = { fuoco: 9, avanti: 4, fianco: 6 } as const;
/**
 * premono [Phil, 25 dicembre: stavano ferme dietro alle porte]: a ogni cambio di posto si fa sotto di tanto, fino
 * a così vicino; e un posto fuori dalla stanza di chi cerca vale poco, anche se è riparato
 */
const CLOSER = 1.8;
const CLOSEST = 2.6;
const OUTSIDE = 4;
interface Arm {
  run: number;
  /** colpi per raffica, ms fra un colpo e l'altro, mira, danno */
  burst: [number, number];
  gap: number;
  aim: number;
  dmg: [number, number];
  mag: number;
}
/**
 * quanto sparano più in fretta e mirano meglio di prima [Phil, 25 dicembre: +20% l'uno e l'altro, col danno sceso di un
 * quarto: BANK_DMG]
 */
const PACE = 1.2;
const SHARP = 1.2;
/** un passo del server (ms): il ritardo di un colpo si recupera su quello dopo, se no la cadenza si arrotonda in su */
const STEP_MS = 50;
const ARMS: Record<GuardKind, Arm> = {
  vecchio: { run: 2.7, burst: [1, 2], gap: 480, aim: 0.56, dmg: [9, 13], mag: 6 },
  giovane: { run: 3.4, burst: [2, 3], gap: 400, aim: 0.58, dmg: [9, 13], mag: 8 },
  capo: { run: 3.1, burst: [2, 3], gap: 400, aim: 0.66, dmg: [10, 14], mag: 10 },
  milite: { run: 3.4, burst: [3, 4], gap: 150, aim: 0.6, dmg: [6, 9], mag: 20 },
  assalto: { run: 3, burst: [4, 6], gap: 150, aim: 0.6, dmg: [7, 10], mag: 30 },
  scudo: { run: 2.9, burst: [1, 2], gap: 400, aim: 0.55, dmg: [9, 13], mag: 10 },
  tank: { run: 1.25, burst: [18, 26], gap: 100, aim: 0.5, dmg: [4, 6], mag: 999 },
};
/** quanto regge ognuno [raddoppiato: Phil, 25 dicembre] */
export const HP: Record<GuardKind, number> = {
  vecchio: 120,
  giovane: 120,
  capo: 160,
  milite: 160,
  assalto: 300,
  scudo: 360,
  tank: 1280,
};
/** la milizia che arriva da fuori, non chi lavora in banca */
export const isPolice = (k: GuardKind) => k !== 'vecchio' && k !== 'giovane' && k !== 'capo';
/** chi viene a prendervi: tutti tranne il vecchio dei monitor */
const presses = (k: GuardKind) => k !== 'vecchio';
/**
 * lo scudo: regge circa 34 colpi di pistola (Phil, 25 dicembre: era 14), para chi spara da davanti (mezzo angolo), poi si
 * resta storditi un attimo
 */
export const SHIELD_HP = 1200;
export const SHIELD_COS = Math.cos((58 * Math.PI) / 180);
export const STUN_MS = 1300;
/** il tank: quanti colpi in testa regge la visiera, quanto del danno passa la corazza */
export const VISOR_HITS = 24;
export const TANK_ARMOR = 1 / 5;
/** e quanto passa in testa quando la visiera è saltata, rispetto a una testa qualsiasi */
export const TANK_BARE = 0.8;
/** lo scudo cammina piano e sta di fronte; quanto è svelto a girarsi (rad/s), lui e il tank */
const SHIELD_WALK = 1.45;
const TURN = { scudo: 2.4, tank: 1.7 };
/** quanto gira le canne il tank prima di sparare: è l'avviso */
const SPIN_MS = 1300;
/**
 * quanti alla volta mirano davvero alla stessa persona: gli altri sparano per tenerla giù, e di rado prendono. Così possono
 * essere in tanti senza che ogni colpo sia una carezza. Da soli uno, che nessuno ti copre
 */
const AIMERS = 2;
/** nella ressa si mira peggio */
const CROWD_AIM = 0.6;
const RELOAD_MS: [number, number] = [1900, 2600];
const THROW_MS = 900;
const ORDER_MS = 1000;
/** dopo tanto che nessuno vi vede, la radio dice a spanne dove siete */
const TIP_MS = 22000;
/** quello che serve in più a chi combatte */
export const kitOf = (kind: GuardKind) => ({
  full: HP[kind],
  mag: ARMS[kind].mag,
  lane: Math.random() < 0.5 ? -0.24 : 0.24,
  shield: kind === 'scudo' ? SHIELD_HP : undefined,
  visor: kind === 'tank' ? VISOR_HITS : undefined,
});
/** da che parte guarda: chi sta in p ce l'ha davanti? (coseno dell'angolo) */
export const facing = (g: XZ & { yaw: number }, p: XZ) => {
  const d = Math.hypot(p.x - g.x, p.z - g.z) || 1;
  return (-(p.x - g.x) * Math.sin(g.yaw) - (p.z - g.z) * Math.cos(g.yaw)) / d;
};
const SABOTAGE_MS = 3500;
/** chi resta lì (entro CAMP metri) per tanto si prende il lacrimogeno */
const CAMP = 2.6;
const CAMP_MS = 11000;
const GAS_EVERY_MS = 17000;

/** l'ultimo posto dove si sa che stava qualcuno; empty: ci hanno guardato, e non c'è più */
interface Memory extends XZ {
  at: number;
  crouch: boolean;
  empty: boolean;
}

export class Assault {
  private coverSpots: XZ[] | null = null;
  /** dove sta fermo ognuno di chi gioca, e da quando */
  private camps = new Map<string, XZ & { at: number }>();
  private nextGas = 0;
  /** da questa ondata in poi hanno i lacrimogeni */
  gasOn = false;
  private memory = new Map<string, Memory>();

  constructor(private readonly b: Battle) {}

  /** i posti accanto ai mobili: lì ci si abbassa e non ci si vede */
  private crowd: Guard[] = [];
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
    const press = presses(g.kind);
    const want = press ? Math.max(CLOSEST, IDEAL[g.job] - CLOSER * (g.pushed ?? 0)) : IDEAL[g.job];
    if (press) g.pushed = (g.pushed ?? 0) + 1;
    const den = roomAt(plan, t.x, t.z);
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
        const near = Math.min(Math.PI, ...angles.map((o) => Math.abs(wrapAngle(o - a))));
        const v =
          Math.abs(gap(p, t) - want) * 0.8 +
          gap(p, g) * (g.job === 'fianco' ? 0.12 : 0.3) +
          (this.sees(p, t, t.crouch ? LOW : STAND) ? 0 : 7) -
          (cover ? 2.6 : 0) +
          (press && roomAt(plan, p.x, p.z) !== den ? OUTSIDE : 0) -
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
    // sulla soglia ognuno tiene il suo lato: in due ci si passa, e non si fa la fila
    const lanes = (way: XZ[] | null) =>
      way?.map((p) => {
        const d = plan.doors.find(
          (q) => q.id !== 'bancone' && Math.abs(gap(p, q) - 0.8) < 0.05 && gap(p, to) > 0.1,
        );
        if (!d) return p;
        const q = d.axis === 'x' ? { x: p.x + g.lane, z: p.z } : { x: p.x, z: p.z + g.lane };
        return bankFree(plan, this.b.ways(), q) ? q : p;
      }) ?? null;
    // nella stanza di arrivo non tutti dalla stessa porta: quella già presa dagli altri costa metri in più
    const room = roomAt(plan, to.x, to.z)?.id;
    const busy = (d: BankDoorway) =>
      d.a !== room && d.b !== room
        ? 0
        : this.crowd.filter((o) => o !== g && o.path.some((p) => gap(p, d) < 1)).length *
          (around ? 9 : 2.5);
    return lanes(bankRoute(plan, this.b.ways(), g, to, busy));
  }

  private go(g: Guard, t: Foe, all: Guard[], now: number) {
    // uno copre e uno va: se ne stanno già correndo abbastanza, si resta giù un altro momento
    const near = all.filter((o) => o !== g && isPolice(o.kind) && o.doing !== 'via');
    const moving = near.filter((o) => o.doing === 'va' && o.path.length).length;
    if (g.spot?.cover && g.rounds && moving > near.length * 0.7 && Math.random() < 0.6) {
      g.doing = 'giu';
      g.rounds = 1;
      g.until = now + rand(600, 1200);
      return;
    }
    g.doing = 'va';
    g.rounds = 0;
    g.until = now + 7000;
    g.from = undefined;
    this.choose(g, t, all);
  }
  private stand(g: Guard, now: number) {
    const arm = ARMS[g.kind];
    if (g.mag <= 0) return this.reload(g, now);
    g.doing = 'spara';
    g.burst = Math.round(rand(...arm.burst));
    // il tempo di alzare l'arma: si vede, e ci si può buttare giù
    g.nextShot = Math.max(g.nextShot, now + rest(380, 700));
    g.lostAt = 0;
  }
  private reload(g: Guard, now: number) {
    g.doing = 'ricarica';
    g.until = now + rand(...RELOAD_MS);
  }
  /** scudo spaccato, o visiera saltata: per un po' è fuori gioco */
  stun(g: Guard, now: number) {
    g.doing = 'stordito';
    g.mode = 'stordito';
    g.path = [];
    g.spot = null;
    g.burst = 0;
    g.until = now + STUN_MS;
  }
  /** quanto corre ognuno */
  static runOf = (k: GuardKind) => ARMS[k].run;
  /** è finita l'ondata: si torna alla porta */
  leave(g: Guard) {
    g.doing = 'via';
    g.path = [];
    g.spot = null;
    g.from = undefined;
    g.until = 0;
  }

  /** colpito: chi è allo scoperto si sposta, chi ha un riparo ci si butta dietro, chi sta male si nasconde */
  hurt(g: Guard, now: number, all: Guard[] = []) {
    if (g.doing === 'sabota') g.until = now + SABOTAGE_MS;
    if (g.kind === 'tank' || g.kind === 'scudo' || ['via', 'ripara', 'stordito'].includes(g.doing))
      return;
    if (!g.fled && g.hp < g.full * 0.4 && g.kind !== 'vecchio' && this.hide(g, all, now)) return;
    if (g.kind === 'assalto' || g.doing !== 'spara' || Math.random() < 0.45) return;
    if (g.spot?.cover) {
      g.doing = 'giu';
      g.until = now + rand(1100, 2200);
    } else g.until = 0;
  }
  /** il riparo più vicino da cui nessuno di voi lo vede */
  private hide(g: Guard, all: Guard[], now: number) {
    const foes = [...this.memory.values()];
    if (!foes.length) return false;
    const spots = this.covers()
      .filter(
        (p) =>
          gap(p, g) < 11 &&
          foes.every((f) => gap(f, p) > 4 && !bankSees(this.b.plan, this.b.open(), f, p, LOW)) &&
          !all.some((o) => o !== g && gap(o.spot ?? o, p) < 1),
      )
      .sort((a, b) => gap(a, g) - gap(b, g));
    for (const p of spots.slice(0, 4)) {
      const path = this.route(g, p, false);
      if (!path) continue;
      g.fled = true;
      g.doing = 'ripara';
      g.spot = { ...p, cover: true };
      g.path = path;
      g.until = now + rand(6000, 9000);
      return true;
    }
    return false;
  }

  /** uno sparo di chi gioca: si sente da dove viene, a spanne */
  heard(id: string, at: XZ, now: number) {
    const m = this.memory.get(id);
    if (m && !m.empty && now - m.at < 1500) return;
    this.memory.set(id, { ...this.about(at, 1), at: now, crouch: false, empty: false });
  }
  private about(p: XZ, r: number): XZ {
    const q = { x: p.x + rand(-r, r), z: p.z + rand(-r, r) };
    const { plan } = this.b;
    return roomAt(plan, q.x, q.z) === roomAt(plan, p.x, p.z) ? bankClear(plan, q) : { ...p };
  }

  /** chi vede chi, e quello che la squadra ricorda */
  private look(all: Guard[], people: Foe[], now: number) {
    const eyes = new Map<Guard, Foe[]>();
    for (const g of all)
      eyes.set(
        g,
        people.filter(
          (p) =>
            (gap(g, p) < 3 || p.id === g.target || facing(g, p) > -0.35) &&
            this.sees(g, p, p.crouch ? LOW : STAND),
        ),
      );
    for (const id of this.memory.keys())
      if (!people.some((p) => p.id === id)) this.memory.delete(id);
    for (const p of people) {
      const m = this.memory.get(p.id);
      if (all.some((g) => eyes.get(g)!.includes(p)))
        this.memory.set(p.id, { x: p.x, z: p.z, at: now, crouch: p.crouch, empty: false });
      else if (!m || now - m.at > TIP_MS)
        // appena arrivati, o dopo un pezzo senza vedervi: la radio dice più o meno dove
        this.memory.set(p.id, {
          ...this.about(p, m ? 3 : 1.5),
          at: now,
          crouch: p.crouch,
          empty: false,
        });
      else if (
        !m.empty &&
        now - m.at > 1500 &&
        all.some((g) => gap(g, m) < 9 && this.sees(g, m, LOW))
      )
        m.empty = true;
    }
    return eyes;
  }

  tick(all: Guard[], people: Foe[], now: number, dt: number) {
    this.crowd = all;
    const eyes = this.look(all, people, now);
    if (people.length) this.drillTeam(all, people, now);
    for (const g of all) {
      if (g.doing === 'via') this.retreat(g, eyes.get(g)!, now, dt);
      else this.act(g, all, people, eyes.get(g)!, now, dt);
      this.unstick(g, now);
    }
    this.spread(all, people);
    this.smoke(all, people, now);
  }

  /** corre ma non si sposta (un compagno in mezzo, uno spigolo): si cambia strada */
  private unstick(g: Guard, now: number) {
    if (!g.path.length) return void (g.from = undefined);
    if (!g.from || gap(g.from, g) > 0.35) return void (g.from = { x: g.x, z: g.z, at: now });
    if (now - g.from.at < 1300) return;
    g.from = undefined;
    g.lane = -g.lane;
    const end = g.path.at(-1)!;
    g.path = this.route(g, end, false) ?? [];
    if (g.doing === 'va') g.until = Math.min(g.until, now + 1500);
  }

  /** la ritirata: all'indietro finché vi vede, e sparando ancora qualche colpo */
  private retreat(g: Guard, seen: Foe[], now: number, dt: number) {
    const arm = ARMS[g.kind];
    g.mode = 'scappa';
    if (!g.path.length) {
      const { plan } = this.b;
      // dalle due porte, o dai muri che hanno fatto saltare
      const ways = [
        ...(['strada', 'retro'] as const).map((id) =>
          Assault.doorway(plan, doorOf(plan, id), 0, 1),
        ),
        ...this.b.holes().map(breachFoot),
      ]
        .map((p) => this.route(g, p, false))
        .filter((w): w is XZ[] => !!w)
        .map((way) => ({ way, d: way.reduce((s, p, i) => s + gap(p, way[i - 1] ?? g), 0) }))
        .sort((a, b) => a.d - b.d);
      if (!ways[0] || ways[0].d < 0.4) return void (g.gone = true);
      g.path = ways[0].way;
    }
    const yaw = g.yaw;
    const there = this.b.move(g, arm.run * 0.85, dt);
    const t = seen[0];
    if (t && gap(g, t) < 12) {
      g.yaw = yaw + wrapAngle(yawTo(t.x - g.x, t.z - g.z) - yaw) * Math.min(1, dt * 6);
      if (now >= g.nextShot && g.kind !== 'tank') {
        g.burst = 1;
        this.fire(g, t, arm, now, 0.45);
        g.nextShot = now + rand(700, 1400);
      }
    }
    if (there) g.gone = true;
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
    const g = all
      .filter(
        (q) =>
          !['vecchio', 'scudo', 'tank'].includes(q.kind) &&
          !['via', 'ripara', 'lancia', 'stordito'].includes(q.doing),
      )
      .sort((a, b) => gap(a, at) - gap(b, at))[0];
    if (!g) return;
    const path = this.route(g, bankClear(this.b.plan, at), false);
    if (!path) return;
    g.doing = 'sabota';
    g.spot = null;
    g.path = path;
    g.until = now + SABOTAGE_MS;
  }

  /** non si sa dove siete: si guarda dove vi hanno visti l'ultima volta e lì attorno, da un riparo all'altro */
  private search(g: Guard, all: Guard[], now: number, dt: number) {
    const slow = g.kind === 'tank' || (g.kind === 'scudo' && !!g.shield);
    if (g.path.length) {
      g.mode = slow ? 'avanza' : 'corre';
      g.doing = 'va';
      const run =
        g.kind === 'scudo' && slow
          ? SHIELD_WALK
          : ARMS[g.kind].run * (slow ? 1 : presses(g.kind) ? 0.9 : 0.7);
      if (this.b.move(g, run, dt)) g.until = now + rand(500, 1300);
      return;
    }
    g.mode = g.spot?.cover && !slow ? 'coperto' : 'fermo';
    // (il tempo rimasto da un'altra cosa che stava facendo non conta)
    if (now < g.until && g.until < now + 2700) return;
    const last = [...this.memory.values()].sort((a, b) => gap(a, g) - gap(b, g))[0];
    const free = this.covers()
      .filter((p) => !all.some((o) => gap(o.spot ?? o, p) < 1.3) && gap(p, g) > 1.5)
      .map((p) => ({ p, v: (last ? gap(p, last) : 0) + Math.random() * 5 }))
      .sort((a, b) => a.v - b.v);
    const p = free[0]?.p;
    g.path = (p && this.route(g, p, false)) || [];
    // dietro una porta ancora chiusa: subito un altro posto
    g.spot = p && g.path.length ? { ...p, cover: true } : null;
    g.until = now + (g.spot ? rand(500, 1300) : 150);
  }

  private act(g: Guard, all: Guard[], people: Foe[], seen: Foe[], now: number, dt: number) {
    const arm = ARMS[g.kind];
    if (g.doing === 'stordito') {
      g.mode = 'stordito';
      if (now < g.until) return;
      g.doing = 'va';
      g.until = 0;
    }
    // quelli che si vedono dove sono, gli altri dove si ricordano
    const known = people.flatMap((p) => {
      if (seen.includes(p)) return [p];
      const m = this.memory.get(p.id);
      return m && !m.empty ? [{ ...p, x: m.x, z: m.z, crouch: m.crouch }] : [];
    });
    if (g.doing === 'ripara') return this.recover(g, now, dt);
    if (!known.length) return this.search(g, all, now, dt);
    // il bersaglio: chi si vede ed è più vicino, senza andare tutti sullo stesso
    const cost = (p: Foe) =>
      gap(p, g) +
      all.filter((o) => o !== g && o.target === p.id).length * 1.5 -
      (p.id === g.target ? 2.5 : 0);
    const t = (seen.length ? seen : known).reduce((a, p) => (cost(p) < cost(a) ? p : a));
    if (t.id !== g.target) {
      g.target = t.id;
      if (g.doing === 'spara') g.nextShot = Math.max(g.nextShot, now + 350);
    }
    const eye = seen.some((p) => p.id === t.id);
    if (g.kind === 'tank') return this.tank(g, t, eye, now, dt);
    if (g.kind === 'scudo' && g.shield) return this.shieldMan(g, t, eye, now, dt);
    const face = (k: number) => {
      g.yaw += wrapAngle(yawTo(t.x - g.x, t.z - g.z) - g.yaw) * Math.min(1, dt * k);
    };
    if (g.doing === 'lancia') {
      g.mode = 'lancia';
      face(8);
      if (now < g.until) return;
      if (g.aimGas) this.b.gas(g, g.aimGas);
      g.aimGas = undefined;
      return void this.go(g, t, all, now);
    }
    if (g.doing === 'ordina') {
      g.mode = 'ordina';
      face(6);
      if (now < g.until) return;
      // chi aspettava dietro un riparo parte adesso
      for (const o of all) if (o.squad === g.squad && o.doing === 'giu') o.until = 0;
      return eye ? this.stand(g, now) : void this.go(g, t, all, now);
    }
    const front = this.shieldOf(g, all);
    if (front && g.doing !== 'sabota' && g.doing !== 'ricarica')
      return this.follow(g, front, t, eye, now, dt);
    // chi comanda, coi suoi vicino e nessuno che gli spara addosso, li manda avanti
    if (
      g.lead &&
      g.doing === 'giu' &&
      now > (g.orderAt ?? 0) &&
      all.filter((o) => o !== g && o.squad === g.squad && gap(o, g) < 9).length
    ) {
      g.orderAt = now + rand(12000, 20000);
      g.doing = 'ordina';
      g.until = now + ORDER_MS;
      return;
    }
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
        g.yaw += wrapAngle(yawTo(at.x - g.x, at.z - g.z) - g.yaw) * Math.min(1, dt * 7);
        if (now < g.until) return;
        this.b.jam();
        return void this.go(g, t, all, now);
      }
      case 'ricarica':
        g.mode = 'ricarica';
        face(4);
        if (now < g.until) return;
        g.mag = arm.mag;
        return eye ? this.stand(g, now) : void this.go(g, t, all, now);
      case 'giu':
        g.mode = 'coperto';
        face(4);
        if (g.mag < arm.mag * 0.35) return this.reload(g, now);
        if (now < g.until) return;
        // due raffiche da un posto, poi si cambia: più vicino, o di lato. Chi non vede nessuno non aspetta: va a prenderlo
        if (g.rounds >= 2 || (!eye && presses(g.kind))) return void this.go(g, t, all, now);
        return this.stand(g, now);
      case 'spara': {
        face(8);
        g.mode = 'spara';
        if (g.mag <= 0) return this.reload(g, now);
        if (!eye) {
          g.lostAt ||= now;
          if (now - g.lostAt > (presses(g.kind) ? 450 : 900)) this.go(g, t, all, now);
          return;
        }
        g.lostAt = 0;
        if (now < g.nextShot) return;
        this.fire(g, t, arm, now);
        if (g.burst > 0) return;
        g.rounds++;
        if (g.spot?.cover && g.rounds < 2) {
          g.doing = 'giu';
          g.until = now + rest(700, 1400);
        } else if (g.rounds >= 2) this.go(g, t, all, now);
        else {
          g.burst = Math.round(rand(...arm.burst));
          g.nextShot = now + rest(650, 1100);
        }
        return;
      }
      default: {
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
        if (eye && gap(g, t) < 10 && now >= g.nextShot && g.mag > 0) {
          face(8);
          g.burst = 1;
          this.fire(g, t, arm, now, 0.55);
          g.nextShot = now + rest(420, 800);
          // troppo vicino per continuare a correre
          if (gap(g, t) < 2.6) this.stand(g, now);
        }
        return;
      }
    }
  }

  /** ferito: corre al riparo, ci resta un po', e torna; chi preme, giusto il tempo di cambiare il caricatore */
  private recover(g: Guard, now: number, dt: number) {
    if (g.path.length) {
      g.mode = 'corre';
      if (this.b.move(g, ARMS[g.kind].run * 1.1, dt) && presses(g.kind))
        g.until = Math.min(g.until, now + rand(...RELOAD_MS));
    } else {
      g.mode = g.mag < ARMS[g.kind].mag ? 'ricarica' : 'coperto';
      if (g.mag < ARMS[g.kind].mag && now > g.until - 300) g.mag = ARMS[g.kind].mag;
    }
    if (now < g.until) return;
    g.doing = 'va';
    g.until = 0;
  }

  /** gira piano verso un punto: chi gli va di lato lo coglie scoperto */
  private turn(g: Guard, from: number, to: XZ, speed: number, dt: number) {
    const want = wrapAngle(yawTo(to.x - g.x, to.z - g.z) - from);
    g.yaw = from + Math.max(-speed * dt, Math.min(speed * dt, want));
    return Math.abs(wrapAngle(yawTo(to.x - g.x, to.z - g.z) - g.yaw));
  }
  /** verso il bersaglio, fermandosi a tanti metri se lo vede; la strada si rifà ogni tanto */
  private press(
    g: Guard,
    t: Foe,
    eye: boolean,
    stop: number,
    speed: number,
    now: number,
    dt: number,
  ) {
    if (eye && gap(g, t) < stop) {
      g.path = [];
      return false;
    }
    const end = g.path.at(-1);
    if (!end || (gap(end, t) > 2 && now > g.lostAt)) {
      g.path = this.route(g, bankClear(this.b.plan, t), false) ?? [];
      g.lostAt = now + 1200;
    }
    if (!g.path.length) return false;
    this.b.move(g, speed, dt);
    return true;
  }

  /** dietro lo scudo: avanza sempre di fronte, e ogni tanto si scopre per sparare */
  private shieldMan(g: Guard, t: Foe, eye: boolean, now: number, dt: number) {
    const arm = ARMS.scudo;
    const yaw = g.yaw;
    if (g.doing === 'spara') {
      g.mode = 'spara';
      this.turn(g, yaw, t, TURN.scudo, dt);
      if (eye && g.burst > 0 && now >= g.nextShot) this.fire(g, t, arm, now);
      if (now < g.until) return;
      g.doing = 'va';
      g.until = now + rand(2300, 3600);
      return;
    }
    g.doing = 'va';
    const walks = this.press(g, t, eye, 3.2, SHIELD_WALK, now, dt);
    g.mode = 'avanza';
    if (!eye && walks) return;
    const off = this.turn(g, yaw, t, TURN.scudo, dt);
    if (!eye || off > 0.35 || gap(g, t) > 13 || now < g.until) return;
    g.doing = 'spara';
    g.burst = Math.round(rand(...arm.burst));
    g.nextShot = now + 450;
    g.until = now + 1300;
    g.mag = arm.mag;
  }
  /** lo scudo della mia squadra, se c'è ancora: gli si sta in coda, in due al massimo */
  private shieldOf(g: Guard, all: Guard[]) {
    if (!g.squad || g.kind === 'scudo') return null;
    const s = all.find((o) => o.squad === g.squad && o.shield && o.doing !== 'via');
    return s && s.target ? s : null;
  }
  private follow(g: Guard, s: Guard, t: Foe, eye: boolean, now: number, dt: number) {
    const { plan } = this.b;
    const arm = ARMS[g.kind];
    // uno per lato, un passo e mezzo dietro
    const side = g.lead ? 0.5 : -0.5;
    const back = g.lead ? 1.15 : 1.6;
    const [sin, cos] = [Math.sin(s.yaw), Math.cos(s.yaw)];
    const p = { x: s.x + sin * back + cos * side, z: s.z + cos * back - sin * side };
    const goal = bankFree(plan, this.b.ways(), p) && roomAt(plan, p.x, p.z) ? p : s;
    const far = gap(g, goal);
    if (g.mag <= 0) return this.reload(g, now);
    if (far > (goal === s ? 1.3 : 0.45)) {
      const end = g.path.at(-1);
      if (!end || gap(end, goal) > 0.4) g.path = this.route(g, bankClear(plan, goal), false) ?? [];
      const yaw = g.yaw;
      this.b.move(g, far > 2.5 ? arm.run : SHIELD_WALK * 1.25, dt);
      g.mode = far > 2.5 ? 'corre' : 'avanza';
      if (eye) this.turn(g, yaw, t, 6, dt);
    } else {
      g.path = [];
      this.turn(g, g.yaw, t, 6, dt);
      g.mode = eye ? 'spara' : 'coperto';
    }
    g.doing = 'va';
    g.until = now + 1500;
    if (!eye || now < g.nextShot) return;
    if (g.burst <= 0) {
      g.burst = Math.round(rand(...arm.burst));
      g.nextShot = now + rest(900, 1700);
      return;
    }
    g.mode = 'spara';
    this.fire(g, t, arm, now, 0.85);
  }

  /** il tank: cammina addosso, gira le canne, spara a lungo; chi si sposta di lato lo costringe a girarsi */
  private tank(g: Guard, t: Foe, eye: boolean, now: number, dt: number) {
    const arm = ARMS.tank;
    const yaw = g.yaw;
    if (g.doing === 'scalda') {
      g.mode = 'scalda';
      this.turn(g, yaw, t, TURN.tank, dt);
      if (now < g.until) return;
      g.doing = 'spara';
      g.burst = Math.round(rand(...arm.burst));
      g.nextShot = now;
      g.lostAt = 0;
      return;
    }
    if (g.doing === 'spara') {
      g.mode = 'spara';
      const off = this.turn(g, yaw, t, TURN.tank, dt);
      g.lostAt = eye ? 0 : g.lostAt || now;
      if (g.burst <= 0 || (g.lostAt && now - g.lostAt > 700)) {
        g.doing = 'va';
        g.lostAt = 0;
        g.until = now + rand(2200, 3400);
      } else if (eye && now >= g.nextShot) this.fire(g, t, arm, now, off < 0.2 ? 1 : 0);
      return;
    }
    g.doing = 'va';
    const walks = this.press(g, t, eye, 5, arm.run, now, dt);
    g.mode = 'avanza';
    if (!eye && walks) return;
    const off = this.turn(g, yaw, t, TURN.tank, dt);
    if (!eye || off > 0.6 || gap(g, t) > 14 || now < g.until) return;
    g.doing = 'scalda';
    g.path = [];
    g.until = now + SPIN_MS;
  }

  private fire(g: Guard, t: Foe, arm: Arm, now: number, k = 1) {
    g.burst--;
    g.mag--;
    // PACE vale anche per le pause fra le raffiche (rest)
    g.nextShot = Math.max(g.nextShot, now - STEP_MS) + arm.gap / PACE;
    const mates = this.crowd.filter(
      (o) => o !== g && o.target === t.id && now - (o.aimedAt ?? -1e9) < 1100,
    ).length;
    if (mates < Math.min(AIMERS, this.b.crew())) g.aimedAt = now;
    else k *= 0.15;
    const p =
      k &&
      Math.max(0.02, (arm.aim - gap(g, t) * 0.027 - (t.crouch ? 0.14 : 0)) * k * CROWD_AIM * SHARP);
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
        !['via', 'ripara', 'sabota', 'stordito'].includes(g.doing) &&
        gap(g, p) > GAS.r + 1 &&
        this.sees(g, p, STAND),
    );
    if (!by) return;
    this.nextGas = now + GAS_EVERY_MS;
    this.camps.set(p.id, { x: p.x, z: p.z, at: now });
    // prima il gesto: chi lo stende in tempo non lo fa partire
    by.doing = 'lancia';
    by.aimGas = { x: p.x, z: p.z };
    by.until = now + THROW_MS;
  }

  /** dove mette i piedi il numero i di n che entra da quella grata o da quel muro */
  static hole(plan: BankPlan, b: BankBreach, i: number): XZ {
    const p = breachFoot(b);
    const a = i * 2.4;
    const q = i ? { x: p.x + Math.cos(a) * 0.5, z: p.z + Math.sin(a) * 0.5 } : p;
    return bankFree(plan, [], q, 0.24) ? q : p;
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
