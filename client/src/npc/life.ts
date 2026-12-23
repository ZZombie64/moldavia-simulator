import * as THREE from 'three';
import { mulberry32 } from '@game/shared';
import { sfx } from '../audio/sfx';
import type { RGB } from '../render/clay';
import { assetMesh } from '../assets';
import type { Kind } from '../assets/catalog/persone/persone';
import type { DogLook, PersonLook } from '../characters/ragdoll';
import type { City } from '../world/city/city';
import { TRAFFIC } from '../world/city/plan';
import {
  BENCHES,
  CASTLES,
  CATS,
  DOMINOS,
  DUMPSTERS,
  FLOCKS,
  FOOTWAYS,
  SANDBOXES,
  STALLS,
  STRAYS,
  SWINGS,
} from '../world/city/places';
import { SHELTERS } from '../world/city/quartiere-ovest';
import type { Line } from '../world/city/roads';
import type { Physics } from '../world/physics';
import { SEDAN } from '../assets/catalog/veicoli/berlina';
import { PATROLS } from './militia';
import { createTraffic, LANE, overlap, type Obstacle, type Vehicle } from './traffic';
import { createWobble, type Wobble } from '../characters/wobble';

// La vita del quartiere, solo da vedere (non tocca il gioco): di giorno passanti, nonne sulle panchine,
// pensionati al domino, bambini alle giostre, macchine e filobus; sempre cani randagi, gatti e piccioni;
// di notte un paio di ubriachi. Tutto segue l'orologio del server (setClock), così ogni giocatore vede la
// stessa scena; chi viene steso (macchina, armi) passa da un messaggio. Gatti e piccioni fanno da sé.

/** Una persona di plastilina (libreria: persona), piedi a y = 0 e faccia verso -z. Con seatY è seduta. */
function person(kind: Kind, rnd: () => number, seatY?: number) {
  return personRig(kind, rnd, seatY).group;
}
/** con le gambe e le braccia che si muovono (tags), per chi cammina */
function personRig(kind: Kind, rnd: () => number, seatY?: number) {
  return assetMesh('persona', { variant: kind, rnd, n: seatY ?? -1 });
}

function dog(rnd: () => number) {
  const m = assetMesh('cane', { rnd });
  return { g: m.group, tail: m.tags.coda! };
}

const cat = (rnd: () => number) => assetMesh('gatto', { rnd }).group;
const pigeon = () => assetMesh('piccione').group;

const CAR_COLORS: RGB[] = [
  [0.82, 0.78, 0.66],
  [0.86, 0.86, 0.84],
  [0.45, 0.1, 0.12],
  [0.45, 0.6, 0.75],
  [0.38, 0.42, 0.25],
  [0.65, 0.45, 0.15],
  [0.2, 0.3, 0.5],
];

/** Macchina in movimento: muso verso +x. I fari sono un pezzo a parte, accesi solo la sera. */
function movingCar(c: RGB) {
  const m = assetMesh('berlina', { variant: 'in-strada', colors: { carrozzeria: c } });
  return { g: m.group, lamps: m.tags.luci! };
}

/** Filobus crema e blu: muso verso +x, le aste salgono ai fili sopra il centro del viale. */
function trolleybus(laneZ: number) {
  return assetMesh('filobus', { n: laneZ }).group;
}

const wrap = (v: number, a: number, b: number) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));

/** mezza macchina della banda, per sapere se una del traffico ci è finita dentro */
const POINT = { hl: 0.01, hw: 0.01 };
const GANG_SIZE = { hl: SEDAN.L / 2, hw: SEDAN.W / 2 };

/** un pezzo di marciapiede o di vialetto che qualcuno percorre */
interface Beat {
  line: Line;
  s0: number;
  len: number;
  off: number;
  /** quanto è rialzato */
  y: number;
}

export function createLife(scene: THREE.Scene, city: City, phys: Physics) {
  const rnd = mulberry32(0x11fe);
  const { roads } = city.plan;
  const root = new THREE.Group();
  scene.add(root);
  const add = <T extends THREE.Object3D>(o: T) => (root.add(o), o);

  // ---- passanti sui marciapiedi e sui vialetti dei cortili (avanti e indietro)
  interface Walker {
    o: THREE.Object3D;
    /** avanti e indietro lungo la linea, da s0 per len metri, off metri di lato */
    path: Beat;
    speed: number;
    phase: number;
    minDay: number;
    maxDay: number;
    drunk: boolean;
    singIn: number;
    wobble: Wobble;
    /** investito: a terra (ragdoll, lo fa main) fino a quest'ora */
    downUntil: number;
    kind: Kind;
    /** col suo seme si rifà identico per il ragdoll */
    seed: number;
    /** scarto per la macchina che arriva: dove si butta, quanto è spostato, per quanto ancora */
    dodgeTo: THREE.Vector3;
    dodge: THREE.Vector3;
    dodgeT: number;
    /** paralizzato dalla paura (non si scansa): fermo per qualche istante */
    frozen: number;
    /** un bambino sparito nel fumo rosso: fino al giorno o alla notte nuova */
    gone?: boolean;
  }
  const walkers: Walker[] = [];
  const beats: Beat[] = [];
  roads.lines.forEach((line, i) => {
    const { w, walk } = roads.roads[i]!;
    if (!walk) return;
    for (const [a, b] of roads.stretches(i))
      if (b - a >= 22)
        for (const side of [-1, 1])
          beats.push({ line, s0: a + 1, len: b - a - 2, off: side * (w / 2 + 0.6), y: 0.12 });
  });
  // senza marciapiede: le stradine, tenendosi da una parte, e i sentieri
  for (const line of FOOTWAYS) {
    const i = roads.lines.indexOf(line);
    if (i < 0) beats.push({ line, s0: 0.5, len: line.len - 1, off: 0, y: 0 });
    else
      for (const [a, b] of roads.stretches(i))
        if (b - a >= 22)
          for (const side of [-1, 1])
            beats.push({ line, s0: a + 1, len: b - a - 2, off: side * 0.9, y: 0.04 });
  }
  /** uno a caso, i pezzi lunghi più spesso: così la gente si spande pari */
  const total = beats.reduce((n, b) => n + b.len, 0);
  const someBeat = () => {
    let k = rnd() * total;
    return beats.find((b) => (k -= b.len) < 0) ?? beats[0]!;
  };
  const kinds: Kind[] = [
    'nonna',
    'nonno',
    'uomo',
    'uomo',
    'donna',
    'donna',
    'bimbo',
    'operaio',
    'studente',
    'fazzoletto',
    'prete',
    'postina',
    'tuta',
  ];
  const addWalker = (path: Beat, kind: Kind, drunk = false, night = false) => {
    const seed = Math.floor(rnd() * 1e9);
    const rig = personRig(kind, mulberry32(seed));
    walkers.push({
      wobble: createWobble(rig.tags),
      downUntil: 0,
      kind,
      dodgeTo: new THREE.Vector3(),
      dodge: new THREE.Vector3(),
      dodgeT: 0,
      frozen: 0,
      seed,
      o: add(rig.group),
      path,
      speed: drunk
        ? 0.6
        : kind === 'nonna' || kind === 'fazzoletto'
          ? 0.7
          : kind === 'bimbo'
            ? 1.6
            : 1 + rnd() * 0.4,
      phase: rnd() * 2,
      minDay: drunk || night ? -1 : 0.2 + rnd() * 0.7,
      maxDay: drunk ? 0.25 : night ? 0.35 : 2,
      drunk,
      singIn: 5 + rnd() * 20,
    });
  };
  for (let i = 0; i < 38; i++) addWalker(someBeat(), kinds[Math.floor(rnd() * kinds.length)]!);
  for (let i = 0; i < 3; i++) addWalker(someBeat(), 'uomo', true);
  // di notte: chi torna dal turno in fabbrica, chi va al forno a prendere il pane all'alba
  for (const k of ['operaio', 'uomo', 'donna', 'nonno', 'operaio'] as Kind[])
    addWalker(someBeat(), k, false, true);

  // ---- gente seduta: nonne sulle panchine, domino, bambini alle giostre
  interface Sitter {
    o: THREE.Object3D;
    baseY: number;
    yaw: number;
    minDay: number;
    phase: number;
    swing?: boolean;
    run?: { cx: number; cz: number; r: number };
    /** un bambino sparito nel fumo rosso: fino al giorno o alla notte nuova */
    gone?: boolean;
    kid?: boolean;
  }
  const sitters: Sitter[] = [];
  const sit = (
    o: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    yaw: number,
    minDay: number,
    extra: Partial<Sitter> = {},
  ) => {
    o.position.set(x, y, z);
    o.rotation.y = yaw;
    add(o);
    sitters.push({ o, baseY: y, yaw, minDay, phase: rnd() * 10, ...extra });
  };
  const playAt: THREE.Vector3[] = [];
  const dominoAt: THREE.Vector3[] = [];
  /** quota a cui ci si siede o si sta in piedi lì */
  const ground = (x: number, z: number) => city.heightAt(x, z);
  /** i modelli guardano verso +x, le persone verso -z */
  const facing = (yaw: number) => yaw - Math.PI / 2;
  // nonne sulle panchine, a spettegolare
  for (const [x, z, yaw] of BENCHES)
    for (const k of [-0.45, 0.45])
      if (rnd() < 0.8)
        sit(
          person('nonna', rnd, 0.45),
          x + Math.sin(yaw) * k,
          ground(x, z),
          z + Math.cos(yaw) * k,
          facing(yaw),
          0.45,
        );
  // e sotto le tettoie dei portoni, sulla panca col tappeto (blender/citta/quartiere_ovest.py)
  for (const [x, z, yaw] of SHELTERS)
    for (const k of [-0.75, -0.1])
      if (rnd() < 0.55)
        sit(
          person('nonna', rnd, 0.45),
          x - 0.55 * Math.cos(yaw) + Math.sin(yaw) * k,
          ground(x, z) + 0.05,
          z + 0.55 * Math.sin(yaw) + Math.cos(yaw) * k,
          facing(yaw),
          0.45,
        );
  // domino: quattro pensionati attorno al tavolo
  for (const [x, z] of DOMINOS) {
    for (const s of [-1, 1])
      for (const dx of [-0.4, 0.4])
        sit(
          person('nonno', rnd, 0.25),
          x + dx,
          ground(x, z),
          z + s * 0.9,
          s < 0 ? Math.PI : 0,
          0.35,
        );
    dominoAt.push(new THREE.Vector3(x, 0.8, z));
  }
  // altalena: il bambino oscilla attorno alla sbarra
  const seats: { o: THREE.Object3D; pivot: THREE.Object3D }[] = [];
  for (const [x, z, yaw] of SWINGS) {
    const pivot = new THREE.Group();
    // catene e sedile (il pezzo `dondolo`: il telaio lo mette courtyards.ts) vanno con lui, e restano lì anche la notte
    const chains = assetMesh('altalena').tags['dondolo'];
    if (chains) {
      const o = new THREE.Group();
      const turn = new THREE.Group();
      turn.rotation.y = yaw;
      chains.position.set(0, 0, 0);
      turn.add(chains);
      o.add(turn);
      o.position.set(x, ground(x, z) + 2.5, z);
      scene.add(o);
      seats.push({ o, pivot });
    }
    const kid = person('bimbo', rnd, 0);
    kid.position.set(0, -1.91, 0);
    pivot.add(kid);
    sit(pivot, x, ground(x, z) + 2.5, z, 0, 0.45, { swing: true, kid: true });
  }
  // sabbiera, e due che corrono attorno al castello
  for (const [x, z] of SANDBOXES)
    sit(person('bimbo', rnd, 0.25), x, ground(x, z), z, rnd() * 6, 0.45, { kid: true });
  for (const [x, z] of CASTLES) {
    for (let k = 0; k < 2; k++)
      sit(person('bimbo', rnd), x, ground(x, z), z, 0, 0.45, {
        run: { cx: x, cz: z, r: 2.6 + k * 1.2 },
        kid: true,
      });
    playAt.push(new THREE.Vector3(x - 3, 1, z));
  }

  // venditori dietro ai banchi del mercato; la venditrice di semi c'è sempre
  let stall = 0;
  for (const [x, z, yaw] of STALLS) {
    const k = rnd() - 0.5;
    sit(
      person(stall++ === 1 ? 'semi' : rnd() < 0.6 ? 'nonna' : 'uomo', rnd),
      x - Math.cos(yaw) * 0.95 + Math.sin(yaw) * k,
      ground(x, z),
      z + Math.sin(yaw) * 0.95 + Math.cos(yaw) * k,
      facing(yaw),
      0.4,
    );
  }

  // ---- macchine e filobus
  // dove stanno e chi frena davanti a chi lo decide npc/traffic.ts; qui i modelli e i corpi solidi
  const traffic = createTraffic(roads, TRAFFIC);
  const cars = traffic.vehicles.map((v) => {
    const { g, lamps } = v.bus
      ? { g: trolleybus(LANE), lamps: null }
      : movingCar(CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)]!);
    const { RAPIER, world } = phys;
    const tall = v.bus ? 1.35 : 0.62;
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0),
    );
    const collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(v.trip.size.hl, tall, v.trip.size.hw - 0.05),
      body,
    );
    collider.setEnabled(false);
    g.visible = false;
    return { v, o: add(g), lamps, body, collider, y: tall + (v.bus ? 0.4 : 0.2), solid: false };
  });
  const carOf = new Map<Vehicle, (typeof cars)[number]>(cars.map((c) => [c.v, c]));

  // ---- animali
  const dogs = Array.from({ length: 5 }, (_, i) => {
    // il pelo: un numero solo, così il suo ragdoll è dello stesso colore
    const coat = rnd();
    const d = dog(() => coat);
    add(d.g);
    const c = STRAYS[i % STRAYS.length]!;
    return {
      ...d,
      c,
      k1: 0.05 + rnd() * 0.04,
      k2: 0.04 + rnd() * 0.04,
      p: rnd() * 10,
      barkCd: 0,
      coat,
      /** a terra: al suo posto c'è il ragdoll (npc/streetBodies.ts) */
      down: false,
      last: new THREE.Vector3(),
    };
  });
  /**
   * un randagio non passa attraverso pali, lampioni e panchine che ha sul suo giro: lo si mette fuori, di lato.
   * Solo roba ferma (uguale per tutti), così ognuno lo vede nello stesso posto
   */
  const dogBox = new phys.RAPIER.Cuboid(0.35, 0.2, 0.35);
  const NO_TURN = { x: 0, y: 0, z: 0, w: 1 };
  const STILL_ONLY =
    phys.RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC |
    phys.RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC |
    phys.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;
  const dodge = (at: THREE.Vector3) => {
    // sopra il marciapiede: il terreno e i cordoli non contano
    at.y = city.heightAt(at.x, at.z) + 0.55;
    phys.world.intersectionsWithShape(
      at,
      NO_TURN,
      dogBox,
      (c) => {
        // il punto più vicino all'altezza della cosa: da sopra una panchina sarebbe giù dritto, senza un lato
        probe.set(at.x, c.translation().y, at.z);
        const p = c.projectPoint(probe, false);
        if (!p) return true;
        let dx = at.x - p.point.x,
          dz = at.z - p.point.z;
        if (p.isInside) ((dx = -dx), (dz = -dz));
        const d = Math.hypot(dx, dz);
        if (d > 1e-4) {
          at.x = p.point.x + (dx / d) * 0.36;
          at.z = p.point.z + (dz / d) * 0.36;
        }
        return true;
      },
      STILL_ONLY,
    );
    return at;
  };
  const dogAt = new THREE.Vector3();
  const probe = new THREE.Vector3();

  const cats = Array.from({ length: 6 }, (_, i) => {
    const o = add(cat(rnd));
    // sul primo cassonetto di ogni fila, o dove li mette la pianta
    if (i < 4) {
      const [x, z] = DUMPSTERS[i % DUMPSTERS.length]!;
      o.position.set(x, city.heightAt(x, z) + 1.3, z);
      o.rotation.y = rnd() * 6;
    } else {
      const [x, z, yaw] = CATS[i % CATS.length]!;
      o.position.set(x, city.heightAt(x, z) + 0.3, z);
      o.rotation.y = yaw;
    }
    return { o, baseYaw: o.rotation.y, meowCd: 5 + rnd() * 10 };
  });
  interface Pigeon {
    o: THREE.Object3D;
    home: THREE.Vector3;
    vel: THREE.Vector3;
    flying: number;
    away: number;
    phase: number;
  }
  const pigeons: Pigeon[] = [];
  const flocks = FLOCKS.map(([x, z]) => new THREE.Vector3(x, city.heightAt(x, z), z));
  for (const f of flocks)
    for (let k = 0; k < 7; k++) {
      const home = f.clone().add(new THREE.Vector3((rnd() - 0.5) * 4, 0, (rnd() - 0.5) * 3));
      const o = add(pigeon());
      o.position.copy(home);
      pigeons.push({ o, home, vel: new THREE.Vector3(), flying: 0, away: 0, phase: rnd() * 10 });
    }
  const front = new THREE.Vector3();
  let clockOff: number | null = null;
  let cooIn = 3,
    kidsIn = 4,
    clackIn = 3;

  /** i bambini, sempre nello stesso ordine su ogni schermo: chi cammina, poi chi gioca */
  const kids: THREE.Object3D[] = [
    ...walkers.filter((w) => w.kind === 'bimbo').map((w) => w.o),
    ...sitters.filter((x) => x.kid).map((x) => (x.swing ? x.o.children[0]! : x.o)),
  ];
  const goneKid = (i: number) => {
    const o = kids[i]!;
    return !!(
      walkers.find((x) => x.o === o)?.gone ||
      sitters.find((x) => x.o === o || x.o.children.includes(o))?.gone
    );
  };
  return {
    /** per saltare chi è nascosto o lontanissimo (render/quality.ts, lighten) */
    root,
    /** per i test: i passanti visibili (posizione, tipo, se scansa o è a terra) */
    debug: () =>
      walkers.map((w) => ({
        kind: w.kind,
        pos: w.o.position.clone(),
        on: w.o.visible,
        dodge: w.dodge.length(),
        down: w.downUntil > performance.now(),
      })),
    /** l'ora del server in ms (come la vedono gli altri): serve anche ai semafori */
    now: () => Date.now() + (clockOff ?? 0),
    /** ora del server (ms): da qui in poi la scena va a tempo con quella degli altri */
    setClock(now: number) {
      const off = now - Date.now();
      // i piccoli ritardi di rete non si inseguono: si vedrebbero tremare tutti
      if (clockOff === null || Math.abs(off - clockOff) > 400) clockOff = off;
    },
    /** i passanti in piedi: chi può essere colpito (i bambini no, mai) */
    standing: () =>
      walkers.flatMap((w, i) =>
        w.o.visible && w.kind !== 'bimbo' ? [{ i, feet: w.o.position, yaw: w.o.rotation.y }] : [],
      ),
    /** i bambini che camminano, col numero del passante: tutti li prendono in braccio (Phil, 16-12-2026) */
    walkingKids: () =>
      walkers.flatMap((w, i) =>
        w.o.visible && w.kind === 'bimbo' ? [{ i, feet: w.o.position, yaw: w.o.rotation.y }] : [],
      ),
    /**
     * i bambini in giro (a piedi, alle giostre, sull'altalena): colpiti o investiti non si fanno male, spariscono
     * in una nuvola di fumo rosso (deciso da Phil, 15 dicembre). Il numero è il posto nella lista dei bambini.
     */
    kids: () =>
      kids.flatMap((o, i) =>
        o.visible && !goneKid(i)
          ? [{ i, feet: o.getWorldPosition(new THREE.Vector3()), yaw: o.rotation.y }]
          : [],
      ),
    /** un bambino sparisce: dove stava (per il fumo), null se non c'è o non si vede */
    vanishKid(i: number): THREE.Vector3 | null {
      const o = kids[i];
      if (!o || goneKid(i) || !o.visible) return null;
      const at = o.getWorldPosition(new THREE.Vector3());
      const w = walkers.find((x) => x.o === o);
      if (w) w.gone = true;
      const s = sitters.find((x) => x.o === o || x.o.children.includes(o));
      if (s) s.gone = true;
      o.visible = false;
      return at;
    },
    /** giorno o notte nuova: i bambini tornano */
    bringBackKids() {
      for (const w of walkers) w.gone = false;
      for (const s of sitters) s.gone = false;
    },
    /** i cani randagi in piedi: si possono colpire, e il Forte li solleva */
    strays: () =>
      dogs.flatMap((g, i) => (g.down ? [] : [{ i, feet: g.g.position, yaw: g.g.rotation.y }])),
    /** un randagio va a terra: null se c'è già */
    fellStray(i: number): { feet: THREE.Vector3; yaw: number; look: DogLook } | null {
      const g = dogs[i];
      if (!g || g.down) return null;
      g.down = true;
      g.g.visible = false;
      return {
        feet: g.g.position.clone(),
        yaw: g.g.rotation.y,
        look: { dog: true, rnd: () => g.coat },
      };
    },
    raiseStray(i: number) {
      const g = dogs[i];
      if (!g) return;
      g.down = false;
      g.g.visible = true;
    },
    /**
     * un passante va a terra, finché non lo si rialza (raise): null se non c'è o c'è già.
     * kid: è un bambino preso in braccio (i bambini vanno giù solo così, mai per un colpo)
     */
    fell(i: number, kid = false): { feet: THREE.Vector3; yaw: number; look: PersonLook } | null {
      const w = walkers[i];
      if (!w || w.downUntil || (w.kind === 'bimbo') !== kid) return null;
      w.downUntil = Infinity;
      w.o.visible = false;
      return {
        feet: w.o.position.clone(),
        yaw: w.o.rotation.y,
        look: { person: w.kind, rnd: mulberry32(w.seed) },
      };
    },
    raise(i: number) {
      const w = walkers[i];
      if (w) w.downUntil = 0;
    },
    /**
     * dt in secondi, daylight 1 = pieno giorno, me = posizione di chi guarda (piedi);
     * car: la macchina della banda (dove sta, com'è girata e quanto va), per buttarsi di lato quando arriva
     */
    update(
      dt: number,
      daylight: number,
      me: THREE.Vector3,
      car?: { pos: THREE.Vector3; vel: THREE.Vector3; honk: boolean; quat: THREE.Quaternion },
      /** dove sono gli altri giocatori: passanti e macchine badano anche a loro */
      others: THREE.Vector3[] = [],
      /** i mezzi del colpo in banca in giro (heist/jobs.ts) */
      rides: { pos: THREE.Vector3; yaw: number; speed: number }[] = [],
    ) {
      const people = [me, ...others];
      const carSpeed = car ? Math.hypot(car.vel.x, car.vel.z) : 0;
      const t = ((Date.now() + (clockOff ?? 0)) / 1000) % 100000;
      // passanti
      for (const w of walkers) {
        const on =
          !w.gone && daylight > w.minDay && daylight < w.maxDay && performance.now() > w.downUntil;
        w.o.visible = on;
        if (!on) continue;
        const { path } = w;
        const u = wrap((t * w.speed) / path.len + w.phase, 0, 2);
        const fw = u < 1;
        const at = path.line.at(path.s0 + path.len * (fw ? u : 2 - u), path.off);
        let { x, z } = at;
        const dx = fw ? at.dx : -at.dx,
          dz = fw ? at.dz : -at.dz;
        if (w.drunk) {
          // barcolla
          const sway = Math.sin(t * 0.9 + w.phase) * 0.9;
          x += -dz * sway;
          z += dx * sway;
          w.o.rotation.z = Math.sin(t * 1.3 + w.phase) * 0.18;
          w.singIn -= dt;
          if (w.singIn < 0) {
            w.singIn = 12 + Math.random() * 15;
            sfx.sing([x, 1.5, z]);
          }
        } else w.o.rotation.z = 0;
        // la macchina gli viene addosso: chi si butta di lato (gridando), chi resta pietrificato.
        // Col clacson si scansano quasi tutti
        if (car && carSpeed > 3 && w.dodgeT <= 0 && w.frozen <= 0) {
          const vx = car.vel.x / carSpeed,
            vz = car.vel.z / carSpeed;
          const rx = x - car.pos.x,
            rz = z - car.pos.z;
          const along = rx * vx + rz * vz;
          const lateral = rx * -vz + rz * vx;
          if (along > 1 && along < 5 + carSpeed * 0.7 && Math.abs(lateral) < 2.2) {
            const chance = w.kind === 'bimbo' ? 1 : w.drunk ? 0.15 : car.honk ? 0.9 : 0.55;
            // tirato dal suo seme e dall'ora, non a caso: chi si butta, si butta su tutti gli schermi
            if (mulberry32(w.seed + Math.floor(t / 3))() < chance) {
              const side = Math.sign(lateral) || 1;
              const d = 2.4 - Math.abs(lateral) + 0.6;
              w.dodgeTo.set(-vz * side * d, 0, vx * side * d);
              w.dodgeT = 2.5;
              if (Math.random() < 0.6) sfx.shout([x, 1.5, z]);
            } else w.frozen = 1.5;
          }
        }
        if (w.dodgeT > 0) w.dodgeT -= dt;
        else w.dodgeTo.multiplyScalar(Math.max(0, 1 - dt * 0.8));
        if (w.frozen > 0) w.frozen -= dt;
        // il salto di lato è rapido, il ritorno sul marciapiede lento
        w.dodge.lerp(w.dodgeTo, Math.min(1, dt * (w.dodgeT > 0 ? 7 : 1.5)));
        x += w.dodge.x;
        z += w.dodge.z;
        // si scansa se gli vai addosso
        for (const p of people) {
          const ox = x - p.x,
            oz = z - p.z;
          const dd = Math.hypot(ox, oz);
          if (dd < 1.2 && dd > 0.01) {
            x += (ox / dd) * (1.2 - dd);
            z += (oz / dd) * (1.2 - dd);
          }
        }
        w.o.position.set(x, w.path.y + city.heightAt(x, z), z);
        w.o.rotation.y = Math.atan2(-dx, -dz);
        w.wobble.update(dt, w.o.position, w.o.rotation.y);
      }
      // le altalene vuote cigolano appena, col vento
      for (const s of seats) if (!s.pivot.visible) s.o.rotation.x = Math.sin(t * 1.3) * 0.05;
      // seduti
      for (const s of sitters) {
        const on = !s.gone && daylight > s.minDay;
        s.o.visible = on;
        if (!on) continue;
        if (s.swing) {
          s.o.rotation.x = Math.sin(t * 2.1 + s.phase) * 0.55;
          const seat = seats.find((q) => q.pivot === s.o);
          if (seat) seat.o.rotation.x = s.o.rotation.x;
        } else if (s.run) {
          const a = t * (1.6 / s.run.r) * 1.6 + s.phase;
          s.o.position.set(
            s.run.cx + Math.cos(a) * s.run.r,
            Math.abs(Math.sin(t * 9 + s.phase)) * 0.12,
            s.run.cz + Math.sin(a) * s.run.r,
          );
          s.o.rotation.y = -a;
        } else {
          // chiacchiere: la testa e il busto si muovono un po'
          s.o.rotation.y = s.yaw + Math.sin(t * 0.7 + s.phase) * 0.25;
          s.o.position.y = s.baseY + Math.max(0, Math.sin(t * 1.9 + s.phase)) * 0.02;
        }
      }
      // macchine e filobus: frenano davanti a chi sta in mezzo, e suonano
      const inTheWay: Obstacle[] = people
        .filter((p) => p.y < 3)
        .map((p) => ({ x: p.x, z: p.z, r: 0.35, vx: 0, vz: 0, person: true }));
      /** una macchina: cinque cerchi in fila, dal muso alla coda */
      const addCar = (
        p: THREE.Vector3,
        dx: number,
        dz: number,
        long: number,
        vx: number,
        vz: number,
        patrol = false,
      ) => {
        for (const k of [-1, -0.5, 0, 0.5, 1])
          inTheWay.push({
            x: p.x + dx * long * k,
            z: p.z + dz * long * k,
            r: 0.85,
            vx,
            vz,
            patrol,
          });
      };
      let gang: { x: number; z: number; dx: number; dz: number } | null = null;
      if (car && car.pos.y < 3) {
        front.set(1, 0, 0).applyQuaternion(car.quat).setY(0).normalize();
        gang = { x: car.pos.x, z: car.pos.z, dx: front.x, dz: front.z };
        addCar(car.pos, front.x, front.z, 1.3, car.vel.x, car.vel.z);
      }
      for (const p of PATROLS) {
        const [dx, dz] = [-Math.sin(p.yaw), -Math.cos(p.yaw)];
        addCar(p.pos, dx, dz, 1.35, dx * p.speed, dz * p.speed, true);
      }
      for (const r of rides) {
        const [dx, dz] = [Math.cos(r.yaw), -Math.sin(r.yaw)];
        addCar(r.pos, dx, dz, 1.6, dx * r.speed, dz * r.speed);
      }
      const now = (Date.now() + (clockOff ?? 0)) / 1000;
      for (const v of traffic.update(now, daylight, inTheWay)) {
        const { x, z } = carOf.get(v)!.v.pose;
        sfx.honk([x, 1, z]);
      }
      for (const c of cars) {
        const { pose, trip } = c.v;
        const seen = c.v.shown;
        const yaw = Math.atan2(-pose.dz, pose.dx);
        if (seen) {
          const at = { x: pose.x, y: c.y, z: pose.z };
          const rot = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
          // se qualcuno ci è già dentro (è comparsa lì, o le si è buttato sotto) non lo spinge via
          const inside =
            people.some(
              (p) => p.y < 1.2 && overlap(pose, trip.size, { ...pose, x: p.x, z: p.z }, POINT, 0.1),
            ) ||
            (!!gang && overlap(pose, trip.size, gang, GANG_SIZE, c.solid ? -0.4 : 0.1));
          const jump = Math.hypot(pose.x - c.o.position.x, pose.z - c.o.position.z) > 2;
          if (c.solid && !jump) {
            c.body.setNextKinematicTranslation(at);
            c.body.setNextKinematicRotation(rot);
          } else {
            c.body.setTranslation(at, true);
            c.body.setRotation(rot, true);
          }
          if (c.solid === inside) c.collider.setEnabled((c.solid = !inside));
          c.o.position.set(pose.x, 0.02, pose.z);
          c.o.rotation.y = yaw;
          if (c.lamps) c.lamps.visible = daylight < 0.55;
        } else if (c.solid) c.collider.setEnabled((c.solid = false));
        c.o.visible = seen;
      }
      // cani randagi: girano per i cortili, di notte abbaiano se ti avvicini
      for (const d of dogs) {
        if (d.down) continue;
        const { x, z } = dodge(
          dogAt.set(
            d.c.x + Math.sin(t * d.k1 + d.p) * d.c.rx,
            0,
            d.c.z + Math.sin(t * d.k2 + d.p * 2) * d.c.rz,
          ),
        );
        const vx = x - d.last.x,
          vz = z - d.last.z;
        if (vx * vx + vz * vz > 1e-6) d.g.rotation.y = Math.atan2(-vx, -vz);
        d.last.set(x, 0, z);
        d.g.position.set(x, city.heightAt(x, z) + Math.abs(Math.sin(t * 8 + d.p)) * 0.04, z);
        d.tail.rotation.z = Math.sin(t * 12 + d.p) * 0.6;
        d.barkCd -= dt;
        if (d.barkCd < 0 && Math.hypot(x - me.x, z - me.z) < 6) {
          d.barkCd = 6 + Math.random() * 6;
          if (daylight < 0.5 || Math.random() < 0.3) sfx.bark([x, 0.5, z]);
        }
      }
      // gatti: ti seguono con lo sguardo e ogni tanto miagolano
      for (const c of cats) {
        const dx = me.x - c.o.position.x,
          dz = me.z - c.o.position.z;
        const near = dx * dx + dz * dz < 49;
        const want = near ? Math.atan2(-dx, -dz) : c.baseYaw;
        c.o.rotation.y += (want - c.o.rotation.y) * Math.min(1, dt * 3);
        c.meowCd -= dt;
        if (near && c.meowCd < 0) {
          c.meowCd = 10 + Math.random() * 15;
          sfx.meow([c.o.position.x, 1, c.o.position.z]);
        }
      }
      // piccioni: beccano per terra e scappano in volo se arrivi
      let fled = false;
      for (const p of pigeons) {
        if (daylight < 0.3) {
          p.o.visible = false;
          continue;
        }
        if (p.flying > 0) {
          p.flying -= dt;
          p.vel.y -= dt * 0.8;
          p.o.position.addScaledVector(p.vel, dt);
          p.o.rotation.z = Math.sin(t * 30) * 0.4;
          if (p.flying <= 0) {
            p.o.visible = false;
            p.away = 25 + Math.random() * 20;
          }
          continue;
        }
        if (p.away > 0) {
          p.away -= dt;
          if (p.away <= 0) p.o.position.copy(p.home);
          continue;
        }
        p.o.visible = true;
        p.o.rotation.z = 0;
        const dx = p.o.position.x - me.x,
          dz = p.o.position.z - me.z;
        const dd = Math.hypot(dx, dz);
        if (dd < 3.5 && me.y < 2) {
          p.flying = 3 + Math.random();
          p.vel.set(
            (dx / dd) * 5 + (Math.random() - 0.5) * 3,
            4 + Math.random() * 2,
            (dz / dd) * 5 + (Math.random() - 0.5) * 3,
          );
          p.o.rotation.y = Math.atan2(-p.vel.x, -p.vel.z);
          fled = true;
          continue;
        }
        // becca: la testa (tutto il piccione) va su e giù; ogni tanto si gira
        const peck = Math.sin(t * 5 + p.phase);
        p.o.rotation.x = peck > 0.6 ? 0.5 : 0;
        if (Math.sin(t * 0.7 + p.phase * 3) > 0.98) p.o.rotation.y += dt * 4;
      }
      if (fled) sfx.flap([me.x, 1, me.z]);
      // suoni sparsi
      cooIn -= dt;
      if (cooIn < 0 && daylight > 0.3) {
        cooIn = 4 + Math.random() * 6;
        const p = pigeons[Math.floor(Math.random() * pigeons.length)]!;
        if (p.o.visible && p.flying <= 0) sfx.coo([p.o.position.x, 0.2, p.o.position.z]);
      }
      kidsIn -= dt;
      if (kidsIn < 0 && daylight > 0.45) {
        kidsIn = 5 + Math.random() * 8;
        for (const k of playAt) sfx.kids([k.x, k.y, k.z]);
      }
      clackIn -= dt;
      if (clackIn < 0 && daylight > 0.35) {
        clackIn = 2 + Math.random() * 5;
        for (const k of dominoAt) sfx.place([k.x, k.y, k.z]);
      }
    },
    /** per i test: il traffico */
    traffic,
    dispose() {
      for (const c of cars) phys.world.removeRigidBody(c.body);
      scene.remove(root);
    },
  };
}

export type Life = ReturnType<typeof createLife>;
