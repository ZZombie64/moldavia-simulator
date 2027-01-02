import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { MILITIA_DELAY, NAVI_SHORE_X, type NpcState, type Vec3, type Weapon } from '@game/shared';
import type { ShotTarget } from '../combat/shooting';
import { createPursuers } from './militia/driving';
import { createEyes } from './militia/eyes';
import {
  ARRIVE_SPEED,
  type Crew,
  DOWN_TIME,
  LOSE_AFTER,
  type MilitiaDeps,
  PARTNER,
  RAID,
  type Sim,
  TYRE,
  carSpot,
  crewOf,
  roadEnds,
  wayOut,
} from './militia/kit';
import { createPatrols } from './militia/patrols';
import { createPuppets } from './militia/puppets';
import { createSquad } from './militia/squad';
import { createWalkers } from './militia/walking';

// La milizia. Il client del capo la simula con la fisica vera della città (muri, scale,
// linea di vista) e manda lo stato al server; gli altri la vedono dagli snapshot.
// Arriva guidando dal bordo del quartiere dove qualcuno ha fatto rumore, perlustra a piedi, insegue
// chi vede (in macchina, se la banda scappa in macchina), arresta. Insegue l'ultimo punto in cui ha
// visto qualcuno, non dove sta davvero: chi gira l'angolo e sparisce la semina.

/** colpito dalla pistola resta giù di più; al secondo colpo, o con la doppietta, non si rialza fino all'alba */
const SHOT_TIME = 9;
const SHOT_HURT: Record<Weapon, number> = {
  pistola: 1,
  fucile: 2,
  piombini: 0,
  pistola9: 1,
  mitra9: 1,
};
/** nella fuga dalla banca reggono come i militi in piazza: contano i danni veri, come sul server (heist.ts) */
const RAID_HURT = { auto: 26, single: 36 };
/** quanto prima della scadenza spunta al bordo del quartiere: dipende dalla strada che deve fare */
const DRIVE_IN = { min: 9, max: 16 };

/** come si parcheggia: lungo la strada (davanti = -z), un po' storta */
const CAR_YAW = 0.15;
/** un rinforzo chiesto per radio a inseguimento cominciato: quanto ci mette a spuntare (ms) */
const BACKUP_DELAY = 2500;

export function createMilitia(d: MilitiaDeps) {
  const squad = createSquad(d);
  const {
    crews,
    crewSims,
    removeSim,
    rideOf,
    trail,
    sims,
    done,
    spawnSim,
    board,
    st,
    raid,
    follow,
    alight,
  } = squad;
  const patrols = createPatrols(d, squad);
  const { removeCar, placeCar, feel, skid, lights, cars, rollCars, flash, tyres } = patrols;
  const puppets = createPuppets(d, squad, patrols);
  const { visual, visuals, dropVisual, animate, officers } = puppets;
  const eyes = createEyes(d, squad, patrols);
  const { noteHiding, lookFor } = eyes;
  const pursuers = createPursuers(d, squad, eyes);
  const {
    newDrive,
    tipOff,
    spot,
    roadLength,
    quarries,
    stepPlans,
    stepCrew,
    stepQuarries,
    spreadCars,
    stepBar,
  } = pursuers;
  const walkers = createWalkers(d, squad, patrols, puppets, eyes, pursuers);
  const { stepSim } = walkers;
  /** dove parcheggerà chi è stato chiamato (serve al capo nuovo, se il vecchio cade a metà strada) */
  const spots = new Map<string, { spot: THREE.Vector3; call: THREE.Vector3 }>();
  const timers: number[] = [];

  /** nella fuga dalla banca ne arrivano tante: chi è fuori combattimento, lontano dagli occhi, si porta via (e la strada si libera) */
  function sweep(dt: number) {
    for (const c of [...crews.values()]) {
      const men = crewSims(c);
      if (c.gone || men.some((s) => !s.out)) continue;
      c.deadT += dt;
      const near = d.players().some((p) => Math.hypot(p.pos[0] - c.pos.x, p.pos[2] - c.pos.z) < 30);
      if (c.deadT < 10 || (near && c.deadT < 45)) continue;
      c.gone = true;
      for (const s of men) removeSim(s);
    }
  }

  /** la barra del mezzo che questo agente sta inseguendo, se è al volante */
  const barOf = (s: Sim) => {
    const r = s.seat === 0 ? rideOf(s.chasing) : undefined;
    return r ? Math.round(trail(r.key).bar * 100) / 100 : 0;
  };

  /** cosa si legge in faccia a un agente: chi intravede, e dove vi ha persi (chi guida: dove ha visto il mezzo) */
  const mind = (s: Sim): Pick<NpcState, 'doubt' | 'spot'> => {
    const q = s.seat === 0 ? s.crew.drive?.quarry : null;
    const last =
      q && q.lost > 1.5 ? (q.trail[q.trail.length - 1] ?? q) : s.seat === null ? s.lastSeen : null;
    return {
      doubt: s.doubt?.live ? { id: s.doubt.id, n: Math.round(s.doubt.n * 50) / 50 } : undefined,
      spot: last && s.mode !== 'leave' ? [Math.round(last.x), Math.round(last.z)] : undefined,
    };
  };

  /** quello che ha simulato il capo, su macchine e pupazzi */
  function show() {
    for (const c of crews.values())
      if (c.gone) removeCar(c.id);
      else placeCar(c.id, c.pos, c.yaw);
    for (const s of sims.values()) {
      const v = visual(s.id);
      v.target.copy(s.pos);
      v.yaw = s.yaw;
      v.mode = s.mode;
      v.out = s.out;
      if (v.seat !== null && s.seat === null) v.obj.position.copy(s.pos);
      v.seat = s.seat;
      v.lost = s.seat === 0 && (s.crew.drive?.quarry?.lost ?? 0) > 1.5;
      v.prey = s.mode === 'chase' ? s.chasing : null;
      v.bar = barOf(s);
      const m = mind(s);
      v.doubt = m.doubt ?? null;
      v.spot = m.spot ?? null;
    }
    for (const id of [...visuals.keys()]) if (!sims.has(id)) dropVisual(id);
  }

  /** dieci volte al secondo lo stato di tutti va al server */
  let sendIn = 0;
  function report(dt: number) {
    sendIn -= dt;
    if (sendIn <= 0) {
      sendIn = 0.1;
      d.send(
        [...sims.values()].map((s) => ({
          id: s.id,
          pos: [s.pos.x, s.pos.y, s.pos.z],
          yaw: s.yaw,
          mode: s.mode,
          push: s.mode === 'down' && s.push ? (s.push.toArray() as Vec3) : undefined,
          out: s.out || undefined,
          car: s.crew.gone ? undefined : { pos: s.crew.pos.toArray() as Vec3, yaw: s.crew.yaw },
          seat: s.seat ?? undefined,
          lost: (s.seat === 0 && (s.crew.drive?.quarry?.lost ?? 0) > 1.5) || undefined,
          bar: barOf(s) || undefined,
          prey: (s.mode === 'chase' && s.chasing) || undefined,
          ...mind(s),
        })),
      );
    }
  }

  /** gli agenti visti dagli altri finché non ero il capo: se il capo cade, riparto da qui */
  let inherited: NpcState[] = [];
  function adopt(npcs: NpcState[]) {
    for (const n of npcs) {
      if (sims.has(n.id) || done.has(n.id)) continue;
      const at = new THREE.Vector3(...n.pos);
      const cid = crewOf(n.id);
      let c = crews.get(cid);
      if (!c) {
        const pos = n.car ? new THREE.Vector3(...n.car.pos) : at.clone();
        const s = spots.get(cid) ?? { spot: pos.clone(), call: pos.clone() };
        c = {
          id: cid,
          pos,
          yaw: n.car?.yaw ?? CAR_YAW,
          spot: s.spot,
          call: s.call,
          drive: null,
          gone: !n.car,
          flats: 0,
          skid: { x: 0, z: 0, spin: 0 },
          dents: 0,
          deadT: 0,
        };
        crews.set(cid, c);
      }
      const s = spawnSim(
        n.id,
        at,
        at,
        c,
        n.mode === 'chase' && n.seat === undefined ? 'search' : n.mode,
        n.yaw,
      );
      s.out = !!n.out;
      if (n.seat === undefined) continue;
      board(s);
      if (c.drive) continue;
      if (n.mode === 'arrive') newDrive(c, 'arrive', c.spot);
      else if (n.mode === 'leave') newDrive(c, 'leave', wayOut(c.pos));
      else {
        const dv = newDrive(c, 'hunt', c.pos);
        const prey = n.prey ? d.players().find((p) => p.id === n.prey) : undefined;
        if (prey) tipOff(dv, spot(prey.id, new THREE.Vector3(...prey.pos), 1.5));
      }
    }
  }

  return {
    lights,
    /** qualcuno ha chiamato: la macchina arriva dopo MILITIA_DELAY secondi */
    onCall(id: string, pos: Vec3, backup = false) {
      const spot = carSpot(pos);
      spot.y = d.nav.heightAt(spot.x, spot.z);
      const call = new THREE.Vector3(...pos);
      spots.set(id, { spot, call });
      const road = Math.min(...roadEnds(spot).map((e) => roadLength(e.at, spot)));
      const lead = THREE.MathUtils.clamp(road / ARRIVE_SPEED + 3, DRIVE_IN.min, DRIVE_IN.max);
      timers.push(
        window.setTimeout(
          () => {
            if (!d.isHost() || sims.has(id) || done.has(id)) return;
            // spunta in fondo alla strada, dal capo più comodo dove non c'è nessuno a guardare
            const { at, yaw } = roadEnds(spot)
              .map((end) => {
                const watched = d
                  .players()
                  .some((q) => Math.hypot(q.pos[0] - end.at.x, q.pos[2] - end.at.z) < 50);
                const len = roadLength(end.at, spot);
                // ne è appena entrata un'altra da lì: meglio dall'altra parte
                const busy = [...crews.values()].some(
                  (o) => !o.gone && o.pos.distanceTo(end.at) < 25,
                );
                return {
                  ...end,
                  k: len + (watched ? 500 : 0) + (len < 70 ? 250 : 0) + (busy ? 200 : 0),
                };
              })
              .sort((a, b) => a.k - b.k)[0]!;
            const c: Crew = {
              id,
              pos: at,
              yaw,
              spot,
              call,
              drive: null,
              gone: false,
              flats: 0,
              skid: { x: 0, z: 0, spin: 0 },
              dents: 0,
              deadT: 0,
            };
            crews.set(id, c);
            newDrive(c, 'arrive', spot).wheel.speed = ARRIVE_SPEED;
            board(spawnSim(id, at, call, c, 'arrive', yaw));
            board(spawnSim(id + PARTNER, at, call, c, 'arrive', yaw));
            // un inseguimento già in corso: sanno dalla radio chi e dove
            const q = [...quarries.values()]
              .filter((o) => o.byCar && o.lost < LOSE_AFTER)
              .filter((o) => o.x > NAVI_SHORE_X === at.x > NAVI_SHORE_X)
              .sort(
                (a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z),
              )[0];
            const who = q && st.rides.find((o) => o.key === q.key)?.occupants[0];
            if (q && who && (backup || raid())) {
              tipOff(c.drive!, q);
              for (const s of crewSims(c)) s.chasing = who;
            }
          },
          raid()
            ? RAID.delay
            : backup
              ? BACKUP_DELAY
              : (MILITIA_DELAY + d.extraDelay - lead) * 1000,
        ),
      );
    },
    /** dallo snapshot: per chi non è il capo, e per il capo nuovo che eredita gli agenti */
    applySnapshot(npcs: NpcState[]) {
      if (d.isHost()) {
        adopt(npcs);
        return;
      }
      inherited = npcs;
      const seen = new Set<string>();
      const parked = new Set<string>();
      for (const n of npcs) {
        seen.add(n.id);
        const v = visual(n.id);
        if (v.obj.position.lengthSq() === 0) v.obj.position.set(...n.pos);
        v.target.set(...n.pos);
        v.yaw = n.yaw;
        if (n.push && v.mode !== 'down') v.push = new THREE.Vector3(...n.push);
        v.mode = n.mode;
        v.out = !!n.out;
        // sceso (o tirato giù) dalla macchina: si vede subito accanto, non dentro
        if (v.seat !== null && n.seat === undefined) v.obj.position.copy(v.target);
        v.seat = n.seat ?? null;
        v.lost = !!n.lost;
        v.bar = n.bar ?? 0;
        v.prey = n.prey ?? null;
        v.doubt = n.doubt ?? null;
        v.spot = n.spot ?? null;
        if (n.car) {
          placeCar(crewOf(n.id), new THREE.Vector3(...n.car.pos), n.car.yaw);
          parked.add(crewOf(n.id));
        }
      }
      for (const id of [...visuals.keys()]) if (!seen.has(id)) dropVisual(id);
      for (const id of [...cars.keys()]) if (!parked.has(id)) removeCar(id);
    },
    update(dt: number) {
      st.clock += dt;
      if (d.isHost()) {
        if (inherited.length) {
          adopt(inherited);
          inherited = [];
        }
        feel(crews.values());
        follow(dt);
        stepPlans(dt);
        for (const c of [...crews.values()]) stepCrew(c, dt);
        stepQuarries(dt);
        spreadCars();
        skid(crews.values(), dt);
        stepBar(dt);
        noteHiding();
        for (const s of [...sims.values()]) stepSim(s, dt);
        if (raid()) sweep(dt);
        show();
        report(dt);
      }
      rollCars(dt);
      animate(dt);
      flash();
    },
    /** solo il capo: l'agente va a terra (investito, colpito) */
    knock(id: string, push: THREE.Vector3) {
      const s = sims.get(id);
      if (!d.isHost() || !s || s.mode === 'down' || s.seat !== null) return false;
      s.mode = 'down';
      s.climb = null;
      s.downT = DOWN_TIME;
      s.chasing = null;
      s.collider.setEnabled(false);
      s.push = push.clone();
      visual(id).push = push.clone();
      return true;
    },
    /**
     * Solo il capo: un colpo d'arma. Vale anche per chi è al volante (cade fuori dalla macchina) e per
     * chi è già a terra. Due di pistola o uno di doppietta e per stanotte è fuori. Nella fuga dalla banca invece resta in
     * piedi, e al volante, finché ha vita: prima il primo colpo stendeva chiunque [Phil, 25 dicembre]
     */
    shoot(id: string, weapon: Weapon, push: (at: THREE.Vector3) => THREE.Vector3) {
      if (id.includes(TYRE)) {
        const c = crews.get(id.split(TYRE)[0]!);
        if (d.isHost() && c && !c.gone) c.flats++;
        return;
      }
      const s = sims.get(id);
      if (!d.isHost() || !s || s.out) return;
      s.hp -= raid()
        ? weapon === 'mitra9'
          ? RAID_HURT.auto
          : RAID_HURT.single
        : SHOT_HURT[weapon];
      s.out = s.hp <= 0;
      if (raid() && !s.out && s.mode !== 'down') return;
      if (s.seat !== null) {
        alight(s);
        const v = visual(id);
        v.seat = null;
        v.obj.position.copy(s.pos);
      }
      this.knock(id, push(s.pos));
      s.downT = SHOT_TIME;
    },
    /** preso ma ancora in piedi: la botta si vede, su ogni schermo */
    flinch(id: string, dir: THREE.Vector3) {
      visuals.get(id)?.jolt.addScaledVector(dir, 0.16).setY(0).clampLength(0, 0.25);
    },
    /** chi è a terra: il suo ragdoll (il Forte può tirarlo su) */
    rag: (id: string) => visuals.get(id)?.rag ?? null,
    downed: () =>
      [...visuals.entries()].filter(([, v]) => v.rag).map(([id, v]) => ({ id, pos: v.rag!.torso })),
    /** il capo: lanciato dal Forte, resta steso per tanto; dead: da troppo in alto, per stanotte è fuori */
    stun(id: string, seconds: number, dead = false) {
      const s = sims.get(id);
      if (!d.isHost() || !s || s.mode !== 'down') return;
      s.downT = Math.max(s.downT, seconds);
      if (dead) s.out = true;
    },
    /** dove mirare agli agenti: in piedi, al volante, o a terra se possono ancora rialzarsi */
    shotTargets(): ShotTarget[] {
      return [...(raid() ? tyres() : []), ...(d.street?.() ?? []), ...officers()];
    },
    /** dov'è (occhi) l'agente con questo id: da lì partono i suoi colpi */
    gunOf(id: string) {
      const v = visuals.get(id);
      // seduto spara sopra il tetto: dentro, il colpo si fermerebbe sulla sua lamiera
      return v && !v.rag
        ? v.obj.position.clone().setY(v.obj.position.y + (v.seat === null ? 1.45 : 1.8))
        : null;
    },
    /** un agente o una volante: chi è accerchiato in macchina non ci si ripara dietro */
    isTheirs: (c: RAPIER.Collider) => {
      const h = c.parent()?.handle;
      return (
        [...sims.values()].some((o) => o.collider.handle === c.handle) ||
        [...cars.values()].some((o) => o.solid.body.handle === h)
      );
    },
    /** il corpo della sua volante: non lo ripara dai propri colpi */
    bodyOf: (id: string) => cars.get(crewOf(id))?.solid.body.handle,
    /** per i test da console */
    crews: () =>
      [...crews.values()].map((c) => ({ id: c.id, flats: c.flats, dents: c.dents, gone: c.gone })),
    /** gli agenti in piedi, per vedere chi viene investito o centrato dalla roba */
    targets() {
      return [...visuals.entries()]
        .filter(([, v]) => !v.rag && v.seat === null)
        .map(([id, v]) => ({ id, pos: v.obj.position }));
    },
    /** per i test da console: cosa si vede di ogni agente */
    visuals: () =>
      [...visuals.entries()].map(([id, v]) => ({
        id,
        visible: v.obj.visible,
        mode: v.mode,
        rag: !!v.rag,
        seat: v.seat,
        lost: v.lost,
        car: cars.get(crewOf(id))?.obj.position.toArray(),
      })),
    /** per i test da console */
    sims: () =>
      [...sims.values()].map((s) => ({
        id: s.id,
        mode: s.mode,
        chasing: s.chasing,
        pos: s.pos.toArray(),
        yaw: s.yaw,
        path: s.path.length,
        seen: lookFor(s)?.id ?? null,
        seat: s.seat,
        car: s.crew.pos.toArray(),
        drive: s.crew.drive && {
          why: s.crew.drive.why,
          t: s.crew.drive.t,
          lost: s.crew.drive.quarry?.lost ?? 0,
          speed: s.crew.drive.wheel.speed,
          role: s.crew.drive.wheel.role,
          goal: s.crew.drive.wheel.goal,
          hold: s.crew.drive.hold,
        },
      })),
    /** la barra dell'arresto (0..1) del mezzo su cui sono questi giocatori */
    arrestBar(on: string[]): number {
      let m = 0;
      for (const v of visuals.values()) if (v.prey && on.includes(v.prey)) m = Math.max(m, v.bar);
      return m;
    },
    /** chi mi sta guardando senza ancora riconoscermi: il più sicuro (il punto di domanda a schermo) */
    watcher(me: string) {
      let best: { aware: number; chasing: boolean; pos: THREE.Vector3 } | null = null;
      for (const v of visuals.values())
        if (v.doubt?.id === me && v.doubt.n > (best?.aware ?? 0.05))
          best = { aware: v.doubt.n, chasing: false, pos: v.obj.position };
      return best;
    },
    /** dove vi hanno visti l'ultima volta, per la cartina (uno per posto) */
    lastSpots() {
      const out = new Map<string, { x: number; z: number }>();
      for (const v of visuals.values())
        if (v.spot && !v.out)
          out.set(`${v.spot[0] >> 3},${v.spot[1] >> 3}`, { x: v.spot[0], z: v.spot[1] });
      return [...out.values()];
    },
    /** quanto è vicino il più vicino degli agenti a piedi che inseguono qualcuno (m; Infinity se nessuno) */
    closest(p: THREE.Vector3) {
      let d = Infinity;
      for (const v of visuals.values())
        if (v.mode === 'chase' && v.seat === null && !v.rag)
          d = Math.min(d, v.obj.position.distanceTo(p));
      return d;
    },
    /** una macchina della milizia insegue uno di questi (chi è sul mio mezzo)? «lost»: l'ha perso di vista, per ora */
    pursuit(on: string[]): 'chase' | 'lost' | null {
      const at = [...visuals.values()].filter(
        (v) => v.seat === 0 && v.mode === 'chase' && !!v.prey && on.includes(v.prey),
      );
      return at.length ? (at.every((v) => v.lost) ? 'lost' : 'chase') : null;
    },
    /** posizioni degli agenti (per la vicinanza sul HUD) */
    positions(): THREE.Vector3[] {
      return [...visuals.values()].filter((v) => !v.out).map((v) => v.obj.position);
    },
    dispose() {
      timers.forEach((t) => clearTimeout(t));
      for (const s of [...sims.values()]) removeSim(s);
      for (const id of [...visuals.keys()]) dropVisual(id);
      for (const id of [...cars.keys()]) removeCar(id);
    },
  };
}

export type Militia = ReturnType<typeof createMilitia>;
