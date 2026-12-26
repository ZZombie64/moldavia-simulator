import {
  BRIDGE_RANK,
  DEV_BANK,
  DEV_MONEY,
  DEV_PASSWORD,
  type DevAct,
  GARAGE_INFO,
  GARAGE_LEVELS,
  HEIST_PHOTOS,
  HEIST_ROLES,
  GUN_WORK,
  gunWork,
  HEIST_SETUPS,
  L,
  RANKS,
  T,
  type Txt,
  garageOf,
  rankOf,
} from '@game/shared';
import { saveGangs } from '../gangs.js';
import type { Room } from '../room.js';
import { send } from './kit.js';

/** Gli aiuti della dev hour [chiesti da Phil, 25 dicembre]: valgono per tutta la stanza, da qualunque punto della mappa. */
export class Dev {
  constructor(private readonly room: Room) {}

  act(userId: string, pass: unknown, act: DevAct) {
    if (pass !== DEV_PASSWORD || !this.room.clients.has(userId)) return;
    if (act === 'tempo') this.skip();
    else if (act === 'colpo') this.prepare(userId);
    else if (act === 'banca') this.toBank(userId);
    else if (act === 'via') this.begin(userId);
    else if (act === 'soldi') this.money();
    else if (act === 'trofei') this.trophies(userId);
    else if (act === 'grado' || act === 'garage' || act === 'tutto') {
      // cambiano le case, il garage e i mezzi: a metà notte no
      if (this.room.phase === 'night')
        return this.room.refuse(this.room.clients.get(userId)!, () =>
          L('Dev: questo solo di giorno', 'Dev: daytime only', 'Dev: esto solo de día'),
        );
      if (act === 'grado') this.rank(userId);
      else if (act === 'garage') this.garage(userId);
      else this.everything(userId);
    }
  }

  /** salvato, rimandato a tutti e detto a tutti */
  private done(text: Txt) {
    saveGangs();
    this.room.broadcastLobby();
    this.room.toast(text);
  }

  private money() {
    const { gang } = this.room;
    gang.money += DEV_MONEY.add;
    const { money } = gang;
    this.done(
      T(() =>
        L(
          `Dev: +${DEV_MONEY.add} lei, in cassa ${money}.`,
          `Dev: +${DEV_MONEY.add} lei, ${money} in the kitty.`,
          `Dev: +${DEV_MONEY.add} lei, ${money} en la caja.`,
        ),
      ),
    );
  }

  private rank(userId: string) {
    const { gang, trophies } = this.room;
    const to = Math.min(rankOf(gang) + 1, RANKS.length - 1);
    gang.earned = Math.max(gang.earned ?? 0, RANKS[to]!.at);
    this.done(
      T(() =>
        L(
          `Dev: grado «${RANKS[to]!.name}».`,
          `Dev: rank “${RANKS[to]!.name}”.`,
          `Dev: rango «${RANKS[to]!.name}».`,
        ),
      ),
    );
    trophies.check(userId);
  }

  private garage(userId: string) {
    const { gang, trophies } = this.room;
    const to = GARAGE_LEVELS[garageOf(gang)] ?? 3;
    gang.garage = to;
    this.done(
      T(() =>
        L(
          `Dev: garage «${GARAGE_INFO[to].name}».`,
          `Dev: garage “${GARAGE_INFO[to].name}”.`,
          `Dev: garaje «${GARAGE_INFO[to].name}».`,
        ),
      ),
    );
    trophies.check(userId);
  }

  private trophies(userId: string) {
    this.room.trophies.giveAll(this.room.clients.get(userId)!.state.name);
    this.done(
      T(() =>
        L(
          'Dev: tutti gli achievement presi.',
          'Dev: all achievements unlocked.',
          'Dev: todos los logros conseguidos.',
        ),
      ),
    );
  }

  /** niente resta chiuso: i soldi per comprare, e in vendita anche quello che si sblocca coi colpi */
  private everything(userId: string) {
    const { room } = this;
    const { gang } = room;
    const { prep } = room.job;
    gang.money = Math.max(gang.money, DEV_MONEY.all);
    gang.earned = Math.max(gang.earned ?? 0, RANKS.at(-1)!.at);
    gang.garage = 3;
    prep.wins = Math.max(prep.wins, 1);
    prep.moto = true;
    gang.van = { ...gang.van, fixed: true };
    room.van.reset();
    room.trophies.giveAll(room.clients.get(userId)!.state.name);
    this.done(
      T(() =>
        L(
          'Dev: tutto sbloccato. Il resto si compra.',
          'Dev: everything unlocked. The rest is for sale.',
          'Dev: todo desbloqueado. Lo demás se compra.',
        ),
      ),
    );
  }

  private skip() {
    const { room } = this;
    if (room.phase !== 'night') {
      // niente «pronti»: chi non ha un ruolo ne prende uno libero
      for (const c of room.clients.values()) c.state.role ??= room.freeRole();
      return room.beginNight();
    }
    // a metà del colpo si torna di giorno e basta: non è né riuscito né fallito, e le preparazioni restano
    if (room.heist) room.backToDay();
    else room.dawn.finish();
  }

  /** il colpo da zero in un tasto: pronto, coi ruoli liberi a chi non ne ha, cominciato, e tutti davanti alla banca */
  private begin(userId: string) {
    const { room } = this;
    if (room.phase === 'night' && room.heist) return this.toBank(userId);
    // una notte normale a metà si lascia perdere, senza conti
    if (room.phase === 'night') room.backToDay();
    this.prepare(userId);
    const { roles } = room.job;
    for (const id of room.clients.keys()) {
      const taken = Object.values(roles);
      const free = HEIST_ROLES.find((r) => !taken.includes(r));
      if (!roles[id] && free) roles[id] = free;
    }
    room.job.start(room.hostId ?? userId);
    if (room.heist) this.toBank(userId);
  }

  /** tutti davanti alla porta della banca, giù da ogni mezzo, con l'auto della fuga (e la moto, in cinque) */
  private toBank(userId: string) {
    const { room } = this;
    if (room.phase !== 'night' || !room.heist)
      return room.refuse(room.clients.get(userId)!, () =>
        L(
          'Dev: prima comincia il colpo',
          'Dev: start the heist first',
          'Dev: antes empieza el golpe',
        ),
      );
    const all = [...room.clients.values()].filter((c) => !c.state.arrested);
    all.forEach((c, i) => {
      const { id } = c.state;
      room.driving.unseat(id);
      room.bikes.offMoped(id);
      room.bikes.offSidecar(id);
      const x = DEV_BANK.x + (i - (all.length - 1) / 2) * 1.1;
      c.state.pos = [x, 0, DEV_BANK.z];
      send(c.ws, { t: 'devTp', x, z: DEV_BANK.z, yaw: 0 });
    });
    // un'auto già andata resta dov'è: c'è quella di riserva
    if (room.heist.state.chase?.car !== 0) {
      const { pos, yaw } = DEV_BANK.car;
      room.car.pos = [...pos];
      room.car.rot = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
      Object.assign(room.car, { vel: [0, 0, 0], throttle: 0, steer: 0, horn: false });
    }
    const { sidecar } = room.bikes;
    if (sidecar?.pos)
      Object.assign(sidecar, { pos: [...DEV_BANK.moto.pos], yaw: DEV_BANK.moto.yaw });
  }

  /** tutto pronto per il colpo, facoltativi compresi; se la banda non ci è ancora arrivata, anche il grado che serve */
  private prepare(userId: string) {
    const { room } = this;
    if (room.phase === 'night' && room.heist)
      return room.refuse(room.clients.get(userId)!, () =>
        L(
          'Dev: il colpo è già cominciato',
          'Dev: the heist has already started',
          'Dev: el golpe ya ha empezado',
        ),
      );
    const { gang } = room;
    const { prep } = room.job;
    // dei due lavori sulle armi resta quello scelto sulla lavagna
    const other = GUN_WORK.filter((w) => w !== gunWork(prep));
    prep.done = HEIST_SETUPS.filter((s) => !other.some((w) => w === s));
    prep.photos = [...HEIST_PHOTOS];
    delete prep.parts;
    // nessuna scorciatoia da pagare durante il colpo
    delete prep.how;
    const up = rankOf(gang) < BRIDGE_RANK;
    if (up) gang.earned = RANKS[BRIDGE_RANK]!.at;
    saveGangs();
    room.broadcastLobby();
    room.toast(
      T(() => {
        const rank = RANKS[BRIDGE_RANK]!.name;
        return up
          ? L(
              `Dev: colpo pronto, e la banda sale a «${rank}».`,
              `Dev: heist ready, and the gang moves up to “${rank}”.`,
              `Dev: golpe listo, y la banda sube a «${rank}».`,
            )
          : L(
              'Dev: tutte le preparazioni del colpo sono fatte.',
              'Dev: all heist setups are done.',
              'Dev: todos los preparativos del golpe están hechos.',
            );
      }),
    );
  }
}
