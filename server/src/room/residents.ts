import {
  type ResidentState,
  type Vec3,
  RESIDENT_KEY,
  residentRoll,
  rollApartment,
  aptOfKey,
  bodyKey,
  CHASE_PHASES,
  gearOf,
  WAKE_STIR,
  partyVilla,
  isVilla,
  isShiftHome,
  APT_ID,
  buildingOf,
  WAKE_RATE,
  RESIDENT_SENSE,
  type ResidentLevel,
  residentKeys,
  BLAME_MIN,
  WAKE_DECAY,
  DEEP_SLEEP,
  PHONES_FIRST,
  outingOf,
  whereIs,
  type Whereabouts,
} from '@game/shared';
import { isVec, RES_SHOT_ALARM } from './kit.js';
import type { Room } from '../room.js';

/** nelle villette chi si sveglia sveglia gli altri: dopo quanto (ms), e quanto dopo l'uno dall'altro [proposta] */
const CHAIN_MS = 3000;
const CHAIN_STEP_MS = 1500;
// quanto durano gli stati degli abitanti (ms) [proposta]
const RES_SEARCH_MS = 20000;
const RES_CHASE_MS = 7000;
/**
 * l'abitante armato: quanto prende la mira prima di sparare (ms; il client conta lo stesso, ARMED_AIM_S in
 * npc/residents.ts), quanto aspetta in più la risposta di chi è mirato, quanti colpi spara prima di andare a cercare
 */
const RES_AIM_MS = 1600;
const RES_AIM_GRACE_MS = 1500;
const RES_SHOTS = 3;
const RES_PHONE_MS = 16000;
const RES_HANDS_MS = 2500;
/** incrociato per le scale: quanto ci mette in più ad arrivare al telefono di casa */
const RES_RUN_HOME_MS = 9000;
/** quanto dura la strada fra casa e fabbrica (s): fin lì lo si può incrociare */
const ON_THE_WAY_S = 75;
/** steso con una botta in testa: dorme un po' di più */
const RES_KO_MS = 45000;

/** Gli abitanti: sonno, chi si sveglia, cosa fa, e quello armato. */
export class Residents {
  constructor(private readonly room: Room) {}

  /** l'abitante armato: quando ha cominciato a prendere la mira, e quanti colpi ha già sparato stanotte */
  private aimStart = new Map<string, number>();
  private resShots = new Map<string, number>();
  /** chi è già rientrato dal turno (l'ha detto uno, gli altri lo ridicono) */
  private home = new Set<string>();
  /** sonno perso da ogni abitante (1 = sveglio), solo per gli appartamenti disturbati */
  wake = new Map<string, number>();
  /** villette: chi si sveglierà perché lo chiama un altro della famiglia, e quando (ms) */
  private chain = new Map<string, number>();
  /** quando scade lo stato di ogni abitante sveglio (ms), e cosa faceva prima di alzare le mani */
  rUntil = new Map<string, { until: number; prev?: ResidentState }>();
  /** gli abitanti che hanno visto sparare la pistola a piombini: sanno che è finta e non alzano più le mani */
  fakeGun = new Set<string>();

  /** la notte ricomincia da zero */
  reset() {
    this.wake.clear();
    this.chain.clear();
    this.rUntil.clear();
    this.fakeGun.clear();
    this.aimStart.clear();
    this.resShots.clear();
    this.home.clear();
    this.outside.clear();
  }

  /** a che secondo della notte siamo */
  private get secs() {
    return (Date.now() - this.room.nightStart) / 1000;
  }
  /** dov'è adesso: al lavoro o per strada, sveglio, a letto (shared/src/shifts.ts); null se non abita lì */
  private where(key: string): Whereabouts | null {
    const { lootSeed, offShift } = this.room.world;
    return whereIs(lootSeed, key, this.secs, offShift?.includes(key));
  }
  /** per strada, poco prima di rientrare o appena uscito: fuori casa, ma lo si può incrociare */
  private onTheWay(key: string) {
    const o = outingOf(this.room.world.lootSeed, key);
    if (!o || this.where(key) !== 'via') return false;
    const t = o.leaves !== undefined ? this.secs - o.leaves : (o.returns ?? 0) - this.secs;
    return t < ON_THE_WAY_S;
  }

  /**
   * È rientrato (shifts.ts): lo dicono tutti quelli che lo vedono arrivare, conta il primo. Se trova la porta aperta si
   * sveglia tutto; se è accostata non si accorge di niente
   */
  comesHome(userId: string, key: string, at: Vec3) {
    if (!this.room.free(userId) || !RESIDENT_KEY.test(key) || !isVec(at)) return;
    const { world } = this.room;
    const back = outingOf(world.lootSeed, key)?.returns;
    if (back === undefined || this.home.has(key) || world.offShift?.includes(key)) return;
    // l'orologio di chi gioca può essere un po' avanti
    if (this.secs < back - 2 || this.secs > back + 20) return;
    this.home.add(key);
    const apt = aptOfKey(key);
    const open = world.openDoors.includes(apt) && !world.shut?.includes(apt);
    // il figlio delle villette saluta sempre il cane: se il cane non c'è più, capisce
    const dogGone = isVilla(apt) && !!world.bodies[bodyKey('cane', apt)];
    if (open || dogGone) return this.setLevel(key, 2, '', at);
    if (!isVilla(apt) || world.unlocked?.includes(apt)) return;
    // ubriaco com'è, la mandata non la dà
    (world.unlocked ??= []).push(apt);
    this.room.broadcast({ t: 'unlocked', door: apt });
  }

  /** un abitante in piedi ha intravisto qualcosa: lascia quel che fa e va a guardare lì */
  suspect(userId: string, apt: string, at: Vec3) {
    const c = this.room.free(userId);
    if (!c || !RESIDENT_KEY.test(apt) || !isVec(at)) return;
    if (this.atParty(apt)) return;
    const who = residentRoll(this.room.world.lootSeed, apt);
    const now = this.room.world.rmode[apt];
    const awake = this.where(apt) === 'sveglio';
    if (!who || (now ? now.mode !== 'controlla' : !awake)) return;
    this.setMode(apt, { mode: 'controlla', at }, userId, RES_SEARCH_MS);
  }

  /** un abitante sveglio vede un giocatore: si arrabbia, a seconda di chi è */
  spot(userId: string, apt: string, at: Vec3) {
    const c = this.room.free(userId);
    if (!c || !RESIDENT_KEY.test(apt) || !isVec(at)) return;
    if (this.atParty(apt)) return;
    const roll = residentRoll(this.room.world.lootSeed, apt);
    const who = roll?.kind;
    // chi è per strada è sveglio di sicuro
    const street = this.onTheWay(apt);
    const awake = street || this.where(apt) === 'sveglio';
    const lv = this.room.world.residents[apt] ?? 0;
    const now = this.room.world.rmode[apt];
    if (!who || (lv === 0 && !awake)) return;
    if (
      now &&
      ['a-terra', 'scappa', 'mani-su', 'legato', 'telefona', 'in-braccio', 'morto'].includes(
        now.mode,
      )
    )
      return;
    if (lv < 2) this.setLevel(apt, 2, userId, at);
    // armato: non chiama nessuno e non rincorre, ti punta e spara
    if (roll?.armed) {
      if (now?.mode === 'mira') return;
      return this.aimAt(apt, userId, at);
    }
    // per le scale di casa sua: corre su a telefonare, e ha tutta la scala da fare
    if (street) return this.phone(apt, userId, at);
    if (PHONES_FIRST.includes(who)) {
      // la nonna (e la madre, nelle villette) non insegue: va al telefono; se non la fermi, arriva la milizia
      return this.phone(apt, userId, at);
    }
    if (who === 'ubriaco' && now?.mode !== 'insegue' && Math.random() < 0.35) {
      // «Vasea, sei tu?» e torna a dormire
      this.setMode(apt, null, userId);
      this.wake.set(apt, 0);
      this.setLevel(apt, 0, userId, at);
      return;
    }
    this.setMode(apt, { mode: 'insegue', target: userId, at }, userId, RES_CHASE_MS);
  }

  /** gli puntano la pistola: mani in alto finché la vede (poi torna a fare quel che faceva) */
  aim(userId: string, apt: string) {
    const c = this.room.free(userId);
    if (!c || c.state.role !== 'armato' || !RESIDENT_KEY.test(apt)) return;
    // ha visto che la pistola è a piombini: non ci casca più
    if (this.fakeGun.has(apt)) return;
    const roll = residentRoll(this.room.world.lootSeed, apt);
    const awake = this.onTheWay(apt) || this.where(apt) === 'sveglio';
    const now = this.room.world.rmode[apt];
    // chi dorme non vede la pistola; chi gira per casa sì
    if (
      !roll ||
      (!now && !awake) ||
      (now && ['a-terra', 'scappa', 'legato', 'in-braccio', 'morto'].includes(now.mode))
    )
      return;
    // chi ha un'arma in mano non alza le mani: ti punta anche lui (deciso da Phil, 16 dicembre); se gli è già caduta,
    // si arrende come tutti
    if (roll.armed && !this.room.world.items[this.gunOf(apt) ?? '']) {
      if ((this.room.world.residents[apt] ?? 0) < 2) this.setLevel(apt, 2, userId, c.state.pos);
      if (now?.mode !== 'mira') this.aimAt(apt, userId, c.state.pos);
      return;
    }
    if (now?.mode === 'mani-su') {
      if (now.target === userId) this.rUntil.get(apt)!.until = Date.now() + RES_HANDS_MS;
      return;
    }
    this.setMode(apt, { mode: 'mani-su', target: userId, at: c.state.pos }, userId, RES_HANDS_MS);
    this.rUntil.get(apt)!.prev = now;
  }

  // ---- l'abitante armato (rollApartment: armed) ----

  /** ti punta e prende la mira: fra RES_AIM_MS spara (lo dice chi è mirato, con resShot) */
  private aimAt(apt: string, target: string, at?: Vec3) {
    if (this.room.world.items[this.gunOf(apt) ?? '']) return; // gli è già caduta
    this.setMode(apt, { mode: 'mira', target, at }, target, RES_AIM_MS + RES_AIM_GRACE_MS);
  }

  private gunOf(apt: string) {
    // apt è la chiave dell'abitante: nelle villette l'arma ce l'ha solo il padre
    if (!residentRoll(this.room.world.lootSeed, apt)?.armed) return null;
    return (
      rollApartment(this.room.world.lootSeed, aptOfKey(apt)).items.find((it) => it.carried)?.id ??
      null
    );
  }

  private dropGun(apt: string, at?: Vec3) {
    const gun = RESIDENT_KEY.test(apt) ? this.gunOf(apt) : null;
    if (!gun || this.room.world.items[gun]) return;
    const body = this.room.world.bodies[bodyKey('casa', apt)]?.pos;
    const pos = at ?? body ?? this.room.alarm.lastNoise;
    this.room.loot.set(gun, { at: 'world', pos: [pos[0], pos[1] + 0.05, pos[2]] }, '');
  }

  /**
   * lo sparo dell'abitante armato: lo dice chi era mirato (preso o no, da quello che vede: muri, mobili, armadio).
   * Qui si controlla che fosse davvero lui il bersaglio e che la mira sia durata abbastanza
   */
  resShot(userId: string, apt: string, hit: boolean) {
    const c = this.room.clients.get(userId);
    // nel colpo, per strada: qui apt è il milite che ha sparato (fuga.ts)
    if (this.room.phase === 'night' && this.room.heist) {
      if (!c || c.state.arrested) return;
      const to = CHASE_PHASES.find((p) => apt === `salta:${p}`);
      if (to) return this.room.job.jumpChase(to, c.state.pos);
      return this.room.heist.escape.answer(userId, apt, hit);
    }
    const st = RESIDENT_KEY.test(apt) ? this.room.world.rmode[apt] : undefined;
    if (!c || this.room.phase !== 'night' || st?.mode !== 'mira' || st.target !== userId) return;
    const gun = residentRoll(this.room.world.lootSeed, apt)?.armed;
    if (!gun || this.room.world.items[this.gunOf(apt) ?? '']) return;
    if (Date.now() < (this.aimStart.get(apt) ?? 0) + RES_AIM_MS - 400) return;
    const shots = (this.resShots.get(apt) ?? 0) + 1;
    this.resShots.set(apt, shots);
    const ok = hit && !c.state.arrested;
    this.room.broadcast({ t: 'resShot', apt, target: userId, hit: ok });
    // fa rumore come uno sparo della banda: sale l'allarme e la milizia sa dove venire
    this.room.alarm.gunshot(c.state.pos, RES_SHOT_ALARM);
    if (ok) this.room.takeOut(userId, `abitante:${apt}`, true);
    // un altro colpo, se ce n'è e se non ha preso nessuno; se no va a cercare
    if (!ok && shots < RES_SHOTS && !c.state.arrested) this.aimAt(apt, userId, c.state.pos);
    else this.setMode(apt, { mode: 'controlla', at: c.state.pos }, '', RES_SEARCH_MS);
  }

  /** va al telefono di casa; se è spaccato urla una volta e si rintana */
  phone(apt: string, by: string, at?: Vec3) {
    // il telefono è della casa (nelle villette uno solo, nel corridoio)
    if (this.room.world.phones.includes(aptOfKey(apt))) {
      this.room.alarm.raise(18);
      if (at) this.room.broadcast({ t: 'shout', pos: at });
      return this.setMode(apt, { mode: 'scappa' }, by, 1e9);
    }
    const out = this.outside.has(apt) || this.onTheWay(apt);
    const ms = RES_PHONE_MS + (out ? RES_RUN_HOME_MS : 0);
    this.setMode(apt, { mode: 'telefona', target: by || undefined, at }, by, ms);
  }

  /** chi può fare qualcosa in questo appartamento: libero, di notte, e lì dentro davvero */
  insider(userId: string, apt: string) {
    const c = this.room.free(userId);
    if (!c || c.state.down || !RESIDENT_KEY.test(apt)) return null;
    return this.onTheWay(apt) ||
      this.outside.has(apt) ||
      this.room.world.openDoors.includes(aptOfKey(apt))
      ? c
      : null;
  }

  /** lo scotch: chi è a terra o ha le mani in alto resta legato per tutta la notte */
  tie(userId: string, apt: string) {
    const mode = this.room.world.rmode[apt]?.mode;
    if (!this.insider(userId, apt) || (mode !== 'a-terra' && mode !== 'mani-su')) return;
    if (!gearOf(this.room.gang, userId).equip.includes('scotch')) return;
    this.setMode(apt, { mode: 'legato' }, userId, 1e9);
    this.room.shops.useTool(userId, 'scotch');
  }

  /** una botta da dietro, in silenzio, mentre un compagno gli tiene puntata l'arma */
  ko(userId: string, apt: string) {
    const now = this.room.world.rmode[apt];
    if (!this.insider(userId, apt) || now?.mode !== 'mani-su' || now.target === userId) return;
    this.setMode(
      apt,
      { mode: 'a-terra', at: this.room.clients.get(userId)!.state.pos },
      userId,
      RES_KO_MS,
    );
  }

  setMode(apt: string, state: ResidentState | null, by: string, ms = 0) {
    if (state) this.breakShift(apt);
    if (state?.mode === 'mira') this.aimStart.set(apt, Date.now());
    // steso, preso in braccio o morto: l'arma gli cade lì (si può rubare)
    if (state && ['a-terra', 'morto', 'in-braccio'].includes(state.mode))
      this.dropGun(apt, state.at);
    if (!state || !['a-terra', 'morto', 'in-braccio'].includes(state.mode))
      delete this.room.world.bodies[bodyKey('casa', apt)];
    if (state) {
      this.room.world.rmode[apt] = state;
      this.rUntil.set(apt, { until: Date.now() + ms });
    } else {
      delete this.room.world.rmode[apt];
      this.rUntil.delete(apt);
    }
    this.room.broadcast({ t: 'rmode', apt, state, by });
  }

  /** disturbato prima di uscire o prima di essere a letto: l'orario salta, e per stanotte resta in casa, sveglio */
  private breakShift(key: string) {
    const { world } = this.room;
    if (!outingOf(world.lootSeed, key) || world.offShift?.includes(key)) return;
    if (this.where(key) === 'dorme') return;
    if (this.onTheWay(key)) this.outside.add(key);
    (world.offShift ??= []).push(key);
  }

  /** quando scade lo stato di un abitante, cosa fa dopo */
  private modeTimeout(apt: string, now: number) {
    const st = this.room.world.rmode[apt]!;
    const t = this.rUntil.get(apt)!;
    switch (st.mode) {
      case 'controlla':
        // non ha trovato niente: torna a letto e si riaddormenta piano piano
        this.setMode(apt, null, '');
        this.wake.set(apt, WAKE_STIR * 0.4);
        if (this.room.world.residents[apt] === 2)
          this.setLevel(apt, 1, '', this.room.alarm.lastNoise);
        return;
      case 'insegue':
        // ti ha perso di vista: va a vedere dove ti ha visto l'ultima volta
        return this.setMode(apt, { mode: 'controlla', at: st.at }, '', RES_SEARCH_MS);
      case 'telefona':
        // ha fatto in tempo: arriva la milizia
        this.room.alarm.level = 100;
        this.room.alarm.lastNoise = st.at ?? this.room.alarm.lastNoise;
        this.room.alarm.lastCall = 0;
        return this.setMode(apt, { mode: 'controlla', at: st.at }, '', RES_SEARCH_MS);
      case 'mani-su':
        // abbassata l'arma: il nonno e l'ubriaco che vi rincorrevano ricominciano, gli altri telefonano
        if (t.prev?.mode === 'mira' && t.prev.target) return this.aimAt(apt, t.prev.target, st.at);
        return t.prev?.mode === 'insegue'
          ? this.setMode(apt, t.prev, '', RES_CHASE_MS)
          : this.phone(apt, st.target ?? '', st.at);
      case 'mira':
        // chi era mirato non ha detto niente (uscito, chiuso, caduto la linea): va a vedere dove l'ha visto
        return this.setMode(apt, { mode: 'controlla', at: st.at }, '', RES_SEARCH_MS);
      case 'a-terra':
        // si rialza e va a telefonare: o lo legate, o spaccate il telefono, o gli puntate l'arma
        return this.phone(apt, '', st.at ?? this.room.alarm.lastNoise);
      default:
        t.until = now + 1e9;
    }
  }

  /** fermato mentre era per strada: lo si può legare anche lì, senza la porta aperta */
  private outside = new Set<string>();

  /** la famiglia della festa è fuori, fra gli invitati (client/src/game/party.ts): in casa non c'è nessuno */
  private atParty(key: string) {
    return aptOfKey(key) === partyVilla(this.room.world.lootSeed);
  }

  /** i fari della macchina in faccia alla villetta: il padre si sveglia (e chiama gli altri). Solo chi guida */
  headlights(userId: string, apt: string) {
    const c = this.room.free(userId);
    if (!c || typeof apt !== 'string') return;
    if (!isVilla(apt) || !APT_ID.test(apt) || this.atParty(apt)) return;
    if (this.room.car.seats[0] !== userId || this.room.car.dark) return;
    if (!residentRoll(this.room.world.lootSeed, apt) || this.room.world.residents[apt] === 2)
      return;
    if (this.helpless(apt)) return;
    this.setLevel(apt, 2, userId, this.room.car.pos);
  }

  /** rumore arrivato all'abitante di un appartamento: perde il sonno, si gira, si sveglia */
  disturb(userId: string, apt: string, amount: number) {
    const c = this.room.free(userId);
    if (!c || !RESIDENT_KEY.test(apt) || !(amount > 0) || this.atParty(apt)) return;
    const where = this.where(apt);
    if (where === 'via') return;
    const who = residentRoll(this.room.world.lootSeed, apt)?.kind;
    if (
      !who ||
      this.room.world.residents[apt] === 2 ||
      ['a-terra', 'morto', 'in-braccio'].includes(this.room.world.rmode[apt]?.mode ?? '')
    )
      return;
    const hot = this.room.world.hot.includes(buildingOf(apt)) ? 1.6 : 1;
    // chi è rientrato dal turno dorme come un sasso
    const deep = where === 'dorme' && outingOf(this.room.world.lootSeed, apt) ? DEEP_SLEEP : 1;
    const w =
      (this.wake.get(apt) ?? 0) +
      Math.min(amount, 10) * WAKE_RATE * RESIDENT_SENSE[who] * hot * deep;
    this.wake.set(apt, w);
    this.setLevel(
      apt,
      w >= 1 ? 2 : w >= WAKE_STIR ? 1 : (this.room.world.residents[apt] ?? 0),
      userId,
      c.state.pos,
    );
  }

  setLevel(apt: string, level: ResidentLevel, by: string, pos: Vec3, chained = false) {
    const was = this.room.world.residents[apt] ?? 0;
    if (level === was) return;
    this.chain.delete(apt);
    if (level) this.room.world.residents[apt] = level;
    else delete this.room.world.residents[apt];
    this.room.broadcast({ t: 'resident', apt, level, by });
    // si gira o si sveglia per un rumore: si alza con la luce e va a vedere
    if (level > was && !this.room.world.rmode[apt])
      this.setMode(apt, { mode: 'controlla', at: pos }, by, RES_SEARCH_MS);
    if (level !== 2) return;
    // villette: chi si sveglia chiama gli altri per nome, che si alzano uno dopo l'altro
    if (isVilla(aptOfKey(apt)) || isShiftHome(aptOfKey(apt))) {
      let n = 0;
      for (const k of residentKeys(this.room.world.lootSeed, aptOfKey(apt)))
        if (
          k !== apt &&
          this.room.world.residents[k] !== 2 &&
          !this.chain.has(k) &&
          this.where(k) !== 'via' &&
          !this.helpless(k)
        )
          this.chain.set(k, Date.now() + CHAIN_MS + CHAIN_STEP_MS * n++);
    }
    // chi si sveglia perché lo chiamano non grida di nuovo: il grido l'ha già fatto chi l'ha svegliato
    if (chained) return;
    // sveglio: la nonna urla dalla finestra e qualcuno chiama la milizia, il nonno e l'ubriaco gridano
    const who = residentRoll(this.room.world.lootSeed, apt)?.kind;
    this.room.alarm.raise(
      who === 'nonna' ? 32 : who === 'madre' || who === 'moglie' ? 25 : who === 'ubriaco' ? 20 : 15,
    );
    // chi l'ha svegliato: si scrive sempre
    if (who) this.room.alarm.blame(by, 'sveglia', BLAME_MIN, who);
    this.room.alarm.lastNoise = pos;
    this.room.alarm.lastShout = Date.now();
    this.room.broadcast({ t: 'shout', pos });
  }

  /** chi ha finito quello che faceva passa ad altro */
  tickModes(now: number) {
    for (const [apt, t] of this.rUntil) if (now >= t.until) this.modeTimeout(apt, now);
  }

  /** il sonno: chi è chiamato dagli altri si sveglia, chi si era girato nel letto si riaddormenta */
  tickSleep(now: number, dt: number) {
    // villette: quelli chiamati dagli altri si svegliano
    for (const [k, at] of this.chain)
      if (now >= at) {
        this.chain.delete(k);
        if (this.helpless(k)) continue;
        this.wake.set(k, 1);
        this.setLevel(k, 2, '', this.room.alarm.lastNoise, true);
      }
    // se torna il silenzio, si riaddormenta
    for (const [apt, w] of this.wake) {
      if (this.room.world.residents[apt] === 2) continue;
      if (this.room.world.rmode[apt]) continue; // in giro per casa: non si riaddormenta finché non torna a letto
      const n = Math.max(0, w - WAKE_DECAY * dt);
      this.wake.set(apt, n);
      if (this.room.world.residents[apt] === 1 && n < WAKE_STIR * 0.5)
        this.setLevel(apt, 0, '', this.room.alarm.lastNoise);
    }
  }

  /** a terra, morto, in braccio a qualcuno o legato */
  private helpless(key: string) {
    return ['a-terra', 'morto', 'in-braccio', 'legato'].includes(
      this.room.world.rmode[key]?.mode ?? '',
    );
  }
}
