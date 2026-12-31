import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import {
  BOAT_LOAD,
  BOAT_SEATS,
  type ClientMessage,
  type GroceryId,
  type ItemKind,
  type PlayerState,
  type SidecarState,
  type Vec3,
  wrapAngle,
} from '@game/shared';
import { assetMesh } from '../assets';
import { AXLE, DIAL, GETAWAY_REAR, SEDAN_PARTS, STEERING } from '../assets/catalog/veicoli/veicoli';
import { createEngine, createTyres, sfx } from '../audio/sfx';
import type { makePuppetRig } from '../characters/puppet';
import { type Spot, spotOn } from '../characters/driverHands';
import { sitOn, type SeatKind } from '../characters/sit';
import { heavyMass } from '../items/grab';
import type { Physics } from '../world/physics';
import { AUTO_TUNE, BOAT_TUNE, Glide, MOTO, VAN_TUNE, type GlideTune } from './glide';
import { createProbe } from './probe';
import { RideKeys, SeatedRider } from './rideKit';
import { strap } from './strap';

// La moto col sidecar delle villette (docs/design.md, «Le villette», colpo 3): certe notti sta nel cortile di una
// villetta (sidecarVilla in shared/items.ts), troppo grossa per il baule. La guida chiunque; la muove il client di
// chi ci sta sopra (come il motorino), gli altri seguono gli snapshot; il server tiene chi la guida e dov'è e, se
// all'alba è alla base, la vende. Il motore è vecchio e fa un gran baccano. È anche la moto del quinto nel colpo in
// banca, e lì ci si deve scappare (Phil, 24 dicembre: «rendi la fisica di guida decente»). Come si guidano sta in glide.ts.

// Lo stesso codice muove i due mezzi da rubare per il colpo in banca (docs/colpo-banca.md): il furgone delle armi, che
// finché non lo si ferma gira da solo (lo muove il server), e l'auto della fuga.

/** l'asse della forcella, nel sistema della moto (blender/moto-sidecar/moto.py) */
const FORK = new THREE.Vector3(-0.31, 0.65, 0).normalize();
/** a che velocità si cambia (m/s): il motore sale e ricade a ogni marcia */
const GEARS = [0, 7, 13, 20, 30];
/** il pomello del cambio del furgone (blender/van-armi/interni.py) */
const VAN_LEVER = new THREE.Vector3(0.965, 1.09, -0.12);
const SEND_MS = 60;
type RideKind = 'sidecar' | 'van' | 'auto' | 'barca';
/** come ci si siede (characters/sit.ts) */
const POSE: Record<RideKind, SeatKind> = {
  sidecar: 'moto',
  van: 'van',
  auto: 'fuga',
  barca: 'barca',
};
/** la barca: dove stanno le cose pesanti caricate sul fondo */
const DECK_SLOTS: [number, number, number][] = [
  [1.35, 0.02, 0.38],
  [1.35, 0.02, -0.38],
  [-0.75, 0.02, 0.4],
  [-0.75, 0.02, -0.4],
];
/**
 * La barchetta della moto (blender/moto-sidecar/moto.py): il centro in z, l'abitacolo aperto (da dietro al parabrezza),
 * il bordo e quanto è largo, e la coda con la ruota di scorta coricata sopra
 */
const TUB = { z: 0.75, back: -0.52, front: 0.14, rim: 0.75, half: 0.28, tail: 0.87 };
/** quanto pesa chi si siede nel sidecar, coi numeri di heavyMass (items/grab.ts), e quanti carichi d'oro fa un chilo */
const SITTER = 40;
const LOADS_PER_MASS = 0.15;
interface Spec {
  tune: GlideTune;
  /** dove si siede e quanto stanno sopra gli occhi, nel sistema del mezzo (davanti +x) */
  seat: THREE.Vector3;
  eye: number;
  /** gli occhi, quanto più avanti del sedere */
  ahead: number;
  /** salendo si guarda un po' in giù (rad): la strada, e in fondo le mani */
  gaze: number;
  /** la scatola solida: mezze misure e centro */
  half: [number, number, number];
  at: [number, number, number];
  /** mezzo passo, per la pendenza; quanto di lato si scende */
  axle: number;
  out: number;
  /** la moto: la forcella, le ruote che girano, le gomme che si sentono */
  moto?: boolean;
  /** quanto si corica in curva (rad per m/s²), girando a sinistra e a destra, e al massimo */
  roll: { left: number; right: number; max: [number, number] };
  /** la visuale da fuori: quanto indietro, a che altezza guarda, di quanto sta più su, dove punta */
  view: { dist: number; look: number; up: number; aim: number };
  /** gli altri posti, dove si siedono i passeggeri; `pose`: come, se non come chi guida */
  more?: THREE.Vector3[];
  pose?: SeatKind;
  model(): ReturnType<typeof assetMesh>;
}
/** i raggi delle ruote della moto */
const WHEEL_R: [string, number][] = [
  ['ruota-ant', 0.33],
  ['ruota-post', 0.33],
  ['ruota-sc', 0.3],
];
/** monta un volante sul piantone; gira col pezzo «sterzo» */
function mountWheel(
  m: ReturnType<typeof assetMesh>,
  id: string,
  at: [number, number, number],
  tilt: number,
) {
  const holder = new THREE.Group();
  holder.position.set(...at);
  holder.rotation.z = tilt;
  const ring = assetMesh(id).group;
  holder.add(ring);
  m.group.add(holder);
  m.tags.sterzo = ring;
}
/** l'auto rubata per il colpo: scocca, ruote e volante, a luci spente */
export function stolenCar() {
  const m = assetMesh('auto-fuga');
  if (m.tags.fari) m.tags.fari.visible = false;
  if (m.tags.stop) m.tags.stop.visible = false;
  // quadro e radio spenti: sul cruscotto resta solo la N
  for (const [name, o] of Object.entries(m.tags))
    if (
      name === 'radio-luce' ||
      (name.startsWith('marcia-') && name !== 'marcia-N') ||
      name.startsWith('assetto-')
    )
      o.visible = false;
  for (const x of [AXLE.front, GETAWAY_REAR])
    for (const z of [-0.715, 0.715]) {
      const w = assetMesh('auto-fuga-ruota').group;
      w.position.set(x, 0.3, z);
      if (z < 0) w.rotation.y = Math.PI;
      m.group.add(w);
    }
  mountWheel(m, 'auto-fuga-volante', [STEERING.x, STEERING.y, -0.37], STEERING.tilt);
  return m;
}
const SPEC: Record<RideKind, Spec> = {
  sidecar: {
    tune: MOTO,
    moto: true,
    seat: new THREE.Vector3(-0.15, 0.78, 0),
    more: [new THREE.Vector3(-0.3, 0.42, TUB.z)],
    pose: 'carrozzino',
    eye: 0.74,
    ahead: 0.03,
    gaze: -0.25,
    half: [1.05, 0.45, 0.8],
    at: [0, 0.5, 0.45],
    // girando a sinistra affonda appena la molla del sidecar; quando si alza lo dice threeWheels.ts
    roll: { left: 0.0022, right: 0, max: [0, 0.025] },
    axle: 0.75,
    out: 1,
    view: { dist: 4.4, look: 1.15, up: 1.1, aim: 0.8 },
    model() {
      const m = assetMesh('moto-sidecar');
      // la ruota davanti gira anche con la forcella
      m.group.updateMatrixWorld(true);
      if (m.tags.sterzo && m.tags['ruota-ant']) m.tags.sterzo.attach(m.tags['ruota-ant']);
      return m;
    },
  },
  van: {
    tune: VAN_TUNE,
    seat: new THREE.Vector3(0.72, 0.95, -0.47),
    eye: 0.78,
    ahead: 0.1,
    gaze: -0.25,
    half: [2.45, 0.8, 0.95],
    at: [0, 1.25, 0],
    roll: { left: 0.011, right: 0.011, max: [-0.075, 0.075] },
    axle: 1.45,
    out: 1.7,
    view: { dist: 6.6, look: 1.9, up: 1.5, aim: 1.35 },
    model() {
      const m = assetMesh('van-armi');
      m.group.add(assetMesh('van-armi-interni').group);
      const dash = assetMesh('van-armi-quadro');
      dash.group.position.set(1.36, 1.2, -0.47);
      dash.group.rotation.z = -0.55;
      m.group.add(dash.group);
      Object.assign(m.tags, dash.tags);
      mountWheel(m, 'van-armi-volante', [1.12, 1.2, -0.47], -0.9);
      return m;
    },
  },
  auto: {
    tune: AUTO_TUNE,
    seat: new THREE.Vector3(-0.15, 0.47, -0.37),
    eye: 0.72,
    ahead: 0.1,
    gaze: -0.08,
    half: [2.03, 0.45, 0.8],
    at: [0, 0.75, 0],
    roll: { left: 0.007, right: 0.007, max: [-0.06, 0.06] },
    axle: 1.2,
    out: 1.5,
    view: { dist: 5.2, look: 1.55, up: 1.35, aim: 1.25 },
    model: stolenCar,
  },
  // la barca col fuoribordo del porto (docs/porto.md)
  barca: {
    tune: BOAT_TUNE,
    seat: new THREE.Vector3(-1.9, 0.45, 0.4),
    more: [
      new THREE.Vector3(0.4, 0.45, 0.42),
      new THREE.Vector3(0.4, 0.45, -0.42),
      new THREE.Vector3(-1.9, 0.45, -0.42),
    ],
    eye: 0.8,
    ahead: 0.05,
    gaze: -0.12,
    half: [2.6, 0.4, 0.9],
    at: [-0.2, 0.3, 0],
    roll: { left: 0.03, right: 0.03, max: [-0.12, 0.12] },
    axle: 2,
    out: 1.6,
    view: { dist: 6, look: 1.3, up: 1.6, aim: 0.8 },
    model: () => assetMesh('barca-motore'),
  },
};

/** il mezzo intero ma fermo, con ruote e volante: per chi lo vuole solo vedere (la riserva del colpo, il garage) */
export const stillRide = (kind: RideKind) => SPEC[kind].model();

export type Sidecar = ReturnType<typeof createSidecar>;

export function createSidecar(
  scene: THREE.Scene,
  phys: Physics,
  heightAt: (x: number, z: number) => number,
  /** dove sta nel cortile prima che qualcuno la prenda */
  home: { pos: THREE.Vector3; yaw: number },
  apt: string,
  kind: RideKind = 'sidecar',
) {
  const spec = SPEC[kind];
  const { RAPIER: R, world } = phys;
  const root = new THREE.Group();
  const pitchG = new THREE.Group();
  root.add(pitchG);
  const m = spec.model();
  pitchG.add(m.group);
  // l'ombra segue il mezzo a ogni fotogramma (render/shadows.ts)
  root.userData.vehicle = true;
  scene.add(root);
  const seatAt = m.anchors.sella ? m.anchors.sella.clone() : spec.seat.clone();

  const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  // la moto e il sidecar accanto (a +z): una scatola sola che li copre tutti e due
  const collider = world.createCollider(
    R.ColliderDesc.cuboid(...spec.half).setTranslation(...spec.at),
    body,
  );

  const tyres = spec.moto ? createTyres() : null;
  /** il corpo che si corica e molleggia: rollio e beccheggio con la loro velocità */
  const sway = { roll: 0, rollV: 0, dive: 0, diveV: 0, bump: 0, bumpV: 0 };
  let rolled = 0;
  /** i borsoni nella barchetta, e la gomma a terra */
  let loads = 0;
  /** la roba pesante legata nella barchetta, e quanto pesa */
  let parcel: THREE.Object3D | null = null;
  let parcelMass = 0;
  const bags: THREE.Object3D[] = [];
  let onRescue: (() => void) | null = null;

  let throttle = 0;
  let braking = 0;
  /** la marcia che si sente e si vede cambiare: 0 fermo; si scala un po' sotto dove si sale, se no rimbalza */
  let gear = 0;
  let rider: string | null = null;
  let crew: string[] = [];
  const afloat = spec.tune.floats;
  /** gli altri a bordo: il primo accanto a chi guida, gli altri dietro, al chiuso */
  /** al traino: dove lo porta la corda */
  let pulled: { pos: Vec3; yaw: number } | null = null;
  /** rotto: una gomma a terra */
  let wreck = false;
  const target = home.pos.clone();
  let targetYaw = home.yaw;
  let targetAt = 0;
  /** quanto è alzato il sidecar, detto da chi la guida */
  let targetTilt = 0;
  let selfId = '';
  let send: (msg: ClientMessage) => void = () => {};
  let lastSend = 0;
  let crashes = 0;
  const keys = new RideKeys();

  const engine = createEngine();
  engine.voice(kind === 'auto' ? 'serie' : 'bucata', kind === 'auto' ? 'serie' : 'grosso');

  const probe = createProbe(phys, collider, heightAt);
  const { groundAt, exitSpot } = probe;
  const go = new Glide(home.pos.clone(), home.yaw, { ...spec.tune }, spec, probe, {
    hit(into) {
      sfx.carCrash([pos.x, pos.y + 0.5, pos.z], Math.min(1, into / 15) * 0.7);
      crashes++;
      sway.diveV -= Math.min(2.2, into * 0.16);
    },
    land(v) {
      sfx.carCrash([pos.x, pos.y, pos.z], Math.min(1, v / 14) * 0.5);
      sway.bumpV -= Math.min(3, v * 0.35);
    },
    // la ruota del sidecar torna giù: un colpo secco di lamiera
    dropped(v) {
      sfx.carCrash([pos.x, pos.y, pos.z], Math.min(0.3, v * 0.12));
      sway.bumpV -= Math.min(1.2, v * 0.4);
    },
    rescued: () => onRescue?.(),
  });
  const { pos } = go;
  const tmp = new THREE.Vector3();

  /** il peso nella barchetta: tiene giù la sua ruota e toglie un po' di spinta */
  const weigh = () => {
    const extra = parcelMass || (crew.length ? SITTER : 0);
    const n = loads + (spec.moto ? extra * LOADS_PER_MASS : 0);
    go.burden = n * 0.025;
    if (go.third) go.third.loads = n;
  };
  const drive = (dt: number) => {
    const pedals = keys.drive();
    throttle = pedals.gas;
    braking = pedals.brk;
    go.step(dt, { ...pedals, hand: keys.is('Space') });
  };

  /** il corpo si corica in fuori, affonda in frenata, saltella; le ruote della moto girano */
  const settle = (dt: number) => {
    const spring = (x: number, xv: number, to: number, k: number, c: number): [number, number] => {
      const nv = xv + ((to - x) * k - xv * c) * dt;
      return [x + nv * dt, nv];
    };
    const { left, right, max } = spec.roll;
    const lean = go.side * (go.side > 0 ? left : right);
    [sway.roll, sway.rollV] = spring(
      sway.roll,
      sway.rollV,
      Math.max(max[0], Math.min(max[1], lean)),
      90,
      11,
    );
    const nod = Math.max(-0.055, Math.min(0.04, go.push * 0.0055));
    [sway.dive, sway.diveV] = spring(sway.dive, sway.diveV, nod, 120, 12);
    const rough = Math.min(1, Math.abs(go.speed) / 20) * (go.air ? 0 : 0.35);
    sway.bumpV += (Math.random() - 0.5) * rough * Math.sqrt(dt * 60);
    [sway.bump, sway.bumpV] = spring(sway.bump, sway.bumpV, 0, 260, 16);
    sway.bump = Math.max(-0.07, Math.min(0.04, sway.bump));
    if (!spec.moto) return;
    rolled += go.speed * dt;
    const lock = go.hand && rider === selfId;
    for (const [tag, r] of WHEEL_R) {
      const w = m.tags[tag];
      if (w && !(lock && tag === 'ruota-post')) w.rotation.z = -(rolled / r) % (Math.PI * 2);
    }
    m.tags.sterzo?.quaternion.setFromAxisAngle(FORK, go.steer * MOTO.steerMax);
  };

  const lever: Spot | null = m.tags.leva
    ? spotOn(m.tags.leva, (b, c) => c.setY(b.max.y + 0.012))
    : kind === 'van'
      ? () => VAN_LEVER.clone().applyMatrix4(m.group.matrixWorld)
      : null;
  /** chi guida la moto si sporge col busto dalla parte del sidecar quando si alza: gira attorno alla sella */
  const saddle = new THREE.Group();
  saddle.position.copy(seatAt);
  const rides = new THREE.Group();
  rides.position.copy(seatAt).negate();
  saddle.add(rides);
  pitchG.add(saddle);
  const seated = new SeatedRider(rides, POSE[kind], 0, 0, m.tags.sterzo, lever);

  /** chi sta seduto dietro o accanto (la barca) */
  const others = (spec.more ?? []).map(
    (_, i) =>
      new SeatedRider(pitchG, spec.pose ?? POSE[kind], 0, 0, null, null, spec.pose ? i : i + 1),
  );
  const slots = DECK_SLOTS.map((p) => {
    const g = new THREE.Group();
    g.position.set(...p);
    pitchG.add(g);
    return g;
  });

  const place = () => {
    root.position.copy(pos);
    // le lancette dell'auto della fuga (gli altri mezzi non ne hanno)
    const needle = (tag: string, part: number) =>
      m.tags[tag]?.rotation.set(DIAL.from + Math.min(1, part) * DIAL.span, 0, 0);
    needle(SEDAN_PARTS.speedo, (Math.abs(go.speed) * 3.6) / DIAL.kmh);
    needle(SEDAN_PARTS.tach, rider ? 0.13 + (Math.abs(go.speed) / go.tune.top) * 0.6 : 0);
    if (m.tags.sterzo && !spec.moto) m.tags.sterzo.rotation.x = -go.steer * 2.5;
    root.rotation.y = go.yaw;
    pitchG.rotation.z = go.pitch + sway.dive + (wreck ? -0.02 : 0);
    // la moto ci si corica attorno alla linea fra le sue ruote: è quella del sidecar che sale
    pitchG.rotation.x = sway.roll + (kind === 'van' && wreck ? 0.035 : 0) - (go.third?.tilt ?? 0);
    if (go.third) {
      const hang = Math.min(0.2, Math.max(0, go.third.tilt) * 0.55 + Math.max(0, -go.side) * 0.008);
      saddle.rotation.x += (hang - saddle.rotation.x) * 0.15;
    }
    pitchG.position.y = Math.max(0, sway.bump * 0.6) + Math.min(0, sway.bump) * 0.3;
    if (afloat !== undefined) {
      // dondola sull'acqua, e andando alza la prua
      const t = Date.now() / 1000;
      pitchG.position.y += Math.sin(t * 1.4) * 0.03;
      pitchG.rotation.x += Math.sin(t * 1.1) * 0.02;
      pitchG.rotation.z += Math.sin(t * 0.9) * 0.012 + Math.max(0, go.speed) * 0.008;
    }
    body.setNextKinematicTranslation({ x: pos.x, y: pos.y, z: pos.z });
    body.setNextKinematicRotation(
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), go.yaw),
    );
  };
  pos.y = afloat ?? groundAt(pos.x, pos.z, heightAt(pos.x, pos.z) + 1.5);
  target.copy(pos);
  body.setTranslation({ x: pos.x, y: pos.y, z: pos.z }, true);
  place();

  return {
    apt,
    collider: collider as RAPIER.Collider,
    get rider() {
      return rider;
    },
    get mine() {
      return !!selfId && rider === selfId;
    },
    /** chi c'è sopra */
    get people() {
      return rider ? [rider, ...crew] : crew;
    },
    /** la barchetta della moto: libera, con uno seduto, o con della roba dentro */
    get tub(): 'libera' | 'uno' | 'roba' {
      return crew.length ? 'uno' : parcel || loads ? 'roba' : 'libera';
    },
    /** a che posto sta: 0 chi guida, -1 non è a bordo */
    seatOf(id: string) {
      return !id ? -1 : rider === id ? 0 : crew.indexOf(id) + 1 || -1;
    },
    get full() {
      return !!rider && crew.length >= BOAT_SEATS - 1;
    },
    /** dove si appoggia la roba caricata (BOAT_LOAD posti) */
    slot: (n: number): THREE.Object3D => slots[n % BOAT_LOAD]!,
    set wreck(on: boolean) {
      wreck = on;
    },
    /** al traino, dove lo porta la corda; null: slegato */
    pull(to: { pos: Vec3; yaw: number } | null) {
      pulled = to;
    },
    get position() {
      return pos;
    },
    get yaw() {
      return go.yaw;
    },
    /** com'è la visuale da fuori di questo mezzo */
    view: spec.view,
    gaze: spec.gaze,
    get speed() {
      return go.speed;
    },
    get crashes() {
      return crashes;
    },
    set showSelf(on: boolean) {
      seated.showSelf = on;
      for (const o of others) o.showSelf = on;
    },
    set controls(on: boolean) {
      keys.on = on;
    },
    /** la mia mano alla bocca: la sigaretta, o un boccone */
    toMouth(what?: GroceryId, seat = 0) {
      (others[seat - 1] ?? seated).toMouth(what);
    },
    /** qualcuno seduto al posto di guida che non è un giocatore: l'autista del furgone */
    board(rig: ReturnType<typeof makePuppetRig>) {
      sitOn(rig, POSE[kind]);
      pitchG.add(rig.group);
    },
    attach(id: string, s: (msg: ClientMessage) => void) {
      selfId = id;
      send = s;
    },
    /** stato dal server: chi è sopra e, se non sono io, dove sta */
    apply(s: SidecarState, players: PlayerState[], now: number) {
      const wasMine = rider === selfId && !!selfId;
      rider = s.rider;
      crew = s.crew ?? [];
      if (rider !== selfId || !selfId) {
        // il server non sa quanto è alto il terreno: il furgone che gira da solo ha y = 0
        if (s.pos)
          target.set(
            s.pos[0],
            !s.rider && (kind === 'van' || !s.pos[1]) ? heightAt(s.pos[0], s.pos[2]) : s.pos[1],
            s.pos[2],
          );
        if (s.yaw !== undefined) targetYaw = s.yaw;
        targetAt = now;
        if (wasMine) go.stop();
        go.speed = s.speed;
        // sotto zero è il freno: la mano che tira la leva la vedono anche gli altri
        throttle = Math.max(0, s.throttle);
        braking = Math.max(0, -s.throttle);
        go.steer = s.steer;
        targetTilt = s.tilt ?? 0;
      } else if (!wasMine) {
        // appena salito: parte da fermo da dove l'ha lasciata il server
        if (s.pos)
          pos.set(
            s.pos[0],
            (kind === 'sidecar' || kind === 'barca') && s.pos[1]
              ? s.pos[1]
              : groundAt(s.pos[0], s.pos[2], pos.y + 1),
            s.pos[2],
          );
        if (s.yaw !== undefined) go.yaw = s.yaw;
        go.stop();
      }
      seated.update(rider, selfId, players);
      others.forEach((o, i) => o.update(crew[i] ?? null, selfId, players));
      weigh();
    },
    preStep(dt: number) {
      if (rider && rider === selfId) {
        drive(Math.min(dt, 1 / 20));
        const t = performance.now();
        if (t - lastSend > SEND_MS) {
          lastSend = t;
          const { yaw, speed, steer } = go;
          send({
            t: 'sidecar',
            pos: [pos.x, pos.y, pos.z],
            yaw,
            speed,
            throttle: braking ? -braking : throttle,
            steer,
            tilt: go.third ? Math.round(go.third.tilt * 1000) / 1000 : undefined,
          });
        }
      } else if (pulled) {
        go.yaw = pulled.yaw;
        const [x, , z] = pulled.pos;
        const f = go.forward;
        // il ponte di Navi sta più alto del terreno: conta quello che c'è sotto le ruote
        const top = Math.max(pos.y, pulled.pos[1]) + 0.6;
        const gf = groundAt(x + f.x * spec.axle, z + f.z * spec.axle, top);
        const gr = groundAt(x - f.x * spec.axle, z - f.z * spec.axle, top);
        pos.set(x, pos.y + ((gf + gr) / 2 - pos.y) * Math.min(1, dt * 14), z);
        go.pitch += (Math.atan2(gf - gr, spec.axle * 2) - go.pitch) * Math.min(1, dt * 8);
        go.side = go.push = 0;
      } else if (rider || kind === 'van') {
        const ahead = Math.min(0.25, (Date.now() - targetAt) / 1000);
        tmp.copy(target).addScaledVector(go.forward, go.speed * Math.max(0, ahead));
        pos.lerp(tmp, Math.min(1, dt * 12));
        const turned = wrapAngle(targetYaw - go.yaw) * Math.min(1, dt * 12);
        go.yaw = wrapAngle(go.yaw + turned);
        // in salita pende come per chi la guida
        const at =
          afloat === undefined &&
          probe.footing({ ...pos, yaw: go.yaw }, pos.x, pos.z, go.yaw, spec.axle, pos.y, 0.5);
        if (at && Math.max(at.front, at.rear) > pos.y - 0.4)
          go.pitch +=
            (Math.atan2(at.front - at.rear, spec.axle * 2) - go.pitch) * Math.min(1, dt * 8);
        // a guardarla da fuori si corica come per chi la guida
        go.side += ((turned / Math.max(dt, 1e-3)) * go.speed - go.side) * Math.min(1, dt * 6);
        go.push = 0;
        if (go.third) go.third.tilt += (targetTilt - go.third.tilt) * Math.min(1, dt * 12);
      } else {
        // spostata di colpo (dev): ci compare
        if (pos.distanceTo(target) > 10) {
          pos.copy(target);
          go.yaw = targetYaw;
        }
        pos.lerp(target, Math.min(1, dt * 6));
        go.yaw = wrapAngle(go.yaw + wrapAngle(targetYaw - go.yaw) * Math.min(1, dt * 6));
        go.pitch += (0 - go.pitch) * Math.min(1, dt * 4);
        throttle = 0;
        go.stop();
        go.hand = false;
      }
      settle(Math.min(dt, 1 / 20));
      place();
    },
    update(dt: number) {
      const on = !!rider || (kind === 'van' && !pulled && !wreck && Math.abs(go.speed) > 0.2);
      const v = Math.abs(go.speed);
      if (v > (GEARS[gear] ?? Infinity) + 0.5) gear++;
      else if (gear && v < GEARS[gear - 1]! - 0.5 + (gear === 1 ? 0.8 : 0)) gear--;
      seated.animate(dt, { gas: throttle, brake: rider ? braking : 0, gear });
      for (const o of others) o.animate(dt, { gas: 0, brake: 0, gear: 0 });
      let rpm = Math.min(1, 0.15 + throttle * 0.4 + Math.min(1, v / go.tune.top) * 0.45);
      if (spec.moto) {
        const i = Math.max(
          1,
          GEARS.findIndex((x) => v < x),
        );
        const [a, b] = [GEARS[i - 1]!, GEARS[i]!];
        const part = (v - a) / (b - a);
        // in prima parte dal minimo, nelle altre ricade a metà
        rpm = Math.min(1, (i === 1 ? 0.15 + part * 0.7 : 0.45 + part * 0.45) + throttle * 0.12);
      }
      const from: [number, number, number] | null =
        rider && rider === selfId ? null : [pos.x, pos.y + 0.4, pos.z];
      tyres?.set(on ? go.slip : 0, on ? go.speed : 0, from);
      engine.set(on, rpm, from, throttle);
    },
    seatWorld(i = 0) {
      root.updateMatrixWorld();
      const at = (spec.more?.[i - 1] ?? seatAt).clone();
      const seat = at.clone().applyMatrix4(m.group.matrixWorld);
      const eye = at
        .clone()
        .add(new THREE.Vector3(spec.ahead, spec.eye, 0))
        .applyMatrix4(m.group.matrixWorld);
      return { seat, eye };
    },
    /** per le prove: ferma in un punto, col muso verso y (vale per chi la guida) */
    teleport(x: number, z: number, y: number) {
      pos.set(x, afloat ?? groundAt(x, z, heightAt(x, z) + 2), z);
      go.yaw = y;
      go.stop();
      place();
    },
    /** l'oro nella barchetta (borsoni che si vedono) e la gomma bucata */
    setLoad(n: number, tyre: boolean) {
      go.flat = tyre;
      if (n === loads) return;
      loads = n;
      weigh();
      const base = m.anchors.carico ?? new THREE.Vector3(-0.12, 0.36, 0.75);
      while (bags.length < n) {
        const i = bags.length;
        const b = assetMesh('borsone', { variant: 'pieno' }).group;
        b.scale.setScalar(0.62);
        b.position
          .copy(base)
          .add(new THREE.Vector3(((i % 2) - 0.5) * 0.36, Math.floor(i / 2) * 0.17, 0));
        b.rotation.y = Math.PI / 2 + ((i * 37) % 7) * 0.05 - 0.15;
        pitchG.add(b);
        bags.push(b);
      }
      while (bags.length > n) bags.pop()!.removeFromParent();
    },
    /** la roba pesante legata sulla barchetta con due cinghie (null: niente), col lato lungo nel verso della moto */
    strap(o: { kind: ItemKind; obj: THREE.Object3D } | null) {
      parcel?.removeFromParent();
      parcel = null;
      parcelMass = o ? heavyMass(o.kind) : 0;
      weigh();
      if (!o) return;
      // qui dentro z va verso il muso: poi si gira tutto
      parcel = new THREE.Group();
      const turn = new THREE.Group();
      turn.add(o.obj);
      parcel.add(turn);
      const box = new THREE.Box3().setFromObject(turn);
      const size = box.getSize(new THREE.Vector3());
      // le cose alte si coricano, la cima verso la coda
      if (size.y > 1.05 && size.y >= Math.max(size.x, size.z)) turn.rotation.x = -Math.PI / 2;
      else if (size.x > size.z) turn.rotation.y = -Math.PI / 2;
      box.setFromObject(turn).getSize(size);
      const mid = box.getCenter(new THREE.Vector3());
      const open = TUB.front - TUB.back;
      // più lunga dell'abitacolo: si appoggia sulla ruota di scorta, e avanza dietro
      const y = size.z > open ? TUB.tail : TUB.rim;
      turn.position.set(-mid.x, -box.min.y, Math.min(0, (open - size.z) / 2) - mid.z);
      const board = { from: -TUB.half, to: TUB.half, y: TUB.rim - y };
      for (const s of [-1, 1]) parcel.add(strap(parcel, turn, s, Math.min(size.z, open), board));
      parcel.rotation.y = Math.PI / 2;
      parcel.position.set((TUB.front + TUB.back) / 2, y, TUB.z);
      pitchG.add(parcel);
    },
    get loads() {
      return loads;
    },
    /** dove si carica: la barchetta */
    loadPoint() {
      root.updateMatrixWorld();
      return (m.anchors.carico ?? new THREE.Vector3(-0.12, 0.36, 0.75))
        .clone()
        .setY(0.7)
        .applyMatrix4(m.group.matrixWorld);
    },
    /** quando il lago la ributta a riva */
    set rescued(f: () => void) {
      onRescue = f;
    },
    get slip() {
      return go.slip;
    },
    /** quanto è alzato il sidecar (rad) */
    get tilt() {
      return go.third?.tilt ?? 0;
    },
    get flying() {
      return go.air;
    },
    point() {
      return pos.clone().setY(pos.y + 0.6);
    },
    /** dove scendere: a sinistra (il sidecar è a destra), o dietro */
    exitSpot(blocked: (from: THREE.Vector3, to: THREE.Vector3) => boolean, seat = 0) {
      const left = new THREE.Vector3(-Math.sin(go.yaw), 0, -Math.cos(go.yaw));
      const sides = [
        [left, spec.out],
        [left.clone().negate(), spec.out],
        [go.forward.negate(), spec.half[0] + 0.7],
      ] as const;
      // chi è nel sidecar scende dalla sua parte
      const own = [[left.clone().negate(), 1.9], ...sides] as const;
      if (afloat === undefined) return exitSpot(pos, seat ? own : sides, blocked);
      // dalla barca si scende dove c'è il pontile, se c'è: se no in acqua
      const high = ([dir, far]: (typeof sides)[number]) =>
        groundAt(pos.x + dir.x * far, pos.z + dir.z * far, pos.y + 1.2);
      return exitSpot(
        pos,
        [...sides].sort((a, b) => high(b) - high(a)),
        blocked,
      );
    },
    dispose() {
      keys.dispose();
      engine.set(false, 0, null, 0);
      tyres?.dispose();
      seated.remove();
      for (const o of others) o.remove();
      scene.remove(root);
      world.removeRigidBody(body);
    },
  };
}
