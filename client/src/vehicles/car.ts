import * as THREE from 'three';
import {
  CAR_GEARS,
  CAR_HOME,
  CAR_PAINTS,
  CAR_SEATS,
  RADIO_STATIONS,
  RADIO_TAPE,
  type CarState,
  type ClientMessage,
  type PlayerState,
  type Vec3,
} from '@game/shared';
import type RAPIER from '@dimforge/rapier3d-compat';
import { assetMesh } from '../assets';
import {
  AXLE,
  DIAL,
  GANG_SEATS,
  SEDAN,
  SEDAN_PARTS,
  STEERING,
  WHEEL_R,
} from '../assets/catalog/veicoli/veicoli';
import { createEngine, createRadio, sfx } from '../audio/sfx';
import { createTape } from '../audio/tape';
import { createTapeFile } from '../audio/tapeFile';
import { clayMaterial } from '../render/clay';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';
import { makeSeatedPuppet } from '../characters/puppet';

// La macchina della banda: una berlina squadrata di fine anni 70, scassata, col materasso sul tetto.
// Fisica: veicolo a raggi di Rapier (quattro sospensioni indipendenti, attrito delle gomme, trazione
// dietro) più quello che Rapier non fa: motore con la sua curva di coppia, cambio manuale a 4 marce
// con la frizione che fa da sola, barre antirollio, aria e rotolamento, luci dei freni.
// Guida pesante, da berlinone: molle morbide e lunghe, baricentro alto (si piega in curva e si siede
// in frenata), sterzo lento, gomme che mollano piano invece di attaccarsi.
// La simula solo il client di chi guida; per gli altri è un corpo cinematico che segue gli snapshot,
// così ci si sbatte contro lo stesso. Sistema della macchina: x avanti, y su, z a destra.

/** centro del corpo fisico sopra terra: metà della fiancata della berlina */
const BODY_Y = 0.57;
const HALF = { x: SEDAN.L / 2, y: 0.32, z: SEDAN.W / 2 };
/** dove comincia il baule (x della base del lunotto) */
const DECK = -1.3;
const REST = 0.42;
const RADIUS = WHEEL_R;
/** attacco delle sospensioni: a riposo, un po' carica, la ruota tocca terra */
/** molle: rigidezza per kg (Rapier la moltiplica per la massa), ~1 Hz: morbide, da berlinone carico */
const STIFF = 9;
/** quanto il peso schiaccia le molle a riposo */
const SAG = 9.81 / (4 * STIFF);
const WHEEL_Y = -BODY_Y + RADIUS + REST - SAG;
/** mozzo a riposo, nel sistema della macchina */
const HUB_Y = -BODY_Y + RADIUS;
const WHEELS = [
  { x: AXLE.front, z: -AXLE.track, front: true },
  { x: AXLE.front, z: AXLE.track, front: true },
  { x: AXLE.rear, z: -AXLE.track, front: false },
  { x: AXLE.rear, z: AXLE.track, front: false },
];
/** giri di manovella da tutto chiuso a tutto aperto */
const CRANK_TURNS = 5;
/** angolo del coperchio del baule aperto, e del cofano */
const LID_OPEN = 1.15;
const HOOD_OPEN = 1.05;
/** cuscino di ogni posto (0 = guida, a sinistra) */
const SEATS = GANG_SEATS.map(([x, y, z]) => new THREE.Vector3(x, y - BODY_Y, z));
const EYE = 0.71;
/**
 * Pesante (docs/auto/README.md, punto 7): misurata a tempo simulato, 0–50 in 6,2 s, da 79 km/h si ferma
 * in 40 m, a 70 con lo sterzo tutto si piega di 7°, nelle curve estreme resta sotto i 10° (ROLL_STOP)
 */
const MASS = 1600;
// motore da 1.2 litri e cambio a 4 marce
const IDLE = 850;
const REDLINE = 5800;
const GEARS = [3.67, 2.1, 1.36, 1.0];
const REVERSE = 3.5;
const FINAL = 4.1;
const EFF = 0.85;
/** coppia (Nm) ai giri: il massimo a metà, poco sotto e in alto (più alta col peso nuovo) */
const torqueAt = (rpm: number) => Math.max(55, 122 * (1 - ((rpm - 3400) / 4300) ** 2));
const BRAKE = 38;
/**
 * L'Autista al volante: il cambio fa da solo (shiftAuto) e il motore tira di più. Giri a cui sale e
 * scende di marcia, col gas a fondo e senza.
 */
const ACE = { torque: 1.55, grip: 1.12, up: [3400, 5100], down: [1450, 2500] } as const;
/** fumo nell'abitacolo: secondi per riempirlo con una sigaretta, e per svuotarlo coi finestrini giù o su */
const SMOKE = { fill: 13, clearOpen: 3, clearShut: 70 };
const gearRatio = (g: number) => (g > 0 ? GEARS[g - 1]! : g < 0 ? REVERSE : 0) * FINAL;
/** posizione della leva per marcia: [destra, avanti] nello schema ad H (R in fondo a destra) */
const LEVER: Record<number, [number, number]> = {
  [-1]: [1, -1],
  0: [0, 0],
  1: [-1, 1],
  2: [-1, -1],
  3: [0, 1],
  4: [0, -1],
};
const GEAR_NAMES: Record<number, string> = { [-1]: 'R', 0: 'N', 1: '1', 2: '2', 3: '3', 4: '4' };
/** resistenza dell'aria (N per (m/s)²) e delle gomme (N) */
const DRAG = 1.05;
const ROLL = 170;
/** barre antirollio (N per metro di differenza fra le sospensioni): morbide, si piega in curva */
const ANTIROLL = [4200, 2700];
/**
 * Tampone del rollio: oltre SOFT radianti la scocca trova il fine corsa (molle a pacco, fianco della gomma) e
 * non si piega più di tanto, anche quando la ruota di dentro si alza e le barre non lavorano. Così si inclina
 * nelle curve vere e resta sotto i 10° in quelle estreme; un ribaltamento vero (oltre i 35°) resta possibile.
 */
const ROLL_STOP = { soft: 0.14, k: 500000, damp: 16000 };
const SEND_MS = 50;

/** la carrozzeria dalla libreria, di una delle vernici */
const bodyModel = (paint: number) =>
  assetMesh('berlina', {
    variant: 'banda',
    colors: { carrozzeria: (CAR_PAINTS[paint] ?? CAR_PAINTS[0]!).color },
  });

/**
 * la carrozzeria viene dalla libreria (berlina, variante "banda"), centrata come il corpo fisico. Sopra, a parte:
 * la ruggine (berlina-scassata, finché non la si rivernicia), il materasso e il motore nel vano
 */
function buildBody() {
  const m = bodyModel(0);
  m.group.position.y = -BODY_Y;
  const g = new THREE.Group();
  g.add(m.group);
  const t = m.tags;
  // i pezzi da riverniciare: presi adesso, prima che ci si attacchino specchietti e roba del baule
  const painted = meshesOf(m.group);
  const rust = assetMesh('berlina-scassata');
  const bed = assetMesh('materasso');
  m.group.add(rust.group, bed.group);
  let engineObj = assetMesh('motore', { variant: 'serie' }).group;
  engineObj.position.copy(m.anchors['motore']!);
  m.group.add(engineObj);
  return {
    g,
    /**
     * stessa carrozzeria, altri colori: si copiano solo quelli, i pezzi restano dove sono. La 0 è la macchina
     * scassata: ruggine sopra; tutte le altre sono pulite, di un colore solo
     */
    setPaint(paint: number) {
      const fresh = meshesOf(bodyModel(paint).group);
      painted.forEach((mesh, i) => {
        mesh.geometry.setAttribute('color', fresh[i]!.geometry.getAttribute('color'));
      });
      rust.group.visible = paint === 0;
    },
    setMattress(on: boolean) {
      bed.group.visible = on;
    },
    /** il motore nel vano: di serie, rifatto o grosso */
    setEngine(variant: string) {
      const next = assetMesh('motore', { variant }).group;
      next.position.copy(engineObj.position);
      engineObj.parent!.add(next);
      engineObj.removeFromParent();
      engineObj = next;
    },
    hood: [t.cofano!, rust.tags.cofano!],
    lids: [t.baule!, rust.tags.baule!],
    /** il modello, con l'origine a terra: ci si attacca la roba nel baule */
    ground: m.group,
    anchors: m.anchors,
    lamps: t.fari!,
    stops: t.stop!,
    glass: [0, 1, 2, 3].map((i) => t[`vetro-${i}`]!),
    cranks: [0, 1, 2, 3].map((i) => t[`manovella-${i}`]!),
    radioLight: t['radio-luce']!,
    lever: t[SEDAN_PARTS.lever]!,
    pedals: SEDAN_PARTS.pedals.map((p) => t[p]!),
    tach: t[SEDAN_PARTS.tach]!,
    speedo: t[SEDAN_PARTS.speedo]!,
    gearSigns: SEDAN_PARTS.gears.map((g) => ({ name: g.slice(-1), obj: t[g]! })),
  };
}

function meshesOf(root: THREE.Object3D) {
  const list: THREE.Mesh[] = [];
  root.traverse((o) => o instanceof THREE.Mesh && list.push(o));
  return list;
}

export type GangCar = ReturnType<typeof createGangCar>;

export function createGangCar(scene: THREE.Scene, phys: Physics) {
  const { RAPIER, world } = phys;
  const root = new THREE.Group();
  const {
    g: bodyObj,
    setPaint: paintBody,
    setMattress: showMattress,
    setEngine,
    hood,
    lids,
    ground,
    anchors,
    lamps,
    stops,
    glass,
    cranks,
    radioLight,
    lever,
    pedals,
    tach,
    speedo,
    gearSigns,
  } = buildBody();
  root.add(bodyObj);
  const wheelObjs = WHEELS.map((w) => {
    const holder = new THREE.Group();
    const spin = assetMesh('ruota').group;
    holder.add(spin);
    holder.position.set(w.x, HUB_Y, w.z);
    root.add(holder);
    // sospensione indipendente che si vede: molla-ammortizzatore fra il mozzo e la scocca, due
    // bracci triangolati (sotto e sopra) dal telaio al montante della ruota
    const spring = assetMesh('molla').group;
    root.add(spring);
    const side = Math.sign(w.z);
    const arm = assetMesh('braccetto').group;
    // davanti partono dalla parete del vano ruota; dietro il braccio passa sotto il pianale e la molla
    // sta dietro la ruota, perché di fianco c'è il divano
    arm.position.set(w.x, w.front ? HUB_Y - 0.06 : HUB_Y - 0.13, side * 0.29);
    root.add(arm);
    const upper = assetMesh('braccetto').group;
    upper.position.set(w.x, HUB_Y + 0.17, side * 0.29);
    upper.visible = w.front;
    root.add(upper);
    return { holder, spin, spring, arm, upper, side };
  });
  // volante: gira con lo sterzo
  const wheelRing = assetMesh('volante').group;
  const steerHolder = new THREE.Group();
  steerHolder.position.set(STEERING.x, STEERING.y - BODY_Y, SEATS[0]!.z);
  steerHolder.rotation.z = STEERING.tilt;
  steerHolder.add(wheelRing);
  root.add(steerHolder);
  scene.add(root);

  // ---- fisica
  // il corpo si ricrea quando cambia chi guida (dinamico per chi guida, cinematico per gli altri):
  // cambiare il tipo a un corpo già nel mondo lo lasciava fermo
  let body!: RAPIER.RigidBody;
  let collider!: RAPIER.Collider;
  let vc!: RAPIER.DynamicRayCastVehicleController;
  let lidCollider!: RAPIER.Collider;
  let roofCollider!: RAPIER.Collider;
  let lidAngle = 0;
  /** il materasso sul tetto (ci si sale sopra: il collisore del tetto sta più su) */
  let mattress = true;
  /** il cofano: aperto in officina, per guardare il motore */
  let hoodOpen = false;
  let hoodAngle = 0;
  const roofY = () => (mattress ? 0.92 : 0.76);
  function makeBody(
    dynamic: boolean,
    p: { x: number; y: number; z: number },
    r: { x: number; y: number; z: number; w: number },
    vel?: Vec3,
  ) {
    if (body) {
      world.removeVehicleController(vc);
      world.removeRigidBody(body);
    }
    const desc = (
      dynamic ? RAPIER.RigidBodyDesc.dynamic() : RAPIER.RigidBodyDesc.kinematicPositionBased()
    )
      .setTranslation(p.x, p.y, p.z)
      .setRotation(r)
      .setCcdEnabled(dynamic)
      // niente smorzamento lineare: frenava come 1000 N a 50 km/h (c'è già l'aria, sotto);
      // poco angolare, così rollio e beccheggio ondeggiano un po' prima di fermarsi
      .setLinearDamping(0)
      .setAngularDamping(0.35);
    if (vel) desc.setLinvel(vel[0], vel[1], vel[2]);
    body = world.createRigidBody(desc);
    // scocca piena dal muso al lunotto; dietro il baule è un vano vero (fondo, pareti, coperchio)
    const fx = (HALF.x + DECK) / 2,
      fh = (HALF.x - DECK) / 2;
    collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(fh, HALF.y, HALF.z)
        .setTranslation(fx, -0.01, 0)
        // baricentro basso e al centro della macchina, inerzia di una scatola lunga 4 m e larga 1.6
        .setMassProperties(
          MASS,
          { x: -fx + (AXLE.front + AXLE.rear) / 2, y: -0.07, z: 0 }, // a metà fra gli assi, alto
          // inerzia della scatola di prima (1350 kg) scalata sulla massa, un po' di più attorno a y:
          // entra in curva pigra
          { x: 420 * (MASS / 1350), y: 2600 * (MASS / 1350), z: 2100 * (MASS / 1350) },
          { x: 0, y: 0, z: 0, w: 1 },
        )
        .setFriction(0.5),
      body,
    );
    const part = (hx: number, hy: number, hz: number, x: number, y: number, z: number) =>
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setMass(0).setFriction(0.8),
        body,
      );
    // il tetto (col materasso, se c'è): ci si può salire sopra
    roofCollider = part(0.6, 0.09, 0.66, -0.38, roofY(), 0);
    const tx = (DECK - HALF.x) / 2,
      th = (DECK + HALF.x) / 2;
    part(th, 0.06, HALF.z - 0.02, tx, 0.3 - BODY_Y, 0);
    part(0.02, 0.28, HALF.z, -HALF.x + 0.02, 0.62 - BODY_Y, 0);
    for (const sz of [-1, 1]) part(th, 0.28, 0.02, tx, 0.62 - BODY_Y, sz * (HALF.z - 0.02));
    // i vani delle ruote dietro occupano un angolo del baule
    for (const sz of [-1, 1]) part(0.08, 0.2, 0.11, DECK - 0.08, 0.55 - BODY_Y, sz * 0.67);
    lidCollider = part(th, 0.03, HALF.z - 0.02, tx, 0.9 - BODY_Y, 0);
    lidCollider.setEnabled(lidAngle < 0.3);
    vc = world.createVehicleController(body);
    vc.indexUpAxis = 1;
    vc.setIndexForwardAxis = 0;
    WHEELS.forEach((w, i) => {
      vc.addWheel(
        { x: w.x, y: WHEEL_Y, z: w.z },
        { x: 0, y: -1, z: 0 },
        { x: 0, y: 0, z: 1 },
        REST,
        RADIUS,
      );
      // morbida e poco smorzata, da berlinone: si siede in frenata, si piega in curva, ondeggia una
      // volta e si ferma
      vc.setWheelSuspensionStiffness(i, STIFF);
      vc.setWheelSuspensionCompression(i, 1.3);
      vc.setWheelSuspensionRelaxation(i, 1.5);
      vc.setWheelMaxSuspensionTravel(i, 0.32);
      vc.setWheelMaxSuspensionForce(i, 1e5);
      vc.setWheelFrictionSlip(i, w.front ? 1.75 : 1.6);
      vc.setWheelSideFrictionStiffness(i, 0.75);
    });
  }
  const [hx, hy, hz] = CAR_HOME.pos;
  const [rx, ry, rz, rw] = CAR_HOME.rot;
  makeBody(false, { x: hx, y: hy, z: hz }, { x: rx, y: ry, z: rz, w: rw });

  // ---- stato
  let selfId = '';
  let send: (m: ClientMessage) => void = () => {};
  let seats: (string | null)[] = Array<string | null>(CAR_SEATS).fill(null);
  let driving = false;
  const target = {
    pos: new THREE.Vector3(hx, hy, hz),
    rot: new THREE.Quaternion(rx, ry, rz, rw),
    vel: new THREE.Vector3(),
    t: 0,
  };
  /** di quanto la alza il ponte del garage (solo da ferma e vuota), e quanto se n'è già applicato */
  let raised = 0;
  let lifted = 0;
  let remoteThrottle = 0;
  let remoteSteer = 0;
  let lastHorn = false;
  const keys = new Set<string>();
  let controls = false;
  let steer = 0;
  let throttle = 0;
  let sendAt = 0;
  let honks = 0;
  // cambio manuale: -1 retromarcia, 0 folle, 1–4; durante la cambiata la frizione è giù
  let gear = 0;
  let shiftT = 0;
  let rpm = IDLE;
  /** pedale del gas (scende e sale piano) e frizione (giù in cambiata e quando slitta) */
  let gas = 0;
  let clutch = 0;
  /** marcia e giri di chi guida, per chi è seduto accanto */
  let remoteGear = 0;
  let remoteRpm = IDLE;
  let remoteShiftAt = 0;
  /** al volante ci sono io e sono l'Autista */
  let ace = false;
  /** 0..1: quanto fumo c'è dentro, e chi sta fumando (posto per posto) */
  let smoke = 0;
  const smoking: boolean[] = Array(CAR_SEATS).fill(false);
  const haze = assetMesh('fumo-abitacolo').group;
  haze.position.y = -BODY_Y;
  haze.visible = false;
  root.add(haze);
  /** leva: dove sta ora nello schema ad H (destra, avanti); i tre pedali */
  let leverS = 0;
  let leverF = 0;
  const pedalPos = [0, 0, 0];
  let braking = false;
  let crashes = 0;
  let lastCrash = 0;
  const lastVel = new THREE.Vector3();
  const engine = createEngine();
  const light: PointLight = { pos: new THREE.Vector3(), col: new THREE.Vector3(), range: 16 };
  const seatPuppets: (THREE.Object3D | null)[] = Array(CAR_SEATS).fill(null);
  /** ruolo e vestiti di chi è seduto, per rifare il pupazzo solo quando cambia */
  const seatRoles: (string | undefined)[] = Array(CAR_SEATS).fill(undefined);

  // ---- abitacolo: finestrini a manovella, radio, baule, sospensioni degli altri
  const windows = [0, 0, 0, 0];
  /** il mio finestrino: lo decido io finché il server non mi ha raggiunto */
  let myWindowAt = 0;
  let cabin = false;
  let cranking = 0; // -1 su, 1 giù, 0 fermo
  let radioStation = 0;
  let trunkOpen = false;
  let windowSendAt = 0;
  const remoteSusp = [REST - 0.1, REST - 0.1, REST - 0.1, REST - 0.1];
  const radio = createRadio();
  /** orologio del server: le stazioni con una canzone vera vanno a tempo per tutti */
  let clockSkew = 0;
  const serverNow = () => Date.now() + clockSkew;
  // la cassetta: una canzone da file o da YouTube; quanto è avanti lo dice il server, qui si conta da allora
  const tape = createTape();
  const tapeFile = createTapeFile();
  let song: { id: string; t: number; file?: string; at: number } | null = null;
  const mySeat = () => (selfId ? seats.indexOf(selfId) : -1);
  const setMyWindow = (v: number) => {
    const i = mySeat();
    if (i < 0) return;
    windows[i] = Math.max(0, Math.min(1, v));
    myWindowAt = performance.now();
    if (myWindowAt - windowSendAt > 120) {
      windowSendAt = myWindowAt;
      send({ t: 'carCtl', window: windows[i] });
    }
  };

  // ---- specchietti: tre videocamere che guardano indietro, una per fotogramma, solo se sei dentro
  const MIRRORS = [
    { anchor: 'specchio-c', w: 0.2, h: 0.06, fov: 24, out: 0 },
    { anchor: 'specchio-s', w: 0.12, h: 0.085, fov: 32, out: -0.25 },
    { anchor: 'specchio-d', w: 0.12, h: 0.085, fov: 32, out: 0.25 },
  ].map((m) => {
    const rt = new THREE.WebGLRenderTarget(
      m.anchor === 'specchio-c' ? 256 : 128,
      m.anchor === 'specchio-c' ? 80 : 96,
    );
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(m.w, m.h),
      clayMaterial({ mirror: rt.texture, amp: 0 }),
    );
    const a = anchors[m.anchor]!;
    // il vetro guarda verso chi siede (-x), appena davanti alla cornice
    mesh.position.set(a.x - 0.004, a.y, a.z);
    mesh.rotation.y = -Math.PI / 2;
    ground.add(mesh);
    const cam = new THREE.PerspectiveCamera(m.fov, m.w / m.h, 0.05, 120);
    return { ...m, rt, mesh, cam };
  });
  let mirrorTurn = 0;

  addEventListener('keydown', (e) => {
    if (!controls) return;
    keys.add(e.code);
    if (e.code === 'KeyH' && !e.repeat) {
      sfx.honk([pos().x, 1, pos().z]);
      honks++;
    }
    if (e.code === 'KeyR' && !e.repeat) unflip();
    // cambio: Shift o X su, Z giù (Ctrl no: Ctrl+W chiude la scheda)
    if (!e.repeat && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX'))
      shift(1);
    if (!e.repeat && e.code === 'KeyZ') shift(-1);
  });
  // in macchina (da qualunque posto): F tenuto gira la manovella del proprio finestrino (giù se è
  // chiuso, su se è aperto), la rotella pure; T cambia stazione alla radio (dai posti davanti)
  addEventListener('keydown', (e) => {
    if (!cabin) return;
    const i = mySeat();
    if (e.code === 'KeyF' && !e.repeat && i >= 0) cranking = windows[i]! > 0.5 ? -1 : 1;
    if (e.code === 'KeyU' && !e.repeat) tape.openOutside();
    if (e.code === 'KeyT' && !e.repeat && (i === 0 || i === 1)) {
      radioStation = (radioStation + 1) % ((song ? RADIO_TAPE : RADIO_STATIONS) + 1);
      send({ t: 'carCtl', radio: radioStation });
      sfx.pickClick();
    }
  });
  addEventListener('keyup', (e) => {
    if (e.code === 'KeyF') cranking = 0;
  });
  addEventListener(
    'wheel',
    (e) => {
      const i = mySeat();
      if (!cabin || i < 0) return;
      setMyWindow(windows[i]! + Math.sign(e.deltaY) * 0.06);
    },
    { passive: true },
  );
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  const v3 = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const pos = () => v3.copy(body.translation() as THREE.Vector3Like);
  const quat = () => q.copy(body.rotation() as THREE.QuaternionLike);
  const fwd = new THREE.Vector3();
  const yawOf = (rot: THREE.Quaternion) => {
    fwd.set(1, 0, 0).applyQuaternion(rot);
    return Math.atan2(-fwd.z, fwd.x);
  };

  function setDriving(on: boolean, state?: CarState) {
    if (on === driving) return;
    driving = on;
    const p = body.translation();
    const r = body.rotation();
    if (on) {
      // chi si mette al volante trova la marcia dove l'ha lasciata l'altro
      gear = state?.gear ?? 0;
      rpm = IDLE;
      makeBody(true, p, r, state?.vel);
      lastVel.set(...(state?.vel ?? [0, 0, 0]));
    } else {
      makeBody(false, p, r);
      target.pos.copy(pos());
      target.rot.copy(quat());
      target.vel.set(0, 0, 0);
      keys.clear();
    }
  }

  /**
   * Una marcia su o giù (R ← N ← 1 … 4). La retro entra solo da fermi; una scalata che manderebbe
   * il motore fuori giri gratta e non entra.
   */
  function shift(dir: 1 | -1) {
    if (!driving || ace) return;
    const speed = vc.currentVehicleSpeed();
    const next = gear + dir;
    if (next > CAR_GEARS || next < -1) return;
    const p: [number, number, number] = [pos().x, pos().y, pos().z];
    if ((next === -1 && speed > 1.2) || (gear === -1 && next === 0 && speed < -3)) {
      sfx.gearGrind(p);
      return;
    }
    if (next > 0) {
      const r = (Math.abs(speed) / RADIUS) * (60 / (2 * Math.PI)) * gearRatio(next);
      if (r > REDLINE + 500) {
        sfx.gearGrind(p);
        return;
      }
    }
    gear = next;
    shiftT = 0.3;
    sfx.gearShift(p);
  }
  /**
   * Il cambio dell'Autista: sale e scende di marcia da solo, e coi pedali si decide anche il verso (S da
   * fermi mette la retro, W rimette la prima).
   */
  function shiftAuto(up: boolean, down: boolean, speed: number) {
    if (shiftT > 0) return;
    let next = gear;
    if (up && gear <= 0) next = speed > -1 ? 1 : gear;
    else if (down && !up && gear >= 0) next = speed < 1 ? -1 : gear;
    if (next === gear && gear > 0) {
      const r = (Math.abs(speed) / RADIUS) * (60 / (2 * Math.PI)) * gearRatio(gear);
      const hard = gas > 0.6 ? 1 : 0;
      if (gear < CAR_GEARS && r > ACE.up[hard]!) next = gear + 1;
      else if (gear > 1 && r < ACE.down[hard]!) next = gear - 1;
    }
    if (next === gear) return;
    gear = next;
    shiftT = 0.16;
    sfx.gearShift([pos().x, pos().y, pos().z]);
  }

  /**
   * Rimette la macchina sulle ruote: solo se è ribaltata o ferma (incastrata), una volta ogni tanto, e
   * sempre appoggiata a quello che ha sotto: a ripeterlo non si sale in cielo.
   */
  let unflipAt = -Infinity;
  function unflip() {
    const now = performance.now();
    if (!driving || now - unflipAt < 2500) return;
    const tipped = new THREE.Vector3(0, 1, 0).applyQuaternion(quat()).y < 0.6;
    if (!tipped && body.linvel().y ** 2 + vc.currentVehicleSpeed() ** 2 > 1) return;
    unflipAt = now;
    const yaw = yawOf(quat());
    const p = pos();
    const below = world.castRay(
      new RAPIER.Ray({ x: p.x, y: p.y + 1, z: p.z }, { x: 0, y: -1, z: 0 }),
      60,
      true,
      undefined,
      undefined,
      undefined,
      body,
    );
    const floor = below ? p.y + 1 - below.toi : 0;
    body.setTranslation({ x: p.x, y: floor + BODY_Y + 0.28, z: p.z }, true);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  function sendState(force = false) {
    const now = performance.now();
    if (!force && now - sendAt < SEND_MS) return;
    sendAt = now;
    const p = body.translation();
    const r = body.rotation();
    const v = body.linvel();
    send({
      t: 'car',
      pos: [p.x, p.y, p.z],
      rot: [r.x, r.y, r.z, r.w],
      vel: [v.x, v.y, v.z],
      throttle,
      steer,
      horn: keys.has('KeyH'),
      susp: WHEELS.map((_, i) => vc.wheelSuspensionLength(i) ?? REST),
      gear,
      rpm: Math.round(rpm),
    });
  }

  const seatPos = new THREE.Vector3();
  const eyePos = new THREE.Vector3();

  return {
    get collider() {
      return collider;
    },
    light,
    get seats() {
      return seats;
    },
    get driving() {
      return driving;
    },
    get position() {
      return pos();
    },
    get quaternion() {
      return quat();
    },
    get yaw() {
      return yawOf(quat());
    },
    /** velocità in avanti (m/s, negativa in retromarcia) */
    get speed() {
      return driving ? vc.currentVehicleSpeed() : target.vel.length();
    },
    /** il clacson è premuto adesso (di chi guida, anche per gli altri) */
    get honking() {
      return driving ? keys.has('KeyH') : lastHorn;
    },
    /**
     * qualcosa di `mass` kg preso in pieno e lanciato a `push` (m/s): la macchina ne sente il colpo
     * (solo chi guida la simula)
     */
    bump(push: THREE.Vector3, mass: number) {
      if (!driving) return;
      const k = -mass * 0.8;
      body.applyImpulse({ x: push.x * k, y: 0, z: push.z * k }, true);
      body.applyTorqueImpulse({ x: 0, y: (Math.random() - 0.5) * mass * 4, z: 0 }, true);
    },
    setPaint: paintBody,
    /** il materasso sul tetto: si vede, e ci si sale sopra */
    setMattress(on: boolean) {
      if (on === mattress) return;
      mattress = on;
      showMattress(on);
      roofCollider.setTranslationWrtParent({ x: -0.38, y: roofY(), z: 0 });
    },
    setEngine,
    /** il cofano aperto (in officina) */
    set hoodOpen(on: boolean) {
      hoodOpen = on;
    },
    get hoodAngle() {
      return hoodAngle;
    },
    set raised(m: number) {
      raised = m;
    },
    get raised() {
      return raised;
    },
    /** quante volte si è suonato il clacson / sbattuto (per il rumore della notte) */
    get honks() {
      return honks;
    },
    get crashes() {
      return crashes;
    },
    attach(id: string, sender: (m: ClientMessage) => void) {
      selfId = id;
      send = sender;
    },
    /** i comandi (WASD, spazio, H, R) arrivano alla macchina solo se guido io e il gioco è attivo */
    set controls(on: boolean) {
      controls = on && driving;
      if (!controls) keys.clear();
    },
    seatOf(id: string) {
      return seats.indexOf(id);
    },
    /** primo posto libero (prima la guida) */
    freeSeat() {
      return seats.findIndex((s) => !s);
    },
    /** dove sta il cuscino del posto i e dove gli occhi, nel mondo */
    seatWorld(i: number) {
      const rot = quat();
      const p = pos();
      seatPos.copy(SEATS[i]!).applyQuaternion(rot).add(p);
      eyePos
        .copy(SEATS[i]!)
        .setY(SEATS[i]!.y + EYE)
        .applyQuaternion(rot)
        .add(p);
      return { seat: seatPos, eye: eyePos };
    },
    /** punto dove scendere dal posto i: dalla sua parte, o dall'altra, o dietro, o sul tetto */
    exitSpot(i: number, blocked: (from: THREE.Vector3, to: THREE.Vector3) => boolean) {
      const rot = quat();
      const p = pos();
      const s = SEATS[i]!;
      const side = Math.sign(s.z) || -1;
      const tries = [
        new THREE.Vector3(s.x, 0, side * 1.7),
        new THREE.Vector3(s.x, 0, -side * 1.7),
        new THREE.Vector3(-3.0, 0, 0),
        new THREE.Vector3(3.0, 0, 0),
      ];
      const from = new THREE.Vector3(s.x, 0.4, s.z).applyQuaternion(rot).add(p);
      for (const t of tries) {
        const to = t.clone().setY(0.4).applyQuaternion(rot).add(p);
        if (!blocked(from, to)) return to.setY(Math.max(0, to.y - 0.9));
      }
      return new THREE.Vector3(0, 1.4, 0).applyQuaternion(rot).add(p);
    },
    /** lo snapshot del server: posti e, se non guido io, dove sta */
    apply(state: CarState, players: PlayerState[], now = Date.now()) {
      const skew = now - Date.now();
      // si segue piano, così la musica non saltella coi ritardi della rete
      clockSkew = Math.abs(skew - clockSkew) > 400 ? skew : clockSkew + (skew - clockSkew) * 0.02;
      seats = state.seats;
      const me = mySeat();
      // il mio finestrino lo muovo io: dal server solo se non lo tocco da un po'
      state.windows?.forEach((w, i) => {
        if (i !== me || performance.now() - myWindowAt > 1500) windows[i] = w;
      });
      radioStation = state.radio ?? 0;
      song = state.tape ? { ...state.tape, at: performance.now() } : null;
      trunkOpen = !!state.trunk;
      if (state.susp) state.susp.forEach((l, i) => (remoteSusp[i] = l));
      ace = seats[0] === selfId && players.find((x) => x.id === selfId)?.role === 'autista';
      seats.forEach((id, i) => (smoking[i] = !!id && !!players.find((x) => x.id === id)?.smoke));
      const meDriving = seats[0] === selfId && !!selfId;
      setDriving(meDriving, state);
      if (!meDriving) {
        target.pos.set(...state.pos);
        target.rot.set(...state.rot);
        target.vel.set(...state.vel);
        target.t = performance.now();
        remoteThrottle = state.throttle;
        remoteSteer = state.steer;
        if (state.gear !== undefined && state.gear !== remoteGear) {
          remoteGear = state.gear;
          remoteShiftAt = performance.now();
          if (seats.includes(selfId)) sfx.gearShift();
        }
        if (state.rpm !== undefined) remoteRpm = state.rpm;
        if (state.horn && !lastHorn) sfx.honk(state.pos);
        lastHorn = state.horn;
      }
      // i pupazzi dei compagni seduti (io no: sono la videocamera)
      for (let i = 0; i < CAR_SEATS; i++) {
        const id = seats[i];
        const p = id && id !== selfId ? players.find((x) => x.id === id) : undefined;
        const role = p ? p.role : undefined;
        const look = p ? `${p.role}:${JSON.stringify(p.outfit ?? null)}:${!!p.smoke}` : undefined;
        if (seatRoles[i] === look) continue;
        if (seatPuppets[i]) root.remove(seatPuppets[i]!);
        seatPuppets[i] = null;
        seatRoles[i] = look;
        if (!p) continue;
        // seduto sul cuscino (il sedere del pupazzo è a mezzo metro), piccolo da stare sotto il tetto
        const { group: pup, tags, mouth } = makeSeatedPuppet(role ?? null, p.outfit);
        // (con un cappello alto ancora di più: la testa non buca il cielo, a 7 cm dal tetto)
        const tall = new THREE.Box3().setFromObject(pup).max.y - 0.5;
        const fit = Math.min(0.65, (SEDAN.roof - 0.08 - BODY_Y - SEATS[i]!.y) / tall);
        pup.scale.setScalar(fit);
        pup.position.set(SEATS[i]!.x, SEATS[i]!.y - 0.5 * fit, SEATS[i]!.z);
        pup.rotation.y = -Math.PI / 2;
        if (p.smoke) {
          const cig = assetMesh('sigaretta', { fine: true }).group;
          cig.position.copy(mouth);
          cig.rotation.set(0.1, -0.5, 0);
          cig.scale.setScalar(1.7);
          tags['testa']!.add(cig);
        }
        root.add(pup);
        seatPuppets[i] = pup;
      }
    },
    /** prima del passo di fisica: guida (se tocca a me) o segui gli snapshot */
    preStep(dt: number) {
      if (driving) {
        const speed = vc.currentVehicleSpeed();
        const fwdKey = keys.has('KeyW') || keys.has('ArrowUp');
        const backKey = keys.has('KeyS') || keys.has('ArrowDown');
        if (ace) shiftAuto(fwdKey, backKey, speed);
        // con l'automatico, in retromarcia i due pedali si scambiano
        const swap = ace && gear < 0;
        const up = swap ? backKey : fwdKey;
        const down = swap ? fwdKey : backKey;
        const left = keys.has('KeyA') || keys.has('ArrowLeft');
        const right = keys.has('KeyD') || keys.has('ArrowRight');
        const hand = keys.has('Space');
        // pedale del gas: scende e sale in un attimo, non a scatti
        gas += ((up ? 1 : 0) - gas) * Math.min(1, dt * 7);
        shiftT = Math.max(0, shiftT - dt);
        const ratio = gearRatio(gear);
        const wheelRpm = (Math.abs(speed) / RADIUS) * (60 / (2 * Math.PI));
        // frizione: giù in folle e durante la cambiata (il motore gira a vuoto); sotto il minimo
        // slitta da sola, così si parte anche senza saperla usare (in terza si parte, ma piano)
        const clutchIn = gear === 0 || shiftT > 0;
        let want: number;
        let slipping = false;
        if (clutchIn) want = IDLE + gas * (REDLINE - IDLE) * 0.95;
        else {
          // sotto il minimo la frizione slitta (non si spegne mai); sopra, motore e ruote insieme
          const engaged = wheelRpm * ratio;
          slipping = engaged < IDLE + 250;
          want = slipping ? Math.max(engaged, IDLE + gas * 1500) : engaged;
        }
        rpm += (want - rpm) * Math.min(1, dt * (clutchIn ? 5 : 14));
        // limitatore: sopra la zona rossa il motore taglia
        let torque = !clutchIn && rpm < REDLINE ? torqueAt(rpm) * gas * (ace ? ACE.torque : 1) : 0;
        // S frena e basta (la retro è una marcia); senza gas, in marcia, il motore trattiene
        let brake = down ? BRAKE : 0;
        if (gas < 0.05 && !clutchIn && Math.abs(speed) > 1)
          brake = Math.max(brake, 0.5 + rpm / 3200);
        if (brake >= BRAKE) torque = 0;
        const force = ((torque * ratio * EFF) / RADIUS / 2) * (gear < 0 ? -1 : 1);
        braking = down || hand;
        throttle = down ? -1 : gas;
        clutch += ((clutchIn || slipping ? 1 : 0) - clutch) * Math.min(1, dt * 12);
        // sterzo lento e pesante, che si stringe con la velocità e torna dritto da solo
        const maxSteer = 0.6 / (1 + Math.abs(speed) * 0.06);
        const want2 = ((left ? 1 : 0) - (right ? 1 : 0)) * maxSteer;
        steer += (want2 - steer) * Math.min(1, dt * (want2 ? 2.8 : 3.6));
        WHEELS.forEach((w, i) => {
          vc.setWheelSteering(i, w.front ? steer : 0);
          vc.setWheelEngineForce(i, w.front ? 0 : force);
          vc.setWheelBrake(i, hand && !w.front ? BRAKE * 1.5 : brake * (w.front ? 1.15 : 0.85));
          // freno a mano: il dietro scivola, si fa la derapata
          vc.setWheelFrictionSlip(
            i,
            (w.front ? 1.75 : hand ? 0.6 : 1.6) * (ace && !hand ? ACE.grip : 1),
          );
        });
        vc.updateVehicle(dt);
        // barre antirollio: la sospensione più schiacciata spinge su, l'altra giù
        const up3 = new THREE.Vector3(0, 1, 0).applyQuaternion(quat());
        const bp = body.translation();
        for (const [a, b, k] of [
          [0, 1, ANTIROLL[0]!],
          [2, 3, ANTIROLL[1]!],
        ] as const) {
          if (!vc.wheelIsInContact(a) || !vc.wheelIsInContact(b)) continue;
          const f =
            ((vc.wheelSuspensionLength(b) ?? REST) - (vc.wheelSuspensionLength(a) ?? REST)) *
            k *
            dt;
          for (const [i, sign] of [
            [a, 1],
            [b, -1],
          ] as const) {
            const w = WHEELS[i]!;
            const at = new THREE.Vector3(w.x, WHEEL_Y, w.z)
              .applyQuaternion(quat())
              .add(bp as THREE.Vector3);
            body.applyImpulseAtPoint(
              { x: up3.x * f * sign, y: up3.y * f * sign, z: up3.z * f * sign },
              { x: at.x, y: at.y, z: at.z },
              true,
            );
          }
        }
        // fine corsa del rollio: una coppia attorno all'asse lungo della macchina
        const side3 = new THREE.Vector3(0, 0, 1).applyQuaternion(quat());
        const rollAng = Math.asin(Math.max(-1, Math.min(1, side3.y)));
        const touching = WHEELS.filter((_, i) => vc.wheelIsInContact(i)).length;
        const over = Math.abs(rollAng) - ROLL_STOP.soft;
        if (over > 0 && touching >= 2 && Math.abs(rollAng) < 0.6) {
          const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(quat());
          const av = body.angvel();
          const rate = av.x * ax.x + av.y * ax.y + av.z * ax.z;
          // side3.y > 0: il fianco destro (+z) è salito, cioè la macchina ha girato attorno a +x: si
          // spinge indietro, e si frena la velocità con cui ci va
          const tq = (Math.sign(rollAng) * ROLL_STOP.k * over - ROLL_STOP.damp * rate) * dt;
          body.applyTorqueImpulse({ x: ax.x * tq, y: ax.y * tq, z: ax.z * tq }, true);
        }
        // aria e gomme
        const lv = body.linvel();
        const v = Math.hypot(lv.x, lv.y, lv.z);
        if (v > 0.3) {
          const res = (DRAG * v * v + ROLL) * dt;
          body.applyImpulse({ x: (-lv.x / v) * res, y: 0, z: (-lv.z / v) * res }, true);
        }
      } else {
        // segue lo snapshot, un po' avanti con la velocità (gli snapshot arrivano 20 volte al secondo)
        const age = Math.min(0.15, (performance.now() - target.t) / 1000);
        const p = pos();
        p.y -= lifted;
        const goal = target.pos.clone().addScaledVector(target.vel, age);
        // riportata a casa all'alba: ci compare, non attraversa il quartiere travolgendo tutti
        if (p.distanceTo(goal) > 10) {
          p.copy(goal);
          body.setTranslation(goal, true);
          body.setRotation(target.rot, true);
        }
        p.lerp(goal, Math.min(1, dt * 12));
        lifted = raised;
        p.y += lifted;
        const r = quat().slerp(target.rot, Math.min(1, dt * 12));
        body.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z });
        body.setNextKinematicRotation({ x: r.x, y: r.y, z: r.z, w: r.w });
        steer += (remoteSteer - steer) * Math.min(1, dt * 8);
      }
    },
    /** dopo il passo di fisica: ruote, luci, suono, invio dello stato */
    update(dt: number, daylight: number) {
      const p = pos();
      const r = quat();
      root.position.copy(p);
      root.quaternion.copy(r);
      const speed = this.speed;
      const arm = new THREE.Vector3();
      WHEELS.forEach((w, i) => {
        const o = wheelObjs[i]!;
        const len = driving ? (vc.wheelSuspensionLength(i) ?? REST) : remoteSusp[i]!;
        // la ruota non sale mai oltre il cielo del suo vano
        const hubY = Math.min(HUB_Y + 0.12, WHEEL_Y - len);
        o.holder.position.set(w.x, hubY, w.z);
        // molla-ammortizzatore dal braccio di sotto all'attacco sulla scocca, inclinata verso dentro;
        // i due bracci dal telaio al montante della ruota (sotto e sopra il mozzo)
        if (w.front) {
          o.spring.position.set(w.x, hubY - 0.02, o.side * 0.37);
          o.spring.scale.set(0.9, Math.max(0.05, HUB_Y + 0.43 - hubY), 0.9);
        } else {
          o.spring.position.set(w.x - 0.36, hubY - 0.05, o.side * 0.67);
          o.spring.scale.set(0.65, Math.max(0.05, HUB_Y + 0.48 - hubY), 0.65);
        }
        for (const [a, dy] of [
          [o.arm, w.front ? -0.06 : -0.12],
          [o.upper, 0.13],
        ] as const) {
          arm.set(0, hubY + dy - a.position.y, w.z - o.side * 0.1 - a.position.z);
          const l = arm.length();
          a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), arm.normalize());
          a.scale.set(1, 1, l);
        }
        // le ruote di sinistra sono girate: la coppa guarda fuori
        o.holder.rotation.y = (o.side < 0 ? Math.PI : 0) + (w.front ? steer : 0);
        if (driving) o.spin.rotation.z = -o.side * (vc.wheelRotation(i) ?? 0);
        else o.spin.rotation.z -= o.side * (speed / RADIUS) * dt;
      });
      // sterzo positivo = sinistra; attorno a x il verso positivo porta il bordo alto a destra
      wheelRing.rotation.x = -steer * 2.5;
      // leva del cambio: per cambiare piano passa dal centro (folle), come in uno schema ad H vero
      const g = driving ? gear : remoteGear;
      const [ts, tf] = LEVER[g] ?? [0, 0];
      const ls = dt * 9;
      if (Math.abs(leverS - ts) > 0.01) {
        if (Math.abs(leverF) > 0.02) leverF -= Math.sign(leverF) * Math.min(Math.abs(leverF), ls);
        else leverS += Math.sign(ts - leverS) * Math.min(Math.abs(ts - leverS), ls);
      } else {
        leverS = ts;
        leverF += Math.sign(tf - leverF) * Math.min(Math.abs(tf - leverF), ls);
      }
      lever.rotation.set(leverS * 0.22, 0, 0.08 - leverF * 0.3);
      // pedali: frizione, freno, gas
      const shifting = performance.now() - remoteShiftAt < 350;
      const pedalWant = driving
        ? [clutch, braking ? 1 : 0, gas]
        : [shifting ? 1 : 0, remoteThrottle < 0 ? 1 : 0, Math.max(0, remoteThrottle)];
      pedals.forEach((p, i) => {
        pedalPos[i]! += (pedalWant[i]! - pedalPos[i]!) * Math.min(1, dt * 14);
        p.rotation.z = pedalPos[i]! * 0.38;
      });
      // lancette: contagiri fino a 7000, tachimetro fino a 160 km/h (e tremano un po')
      const shownRpm = driving ? rpm : seats[0] ? remoteRpm : 0;
      const wob = Math.sin(performance.now() / 23) * 0.012 * Math.min(1, Math.abs(speed) / 10);
      tach.rotation.x = DIAL.from + Math.min(1, shownRpm / DIAL.rpm) * DIAL.span + wob;
      speedo.rotation.x =
        DIAL.from + Math.min(1, (Math.abs(speed) * 3.6) / DIAL.kmh) * DIAL.span + wob;
      for (const s of gearSigns) s.obj.visible = !!seats[0] && s.name === (GEAR_NAMES[g] ?? 'N');
      // finestrini: la manovella del proprio va finché si tiene F
      const me = mySeat();
      if (cabin && cranking && me >= 0) {
        setMyWindow(windows[me]! + cranking * dt * 0.45);
        if (windows[me] === 0 || windows[me] === 1) cranking = 0;
      }
      for (let i = 0; i < 4; i++) {
        // il vetro si accorcia verso la cintura: quello che entra nella portiera non si vede
        glass[i]!.visible = windows[i]! < 0.97;
        glass[i]!.scale.y = Math.max(0.03, 1 - windows[i]!);
        cranks[i]!.rotation.z = (i % 2 ? 1 : -1) * windows[i]! * CRANK_TURNS * Math.PI * 2;
      }
      // baule: il coperchio si alza sulla cerniera; aperto, il vano non ha più il tetto
      const lt = trunkOpen ? LID_OPEN : 0;
      lidAngle += Math.sign(lt - lidAngle) * Math.min(Math.abs(lt - lidAngle), dt * 2.5);
      for (const l of lids) l.rotation.z = -lidAngle;
      // cofano: si alza sulla cerniera davanti al parabrezza
      const ht = hoodOpen ? HOOD_OPEN : 0;
      hoodAngle += Math.sign(ht - hoodAngle) * Math.min(Math.abs(ht - hoodAngle), dt * 1.8);
      for (const h of hood) h.rotation.z = hoodAngle;
      lidCollider.setEnabled(lidAngle < 0.3);
      radioLight.visible = radioStation > 0;
      const open = (windows[0]! + windows[1]! + windows[2]! + windows[3]!) / 4;
      // fumo: coi finestrini chiusi l'abitacolo si riempie; basta abbassarne uno e se ne va subito,
      // anche con la sigaretta accesa
      const lit = smoking.filter(Boolean).length;
      const air = Math.min(1, open * 4);
      const full = lit ? 1 - air : 0;
      smoke =
        smoke < full
          ? Math.min(full, smoke + (dt * lit) / SMOKE.fill)
          : Math.max(
              full,
              smoke - dt / (SMOKE.clearShut + (SMOKE.clearOpen - SMOKE.clearShut) * air),
            );
      haze.visible = smoke > 0.12 && !seats.includes(selfId);
      if (haze.visible) haze.scale.set(1, Math.min(1, 0.35 + smoke * 0.65), 1);
      const insideMe = seats.includes(selfId);
      const tapeOn = radioStation === RADIO_TAPE && !!song;
      const playing = tapeOn
        ? { id: song!.id, t: song!.t + (performance.now() - song!.at) / 1000 }
        : null;
      const vent = Math.max(open, lidAngle > 0.3 ? 0.3 : 0);
      tape.update(song?.file ? null : playing, insideMe, p, vent);
      tapeFile.update(song?.file ? playing : null, insideMe, p, vent);
      radio.set(
        radioStation > RADIO_STATIONS ? 0 : radioStation,
        insideMe ? null : [p.x, p.y, p.z],
        vent,
        serverNow,
      );
      const night = daylight < 0.55;
      lamps.visible = night && !!seats[0];
      stops.visible = !!seats[0] && (driving ? braking : remoteThrottle < 0);
      if (lamps.visible) {
        light.pos.set(3.5, 0.3, 0).applyQuaternion(r).add(p);
        light.col.set(1.4, 1.25, 0.9);
      } else light.col.set(0, 0, 0);
      // motore acceso se c'è qualcuno al volante
      const inside = seats.includes(selfId);
      // giri veri: di chi guida (anche per gli altri, dallo snapshot)
      const load = (shownRpm - IDLE) / (REDLINE - IDLE);
      engine.set(!!seats[0], Math.max(0, load), inside ? null : [p.x, p.y, p.z]);
      if (driving) {
        // botte: un salto di velocità improvviso
        const v = body.linvel();
        const now = performance.now();
        const dv = Math.hypot(v.x - lastVel.x, v.y - lastVel.y, v.z - lastVel.z);
        if (dv > 3.2 && now - lastCrash > 400) {
          lastCrash = now;
          crashes++;
          sfx.crash([p.x, p.y, p.z], dv / 8);
        }
        lastVel.set(v.x, v.y, v.z);
        sendState();
      }
    },
    /** sono seduto e il gioco è attivo: manovella e radio rispondono */
    set cabin(on: boolean) {
      cabin = on && mySeat() >= 0;
      if (!cabin) cranking = 0;
    },
    /** mette una canzone da YouTube (dai posti davanti) */
    playTape(id: string) {
      send({ t: 'carCtl', tape: id });
      if (tape.blocked) tape.openOutside(id, 0);
    },
    tapeDebug: () => (song?.file ? tapeFile.debug() : tape.debug()),
    get radio() {
      return radioStation;
    },
    get windows() {
      return windows;
    },
    /** 0..1: quanto è pieno di fumo l'abitacolo */
    get smoke() {
      return smoke;
    },
    /** il cambio fa da solo (al volante c'è l'Autista, e sono io) */
    get auto() {
      return ace;
    },
    /** giri del motore, 0..1 fino alla zona rossa */
    get revs() {
      return Math.max(0, Math.min(1, ((driving ? rpm : remoteRpm) - IDLE) / (REDLINE - IDLE)));
    },
    /** dove sta la bocca di chi fuma nel posto i (nel mondo) */
    mouth(i: number) {
      return this.seatWorld(i)
        .eye.clone()
        .add(new THREE.Vector3(0.3, -0.12, 0).applyQuaternion(quat()));
    },
    // ---- baule
    get trunkOpen() {
      return trunkOpen;
    },
    get lidAngle() {
      return lidAngle;
    },
    /** il modello con l'origine a terra: la roba nel baule ci sta attaccata */
    get ground() {
      return ground;
    },
    /** dove si guarda per aprire o chiudere il baule (nel mondo) */
    trunkPoint() {
      root.updateMatrixWorld();
      return anchors['baule']!.clone().setX(-1.75).setY(0.92).applyMatrix4(ground.matrixWorld);
    },
    /** un punto del mondo nel sistema del modello (origine a terra, x avanti) */
    toLocal(p: THREE.Vector3, q?: THREE.Quaternion) {
      root.updateMatrixWorld();
      const inv = ground.matrixWorld.clone().invert();
      const lp = p.clone().applyMatrix4(inv);
      const lq = q
        ? ground.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)
        : undefined;
      return { pos: lp, rot: lq };
    },
    /** dentro il vano del baule? (punto del mondo) */
    inTrunk(p: THREE.Vector3) {
      const l = this.toLocal(p).pos;
      return (
        l.x > -HALF.x - 0.1 && l.x < DECK + 0.1 && l.y > 0.2 && l.y < 1.3 && Math.abs(l.z) < HALF.z
      );
    },
    /** gli specchietti: uno per fotogramma, solo se ci sei dentro */
    renderMirrors(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
      if (!seats.includes(selfId) || !selfId) return;
      const m = MIRRORS[mirrorTurn++ % MIRRORS.length]!;
      root.updateMatrixWorld();
      const at = m.mesh.getWorldPosition(new THREE.Vector3());
      const back = new THREE.Vector3(-1, 0, m.out).normalize().applyQuaternion(quat());
      m.cam.position.copy(at);
      m.cam.lookAt(at.clone().add(back));
      for (const x of MIRRORS) x.mesh.visible = false;
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(m.rt);
      renderer.render(scene, m.cam);
      renderer.setRenderTarget(prev);
      for (const x of MIRRORS) x.mesh.visible = true;
    },
    /** prima di scendere: l'ultima posizione a tutti */
    flush() {
      if (driving) {
        throttle = 0;
        sendState(true);
      }
    },
    /** marcia e giri (per il cruscotto e i test) */
    get gear() {
      return driving ? gear : remoteGear;
    },
    /** R, N, 1–4 */
    get gearName() {
      return GEAR_NAMES[driving ? gear : remoteGear] ?? 'N';
    },
    get rpm() {
      return driving ? rpm : remoteRpm;
    },
    /** debug e test */
    debug: {
      get vc() {
        return vc;
      },
      get body() {
        return body;
      },
      keys,
    },
  };
}
