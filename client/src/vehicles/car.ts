import type { Hit } from './wreck';
import * as THREE from 'three';
import {
  CAR_GEARS,
  NAVI_SHORE_X,
  CAR_HOME,
  CAR_PAINTS,
  CAR_SEATS,
  RADIO_STATIONS,
  RADIO_TAPE,
  type CarState,
  type CarParts,
  type CarStats,
  GETAWAY_CAR,
  GETAWAY_PAINT,
  type PartSlot,
  carStats,
  NO_PARTS,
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
  GETAWAY_REAR,
  GETAWAY_SKY,
  SEDAN,
  SEDAN_PARTS,
  STEERING,
  WHEEL_R,
} from '../assets/catalog/veicoli/veicoli';
import { createEngine, createRadio, createTyres, sfx } from '../audio/sfx';
import { createTape } from '../audio/tape';
import { createTapeFile } from '../audio/tapeFile';
import { clayMaterial, type RGB } from '../render/clay';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';
import { fitSeated, makeSeatedPuppet } from '../characters/puppet';
import { fromPad, pad } from '../ui/gamepad';

// La macchina della banda: una berlina squadrata di fine anni 70, scassata, col materasso sul tetto.
// Fisica: veicolo a raggi di Rapier (quattro sospensioni indipendenti, attrito delle gomme, trazione
// dietro; davanti sull'auto della fuga) più quello che Rapier non fa: motore con la sua curva di coppia, cambio manuale a 4 marce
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
/**
 * Il mozzo sta dov'era con le ruote da 0,3 (i passaruota di Blender sono fatti lì): la gomma più grande cresce verso
 * terra e la macchina viaggia più alta di RADIUS - HUB. Il cambio fa i conti con le gomme di prima: stessa spinta,
 * stesse marce.
 */
const HUB = 0.3;
/**
 * Sotto la scocca. Le molle sono morbide (si siede di 27 cm, ne fa altri 32): su un cordolo o in salita la pancia
 * arrivava a terra, uno spigolo vivo ci si piantava e l'attrito fermava tutto (Phil, 17 dicembre). Il fondo del
 * collisore sta più alto del disegno, gli spigoli sono tondi e strisciando scivola.
 */
const BELLY = { lift: 0.08, round: 0.1, friction: 0.12 };
/** attacco delle sospensioni: a riposo, un po' carica, la ruota tocca terra */
/** molle: rigidezza per kg (Rapier la moltiplica per la massa), ~1 Hz: morbide, da berlinone carico */
const STIFF = 9;
/** quanto il peso schiaccia le molle a riposo */
const SAG = 9.81 / (4 * STIFF);
const WHEEL_Y = -BODY_Y + HUB + REST - SAG;
/** mozzo a riposo, nel sistema della macchina */
const HUB_Y = -BODY_Y + HUB;
/** l'auto della fuga (blender/auto-fuga/): ruote più piccole, più larga; il resto lo prende dalla berlina */
const FUGA = { radius: 0.3, track: 0.715, wide: 0.036, roof: 0.695 };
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
/** quella rubata per il colpo in banca: sempre di serie, col suo rosso (i numeri: shared/src/carParts.ts) */
const HEIST_CAR: CarParts = { ...NO_PARTS, car: 'fuga' };
/** di quanto al secondo si alza o si abbassa (m), e quanto si inclina la sua leva */
const RIDE = { speed: 0.055, lever: 0.45 };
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
/**
 * Ammortizzatori, per kg con stats.damp = 1 (prima erano 1,3 e 1,5 per tutti i pezzi): il rilascio, più basso,
 * fa sedere e dondolare la scocca; poi stats.damp fa la differenza fra i pezzi (springs)
 */
const DAMPER = { compression: 1.2, relaxation: 1.25 };
/**
 * Trazione dietro che si sente: col gas giù e lo sterzo girato il dietro perde aderenza di lato e si allarga
 * (sovrasterzo di potenza). use = quanta della tenuta delle ruote dietro si prende la spinta del motore (più
 * coppia, più marcia corta: di più; gomme migliori: di meno); sopra `from` comincia a scodare, `gain` dice
 * quanto, `max` il massimo che toglie. Solo piano: piena fino a `slow` m/s, niente da `fast` in su (sopra i 65
 * all'ora è stabile), e niente andando dritti (serve lo sterzo girato almeno di `steer` radianti per averla tutta)
 */
const LOOSE = { from: 0.04, gain: 3, max: 0.7, slow: 11, fast: 18, steer: 0.3, slipLoss: 0.45 };

/**
 * L'auto della fuga tira davanti (Phil, 24 dicembre): col gas giù in curva è il muso che si allarga, e a mollarlo di colpo
 * il dietro si alleggerisce e aiuta a chiudere. Stessa misura di LOOSE, ma tolta alle ruote davanti; `lift` è quanto si
 * toglie dietro a gas chiuso, da `liftFrom` m/s in su [proposta]
 */
const FRONT = {
  from: 0.05,
  gain: 2,
  max: 0.42,
  slow: 13,
  fast: 24,
  slipLoss: 0.3,
  lift: 0.3,
  liftFrom: 7,
};
/** quanta aria in più prende il materasso sul tetto (toglierlo costa: shared/src/garage.ts) */
const MATTRESS_DRAG = 1.12;
const SEND_MS = 50;

/** un pezzo della libreria (berlina, motore, ruota…), con le parti in tinta del colore della vernice */
const piece = (id: string, variant?: string, paint?: RGB) => ({
  ...assetMesh(id, { variant, colors: paint && { carrozzeria: paint } }),
  id,
  variant,
});
type Piece = ReturnType<typeof piece>;

/** stesso pezzo, altra vernice: si copiano solo i colori, le mesh sono uguali e restano dove sono */
function repaint(p: Piece, meshes: THREE.Mesh[], paint: RGB) {
  const fresh = meshesOf(piece(p.id, p.variant, paint).group);
  meshes.forEach((mesh, i) =>
    mesh.geometry.setAttribute('color', fresh[i]!.geometry.getAttribute('color')),
  );
}

/** il colore della carrozzeria per una vernice (la 0: la berlina scassata, opaca, o il rosso dell'auto della fuga) */
const paintColor = (paint: number, fuga = false) =>
  fuga && paint === 0 ? GETAWAY_PAINT.color : (CAR_PAINTS[paint] ?? CAR_PAINTS[0]!).color;

/** una scocca coi pezzi montati sopra: la berlina o l'auto della fuga */
interface Shell {
  m: Piece;
  /** le mesh da riverniciare, prese prima che ci si attacchino gli altri pezzi */
  meshes: THREE.Mesh[];
  fuga: boolean;
  paint: number;
  /** i pezzi montati adesso, per posto: il modello e il nome di com'è */
  fitted: Map<string, { look: string; piece: Piece; meshes: THREE.Mesh[] }>;
}

/**
 * La berlina della banda viene da Blender (blender/berlina/, come gli altri modelli: catalogo e assetMesh), centrata
 * come il corpo fisico. Sopra, pezzi a parte: la ruggine (finché non la si rivernicia), il materasso, il motore nel vano, la marmitta e i pezzi
 * della scocca comprati. Le parti in tinta (anche quelle dei pezzi) prendono la vernice.
 */
function buildBody() {
  const m = piece('berlina', 'banda', paintColor(0));
  m.group.position.y = -BODY_Y;
  // le mesh da riverniciare: prese adesso, prima che ci si attacchino gli altri pezzi e la roba del baule
  const bodyMeshes = meshesOf(m.group);
  const g = new THREE.Group();
  g.add(m.group);
  const t = m.tags;
  const rust = piece('berlina-scassata');
  const bed = piece('materasso-tetto');
  m.group.add(rust.group, bed.group);
  /** cofano e coperchio del baule: girano insieme alle parti degli altri pezzi che ci stanno sopra */
  const hood = [t.cofano!, rust.tags.cofano!];
  const lids = [t.baule!, rust.tags.baule!];
  /** qui si attacca la roba nel baule: si vede con tutte e due le scocche */
  const ground = new THREE.Group();
  ground.position.y = -BODY_Y;
  g.add(ground);
  const sedanShell: Shell = {
    m,
    meshes: bodyMeshes,
    fuga: false,
    paint: 0,
    fitted: new Map(),
  };
  /** l'auto della fuga (blender/auto-fuga/): stessi assi davanti, posti e strumenti; si carica quando serve */
  let getaway: Shell | null = null;
  let now = sedanShell;
  /** monta (o toglie, con look '') un pezzo del file su un punto della scocca */
  const fit = (sh: Shell, slot: string, look: string, id: string, at?: string) => {
    const { fitted } = sh;
    const was = fitted.get(slot);
    if ((was?.look ?? '') === look) return;
    if (was) {
      was.piece.group.removeFromParent();
      for (const list of [hood, lids])
        for (const o of Object.values(was.piece.tags)) {
          const i = list.indexOf(o);
          if (i >= 0) list.splice(i, 1);
        }
      fitted.delete(slot);
    }
    if (!look) return;
    const p = piece(id, look, paintColor(sh.paint, sh.fuga));
    if (at) p.group.position.copy(sh.m.anchors[at]!);
    if (sh.fuga && slot === 'motore') {
      // il suo vano è più basso, e il motore ci sta di traverso
      p.group.rotation.y = Math.PI / 2;
      p.group.scale.setScalar(0.86);
    }
    sh.m.group.add(p.group);
    if (p.tags.cofano) hood.push(p.tags.cofano);
    if (p.tags.baule) lids.push(p.tags.baule);
    fitted.set(slot, { look, piece: p, meshes: meshesOf(p.group) });
  };
  fit(sedanShell, 'motore', 'serie', 'motore', 'motore');
  // di partenza è bucata (shared/src/carParts.ts)
  fit(sedanShell, 'marmitta', 'bucata', 'marmitta', 'scarico');
  return {
    g,
    /**
     * le parti in tinta di un altro colore (anche quelle dei pezzi della scocca), sull'auto che si vede. La 0 della
     * berlina è la macchina scassata: ruggine sopra; tutte le altre sono pulite, di un colore solo
     */
    setPaint(next: number) {
      if (now.paint === next) return;
      now.paint = next;
      const color = paintColor(next, now.fuga);
      repaint(now.m, now.meshes, color);
      for (const f of now.fitted.values()) repaint(f.piece, f.meshes, color);
      rust.group.visible = sedanShell.paint === 0;
    },
    setMattress(on: boolean) {
      bed.group.visible = on;
    },
    setGetaway(on: boolean) {
      if (on && !getaway) {
        const f = piece('auto-fuga', undefined, paintColor(0, true));
        f.group.position.y = -BODY_Y;
        getaway = { m: f, meshes: meshesOf(f.group), fuga: true, paint: 0, fitted: new Map() };
        g.add(f.group);
        // il portellone (lunotto compreso) e il cofano si alzano come quelli della berlina
        lids.push(f.tags.baule!);
        hood.push(f.tags.cofano!);
      }
      now = on ? getaway! : sedanShell;
      if (getaway) getaway.m.group.visible = on;
      m.group.visible = !on;
    },
    get getaway() {
      return now.fuga ? now.m.tags : null;
    },
    /** il modello che si vede adesso, con l'origine a terra */
    get shown() {
      return now.m.group;
    },
    /** come si vedono i pezzi nella carrozzeria: motore, marmitta, scocca (ruote e molle stanno fuori) */
    setLooks(looks: Record<PartSlot, string>) {
      const { fuga } = now;
      fit(now, 'motore', looks.motore || 'serie', 'motore', 'motore');
      fit(now, 'marmitta', looks.marmitta || (fuga ? '' : 'bucata'), 'marmitta', 'scarico');
      for (const slot of ['spoiler', 'minigonne', 'paraurti', 'paraurti-dietro', 'presa'] as const)
        fit(now, slot, looks[slot], fuga ? 'auto-fuga-kit' : 'pezzo-scocca');
      // i paraurti sportivi prendono il posto di quelli di serie, le altre marmitte quello del tubo di fabbrica
      const { tags } = now.m;
      tags['paraurti-davanti']!.visible = !looks.paraurti;
      tags['paraurti-dietro']!.visible = !looks['paraurti-dietro'];
      if (fuga) tags['scarico-serie']!.visible = !looks.marmitta;
    },
    hood,
    lids,
    /** il modello, con l'origine a terra: ci si attacca la roba nel baule */
    ground,
    anchors: m.anchors,
    lamps: t.fari!,
    stops: t.stop!,
    glass: [0, 1, 2, 3].map((i) => t[`vetro-${i}`]!),
    cranks: [0, 1, 2, 3].map((i) => t[`manovella-${i}`]!),
    radioLight: t['radio-luce']!,
    lever: t[SEDAN_PARTS.lever]!,
    handbrake: t[SEDAN_PARTS.handbrake]!,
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
  const shell = buildBody();
  const {
    g: bodyObj,
    setPaint: paintBody,
    setMattress: showMattress,
    setLooks: bodyLooks,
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
    handbrake,
    pedals,
    tach,
    speedo,
    gearSigns,
  } = shell;
  root.add(bodyObj);
  const wheelObjs = WHEELS.map((w) => {
    const holder = new THREE.Group();
    const spin = piece('ruota', 'serie').group;
    holder.add(spin);
    holder.position.set(w.x, HUB_Y, w.z);
    root.add(holder);
    // sospensione indipendente che si vede: molla-ammortizzatore fra il mozzo e la scocca, due
    // bracci triangolati (sotto e sopra) dal telaio al montante della ruota
    const spring = piece('molla', 'serie').group;
    root.add(spring);
    const side = Math.sign(w.z);
    const arm = piece('braccetto').group;
    // davanti partono dalla parete del vano ruota; dietro il braccio passa sotto il pianale e la molla
    // sta dietro la ruota, perché di fianco c'è il divano
    arm.position.set(w.x, w.front ? HUB_Y - 0.06 : HUB_Y - 0.13, side * 0.29);
    root.add(arm);
    const upper = piece('braccetto').group;
    upper.position.set(w.x, HUB_Y + 0.17, side * 0.29);
    upper.visible = w.front;
    root.add(upper);
    return { holder, spin, spring, arm, upper, side };
  });
  // volante: gira con lo sterzo
  const wheelRing = piece('volante').group;
  /** l'auto della fuga ha il suo, a una razza: gira insieme, si vede uno solo dei due */
  const ownRing = [...wheelRing.children];
  let fugaRing: THREE.Group | null = null;
  const steerHolder = new THREE.Group();
  steerHolder.position.set(STEERING.x, STEERING.y - BODY_Y, SEATS[0]!.z);
  steerHolder.rotation.z = STEERING.tilt;
  steerHolder.add(wheelRing);
  root.add(steerHolder);
  // l'ombra segue il mezzo a ogni fotogramma (render/shadows.ts)
  root.userData.vehicle = true;
  scene.add(root);

  // ---- pezzi montati: numeri per la fisica e come si vedono (ruote e molle stanno fuori dalla carrozzeria)
  let stats: CarStats = carStats(NO_PARTS);
  let ownParts: CarParts = NO_PARTS;
  let ownPaint = 0;
  /** si gioca il colpo in banca: c'è l'auto rubata */
  let heistOn = false;
  let previewing = false;
  const redline = () => REDLINE + stats.revs;
  /** dove sta l'asse dietro: l'auto della fuga ha il passo più lungo */
  const rearX = () => (shell.getaway ? GETAWAY_REAR : AXLE.rear);
  /** ruote: raggio, e quanto stanno in fuori */
  const radius = () => (shell.getaway ? FUGA.radius : RADIUS);
  /** le gomme forate, nella fuga dalla banca */
  let flat = false;
  /** la ruota com'è adesso: a terra si schiaccia, e la macchina si abbassa di quel tanto */
  const FLAT = 0.86;
  const tyre = () => radius() * (flat ? FLAT : 1);
  const wheelZ = (w: { z: number }) => (shell.getaway ? Math.sign(w.z) * FUGA.track : w.z);
  const wheelX = (w: { x: number; front: boolean }) => (w.front ? w.x : rearX());
  /** l'altezza scelta con K e J (solo l'auto della fuga): -1 bassa, 0 normale, 1 alta; e dove è arrivata, in metri */
  let ride = 0;
  let rideNow = 0;
  /** attacco delle ruote: più su, la macchina si abbassa (pezzi dell'assetto, sospensioni idrauliche) */
  const wheelY = () => WHEEL_Y + stats.lower - rideNow;
  /**
   * molle più morbide di quelle di riferimento (STIFF): il peso le schiaccia di più, e senza altro andrebbero a
   * fine corsa e la scocca scenderebbe piano fino a terra. Così hanno più corsa e una lunghezza a riposo più lunga
   * di tanto quanto si schiacciano in più: da ferma la macchina sta alla stessa altezza.
   * Le più dure alzano un filo la berlina; l'auto della fuga no: l'altezza la tengono le sospensioni idrauliche
   */
  const extraSag = () => {
    const extra = 9.81 / (4 * STIFF * stats.stiff) - SAG;
    return shell.getaway ? extra : Math.max(0, extra);
  };
  /** fino a dove si corica in curva prima del fine corsa: le molle di serie la lasciano piegare di più */
  const rollSoft = () => (stats.antiroll < 1 ? 0.16 : ROLL_STOP.soft);
  /** baricentro, nel sistema del collider (spostato avanti rispetto al corpo) */
  const com = () => {
    const fx = (HALF.x + DECK) / 2;
    // relativo al collisore della scocca, che sta BELLY.lift / 2 più su
    return { x: -fx + (AXLE.front + rearX()) / 2, y: -0.07 - BELLY.lift / 2, z: 0 };
  };
  const mass = () => MASS + stats.mass;
  const inertia = () => {
    const k = mass() / 1350;
    return { x: 420 * k, y: 2600 * k, z: 2100 * k };
  };
  /**
   * molle e ammortizzatori: più duri coi pezzi. Lo smorzamento cresce con la radice della molla (stesso
   * dondolio a ogni rigidezza) e in più con gli ammortizzatori (stats.damp): quelli di serie, stanchi (0,6),
   * la lasciano ondeggiare due o tre volte dopo una buca, quelli da corsa (2,8) la fermano quasi subito
   */
  const springs = (i: number) => {
    vc.setWheelSuspensionRestLength(i, REST + extraSag());
    vc.setWheelMaxSuspensionTravel(i, 0.32 + extraSag());
    vc.setWheelSuspensionStiffness(i, STIFF * stats.stiff);
    // in compressione cambiano poco (se no quelli stanchi andrebbero a pacco a ogni buca e la scocca toccherebbe
    // terra), in rilascio tanto: è il rilascio che la fa dondolare o fermare
    const root = Math.sqrt(stats.stiff);
    vc.setWheelSuspensionCompression(i, DAMPER.compression * root * Math.max(1, stats.damp * 0.6));
    vc.setWheelSuspensionRelaxation(i, DAMPER.relaxation * root * stats.damp);
  };
  const shown: Partial<Record<PartSlot, string>> = { ruote: 'serie', ammortizzatori: 'serie' };
  function showLooks(looks: Record<PartSlot, string>) {
    bodyLooks(looks);
    const rim = looks.ruote || 'serie';
    const wheel = shell.getaway ? `fuga-${rim}` : rim;
    if (shown.ruote !== wheel) {
      shown.ruote = wheel;
      for (const o of wheelObjs) {
        const next = (
          shell.getaway
            ? piece('auto-fuga-ruota', rim === 'serie' ? undefined : rim)
            : piece('ruota', rim)
        ).group;
        next.rotation.copy(o.spin.rotation);
        o.holder.add(next);
        o.spin.removeFromParent();
        o.spin = next;
      }
    }
    const coil = looks.ammortizzatori || 'serie';
    if (shown.ammortizzatori !== coil) {
      shown.ammortizzatori = coil;
      for (const o of wheelObjs) {
        const next = piece('molla', coil).group;
        next.position.copy(o.spring.position);
        next.scale.copy(o.spring.scale);
        root.add(next);
        o.spring.removeFromParent();
        o.spring = next;
      }
    }
  }

  /** la berlina o l'auto della fuga: scocca, volante, specchietti, tetto */
  function changeCar(fuga: boolean) {
    if (fuga === !!shell.getaway) return;
    shell.setGetaway(fuga);
    ride = rideNow = 0;
    if (fuga && !fugaRing) wheelRing.add((fugaRing = piece('auto-fuga-volante').group));
    if (fugaRing) fugaRing.visible = fuga;
    for (const o of ownRing) o.visible = !fuga;
    for (const x of MIRRORS) {
      const at = anchors[x.anchor]!;
      const side = Math.sign(at.z);
      x.mesh.position.set(
        at.x - 0.004,
        at.y - (fuga && !side ? 0.03 : 0),
        at.z + (fuga ? side * FUGA.wide : 0),
      );
      shell.shown.add(x.mesh);
    }
    roofCollider.setTranslationWrtParent({ x: -0.38, y: roofY(), z: 0 });
  }
  /** gli attacchi delle quattro ruote alla scocca, dopo un cambio d'auto o d'altezza */
  const hangWheels = () =>
    WHEELS.forEach((w, i) =>
      vc.setWheelChassisConnectionPointCs(i, { x: wheelX(w), y: wheelY(), z: wheelZ(w) }),
    );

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
  const roofY = () => (shell.getaway ? FUGA.roof : mattress ? 0.92 : 0.76);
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
    // il fondo alzato di BELLY.lift, il tetto dov'era
    const bh = HALF.y - BELLY.lift / 2,
      br = BELLY.round;
    collider = world.createCollider(
      RAPIER.ColliderDesc.roundCuboid(fh - br, bh - br, HALF.z - br, br)
        .setTranslation(fx, -0.01 + BELLY.lift / 2, 0)
        // baricentro basso e al centro della macchina, inerzia di una scatola lunga 4 m e larga 1.6
        .setMassProperties(
          mass(),
          com(), // a metà fra gli assi, alto
          // inerzia della scatola di prima (1350 kg) scalata sulla massa, un po' di più attorno a y:
          // entra in curva pigra
          inertia(),
          { x: 0, y: 0, z: 0, w: 1 },
        )
        .setFriction(BELLY.friction)
        .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min),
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
    // il fondo del baule: la faccia di sopra dov'era (ci si posa la roba), sotto alto e tondo dietro: era lui
    // che strisciava in salita, con un metro di sbalzo dietro le ruote
    world.createCollider(
      RAPIER.ColliderDesc.roundCuboid(th - 0.03, 0.005, HALF.z - 0.05, 0.03)
        .setTranslation(tx, 0.33 - BODY_Y, 0)
        .setMass(0)
        .setFriction(0.8),
      body,
    );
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
        { x: wheelX(w), y: wheelY(), z: wheelZ(w) },
        { x: 0, y: -1, z: 0 },
        { x: 0, y: 0, z: 1 },
        REST,
        tyre(),
      );
      // morbida e poco smorzata, da berlinone: si siede in frenata, si piega in curva, ondeggia una
      // volta e si ferma
      springs(i);
      vc.setWheelMaxSuspensionForce(i, 1e5);
      vc.setWheelFrictionSlip(i, (w.front ? 1.75 : 1.6) * stats.grip);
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
  /** fari spenti (L, da chi guida), e quelli di chi guida per gli altri */
  let dark = false;
  let remoteDark = false;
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
  /** quanto il dietro ha mollato col gas in curva (0–LOOSE.max, vedi LOOSE) */
  let loose = 0;
  let lift = 0;
  /** marcia e giri di chi guida, per chi è seduto accanto */
  let remoteGear = 0;
  let remoteRpm = IDLE;
  let remoteShiftAt = 0;
  /** al volante ci sono io e sono l'Autista */
  let ace = false;
  /** nel colpo in banca conta il ruolo del colpo, non quello di sempre */
  let heistAce: boolean | null = null;
  /** 0..1: quanto fumo c'è dentro, e chi sta fumando (posto per posto) */
  let smoke = 0;
  const smoking: boolean[] = Array(CAR_SEATS).fill(false);
  /** leva: dove sta ora nello schema ad H (destra, avanti); i tre pedali */
  let leverS = 0;
  let leverF = 0;
  const pedalPos = [0, 0, 0];
  let braking = false;
  /** freno a mano: tirato da chi guida (SPAZIO), e quanto è su la leva (0–1) */
  let handPulled = false;
  let remoteHand = false;
  let handPos = 0;
  let crashes = 0;
  /** le botte appena prese, da far vedere (vehicles/wreck.ts): le raccoglie game/night.ts */
  let hits: Hit[] = [];
  /** la velocità cambia di colpo da `was` a `is`: dove ha preso, e quanto forte. I tonfi in verticale non contano */
  const struck = (
    at: THREE.Vector3,
    rot: THREE.Quaternion,
    was: THREE.Vector3,
    is: THREE.Vector3,
  ) => {
    const out = was.clone().sub(is).setY(0);
    const strength = out.length();
    if (strength < 3.2) return;
    out.normalize();
    const l = out.clone().applyQuaternion(rot.clone().invert());
    const long = Math.abs(l.x) * 0.8 > Math.abs(l.z) * 2;
    const edge = long
      ? new THREE.Vector3(Math.sign(l.x) * 2.05, 0, THREE.MathUtils.clamp(l.z * 2, -0.6, 0.6))
      : new THREE.Vector3(THREE.MathUtils.clamp(l.x * 2, -1.4, 1.4), 0, Math.sign(l.z) * 0.85);
    hits.push({
      at: edge.applyQuaternion(rot).add(at),
      out,
      strength,
      vel: is.clone(),
      side: !long ? 'fianco' : l.x > 0 ? 'davanti' : 'dietro',
    });
  };
  /** quanto strisciano le gomme adesso (0: niente) */
  let skidding = 0;
  /** la fuga dalla banca: quanto tira ancora (1: sana, 0: ferma) */
  let pull = 1;
  /** si è sull'auto di riserva: la berlina scassata, di serie */
  let spareOn = false;
  let lastCrash = 0;
  const lastVel = new THREE.Vector3();
  const engine = createEngine();
  // le gomme (rombo e stridio) e l'ultima lunghezza delle molle, per sentire quando vanno a pacco
  const tyres = createTyres();
  const lastSusp = [-1, -1, -1, -1];
  let lastClunk = 0;
  /** fine della sgasata dell'officina (ms) */
  let revUntil = 0;
  /** i fari: un cono solo, largo, che parte dal muso */
  const light: PointLight = {
    pos: new THREE.Vector3(),
    col: new THREE.Vector3(),
    range: 34,
    dir: new THREE.Vector3(1, 0, 0),
    cone: 0.78,
  };
  const seatPuppets: (THREE.Object3D | null)[] = Array(CAR_SEATS).fill(null);
  /** ruolo e vestiti di chi è seduto, per rifare il pupazzo solo quando cambia */
  const seatRoles: (string | undefined)[] = Array(CAR_SEATS).fill(undefined);

  // ---- abitacolo: finestrini a manovella, radio, baule, sospensioni degli altri
  const windows = [0, 0, 0, 0];
  /** il mio finestrino: lo decido io finché il server non mi ha raggiunto */
  let myWindowAt = 0;
  let cabin = false;
  /** visuale da fuori: anche il mio pupazzo sta seduto al suo posto */
  let showSelf = false;
  let cranking = 0; // -1 su, 1 giù, 0 fermo
  /** fra quanto il prossimo pezzo di giro si sente (s) */
  let crankIn = 0;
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
    if (e.code === 'KeyL' && !e.repeat) dark = !dark;
    if (e.code === 'KeyK' && !e.repeat) setRide(fromPad(e) && ride === 1 ? -1 : ride + 1);
    if (e.code === 'KeyJ' && !e.repeat) setRide(ride - 1);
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
      const r = (Math.abs(speed) / HUB) * (60 / (2 * Math.PI)) * gearRatio(next);
      if (r > redline() + 500) {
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
      const r = (Math.abs(speed) / HUB) * (60 / (2 * Math.PI)) * gearRatio(gear);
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
    const floor = below ? p.y + 1 - below.timeOfImpact : 0;
    body.setTranslation({ x: p.x, y: floor + BODY_Y + 0.28, z: p.z }, true);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  /** sospensioni idrauliche dell'auto della fuga: un gradino più su o più giù */
  function setRide(next: number) {
    next = Math.max(-1, Math.min(1, next));
    if (!shell.getaway || !driving || next === ride) return;
    // in corsa non si alza: andrebbe in giro sui trampoli
    if (next > 0 && Math.abs(vc.currentVehicleSpeed()) > GETAWAY_CAR.rideMax) return;
    ride = next;
    const p = pos();
    sfx.hiss([p.x, p.y, p.z], 1);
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
      // da ferma e addormentata le resta una spinta delle molle che non la muove: gli altri la vedrebbero sospesa
      vel: body.isSleeping() ? [0, 0, 0] : [v.x, v.y, v.z],
      throttle,
      steer,
      horn: keys.has('KeyH'),
      hand: handPulled,
      dark: dark || undefined,
      susp: WHEELS.map((_, i) => vc.wheelSuspensionLength(i) ?? REST),
      gear,
      rpm: Math.round(rpm),
      ride: ride || undefined,
    });
  }

  /** le lampadine del cruscotto: rischiarano appena l'abitacolo, a fari accesi */
  const dash: PointLight = {
    pos: new THREE.Vector3(),
    col: new THREE.Vector3(),
    range: 1.7,
    loose: true,
  };
  const seatPos = new THREE.Vector3();
  const eyePos = new THREE.Vector3();

  return {
    get collider() {
      return collider;
    },
    light,
    dash,
    /** i fari sono accesi (di notte, con qualcuno al volante, non spenti con L) */
    get lampsOn() {
      return lamps.visible;
    },
    /** chi guida ha spento i fari */
    get dark() {
      return dark;
    },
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
    /** le botte prese dall'ultima volta che si è chiesto */
    takeHits() {
      const h = hits;
      hits = [];
      return h;
    },
    /** quanto strisciano le gomme (freno a mano, sbandata): per chi guida e per chi guarda */
    get skidding() {
      return skidding;
    },
    /** gomme a terra, nella fuga */
    get flat() {
      return flat;
    },
    /** velocità in avanti (m/s, negativa in retromarcia) */
    get speed() {
      if (!driving) return target.vel.length();
      return body.isSleeping() ? 0 : vc.currentVehicleSpeed();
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
    /** la vernice dell'auto che si usa (nel colpo quella rubata resta del suo rosso) */
    setPaint(paint: number) {
      ownPaint = paint;
      paintBody(heistOn ? 0 : paint);
    },
    /** adesso è l'auto della fuga (rubata per il colpo, o comprata): si alza e si abbassa */
    get fuga() {
      return !!shell.getaway;
    },
    /** l'altezza scelta: -1 bassa, 0 normale, 1 alta */
    get ride() {
      return ride;
    },
    /** il materasso sul tetto: si vede, e ci si sale sopra */
    setMattress(on: boolean) {
      if (on === mattress) return;
      mattress = on;
      showMattress(on);
      roofCollider.setTranslationWrtParent({ x: -0.38, y: roofY(), z: 0 });
    },
    /** nel colpo in banca si guida l'auto della fuga rubata, anche se la banda usa la berlina */
    setGetaway(on: boolean, driver = false) {
      heistAce = on ? driver : null;
      if (!on) {
        pull = 1;
        flat = spareOn = false;
      }
      if (on === heistOn) return;
      heistOn = on;
      this.setParts(ownParts);
    },
    /** la fuga dalla banca: com'è ridotta (k: quanto tira, 0–1), gomme forate, e se è quella di riserva */
    setDamage(k: number, tyres: boolean, spare: boolean) {
      if (!heistOn) return;
      pull = k;
      if (flat !== tyres) {
        flat = tyres;
        if (driving) WHEELS.forEach((_, i) => vc.setWheelRadius(i, tyre()));
      }
      if (spare === spareOn) return;
      spareOn = spare;
      this.setParts(ownParts);
    },
    /** i pezzi della banda: si vedono (se non c'è un'anteprima), si sentono, e cambiano come va */
    setParts(parts: CarParts) {
      ownParts = parts;
      changeCar(heistOn ? !spareOn : parts.car === 'fuga');
      paintBody(heistOn ? 0 : ownPaint);
      stats = carStats(heistOn ? (spareOn ? NO_PARTS : HEIST_CAR) : parts);
      if (!previewing) showLooks(stats.looks);
      engine.voice(stats.looks.marmitta, stats.looks.motore);
      if (driving) {
        WHEELS.forEach((_, i) => {
          springs(i);
          vc.setWheelRadius(i, tyre());
        });
        hangWheels();
        collider.setMassProperties(mass(), com(), inertia(), { x: 0, y: 0, z: 0, w: 1 });
      }
    },
    /** anteprima in officina, solo per chi guarda: questi pezzi montati (null: torna com'è) */
    preview(parts: CarParts | null) {
      previewing = !!parts;
      const looks = parts ? carStats(parts).looks : stats.looks;
      showLooks(looks);
      engine.voice(looks.marmitta, looks.motore);
    },
    /** una sgasata da fermi (in officina, per sentire la marmitta) */
    rev() {
      revUntil = performance.now() + 1100;
    },
    get stats() {
      return stats;
    },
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
    /** l'orologio del server (ms), quello su cui stanno a tempo le canzoni */
    serverNow,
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
      // l'altezza: la dice il server finché non guido io (chi si siede la trova com'era)
      if (!driving) ride = shell.getaway ? (state.ride ?? 0) : 0;
      ace =
        seats[0] === selfId &&
        (heistAce ?? players.find((x) => x.id === selfId)?.role === 'autista');
      seats.forEach((id, i) => (smoking[i] = !!id && !!players.find((x) => x.id === id)?.smoke));
      const meDriving = seats[0] === selfId && !!selfId;
      setDriving(meDriving, state);
      if (!meDriving) {
        // una botta degli altri si riconosce dalla velocità che crolla fra uno stato e l'altro
        const was = target.vel.clone();
        const gap = performance.now() - target.t;
        target.pos.set(...state.pos);
        target.rot.set(...state.rot);
        target.vel.set(...state.vel);
        target.t = performance.now();
        const lost = Math.hypot(was.x - target.vel.x, was.z - target.vel.z);
        if (gap < 260 && lost > 4 + gap * 0.012 && target.t - lastCrash > 400) {
          lastCrash = target.t;
          sfx.carCrash(state.pos, lost / 8);
          struck(target.pos, target.rot, was, target.vel);
        }
        remoteThrottle = state.throttle;
        remoteHand = !!state.hand;
        remoteDark = !!state.dark;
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
      // i pupazzi dei compagni seduti (io no: sono la videocamera; con la visuale da fuori sì)
      for (let i = 0; i < CAR_SEATS; i++) {
        const id = seats[i];
        const p = id && (id !== selfId || showSelf) ? players.find((x) => x.id === id) : undefined;
        const role = p ? p.role : undefined;
        const look = p
          ? `${p.role}:${JSON.stringify(p.outfit ?? null)}:${!!p.smoke}:${shell.getaway}`
          : undefined;
        if (seatRoles[i] === look) continue;
        if (seatPuppets[i]) root.remove(seatPuppets[i]!);
        seatPuppets[i] = null;
        seatRoles[i] = look;
        if (!p) continue;
        // seduto sul cuscino, piccolo da stare sotto il cielo (quello dell'auto della fuga è più basso)
        const { group: pup, tags, mouth } = makeSeatedPuppet(role ?? null, p.outfit);
        const sky = shell.getaway ? GETAWAY_SKY : SEDAN.roof - 0.05;
        fitSeated(pup, SEATS[i]!, sky - BODY_Y - SEATS[i]!.y, 0.65);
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
      // sospensioni idrauliche: la scocca sale e scende piano, le ruote restano a terra
      const wantRide = GETAWAY_CAR.ride[ride + 1]!;
      if (rideNow !== wantRide) {
        const step = RIDE.speed * dt;
        const d = wantRide - rideNow;
        rideNow = Math.abs(d) <= step ? wantRide : rideNow + Math.sign(d) * step;
        if (driving) {
          hangWheels();
          // da ferma Rapier la addormenta, e non salirebbe
          body.wakeUp();
        }
      }
      if (driving) {
        const speed = vc.currentVehicleSpeed();
        if (ride > 0 && Math.abs(speed) > GETAWAY_CAR.rideMax) setRide(0);
        // col controller: grilletto destro gas, sinistro freno, levetta sinistra sterzo (tutti a metà se piegati a metà)
        const padUp = pad.gas > 0.05 ? pad.gas : 0;
        const padDown = pad.brake > 0.05 ? pad.brake : 0;
        const fwdKey = keys.has('KeyW') || keys.has('ArrowUp') || padUp > 0.3;
        const backKey = keys.has('KeyS') || keys.has('ArrowDown') || padDown > 0.3;
        if (ace) shiftAuto(fwdKey, backKey, speed);
        // con l'automatico, in retromarcia i due pedali si scambiano
        const swap = ace && gear < 0;
        const up = swap ? backKey : fwdKey;
        const down = swap ? fwdKey : backKey;
        const left = keys.has('KeyA') || keys.has('ArrowLeft');
        const right = keys.has('KeyD') || keys.has('ArrowRight');
        const hand = keys.has('Space');
        handPulled = hand;
        const keyUp = swap
          ? keys.has('KeyS') || keys.has('ArrowDown')
          : keys.has('KeyW') || keys.has('ArrowUp');
        const padPedal = swap ? padDown : padUp;
        // pedale del gas: scende e sale in un attimo, non a scatti
        gas += ((keyUp ? 1 : up ? padPedal : 0) - gas) * Math.min(1, dt * 7);
        shiftT = Math.max(0, shiftT - dt);
        const ratio = gearRatio(gear);
        const wheelRpm = (Math.abs(speed) / HUB) * (60 / (2 * Math.PI));
        // frizione: giù in folle e durante la cambiata (il motore gira a vuoto); sotto il minimo
        // slitta da sola, così si parte anche senza saperla usare (in terza si parte, ma piano)
        const clutchIn = gear === 0 || shiftT > 0;
        let want: number;
        let slipping = false;
        if (clutchIn) want = IDLE + gas * (redline() - IDLE) * 0.95;
        else {
          // sotto il minimo la frizione slitta (non si spegne mai); sopra, motore e ruote insieme
          const engaged = wheelRpm * ratio;
          slipping = engaged < IDLE + 250;
          want = slipping ? Math.max(engaged, IDLE + gas * 1500) : engaged;
        }
        rpm += (want - rpm) * Math.min(1, dt * (clutchIn ? 5 : 14));
        // limitatore: sopra la zona rossa il motore taglia
        let torque =
          !clutchIn && rpm < redline()
            ? torqueAt(rpm) * gas * (ace ? ACE.torque : 1) * stats.torque * pull * (flat ? 0.75 : 1)
            : 0;
        // S frena e basta (la retro è una marcia); senza gas, in marcia, il motore trattiene
        const BRAKES = BRAKE * stats.brake;
        const keyDown = swap
          ? keys.has('KeyW') || keys.has('ArrowUp')
          : keys.has('KeyS') || keys.has('ArrowDown');
        let brake = keyDown ? BRAKES : down ? BRAKES * (swap ? padUp : padDown) : 0;
        if (gas < 0.05 && !clutchIn && Math.abs(speed) > 1)
          brake = Math.max(brake, 0.5 + rpm / 3200);
        // nel lago il motore si allaga: col ponte su la macchina non torna sul fondo
        const at = body.translation();
        if (at.x > NAVI_SHORE_X && at.y < -1) torque = 0;
        // è andata: non tira più, e rotola fino a fermarsi
        if (pull <= 0) {
          torque = 0;
          brake = Math.max(brake, BRAKES * 0.35);
        }
        // un filo di spinta basta perché Rapier ignori i freni: a pedale lasciato dev'essere zero, se no a marcia
        // inserita non tengono né il freno a mano né il motore
        if (brake >= BRAKES || gas < 0.05) torque = 0;
        const force = ((torque * ratio * EFF) / HUB / 2) * (gear < 0 ? -1 : 1);
        braking = down || hand;
        throttle = down ? -1 : gas;
        clutch += ((clutchIn || slipping ? 1 : 0) - clutch) * Math.min(1, dt * 12);
        // sterzo lento e pesante, che si stringe con la velocità e torna dritto da solo
        const maxSteer = 0.6 / (1 + Math.abs(speed) * 0.06);
        const want2 = (left || right ? (left ? 1 : 0) - (right ? 1 : 0) : -pad.move.x) * maxSteer;
        steer += (want2 - steer) * Math.min(1, dt * (want2 ? 2.8 : 3.6));
        // sovrasterzo di potenza (LOOSE): il dietro si allarga col gas giù in curva, piano; torna su in fretta
        // quando si molla
        // tenuta di una ruota dietro a riposo (force è per ruota)
        const rearGrip = ((mass() * 9.81) / 4) * 1.6 * stats.grip;
        const use = gear > 0 && !hand ? Math.abs(force) / rearGrip : 0;
        const front = shell.getaway;
        const LS = front ? FRONT : LOOSE;
        const fade = Math.min(1, Math.max(0, (LS.fast - Math.abs(speed)) / (LS.fast - LS.slow)));
        const wantLoose =
          Math.min(LS.max, Math.max(0, (use - LS.from) * LS.gain)) *
          Math.min(1, Math.abs(steer) / LOOSE.steer) *
          fade;
        loose += (wantLoose - loose) * Math.min(1, dt * (wantLoose > loose ? 4 : 2.5));
        // tira davanti: mollando il gas in curva il dietro si alleggerisce
        const wantLift =
          front && gas < 0.05 && !hand && gear > 0 && Math.abs(speed) > FRONT.liftFrom
            ? FRONT.lift * Math.min(1, Math.abs(steer) / 0.25)
            : 0;
        lift += (wantLift - lift) * Math.min(1, dt * (wantLift > lift ? 6 : 3));
        const looseF = front ? loose : 0;
        const looseR = front ? lift : loose;
        WHEELS.forEach((w, i) => {
          vc.setWheelSteering(i, w.front ? steer : 0);
          vc.setWheelEngineForce(i, w.front === !!front ? force : 0);
          vc.setWheelBrake(i, hand && !w.front ? BRAKES * 1.5 : brake * (w.front ? 1.15 : 0.85));
          // freno a mano: il dietro scivola, si fa la derapata
          vc.setWheelFrictionSlip(
            i,
            (w.front
              ? 1.75 * (1 - FRONT.slipLoss * looseF)
              : hand
                ? 0.6
                : 1.6 * (1 - LOOSE.slipLoss * looseR)) *
              (ace && !hand ? ACE.grip : 1) *
              (flat ? 0.72 : 1) *
              stats.grip,
          );
          vc.setWheelSideFrictionStiffness(i, 0.75 * (1 - (w.front ? looseF : looseR)));
        });
        vc.updateVehicle(dt);
        // barre antirollio: la sospensione più schiacciata spinge su, l'altra giù
        const up3 = new THREE.Vector3(0, 1, 0).applyQuaternion(quat());
        const bp = body.translation();
        for (const [a, b, k] of [
          [0, 1, ANTIROLL[0]! * stats.antiroll],
          [2, 3, ANTIROLL[1]! * stats.antiroll],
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
            const at = new THREE.Vector3(wheelX(w), wheelY(), wheelZ(w))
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
        const over = Math.abs(rollAng) - rollSoft();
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
          // il materasso sul tetto prende aria: un filo più lenta
          const res =
            (DRAG * stats.drag * (mattress && !shell.getaway ? MATTRESS_DRAG : 1) * v * v + ROLL) *
            dt;
          body.applyImpulse({ x: (-lv.x / v) * res, y: 0, z: (-lv.z / v) * res }, true);
        }
        // lo spoiler tiene giù il dietro: una spinta verso il basso sull'asse posteriore, col quadrato della velocità.
        // Sempre di traverso alla corsa (tolta la parte lungo la velocità): schiaccia, non frena mai, anche in
        // salita o col muso su
        if (stats.downforce > 0 && v > 5) {
          const dir = new THREE.Vector3(lv.x, lv.y, lv.z).divideScalar(v);
          const down3 = new THREE.Vector3(0, -1, 0).addScaledVector(dir, dir.y).normalize();
          const f = stats.downforce * v * v * dt;
          const at = new THREE.Vector3(rearX(), 0, 0)
            .applyQuaternion(quat())
            .add(bp as THREE.Vector3);
          body.applyImpulseAtPoint(
            { x: down3.x * f, y: down3.y * f, z: down3.z * f },
            { x: at.x, y: at.y, z: at.z },
            true,
          );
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
        const hubY = Math.min(HUB_Y + 0.12, wheelY() - len);
        const x = wheelX(w);
        const z = wheelZ(w);
        o.holder.position.set(x, hubY, z);
        o.arm.position.x = o.upper.position.x = x;
        // molla-ammortizzatore dal braccio di sotto all'attacco sulla scocca, inclinata verso dentro;
        // i due bracci dal telaio al montante della ruota (sotto e sopra il mozzo)
        if (w.front) {
          o.spring.position.set(x, hubY - 0.02, o.side * 0.37);
          o.spring.scale.set(0.9, Math.max(0.05, HUB_Y + 0.43 - hubY), 0.9);
        } else {
          // dietro: sopra il mozzo, stretta fra il fianco della gomma e il passaruota del divano
          o.spring.position.set(x, hubY - 0.05, o.side * 0.575);
          o.spring.scale.set(0.4, Math.max(0.05, HUB_Y + 0.43 - hubY), 0.4);
        }
        for (const [a, dy] of [
          [o.arm, w.front ? -0.06 : -0.12],
          [o.upper, 0.13],
        ] as const) {
          arm.set(0, hubY + dy - a.position.y, z - o.side * 0.1 - a.position.z);
          const l = arm.length();
          a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), arm.normalize());
          a.scale.set(1, 1, l);
        }
        // a terra: schiacciata e spanciata
        o.holder.scale.set(1, flat ? FLAT : 1, flat ? 1.22 : 1);
        // le ruote di sinistra sono girate: la coppa guarda fuori
        o.holder.rotation.y = (o.side < 0 ? Math.PI : 0) + (w.front ? steer : 0);
        if (driving) o.spin.rotation.z = -o.side * (vc.wheelRotation(i) ?? 0);
        else o.spin.rotation.z -= o.side * (speed / radius()) * dt;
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
      // freno a mano: la leva fra i sedili si alza finché chi guida tiene SPAZIO (la vedono tutti)
      const handWant = (driving ? handPulled : !!seats[0] && remoteHand) ? 1 : 0;
      handPos += (handWant - handPos) * Math.min(1, dt * 16);
      handbrake.rotation.z = handPos * 0.45;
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
      if (shell.getaway) {
        // l'auto della fuga ha leva, pedali e strumenti suoi con gli stessi nomi: copiano questi
        const own = shell.getaway;
        for (const [name, o] of [
          [SEDAN_PARTS.lever, lever],
          [SEDAN_PARTS.handbrake, handbrake],
          [SEDAN_PARTS.tach, tach],
          [SEDAN_PARTS.speedo, speedo],
          ...SEDAN_PARTS.pedals.map((p, i) => [p, pedals[i]!] as const),
        ] as const)
          own[name]!.rotation.copy(o.rotation);
        for (const s of gearSigns) own[`marcia-${s.name}`]!.visible = s.obj.visible;
        // la leva dell'assetto e la freccia accesa nel quadro quando non è ad altezza normale
        const lift = own['leva-assetto']!.rotation;
        lift.z += (-ride * RIDE.lever - lift.z) * Math.min(1, dt * 9);
        own['assetto-su']!.visible = !!seats[0] && ride > 0;
        own['assetto-giu']!.visible = !!seats[0] && ride < 0;
      }
      // finestrini: la manovella del proprio va finché si tiene F
      const me = mySeat();
      if (cabin && cranking && me >= 0) {
        setMyWindow(windows[me]! + cranking * dt * 0.45);
        crankIn -= dt;
        if (crankIn <= 0) {
          crankIn = 0.3;
          sfx.crank();
        }
        if (windows[me] === 0 || windows[me] === 1) cranking = 0;
      }
      for (let i = 0; i < 4; i++) {
        // il vetro si accorcia verso la cintura: quello che entra nella portiera non si vede
        glass[i]!.visible = windows[i]! < 0.97;
        glass[i]!.scale.y = Math.max(0.03, 1 - windows[i]!);
        cranks[i]!.rotation.z = (i % 2 ? 1 : -1) * windows[i]! * CRANK_TURNS * Math.PI * 2;
        const own = shell.getaway;
        if (!own) continue;
        // qui i vetri sono inclinati: accorciandosi rientrano anche di lato
        const pane = own[`vetro-${i}`]!;
        pane.visible = glass[i]!.visible;
        pane.scale.set(1, glass[i]!.scale.y, glass[i]!.scale.y);
        own[`manovella-${i}`]!.rotation.z = cranks[i]!.rotation.z;
      }
      // baule: il coperchio si alza sulla cerniera; aperto, il vano non ha più il tetto
      const lt = trunkOpen ? LID_OPEN : 0;
      lidAngle += Math.sign(lt - lidAngle) * Math.min(Math.abs(lt - lidAngle), dt * 2.5);
      for (const l of lids) l.rotation.z = -lidAngle;
      const shelf = shell.getaway?.ripiano;
      if (shelf) shelf.rotation.z = -lidAngle * 0.95;
      // cofano: si alza sulla cerniera davanti al parabrezza
      const ht = hoodOpen ? HOOD_OPEN : 0;
      hoodAngle += Math.sign(ht - hoodAngle) * Math.min(Math.abs(ht - hoodAngle), dt * 1.8);
      for (const h of hood) h.rotation.z = hoodAngle;
      lidCollider.setEnabled(lidAngle < 0.3);
      radioLight.visible = radioStation > 0;
      const display = shell.getaway?.['radio-luce'];
      if (display) display.visible = radioLight.visible;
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
      lamps.visible = night && !!seats[0] && !(driving ? dark : remoteDark);
      stops.visible = !!seats[0] && (driving ? braking : remoteThrottle < 0);
      const fuga = shell.getaway;
      if (fuga) {
        fuga.fari!.visible = lamps.visible;
        fuga.stop!.visible = stops.visible;
      }
      if (lamps.visible) {
        light.pos.set(1.7, 0.15, 0).applyQuaternion(r).add(p);
        light.dir!.set(1, -0.1, 0).normalize().applyQuaternion(r);
        light.col.set(3.0, 2.65, 1.85);
        dash.pos.set(0.42, 0.42, 0).applyQuaternion(r).add(p);
        dash.col.set(0.5, 0.48, 0.26);
      } else {
        light.col.set(0, 0, 0);
        dash.col.set(0, 0, 0);
      }
      // motore acceso se c'è qualcuno al volante
      const inside = seats.includes(selfId);
      // giri veri: di chi guida (anche per gli altri, dallo snapshot)
      // la sgasata dell'officina: il motore va su di giri da fermo, poi torna al minimo
      const rev = Math.max(0, revUntil - performance.now()) / 1100;
      const revRpm =
        rev > 0 ? IDLE + (redline() - IDLE) * Math.sin(Math.PI * Math.min(1, 1 - rev)) * 0.85 : 0;
      const load = (Math.max(shownRpm, revRpm) - IDLE) / (redline() - IDLE);
      // gomme: quanto la macchina va di lato rispetto a dove punta (sbandata, freno a mano) o striscia a ruote
      // ferme; e il rombo che sale con la velocità. Per tutti: anche dalla strada si sente chi sgomma
      {
        const lv = body.linvel();
        const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(r);
        const side = Math.abs(-fwd.z * lv.x + fwd.x * lv.z);
        const along = fwd.x * lv.x + fwd.z * lv.z;
        const grounded = WHEELS.some((_, i) =>
          driving ? vc.wheelIsInContact(i) : remoteSusp[i]! < REST + 0.3,
        );
        let slip = Math.max(0, side - 1.6) / 4;
        if ((driving ? handPulled : remoteHand) && Math.abs(along) > 4) slip = Math.max(slip, 0.6);
        skidding = grounded ? slip : 0;
        tyres.set(
          grounded ? slip : 0,
          grounded ? Math.hypot(lv.x, lv.z) : 0,
          inside ? null : [p.x, p.y, p.z],
        );
      }
      // le molle che vanno a pacco di colpo (un cordolo preso forte, una buca): un tonfo di gomma e ferro
      {
        const now = performance.now();
        WHEELS.forEach((_, i) => {
          const len = driving ? (vc.wheelSuspensionLength(i) ?? REST) : remoteSusp[i]!;
          const rate = lastSusp[i]! >= 0 && dt > 0 ? (lastSusp[i]! - len) / dt : 0;
          lastSusp[i] = len;
          if (rate > 1.1 && now - lastClunk > 250) {
            lastClunk = now;
            sfx.clunk(inside ? null : [p.x, p.y, p.z], Math.min(1, (rate - 1.1) / 2.5 + 0.3));
          }
        });
      }
      engine.set(
        !!seats[0] || rev > 0,
        Math.max(0, load),
        inside ? null : [p.x, p.y, p.z],
        driving ? gas : rev > 0.5 ? 1 : 0,
      );
      if (driving) {
        // botte: un salto di velocità improvviso
        const v = body.linvel();
        const now = performance.now();
        const dv = Math.hypot(v.x - lastVel.x, v.y - lastVel.y, v.z - lastVel.z);
        if (dv > 3.2 && now - lastCrash > 400) {
          lastCrash = now;
          crashes++;
          sfx.carCrash([p.x, p.y, p.z], dv / 8);
          struck(pos(), quat(), lastVel, new THREE.Vector3(v.x, v.y, v.z));
        }
        lastVel.set(v.x, v.y, v.z);
        sendState();
      }
    },
    /** la videocamera è fuori (visuale V): il mio pupazzo si vede al suo posto (dal prossimo snapshot) */
    set showSelf(on: boolean) {
      showSelf = on;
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
      return Math.max(0, Math.min(1, ((driving ? rpm : remoteRpm) - IDLE) / (redline() - IDLE)));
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
