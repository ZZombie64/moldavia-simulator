import {
  type Vec3,
  APT_ID,
  isShiftHome,
  isVilla,
  villaAway,
  COLLAPSED_STAIRS,
  rollApartment,
  trapKey,
  TRAP_RING,
  REUSABLE_TRAPS,
  BLAME_MIN,
  canDisarm,
  gearOf,
  bodyKey,
  type SecretKind,
  comboKey,
  canOpen,
  CITY_SEED,
  ANNEX_LOCK,
  annexKind,
  PLACES,
  SECRETS,
  type PlaceAct,
  hasAnnexDoor,
  annexVilla,
  hasCombo,
  isPlace,
  canPlace,
} from '@game/shared';
import { RING_EVERY, RING_LOUD, TRAP_LOUD } from './kit.js';
import type { Room } from '../room.js';

/** Le case: porte, trappole, cassetti, casseforti, telefoni, cancelli, barricate, e i posti di Navi. */
export class Homes {
  constructor(private readonly room: Room) {}

  /** ultima asse o coccio calpestato da ognuno (ms) */
  private stepped = new Map<string, number>();
  /** i campanelli degli zerbini che stanno suonando: di chi è la colpa, fino a quando, e il prossimo giro (ms) */
  private ringing = new Map<
    string,
    { apt: string; by: string; at: Vec3; until: number; next: number }
  >();

  /** finché nessuno stacca il filo, il campanello sveglia il palazzo un po' alla volta */
  tick(now: number) {
    for (const [key, r] of this.ringing) {
      if (now > r.until || this.room.phase !== 'night') this.ringing.delete(key);
      else if (now >= r.next) {
        r.next += RING_EVERY;
        this.room.alarm.blame(r.by, 'campanello', this.room.alarm.raise(RING_LOUD, r.at));
        this.room.residents.disturb(r.by, r.apt, RING_LOUD);
      }
    }
  }

  openDoor(userId: string, door: string, quiet = false) {
    if (this.room.heist) return;
    if (this.room.phase !== 'night' || !APT_ID.test(door)) return;
    // quiet: entrato in una villetta dalla finestrella (la porta di casa resta chiusa)
    quiet = quiet === true && isVilla(door);
    const shut = (this.room.world.shut ??= []);
    if (this.room.world.openDoors.includes(door)) {
      // la porta chiusa di una villetta in cui si è già entrati: ora la si apre da dentro
      if (quiet || !shut.includes(door)) return;
      shut.splice(shut.indexOf(door), 1);
      this.room.broadcast({ t: 'door', door, by: userId });
      return;
    }
    if (this.room.gang.sealed?.[door]) return;
    // solo due villette aperte per notte: nelle altre la famiglia è via, tutto sbarrato
    if (villaAway(this.room.world.lootSeed, door)) return;
    this.room.world.openDoors.push(door);
    if (!quiet && !this.room.world.unlocked?.includes(door))
      this.crowbar(userId, rollApartment(CITY_SEED, door).lock);
    if (quiet) shut.push(door);
    this.room.broadcast({ t: 'door', door, by: userId, ...(quiet ? { quiet } : {}) });
  }

  /** accosta la porta di una casa già aperta: chi torna dal turno non si accorge di niente */
  closeDoor(userId: string, door: string) {
    if (!this.room.free(userId) || typeof door !== 'string') return;
    if (!isShiftHome(door) && !isVilla(door)) return;
    const shut = (this.room.world.shut ??= []);
    if (!this.room.world.openDoors.includes(door) || shut.includes(door)) return;
    shut.push(door);
    const un = (this.room.world.unlocked ??= []);
    if (!un.includes(door)) un.push(door);
    this.room.broadcast({ t: 'shut', door, by: userId });
  }

  /** il piede di porco si consuma solo sulle porte blindate, le uniche dove fa risparmiare tempo */
  private crowbar(userId: string, lock: number) {
    if (lock === 2) this.room.shops.useTool(userId, 'piede');
  }

  /** spacca il telefono: chi stava chiamando resta con la cornetta in mano */
  smash(userId: string, apt: string) {
    if (!this.room.residents.insider(userId, apt) || this.room.world.phones.includes(apt)) return;
    this.room.world.phones.push(apt);
    this.room.broadcast({ t: 'phone', apt, by: userId });
    const now = this.room.world.rmode[apt];
    if (now?.mode === 'telefona') this.room.residents.phone(apt, userId, now.at);
  }

  /** l'acquario spaccato: non rende niente, fa solo rumore (quello lo manda chi l'ha spaccato) */
  tank(userId: string, apt: string) {
    if (!this.room.residents.insider(userId, apt) || this.room.world.tanks.includes(apt)) return;
    this.room.world.tanks.push(apt);
    this.room.broadcast({ t: 'tank', apt, by: userId });
    this.room.trophies.give('acquario', userId);
  }

  /** la barricata della scala crollata: la sfonda solo il Forte, una volta per notte */
  barricade(userId: string, bi: number) {
    const c = this.room.free(userId);
    if (!c || c.state.role !== 'forte') return;
    if (COLLAPSED_STAIRS[bi] === undefined || this.room.world.barricades?.includes(bi)) return;
    (this.room.world.barricades ??= []).push(bi);
    this.room.alarm.lastNoise = c.state.pos;
    this.room.broadcast({ t: 'barricade', bi, by: userId });
  }

  /** il lucchetto del cancello di una villetta: una volta tagliato resta aperto fino alla notte dopo */
  gate(userId: string, apt: string) {
    const c = this.room.free(userId);
    if (!c || typeof apt !== 'string') return;
    if (!/^a\d+-0-V$/.test(apt) || this.room.world.gates?.includes(apt)) return;
    (this.room.world.gates ??= []).push(apt);
    this.room.broadcast({ t: 'gate', apt, by: userId });
  }

  trap(userId: string, apt: string, n: number) {
    const c = this.room.free(userId);
    if (!c || !APT_ID.test(apt)) return;
    const trap = rollApartment(this.room.world.lootSeed, apt).traps[n];
    const key = trapKey(apt, n);
    if (!trap || this.room.world.disarmed.includes(key)) return;
    if (REUSABLE_TRAPS.includes(trap)) {
      const now = Date.now();
      if (now - (this.stepped.get(userId) ?? 0) < 500) return;
      this.stepped.set(userId, now);
    } else {
      if (this.room.world.sprung.includes(key)) return;
      this.room.world.sprung.push(key);
    }
    this.room.broadcast({ t: 'trap', apt, n, trap, by: userId });
    // in punta di piedi i cocci scricchiolano la metà
    const loud = TRAP_LOUD[trap] * (trap === 'vetri' && c.state.crouch ? 0.5 : 1);
    this.room.alarm.add(loud, c.state.pos);
    this.room.alarm.blame(userId, trap, Math.max(BLAME_MIN, loud));
    // chi dorme lì sente tutto
    this.room.residents.disturb(userId, apt, loud);
    if (trap === 'campanello') {
      const now = Date.now();
      this.ringing.set(key, {
        apt,
        by: userId,
        at: c.state.pos,
        until: now + TRAP_RING * 1000,
        next: now + RING_EVERY,
      });
    }
    // la mina: chi ci ha messo il piede non torna a casa
    if (trap === 'mina') this.room.takeOut(userId, '', true);
  }

  /** qualcuno ha finito di disarmare una trappola */
  disarm(userId: string, apt: string, n: number) {
    const c = this.room.free(userId);
    if (!c || !APT_ID.test(apt)) return;
    const trap = rollApartment(this.room.world.lootSeed, apt).traps[n];
    if (!trap || !canDisarm(c.state.role, gearOf(this.room.gang, userId), trap)) return;
    const key = trapKey(apt, n);
    // una già scattata non si disarma, tranne il cane che abbaia (col salame smette) e il campanello che suona
    if (
      this.room.world.disarmed.includes(key) ||
      (trap !== 'cane' && this.room.world.sprung.includes(key) && !this.ringing.has(key))
    )
      return;
    if (trap === 'cane' && this.room.world.bodies[bodyKey('cane', apt)]) return;
    this.ringing.delete(key);
    this.room.world.disarmed.push(key);
    this.room.broadcast({ t: 'disarmed', apt, n, trap, by: userId });
    // a Fred i cani vogliono bene anche senza salame
    if (trap === 'cane' && c.state.role !== 'fred') this.room.shops.useTool(userId, 'salame');
  }

  /** un posto chiuso aperto con l'attrezzo (o l'abilità) giusto */
  unlock(userId: string, apt: string, secret: SecretKind) {
    const c = this.room.free(userId);
    if (!c || !APT_ID.test(apt)) return;
    if (!this.room.world.openDoors.includes(apt)) return;
    if (!rollApartment(this.room.world.lootSeed, apt).secrets.includes(secret)) return;
    const combo = secret === 'cassaforte' && this.room.world.opened.includes(comboKey(apt));
    if (!combo && !canOpen(c.state.role, gearOf(this.room.gang, userId), secret)) return;
    const key = `${apt}:${secret}`;
    if (this.room.world.opened.includes(key)) return;
    this.room.world.opened.push(key);
    this.room.broadcast({ t: 'opened', apt, secret, by: userId });
    if (!combo) this.room.shops.useTool(userId, SECRETS[secret].tool);
  }

  /** un mobile frugato (cassetti, ante): lo fa chiunque, a mano */
  rummage(userId: string, apt: string, n: number) {
    const c = this.room.free(userId);
    if (!c || !APT_ID.test(apt)) return;
    if (!this.room.world.openDoors.includes(apt) || n < 0 || n > 63) return;
    const key = `${apt}:m${n}`;
    if (this.room.world.opened.includes(key)) return;
    this.room.world.opened.push(key);
    this.room.broadcast({ t: 'rummaged', apt, n, by: userId });
  }

  /** municipio, chiesa e mercato di Navi: la porta o la cassaforte scassinata, da lì davanti (shared/src/places.ts) */
  place(userId: string, place: string, act: PlaceAct) {
    const c = this.room.free(userId);
    if (!c || this.room.heist) return;
    if (typeof place !== 'string') return;
    const seed = this.room.world.lootSeed;
    // le rimesse delle villette, e il calendario del funzionario (shared/src/annexes.ts)
    if (act === 'porta' && hasAnnexDoor(place)) {
      if (villaAway(seed, annexVilla(place)!) || this.room.world.openDoors.includes(place)) return;
      this.room.world.openDoors.push(place);
      this.room.broadcast({ t: 'door', door: place, by: userId });
      this.crowbar(userId, ANNEX_LOCK[annexKind(place)!]);
      return;
    }
    if (act === 'combinazione') {
      if (!hasCombo(place) || !this.room.world.openDoors.includes(place)) return;
      if (this.room.world.opened.includes(comboKey(place))) return;
      this.room.world.opened.push(comboKey(place));
      this.room.broadcast({ t: 'opened', apt: place, secret: 'combinazione', by: userId });
      return;
    }
    if (!isPlace(place) || !canPlace(place, act, c.state.pos)) return;
    const open = this.room.world.openDoors.includes(place);
    if (act === 'porta') {
      const { door } = PLACES[place];
      if (open || !door) return;
      this.room.world.openDoors.push(place);
      this.room.broadcast({ t: 'door', door: place, by: userId });
      this.crowbar(userId, door.lock);
      return;
    }
    if (act !== 'cassa' || !open) return;
    if (!canOpen(c.state.role, gearOf(this.room.gang, userId), 'cassaforte')) return;
    const key = `${place}:cassaforte`;
    if (this.room.world.opened.includes(key)) return;
    this.room.world.opened.push(key);
    this.room.broadcast({ t: 'opened', apt: place, secret: 'cassaforte', by: userId });
    this.room.shops.useTool(userId, 'stetoscopio');
  }
}
