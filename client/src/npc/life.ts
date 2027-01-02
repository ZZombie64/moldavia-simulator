import * as THREE from 'three';
import { SPOT, onGarage } from '../world/garage/layout';
import { mulberry32, wrapAngle } from '@game/shared';
import { sfx } from '../audio/sfx';
import type { RGB } from '../render/clay';
import { assetMesh } from '../assets';
import { inHand } from '../assets/gente';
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
import type RAPIER from '@dimforge/rapier3d-compat';
import { PATROLS } from './militia/patrols';
import { createTraffic, LANE, overlap, RIDES, type Obstacle, type Vehicle } from './traffic';
import {
  atTime,
  createIdler,
  createTolea,
  FIGURES,
  gaitOf,
  gesture,
  headTo,
  inTalk,
  makePlan,
  speak,
  type Act,
  type Plan,
  type Talk,
} from './acting';
import { createFilipp, createFranciscu } from './clerks';
import { createFilippWalk } from './filippWalk';
import { createPonchutov } from './ponchutov';
import {
  NAVI_BENCHES,
  NAVI_CASTLE,
  NAVI_CAT,
  NAVI_CHATS,
  NAVI_DOMINO,
  NAVI_ERRANDS,
  NAVI_FISHERS,
  NAVI_FLOCKS,
  NAVI_KINDS,
  NAVI_LAPS,
  NAVI_RING,
  NAVI_SANDBOX,
  NAVI_STRAY,
  NAVI_STROLLS,
  NAVI_SWEEP,
  rideHeight,
  SHIFT_BUSY,
  SHIFT_CREW,
  SHIFT_WAYS,
} from './navi';
import { createSpread, DAWN, hoursOf, isOut, jitter, LATE, SIT, type Hours } from './hours';
import { createWobble, type Wobble } from '../characters/wobble';

// La vita del quartiere, solo da vedere (non tocca il gioco): di giorno passanti, nonne sulle panchine,
// pensionati al domino, bambini alle giostre, macchine e filobus; sempre cani randagi, gatti e piccioni;
// di notte un paio di ubriachi. Tutto segue l'orologio del server (setClock), così ogni giocatore vede la
// stessa scena; chi viene steso (macchina, armi) passa da un messaggio. Gatti e piccioni fanno da sé.

/** Una persona di plastilina (libreria: persona), piedi a y = 0 e faccia verso -z. Con seatY è seduta. */
function person(kind: Kind, rnd: () => number, seatY?: number) {
  const m = personRig(kind, rnd, seatY);
  // chi sta seduto o fermo muove testa e braccia (sit)
  m.group.userData.tags = m.tags;
  return m.group;
}
/** con le gambe e le braccia che si muovono (tags), per chi cammina */
export function personRig(kind: Kind, rnd: () => number, seatY?: number) {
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

/** chi ha un lavoro suo, e non sta solo fermo a guardarsi attorno */
const WORKERS: Record<string, typeof createPonchutov> = {
  ponchutov: createPonchutov,
  'filipp-rotonov': createFilipp,
  'franciscu-conturv': createFranciscu,
};
const POINT = { hl: 0.01, hw: 0.01 };

/** più lontano di così un passante non si muove nemmeno (m) */
const FAR = 230;
/** il pullmino del combinat di Navi */
const SHUTTLE_SIZE = { hl: 2.6, hw: 1.15 };

/** da più lontano di così si può uscire di casa o andarsene senza che si veda (m) */
const UNSEEN = 45;
/** più lontano di così la gente ferma non muove testa e mani (m) */
const DETAIL = 60;
/** quanto si tiene a destra chi cammina: chi si incrocia non si passa attraverso (m) */
const LANE_OFF = 0.2;

const MAN: Act[] = ['guarda', 'orologio', 'fuma', 'gratta', 'fuma'];
const OLD: Act[] = ['guarda', 'schiena', 'schiena'];
/** cosa fa ognuno quando si ferma */
const ACTS: Partial<Record<Kind, Act[]>> = {
  uomo: MAN,
  operaio: MAN,
  tuta: MAN,
  nonna: OLD,
  nonno: OLD,
  fazzoletto: OLD,
  studente: ['guarda', 'orologio', 'gratta'],
  bimbo: ['guarda', 'gratta'],
  donna: ['guarda', 'orologio'],
  postina: ['guarda', 'orologio'],
};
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
    /** quando cammina e quando si ferma (npc/acting.ts) */
    plan: Plan;
    /** a che punto del suo giro parte (s) */
    start: number;
    tags: Record<string, THREE.Group>;
    /** con chi passeggia */
    talk?: Talk;
    /** quello che ha in mano: la borsa e la scopa pendono dritte, la sigaretta si vede solo mentre fuma */
    bag?: THREE.Object3D;
    broom?: boolean;
    cig?: THREE.Object3D;
    /** com'è voltato, di quanto sta di lato e dove guarda, un po' alla volta; `fresh`: appena comparso */
    yaw: number;
    side: number;
    look: number;
    /** quanto è alto dove mette i piedi: marciapiede, strada, scalini */
    step: number;
    last: THREE.Vector3;
    fresh: boolean;
    /** a che ore è fuori (npc/hours.ts), e se adesso lo è */
    hours: Hours;
    out: boolean;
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
    /** è del turno di Navi: quanti secondi prima della sirena arriva, e quanti dopo esce */
    shift?: { early: number; late: number; night: boolean };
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
  const spread = createSpread((x, z, kind) => {
    // la scuola per i ragazzi, il mercato per chi fa la spesa
    const by = (px: number, pz: number, r: number) => Math.hypot(x - px, z - pz) < r;
    if (kind === 'studente' || kind === 'bimbo') return by(140, 140, 60) ? 2.2 : 1;
    if (kind === 'donna' || kind === 'nonna' || kind === 'fazzoletto')
      return by(48, 10, 45) ? 2 : 1;
    return 1;
  });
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
  const addWalker = (path: Beat, kind: Kind, hours: Hours, drunk = false, r = rnd): Walker => {
    const seed = Math.floor(r() * 1e9);
    const rig = personRig(kind, mulberry32(seed));
    const w: Walker = {
      wobble: createWobble(rig.tags, undefined, gaitOf(kind)),
      plan: { legs: [], period: 1 },
      start: 0,
      tags: rig.tags,
      yaw: 0,
      side: 0,
      look: 0,
      step: path.y,
      last: new THREE.Vector3(),
      fresh: true,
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
            : 1 + r() * 0.4,
      phase: r() * 2,
      hours,
      out: false,
      drunk,
      singIn: 5 + r() * 20,
    };
    walkers.push(w);
    replan(w);
    // qualcuna torna con la spesa
    if ((kind === 'donna' || kind === 'nonna' || kind === 'fazzoletto') && seed % 5 < 3) {
      w.bag = assetMesh('borsa-spesa', { rnd: mulberry32(seed) }).group;
      inHand(rig.tags, w.bag);
    }
    return w;
  };
  /** il suo orario: dove si ferma, a fare cosa, per quanto */
  function replan(w: Walker, extra: Partial<Parameters<typeof makePlan>[0]> = {}) {
    const acts = w.drunk ? (['guarda', 'gratta'] as Act[]) : (ACTS[w.kind] ?? ['guarda']);
    w.plan = makePlan({ len: w.path.len, speed: w.speed, seed: w.seed, acts, ...extra });
    w.start = (w.phase / 2) * w.plan.period;
    if (!w.cig && w.plan.legs.some((l) => l.act === 'fuma')) {
      w.cig = assetMesh('sigaretta').group;
      w.cig.rotation.y = Math.PI;
      w.cig.visible = false;
      inHand(w.tags, w.cig, [0, -0.02, 0]);
    }
  }
  /** più di quanti se ne vedano insieme: ognuno esce alle sue ore, per la strada più scarica */
  for (let i = 0; i < 84; i++) {
    const kind = kinds[i % kinds.length]!;
    const hours = hoursOf(kind, rnd);
    addWalker(spread.pick(someBeat, hours, kind), kind, hours);
  }
  for (const h of LATE) addWalker(spread.pick(someBeat, h, 'uomo'), 'uomo', h, true);
  // di notte: chi torna dal turno in fabbrica, chi va al forno a prendere il pane all'alba
  (['operaio', 'uomo', 'donna', 'nonno', 'operaio'] as Kind[]).forEach((k, i) =>
    addWalker(spread.pick(someBeat, DAWN[i]!, k), k, DAWN[i]!),
  );

  // ---- Navi: chi passeggia di giorno, due di notte, e il turno della fabbrica. In coda, col suo caso: i numeri e le
  // facce di quelli del quartiere restano gli stessi
  const naviRnd = mulberry32(0x7a71);
  const someStroll = () => {
    let k = naviRnd() * NAVI_STROLLS.reduce((n, o) => n + o.line.len, 0);
    const { line, y } = NAVI_STROLLS.find((o) => (k -= o.line.len) < 0) ?? NAVI_STROLLS[0]!;
    return { line, y, s0: 0, len: line.len, off: 0 };
  };
  const naviSpread = createSpread((x, z) =>
    // davanti alla banca si passa e basta; e la strada della fabbrica è già piena al cambio turno
    x > 412 && z > -75 && z < -44 ? 0.3 : 1,
  );
  for (const line of SHIFT_WAYS)
    naviSpread.add(line, 0, line.len, SHIFT_BUSY, SHIFT_CREW / SHIFT_WAYS.length / 2);
  const whole = (line: Line, y = 0.12): Beat => ({ line, y, s0: 0, len: line.len, off: 0 });
  /** a braccetto: chi va insieme ha lo stesso orario e chiacchiera */
  const together = (a: Walker, b: Walker) => {
    a.speed = b.speed = Math.min(a.speed, b.speed);
    a.path = { ...a.path, off: -0.3 };
    b.path = { ...a.path, off: 0.3 };
    b.phase = a.phase;
    b.hours = a.hours;
    a.talk = b.talk = { members: [a.o, b.o], seed: a.seed };
  };
  for (let i = 0; i < 58; i++) {
    const errand = NAVI_ERRANDS[i];
    const round = i >= 7 && i < 13;
    const kind = NAVI_KINDS[i % NAVI_KINDS.length]!;
    // il giro della piazza è il passeggio della sera
    const hours = errand
      ? jitter(errand.hours, naviRnd)
      : round
        ? jitter([[17 + (i % 3), 20 + (i % 3)]], naviRnd)
        : hoursOf(kind, naviRnd);
    const path = errand
      ? whole(errand.line)
      : round
        ? whole(NAVI_RING[Math.floor(i / 2) % 2]!)
        : naviSpread.pick(someStroll, hours, kind);
    if (errand || round) naviSpread.add(path.line, 0, path.len, hours);
    const w = addWalker(path, kind, hours, false, naviRnd);
    // due a due: 8 e 9, 10 e 11, e qualcuno per le strade
    const pair = (i >= 8 && i < 12) || (i >= 16 && i < 28);
    const mate = pair && i % 2 ? walkers[walkers.length - 2]! : null;
    if (mate) together(mate, w);
    for (const p of mate ? [mate, w] : [w])
      replan(p, {
        loop: round,
        seed: mate?.seed ?? w.seed,
        ...(mate && { acts: ['chiacchiera'], rest: 10 }),
        ...(errand && {
          every: 40,
          ends: [
            { act: 'dentro', secs: 22 },
            { act: errand.act, secs: errand.secs },
          ],
        }),
      });
  }
  {
    const w = addWalker(
      whole(NAVI_SWEEP, 0.07),
      'fazzoletto',
      [
        [5, 6],
        [8, 12.5],
      ],
      false,
      naviRnd,
    );
    w.bag?.removeFromParent();
    w.bag = assetMesh('scopa').group;
    w.bag.scale.y = 0.86;
    w.broom = true;
    inHand(w.tags, w.bag);
    w.speed = 0.55;
    replan(w, { acts: ['spazza'], every: 3, rest: 9 });
  }
  for (const [kind, h, drunk] of [
    ['operaio', LATE[0]!, true],
    ['uomo', DAWN[1]!, false],
    ['donna', DAWN[3]!, false],
    ['nonno', DAWN[0]!, false],
  ] as const)
    addWalker(naviSpread.pick(someStroll, h, kind), kind, h, drunk, naviRnd);
  for (let i = 0; i < SHIFT_CREW; i++) {
    const line = SHIFT_WAYS[i % SHIFT_WAYS.length]!;
    const kind = (['operaio', 'tuta', 'operaio', 'uomo', 'operaio', 'donna'] as const)[i % 6]!;
    const off = (naviRnd() - 0.5) * 0.7;
    const path = { line, y: 0.06, s0: 0, len: line.len, off };
    const w = addWalker(path, kind, [[0, 24]], false, naviRnd);
    w.speed = 1.35 + naviRnd() * 0.25;
    // alla spicciolata, non in corteo; di notte la metà
    w.shift = {
      early: 3 + ((i + naviRnd()) / SHIFT_CREW) * 85,
      late: 2 + ((((i * 5) % SHIFT_CREW) + naviRnd()) / SHIFT_CREW) * 85,
      night: i % 2 === 0,
    };
  }

  // ---- gente seduta: nonne sulle panchine, domino, bambini alle giostre
  interface Sitter {
    o: THREE.Object3D;
    baseY: number;
    yaw: number;
    /** a che ore c'è: senza, sempre */
    hours?: Hours;
    out: boolean;
    phase: number;
    swing?: boolean;
    run?: { cx: number; cz: number; r: number };
    wobble?: Wobble;
    tags?: Record<string, THREE.Group>;
    legs?: [THREE.Object3D, number][];
    talk?: Talk;
    act?: Act;
    prop?: THREE.Object3D;
    idler?: ReturnType<typeof createIdler>;
    /** un commesso: c'è solo a negozi aperti */
    shop?: boolean;
    /** un bambino sparito nel fumo rosso: fino al giorno o alla notte nuova */
    gone?: boolean;
    kid?: boolean;
    /** di notte dorme al suo posto (lo Zio Tolea; la notte va dall'1 alle 6) */
    sleeps?: boolean;
  }
  const sitters: Sitter[] = [];
  const sit = (
    o: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    yaw: number,
    hours: Hours | undefined,
    extra: Partial<Sitter> = {},
  ) => {
    o.position.set(x, y, z);
    o.rotation.y = yaw;
    add(o);
    const tags = (extra.swing ? o.children[0]! : o).userData.tags as Sitter['tags'];
    /** le gambe di chi dondola: la spinta parte dalla posa */
    const legs = (extra.swing ? ['stinco-s', 'stinco-d'] : []).flatMap(
      (n): [THREE.Object3D, number][] => (tags?.[n] ? [[tags[n], tags[n].rotation.x]] : []),
    );
    const idler = tags && createIdler(tags);
    const phase = (extra.phase ?? rnd()) * 10;
    extra.talk?.members.push(o);
    sitters.push({ o, baseY: y, yaw, hours, out: false, tags, legs, idler, ...extra, phase });
  };
  /** un gruppo che chiacchiera (il seme viene dal posto: niente numeri a caso in più) */
  const talkAt = (x: number, z: number): Talk => ({
    members: [],
    seed: Math.abs(x * 31.7 + z * 17.3) + 1,
  });
  const playAt: THREE.Vector3[] = [];
  const dominoAt: THREE.Vector3[] = [];
  /** quota a cui ci si siede o si sta in piedi lì */
  const ground = (x: number, z: number) => city.heightAt(x, z);
  /** i modelli guardano verso +x, le persone verso -z */
  const facing = (yaw: number) => yaw - Math.PI / 2;
  // nonne sulle panchine, a spettegolare
  for (const [x, z, yaw] of BENCHES) {
    const talk = talkAt(x, z);
    for (const k of [-0.45, 0.45])
      if (rnd() < 0.8)
        sit(
          person('nonna', rnd, 0.45),
          x + Math.sin(yaw) * k,
          ground(x, z),
          z + Math.cos(yaw) * k,
          facing(yaw),
          SIT.panchina(rnd),
          { talk },
        );
  }
  // e sotto le tettoie dei portoni, sulla panca col tappeto (blender/citta/quartiere_ovest.py)
  for (const [x, z, yaw] of SHELTERS) {
    const talk = talkAt(x, z);
    for (const k of [-0.75, -0.1])
      if (rnd() < 0.55)
        sit(
          person('nonna', rnd, 0.45),
          x - 0.55 * Math.cos(yaw) + Math.sin(yaw) * k,
          ground(x, z) + 0.05,
          z + 0.55 * Math.sin(yaw) + Math.cos(yaw) * k,
          facing(yaw),
          SIT.panchina(rnd),
          { talk },
        );
  }
  // domino: quattro pensionati attorno al tavolo
  for (const [x, z] of DOMINOS) {
    const talk = talkAt(x, z);
    // in quattro arrivano e in quattro se ne vanno
    const hours = SIT.domino(rnd);
    for (const s of [-1, 1])
      for (const dx of [-0.4, 0.4])
        sit(
          person('nonno', rnd, 0.25),
          x + dx,
          ground(x, z),
          z + s * 0.9,
          s < 0 ? Math.PI : 0,
          hours,
          { talk, act: 'domino' },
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
    sit(pivot, x, ground(x, z) + 2.5, z, 0, SIT.giochi(rnd), { swing: true, kid: true });
  }
  // sabbiera, e due che corrono attorno al castello
  for (const [x, z] of SANDBOXES)
    sit(person('bimbo', rnd, 0.25), x, ground(x, z), z, rnd() * 6, SIT.giochi(rnd), { kid: true });
  for (const [x, z] of CASTLES) {
    const hours = SIT.giochi(rnd);
    for (let k = 0; k < 2; k++)
      sit(person('bimbo', rnd), x, ground(x, z), z, 0, hours, {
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
      SIT.banco(rnd),
    );
  }

  // Navi: le panchine della piazza e dei cortili, il domino, i bambini fra i blocchi
  {
    const r = naviRnd;
    for (const [x, z, yaw] of NAVI_BENCHES) {
      const talk = talkAt(x, z);
      for (const k of [-0.45, 0.45])
        if (r() < 0.7)
          sit(
            person(r() < 0.5 ? 'nonna' : r() < 0.5 ? 'operaio' : 'fazzoletto', r, 0.45),
            x + Math.sin(yaw) * k,
            ground(x, z),
            z + Math.cos(yaw) * k,
            facing(yaw),
            SIT.panchina(r),
            { phase: r(), talk },
          );
    }
    // in piedi a parlare: al chiosco, in piazza, davanti ai portoni
    for (const { at, r: far, who, drink, when } of NAVI_CHATS) {
      const talk = talkAt(...at);
      const hours = SIT[when](r);
      who.forEach((kind, i) => {
        const a = (i / who.length) * Math.PI * 2 + talk.seed;
        const [x, z] = [at[0] + Math.sin(a) * far, at[1] + Math.cos(a) * far];
        const o = person(kind, r);
        const prop = drink ? assetMesh('bicchiere-vino').group : undefined;
        if (prop) inHand(o.userData.tags as Record<string, THREE.Group>, prop);
        sit(o, x, ground(x, z) + 0.06, z, a, hours, {
          phase: r(),
          talk,
          act: drink ? 'beve' : undefined,
          prop,
        });
      });
    }
    // i pescatori
    for (const [x, z, yaw] of NAVI_FISHERS) {
      const o = person(r() < 0.5 ? 'nonno' : 'uomo', r);
      inHand(o.userData.tags as Record<string, THREE.Group>, assetMesh('canna-da-pesca').group);
      sit(o, x, ground(x, z), z, yaw, SIT.pesca(r), { phase: r(), act: 'pesca' });
    }
    const [dx0, dz0] = NAVI_DOMINO;
    const talk = talkAt(dx0, dz0);
    const table = SIT.domino(r);
    for (const s of [-1, 1])
      for (const dx of [-0.4, 0.4])
        sit(
          person(dx < 0 ? 'nonno' : 'operaio', r, 0.25),
          dx0 + dx,
          ground(dx0, dz0),
          dz0 + s * 0.9,
          s < 0 ? Math.PI : 0,
          table,
          { phase: r(), talk, act: 'domino' },
        );
    dominoAt.push(new THREE.Vector3(dx0, 0.8, dz0));
    const [bx, bz] = NAVI_SANDBOX;
    sit(person('bimbo', r, 0.25), bx, ground(bx, bz), bz, 2, SIT.giochi(r), {
      kid: true,
      phase: r(),
    });
    const [cx, cz] = NAVI_CASTLE;
    const play = SIT.giochi(r);
    for (let k = 0; k < 2; k++)
      sit(person('bimbo', r), cx, ground(cx, cz), cz, 0, play, {
        run: { cx, cz, r: 2.6 + k * 1.2 },
        kid: true,
        phase: r(),
      });
    playAt.push(new THREE.Vector3(cx - 3, 1, cz));
  }

  /** Filipp quando è fuori dal negozio */
  let filipp: ReturnType<typeof createFilippWalk> | undefined;
  let filippBody: THREE.Object3D | undefined;
  // i commessi, il pescatore, i guardiani: li mette la città (acting.ts, FIGURES)
  for (const f of FIGURES.splice(0)) {
    const m = assetMesh(f.id);
    m.group.userData.tags = m.tags;
    sit(m.group, f.x, f.y, f.z, f.yaw, undefined, {
      phase: (f.x * 0.37 + f.z * 0.11) % 1,
      shop: f.shop,
    });
    const s = sitters[sitters.length - 1]!;
    const worker = WORKERS[f.id];
    if (worker) s.idler = worker(m.tags);
    if (f.id === 'filipp-rotonov') {
      filipp = createFilippWalk(m.group, m.tags, ground);
      filippBody = m.group;
    }
    if (f.id !== 'zio-tolea') continue;
    s.idler = createTolea(m.tags, (x, z) => sfx.doze('snore', [x, 1.5, z], true));
    s.sleeps = true;
    // sta dietro al suo bancone anche quando il garage cambia; il modello guarda verso -z, il bancone verso +x
    onGarage(({ yaw }) => {
      s.o.position.set(SPOT.tolea.x, 0, SPOT.tolea.z);
      s.yaw = s.o.rotation.y = yaw.counter - Math.PI / 2;
    });
  }

  // ---- macchine e filobus
  // dove stanno e chi frena davanti a chi lo decide npc/traffic.ts; qui i modelli e i corpi solidi
  RIDES.length = 0;
  const traffic = createTraffic(roads, TRAFFIC, { ...NAVI_LAPS, shuttleSize: SHUTTLE_SIZE });
  const cars = traffic.vehicles.map((v) => {
    const { g, lamps } = v.bus
      ? { g: trolleybus(LANE), lamps: null }
      : v.trip.size === SHUTTLE_SIZE
        ? { g: assetMesh('pullmino-fabbrica').group, lamps: null }
        : movingCar(CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)]!);
    const { RAPIER, world } = phys;
    const tall = v.bus ? 1.35 : v.trip.size === SHUTTLE_SIZE ? 0.9 : 0.62;
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0),
    );
    const collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(v.trip.size.hl, tall, v.trip.size.hw - 0.05),
      body,
    );
    collider.setEnabled(false);
    g.visible = false;
    // l'ombra la segue a ogni fotogramma (render/shadows.ts); il filobus nella mappa dei mezzi non ci sta
    g.userData.vehicle = !v.bus;
    return { v, o: add(g), lamps, body, collider, y: tall + (v.bus ? 0.4 : 0.2), solid: false };
  });
  const rideRot = new THREE.Euler();
  const rideQuat = new THREE.Quaternion();
  const carOf = new Map<Vehicle, (typeof cars)[number]>(cars.map((c) => [c.v, c]));

  // ---- animali
  const dogs = Array.from({ length: 6 }, (_, i) => {
    // l'ultimo è di Navi
    const navi = i === 5;
    const r = navi ? naviRnd : rnd;
    // il pelo: un numero solo, così il suo ragdoll è dello stesso colore
    const coat = r();
    const d = dog(() => coat);
    add(d.g);
    const c = navi ? NAVI_STRAY : STRAYS[i % STRAYS.length]!;
    return {
      ...d,
      c,
      k1: 0.05 + r() * 0.04,
      k2: 0.04 + r() * 0.04,
      p: r() * 10,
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
        const shape = c.shape;
        if (shape instanceof phys.RAPIER.Compound) {
          // le scatole ferme sono raccolte a riquadri (physics.ts, settle): si guardano una per una
          shape.shapes.forEach((s, i) => {
            const [pos, rot] = [shape.positions[i]!, shape.rotations[i]!];
            const h = (s as RAPIER.Cuboid).halfExtents;
            const reach = Math.hypot(h.x, h.y, h.z) + 0.6;
            if (Math.abs(pos.x - at.x) > reach || Math.abs(pos.z - at.z) > reach) return;
            if (s.intersectsShape(pos, rot, dogBox, at, NO_TURN)) aside(at, s, pos, rot);
          });
        } else aside(at, shape, c.translation(), c.rotation());
        return true;
      },
      STILL_ONLY,
    );
    return at;
  };
  /** fuori di lato da una forma sola */
  function aside(at: THREE.Vector3, shape: RAPIER.Shape, pos: RAPIER.Vector, rot: RAPIER.Rotation) {
    // il punto più vicino all'altezza della cosa: da sopra una panchina sarebbe giù dritto, senza un lato
    probe.set(at.x, pos.y, at.z);
    const p = shape.projectPoint(pos, rot, probe, false);
    if (!p) return;
    let dx = at.x - p.point.x,
      dz = at.z - p.point.z;
    if (p.isInside) ((dx = -dx), (dz = -dz));
    const d = Math.hypot(dx, dz);
    if (d > 1e-4) {
      at.x = p.point.x + (dx / d) * 0.36;
      at.z = p.point.z + (dz / d) * 0.36;
    }
  }
  const dogAt = new THREE.Vector3();
  const probe = new THREE.Vector3();

  const cats = Array.from({ length: 7 }, (_, i) => {
    // l'ultimo è di Navi
    const o = add(cat(i === 6 ? naviRnd : rnd));
    // sul primo cassonetto di ogni fila, o dove li mette la pianta
    if (i < 4) {
      const [x, z] = DUMPSTERS[i % DUMPSTERS.length]!;
      o.position.set(x, city.heightAt(x, z) + 1.3, z);
      o.rotation.y = rnd() * 6;
    } else {
      const [x, z, yaw] = i === 6 ? NAVI_CAT : CATS[i % CATS.length]!;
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
  const flocks = [...FLOCKS, ...NAVI_FLOCKS].map(
    ([x, z]) => new THREE.Vector3(x, city.heightAt(x, z), z),
  );
  for (const f of flocks)
    for (let k = 0; k < 7; k++) {
      const home = f.clone().add(new THREE.Vector3((rnd() - 0.5) * 4, 0, (rnd() - 0.5) * 3));
      const o = add(pigeon());
      o.position.copy(home);
      pigeons.push({ o, home, vel: new THREE.Vector3(), flying: 0, away: 0, phase: rnd() * 10 });
    }
  const down = new phys.RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  /** quanto sta sopra il terreno quello su cui si cammina lì (un marciapiede: 12 cm) */
  const stepAt = (x: number, z: number) => {
    const y = city.heightAt(x, z);
    down.origin = { x, y: y + 0.45, z };
    const hit = phys.world.castRay(down, 0.45, false, STILL_ONLY);
    return hit ? 0.45 - hit.timeOfImpact : 0;
  };
  /** c'è seduto o gioca qualcuno lì attorno */
  const anyone = (p: THREE.Vector3) =>
    sitters.some((s) => s.o.visible && Math.hypot(s.o.position.x - p.x, s.o.position.z - p.z) < 8);
  const front = new THREE.Vector3();
  const crowd: THREE.Object3D[] = [];
  let clockOff: number | null = null;
  let lastT = 0;
  let lastHour = -9;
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
        line: w.path,
        talk: !!w.talk,
        shift: !!w.shift,
      })),
    /**
     * per le mappe di calore (docs/mappa): dove sarebbe ognuno a quell'ora, in un momento `t` (s); `shift` come sopra
     */
    census(hour: number, shift: number, t: number): [x: number, z: number, who: string][] {
      const out: [number, number, string][] = [];
      for (const w of walkers) {
        if (!isOut(w.hours, hour)) continue;
        let { s, act } = atTime(w.plan, t + w.start);
        if (w.shift) {
          const q = shift < 0 ? shift + w.shift.early : shift - w.shift.late;
          const gone = (q * w.speed) / w.path.len;
          if (
            !(w.shift.night || hour > 8) ||
            (shift < 0 ? gone <= -1 || gone >= 0 : gone <= 0 || gone >= 1)
          )
            continue;
          s = w.path.len * (shift < 0 ? 1 + gone : 1 - gone);
        } else if (act === 'dentro') continue;
        const at = w.path.line.at(w.path.s0 + s, w.path.off);
        out.push([at.x, at.z, w.shift ? 'turno' : w.kind]);
      }
      for (const s of sitters)
        if (isOut(s.hours, hour)) out.push([s.o.position.x, s.o.position.z, 'fermo']);
      return out;
    },
    /** l'ora del server in ms (come la vedono gli altri): serve anche ai semafori */
    now: () => Date.now() + (clockOff ?? 0),
    /** ora del server (ms): da qui in poi la scena va a tempo con quella degli altri */
    setClock(now: number) {
      const off = now - Date.now();
      // i piccoli ritardi di rete non si inseguono: si vedrebbero tremare tutti
      if (clockOff === null || Math.abs(off - clockOff) > 400) clockOff = off;
    },
    /** Filipp al garage o per strada (npc/filippWalk.ts) */
    filipp: filipp!,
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
    /** le macchine del traffico a meno di 45 m, per marmitte e polvere (vehicles/wake.ts); il filobus non fuma */
    nearCars: (me: THREE.Vector3) =>
      cars.flatMap((c, i) =>
        c.o.visible && !c.v.bus && c.o.position.distanceToSquared(me) < 45 * 45
          ? [{ i, pos: c.o.position, yaw: c.o.rotation.y }]
          : [],
      ),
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
      car?: {
        pos: THREE.Vector3;
        vel: THREE.Vector3;
        honk: boolean;
        quat: THREE.Quaternion;
        /** mezza lunghezza e larghezza */
        half: { x: number; z: number };
      },
      /** dove sono gli altri giocatori: passanti e macchine badano anche a loro */
      others: THREE.Vector3[] = [],
      /** i mezzi del colpo in banca in giro (heist/jobs.ts) */
      rides: { pos: THREE.Vector3; yaw: number; speed: number }[] = [],
      /** secondi dalla sirena di Navi (sinceShift), null fuori dalla partita; col ponte su non ci passa nessuno */
      navi: { shift: number | null; bridgeUp: boolean } = { shift: null, bridgeUp: false },
      /** che ora è nel gioco: chi è fuori lo decide lei (npc/hours.ts) */
      hour = 20,
    ) {
      // una giornata o una notte nuova: ognuno subito al suo posto
      const jump = Math.abs(hour - lastHour) > 0.5;
      lastHour = hour;
      /** esce e rientra alla sua ora, ma non compare né sparisce sotto gli occhi di chi gioca */
      const comesOut = (p: { hours?: Hours; out: boolean; o: THREE.Object3D }, far: number) => {
        const want = isOut(p.hours, hour);
        if (want !== p.out && (jump || far > UNSEEN)) p.out = want;
        return p.out;
      };
      const people = [me, ...others];
      const carSpeed = car ? Math.hypot(car.vel.x, car.vel.z) : 0;
      const t = ((Date.now() + (clockOff ?? 0)) / 1000) % 100000;
      // quanto è passato davvero sull'orologio del server (dt ha un tetto)
      const beat = THREE.MathUtils.clamp(t - lastT, 1e-3, 0.5);
      lastT = t;
      // chi c'è attorno, per guardarsi e salutarsi
      crowd.length = 0;
      for (const w of walkers)
        if (w.o.visible && Math.hypot(w.o.position.x - me.x, w.o.position.z - me.z) < DETAIL)
          crowd.push(w.o);
      // passanti
      for (const w of walkers) {
        const { path } = w;
        const now = atTime(w.plan, t + w.start);
        let { s, dir, act } = now;
        const spot = path.line.at(path.s0 + s, path.off);
        // dal portone si entra e si esce anche davanti a tutti
        const far = act === 'dentro' ? Infinity : Math.hypot(spot.x - me.x, spot.z - me.z);
        const on = comesOut(w, far) && !w.gone && performance.now() > w.downUntil;
        const { turn, since, left } = now;
        let there = on && act !== 'dentro';
        if (w.shift) {
          // chi entra arriva prima della sirena, chi esce parte dopo: dietro il muro e in casa non c'è
          const q = navi.shift ?? NaN;
          const gone = ((q < 0 ? q + w.shift.early : q - w.shift.late) * w.speed) / path.len;
          const works = w.shift.night || hour > 8;
          there = on && works && (q < 0 ? gone > -1 && gone < 0 : gone > 0 && gone < 1);
          s = path.len * (q < 0 ? 1 + gone : 1 - gone);
          dir = q < 0 ? 1 : -1;
          act = undefined;
        }
        w.o.visible = there;
        if (!there) {
          w.fresh = true;
          continue;
        }
        // si tiene a destra (chi va in due sta già di fianco); quando si gira cambia lato un po' alla volta
        const lane = w.shift || w.talk ? 0 : dir * LANE_OFF;
        w.side = w.fresh ? lane : w.side + (lane - w.side) * Math.min(1, dt * 1.6);
        const at = path.line.at(path.s0 + s, path.off + w.side);
        if (Math.abs(at.x - me.x) + Math.abs(at.z - me.z) > FAR) {
          w.o.visible = false;
          w.fresh = true;
          continue;
        }
        let { x, z } = at;
        const dx = at.dx * dir,
          dz = at.dz * dir;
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
        const near = Math.hypot(x - me.x, z - me.z) < DETAIL;
        const floor = near ? stepAt(x, z) : w.path.y;
        w.step = w.fresh ? floor : w.step + (floor - w.step) * Math.min(1, dt * 12);
        w.o.position.set(x, w.step + city.heightAt(x, z), z);
        // si volta con calma; fermo in due si guardano in faccia
        let want = Math.atan2(-dx, -dz) + (act ? turn : 0);
        const mate = w.talk?.members.find((m) => m !== w.o && m.visible);
        if (act && mate && left > 1.1)
          want += (headTo(w.o.position, want, mate.position) ?? 0) * 0.95 - turn;
        const off = wrapAngle(want - w.yaw);
        w.yaw = w.fresh ? want : w.yaw + off * (1 - Math.exp(-dt * (act ? 3 : 6)));
        if (w.fresh) w.last.copy(w.o.position);
        w.fresh = false;
        w.o.rotation.y = w.yaw;
        // la strada fatta davvero in questo tempo: a pochi fotogrammi al secondo non devono sembrare di corsa
        const moved = Math.hypot(w.o.position.x - w.last.x, w.o.position.z - w.last.z);
        w.wobble.update(beat, w.o.position, w.yaw, Math.min(4, moved / beat));
        w.last.copy(w.o.position);
        if (!near) continue;
        const k = act ? Math.min(1, since * 2, left * 1.6) : 0;
        if (w.cig) w.cig.visible = act === 'fuma';
        gesture(w.tags, act, k, since);
        // chi ha davanti: il compagno di passeggiata, chi incrocia (e magari lo saluta), chi gli viene vicino
        let see: number | null = null;
        if (w.talk) {
          const { speaking, to } = inTalk(w.talk, w.o, t);
          speak(w.tags, speaking * (w.bag ? 0.4 : 0.9), t + w.phase);
          if (to) see = headTo(w.o.position, w.yaw, to.position);
        } else {
          let best = 3.2;
          for (const o of crowd) {
            if (o === w.o || !o.visible) continue;
            const d = Math.hypot(o.position.x - x, o.position.z - z);
            if (d >= best || d < 0.2) continue;
            const a = headTo(w.o.position, w.yaw, o.position);
            if (a === null) continue;
            best = d;
            see = a;
          }
          if (see !== null && w.seed % 3 === 0 && !w.broom && !act)
            gesture(w.tags, 'saluta', Math.min(1, (3.2 - best) * 1.5), t);
        }
        for (const p of people)
          if (Math.hypot(p.x - x, p.z - z) < 3 && Math.abs(p.y - w.o.position.y) < 2)
            see = headTo(w.o.position, w.yaw, p) ?? see;
        if (see === null && act === 'guarda') see = Math.sin(since * 0.9 + w.phase) * 0.8;
        w.look += ((see ?? 0) - w.look) * Math.min(1, dt * 5);
        if (w.tags.testa) w.tags.testa.rotation.y = w.look;
        // quello che pende resta dritto
        if (w.bag)
          w.bag.rotation.x =
            (w.broom ? 0.3 : 0) -
            w.tags['braccio-d']!.rotation.x -
            w.tags['avambraccio-d']!.rotation.x;
      }
      // le altalene vuote cigolano appena, col vento
      for (const s of seats) if (!s.pivot.visible) s.o.rotation.x = Math.sin(t * 1.3) * 0.05;
      // seduti
      for (const s of sitters) {
        if (s.o === filippBody && filipp?.update(dt, Date.now() + (clockOff ?? 0), people))
          continue;
        const far = Math.hypot(s.o.position.x - me.x, s.o.position.z - me.z);
        const on = comesOut(s, far) && !s.gone && (!s.shop || city.marketOpen());
        s.o.visible = on;
        if (!on) continue;
        if (s.swing) {
          s.o.rotation.x = Math.sin(t * 2.1 + s.phase) * 0.55;
          const seat = seats.find((q) => q.pivot === s.o);
          if (seat) seat.o.rotation.x = s.o.rotation.x;
          // si dà la spinta con le gambe
          for (const [o, x] of s.legs ?? [])
            o.rotation.x = x + 0.55 + Math.cos(t * 2.1 + s.phase) * 0.6;
        } else if (s.run) {
          const a = t * (1.6 / s.run.r) * 1.6 + s.phase;
          s.o.position.set(
            s.run.cx + Math.cos(a) * s.run.r,
            s.baseY,
            s.run.cz + Math.sin(a) * s.run.r,
          );
          // guarda dove corre
          s.o.rotation.y = Math.PI - a;
          s.wobble ??= createWobble(s.tags ?? {}, undefined, gaitOf('bimbo'));
          s.wobble.update(dt, s.o.position, s.o.rotation.y);
        } else if (s.tags && Math.hypot(s.o.position.x - me.x, s.o.position.z - me.z) < DETAIL) {
          s.idler!(dt, t, s.phase, {
            x: s.o.position.x,
            z: s.o.position.z,
            yaw: s.yaw,
            act: s.act,
            talk: s.talk,
            me: s.o,
            busy: !!s.prop,
            near: people,
            asleep: s.sleeps && hour < 7,
          });
          if (s.prop)
            s.prop.rotation.x =
              -s.tags['braccio-d']!.rotation.x - s.tags['avambraccio-d']!.rotation.x;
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
      /** mezza macchina della banda, per sapere se una del traffico ci è finita dentro */
      const gangSize = { hl: car?.half.x ?? 0, hw: car?.half.z ?? 0 };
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
      for (const v of traffic.update(now, daylight, inTheWay, navi.bridgeUp)) {
        const { x, z } = carOf.get(v)!.v.pose;
        sfx.honk([x, 1, z]);
      }
      for (const c of cars) {
        const { pose, trip } = c.v;
        const seen = c.v.shown;
        if (seen) {
          // poggia sui due assi: la quota è quella in mezzo, e pende da uno all'altro
          const axle = trip.size.hl * 0.62;
          const [rear, front] = [
            rideHeight(pose.x - pose.dx * axle),
            rideHeight(pose.x + pose.dx * axle),
          ];
          const y = (rear + front) / 2;
          const at = { x: pose.x, y: y + c.y, z: pose.z };
          rideRot.set(0, Math.atan2(-pose.dz, pose.dx), Math.atan2(front - rear, 2 * axle), 'YZX');
          const rot = rideQuat.setFromEuler(rideRot);
          // se qualcuno ci è già dentro (è comparsa lì, o le si è buttato sotto) non lo spinge via
          const inside =
            people.some(
              (p) => p.y < 1.2 && overlap(pose, trip.size, { ...pose, x: p.x, z: p.z }, POINT, 0.1),
            ) ||
            (!!gang && overlap(pose, trip.size, gang, gangSize, c.solid ? -0.4 : 0.1));
          const jump = Math.hypot(pose.x - c.o.position.x, pose.z - c.o.position.z) > 2;
          if (c.solid && !jump) {
            c.body.setNextKinematicTranslation(at);
            c.body.setNextKinematicRotation(rot);
          } else {
            c.body.setTranslation(at, true);
            c.body.setRotation(rot, true);
          }
          if (c.solid === inside) c.collider.setEnabled((c.solid = !inside));
          c.o.position.set(pose.x, y, pose.z);
          c.o.rotation.copy(rideRot);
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
      // piccioni: beccano per terra e scappano in volo da chi arriva, a piedi o in macchina
      const scary = [me, ...others, ...(car ? [car.pos] : []), ...rides.map((r) => r.pos)].filter(
        (q) => q.y < 2 && q.y > -3,
      );
      let fled: THREE.Vector3 | null = null;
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
        const from = scary.find(
          (q) =>
            Math.hypot(p.o.position.x - q.x, p.o.position.z - q.z) < (q === car?.pos ? 6 : 3.5),
        );
        if (from) {
          const dx = p.o.position.x - from.x,
            dz = p.o.position.z - from.z;
          const dd = Math.hypot(dx, dz) || 1;
          p.flying = 3 + Math.random();
          p.vel.set(
            (dx / dd) * 5 + (Math.random() - 0.5) * 3,
            4 + Math.random() * 2,
            (dz / dd) * 5 + (Math.random() - 0.5) * 3,
          );
          p.o.rotation.y = Math.atan2(-p.vel.x, -p.vel.z);
          fled = p.o.position;
          continue;
        }
        // becca: la testa (tutto il piccione) va su e giù; ogni tanto si gira
        const peck = Math.sin(t * 5 + p.phase);
        p.o.rotation.x = peck > 0.6 ? 0.5 : 0;
        if (Math.sin(t * 0.7 + p.phase * 3) > 0.98) p.o.rotation.y += dt * 4;
      }
      if (fled) sfx.flap([fled.x, 1, fled.z]);
      // suoni sparsi
      cooIn -= dt;
      if (cooIn < 0 && daylight > 0.3) {
        cooIn = 4 + Math.random() * 6;
        const p = pigeons[Math.floor(Math.random() * pigeons.length)]!;
        if (p.o.visible && p.flying <= 0) sfx.coo([p.o.position.x, 0.2, p.o.position.z]);
      }
      kidsIn -= dt;
      if (kidsIn < 0) {
        kidsIn = 5 + Math.random() * 8;
        // si sentono solo dove c'è qualcuno
        for (const k of playAt.filter(anyone)) sfx.kids([k.x, k.y, k.z]);
      }
      clackIn -= dt;
      if (clackIn < 0) {
        clackIn = 2 + Math.random() * 5;
        for (const k of dominoAt.filter(anyone)) sfx.place([k.x, k.y, k.z]);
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
