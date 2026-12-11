import * as THREE from 'three';
import { mulberry32 } from '@game/shared';
import { sfx } from '../audio/sfx';
import { clayMaterial, type RGB } from '../render/clay';
import { StaticBatch } from './batch';
import type { City } from './city';

// La vita del quartiere, solo da vedere (non tocca il gioco): di giorno passanti, nonne sulle panchine,
// pensionati al domino, bambini alle giostre, macchine e filobus; sempre cani randagi, gatti e piccioni;
// di notte un paio di ubriachi. Tutto segue l'orologio di sistema, così ogni giocatore vede più o meno
// la stessa scena senza mandare niente in rete.

const SPH = new THREE.SphereGeometry(1, 10, 8);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 10);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const eu = new THREE.Euler();
const v3 = new THREE.Vector3();
const sc = new THREE.Vector3();

type Geo = THREE.BufferGeometry;
function put(
  b: StaticBatch,
  geo: Geo,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  c: RGB,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  q.setFromEuler(eu.set(rx, ry, rz));
  m4.compose(v3.set(x, y, z), q, sc.set(sx, sy, sz));
  b.add(geo, m4, c);
}

const mat = clayMaterial({ vertexColors: true, amp: 0.012, freq: 7 });
const glowMat = clayMaterial({ vertexColors: true, unlit: true, amp: 0, freq: 1 });
const batch = () => new StaticBatch(1e6);

const SKINS: RGB[] = [
  [0.88, 0.66, 0.52],
  [0.8, 0.58, 0.45],
  [0.92, 0.72, 0.6],
];
const DARK: RGB = [0.06, 0.05, 0.05];

type Kind = 'nonna' | 'nonno' | 'uomo' | 'donna' | 'bimbo';

/** Una persona di plastilina, piedi a y = 0 e faccia verso -z. Con seatY è seduta a quell'altezza. */
function person(kind: Kind, rnd: () => number, seatY?: number) {
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]!;
  const b = batch();
  const skin = pick(SKINS);
  let top: RGB, legs: RGB;
  const skirt = kind === 'nonna' || (kind === 'donna' && rnd() < 0.7);
  switch (kind) {
    case 'nonna':
      top = pick([
        [0.25, 0.2, 0.3],
        [0.35, 0.18, 0.2],
        [0.2, 0.25, 0.35],
        [0.4, 0.33, 0.28],
      ]);
      legs = [0.35, 0.3, 0.28];
      break;
    case 'nonno':
      top = pick([
        [0.3, 0.3, 0.3],
        [0.35, 0.28, 0.2],
        [0.25, 0.3, 0.28],
        [0.82, 0.8, 0.74],
      ]);
      legs = [0.2, 0.2, 0.22];
      break;
    case 'uomo':
      top = pick([
        [0.15, 0.2, 0.45],
        [0.12, 0.12, 0.14],
        [0.45, 0.1, 0.1],
        [0.86, 0.85, 0.8],
        [0.3, 0.45, 0.3],
      ]);
      legs = pick([
        [0.15, 0.2, 0.45],
        [0.12, 0.12, 0.14],
        [0.3, 0.3, 0.34],
      ]);
      break;
    case 'donna':
      top = pick([
        [0.75, 0.4, 0.5],
        [0.3, 0.55, 0.6],
        [0.85, 0.75, 0.4],
        [0.9, 0.9, 0.85],
        [0.6, 0.2, 0.25],
      ]);
      legs = skirt ? skin : [0.2, 0.25, 0.4];
      break;
    case 'bimbo':
      top = pick([
        [0.85, 0.3, 0.2],
        [0.2, 0.5, 0.8],
        [0.9, 0.8, 0.3],
        [0.3, 0.65, 0.35],
      ]);
      legs = skin;
      break;
  }
  const seated = seatY !== undefined;
  const hip = seated ? seatY + 0.08 : 0.62;
  const belly = kind === 'nonno' ? 1.18 : kind === 'nonna' ? 1.12 : 1;
  // gambe e scarpe
  for (const s of [-1, 1]) {
    if (!seated) {
      put(b, CYL, s * 0.11, 0.31, 0, 0.075, 0.62, 0.075, legs);
      put(b, SPH, s * 0.11, 0.05, -0.06, 0.09, 0.06, 0.14, DARK);
    } else {
      put(b, CYL, s * 0.11, hip, -0.2, 0.08, 0.42, 0.08, legs, Math.PI / 2);
      put(b, CYL, s * 0.11, hip / 2, -0.4, 0.07, hip, 0.07, legs);
      put(b, SPH, s * 0.11, 0.05, -0.47, 0.09, 0.06, 0.14, DARK);
    }
  }
  // busto, gonna, braccia
  put(b, SPH, 0, hip + 0.33, 0, 0.27 * belly, 0.4, 0.22 * belly, top);
  if (skirt) {
    if (seated) put(b, SPH, 0, hip + 0.03, -0.14, 0.28, 0.12, 0.3, top);
    else put(b, SPH, 0, hip - 0.02, 0, 0.3, 0.32, 0.26, top);
  }
  for (const s of [-1, 1]) {
    put(b, SPH, s * 0.3 * belly, hip + 0.3, 0, 0.09, 0.3, 0.09, top, 0, 0, s * 0.15);
    put(b, SPH, s * 0.34 * belly, hip + 0.02, -0.02, 0.07, 0.07, 0.07, skin);
  }
  // testa
  const hy = hip + 0.93;
  put(b, SPH, 0, hy, 0, 0.2, 0.21, 0.2, skin);
  put(b, SPH, 0, hy - 0.02, -0.2, 0.05, 0.05, 0.06, skin);
  for (const s of [-1, 1]) put(b, SPH, s * 0.075, hy + 0.05, -0.17, 0.03, 0.035, 0.02, DARK);
  const hair = pick<RGB>([
    [0.15, 0.1, 0.07],
    [0.4, 0.27, 0.15],
    [0.6, 0.42, 0.2],
    [0.1, 0.09, 0.08],
  ]);
  switch (kind) {
    case 'nonna': {
      const k = pick<RGB>([
        [0.8, 0.2, 0.2],
        [0.9, 0.85, 0.7],
        [0.3, 0.35, 0.6],
        [0.7, 0.6, 0.2],
        [0.25, 0.25, 0.27],
      ]);
      put(b, SPH, 0, hy + 0.06, 0.07, 0.22, 0.2, 0.2, k);
      put(b, SPH, 0, hy - 0.17, -0.1, 0.05, 0.04, 0.04, k);
      // la sporta con l'anguria o il pane
      if (!seated && rnd() < 0.6)
        put(
          b,
          SPH,
          0.4,
          hip - 0.12,
          -0.02,
          0.13,
          0.13,
          0.13,
          rnd() < 0.5 ? [0.2, 0.42, 0.2] : [0.75, 0.55, 0.3],
        );
      break;
    }
    case 'nonno': {
      const cap = pick<RGB>([
        [0.3, 0.3, 0.32],
        [0.35, 0.3, 0.25],
        [0.2, 0.22, 0.3],
      ]);
      put(b, CYL, 0, hy + 0.15, 0.01, 0.21, 0.07, 0.22, cap);
      put(b, CYL, 0, hy + 0.13, -0.17, 0.12, 0.02, 0.1, cap);
      put(b, SPH, 0, hy - 0.08, -0.18, 0.09, 0.03, 0.03, [0.75, 0.74, 0.7]);
      break;
    }
    case 'uomo':
      put(b, SPH, 0, hy + 0.06, 0.03, 0.205, 0.18, 0.2, hair);
      if (rnd() < 0.5) put(b, SPH, 0, hy - 0.08, -0.18, 0.09, 0.03, 0.03, hair);
      break;
    case 'donna':
      put(b, SPH, 0, hy + 0.05, 0.05, 0.22, 0.22, 0.21, hair);
      put(b, SPH, 0, hy + 0.12, 0.2, 0.09, 0.09, 0.09, hair);
      break;
    case 'bimbo':
      put(b, SPH, 0, hy + 0.07, 0.03, 0.21, 0.17, 0.2, hair);
      break;
  }
  const g = b.build(mat);
  if (kind === 'bimbo') g.scale.setScalar(0.62);
  return g;
}

function dog(rnd: () => number) {
  const b = batch();
  const coat = (
    [
      [0.55, 0.4, 0.25],
      [0.2, 0.17, 0.15],
      [0.75, 0.68, 0.55],
      [0.45, 0.3, 0.2],
    ] as RGB[]
  )[Math.floor(rnd() * 4)]!;
  const dark: RGB = [coat[0] * 0.5, coat[1] * 0.5, coat[2] * 0.5];
  put(b, SPH, 0, 0.42, 0, 0.16, 0.16, 0.34, coat);
  put(b, SPH, 0, 0.6, -0.36, 0.13, 0.13, 0.13, coat);
  put(b, SPH, 0, 0.56, -0.48, 0.07, 0.06, 0.09, coat);
  put(b, SPH, 0, 0.58, -0.57, 0.03, 0.03, 0.03, DARK);
  for (const s of [-1, 1]) {
    put(b, SPH, s * 0.09, 0.72, -0.33, 0.04, 0.08, 0.03, dark, 0, 0, s * 0.4);
    put(b, SPH, s * 0.05, 0.64, -0.46, 0.02, 0.02, 0.02, DARK);
    for (const z of [-0.2, 0.2]) put(b, CYL, s * 0.09, 0.17, z, 0.04, 0.34, 0.04, coat);
  }
  const g = b.build(mat);
  const tb = batch();
  put(tb, CYL, 0, 0.13, 0, 0.03, 0.26, 0.03, coat);
  const tail = tb.build(mat);
  tail.position.set(0, 0.5, 0.3);
  tail.rotation.x = 0.7;
  g.add(tail);
  return { g, tail };
}

function cat(rnd: () => number) {
  const b = batch();
  const fur = (
    [
      [0.2, 0.19, 0.18],
      [0.8, 0.5, 0.25],
      [0.6, 0.58, 0.55],
      [0.9, 0.88, 0.82],
    ] as RGB[]
  )[Math.floor(rnd() * 4)]!;
  put(b, SPH, 0, 0.15, 0, 0.12, 0.16, 0.13, fur);
  put(b, SPH, 0, 0.36, -0.04, 0.09, 0.085, 0.085, fur);
  for (const s of [-1, 1]) {
    put(b, BOX, s * 0.05, 0.45, -0.04, 0.04, 0.06, 0.02, fur, 0, 0, s * 0.3);
    put(b, SPH, s * 0.035, 0.38, -0.12, 0.018, 0.022, 0.01, [0.6, 0.7, 0.2]);
  }
  put(b, CYL, 0.1, 0.03, 0.1, 0.025, 0.3, 0.025, fur, Math.PI / 2, 0.8, 0);
  return b.build(mat);
}

function pigeon() {
  const b = batch();
  put(b, SPH, 0, 0.1, 0, 0.07, 0.07, 0.11, [0.5, 0.52, 0.56]);
  put(b, SPH, 0, 0.18, -0.08, 0.045, 0.045, 0.045, [0.35, 0.42, 0.42]);
  put(b, SPH, 0, 0.18, -0.125, 0.012, 0.012, 0.02, [0.3, 0.25, 0.2]);
  for (const s of [-1, 1]) put(b, SPH, s * 0.06, 0.11, 0.02, 0.02, 0.045, 0.09, [0.42, 0.44, 0.48]);
  return b.build(mat);
}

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
  const b = batch();
  put(b, BOX, 0, 0.62, 0, 4.1, 0.6, 1.62, c);
  put(b, BOX, -0.25, 1.18, 0, 2.0, 0.55, 1.45, c);
  put(b, BOX, -0.25, 1.18, 0, 2.02, 0.42, 1.38, [0.05, 0.06, 0.08]);
  for (const s of [-1, 1]) {
    put(b, BOX, s * 2.06, 0.45, 0, 0.1, 0.12, 1.66, [0.7, 0.7, 0.68]);
    for (const a of [-1, 1])
      put(b, CYL, s * 1.3, 0.32, a * 0.78, 0.32, 0.22, 0.32, [0.08, 0.08, 0.08], Math.PI / 2);
  }
  const g = b.build(mat);
  const lb = batch();
  for (const a of [-0.55, 0.55]) {
    put(lb, BOX, 2.08, 0.68, a, 0.06, 0.16, 0.24, [1, 0.95, 0.75]);
    put(lb, BOX, -2.08, 0.68, a, 0.06, 0.12, 0.22, [0.9, 0.1, 0.05]);
  }
  const lamps = lb.build(glowMat);
  g.add(lamps);
  return { g, lamps };
}

/** Filobus crema e blu: muso verso +x, le aste salgono ai fili sopra il centro del viale. */
function trolleybus(laneZ: number) {
  const b = batch();
  const cream: RGB = [0.86, 0.82, 0.68],
    blue: RGB = [0.2, 0.32, 0.55];
  put(b, BOX, 0, 1.65, 0, 11, 2.5, 2.5, cream);
  put(b, BOX, 0, 0.75, 0, 11.04, 0.5, 2.54, blue);
  put(b, BOX, 0, 2.0, 0, 11.06, 0.8, 2.4, [0.08, 0.1, 0.12]);
  put(b, BOX, 5.53, 2.0, 0, 0.04, 0.9, 2.2, [0.08, 0.1, 0.12]);
  put(b, BOX, 0, 2.95, 0, 9, 0.12, 2.2, [0.6, 0.6, 0.58]);
  for (const x of [-3.5, 3.5])
    for (const s of [-1, 1])
      put(b, CYL, x, 0.5, s * 1.2, 0.5, 0.3, 0.5, [0.08, 0.08, 0.08], Math.PI / 2);
  // aste: dal tetto, inclinate all'indietro fino ai fili a 6.6 m, sopra z = ±0.6
  for (const wz of [-0.6, 0.6]) {
    const dz = wz - laneZ,
      dy = 6.6 - 3.0,
      dx = -4.5;
    const len = Math.hypot(dx, dy, dz);
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    m4.compose(
      new THREE.Vector3(1 + dx / 2, 3 + dy / 2, dz / 2),
      q,
      new THREE.Vector3(0.04, len, 0.04),
    );
    b.add(CYL, m4, [0.15, 0.15, 0.15]);
  }
  return b.build(mat);
}

const wrap = (v: number, a: number, b: number) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));

export function createLife(scene: THREE.Scene, city: City) {
  const rnd = mulberry32(0x11fe);
  const { roads, half } = city.plan;
  const courts = [-50, 50].flatMap((x) => [-50, 50].map((z) => ({ x, z })));
  const root = new THREE.Group();
  scene.add(root);
  const add = <T extends THREE.Object3D>(o: T) => (root.add(o), o);

  // ---- passanti sui marciapiedi e sui vialetti dei cortili (avanti e indietro)
  interface Walker {
    o: THREE.Object3D;
    ax: number;
    az: number;
    bx: number;
    bz: number;
    len: number;
    speed: number;
    phase: number;
    minDay: number;
    maxDay: number;
    drunk: boolean;
    singIn: number;
    y: number;
  }
  const walkers: Walker[] = [];
  const segs: [number, number, number, number, number][] = [];
  const cuts = [-half, ...roads.flatMap((o) => [o - 7.5, o + 7.5]), half].sort((a, b) => a - b);
  for (const r of roads)
    for (const s of [-1, 1])
      for (let i = 0; i < cuts.length - 1; i += 2) {
        const a = cuts[i]! + 1,
          b = cuts[i + 1]! - 1;
        if (b - a < 20) continue;
        segs.push([a, r + s * 5.6, b, r + s * 5.6, 0.12]);
        segs.push([r + s * 5.6, a, r + s * 5.6, b, 0.12]);
      }
  for (const c of courts) {
    segs.push([c.x + 0.6, c.z - 28, c.x + 0.6, c.z + 28, 0.03]);
    segs.push([c.x - 26, c.z + 0.6, c.x + 26, c.z + 0.6, 0.03]);
  }
  const kinds: Kind[] = ['nonna', 'nonno', 'uomo', 'uomo', 'donna', 'donna', 'bimbo'];
  const addWalker = (seg: [number, number, number, number, number], kind: Kind, drunk = false) => {
    const [ax, az, bx, bz, y] = seg;
    walkers.push({
      o: add(person(kind, rnd)),
      ax,
      az,
      bx,
      bz,
      len: Math.hypot(bx - ax, bz - az),
      speed: drunk ? 0.6 : kind === 'nonna' ? 0.7 : kind === 'bimbo' ? 1.6 : 1 + rnd() * 0.4,
      phase: rnd() * 2,
      minDay: drunk ? -1 : 0.2 + rnd() * 0.7,
      maxDay: drunk ? 0.25 : 2,
      drunk,
      singIn: 5 + rnd() * 20,
      y,
    });
  };
  for (let i = 0; i < 30; i++)
    addWalker(segs[Math.floor(rnd() * segs.length)]!, kinds[Math.floor(rnd() * kinds.length)]!);
  for (let i = 0; i < 2; i++) addWalker(segs[Math.floor(rnd() * segs.length)]!, 'uomo', true);

  // ---- gente seduta: nonne sulle panchine, domino, bambini alle giostre
  interface Sitter {
    o: THREE.Object3D;
    baseY: number;
    yaw: number;
    minDay: number;
    phase: number;
    swing?: boolean;
    run?: { cx: number; cz: number; r: number };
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
  for (const c of courts) {
    // nonne sulle panchine (di fronte, a spettegolare)
    for (const dz of [-3, 3])
      for (const dx of [-0.45, 0.45])
        if (rnd() < 0.8)
          sit(person('nonna', rnd, 0.45), c.x + 11 + dx, 0, c.z + dz, dz < 0 ? Math.PI : 0, 0.45);
    // domino: quattro pensionati attorno al tavolo
    for (const s of [-1, 1])
      for (const dx of [-0.4, 0.4])
        sit(
          person('nonno', rnd, 0.25),
          c.x - 12 + dx,
          0,
          c.z - 8 + s * 0.9,
          s < 0 ? Math.PI : 0,
          0.35,
        );
    dominoAt.push(new THREE.Vector3(c.x - 12, 0.8, c.z - 8));
    // altalena: il bambino oscilla attorno alla sbarra
    const pivot = new THREE.Group();
    const kid = person('bimbo', rnd, 0);
    kid.position.set(0, -1.95 * 1, 0);
    pivot.add(kid);
    sit(pivot, c.x, 2.5, c.z - 6, 0, 0.45, { swing: true });
    // sabbiera e due che corrono attorno al castello
    sit(person('bimbo', rnd, 0.25), c.x - 6, 0, c.z + 3, rnd() * 6, 0.45);
    for (let k = 0; k < 2; k++)
      sit(person('bimbo', rnd), c.x + 6, 0, c.z + 2, 0, 0.45, {
        run: { cx: c.x + 6, cz: c.z + 2, r: 2.6 + k * 1.2 },
      });
    playAt.push(new THREE.Vector3(c.x + 3, 1, c.z));
  }

  // venditori dietro ai banchi del mercato
  for (const st of city.plan.stalls) {
    const back = st.yaw === 0 ? 1 : -1;
    sit(
      person(rnd() < 0.6 ? 'nonna' : 'uomo', rnd),
      st.x + (rnd() - 0.5),
      0,
      st.z + back * 0.95,
      st.yaw,
      0.4,
    );
  }

  // ---- macchine e filobus
  interface Car {
    o: THREE.Object3D;
    lamps?: THREE.Object3D;
    axis: 'x' | 'z';
    dir: 1 | -1;
    lane: number;
    speed: number;
    phase: number;
    lag: number;
    minDay: number;
    honked: boolean;
  }
  const cars: Car[] = [];
  for (let i = 0; i < 12; i++) {
    const r = roads[Math.floor(rnd() * roads.length)]!;
    // il viale centrale lungo x è dei filobus
    const axis = r === 0 || rnd() < 0.5 ? 'z' : 'x';
    const dir = rnd() < 0.5 ? 1 : -1;
    // si guida a destra: verso +x la corsia è a +z, verso +z è a -x
    const lane = r + (axis === 'x' ? dir : -dir) * 1.8;
    const { g, lamps } = movingCar(CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)]!);
    g.rotation.y = axis === 'x' ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    cars.push({
      o: add(g),
      lamps,
      axis,
      dir,
      lane,
      speed: 8 + rnd() * 5,
      phase: rnd() * 1000,
      lag: 0,
      minDay: i < 3 ? -1 : rnd() * 0.8,
      honked: false,
    });
  }
  for (const dir of [1, -1] as const) {
    const lane = dir * 1.8;
    // girato di 180°: nel suo sistema la corsia sta dall'altra parte
    const g = trolleybus(dir > 0 ? lane : -lane);
    g.rotation.y = dir > 0 ? 0 : Math.PI;
    cars.push({
      o: add(g),
      axis: 'x',
      dir,
      lane,
      speed: 7,
      phase: dir > 0 ? 0 : 150,
      lag: 0,
      minDay: 0.35,
      honked: false,
    });
  }

  // ---- animali
  const dogs = Array.from({ length: 5 }, (_, i) => {
    const d = dog(rnd);
    add(d.g);
    const c = courts[i % courts.length]!;
    return {
      ...d,
      c,
      k1: 0.05 + rnd() * 0.04,
      k2: 0.04 + rnd() * 0.04,
      p: rnd() * 10,
      barkCd: 0,
      last: new THREE.Vector3(),
    };
  });
  const cats = Array.from({ length: 6 }, (_, i) => {
    const o = add(cat(rnd));
    const c = courts[i % courts.length]!;
    // sui cassonetti o sul tetto dei garage
    if (i < 4) o.position.set(c.x - 18 + Math.floor(rnd() * 3) * 1.8, 1.3, c.z + 22);
    else o.position.set(c.x - 6 + rnd(), 0.3, c.z + 3);
    o.rotation.y = rnd() * 6;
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
  const flocks = [
    ...courts.map((c) => new THREE.Vector3(c.x + 3, 0, c.z + 9)),
    new THREE.Vector3(-14, 0.05, 4.5),
    new THREE.Vector3(14, 0.05, -4.5),
  ];
  for (const f of flocks)
    for (let k = 0; k < 7; k++) {
      const home = f.clone().add(new THREE.Vector3((rnd() - 0.5) * 4, 0, (rnd() - 0.5) * 3));
      const o = add(pigeon());
      o.position.copy(home);
      pigeons.push({ o, home, vel: new THREE.Vector3(), flying: 0, away: 0, phase: rnd() * 10 });
    }
  let cooIn = 3,
    kidsIn = 4,
    clackIn = 3;

  return {
    /** dt in secondi, daylight 1 = pieno giorno, me = posizione di chi guarda (piedi) */
    update(dt: number, daylight: number, me: THREE.Vector3) {
      const t = (Date.now() / 1000) % 100000;
      // passanti
      for (const w of walkers) {
        const on = daylight > w.minDay && daylight < w.maxDay;
        w.o.visible = on;
        if (!on) continue;
        const u = wrap((t * w.speed) / w.len + w.phase, 0, 2);
        const fw = u < 1;
        const f = fw ? u : 2 - u;
        let x = w.ax + (w.bx - w.ax) * f,
          z = w.az + (w.bz - w.az) * f;
        const dx = ((w.bx - w.ax) / w.len) * (fw ? 1 : -1),
          dz = ((w.bz - w.az) / w.len) * (fw ? 1 : -1);
        const step = t * w.speed * 5 + w.phase * 10;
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
        } else w.o.rotation.z = Math.sin(step) * 0.05;
        // si scansa se gli vai addosso
        const ox = x - me.x,
          oz = z - me.z;
        const dd = Math.hypot(ox, oz);
        if (dd < 1.2 && dd > 0.01) {
          x += (ox / dd) * (1.2 - dd);
          z += (oz / dd) * (1.2 - dd);
        }
        w.o.position.set(x, w.y + Math.abs(Math.sin(step)) * 0.05, z);
        w.o.rotation.y = Math.atan2(-dx, -dz);
      }
      // seduti
      for (const s of sitters) {
        const on = daylight > s.minDay;
        s.o.visible = on;
        if (!on) continue;
        if (s.swing) s.o.rotation.x = Math.sin(t * 2.1 + s.phase) * 0.55;
        else if (s.run) {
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
      // macchine: se sei in mezzo alla corsia frenano e suonano il clacson
      const lim = half + 20;
      for (const c of cars) {
        const on = daylight > c.minDay;
        c.o.visible = on;
        if (c.lamps) c.lamps.visible = daylight < 0.55;
        if (!on) continue;
        const sched = t * c.speed + c.phase - c.lag;
        const s = wrap(sched * c.dir, -lim, lim);
        const along = c.axis === 'x' ? me.x : me.z,
          across = c.axis === 'x' ? me.z : me.x;
        const ahead = (along - s) * c.dir;
        const blocked =
          Math.abs(across - c.lane) < 1.6 && ahead > 0 && ahead < (c.speed > 7.5 ? 7.5 : 8.5);
        if (blocked) {
          c.lag += c.speed * dt;
          if (!c.honked) {
            c.honked = true;
            const p: [number, number, number] = c.axis === 'x' ? [s, 1, c.lane] : [c.lane, 1, s];
            sfx.honk(p);
          }
        } else if (ahead > 12 || ahead < 0) c.honked = false;
        if (c.axis === 'x') c.o.position.set(s, 0.02, c.lane);
        else c.o.position.set(c.lane, 0.02, s);
      }
      // cani randagi: girano per i cortili, di notte abbaiano se ti avvicini
      for (const d of dogs) {
        const x = d.c.x + Math.sin(t * d.k1 + d.p) * 22,
          z = d.c.z + Math.sin(t * d.k2 + d.p * 2) * 9;
        const vx = x - d.last.x,
          vz = z - d.last.z;
        if (vx * vx + vz * vz > 1e-6) d.g.rotation.y = Math.atan2(-vx, -vz);
        d.last.set(x, 0, z);
        d.g.position.set(x, Math.abs(Math.sin(t * 8 + d.p)) * 0.04, z);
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
        for (const k of dominoAt) sfx.drop([k.x, k.y, k.z]);
      }
    },
    dispose() {
      scene.remove(root);
    },
  };
}
