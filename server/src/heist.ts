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
  WAVE_EVERY_MS,
  WAVE_FIRST_MS,
  WAVE_FIRST_QUIET_MS,
  bankLocal,
  bankPlan,
  bankRoute,
  bankSees,
  bankWorld,
  doorOf,
  drillJamEvery,
  drillSeconds,
  freshHeist,
  inBank,
  loadsOf,
  roomAt,
  roomOf,
  type BankPlan,
  type GuardKind,
  type GuardMode,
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

// Il colpo alla banca (docs/colpo-banca.md, shared/src/heist.ts). Il server muove le guardie e decide tutto quello che
// conta: chi vede chi, l'allarme, le squadre che arrivano, il trapano, la vita, l'oro. Di notte c'è solo durante la
// missione; di giorno gira la stessa banca coi clienti, e chi passa dietro gli sportelli viene accompagnato fuori.

export interface HeistHost {
  people(): { id: string; pos: Vec3; crouch: boolean; out: boolean }[];
  broadcast(msg: ServerMessage): void;
  /** fuori gioco per davvero (nessuno l'ha rialzato) */
  dead(id: string): void;
  /** la milizia per strada: arriva una volante */
  police(pos: Vec3): void;
  /** dov'è l'auto della banda: l'oro si carica lì */
  car(): Vec3;
  /** di giorno: fuori dalla banca */
  escort(id: string): void;
}

const TAU = Math.PI * 2;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** la gente guarda verso −z girata di yaw */
const yawTo = (dx: number, dz: number) => Math.atan2(-dx, -dz);

const WALK = 1.15;
const HURRY = 2.1;
const RUN = 3.3;
/** fin dove vedono le guardie, e quanto è largo quello che vedono */
const SIGHT = 10;
const SIGHT_CROUCH = 5.5;
const VIEW = Math.cos((62 * Math.PI) / 180);
/** quanto ci mettono a capire (s), e poi a chiamare (ms): in quel tempo si possono fermare */
const NOTICE_S = 0.8;
const CALL_MS = 2800;
const LOOK_MS = 5000;
const FIRE_RANGE = 16;
const AIM_MS = 900;
const MAX_FOES = 7;

interface Guard {
  k: string;
  kind: GuardKind;
  x: number;
  z: number;
  yaw: number;
  mode: GuardMode;
  hp: number;
  /** il giro: stanza corrente nella lista, la strada che sta facendo, fin quando sta fermo */
  loop: RoomId[];
  step: number;
  path: { x: number; z: number }[];
  wait: number;
  /** quanto ha capito di quello che vede (0–1), e di chi */
  notice: number;
  by: string;
  callAt: number;
  handsUntil: number;
  nextShot: number;
  aimAt: number;
  target: string;
  rethink: number;
}

export class HeistRun {
  readonly state: HeistState;
  readonly plan: BankPlan;
  private guards: Guard[] = [];
  private last = Date.now();
  private dirty = true;
  private sentAt = 0;
  private nextWave = 0;
  private waves = 0;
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
    this.state = freshHeist(prep, day);
    for (const [id, role] of Object.entries(roles)) this.state.men[id] = this.man(role);
    this.plan.guards.forEach((g, i) => {
      const r = roomOf(this.plan, g.loop[0]!);
      this.guards.push(
        this.guard(`g${i}`, g.kind, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, g.loop, 60),
      );
    });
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

  private guard(
    k: string,
    kind: GuardKind,
    x: number,
    z: number,
    loop: RoomId[],
    hp: number,
  ): Guard {
    return {
      k,
      kind,
      x,
      z,
      yaw: 0,
      mode: 'giro',
      hp,
      loop,
      step: 0,
      path: [],
      wait: 0,
      notice: 0,
      by: '',
      callAt: 0,
      handsUntil: 0,
      nextShot: 0,
      aimAt: 0,
      target: '',
      rethink: 0,
    };
  }

  /** chi entra a missione cominciata: con un ruolo libero */
  join(id: string, role: HeistRole) {
    if (this.day || this.state.men[id]) return;
    this.state.men[id] = this.man(role);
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
        return { id: p.id, x, z, crouch: p.crouch };
      });
  }
  /** tutte le porte per cui passano le guardie: hanno le chiavi, tranne quella del caveau */
  private ways() {
    return ['banco', 'sbarre', ...(this.state.open.includes('caveau') ? ['caveau'] : [])];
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
    this.nextWave = now + (s.alarmOff ? WAVE_FIRST_QUIET_MS : WAVE_FIRST_MS);
    for (const g of this.guards) {
      g.mode = 'corre';
      g.path = [];
      g.rethink = 0;
      g.nextShot = now + 1200;
    }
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
        if (s.open.includes('caveau') || !this.near(pos, this.plan.trapano, 2.8)) return;
        if (s.drill) {
          if (!s.drill.jam) return;
          s.drill.jam = false;
        } else {
          const total = drillSeconds(m.role);
          s.drill = { left: total, total, jam: false };
        }
        this.jamLeft = drillJamEvery(m.role) * (0.7 + Math.random() * 0.6);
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
      case 'samovar':
        if (s.samovar !== 'teca' || !s.glass || !this.near(pos, this.plan.teca, 2.6)) return;
        s.samovar = 'preso';
        m.samovar = true;
        break;
      case 'load':
        if (!m.bag && !m.samovar) return;
        {
          const c = this.host.car();
          if (Math.hypot(pos[0] - c[0], pos[2] - c[2]) > 6 || inBank(pos)) return;
        }
        s.car += m.bag;
        m.bag = 0;
        if (m.samovar) {
          m.samovar = undefined;
          s.samovar = 'auto';
        }
        break;
      case 'drop': {
        const d = s.drops[act.i];
        if (!d || Math.hypot(pos[0] - d.pos[0], pos[2] - d.pos[2]) > 2.8) return;
        const n = Math.min(d.n, loadsOf(m.role) - m.bag);
        if (n <= 0 && !d.samovar) return;
        m.bag += Math.max(0, n);
        d.n -= Math.max(0, n);
        if (d.samovar) {
          d.samovar = undefined;
          m.samovar = true;
          s.samovar = 'preso';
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
        const g = this.guards.find((q) => q.k === act.k);
        if (!g || !this.near(pos, g, 2.2)) return;
        // da dietro, o con le mani in alto; una guardia che ti guarda no
        const [x, , z] = bankLocal(pos);
        const facing = Math.cos(wrap(yawTo(x - g.x, z - g.z) - g.yaw));
        if (g.mode !== 'mani' && (s.loud || facing > 0.35)) return;
        this.fell(g);
        if (g.kind === 'vecchio') s.keys = true;
        break;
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
        if (!g || s.loud || g.kind === 'milite') return;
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
    if (!['strada', 'retro', 'banco', 'sbarre', 'caveau'].includes(d) || s.open.includes(d)) return;
    const door = doorOf(this.plan, d as 'banco');
    const gate = d === 'strada' || d === 'retro' ? BANK_OUT[d] : null;
    const outside = gate && !inBank(pos) && Math.hypot(pos[0] - gate.x, pos[2] - gate.z) < 4;
    if (!outside && !this.near(pos, d === 'caveau' ? this.plan.tastierino : door, 3)) return;
    if (d === 'caveau') {
      if (how !== 'codice' || !s.code || s.loud) return;
    } else {
      if (how === 'codice' || (how === 'chiave' && !s.keys)) return;
      if (how === 'forza') this.noise(door, m.role === 'forte' ? 9 : 13);
    }
    s.open.push(d);
    this.host.broadcast({ t: 'heistDoor', d, how, by: id });
    this.dirty = true;
  }

  /** un rumore dentro la banca: la guardia più vicina va a vedere */
  private noise(at: { x: number; z: number }, reach: number) {
    if (this.state.loud) return;
    const near = this.guards
      .filter((g) => g.mode === 'giro' || g.mode === 'fermo')
      .map((g) => ({ g, d: Math.hypot(g.x - at.x, g.z - at.z) }))
      .filter((q) => q.d < reach)
      .sort((a, b) => a.d - b.d)[0]?.g;
    if (!near) return;
    near.path = bankRoute(this.plan, this.ways(), near, this.clear(at)) ?? [];
    near.mode = 'controlla';
    near.wait = 0;
  }
  /** un punto dove si può stare in piedi vicino a un punto qualsiasi (dentro la stanza, lontano dai muri) */
  private clear(p: { x: number; z: number }) {
    const r = roomAt(this.plan, p.x, p.z);
    if (!r) return p;
    const c = (v: number, a: number, b: number) => Math.max(a + 0.7, Math.min(b - 0.7, v));
    return { x: c(p.x, r.x0, r.x1), z: c(p.z, r.z0, r.z1) };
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
      good.push(h);
      // chi non se l'aspetta va giù con un colpo solo
      g.hp -= !s.loud ? 200 : auto ? 26 : 36;
      if (g.hp <= 0) this.fell(g);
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
    if (!m.bag && !m.samovar) return;
    const p = this.host.people().find((q) => q.id === id);
    if (!p) return;
    this.state.drops.push({ pos: [...p.pos], n: m.bag, samovar: m.samovar });
    if (m.samovar) this.state.samovar = 'terra';
    m.bag = 0;
    m.samovar = undefined;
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
    const under = this.host.car()[1] < -1.5 && (s.car > 0 || s.samovar === 'auto');
    this.sunkFor = under ? this.sunkFor + dt : 0;
    if (this.sunkFor < 3) return;
    const samovar = s.samovar === 'auto' || undefined;
    s.drops.push({ pos: [...SUNK_LOOT], n: s.car, samovar });
    if (samovar) s.samovar = 'terra';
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
    if (inside.length || s.loud) for (const g of [...this.guards]) this.think(g, inside, now, dt);
    if (!this.day) {
      this.sinkTick(dt);
      this.runDrill(dt);
      this.heal(now, dt);
      this.waveTick(now, inside.length);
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

  private think(
    g: Guard,
    people: { id: string; x: number; z: number; crouch: boolean }[],
    now: number,
    dt: number,
  ) {
    if (this.state.loud) return this.fight(g, people, now, dt);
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
      const v = this.sees(g, p, p.crouch ? 0.95 : 1.5, p.crouch ? SIGHT_CROUCH : SIGHT);
      if (v > best) {
        best = v;
        who = p;
      }
    }
    // un compagno a terra: lo capisce subito
    if (!this.day)
      for (const [k, f] of Object.entries(this.state.fallen)) {
        if (f.sack || this.seenBodies.has(k)) continue;
        const [x, , z] = bankLocal(f.at);
        if (this.sees(g, { x, z }, 0.4, 7) <= 0) continue;
        this.seenBodies.add(k);
        g.mode = 'chiama';
        g.callAt = now + CALL_MS;
        g.path = [];
        this.state.why = 'corpo';
        return;
      }
    if (who) {
      g.notice = Math.min(1, g.notice + (dt / NOTICE_S) * best);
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
      if (g.notice > 0.05) return;
      g.mode = 'giro';
    }
    if (g.mode === 'controlla') {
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
    for (let i = 0; i < 12; i++) {
      const x = r.x0 + 1 + Math.random() * Math.max(0.1, r.x1 - r.x0 - 2);
      const z = r.z0 + 1 + Math.random() * Math.max(0.1, r.z1 - r.z0 - 2);
      if (
        !this.plan.covers.some(
          (c) => Math.abs(x - c.x) < c.hx + 0.45 && Math.abs(z - c.z) < c.hz + 0.45,
        )
      )
        return { x, z };
    }
    return { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 };
  }

  /** quanto lo vede: 0 niente, 1 in faccia */
  private sees(g: Guard, p: { x: number; z: number }, headY: number, range: number) {
    const dx = p.x - g.x,
      dz = p.z - g.z;
    const d = Math.hypot(dx, dz);
    if (d > range) return 0;
    const c = Math.cos(wrap(yawTo(dx, dz) - g.yaw));
    if (c < VIEW && d > 1.1) return 0;
    if (!bankSees(this.plan, this.seeThrough(), g, p, headY)) return 0;
    return Math.min(1.6, 0.5 + (1 - d / range) * 1.4);
  }

  /** a guerra aperta: verso il più vicino, e quando lo vede si ferma e spara */
  private fight(
    g: Guard,
    people: { id: string; x: number; z: number; crouch: boolean }[],
    now: number,
    dt: number,
  ) {
    let near: (typeof people)[number] | null = null,
      dist = Infinity;
    for (const p of people) {
      const d = Math.hypot(p.x - g.x, p.z - g.z);
      const clear =
        d < FIRE_RANGE && bankSees(this.plan, this.seeThrough(), g, p, p.crouch ? 0.95 : 1.5);
      const score = d + (clear ? 0 : 30);
      if (score < dist) {
        dist = score;
        near = p;
      }
    }
    if (!near) {
      g.mode = 'fermo';
      return;
    }
    if (dist < 30) {
      // lo vede: si ferma (non troppo lontano) e prende la mira
      g.yaw += wrap(yawTo(near.x - g.x, near.z - g.z) - g.yaw) * Math.min(1, dt * 7);
      if (dist > 9 && g.path.length) this.move(g, HURRY, dt);
      if (g.target !== near.id) {
        g.target = near.id;
        g.aimAt = now;
      }
      g.mode = 'spara';
      if (now < g.nextShot || now - g.aimAt < AIM_MS) return;
      const soldier = g.kind === 'milite' || g.kind === 'capo';
      g.nextShot = now + (soldier ? 700 : 1000) + Math.random() * 700;
      const p = Math.max(0.15, 0.72 - dist * 0.035 - (near.crouch ? 0.18 : 0));
      const hit = Math.random() < p;
      this.host.broadcast({ t: 'heistShot', k: g.k, target: near.id, hit });
      if (hit) this.hurt(near.id, (soldier ? 13 : 10) + Math.floor(Math.random() * 5));
      return;
    }
    g.mode = 'corre';
    if (now >= g.rethink || !g.path.length) {
      g.rethink = now + 900 + Math.random() * 500;
      // ognuno un po' da una parte, così non stanno in fila uno sull'altro
      const a = Math.random() * TAU;
      g.path =
        bankRoute(
          this.plan,
          this.ways(),
          g,
          this.clear({ x: near.x + Math.cos(a) * 2, z: near.z + Math.sin(a) * 2 }),
        ) ??
        bankRoute(this.plan, this.ways(), g, this.clear(near)) ??
        [];
    }
    this.move(g, RUN, dt);
  }

  private waveTick(now: number, inside: number) {
    const s = this.state;
    if (!s.loud || !inside || now < this.nextWave) return;
    this.nextWave = now + WAVE_EVERY_MS;
    const n = Math.min(2 + Math.ceil(this.waves / 2), MAX_FOES - this.guards.length);
    const gate = this.waves % 3 === 2 ? 'retro' : 'strada';
    const d = doorOf(this.plan, gate);
    const r = roomOf(this.plan, d.a);
    const cx = (r.x0 + r.x1) / 2,
      cz = (r.z0 + r.z1) / 2;
    for (let i = 0; i < n; i++) {
      const side = (i - (n - 1) / 2) * 0.9;
      const at =
        d.axis === 'x'
          ? { x: d.x + side, z: d.z + Math.sign(cz - d.z) * 1 }
          : { x: d.x + Math.sign(cx - d.x) * 1, z: d.z + side };
      const g = this.guard(`m${this.waves}-${i}`, 'milite', at.x, at.z, [d.a], 80);
      g.mode = 'corre';
      g.nextShot = now + 1500;
      this.guards.push(g);
    }
    if (n > 0) {
      this.waves++;
      this.host.broadcast({ t: 'heistWave', n: this.waves, gate });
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
    if (!d || d.jam || s.open.includes('caveau')) return;
    const was = Math.ceil(d.left);
    d.left = Math.max(0, d.left - dt);
    this.jamLeft -= dt;
    if (d.left <= 0) {
      s.open.push('caveau');
      delete s.drill;
      this.host.broadcast({ t: 'heistDoor', d: 'caveau', how: 'trapano', by: '' });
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
      if (was % 15 === 0) this.noise(this.plan.trapano, 12);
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
