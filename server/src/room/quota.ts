import {
  CLEAN_WEEKS,
  L,
  type NightSummary,
  type Quota as State,
  type QuotaEnd,
  type QuotaNews,
  T,
  WEEK_NIGHTS,
  quotaDue,
  quotaLeft,
  quotaOf,
} from '@game/shared';
import { saveGangs } from '../gangs.js';
import type { Room } from '../room.js';

/** La quota della settimana (shared/src/quota.ts): si versa di giorno, i conti si chiudono dopo la settima notte. */
export class Quota {
  constructor(private readonly room: Room) {}

  private get people() {
    return this.room.clients.size;
  }

  /** si versa al bancone: quello che si vuole, mai più di quanto manca. Non torna indietro */
  pay(userId: string, amount: unknown) {
    const c = this.room.clients.get(userId);
    const { gang } = this.room;
    if (!c || this.room.phase !== 'lobby' || !Number.isInteger(amount) || (amount as number) <= 0)
      return;
    const q = quotaOf(gang);
    const left = quotaLeft(q, this.people);
    if (!left)
      return this.room.refuse(c, () =>
        L(
          'Per questa settimana siete a posto',
          'You’re all square for this week',
          'Esta semana ya habéis cumplido',
        ),
      );
    const sum = Math.min(amount as number, left, gang.money);
    if (sum <= 0)
      return this.room.refuse(c, () =>
        L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'),
      );
    gang.money -= sum;
    gang.quota = { ...q, paid: q.paid + sum };
    saveGangs();
    const rest = left - sum;
    const { name } = c.state;
    this.room.toast(
      T(() =>
        rest
          ? L(
              `${name} ha versato ${sum} lei della quota: ne mancano ${rest}`,
              `${name} paid ${sum} lei towards the quota: ${rest} to go`,
              `${name} ha pagado ${sum} lei de la cuota: faltan ${rest}`,
            )
          : L(
              `${name} ha versato ${sum} lei: la quota della settimana è pagata`,
              `${name} paid ${sum} lei: this week’s quota is settled`,
              `${name} ha pagado ${sum} lei: la cuota de la semana está pagada`,
            ),
      ),
    );
    this.room.broadcastLobby();
  }

  /** chiude la settimana: pagata si passa alla prossima, mancata si resta alla stessa cifra */
  private close(q: State, ok: boolean): QuotaEnd {
    const streak = ok ? q.streak + 1 : 0;
    if (!ok && q.warned) return 'fine';
    const clean = ok && !!q.warned && streak >= CLEAN_WEEKS;
    this.room.gang.quota = {
      week: q.week + (ok ? 1 : 0),
      night: 0,
      paid: 0,
      streak,
      ...((ok ? q.warned && !clean : true) ? { warned: true as const } : {}),
    };
    return clean ? 'tolto' : ok ? 'pagata' : 'avviso';
  }

  /**
   * È passata una notte, coi soldi della notte già in cassa. Alla settima si chiude subito se è già pagata, o se la cassa non
   * basta nemmeno vendendo la stash allo Sputnik; se no resta un giorno per versare.
   */
  dawn(): QuotaNews {
    const { gang } = this.room;
    const q = quotaOf(gang);
    const night = Math.min(WEEK_NIGHTS, q.night + 1);
    const now: State = { ...q, crew: q.crew ?? Math.max(1, this.people), night };
    gang.quota = now;
    const due = quotaDue(now, this.people);
    const news: QuotaNews = { due, paid: now.paid, left: WEEK_NIGHTS - night };
    if (night < WEEK_NIGHTS) return news;
    const left = due - now.paid;
    if (left <= 0) return { ...news, end: this.close(now, true) };
    if (gang.money + this.room.depot.worth() < left)
      return { ...news, end: this.close(now, false) };
    return news;
  }

  /**
   * Si sta per uscire. Se era l'ultimo giorno si chiudono i conti: quello che manca lo Zio Tolea se lo prende dalla cassa, e se
   * intanto l'hanno spesa è una settimana mancata. false: è game over, e non si esce
   */
  leave(): boolean {
    const { gang } = this.room;
    const q = quotaOf(gang);
    if (q.night >= WEEK_NIGHTS) {
      const left = quotaLeft(q, this.people);
      if (gang.money < left) this.room.depot.cover(left - gang.money);
      const ok = gang.money >= left;
      if (ok) gang.money -= left;
      const end = this.close(q, ok);
      if (end === 'fine') {
        this.over({ due: quotaDue(q, this.people), paid: q.paid, left: 0, end });
        return false;
      }
      this.tell(end, ok ? left : 0);
    }
    const next = quotaOf(gang);
    gang.quota = {
      ...next,
      crew: Math.max(1, Math.min(next.crew ?? this.people, this.people)),
    };
    saveGangs();
    return true;
  }

  private tell(end: QuotaEnd, taken: number) {
    this.room.toast(
      T(() =>
        end === 'avviso'
          ? L(
              'Quota mancata: è il primo avviso. Alla prossima la banda è finita',
              'Quota missed: that’s your warning. Miss another and the gang is done',
              'Cuota fallida: es el primer aviso. A la próxima se acabó la banda',
            )
          : (taken
              ? L(
                  `Lo Zio Tolea ha preso dalla cassa i ${taken} lei che mancavano alla quota.`,
                  `Uncle Tolea took the missing ${taken} lei for the quota from the cash box.`,
                  `El tío Tolea ha cogido de la caja los ${taken} lei que faltaban de la cuota.`,
                )
              : L('Quota pagata.', 'Quota settled.', 'Cuota pagada.')) +
            (end === 'tolto'
              ? L(' L’avviso è tolto', ' The warning is lifted', ' Se retira el aviso')
              : ''),
      ),
    );
  }

  /** seconda settimana mancata, a cassa svuotata di giorno: la banda si scioglie senza uscire */
  private over(quota: QuotaNews) {
    const { room } = this;
    const night = room.gang.nights;
    room.disband();
    saveGangs();
    room.lastNight = {
      at: Date.now(),
      night,
      stashed: [],
      lost: [],
      earned: 0,
      arrested: [],
      dead: [],
      funerals: 0,
      bail: 0,
      allOut: false,
      gameOver: true,
      quota,
    } satisfies NightSummary;
    room.backToDay();
  }
}
