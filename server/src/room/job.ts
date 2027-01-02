import {
  type HeistMate,
  type HeistRole,
  type HeistPrep,
  freshPrep,
  soleNoise,
  gearOf,
  SAMOVAR_ITEM,
  SUNK_LOOT,
  inDoorway,
  type HeistAct,
  HEIST_ROLES,
  type HeistSetup,
  type SetupWay,
  HEIST_PHOTOS,
  TURNER,
  GUN_WORK,
  gunWork,
  turnerBusy,
  workReady,
  TURNER_PRICE,
  itemKindOf,
  rankOf,
  BRIDGE_RANK,
  T,
  L,
  heistNeeds,
  heistPay,
  CAR_SINK,
  carKind,
  HEIST_MOTO,
  MOTO_HOME,
  heistCarHome,
  inBase,
  LOAD_VALUE,
  SAMOVAR_VALUE,
  BAIL,
  RADIO_LOUD,
  RADIO_NAMES,
  type ChasePhase,
  type Vec3,
} from '@game/shared';
import { fitSeats } from '../garage.js';
import { HeistJobs } from '../jobs.js';
import { HeistRun } from '../heist.js';
import { saveGangs } from '../gangs.js';
import { send, lower } from './kit.js';
import { env } from '../env.js';
import type { Room } from '../room.js';

/** Il colpo in banca: preparazione, ruoli, partenza, com’è andata. */
export class BankJob {
  constructor(private readonly room: Room) {}

  roles: Record<string, HeistRole> = {};
  /** il furgone delle armi e l'auto della fuga da rubare stanotte (jobs.ts) */
  setups: HeistJobs | null = null;
  setupsAt = 0;
  /** da quando sono tutti in garage col bottino */
  private homeSince = 0;

  /** quello che la banda ha preparato (la banca c'è sempre, anche prima di sbloccare il colpo) */
  get prep(): HeistPrep {
    return (this.room.gang.heist ??= freshPrep(1 + Math.floor(Math.random() * 1e6)));
  }
  private newRun(day: boolean) {
    return new HeistRun(
      {
        people: () =>
          [...this.room.clients.values()].map((c) => ({
            id: c.state.id,
            pos: c.state.pos,
            crouch: !!c.state.crouch,
            torch: !!c.state.torch,
            hush: soleNoise(gearOf(this.room.gang, c.state.id).suole),
            out: !!c.away || c.state.arrested || !!c.state.hidden,
          })),
        broadcast: (msg) => {
          if (msg.t === 'heistPhoto') {
            saveGangs();
            this.room.broadcastLobby();
          }
          this.room.broadcast(msg);
        },
        dead: (id) => this.room.takeOut(id, 'banca', true),
        police: (pos) => this.room.alarm.police(pos),
        car: () => this.room.car.pos,
        escort: (id) => this.room.broadcast({ t: 'heistOut', id }),
        trunk: () => this.room.car.trunk,
        moto: () => this.room.bikes.sidecar,
        sunk: () => this.room.loot.set(SAMOVAR_ITEM, { at: 'world', pos: [...SUNK_LOOT] }, ''),
        street: {
          npcs: () => this.room.npcs,
          car: () => this.room.car,
          moto: () => (this.room.heist?.state.moto === undefined ? null : this.room.bikes.sidecar),
          unseat: () => {
            for (const id of this.room.car.seats) if (id) this.room.driving.unseat(id);
          },
          swap: (pos, rot) =>
            Object.assign(this.room.car, { pos, rot, vel: [0, 0, 0], throttle: 0, trunk: false }),
          samovar: (pos) => this.room.loot.set(SAMOVAR_ITEM, { at: 'world', pos }, ''),
          shutter: (open) => {
            // mai addosso a chi ci sta sotto
            const under =
              inDoorway(this.room.car.pos, 2.1) ||
              [...this.room.clients.values()].some((c) => inDoorway(c.state.pos, 0.5));
            if (open || !under) this.room.garage.state.open = open;
          },
        },
      },
      this.prep,
      day ? {} : this.roles,
      day,
    );
  }
  openBank() {
    this.room.heist = this.newRun(true);
  }

  act(userId: string, act: HeistAct) {
    const c = this.room.clients.get(userId);
    if (!c || !act || typeof act !== 'object') return;
    if (act.a === 'role') {
      if (this.room.phase !== 'lobby') return;
      if (act.role === null) delete this.roles[userId];
      else {
        if (!HEIST_ROLES.includes(act.role)) return;
        if (Object.entries(this.roles).some(([id, r]) => r === act.role && id !== userId)) return;
        this.roles[userId] = act.role;
      }
      return this.room.broadcastLobby();
    }
    if (act.a === 'start') return this.start(userId);
    if (act.a === 'order') {
      // finché il tornitore ci lavora non si cambia idea; quello che si ha già resta sulle armi fino al ritiro dell'altro
      const p = this.prep;
      if (this.room.phase !== 'lobby' || !GUN_WORK.includes(act.what)) return;
      if (rankOf(this.room.gang) < BRIDGE_RANK || turnerBusy(p) || gunWork(p) === act.what) return;
      p.order = act.what;
      delete p.parts;
      saveGangs();
      return this.room.broadcastLobby();
    }
    if (act.a === 'parts' || act.a === 'pickup' || act.a === 'pay') return this.turner(userId, act);
    this.room.heist?.act(userId, c.state.pos, act);
  }

  /** un setup è fatto: si salva subito, e lo sanno tutti */
  setupDone(what: HeistSetup, by: string, way?: SetupWay) {
    if (this.prep.done.includes(what)) return;
    if (way) (this.prep.how ??= []).push(way);
    // le piante del municipio dicono tutto quello che si poteva fotografare
    if (what === 'recon') this.prep.photos = [...HEIST_PHOTOS];
    // silenziatori o mirini: sulle armi ci sta un lavoro solo
    if (GUN_WORK.some((w) => w === what))
      this.prep.done = this.prep.done.filter((s) => !GUN_WORK.some((w) => w === s));
    this.prep.done.push(what);
    saveGangs();
    this.room.broadcast({ t: 'heistSetup', what, by });
    this.room.broadcastLobby();
  }

  /** il tornitore di Navi: un termosifone oggi, i silenziatori un'altra notte */
  private turner(
    userId: string,
    act: { a: 'parts'; item: string } | { a: 'pickup' } | { a: 'pay' },
  ) {
    const c = this.room.clients.get(userId);
    if (!c || this.room.phase !== 'night' || this.room.heist || c.state.arrested || c.state.down)
      return;
    const [x, z] = TURNER.pos;
    if (Math.hypot(c.state.pos[0] - x, c.state.pos[2] - z) > 5) return;
    const p = this.prep;
    const work = gunWork(p);
    if (act.a === 'pickup') {
      if (workReady(p, this.room.gang.nights)) this.setupDone(work, userId);
      return;
    }
    if (p.done.includes(work) || turnerBusy(p)) return;
    if (act.a === 'pay') {
      if (this.room.gang.money < TURNER_PRICE) return;
      this.room.gang.money -= TURNER_PRICE;
      return this.setupDone(work, userId);
    }
    const s = this.room.world.items[act.item];
    if (s?.at !== 'held' || s.by !== userId) return;
    if (itemKindOf(this.room.world.lootSeed, act.item) !== 'termosifone') return;
    p.parts = this.room.gang.nights;
    saveGangs();
    this.room.loot.set(act.item, { at: 'stash' }, userId);
    this.room.broadcast({ t: 'heistSetup', what: 'pezzi', by: userId });
    this.room.broadcastLobby();
  }

  newSetups() {
    if (rankOf(this.room.gang) < BRIDGE_RANK) return null;
    return new HeistJobs(
      {
        people: () =>
          [...this.room.clients.values()].map((c) => ({
            id: c.state.id,
            pos: c.state.pos,
            out: !!c.away || c.state.arrested,
          })),
        blocks: () => [this.room.car.pos, this.room.bikes.moped.pos],
        done: (what, by) => {
          if (what === 'moto') this.room.bikes.emptyTub(what);
          this.setupDone(what, by);
        },
        police: (pos) => this.room.alarm.police(pos),
        cutter: (id) => gearOf(this.room.gang, id).equip.includes('pinze'),
        wail: (by) => {
          this.room.alarm.add(30, this.room.clients.get(by)?.state.pos);
          this.room.alarm.blame(by, 'antifurto', 30);
        },
      },
      this.room.world.lootSeed,
      this.prep,
    );
  }

  start(userId: string) {
    if (userId !== this.room.hostId || this.room.phase !== 'lobby') return;
    if (this.room.waitsForOwner(userId)) return;
    const c = this.room.clients.get(userId)!;
    const no = (it: string, en: string, es: string) =>
      send(c.ws, { t: 'error', message: T(() => L(it, en, es)) });
    if (rankOf(this.room.gang) < BRIDGE_RANK)
      return no(
        'Il colpo non è ancora sbloccato',
        'The heist isn’t unlocked yet',
        'El golpe aún no está desbloqueado',
      );
    const missing = heistNeeds(this.room.clients.size).filter((s) => !this.prep.done.includes(s));
    if (missing.length === 1 && missing[0] === 'moto')
      return no(
        'In cinque in auto non ci state: prima rubate la moto col sidecar',
        'Five won’t fit in the car: steal the sidecar motorbike first',
        'Cinco no cabéis en el coche: antes robad la moto con sidecar',
      );
    if (missing.length)
      return no(
        'Mancano dei setup: guardate la lavagna del colpo',
        'Some setups are missing: check the heist board',
        'Faltan preparativos: mirad la pizarra del golpe',
      );
    const all = [...this.room.clients.values()];
    if (!all.every((o) => this.roles[o.state.id]))
      return no(
        'Tutti devono scegliere un ruolo per il colpo',
        'Everyone has to pick a heist role',
        'Todos tienen que elegir un papel para el golpe',
      );
    // nel resto del gioco ognuno ha il suo ruolo di sempre: chi non l'ha scelto ne prende uno libero
    for (const o of all) o.state.role ??= this.room.freeRole();
    if (!this.room.quota.leave()) return;
    this.room.startNight();
    // al posto del mezzo della banda c'è l'auto rubata, con la sua altezza e i suoi quattro posti
    this.room.car.pos = lower(this.room.car.pos, CAR_SINK.fuga - CAR_SINK[carKind(this.room.gang)]);
    this.room.heist = this.newRun(false);
    fitSeats(this.room.car, 'fuga');
    this.homeSince = 0;
    // in cinque: la moto aspetta fuori dal garage
    this.room.bikes.sidecar =
      this.room.heist.state.moto === undefined
        ? null
        : {
            apt: HEIST_MOTO,
            pos: [...MOTO_HOME.pos],
            yaw: MOTO_HOME.yaw,
            speed: 0,
            throttle: 0,
            steer: 0,
            rider: null,
          };
    this.room.bikes.motoBy = null;
    // stanotte niente relitto da trainare
    this.room.van.state = null;
    this.room.bikes.own = null;
    this.setups = null;
    this.room.world.openDoors = [];
    this.room.world.heist = this.room.heist.state;
    this.room.broadcast({ t: 'world', world: this.room.world });
    this.room.broadcastLobby();
  }

  /** un giro del colpo: niente orologio, vicini né allarme del quartiere */
  tick(now: number) {
    const h = this.room.heist!;
    h.tick(now);
    const alive = [...this.room.clients.values()].filter((c) => !c.state.arrested);
    const men = h.state.men;
    const inCar = h.state.car > 0 || h.state.samovar === 'auto';
    // la moto con l'oro si aspetta finché chi la guidava è ancora in gioco
    const onMoto = !!h.state.moto && alive.some((c) => c.state.id === this.room.bikes.motoBy);
    const loot =
      inCar || !!h.state.moto || this.samovarHome() || alive.some((c) => men[c.state.id]?.bag);
    const home =
      loot &&
      // l'auto con l'oro deve essere tornata anche lei
      (!inCar || heistCarHome(this.room.car.pos)) &&
      (!onMoto || this.room.bikes.motoHome()) &&
      alive.length > 0 &&
      // con le volanti addosso non è ancora finita
      !h.escape.locked &&
      alive.every((c) => inBase(c.state.pos) && !men[c.state.id]?.down);
    if (!home) this.homeSince = 0;
    else if (!this.homeSince) this.homeSince = now;
    else if (now - this.homeSince > 2500) this.finish(true);
  }

  /** il samovar è in garage: posato dentro, o in braccio a chi c'è */
  private samovarHome() {
    const s = this.room.world.items[SAMOVAR_ITEM];
    if (s?.at === 'world') return inBase(s.pos);
    const by = s?.at === 'held' ? this.room.clients.get(s.by) : null;
    return s?.at === 'stash' || (!!by && inBase(by.state.pos));
  }

  /** com'è andata: i soldi, e cosa si perde per la prossima volta */
  finish(won: boolean) {
    const h = this.room.heist!.state;
    const alive = [...this.room.clients.values()].filter((c) => !c.state.arrested);
    const mine = alive.map((c) => h.men[c.state.id]).filter((m) => !!m);
    // prima di tornare al giorno, che toglie i ruoli (e i vestiti, se la banda si scioglie)
    const team = [...this.room.clients.values()].map(({ state: s }): HeistMate => ({
      id: s.id,
      name: s.name,
      role: s.role,
      job: h.men[s.id]?.role,
      outfit: s.outfit,
      out: s.arrested ? (s.dead ? 'morto' : 'preso') : undefined,
    }));
    const samovar = won && (h.samovar === 'auto' || this.samovarHome());
    const brought = won
      ? h.car +
        (this.room.bikes.motoHome() ? (h.moto ?? 0) : 0) +
        mine.reduce((s, m) => s + m.bag, 0)
      : 0;
    const ok = won && (brought > 0 || samovar);
    // le cassette sono un di più: senza oro del caveau né samovar il colpo non è riuscito e non si pagano
    const { loads, bonus, unpaid } = heistPay(brought, ok ? h.bonus : 0, alive.length);
    const earned = (loads + bonus) * LOAD_VALUE + (samovar ? SAMOVAR_VALUE : 0);
    const out = [...this.room.clients.values()].filter((c) => c.state.arrested);
    const dead = out.filter((c) => c.state.dead).map((c) => c.state.name);
    const arrested = out.filter((c) => !c.state.dead).map((c) => c.state.name);
    const bail = Math.min(this.room.gang.money + earned, arrested.length * BAIL);
    const rankWas = rankOf(this.room.gang);
    this.room.gang.earned = (this.room.gang.earned ?? 0) + earned;
    this.room.gang.money += earned - bail;
    this.room.gang.nights++;
    const p = this.prep;
    if (ok) {
      // la roba usata non c'è più, trapano compreso: per il prossimo si ricomincia, e la banca riapre cambiata
      if (p.done.includes('moto')) p.moto = true;
      p.done = [];
      p.photos = [];
      p.seed = 1 + Math.floor(Math.random() * 1e6);
      p.wins++;
      if (samovar) p.samovar = true;
      delete p.parts;
      delete p.how;
      delete p.extras;
    } else if (h.inside) {
      // andata male: armi, auto e trapano sono rimasti là, il resto resta
      p.done = p.done.filter((s) => !heistNeeds(h.crew).includes(s));
      delete p.how;
      delete p.extras;
    }
    // anche questa è una notte della settimana (quota.ts)
    const quota = this.room.quota.dawn();
    const over = quota.end === 'fine';
    const promoted = !over && rankOf(this.room.gang) > rankWas ? rankOf(this.room.gang) : undefined;
    const night = this.room.gang.nights;
    if (over) this.room.disband();
    const wish = over ? undefined : this.room.depot.askAgain();
    saveGangs();
    this.room.lastNight = {
      at: Date.now(),
      night,
      quota,
      wish,
      stashed: [],
      lost: [],
      earned,
      arrested,
      dead,
      funerals: 0,
      promoted,
      bail,
      allOut: !won,
      gameOver: over,
      heist: {
        won: ok,
        loads,
        bonus,
        ...(unpaid ? { unpaid } : {}),
        samovar,
        loud: !!h.loud,
        crew: h.crew,
        team,
      },
    };
    if (ok && !over) {
      const who = alive[0]?.state.id ?? '';
      this.room.dawn.money(earned, who);
      this.room.trophies.check(who);
      if (!h.loud) this.room.trophies.give('colpoMuto', who);
      if (h.crew >= 3 && !out.length) this.room.trophies.give('nessunoIndietro', who);
    }
    this.room.backToDay();
    if (ok && p.wins === 1)
      this.room.toast(
        T(() =>
          L(
            `Alla radio c'è una stazione nuova: ${RADIO_NAMES[RADIO_LOUD]}, la musica dell'assalto`,
            `There's a new radio station: ${RADIO_NAMES[RADIO_LOUD]}, the music from the assault`,
            `Hay una emisora nueva en la radio: ${RADIO_NAMES[RADIO_LOUD]}, la música del asalto`,
          ),
        ),
      );
  }

  /** solo in sviluppo (night.debug.escape.jump): la fuga da una fase qualsiasi, con un po' d'oro già in auto */
  jumpChase(to: ChasePhase, pos: Vec3) {
    if (!env.allowMockAuth || !this.room.heist) return;
    const { state } = this.room.heist;
    this.room.heist.alarm('sparo');
    state.inside = true;
    if (!state.open.includes('caveau')) state.open.push('caveau');
    state.car ||= 6;
    this.room.heist.escape.jump(to, pos);
  }

  /** le auto da rubare per il colpo, nelle notti normali */
  tickSetups(now: number) {
    if (!this.setups) return;
    this.setups.tick(now, Math.min(0.5, (now - this.setupsAt) / 1000));
    this.setupsAt = now;
  }
}
