import * as THREE from 'three';
import { mulberry32 } from '@game/shared';
import { sfx } from '../audio/sfx';
import type { RGB } from '../render/clay';
import { assetMesh, seededRnd } from '../assets';
import type { DogLook, PersonLook } from '../characters/ragdoll';
import type { City } from '../world/city/city';
import { createWobble, type Wobble } from '../characters/wobble';

// La vita del quartiere, solo da vedere (non tocca il gioco): di giorno passanti, nonne sulle panchine,
// pensionati al domino, bambini alle giostre, macchine e filobus; sempre cani randagi, gatti e piccioni;
// di notte un paio di ubriachi. Tutto segue l'orologio del server (setClock), così ogni giocatore vede la
// stessa scena; chi viene steso (macchina, armi) passa da un messaggio. Gatti e piccioni fanno da sé.

type Kind = 'nonna' | 'nonno' | 'uomo' | 'donna' | 'bimbo';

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

export function createLife(scene: THREE.Scene, city: City) {
  const rnd = mulberry32(0x11fe);
  const { roads, half } = city.plan;
  const courts = [-70, 70].flatMap((x) => [-70, 70].map((z) => ({ x, z })));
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
    segs.push([c.x + 0.6, c.z - 38, c.x + 0.6, c.z + 38, 0.03]);
    segs.push([c.x - 36, c.z + 0.6, c.x + 36, c.z + 0.6, 0.03]);
  }
  const kinds: Kind[] = ['nonna', 'nonno', 'uomo', 'uomo', 'donna', 'donna', 'bimbo'];
  const addWalker = (
    seg: [number, number, number, number, number],
    kind: Kind,
    drunk = false,
    night = false,
  ) => {
    const [ax, az, bx, bz, y] = seg;
    const seed = Math.floor(rnd() * 1e9);
    const rig = personRig(kind, seededRnd(seed));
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
      ax,
      az,
      bx,
      bz,
      len: Math.hypot(bx - ax, bz - az),
      speed: drunk ? 0.6 : kind === 'nonna' ? 0.7 : kind === 'bimbo' ? 1.6 : 1 + rnd() * 0.4,
      phase: rnd() * 2,
      minDay: drunk || night ? -1 : 0.2 + rnd() * 0.7,
      maxDay: drunk ? 0.25 : night ? 0.35 : 2,
      drunk,
      singIn: 5 + rnd() * 20,
      y,
    });
  };
  for (let i = 0; i < 30; i++)
    addWalker(segs[Math.floor(rnd() * segs.length)]!, kinds[Math.floor(rnd() * kinds.length)]!);
  for (let i = 0; i < 3; i++) addWalker(segs[Math.floor(rnd() * segs.length)]!, 'uomo', true);
  // di notte: chi torna dal turno in fabbrica, chi va al forno a prendere il pane all'alba
  for (const k of ['uomo', 'uomo', 'donna', 'nonno', 'uomo'] as Kind[])
    addWalker(segs[Math.floor(rnd() * segs.length)]!, k, false, true);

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
    // il pelo: un numero solo, così il suo ragdoll è dello stesso colore
    const coat = rnd();
    const d = dog(() => coat);
    add(d.g);
    const c = courts[i % courts.length]!;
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
  let clockOff: number | null = null;
  let cooIn = 3,
    kidsIn = 4,
    clackIn = 3;

  return {
    /** per i test: i passanti visibili (posizione, tipo, se scansa o è a terra) */
    debug: () =>
      walkers.map((w) => ({
        kind: w.kind,
        pos: w.o.position.clone(),
        on: w.o.visible,
        dodge: w.dodge.length(),
        down: w.downUntil > performance.now(),
      })),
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
    /** un passante va a terra, finché non lo si rialza (raise): null se non c'è o c'è già */
    fell(i: number): { feet: THREE.Vector3; yaw: number; look: PersonLook } | null {
      const w = walkers[i];
      if (!w || w.downUntil || w.kind === 'bimbo') return null;
      w.downUntil = Infinity;
      w.o.visible = false;
      return {
        feet: w.o.position.clone(),
        yaw: w.o.rotation.y,
        look: { person: w.kind, rnd: seededRnd(w.seed) },
      };
    },
    raise(i: number) {
      const w = walkers[i];
      if (w) w.downUntil = 0;
    },
    /**
     * dt in secondi, daylight 1 = pieno giorno, me = posizione di chi guarda (piedi);
     * car: la macchina della banda (dove sta e quanto va), per buttarsi di lato quando arriva
     */
    update(
      dt: number,
      daylight: number,
      me: THREE.Vector3,
      car?: { pos: THREE.Vector3; vel: THREE.Vector3; honk: boolean },
      /** dove sono gli altri giocatori: passanti e macchine badano anche a loro */
      others: THREE.Vector3[] = [],
    ) {
      const people = [me, ...others];
      const carSpeed = car ? Math.hypot(car.vel.x, car.vel.z) : 0;
      const t = ((Date.now() + (clockOff ?? 0)) / 1000) % 100000;
      // passanti
      for (const w of walkers) {
        const on = daylight > w.minDay && daylight < w.maxDay && performance.now() > w.downUntil;
        w.o.visible = on;
        if (!on) continue;
        const u = wrap((t * w.speed) / w.len + w.phase, 0, 2);
        const fw = u < 1;
        const f = fw ? u : 2 - u;
        let x = w.ax + (w.bx - w.ax) * f,
          z = w.az + (w.bz - w.az) * f;
        const dx = ((w.bx - w.ax) / w.len) * (fw ? 1 : -1),
          dz = ((w.bz - w.az) / w.len) * (fw ? 1 : -1);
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
            if (seededRnd(w.seed + Math.floor(t / 3))() < chance) {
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
        w.o.position.set(x, w.y + city.heightAt(x, z), z);
        w.o.rotation.y = Math.atan2(-dx, -dz);
        w.wobble.update(dt, w.o.position, w.o.rotation.y);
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
        // il più vicino davanti al muso, chiunque sia
        let ahead = Infinity;
        for (const p of people) {
          const a = ((c.axis === 'x' ? p.x : p.z) - s) * c.dir;
          if (Math.abs((c.axis === 'x' ? p.z : p.x) - c.lane) < 1.6 && a > 0 && a < ahead)
            ahead = a;
        }
        const blocked = ahead < (c.speed > 7.5 ? 7.5 : 8.5);
        if (blocked) {
          c.lag += c.speed * dt;
          if (!c.honked) {
            c.honked = true;
            const p: [number, number, number] = c.axis === 'x' ? [s, 1, c.lane] : [c.lane, 1, s];
            sfx.honk(p);
          }
        } else {
          // strada libera: recupera il ritardo e torna in orario (così restano uguali per tutti)
          c.lag = Math.max(0, c.lag - c.speed * 0.2 * dt);
          if (ahead > 12) c.honked = false;
        }
        if (c.axis === 'x') c.o.position.set(s, 0.02, c.lane);
        else c.o.position.set(c.lane, 0.02, s);
      }
      // cani randagi: girano per i cortili, di notte abbaiano se ti avvicini
      for (const d of dogs) {
        if (d.down) continue;
        const x = d.c.x + Math.sin(t * d.k1 + d.p) * 22,
          z = d.c.z + Math.sin(t * d.k2 + d.p * 2) * 9;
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
        for (const k of dominoAt) sfx.drop([k.x, k.y, k.z]);
      }
    },
    dispose() {
      scene.remove(root);
    },
  };
}

export type Life = ReturnType<typeof createLife>;
