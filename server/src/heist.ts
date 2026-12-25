import {
  BANK_OUT,
  BRIDGE_RISE_MS,
  HEIST_DOWN_MS,
  heistHp,
  HEIST_PHOTOS,
  HEIST_REGEN_TO,
  PUBLIC_ROOMS,
  SACKS_EACH,
  MOTO_LOADS,
  SUNK_LOOT,
  SILENT_SHOTS,
  WAVE_ARRIVE_MS,
  WAVE_CALM_MS,
  WAVE_RETREAT_MS,
  waveHoldMs,
  GAS,
  STEP_RUN,
  STEP_WALK,
  WHISTLE,
  CAM,
  CAMS_BACK_MS,
  HEIST_EVENTS,
  LEVER_MS,
  PAGER,
  SHUT_DOORS,
  boxLoads,
  camSees,
  seenThrough,
  type HeistEvent,
  DRILL_DOORS,
  foesMax,
  pileLoads,
  waveSize,
  bankDmg,
  foeHp,
  BREACH_WARN_MS,
  KICK_MS,
  ROPE_MS,
  LOUD_DOORS,
  PUSH_SIDES,
  pushMs,
  breachFoot,
  doorsOf,
  WAVE_FIRST_MS,
  WAVE_FIRST_QUIET_MS,
  bankLocal,
  bankPlan,
  bankClear,
  bankRoute,
  bankSees,
  bankWorld,
  paneHit,
  paneX,
  doorOf,
  drillJamEvery,
  OLD_DRILL,
  drillSeconds,
  type ItemState,
  freshHeist,
  inBank,
  loadsOf,
  roomAt,
  roomOf,
  type BankPlan,
  type GuardKind,
  type GuardNet,
  type HeistAct,
  type Fallen,
  type HeistMan,
  type HeistPhoto,
  type HeistPrep,
  type HeistRole,
  type HeistState,
  type HeistWhy,
  type RoomId,
  type SidecarState,
  type ServerMessage,
  type ShotHit,
  type Vec3,
  type WavePhase,
  wrapAngle,
} from '@game/shared';
import {
  Assault,
  HP,
  SHIELD_COS,
  SHIELD_HP,
  TANK_ARMOR,
  TANK_BARE,
  VISOR_HITS,
  facing,
  isPolice,
  kitOf,
  yawTo,
  type Foe,
  type Guard,
} from './assalto.js';
import { Escape, type StreetHost } from './fuga.js';

// Il colpo alla banca (docs/colpo-banca.md, shared/src/heist.ts). Il server muove le guardie e decide tutto quello che
// conta: chi vede chi, l'allarme, le squadre che arrivano, il trapano, la vita, l'oro. Di notte c'è solo durante la
// missione; di giorno gira la stessa banca coi clienti, e chi passa dietro gli sportelli viene accompagnato fuori.

export interface HeistHost {
  people(): {
    id: string;
    pos: Vec3;
    crouch: boolean;
    torch?: boolean;
    hush?: number;
    out: boolean;
  }[];
  broadcast(msg: ServerMessage): void;
  /** fuori gioco per davvero (nessuno l'ha rialzato) */
  dead(id: string): void;
  /** la milizia per strada: arriva una volante */
  police(pos: Vec3): void;
  /** dov'è l'auto della banda: l'oro si carica lì */
  car(): Vec3;
  /** di giorno: fuori dalla banca */
  escort(id: string): void;
  /** il baule è aperto */
  trunk(): boolean;
  /** in cinque: la moto col sidecar del quinto */
  moto?(): SidecarState | null;
  /** l'auto è nel lago col samovar dentro: a riva anche lui */
  sunk(): void;
  /** la fuga per strada (fuga.ts) */
  street?: StreetHost;
}

const WALK = 1.15;
const HURRY = 2.1;
/** fin dove vedono le guardie, e quanto è largo quello che vedono */
const SIGHT = 12.5;
const SIGHT_CROUCH = 7;
const VIEW = Math.cos((64 * Math.PI) / 180);
/** fin dove notano un corpo, un sacco, una telecamera rotta, il trapano (m) */
const FIND = 9;
/**
 * quanto ci mettono a capire (s), e poi a chiamare (ms): in quel tempo si possono fermare [era 0,8: da vicino bastava
 * mezzo secondo, e in silenzio non si passava; Phil, 25 dicembre]
 */
const NOTICE_S = 1.4;
/** chi è appena entrato non sa chi c'è di là dalla porta: per un attimo (ms) lo notano molto più piano */
const ENTER_MS = 3000;
const ENTER_EASE = 0.3;
/** il giovane si accorge prima, il vecchio dopo */
const EYES: Partial<Record<GuardKind, number>> = { giovane: 1.2, vecchio: 0.7 };
/** con la torcia accesa si è visti da più lontano; il cono dove vedono bene (fuori, metà) */
const TORCH = 1.5;
const SHARP = Math.cos((34 * Math.PI) / 180);
/** dopo uno spavento restano sul chi vive (ms) */
const ALERT_MS = 40000;
const CALL_MS = 2300;
const LOOK_MS = 6000;
/** dopo quanto l'operatore si accorge di uno schermo nero */
const BLACK_MS = 9000;
/** quanto durano il telefono, la ronda e il buio, e quanto si vede al buio */
const EVENT_MS: Record<HeistEvent, number> = { telefono: 20000, ronda: 75000, buio: 40000 };
const DARK = 0.5;
/** quanto conta un colpo in testa: l'elmetto dell'assalto e la testa dura del tank parano */
const HEAD = (k: GuardKind) => (k === 'assalto' ? 1.5 : k === 'tank' ? 2.5 * TANK_BARE : 2.5);
/** da dove entra una squadra: una delle due porte, o una grata o un muro (indice in BankPlan.breaches) */
type Entry = { gate: 'strada' | 'retro' } | { hole: number };
/** ogni quanto scende il prossimo dallo stesso buco (ms) */
const DROP_MS = 450;
/** sulla stessa corda uno alla volta */
const ROPE_GAP_MS = 850;
/** dei militi stesi ne restano a terra al massimo tanti, e per poco: se no il pavimento si riempie e il gioco rallenta */
const BODIES = 12;
const BODY_MS = 14000;

export class HeistRun {
  readonly state: HeistState;
  readonly plan: BankPlan;
  private guards: Guard[] = [];
  private last = Date.now();
  private dirty = true;
  private sentAt = 0;
  /** i gruppi dell'ondata che devono ancora entrare, e quando c'è la prossima spinta */
  private queue: GuardKind[][] = [];
  private nextPush = 0;
  private squads = 0;
  /** chi sta per entrare, uno alla volta: quando, da dove, con che squadra */
  private coming: { at: number; kind: GuardKind; entry: Entry; name: string; i: number }[] = [];
  /** quando è servito l'ultima volta ogni ingresso */
  private usedAt = new Map<string, number>();
  private gases: { x: number; z: number; from: number; until: number }[] = [];
  private readonly assault: Assault;
  private hurtAt = new Map<string, number>();
  /** da quando è dentro ognuno (ENTER_MS) */
  private cameAt = new Map<string, number>();
  private jamLeft = 0;
  readonly escape: Escape;
  private seenBodies = new Set<string>();
  /** telecamere rotte: da quando, chi ci sta andando, e quali hanno già trovato */
  private brokenAt = new Map<number, number>();
  private knownCams = new Set<number>();
  private camAware: number[] = [];
  /** che guardia era chi è a terra: addosso ha le chiavi o la tessera */
  private kinds = new Map<string, GuardKind>();
  /** gli imprevisti che devono ancora capitare */
  private events: { what: HeistEvent; at: number }[] = [];

  /** giubbotti pagati ancora da dare */
  private vests: number;

  constructor(
    private readonly host: HeistHost,
    readonly prep: HeistPrep,
    roles: Record<string, HeistRole>,
    /** di giorno si entra da clienti */
    readonly day: boolean,
  ) {
    this.plan = bankPlan(prep.seed);
    this.state = freshHeist(prep, day, Object.keys(roles).length || 1);
    this.vests = prep.extras?.giubbotti ?? 0;
    this.escape = new Escape(host.street!, {
      state: this.state,
      crew: () => this.standing,
      hurt: (id, dmg) => this.hurt(id, dmg),
      changed: () => void (this.dirty = true),
      police: (pos) => host.police(pos),
      broadcast: (msg) => host.broadcast(msg),
    });
    this.assault = new Assault({
      plan: this.plan,
      open: () => this.state.open,
      ways: () => this.ways(),
      crew: () => this.standing,
      holes: () =>
        this.plan.breaches.filter((b, i) => b.kind === 'varco' && this.state.breaches[i]),
      shoot: (g, target, hit, dmg) => {
        this.host.broadcast({ t: 'heistShot', k: g.k, target, hit });
        if (hit) this.hurt(target, dmg * bankDmg(this.standing));
        const pos = this.host.people().find((q) => q.id === target)?.pos;
        if (!pos) return;
        // chi manca il bersaglio può prendere il vetro lì dietro
        const [x, y, z] = bankLocal(pos);
        const k = hit ? 1 : 1 + 2.5 / Math.max(1, Math.hypot(x - g.x, z - g.z));
        const end: Vec3 = [g.x + (x - g.x) * k, y, g.z + (z - g.z) * k];
        this.breakPane(paneHit(this.plan, [g.x, y, g.z], end, true));
      },
      gas: (g, at) => {
        const now = Date.now();
        // il tempo che la bomboletta voli e cominci a fumare
        this.gases.push({ ...at, from: now + 1400, until: now + 1400 + GAS.ms });
        this.host.broadcast({ t: 'heistGas', k: g.k, x: at.x, z: at.z });
      },
      drill: () => (this.state.drill && !this.state.drill.jam ? this.state.drill.door : null),
      jam: () => {
        if (this.state.drill) this.state.drill.jam = true;
        this.dirty = true;
      },
      move: (g, speed, dt) => this.move(g, speed, dt),
    });
    for (const [id, role] of Object.entries(roles)) this.state.men[id] = this.man(role);
    this.plan.guards.forEach((g, i) => {
      const { at, step } = g.post ? { at: g.post, step: 0 } : this.startOf(g.loop);
      const man = this.guard(`g${i}`, g.kind, at.x, at.z, g.loop);
      man.step = step;
      man.post = g.post;
      this.guards.push(man);
    });
  }

  /**
   * dove comincia il giro: finché nessuno entra la banca sta ferma, quindi chi parte in vista di una porta sarebbe sempre lì
   * ad aspettarvi. Una stanza della sua zona che dalle due porte non si vede, senza un altro dentro se si può
   */
  private startOf(loop: RoomId[]) {
    const doors = (['strada', 'retro'] as const).map((id) => {
      const d = doorOf(this.plan, id);
      return { room: d.a, at: this.clear(d) };
    });
    const [best] = loop
      .map((id, step) => {
        const r = roomOf(this.plan, id);
        const at = this.clear({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 });
        const seen = doors.some((d) => d.room === id || bankSees(this.plan, [], d.at, at, 1.5));
        const taken = this.guards.some((g) => Math.hypot(g.x - at.x, g.z - at.z) < 2);
        return { at, step, v: (seen ? 2 : 0) + (taken ? 1 : 0) };
      })
      .sort((a, b) => a.v - b.v);
    return best!;
  }

  /** in cantiere hanno preso quello arrugginito */
  private get oldDrill() {
    return !!this.prep.how?.includes('vecchio');
  }

  private man(role: HeistRole): HeistMan {
    // i giubbotti pagati, uno a testa finché ce n'è
    const vest = this.vests-- > 0;
    return {
      role,
      hp: heistHp({ role, vest }),
      ...(vest ? { vest } : {}),
      bag: 0,
      quiet: this.prep.done.includes('silenziatori') ? SILENT_SHOTS : 0,
      sacks: this.prep.done.includes('sacchi') ? SACKS_EACH : 0,
    };
  }

  private guard(k: string, kind: GuardKind, x: number, z: number, loop: RoomId[]): Guard {
    return {
      k,
      kind,
      x,
      z,
      yaw: 0,
      mode: 'giro',
      hp: HP[kind],
      loop,
      step: 0,
      path: [],
      wait: 0,
      notice: 0,
      by: '',
      callAt: 0,
      heldUntil: 0,
      heardAt: 0,
      pause: 0,
      seen: null,
      body: '',
      alert: 0,
      job: 'fuoco',
      spot: null,
      doing: 'va',
      until: 0,
      burst: 0,
      rounds: 0,
      nextShot: 0,
      target: '',
      lostAt: 0,
      ...kitOf(kind),
    };
  }

  /** quanti sono ancora in gioco, anche a terra: su questo si regola l'assalto */
  private get standing() {
    return Math.max(1, Object.values(this.state.men).filter((m) => m.hp > 0 || m.down).length);
  }

  /** chi entra a missione cominciata: con un ruolo libero */
  join(id: string, role: HeistRole) {
    if (this.day || this.state.men[id]) return;
    const s = this.state;
    s.men[id] = this.man(role);
    // uno in più: finché il caveau è chiuso c'è più oro anche per lui
    const crew = Object.keys(s.men).length;
    if (crew > s.crew && !s.open.includes('caveau')) {
      s.crew = crew;
      s.piles = s.piles.map(() => pileLoads(crew));
    }
    this.dirty = true;
  }

  get net(): GuardNet[] {
    const r = (v: number) => Math.round(v * 100) / 100;
    return this.guards.map((g) => ({
      k: g.k,
      kind: g.kind,
      x: r(g.x),
      z: r(g.z),
      yaw: r(g.yaw),
      mode: g.mode,
      n:
        g.mode === 'chiama'
          ? r(Math.max(0, Math.min(1, 1 - (g.callAt - Date.now()) / CALL_MS)))
          : g.notice > 0.02 && !this.state.loud
            ? r(g.notice)
            : undefined,
      shield: g.shield ? r(g.shield / SHIELD_HP) : undefined,
      bare: g.kind === 'tank' && !g.visor ? true : undefined,
      visor: g.kind === 'tank' && g.visor ? r(g.visor / VISOR_HITS) : undefined,
    }));
  }

  // ---- chi c'è ----

  private men() {
    return this.host.people().filter((p) => {
      const m = this.state.men[p.id];
      return !p.out && (this.day || (!!m && !m.down));
    });
  }
  private insiders() {
    return this.men()
      .filter((p) => inBank(p.pos))
      .map((p) => {
        const [x, , z] = bankLocal(p.pos);
        return { id: p.id, x, z, crouch: p.crouch, torch: p.torch, hush: p.hush };
      });
  }
  /** tutte le porte per cui passano le guardie: hanno le chiavi, ma non delle due da trapanare */
  private ways() {
    const s = this.state;
    return [
      'banco',
      'cancello',
      ...(s.loud ? ['fuoco'] : []),
      ...DRILL_DOORS.filter((d) => s.open.includes(d) && !s.shut.includes(d)),
    ];
  }
  /** porte attraverso cui si vede */
  private seeThrough() {
    return seenThrough(this.state);
  }
  private get dark() {
    return this.state.event?.what === 'buio';
  }
  private near(pos: Vec3, s: { x: number; z: number }, reach: number) {
    if (!inBank(pos)) return false;
    const [x, , z] = bankLocal(pos);
    return Math.hypot(x - s.x, z - s.z) <= reach;
  }

  // ---- allarme ----

  alarm(why: HeistWhy) {
    const s = this.state;
    if (s.loud || this.day) return;
    const now = Date.now();
    s.loud = now;
    s.why = why;
    // la serratura elettrica del caveau si blocca; le guardie aprono le loro porte, le uscite di sicurezza si sbloccano
    for (const d of LOUD_DOORS) if (!s.open.includes(d)) s.open.push(d);
    s.shut = [];
    s.pagers = {};
    s.beamsOff = true;
    delete s.event;
    s.wave.next = now + (s.alarmOff ? WAVE_FIRST_QUIET_MS : WAVE_FIRST_MS);
    s.wave.until = s.wave.next - WAVE_ARRIVE_MS;
    this.guards.forEach((g, i) => {
      g.hp *= foeHp(this.standing);
      g.full = g.hp;
      g.mode = 'corre';
      g.path = [];
      g.doing = 'va';
      g.until = 0;
      g.job = i % 2 ? 'avanti' : 'fuoco';
      g.nextShot = now + 1200;
    });
    this.dirty = true;
  }

  // ---- quello che chiedono i giocatori ----

  act(id: string, pos: Vec3, act: HeistAct) {
    const s = this.state;
    if (this.day) {
      if (act.a === 'photo') this.photo(id, pos, act.what);
      return;
    }
    const m = s.men[id];
    if (!m) return;
    if (act.a === 'self') {
      if (m.down && !m.self) this.rise(m, 40, true);
      return;
    }
    if (m.down || m.hp <= 0) return;
    const now = Date.now();
    switch (act.a) {
      case 'open':
        return this.openDoor(id, m, pos, act.d, act.how);
      case 'cams':
        if (s.camsOff || !this.near(pos, this.plan.monitor, 2.6)) return;
        s.camsOff = true;
        // solo l'Hacker le spegne per sempre
        s.camsBack = m.role === 'hacker' ? undefined : now + CAMS_BACK_MS;
        break;
      case 'alarm':
        if (s.alarmOff || !this.near(pos, this.plan.quadro, 2.6)) return;
        // chi non è Hacker, una volta su tre taglia il filo sbagliato
        if (m.role !== 'hacker' && Math.random() < 0.3) return this.alarm('fili');
        s.alarmOff = true;
        break;
      case 'keys':
        if (s.keys || !this.near(pos, this.plan.chiavi, 2.4)) return;
        s.keys = true;
        break;
      case 'code':
        if (s.code) return;
        // l'Hacker (e gli altri, molto più piano) dal tastierino; o i due mezzi biglietti
        if (this.near(pos, this.plan.tastierino, 2.4)) s.code = true;
        else {
          const i = this.plan.note.findIndex(
            (n, k) => !s.notes.includes(k) && this.near(pos, n, 2.4),
          );
          if (i < 0) return;
          s.notes.push(i);
          s.code = s.notes.length === this.plan.note.length;
        }
        break;
      case 'card':
        if (s.card || !this.near(pos, this.plan.tessera, 2.4)) return;
        s.card = true;
        break;
      case 'lever': {
        const at = this.plan.leve[act.i];
        if (!at || s.beamsOff || s.levers[act.i] || !this.near(pos, at, 2.6)) return;
        s.levers[act.i] = now + LEVER_MS;
        s.beamsOff = s.levers.every((t) => t > now);
        break;
      }
      case 'beam':
        if (s.beamsOff || !inBank(pos)) return;
        return this.alarm('raggi');
      case 'box': {
        const at = this.plan.cassette[act.i];
        if (!at || s.boxes.includes(act.i) || !this.near(pos, at, 2.6)) return;
        s.boxes.push(act.i);
        // un extra: non passa dal borsone, che resta per i lingotti del caveau
        s.bonus += boxLoads(s.seed, s.crew, this.plan.cassette.length)[act.i]!;
        break;
      }
      case 'shut': {
        if (!SHUT_DOORS.includes(act.d) || !s.open.includes(act.d) || s.loud) return;
        if (!this.near(pos, doorOf(this.plan, act.d), 3)) return;
        s.shut = s.shut.includes(act.d) ? s.shut.filter((d) => d !== act.d) : [...s.shut, act.d];
        break;
      }
      case 'phone':
        if (s.event?.what !== 'telefono' || !this.near(pos, this.plan.telefono, 2.6)) return;
        delete s.event;
        break;
      case 'pager': {
        if (!s.pagers[act.k] || !this.atBody(act.k, pos)) return;
        // tre volte ci credono, la quarta no
        if (s.answered >= PAGER.max) return this.alarm('centrale');
        this.settle(s.fallen[act.k]!, pos, act.at);
        s.answered++;
        delete s.pagers[act.k];
        this.search(act.k);
        break;
      }
      case 'carry': {
        const f = s.fallen[act.k];
        if (!f?.sack || f.by || m.body || m.tool || !this.atBody(act.k, pos)) return;
        f.by = id;
        f.hid = undefined;
        m.body = act.k;
        break;
      }
      case 'lay': {
        const f = m.body && s.fallen[m.body];
        if (!f) return;
        const box = act.i === undefined ? undefined : this.plan.cassoni[act.i];
        // in un cassone ce ne sta uno solo
        const full = Object.values(s.fallen).some((o) => o.hid === act.i);
        if (box && (full || !this.near(pos, box, 2.8))) return;
        this.lay(m, pos);
        if (box) f.hid = act.i;
        break;
      }
      case 'drill': {
        const door = DRILL_DOORS.find((d) => !s.open.includes(d));
        if (!door || !this.near(pos, this.plan.trapani[door], 2.8)) return;
        if (s.drill) {
          if (!s.drill.jam) return;
          s.drill.jam = false;
        } else {
          if (!m.tool) return;
          m.tool = undefined;
          s.tool = door;
          const total = drillSeconds(m.role, door, s.bolts) * (this.oldDrill ? OLD_DRILL.slow : 1);
          s.drill = { door, left: total, total, jam: false };
        }
        this.jamLeft =
          drillJamEvery(m.role) * (0.7 + Math.random() * 0.6) * (this.oldDrill ? OLD_DRILL.jam : 1);
        break;
      }
      case 'tool': {
        if (m.body) return;
        if (s.tool === 'auto') {
          if (!this.atTrunk(pos)) return;
        } else if (s.tool === 'preso' || s.tool === 'terra' || s.drill) return;
        else if (!this.near(pos, this.plan.trapani[s.tool], 2.8)) return;
        s.tool = 'preso';
        m.tool = true;
        break;
      }
      case 'stock': {
        if ((act.what !== 'ammo' && act.what !== 'medkits') || !s.stock[act.what]) return;
        if (!this.atTrunk(pos) || (act.what === 'medkits' && m.hp >= this.full(m))) return;
        s.stock[act.what]--;
        if (act.what === 'medkits') m.hp = this.full(m);
        break;
      }
      case 'gold': {
        const i = act.i;
        if (!Number.isInteger(i) || !(s.piles[i]! > 0) || !s.open.includes('caveau')) return;
        if (!this.near(pos, this.plan.piles[i]!, 2.6) || m.bag >= loadsOf(m.role)) return;
        s.piles[i]!--;
        m.bag++;
        break;
      }
      case 'glass':
        if (s.glass || !s.open.includes('caveau') || !this.near(pos, this.plan.teca, 2.6)) return;
        s.glass = true;
        if (!s.alarmOff) this.alarm('teca');
        else this.noise(this.plan.teca, 14);
        break;
      case 'load':
        // l'oro va nel baule, e il baule dev'essere aperto
        if (act.on === 'moto') {
          // nella barchetta, da vicino e a moto ferma: quello che non ci sta resta addosso
          const b = this.host.moto?.();
          if (s.moto === undefined || !b?.pos || Math.abs(b.speed) > 1) return;
          if (Math.hypot(pos[0] - b.pos[0], pos[2] - b.pos[2]) > 3.5) return;
          const n = Math.min(m.bag, MOTO_LOADS - s.moto);
          if (n <= 0) return;
          s.moto += n;
          m.bag -= n;
          break;
        }
        if (!m.bag || !this.atTrunk(pos)) return;
        s.car += m.bag;
        m.bag = 0;
        break;
      case 'drop': {
        const d = s.drops[act.i];
        if (!d || Math.hypot(pos[0] - d.pos[0], pos[2] - d.pos[2]) > 2.8) return;
        const n = Math.max(0, Math.min(d.n, loadsOf(m.role) - m.bag));
        if ((!n && !d.tool) || (d.tool && m.body)) return;
        m.bag += n;
        d.n -= n;
        if (d.tool) {
          d.tool = undefined;
          m.tool = true;
          s.tool = 'preso';
        }
        if (d.n <= 0) s.drops.splice(act.i, 1);
        break;
      }
      case 'medkit': {
        const at = this.plan.medicazioni[act.i];
        if (!at || !s.medkits.includes(act.i) || !this.near(pos, at, 2.4)) return;
        if (m.hp >= this.full(m)) return;
        s.medkits = s.medkits.filter((i) => i !== act.i);
        m.hp = this.full(m);
        break;
      }
      case 'revive': {
        const o = s.men[act.id];
        const p = this.host.people().find((q) => q.id === act.id);
        if (!o?.down || !p || Math.hypot(pos[0] - p.pos[0], pos[2] - p.pos[2]) > 3.2) return;
        this.rise(o, 50, false);
        break;
      }
      case 'ko': {
        const g = this.grabbable(act.k, pos);
        if (!g) return;
        this.fell(g);
        this.search(g.k);
        break;
      }
      case 'hold': {
        const g = this.grabbable(act.k, pos);
        if (g && !s.loud) g.heldUntil = now + 700;
        return;
      }
      case 'whistle': {
        if (s.loud || !inBank(pos) || now < (this.whistled.get(id) ?? 0)) return;
        this.whistled.set(id, now + WHISTLE.ms);
        const [x, , z] = bankLocal(pos);
        this.host.broadcast({ t: 'heistWhistle', pos, by: id });
        this.noise({ x, z }, WHISTLE.reach);
        return;
      }
      case 'sack': {
        const f = s.fallen[act.k];
        // il corpo rotola un po' per conto suo su ogni schermo: si guarda largo
        if (!f || f.sack || m.sacks <= 0) return;
        if (Math.hypot(pos[0] - f.at[0], pos[2] - f.at[2]) > 5) return;
        this.settle(f, pos, act.at);
        f.sack = true;
        m.sacks--;
        this.search(act.k);
        break;
      }
      case 'aim': {
        const g = this.guards.find((q) => q.k === act.k);
        if (!g || s.loud || !inBank(pos) || g.mode === 'chiama' || now < g.heldUntil) return;
        // non si arrendono (Phil, 25 dicembre): chi si vede puntare un'arma chiama subito. Da dietro non se ne accorge
        const [x, , z] = bankLocal(pos);
        if (this.sees(g, { x, z }, 1.5, 9) <= 0) return;
        g.mode = 'chiama';
        g.notice = 1;
        g.callAt = now + CALL_MS;
        g.path = [];
        g.yaw = yawTo(x - g.x, z - g.z);
        return;
      }
      case 'cam':
        if (s.camsOff || this.dark || s.camsBroken.includes(act.i)) return;
        if (!this.plan.telecamere[act.i] || !inBank(pos)) return;
        return this.alarm('telecamera');
      case 'break':
        return this.breakCam(act.i);
      case 'bridge':
        if (!s.bridge) return;
        s.bridge = 0;
        this.escape.lowered(pos);
        break;
      default:
        return;
    }
    this.dirty = true;
  }

  /** accanto all'auto, col baule aperto */
  private atTrunk(pos: Vec3) {
    const c = this.host.car();
    return this.host.trunk() && !inBank(pos) && Math.hypot(pos[0] - c[0], pos[2] - c[2]) < 6;
  }
  /** il samovar è un oggetto pesante come gli altri: qui si segna solo dov'è (room.ts, setItem) */
  samovarAt(at: ItemState['at'], home: boolean) {
    this.state.samovar =
      at === 'held' ? 'preso' : at === 'trunk' ? 'auto' : home || at === 'stash' ? 'casa' : 'terra';
    this.dirty = true;
  }

  private full(m: HeistMan) {
    return heistHp(m);
  }
  private rise(m: HeistMan, hp: number, self: boolean) {
    delete m.down;
    m.hp = hp;
    if (self) m.self = true;
    this.dirty = true;
  }

  private openDoor(
    id: string,
    m: HeistMan,
    pos: Vec3,
    d: string,
    how: 'chiave' | 'scasso' | 'forza' | 'codice',
  ) {
    const s = this.state;
    if (!['strada', 'retro', 'banco', 'cancello', 'caveau'].includes(d) || s.open.includes(d))
      return;
    // di cancelli ce ne può essere più di uno: si apre da qualunque, e si aprono tutti
    const all = doorsOf(this.plan, d as 'banco');
    const door = all.find((o) => this.near(pos, o, 3)) ?? all[0]!;
    const gate = d === 'strada' || d === 'retro' ? BANK_OUT[d] : null;
    const outside = gate && !inBank(pos) && Math.hypot(pos[0] - gate.x, pos[2] - gate.z) < 4;
    if (!outside && !this.near(pos, d === 'caveau' ? this.plan.tastierino : door, 3)) return;
    if (d === 'caveau') {
      // il codice non la apre da solo: fa rientrare metà dei perni, e il trapano ha molto meno da fare
      if (how !== 'codice' || !s.code || s.loud || s.bolts) return;
      s.bolts = true;
      if (s.drill?.door === 'caveau') {
        s.drill.left *= 0.4;
        s.drill.total *= 0.4;
      }
      this.dirty = true;
      return;
    } else {
      if (how === 'codice' || (how === 'chiave' && !(d === 'cancello' ? s.card : s.keys))) return;
      if (how === 'forza') this.noise(door, m.role === 'forte' ? 9 : 13);
    }
    s.open.push(d);
    this.host.broadcast({ t: 'heistDoor', d, how, by: id });
    this.dirty = true;
  }

  private whistled = new Map<string, number>();
  /** la si prende da dietro; una guardia che ti guarda no */
  private grabbable(k: string, pos: Vec3) {
    const g = this.guards.find((q) => q.k === k);
    if (!g || !this.near(pos, g, 2.2)) return null;
    const [x, , z] = bankLocal(pos);
    const facing = Math.cos(wrapAngle(yawTo(x - g.x, z - g.z) - g.yaw));
    return g.mode !== 'preso' && (this.state.loud || facing > 0.35) ? null : g;
  }

  /** i passi: da accovacciati non si sentono, camminando solo lì accanto, correndo in mezza banca */
  private steps = new Map<string, { x: number; z: number; at: number }>();
  private footsteps(people: Foe[], now: number) {
    for (const p of people) {
      const was = this.steps.get(p.id);
      if (was && now - was.at < 450) continue;
      this.steps.set(p.id, { x: p.x, z: p.z, at: now });
      if (!was || p.crouch) continue;
      const speed = (Math.hypot(p.x - was.x, p.z - was.z) / (now - was.at)) * 1000;
      // più svelto di così non è un passo: è uno che è appena entrato
      if (speed < 1.2 || speed > 9) continue;
      const hush = 0.4 + 0.6 * (p.hush ?? 1);
      this.noise(p, (speed > 4 ? STEP_RUN : STEP_WALK) * hush, true);
    }
  }

  /** un rumore dentro la banca: la guardia più vicina va a vedere; muffled: attraverso i muri si sente molto meno */
  private noise(at: { x: number; z: number }, reach: number, muffled = false) {
    if (this.state.loud || this.day) return;
    const now = Date.now();
    const near = this.guards
      .filter(
        (g) =>
          g.mode === 'giro' ||
          g.mode === 'fermo' ||
          (g.mode === 'controlla' && !g.body && now - g.heardAt > 1500),
      )
      .map((g) => ({ g, d: Math.hypot(g.x - at.x, g.z - at.z) }))
      .filter(
        (q) =>
          q.d < reach * (muffled && !bankSees(this.plan, this.seeThrough(), q.g, at, 9) ? 0.45 : 1),
      )
      .sort((a, b) => a.d - b.d)[0]?.g;
    if (!near) return;
    // un attimo per capire da dove viene, poi va
    if (near.mode !== 'controlla') near.pause = now + 800;
    near.heardAt = now;
    near.cam = undefined;
    near.seen = { x: at.x, z: at.z };
    near.path = bankRoute(this.plan, this.ways(), near, this.clear(at)) ?? [];
    near.mode = 'controlla';
    near.wait = 0;
  }
  /** un punto dove si può stare in piedi vicino a un punto qualsiasi */
  private clear(p: { x: number; z: number }) {
    return bankClear(this.plan, p);
  }

  private fell(g: Guard) {
    this.guards = this.guards.filter((q) => q !== g);
    const w = bankWorld({ x: g.x, z: g.z });
    const s = this.state;
    s.fallen[g.k] = { at: w, yaw: g.yaw };
    this.kinds.set(g.k, g.kind);
    // la centrale chiama: tre volte si può rispondere, poi non c'è più niente da fare
    if (!s.loud && !this.day)
      s.pagers[g.k] = Date.now() + PAGER.after + (s.answered < PAGER.max ? PAGER.ms : 6000);
    this.dirty = true;
  }

  /** accanto a una guardia stesa; il corpo rotola un po' per conto suo su ogni schermo: si guarda largo */
  private atBody(k: string, pos: Vec3) {
    const f = this.state.fallen[k];
    if (!f) return false;
    const p = f.by ? this.host.people().find((q) => q.id === f.by)?.pos : f.at;
    return !!p && Math.hypot(pos[0] - p[0], pos[2] - p[2]) < 5;
  }
  /** dov'è rotolato davvero il corpo: lo dice chi ce l'ha davanti, e da lì in poi vale per tutti */
  private settle(f: Fallen, pos: Vec3, at?: Vec3) {
    if (f.by || !Array.isArray(at) || !at.every(Number.isFinite) || !inBank(at)) return;
    if (Math.hypot(at[0] - pos[0], at[2] - pos[2]) > 3) return;
    if (Math.hypot(at[0] - f.at[0], at[2] - f.at[2]) > 5) return;
    f.at = [at[0], f.at[1], at[2]];
  }
  /** nelle tasche: il vecchio ha le chiavi, il capo la tessera */
  private search(k: string) {
    const kind = this.kinds.get(k);
    if (kind === 'vecchio') this.state.keys = true;
    if (kind === 'capo') this.state.card = true;
  }
  /** posa il sacco che ha in spalla */
  private lay(m: HeistMan, pos: Vec3) {
    const f = m.body && this.state.fallen[m.body];
    m.body = undefined;
    if (!f) return;
    f.at = [...pos];
    f.by = undefined;
    this.dirty = true;
  }

  /** uno sparo di chi gioca. Restituisce chi è stato preso davvero */
  shot(id: string, from: Vec3, to: Vec3, hits: ShotHit[], auto: boolean, wantQuiet: boolean) {
    const s = this.state;
    const m = s.men[id];
    if (!m || m.down || m.hp <= 0) return null;
    const quiet = wantQuiet && !auto && m.quiet > 0;
    if (quiet) {
      m.quiet--;
      this.dirty = true;
    }
    if (inBank(from)) {
      const [x, , z] = bankLocal(from);
      if (!quiet) {
        this.alarm('sparo');
        this.assault.heard(id, { x, z }, Date.now());
      } else this.noise({ x, z }, 6);
      this.breakPane(paneHit(this.plan, bankLocal(from), bankLocal(to)));
    }
    const good: ShotHit[] = [];
    for (const h of hits.slice(0, 1)) {
      if (h?.who !== 'banca') continue;
      const g = this.guards.find((q) => q.k === h.k);
      if (!g) continue;
      const head = h.head === true;
      if (s.loud && this.stopped(g, bankLocal(from), auto ? 26 : 36, head, id)) continue;
      good.push(head ? { who: 'banca', k: g.k, head } : { who: 'banca', k: g.k });
      // chi non se l'aspetta va giù con un colpo solo; in testa fa molto più male, ma l'elmetto dell'assalto para
      const body = auto ? 26 : 36;
      g.hp -= !s.loud ? 200 : head ? body * HEAD(g.kind) : body;
      if (g.hp <= 0) this.fell(g);
      else this.assault.hurt(g, Date.now(), this.guards);
    }
    return { good, quiet };
  }
  /** il colpo si ferma sullo scudo o sulla corazza: non esce sangue. Quello che stende conta come preso, e non passa di qua */
  private stopped(g: Guard, from: Vec3, body: number, head: boolean, by: string) {
    const now = Date.now();
    const tell = (what: 'scudo' | 'corazza', left: number, broke: boolean) => {
      this.host.broadcast({
        t: 'heistBlock',
        k: g.k,
        what,
        left: Math.max(0, Math.round(left * 100) / 100),
        broke,
        by,
      });
      if (broke) this.assault.stun(g, now);
      return true;
    };
    if (g.shield) {
      // di lato, da dietro o mentre si scopre per sparare passa
      const [x, , z] = from;
      if (g.mode === 'spara' || facing(g, { x, z }) < SHIELD_COS) return false;
      g.shield = Math.max(0, g.shield - body / foeHp(this.standing));
      return tell('scudo', g.shield / SHIELD_HP, !g.shield);
    }
    if (g.kind !== 'tank') return false;
    // saltata la visiera, in testa passa quasi intero; il resto è corazza
    if (head && !g.visor) return false;
    if (g.hp <= body * TANK_ARMOR) return false;
    g.hp -= body * TANK_ARMOR;
    if (head) g.visor = Math.max(0, (g.visor ?? 1) - 1);
    return tell('corazza', g.hp / g.full, head && !g.visor);
  }
  /** un colpo ha preso il vetro degli sportelli: la lastra va in pezzi, e si sente anche se la pistola è silenziata */
  private breakPane(i: number) {
    const s = this.state;
    if (i < 0 || this.day || s.panes.includes(i)) return;
    s.panes.push(i);
    this.dirty = true;
    const { z } = this.plan.doors.find((d) => d.id === 'bancone')!;
    this.noise({ x: paneX(this.plan, i), z }, 9);
  }
  private breakCam(i: number) {
    const s = this.state;
    if (!this.plan.telecamere[i] || s.camsBroken.includes(i) || this.day) return;
    s.camsBroken.push(i);
    this.brokenAt.set(i, Date.now());
    this.dirty = true;
  }

  private photo(id: string, pos: Vec3, what: HeistPhoto) {
    const s = this.state;
    if (!HEIST_PHOTOS.includes(what) || s.photos.includes(what)) return;
    // l'uscita sul retro si fotografa anche da fuori, da dietro la banca
    const { x, z } = BANK_OUT.retro;
    const behind = pos[2] < z + 0.5 && Math.hypot(pos[0] - x, pos[2] - z) < 11;
    if (!inBank(pos) && !(what === 'retro' && behind)) return;
    s.photos.push(what);
    this.prep.photos = [...s.photos];
    if (s.photos.length === HEIST_PHOTOS.length && !this.prep.done.includes('recon'))
      this.prep.done.push('recon');
    this.host.broadcast({ t: 'heistPhoto', what, by: id });
    this.dirty = true;
  }

  // ---- ferite ----

  hurt(id: string, dmg: number) {
    const m = this.state.men[id];
    if (!m || m.down || m.hp <= 0 || this.day) return;
    m.hp = Math.max(0, m.hp - dmg);
    this.hurtAt.set(id, Date.now());
    if (m.hp <= 0) this.goDown(id, m);
    this.dirty = true;
  }
  private goDown(id: string, m: HeistMan) {
    m.down = Date.now() + HEIST_DOWN_MS;
    this.spill(id, m);
  }
  /** chi cade lascia l'oro dov'è */
  private spill(id: string, m: HeistMan) {
    if (!m.bag && !m.tool && !m.body) return;
    const p = this.host.people().find((q) => q.id === id);
    if (!p) return;
    this.lay(m, p.pos);
    if (!m.bag && !m.tool) return;
    this.state.drops.push({ pos: [...p.pos], n: m.bag, tool: m.tool });
    if (m.tool) this.state.tool = 'terra';
    m.bag = 0;
    m.tool = undefined;
  }
  /** preso dalla milizia o uscito dalla stanza */
  lost(id: string) {
    const m = this.state.men[id];
    if (!m) return;
    this.spill(id, m);
    m.hp = 0;
    delete m.down;
    this.dirty = true;
  }
  leave(id: string) {
    this.lost(id);
    delete this.state.men[id];
  }

  // ---- il giro ----

  /** l'auto col bottino sul fondo del lago: dopo un attimo l'oro è a riva, da portare a mano o col resto */
  private sunkFor = 0;
  private sinkTick(dt: number) {
    const s = this.state;
    const under =
      this.host.car()[1] < -1.5 && (s.car > 0 || s.samovar === 'auto' || s.tool === 'auto');
    this.sunkFor = under ? this.sunkFor + dt : 0;
    if (this.sunkFor < 3) return;
    const tool = s.tool === 'auto' || undefined;
    if (s.car || tool) s.drops.push({ pos: [...SUNK_LOOT], n: s.car, tool });
    if (tool) s.tool = 'terra';
    if (s.samovar === 'auto') this.host.sunk();
    s.car = 0;
    this.dirty = true;
  }

  tick(now: number) {
    const dt = Math.min(0.2, (now - this.last) / 1000);
    this.last = now;
    const s = this.state;
    const inside = this.insiders();
    for (const id of this.cameAt.keys())
      if (!inside.some((p) => p.id === id)) this.cameAt.delete(id);
    for (const p of inside) if (!this.cameAt.has(p.id)) this.cameAt.set(p.id, now);
    if (inside.length && !s.inside) {
      s.inside = true;
      // il giro non comincia tutto insieme quando si apre la porta
      for (const g of this.guards) if (!g.post) g.wait = now + 5000 + Math.random() * 10000;
      // due imprevisti su tre, in momenti a caso
      const all = [...HEIST_EVENTS].sort(() => Math.random() - 0.5);
      this.events = [
        { what: all[0]!, at: now + 70000 + Math.random() * 60000 },
        { what: all[1]!, at: now + 200000 + Math.random() * 120000 },
      ];
      this.dirty = true;
    }
    // la banca vuota non si muove (di giorno quasi sempre)
    if (s.loud) {
      this.enterTick(now, dt);
      this.assault.tick(
        this.guards.filter((g) => !g.enter),
        inside,
        now,
        dt,
      );
    } else if (inside.length) {
      if (!this.day) this.footsteps(inside, now);
      for (const g of [...this.guards]) this.think(g, inside, now, dt);
      if (!this.day) this.quietTick(now, dt);
      if (!s.loud) this.assault.spread(this.guards);
    }
    if (!this.day) {
      this.sinkTick(dt);
      this.runDrill(dt);
      this.heal(now, dt);
      this.waveTick(now, inside);
      this.gasTick(now, dt, inside);
      this.clean(now);
      this.chaseTick(now);
    }
    if (this.dirty && now - this.sentAt > 90) {
      this.dirty = false;
      this.sentAt = now;
      this.host.broadcast({ t: 'heist', heist: s });
    }
  }

  /** quello che succede finché nessuno ha dato l'allarme: cercapersone, telecamere, leve, imprevisti */
  private quietTick(now: number, dt: number) {
    const s = this.state;
    if (s.loud) return;
    if (Object.values(s.pagers).some((t) => now > t)) return this.alarm('centrale');
    if (s.camsBack && now > s.camsBack) {
      s.camsOff = false;
      s.camsBack = undefined;
      this.dirty = true;
    }
    if (!s.beamsOff)
      s.levers.forEach((t, i) => {
        if (!t || now < t) return;
        s.levers[i] = 0;
        this.dirty = true;
      });
    // una porta riaccostata: la guardia che passa la riapre
    for (const d of s.shut) {
      const at = doorOf(this.plan, d as 'banco');
      if (!this.guards.some((g) => Math.hypot(g.x - at.x, g.z - at.z) < 1)) continue;
      s.shut = s.shut.filter((q) => q !== d);
      this.dirty = true;
    }
    this.camTick(now, dt);
    if (!s.loud) this.eventTick(now);
  }

  /** le telecamere vedono i corpi e i sacchi; l'operatore vede gli schermi neri */
  private camTick(now: number, dt: number) {
    const s = this.state;
    if (!s.camsOff && !this.dark) {
      const lying = Object.values(s.fallen).filter((f) => !f.by && f.hid === undefined);
      this.plan.telecamere.forEach((_, i) => {
        const hit =
          !s.camsBroken.includes(i) &&
          lying.some((f) => {
            const [x, , z] = bankLocal(f.at);
            return camSees(this.plan, s, i, now, { x, z }, 0.35);
          });
        this.camAware[i] = Math.max(0, (this.camAware[i] ?? 0) + (hit ? dt / CAM.body : -dt * 0.3));
      });
      if (this.camAware.some((k) => k >= 1)) return this.alarm('telecamera');
    }
    const op = this.guards.find((g) => g.post);
    if (!op || s.camsOff || op.mode === 'preso') return;
    for (const [i, at] of this.brokenAt) {
      if (now - at < BLACK_MS || this.knownCams.has(i)) continue;
      if (this.guards.some((g) => g.cam === i)) continue;
      // manda chi è più vicino, e ci va lui se è rimasto solo
      const cam = this.plan.telecamere[i]!;
      const far = (g: Guard) => Math.hypot(g.x - cam.x, g.z - cam.z) + (g.post ? 1000 : 0);
      const g = this.guards
        .filter((q) => q.mode === 'giro' || q.mode === 'fermo')
        .sort((a, b) => far(a) - far(b))[0];
      if (g) this.goLook(g, cam, now, i);
    }
  }
  /** va a guardare una cosa che non torna; cam: la telecamera rotta che cerca */
  private goLook(g: Guard, at: { x: number; z: number }, now: number, cam?: number) {
    g.cam = cam;
    g.alert = now + ALERT_MS;
    g.mode = 'controlla';
    g.pause = now + 700;
    g.wait = 0;
    g.seen = { x: at.x, z: at.z };
    g.path = bankRoute(this.plan, this.ways(), g, this.clear(at)) ?? [];
  }
  /** tutti più attenti, per il resto della notte */
  private worry() {
    this.state.wary = Math.min(3, this.state.wary + 1);
    this.dirty = true;
  }

  private eventTick(now: number) {
    const s = this.state;
    const e = s.event;
    if (e) {
      if (now < e.until) return;
      delete s.event;
      this.dirty = true;
      if (e.what === 'telefono') {
        // nessuno ha alzato: una guardia va a vedere come mai
        const t = this.plan.telefono;
        const g = this.guards
          .filter((q) => !q.post && (q.mode === 'giro' || q.mode === 'fermo'))
          .sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z))[0];
        if (g) this.goLook(g, t, now);
        this.worry();
      }
      return;
    }
    const next = this.events[0];
    if (!next || now < next.at) return;
    this.events.shift();
    s.event = { what: next.what, until: now + EVENT_MS[next.what] };
    this.dirty = true;
    if (next.what !== 'ronda') return;
    const d = doorOf(this.plan, 'strada');
    const g = this.guard('r0', 'milite', d.x, d.z - 1, [
      'atrio',
      'sportelli',
      'corridoio',
      'uffici',
      'disimpegno',
      'direzione',
    ]);
    g.leaves = now + EVENT_MS.ronda;
    this.guards.push(g);
  }

  private move(g: Guard, speed: number, dt: number) {
    let left = speed * dt;
    while (left > 0 && g.path.length) {
      const to = g.path[0]!;
      const dx = to.x - g.x,
        dz = to.z - g.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.05) {
        g.path.shift();
        continue;
      }
      g.yaw += wrapAngle(yawTo(dx, dz) - g.yaw) * Math.min(1, dt * 8);
      const k = Math.min(1, left / d);
      g.x += dx * k;
      g.z += dz * k;
      left -= d;
      if (k >= 1) g.path.shift();
    }
    return !g.path.length;
  }

  private think(g: Guard, people: Foe[], now: number, dt: number) {
    // presa da dietro: non si muove e non chiama; se la si lascia andare grida subito
    if (now < g.heldUntil) {
      g.mode = 'preso';
      g.path = [];
      return;
    }
    if (g.mode === 'preso') {
      g.mode = 'chiama';
      g.notice = 1;
      g.callAt = now + CALL_MS;
    }
    if (g.mode === 'chiama') {
      if (now >= g.callAt) this.alarm(g.why ?? 'guardia');
      return;
    }
    // chi vede: di giorno solo chi è dove non deve
    let best = 0,
      who: (typeof people)[number] | null = null;
    for (const p of people) {
      const room = roomAt(this.plan, p.x, p.z)?.id;
      if (this.day && (!room || PUBLIC_ROOMS.includes(room))) continue;
      const lit = p.torch && !this.day ? TORCH : 0;
      // al buio vedono poco, ma chi ha la torcia si vede benissimo
      const eyes = (p.crouch ? SIGHT_CROUCH : SIGHT) * (this.dark ? DARK : 1);
      const far = eyes + this.state.wary + lit * (this.dark ? 4 : 1);
      const v = this.sees(g, p, p.crouch ? 0.95 : 1.5, far);
      if (v > best) {
        best = v;
        who = p;
      }
    }
    if (!this.day && this.notices(g, now)) return;
    // un compagno a terra: corre a vedere, e solo quando è lì chiama. Intanto lo si può fermare
    if (!this.day && !g.body)
      for (const [k, f] of Object.entries(this.state.fallen)) {
        if (f.by || f.hid !== undefined || this.seenBodies.has(k)) continue;
        const [x, , z] = bankLocal(f.at);
        if (this.sees(g, { x, z }, 0.4, this.dark ? FIND * DARK : FIND) <= 0) continue;
        g.body = k;
        g.alert = now + ALERT_MS;
        g.mode = 'controlla';
        g.pause = now + 700;
        g.wait = 0;
        g.seen = { x, z };
        g.path = bankRoute(this.plan, this.ways(), g, this.clear({ x, z })) ?? [];
        break;
      }
    if (who) {
      g.notice = Math.min(
        1,
        g.notice +
          (dt / NOTICE_S) *
            best *
            (now - (this.cameAt.get(who.id) ?? 0) < ENTER_MS ? ENTER_EASE : 1) *
            (EYES[g.kind] ?? 1) *
            (now < g.alert ? 1.3 : 1) *
            (1 + 0.15 * this.state.wary),
      );
      g.seen = { x: who.x, z: who.z };
      g.by = who.id;
      g.yaw += wrapAngle(yawTo(who.x - g.x, who.z - g.z) - g.yaw) * Math.min(1, dt * 5);
      if (g.notice >= 1) {
        if (this.day) {
          g.notice = 0;
          this.host.escort(who.id);
          return;
        }
        g.mode = 'chiama';
        g.callAt = now + CALL_MS;
        g.path = [];
        return;
      }
      if (g.notice > 0.25) g.mode = 'sospetta';
      return;
    }
    g.notice = Math.max(0, g.notice - dt * 0.4);
    if (g.mode === 'sospetta') {
      // l'ha perso di vista: ci pensa un attimo, poi va dove l'ha visto
      if (g.notice > 0.2) return;
      g.mode = 'giro';
      if (g.seen && !this.day) {
        g.mode = 'controlla';
        g.wait = g.pause = 0;
        g.alert = now + ALERT_MS;
        g.path = bankRoute(this.plan, this.ways(), g, this.clear(g.seen)) ?? [];
      }
    }
    if (g.mode === 'controlla') {
      if (now < g.pause) {
        if (g.seen)
          g.yaw += wrapAngle(yawTo(g.seen.x - g.x, g.seen.z - g.z) - g.yaw) * Math.min(1, dt * 5);
        return;
      }
      if (g.body) {
        const f = this.state.fallen[g.body];
        const [x, , z] = f ? bankLocal(f.at) : [g.x, 0, g.z];
        if (!f || f.by || f.hid !== undefined) g.body = '';
        else if (Math.hypot(x - g.x, z - g.z) < 1.8 || !g.path.length) {
          this.seenBodies.add(g.body);
          g.why = f.sack ? 'sacco' : 'corpo';
          g.body = '';
          g.mode = 'chiama';
          g.callAt = now + CALL_MS;
          g.path = [];
          return;
        }
      }
      if (!this.move(g, HURRY, dt)) return;
      if (!g.wait) g.wait = now + LOOK_MS;
      // si guarda attorno
      g.yaw = wrapAngle(g.yaw + Math.sin(now / 700) * dt * 1.6);
      if (now < g.wait) return;
      g.wait = 0;
      g.mode = 'giro';
      if (g.cam !== undefined) this.foundCam(g.cam);
      g.cam = undefined;
      return;
    }
    if (now < g.wait) {
      g.mode = 'fermo';
      if (g.turn !== undefined) {
        g.yaw += wrapAngle(g.turn - g.yaw) * Math.min(1, dt * 5);
        return;
      }
      g.yaw = wrapAngle(g.yaw + Math.sin(now / 900 + g.x) * dt * 0.7);
      return;
    }
    g.mode = 'giro';
    g.turn = undefined;
    if (g.path.length) {
      // ogni tanto si volta a guardare dietro: seguirle non è sicuro
      if (!this.day && !g.post && Math.random() < dt * (0.07 + 0.03 * this.state.wary)) {
        g.wait = now + 1100 + Math.random() * 700;
        g.turn = wrapAngle(g.yaw + Math.PI + (Math.random() - 0.5));
        return;
      }
      if (this.move(g, WALK, dt)) g.wait = now + 1500 + Math.random() * 2500;
      return;
    }
    if (g.post) {
      // l'operatore sta davanti ai monitor
      if (Math.hypot(g.x - g.post.x, g.z - g.post.z) > 0.3)
        g.path = bankRoute(this.plan, this.ways(), g, g.post) ?? [];
      const to = yawTo(-Math.cos(g.post.yaw), Math.sin(g.post.yaw));
      g.yaw += wrapAngle(to + Math.sin(now / 1900) * 0.5 - g.yaw) * Math.min(1, dt * 4);
      return;
    }
    if (g.leaves && now > g.leaves) {
      const d = doorOf(this.plan, 'strada');
      if (Math.hypot(g.x - d.x, g.z - d.z) < 2) this.guards = this.guards.filter((q) => q !== g);
      else g.path = bankRoute(this.plan, this.ways(), g, { x: d.x, z: d.z - 1 }) ?? [];
      return;
    }
    // non un anello fisso: ogni volta una stanza a caso della sua zona
    g.step = (g.step + 1 + Math.floor(Math.random() * (g.loop.length - 1))) % g.loop.length;
    const r = roomOf(this.plan, g.loop[g.step]!);
    const at = this.freeSpot(r.id);
    g.path = bankRoute(this.plan, this.ways(), g, at) ?? [];
  }

  private foundCam(i: number) {
    if (this.knownCams.has(i)) return;
    this.knownCams.add(i);
    if (this.knownCams.size > 1) return this.alarm('rotta');
    this.worry();
  }
  /** quello che non torna: una collega presa, il trapano, la corazzata aperta, una telecamera rotta */
  private notices(g: Guard, now: number) {
    const s = this.state;
    const range = this.dark ? FIND * DARK : FIND;
    const call = (why?: HeistWhy) => {
      g.mode = 'chiama';
      g.why = why;
      g.notice = 1;
      g.callAt = now + CALL_MS;
      g.path = [];
      return true;
    };
    for (const o of this.guards)
      if (o !== g && o.mode === 'preso' && this.sees(g, o, 1.4, range) > 0) return call();
    const odd: { x: number; z: number }[] = [];
    if (s.tool === 'blindata' || s.tool === 'caveau') odd.push(this.plan.trapani[s.tool]);
    for (const d of DRILL_DOORS)
      if (s.open.includes(d) && !s.shut.includes(d)) odd.push(this.plan.trapani[d]);
    if (odd.some((p) => this.sees(g, p, 1.2, range) > 0)) return call('trapano');
    if (g.mode === 'giro' || g.mode === 'fermo')
      for (const i of s.camsBroken) {
        if (this.knownCams.has(i) || this.guards.some((q) => q.cam === i)) continue;
        const cam = this.plan.telecamere[i]!;
        const eye = { x: cam.x + Math.cos(cam.yaw) * 0.45, z: cam.z - Math.sin(cam.yaw) * 0.45 };
        if (this.sees(g, eye, 9, range) <= 0) continue;
        this.goLook(g, cam, now, i);
        return true;
      }
    return false;
  }

  /** un punto a caso nella stanza, fuori dai mobili */
  private freeSpot(id: RoomId) {
    const r = roomOf(this.plan, id);
    return this.clear({
      x: r.x0 + Math.random() * (r.x1 - r.x0),
      z: r.z0 + Math.random() * (r.z1 - r.z0),
    });
  }

  /** quanto lo vede: 0 niente, 1 in faccia */
  private sees(g: Guard, p: { x: number; z: number }, headY: number, range: number) {
    const dx = p.x - g.x,
      dz = p.z - g.z;
    const d = Math.hypot(dx, dz);
    if (d > range) return 0;
    const c = Math.cos(wrapAngle(yawTo(dx, dz) - g.yaw));
    // alle spalle non vede niente: i passi li sente, chi è accovacciato no
    if (c < VIEW) return 0;
    if (!bankSees(this.plan, this.seeThrough(), g, p, headY)) return 0;
    return Math.min(1.6, 0.4 + (1 - d / range) * 1.5) * (c < SHARP && d > 2 ? 0.5 : 1);
  }

  /** le ondate: a ogni spinta più squadre insieme, ognuna da un lato suo; sempre più dure */
  private waveTick(now: number, inside: Foe[]) {
    const s = this.state;
    if (!s.loud) return;
    const crew = this.standing;
    const w = s.wave;
    this.guards = this.guards.filter((g) => !g.gone);
    const police = this.guards.filter((g) => isPolice(g.kind));
    const left = police.length + this.coming.length + this.queue.reduce((n, q) => n + q.length, 0);
    if (left !== w.left) {
      w.left = left;
      this.dirty = true;
    }
    const turn = (phase: WavePhase, ms: number) => {
      w.phase = phase;
      w.until = now + ms;
      this.dirty = true;
    };
    if (w.phase === 'calma') {
      if (now < w.until) return;
      w.n++;
      turn('arrivo', WAVE_ARRIVE_MS);
      w.next = w.until;
      return;
    }
    if (w.phase === 'arrivo') {
      // aspettano che dentro ci sia qualcuno
      if (now < w.until || !inside.length) return;
      const hold = waveHoldMs(w.n - 1);
      this.queue = this.squadsOf(w.n, crew);
      this.squads = 0;
      this.nextPush = now;
      this.assault.gasOn = w.n >= 2;
      turn('assalto', hold);
      w.next = w.until + WAVE_RETREAT_MS + WAVE_CALM_MS + WAVE_ARRIVE_MS;
    }
    if (w.phase === 'assalto') {
      // stesi tutti prima del tempo: si respira subito
      const won = !this.queue.length && !police.length && !this.coming.length && this.squads > 0;
      if (now < w.until && !won) return this.enter(now, crew, inside);
      this.queue = [];
      this.coming = [];
      for (const g of police) this.assault.leave(g);
      turn('ritirata', won ? 0 : WAVE_RETREAT_MS);
    }
    if (now < w.until && police.length) return;
    turn('calma', WAVE_CALM_MS);
    w.next = w.until + WAVE_ARRIVE_MS;
  }
  /** i gruppi di un'ondata: dalla seconda c'è lo scudo coi suoi in coda, dalla terza (in due o più dalla seconda) il tank */
  private squadsOf(n: number, crew: number) {
    const size = crew > 1 ? 3 : 2;
    let men = waveSize(n - 1, crew);
    // il giubbotto pesante: uno dalla terza ondata, poi sempre di più; in tre o più, dalla seconda
    let heavy = Math.max(0, n - 2 + Math.floor((crew - 1) / 2));
    const out: GuardKind[][] = [];
    const shields =
      n < 2 ? 0 : Math.min(crew > 2 ? 3 : 2, Math.ceil((n - 1) / 2) + (crew > 2 ? 1 : 0));
    // in due o più si finisce prima: il primo tank è già in fondo alla seconda
    const tanks = n < (crew > 1 ? 2 : 3) ? 0 : n > 2 && crew > 3 ? 2 : 1;
    for (let i = 0; men > 0; i++) {
      const squad: GuardKind[] = [];
      if (i % 2 === 1 && (i - 1) / 2 < shields) squad.push('scudo');
      while (squad.length < Math.min(size, men))
        squad.push(squad.length && heavy-- > 0 ? 'assalto' : 'milite');
      men -= squad.length;
      out.push(squad);
    }
    // presto, che è lento; uno per volta
    for (let i = 0; i < tanks; i++) out.splice((n > 2 ? 1 : 2) + i * 3, 0, ['tank']);
    return out;
  }
  /**
   * da dove possono entrare adesso, dal migliore: vicino a chi gioca ma non addosso, e ognuno da un lato diverso. Il lato è
   * la porta da cui sbucano nella stanza di chi si difende (o il buco stesso, se è lì dentro)
   */
  private entries(inside: Foe[], now: number) {
    const { plan } = this;
    const ways = this.ways();
    const out: { entry: Entry; key: string; side: string; v: number; wide: boolean }[] = [];
    const rate = (entry: Entry, key: string, from: { x: number; z: number }, wide: boolean) => {
      let best: { side: string; d: number } | null = null;
      for (const p of inside) {
        const near = Math.hypot(p.x - from.x, p.z - from.z);
        // non si cala nessuno in testa a chi gioca
        if ('hole' in entry && near < 2.2) return;
        const way = bankRoute(plan, ways, from, this.clear(p));
        if (!way) continue;
        const d = way.reduce(
          (n, q, i) => n + Math.hypot(q.x - (way[i - 1] ?? from).x, q.z - (way[i - 1] ?? from).z),
          0,
        );
        if (best && best.d <= d) continue;
        const room = roomAt(plan, p.x, p.z)?.id;
        const door = plan.doors.find(
          (o) =>
            (o.a === room || o.b === room) && way.some((q) => Math.hypot(q.x - o.x, q.z - o.z) < 1),
        );
        best = { d, side: door ? `${door.x},${door.z}` : key };
      }
      if (!best) return;
      const rest = now - (this.usedAt.get(key) ?? -1e9);
      out.push({
        entry,
        key,
        wide,
        side: best.side,
        v: Math.max(0, best.d - 6) + (rest < 14000 ? 9 : 0) + Math.random() * 7,
      });
    };
    for (const gate of ['strada', 'retro'] as const)
      rate({ gate }, gate, Assault.doorway(plan, doorOf(plan, gate), 0, 1), true);
    plan.breaches.forEach((b, i) => rate({ hole: i }, `b${i}`, breachFoot(b), b.kind === 'varco'));
    return out.sort((a, b) => a.v - b.v);
  }

  private enter(now: number, crew: number, inside: Foe[]) {
    for (const c of this.coming.filter((q) => now >= q.at)) this.arrive(c, now, crew);
    this.coming = this.coming.filter((q) => now < q.at);
    if (!this.queue.length || now < this.nextPush || !inside.length) return;
    // le guardie della banca ancora in piedi contano mezze: se no all'inizio non entrerebbe nessuno
    const own = this.guards.filter((g) => !isPolice(g.kind)).length;
    let room = foesMax(crew) + Math.floor(own * 0.5) - this.guards.length - this.coming.length;
    // si aspetta che ci sia posto per una spinta vera, non uno alla volta appena ne cade uno
    if (room < Math.min(4 + crew, this.queue.flat().length)) return;
    const { wave: w } = this.state;
    const tanks = () =>
      this.guards.filter((g) => g.kind === 'tank').length +
      this.coming.filter((c) => c.kind === 'tank').length;
    const spots = this.entries(inside, now);
    const sides = new Set<string>();
    const used = new Set<string>();
    let said = 0;
    for (let i = 0; i < this.queue.length && said < PUSH_SIDES + 1;) {
      const squad = this.queue[i]!;
      if (squad.length > room) break;
      if (squad[0] === 'tank' && tanks() >= (crew > 3 ? 2 : 1)) {
        i++;
        continue;
      }
      // scudi e tank dal soffitto non scendono
      const heavy = squad.some((k) => k === 'scudo' || k === 'tank');
      const fit = spots.filter((e) => !used.has(e.key) && (e.wide || !heavy));
      const e = fit.find((q) => !sides.has(q.side)) ?? fit[0];
      if (!e) break;
      this.queue.splice(i, 1);
      room -= squad.length;
      sides.add(e.side);
      used.add(e.key);
      this.usedAt.set(e.key, now);
      const name = `m${w.n}-${this.squads}`;
      const first = this.squads === 0;
      this.squads++;
      said++;
      if ('hole' in e.entry) {
        const { hole } = e.entry;
        const at = now + BREACH_WARN_MS;
        this.state.breaches[hole] ||= at;
        this.dirty = true;
        this.host.broadcast({ t: 'heistBreach', n: w.n, i: hole, at, first, kinds: squad });
        const gap = this.plan.breaches[hole]!.kind === 'grata' ? ROPE_GAP_MS : DROP_MS;
        squad.forEach((kind, j) =>
          this.coming.push({ at: at + 150 + j * gap, kind, entry: e.entry, name, i: j }),
        );
      } else {
        this.host.broadcast({
          t: 'heistWave',
          n: w.n,
          gate: e.entry.gate,
          first,
          kinds: squad,
        });
        squad.forEach((kind, j) =>
          this.coming.push({ at: now + KICK_MS + j * DROP_MS, kind, entry: e.entry, name, i: j }),
        );
      }
    }
    if (said) this.nextPush = now + pushMs(crew);
  }
  /** chi sta entrando segue la sua strada: finché non è dentro non spara e non pensa */
  private enterTick(now: number, dt: number) {
    for (const g of this.guards) {
      if (!g.enter) continue;
      if (now < g.enter.rope) {
        g.mode = 'cala';
        continue;
      }
      g.mode = 'entra';
      if (g.path.length) this.move(g, g.enter.run, dt);
      if (!g.path.length) g.enter = undefined;
    }
  }
  /** uno di loro si affaccia: da fuori della porta, da dietro il muro saltato, o in cima alla corda */
  private arrive(c: (typeof this.coming)[number], now: number, crew: number) {
    const { plan } = this;
    const gate = 'gate' in c.entry ? doorOf(plan, c.entry.gate) : null;
    const at = gate
      ? Assault.doorway(plan, gate, c.i, 3)
      : Assault.hole(plan, plan.breaches[(c.entry as { hole: number }).hole]!, c.i);
    const room = roomAt(plan, at.x, at.z)?.id ?? 'atrio';
    const breach = 'hole' in c.entry ? plan.breaches[c.entry.hole]! : null;
    const rope = breach?.kind === 'grata';
    // la soglia, e da che parte è dentro: si passa in mezzo, uno dietro l'altro, poi ognuno al suo posto
    const sill = gate ?? breach!;
    const r = roomOf(plan, gate ? gate.a : breach!.room);
    const [dx, dz] =
      gate?.axis === 'x'
        ? [0, Math.sign((r.z0 + r.z1) / 2 - gate.z)]
        : gate
          ? [Math.sign((r.x0 + r.x1) / 2 - gate.x), 0]
          : [Math.cos(breach!.yaw), -Math.sin(breach!.yaw)];
    const step = (n: number) => ({ x: sill.x + dx * n, z: sill.z + dz * n });
    const from = rope ? step(0) : step(-1.5);
    const g = this.guard(`${c.name}-${c.i}`, c.kind, from.x, from.z, [room]);
    g.yaw = rope ? c.i * 2.4 : yawTo(dx, dz);
    // oltre l'anta spalancata, prima di allargarsi
    g.path = rope ? [at] : [step(gate ? 1.2 : 0.7), at];
    g.enter = { rope: rope ? now + ROPE_MS : 0, run: Assault.runOf(c.kind) * 1.1 };
    g.hp *= foeHp(crew);
    g.full = g.hp;
    g.mode = rope ? 'cala' : 'entra';
    const jobs = ['avanti', 'fuoco', 'fianco'] as const;
    g.job = c.kind === 'assalto' ? 'avanti' : jobs[(c.i + this.squads) % 3]!;
    // il tempo di rimettersi in piedi
    g.nextShot = now + 900 + (rope ? ROPE_MS : 0);
    g.squad = c.name;
    g.lead = !this.guards.some((o) => o.squad === c.name && o.lead) && c.kind !== 'scudo';
    this.guards.push(g);
  }
  private gasTick(now: number, dt: number, inside: Foe[]) {
    this.gases = this.gases.filter((g) => now < g.until);
    for (const p of inside)
      if (this.gases.some((g) => now > g.from && Math.hypot(g.x - p.x, g.z - p.z) < GAS.r))
        this.hurt(p.id, GAS.dmg * dt);
  }
  /** a guerra aperta i caduti della milizia dopo un po' li portano via: se no il pavimento si riempie */
  private felledAt = new Map<string, number>();
  private clean(now: number) {
    for (const k of Object.keys(this.state.fallen)) {
      if (!k.startsWith('m')) continue;
      if (!this.felledAt.has(k)) this.felledAt.set(k, now);
    }
    // (in ordine di caduta)
    let extra = this.felledAt.size - BODIES;
    for (const [k, at] of this.felledAt) {
      if (extra-- <= 0 && now - at < BODY_MS) continue;
      delete this.state.fallen[k];
      this.felledAt.delete(k);
      this.dirty = true;
    }
  }

  /** fuori, con l'allarme: comanda la fuga (fuga.ts) */
  private chaseTick(now: number) {
    if (!this.state.loud || !this.host.street) return;
    const men = this.men();
    const out = men.filter((p) => !inBank(p.pos));
    this.escape.tick(now, out, men.length - out.length);
  }
  /** quanto è alzato il ponte adesso (0–1) */
  bridgeLift(now: number) {
    return this.state.bridge ? Math.min(1, (now - this.state.bridge) / BRIDGE_RISE_MS) : 0;
  }

  private runDrill(dt: number) {
    const s = this.state;
    const d = s.drill;
    if (!d || d.jam) return;
    const was = Math.ceil(d.left);
    d.left = Math.max(0, d.left - dt);
    this.jamLeft -= dt;
    if (d.left <= 0) {
      // il trapano resta lì davanti: per la prossima porta va smontato e portato
      s.open.push(d.door);
      delete s.drill;
      this.host.broadcast({ t: 'heistDoor', d: d.door, how: 'trapano', by: '' });
      this.dirty = true;
      return;
    }
    if (this.jamLeft <= 0) {
      d.jam = true;
      this.dirty = true;
    }
    if (Math.ceil(d.left) !== was) {
      this.dirty = true;
      // si sente: ogni tanto qualcuno viene a vedere
      if (was % 15 === 0) this.noise(this.plan.trapani[d.door], 11, true);
    }
  }

  private heal(now: number, dt: number) {
    for (const [id, m] of Object.entries(this.state.men)) {
      if (m.down) {
        if (now < m.down) continue;
        delete m.down;
        m.hp = 0;
        this.dirty = true;
        this.host.dead(id);
        continue;
      }
      if (m.hp <= 0 || m.hp >= HEIST_REGEN_TO || now - (this.hurtAt.get(id) ?? 0) < 6000) continue;
      const was = Math.floor(m.hp / 5);
      m.hp = Math.min(HEIST_REGEN_TO, m.hp + 7 * dt);
      if (Math.floor(m.hp / 5) !== was) this.dirty = true;
    }
  }
}
