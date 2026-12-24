import {
  BANK_OUT,
  BRIDGE_RISE_MS,
  HEIST_DOWN_MS,
  HEIST_HP,
  HEIST_HP_ARMATO,
  HEIST_PHOTOS,
  HEIST_REGEN_TO,
  NAVI_SHORE_X,
  PUBLIC_ROOMS,
  SACKS_EACH,
  SUNK_LOOT,
  SILENT_SHOTS,
  WAVE_MAX_MS,
  WAVE_REST_MS,
  GAS,
  STEP_RUN,
  STEP_WALK,
  WHISTLE,
  DRILL_DOORS,
  foesMax,
  pileLoads,
  waveSize,
  foeDmg,
  foeHp,
  squadMs,
  WAVE_FIRST_MS,
  WAVE_FIRST_QUIET_MS,
  bankLocal,
  bankPlan,
  bankClear,
  bankRoute,
  bankSees,
  bankWorld,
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
  type HeistMan,
  type HeistPhoto,
  type HeistPrep,
  type HeistRole,
  type HeistState,
  type HeistWhy,
  type RoomId,
  type ServerMessage,
  type ShotHit,
  type Vec3,
} from '@game/shared';
import { Assault, HP, wrap, yawTo, type Foe, type Guard } from './assalto.js';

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
  /** l'auto è nel lago col samovar dentro: a riva anche lui */
  sunk(): void;
}

const WALK = 1.15;
const HURRY = 2.1;
/** fin dove vedono le guardie, e quanto è largo quello che vedono */
const SIGHT = 10;
const SIGHT_CROUCH = 5.5;
const VIEW = Math.cos((62 * Math.PI) / 180);
/** quanto ci mettono a capire (s), e poi a chiamare (ms): in quel tempo si possono fermare */
const NOTICE_S = 1.05;
/** il giovane si accorge prima, il vecchio dopo */
const EYES: Partial<Record<GuardKind, number>> = { giovane: 1.2, vecchio: 0.7 };
/** con la torcia accesa si è visti da più lontano; il cono dove vedono bene (fuori, metà) */
const TORCH = 1.5;
const SHARP = Math.cos((34 * Math.PI) / 180);
/** dopo uno spavento restano sul chi vive (ms) */
const ALERT_MS = 40000;
const CALL_MS = 2800;
const LOOK_MS = 5000;

export class HeistRun {
  readonly state: HeistState;
  readonly plan: BankPlan;
  private guards: Guard[] = [];
  private last = Date.now();
  private dirty = true;
  private sentAt = 0;
  /** chi della squadra deve ancora entrare, e quando passa il prossimo gruppetto */
  private queue: GuardKind[] = [];
  private nextSquad = 0;
  private squads = 0;
  private gases: { x: number; z: number; from: number; until: number }[] = [];
  private readonly assault: Assault;
  private hurtAt = new Map<string, number>();
  private jamLeft = 0;
  private policeAt = 0;
  private policeCalls = 0;
  private seenBodies = new Set<string>();

  constructor(
    private readonly host: HeistHost,
    readonly prep: HeistPrep,
    roles: Record<string, HeistRole>,
    /** di giorno si entra da clienti */
    readonly day: boolean,
  ) {
    this.plan = bankPlan(prep.seed);
    this.state = freshHeist(prep, day, Object.keys(roles).length || 1);
    this.assault = new Assault({
      plan: this.plan,
      open: () => this.state.open,
      ways: () => this.ways(),
      shoot: (g, target, hit, dmg) => {
        this.host.broadcast({ t: 'heistShot', k: g.k, target, hit });
        if (hit) this.hurt(target, dmg * foeDmg(this.standing));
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
      const r = roomOf(this.plan, g.loop[0]!);
      this.guards.push(this.guard(`g${i}`, g.kind, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, g.loop));
    });
  }

  /** in cantiere hanno preso quello arrugginito */
  private get oldDrill() {
    return !!this.prep.how?.includes('vecchio');
  }

  private man(role: HeistRole): HeistMan {
    return {
      role,
      hp: role === 'armato' ? HEIST_HP_ARMATO : HEIST_HP,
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
      handsUntil: 0,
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
    return ['banco', ...DRILL_DOORS.filter((d) => this.state.open.includes(d))];
  }
  /** porte attraverso cui si vede */
  private seeThrough() {
    return this.state.open;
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
    // la serratura elettrica del caveau si blocca; le guardie aprono le loro porte
    if (!s.open.includes('banco')) s.open.push('banco');
    s.wave.next = now + (s.alarmOff ? WAVE_FIRST_QUIET_MS : WAVE_FIRST_MS);
    this.guards.forEach((g, i) => {
      g.hp *= foeHp(this.standing);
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
        // il biglietto; o l'Hacker (e gli altri, molto più piano) dal tastierino
        if (!this.near(pos, this.plan.nota, 2.4) && !this.near(pos, this.plan.tastierino, 2.4))
          return;
        s.code = true;
        break;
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
        if (!m.bag || !this.atTrunk(pos)) return;
        s.car += m.bag;
        m.bag = 0;
        break;
      case 'drop': {
        const d = s.drops[act.i];
        if (!d || Math.hypot(pos[0] - d.pos[0], pos[2] - d.pos[2]) > 2.8) return;
        const n = Math.max(0, Math.min(d.n, loadsOf(m.role) - m.bag));
        if (!n && !d.tool) return;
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
        if (g.kind === 'vecchio') s.keys = true;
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
        f.sack = true;
        m.sacks--;
        break;
      }
      case 'aim': {
        const g = this.guards.find((q) => q.k === act.k);
        if (!g || s.loud || g.kind === 'milite' || g.kind === 'assalto') return;
        const [x, , z] = bankLocal(pos);
        if (Math.hypot(x - g.x, z - g.z) > 9) return;
        g.handsUntil = now + 900;
        g.by = id;
        return;
      }
      case 'cam':
        if (s.camsOff || s.alarmOff || s.camsBroken.includes(act.i)) return;
        if (!this.plan.telecamere[act.i] || !inBank(pos)) return;
        return this.alarm('telecamera');
      case 'break':
        return this.breakCam(act.i);
      case 'bridge':
        if (!s.bridge) return;
        s.bridge = 0;
        this.policeCalls = Math.max(this.policeCalls, 3);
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
    return m.role === 'armato' ? HEIST_HP_ARMATO : HEIST_HP;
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
    if (!['strada', 'retro', 'banco', 'caveau'].includes(d) || s.open.includes(d)) return;
    const door = doorOf(this.plan, d as 'banco');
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
      if (how === 'codice' || (how === 'chiave' && !s.keys)) return;
      if (how === 'forza') this.noise(door, m.role === 'forte' ? 9 : 13);
    }
    s.open.push(d);
    this.host.broadcast({ t: 'heistDoor', d, how, by: id });
    this.dirty = true;
  }

  private whistled = new Map<string, number>();
  /** la si prende da dietro, o con le mani in alto; una guardia che ti guarda no */
  private grabbable(k: string, pos: Vec3) {
    const g = this.guards.find((q) => q.k === k);
    if (!g || !this.near(pos, g, 2.2)) return null;
    const [x, , z] = bankLocal(pos);
    const facing = Math.cos(wrap(yawTo(x - g.x, z - g.z) - g.yaw));
    const free = g.mode === 'mani' || g.mode === 'preso';
    return !free && (this.state.loud || facing > 0.35) ? null : g;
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
    this.state.fallen[g.k] = { at: w, yaw: g.yaw };
    this.dirty = true;
  }

  /** uno sparo di chi gioca. Restituisce chi è stato preso davvero */
  shot(id: string, from: Vec3, hits: ShotHit[], auto: boolean, wantQuiet: boolean) {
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
      if (!quiet) this.alarm('sparo');
      else this.noise({ x, z }, 6);
    }
    const good: ShotHit[] = [];
    for (const h of hits.slice(0, 1)) {
      if (h?.who !== 'banca') continue;
      const g = this.guards.find((q) => q.k === h.k);
      if (!g) continue;
      const head = h.head === true;
      good.push(head ? { who: 'banca', k: g.k, head } : { who: 'banca', k: g.k });
      // chi non se l'aspetta va giù con un colpo solo; in testa fa molto più male, ma l'elmetto dell'assalto para
      const body = auto ? 26 : 36;
      g.hp -= !s.loud ? 200 : head ? body * (g.kind === 'assalto' ? 1.5 : 2.5) : body;
      if (g.hp <= 0) this.fell(g);
      else this.assault.hurt(g, Date.now());
    }
    return { good, quiet };
  }
  private breakCam(i: number) {
    const s = this.state;
    if (!this.plan.telecamere[i] || s.camsBroken.includes(i) || this.day) return;
    s.camsBroken.push(i);
    this.dirty = true;
  }

  private photo(id: string, pos: Vec3, what: HeistPhoto) {
    const s = this.state;
    if (!HEIST_PHOTOS.includes(what) || s.photos.includes(what) || !inBank(pos)) return;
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
    if (!m.bag && !m.tool) return;
    const p = this.host.people().find((q) => q.id === id);
    if (!p) return;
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
    if (inside.length && !s.inside) {
      s.inside = true;
      this.dirty = true;
    }
    // la banca vuota non si muove (di giorno quasi sempre)
    if (s.loud) this.assault.tick(this.guards, inside, now, dt);
    else if (inside.length) {
      if (!this.day) this.footsteps(inside, now);
      for (const g of [...this.guards]) this.think(g, inside, now, dt);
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
      g.yaw += wrap(yawTo(dx, dz) - g.yaw) * Math.min(1, dt * 8);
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
    // con l'arma puntata addosso: mani in alto, e non chiama
    if (now < g.handsUntil) {
      g.mode = 'mani';
      g.callAt = 0;
      const p = people.find((q) => q.id === g.by);
      if (p) g.yaw += wrap(yawTo(p.x - g.x, p.z - g.z) - g.yaw) * Math.min(1, dt * 6);
      return;
    }
    if (g.mode === 'mani') {
      // non è più tenuto a bada: corre a chiamare
      g.mode = 'chiama';
      g.callAt = now + CALL_MS;
    }
    if (g.mode === 'chiama') {
      if (now >= g.callAt) this.alarm('guardia');
      return;
    }
    // chi vede: di giorno solo chi è dove non deve
    let best = 0,
      who: (typeof people)[number] | null = null;
    for (const p of people) {
      const room = roomAt(this.plan, p.x, p.z)?.id;
      if (this.day && (!room || PUBLIC_ROOMS.includes(room))) continue;
      const lit = p.torch && !this.day ? TORCH : 0;
      const v = this.sees(g, p, p.crouch ? 0.95 : 1.5, (p.crouch ? SIGHT_CROUCH : SIGHT) + lit);
      if (v > best) {
        best = v;
        who = p;
      }
    }
    // un compagno a terra: corre a vedere, e solo quando è lì chiama. Intanto lo si può fermare
    if (!this.day && !g.body)
      for (const [k, f] of Object.entries(this.state.fallen)) {
        if (f.sack || this.seenBodies.has(k)) continue;
        const [x, , z] = bankLocal(f.at);
        if (this.sees(g, { x, z }, 0.4, 7) <= 0) continue;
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
        g.notice + (dt / NOTICE_S) * best * (EYES[g.kind] ?? 1) * (now < g.alert ? 1.3 : 1),
      );
      g.seen = { x: who.x, z: who.z };
      g.by = who.id;
      g.yaw += wrap(yawTo(who.x - g.x, who.z - g.z) - g.yaw) * Math.min(1, dt * 5);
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
          g.yaw += wrap(yawTo(g.seen.x - g.x, g.seen.z - g.z) - g.yaw) * Math.min(1, dt * 5);
        return;
      }
      if (g.body) {
        const f = this.state.fallen[g.body];
        const [x, , z] = f ? bankLocal(f.at) : [g.x, 0, g.z];
        if (!f || f.sack) g.body = '';
        else if (Math.hypot(x - g.x, z - g.z) < 1.8 || !g.path.length) {
          this.seenBodies.add(g.body);
          this.state.why = 'corpo';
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
      g.yaw = wrap(g.yaw + Math.sin(now / 700) * dt * 1.6);
      if (now < g.wait) return;
      g.wait = 0;
      g.mode = 'giro';
      return;
    }
    if (now < g.wait) {
      g.mode = 'fermo';
      g.yaw = wrap(g.yaw + Math.sin(now / 900 + g.x) * dt * 0.7);
      return;
    }
    g.mode = 'giro';
    if (g.path.length) {
      if (this.move(g, WALK, dt)) g.wait = now + 1500 + Math.random() * 2500;
      return;
    }
    g.step = (g.step + 1) % g.loop.length;
    const r = roomOf(this.plan, g.loop[g.step]!);
    const at = this.freeSpot(r.id);
    g.path = bankRoute(this.plan, this.ways(), g, at) ?? [];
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
    const c = Math.cos(wrap(yawTo(dx, dz) - g.yaw));
    // alle spalle non vede niente: i passi li sente, chi è accovacciato no
    if (c < VIEW) return 0;
    if (!bankSees(this.plan, this.seeThrough(), g, p, headY)) return 0;
    return Math.min(1.6, 0.4 + (1 - d / range) * 1.5) * (c < SHARP && d > 2 ? 0.5 : 1);
  }

  /** le ondate: una squadra alla volta, a gruppetti, da tutte e due le porte; sempre più dure */
  private waveTick(now: number, inside: Foe[]) {
    const s = this.state;
    if (!s.loud) return;
    const crew = this.standing;
    const w = s.wave;
    const police = this.guards.filter((g) => g.kind === 'milite' || g.kind === 'assalto').length;
    const left = police + this.queue.length;
    if (left !== w.left) {
      w.left = left;
      this.dirty = true;
    }
    // finita questa: un respiro, poi la prossima
    if (w.n && left <= 1 && w.next > now + WAVE_REST_MS) {
      w.next = now + WAVE_REST_MS;
      this.dirty = true;
    }
    if (inside.length && now >= w.next && !this.queue.length) {
      const n = waveSize(w.n, crew);
      // dalla terza arrivano quelli col giubbotto pesante: uno, poi sempre di più; in tre o più, dalla seconda
      const heavy = Math.min(Math.floor(n / 2), Math.max(0, w.n - 1 + Math.floor((crew - 1) / 2)));
      this.queue = Array.from({ length: n }, (_, i) =>
        i % 2 && i < heavy * 2 ? 'assalto' : 'milite',
      );
      w.n++;
      w.next = now + WAVE_MAX_MS;
      this.assault.gasOn = w.n >= 2;
      this.nextSquad = now;
      this.squads = 0;
      this.dirty = true;
    }
    if (!this.queue.length || now < this.nextSquad || !inside.length) return;
    const n = Math.min(3, this.queue.length, foesMax(crew) - this.guards.length);
    if (n <= 0) return;
    this.nextSquad = now + squadMs(crew);
    // un gruppo di qua e uno di là; la seconda ondata comincia dal retro
    const gate = (this.squads + w.n) % 2 ? 'strada' : 'retro';
    const d = doorOf(this.plan, gate);
    const jobs = ['avanti', 'fuoco', 'fianco'] as const;
    this.queue.splice(0, n).forEach((kind, i) => {
      const at = Assault.doorway(this.plan, d, i, n);
      const g = this.guard(`m${w.n}-${this.squads}-${i}`, kind, at.x, at.z, [d.a]);
      g.hp *= foeHp(crew);
      g.mode = 'corre';
      g.job = kind === 'assalto' ? 'avanti' : jobs[(i + this.squads) % 3]!;
      g.nextShot = now + 900;
      this.guards.push(g);
    });
    this.squads++;
    this.host.broadcast({ t: 'heistWave', n: w.n, gate, first: this.squads === 1 });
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
      else if (now - this.felledAt.get(k)! > 35000) {
        delete this.state.fallen[k];
        this.felledAt.delete(k);
        this.dirty = true;
      }
    }
  }

  /** il guardiano ha già alzato il ponte: chi lo riabbassa non se lo vede rialzare */
  private raised = false;
  /** fuori, con l'allarme: la milizia per strada, e il ponte che si alza quando ci si avvicina */
  private chaseTick(now: number) {
    const s = this.state;
    if (!s.loud) return;
    const out = this.men().filter((p) => !inBank(p.pos));
    // chi è già passato di qua non lo inseguono più da Navi
    const runner = out
      .filter((p) => p.pos[0] > NAVI_SHORE_X)
      .sort((a, b) => a.pos[0] - b.pos[0])[0];
    if (!runner) return;
    const far = Math.hypot(runner.pos[0] - BANK_OUT.strada.x, runner.pos[2] - BANK_OUT.strada.z);
    if (this.policeCalls < 3 && now > this.policeAt && (s.car > 0 || far > 25)) {
      this.policeAt = now + 22000;
      this.policeCalls++;
      this.host.police(runner.pos);
    }
    if (!this.raised && far > 60) {
      // il guardiano ha avuto l'ordine: una volta sola
      this.raised = true;
      s.bridge = now;
      this.policeCalls = Math.max(this.policeCalls, 1);
      this.dirty = true;
    }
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
      if (was % 15 === 0) this.noise(this.plan.trapani[d.door], 12);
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
