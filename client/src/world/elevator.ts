import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import {
  ELEVATOR_FLOORS,
  ELEVATOR_PER_FLOOR,
  elevatorAt,
  elevatorDuration,
  type ElevatorState,
} from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import type { City } from './city/city';
import type { PointLight } from '../render/lights';
import { LIFT_DOOR, SPIRAL_IN, SPIRAL_Z } from './city/stairwell';
import { FLOOR_H } from './context';
import type { Physics } from './physics';
import type { Grab } from '../items/grab';

// L'ascensore del palazzo 19, nel vano in mezzo alla chiocciola (world/city/stairwell.ts). Dove va lo decide il
// server (shared/src/elevator.ts): qui lo si muove da quando arriva il messaggio, si aprono e chiudono le porte
// (quella a libro del piano e il soffietto della cabina), e chi ci sta in piedi sale e scende con lui. La cabina per la
// fisica è una scatola intera: pavimento, soffitto, tre pareti, i due stipiti e il soffietto quando è chiuso.
// Modelli: catalog/citta/palazzo19.ts.

/** mezzo lato della cabina e altezza, dentro (blender/ascensore/ascensore.py: misure vere, niente stiramento) */
const CAB = 0.6;
const CAB_H = 2.15;
/** metà spessore delle pareti per la fisica */
const WALL = 0.05;
/** il soffietto, dal centro della cabina, e quanto resta largo quando è aperto */
const BELLOWS_Z = 0.55;
const BELLOWS_OPEN = 0.1;
/** quanto è largo un pannello della porta del piano (due per parte), e quanto si scansano ripiegati */
const LEAF = LIFT_DOOR.half / 2;
const LEAF_GAP = 0.045;
/** chi è sulla soglia mentre si chiude va dentro o fuori fin qui, e a che velocità (m/s): non resta incastrato */
const KEEP_IN = BELLOWS_Z - 0.36;
const KEEP_OUT = LIFT_DOOR.z + 0.36;
const KEEP_SPEED = 1.4;
/** dove finiscono i cavi, in cima al vano */
const TOP = ELEVATOR_FLOORS * FLOOR_H - 0.1;
/** roba (o persone) che il vano tiene fuori: oltre questa distanza dal centro si è sul pianerottolo o in scala */
const SHAFT = SPIRAL_IN - 0.08;
/** i modelli guardano +x; nel palazzo il pianerottolo è verso +z */
const YAW = -Math.PI / 2;

export type Elevator = ReturnType<typeof createElevator>;

export function createElevator(scene: THREE.Scene, phys: Physics, city: City) {
  const well = city.stairwells.find((s) => s.spiral);
  if (!well) return null;
  const cx = well.x;
  const cz = well.z + SPIRAL_Z;
  const group = new THREE.Group();
  scene.add(group);

  const cab = assetMesh('ascensore-cabina');
  cab.group.rotation.y = YAW;
  cab.group.position.set(cx, 0, cz);
  group.add(cab.group);
  const bellows = cab.tags['soffietto'];
  const cables = cab.tags['cavi'];
  const cablesY = cables?.position.y ?? 0;
  const weight = assetMesh('ascensore-contrappeso');
  weight.group.rotation.y = YAW;
  weight.group.position.set(cx, 0, cz);
  group.add(weight.group);
  const weightCables = weight.tags['cavi'];
  const weightCablesY = weightCables?.position.y ?? 0;

  const floors = Array.from({ length: ELEVATOR_FLOORS }, (_, k) => {
    const m = assetMesh('ascensore-porta');
    m.group.rotation.y = YAW;
    m.group.position.set(cx, k * FLOOR_H, cz);
    group.add(m.group);
    m.group.updateMatrixWorld(true);
    const call = m.group.localToWorld(m.anchors['tasto']!.clone());
    // la porta chiusa: una lastra nel varco della gabbia (aperta solo dove c'è la cabina, a porte aperte)
    const door = phys.box(cx, k * FLOOR_H + 1.03, cz + LIFT_DOOR.z, LIFT_DOOR.half, 1.03, 0.03);
    // le ante a libro: per parte il pannello sul cardine e quello che gli si ripiega contro
    const leaves = ([1, -1] as const).map((s) => {
      const side = s > 0 ? 's' : 'd';
      return { s, hung: m.tags[`anta-${side}1`], fold: m.tags[`anta-${side}2`] };
    });
    return { leaves, spy: m.tags['spia'], coming: m.tags['arrivo'], call, door, open: 0 };
  });

  // la cabina per la fisica: [x, y, z dal centro del pavimento, mezze misure]. Le pareti sono più spesse di quelle
  // che si vedono, verso fuori: con un fotogramma lungo non si passa
  const shell = (
    [
      [0, -0.06, 0, CAB + 0.04, 0.06, CAB + 0.04],
      [0, CAB_H + WALL, 0, CAB + 0.04, WALL, CAB + 0.04],
      [0, CAB_H / 2, -CAB - WALL, CAB, CAB_H / 2, WALL],
      [-CAB - WALL, CAB_H / 2, 0, WALL, CAB_H / 2, CAB],
      [CAB + WALL, CAB_H / 2, 0, WALL, CAB_H / 2, CAB],
      [-(CAB + LIFT_DOOR.half) / 2, CAB_H / 2, CAB, (CAB - LIFT_DOOR.half) / 2, CAB_H / 2, 0.02],
      [(CAB + LIFT_DOOR.half) / 2, CAB_H / 2, CAB, (CAB - LIFT_DOOR.half) / 2, CAB_H / 2, 0.02],
      [0, (2 + CAB_H) / 2, CAB, LIFT_DOOR.half, (CAB_H - 2) / 2, 0.02],
    ] as const
  ).map(([x, y, z, hx, hy, hz]) => ({
    x,
    y,
    z,
    box: phys.box(cx + x, y, cz + z, hx, hy, hz),
  }));
  const front = phys.box(cx, 1.0, cz + BELLOWS_Z, LIFT_DOOR.half, 1.0, 0.02);
  const lamp: PointLight = {
    pos: new THREE.Vector3(cx, 0, cz),
    col: new THREE.Vector3(),
    range: 3.2,
  };
  const lamps = [lamp];

  /** il viaggio di adesso e quando è cominciato (secondi del nostro orologio) */
  let state: ElevatorState = { from: 0, to: 0, t: 999 };
  let since = performance.now() / 1000 - state.t;
  let level = 0;
  let doors = 1;
  let wasMoving = false;
  let lastDoors = 1;
  /** il primo aggiornamento mette la cabina dove sta davvero: lì non si porta nessuno */
  let first = true;
  const v = new THREE.Vector3();
  /** in cabina, guardando solo la pianta */
  const inFootprint = (x: number, z: number) => Math.abs(x - cx) < CAB && Math.abs(z - cz) < CAB;

  const now = () => performance.now() / 1000 - since;
  let last = performance.now();
  const show = (o: THREE.Object3D | undefined, on: boolean) => {
    if (o) o.visible = on;
  };
  const at = () => elevatorAt(state, now());

  return {
    /** il numero interno del palazzo (si vede solo se stanotte è aperto) */
    bi: well.bi,
    /** il server ha fatto partire l'ascensore (o è appena arrivato chi gioca): at = quando è arrivato il messaggio */
    set(s: ElevatorState, at = performance.now() / 1000) {
      state = s;
      since = at - s.t;
    },
    /** fermo, a porte aperte o che si stanno aprendo: si può chiamare o mandare */
    get idle() {
      return now() >= elevatorDuration(state.from, state.to);
    },
    get level() {
      return level;
    },
    /** la plafoniera della cabina */
    get lights() {
      return group.visible ? lamps : [];
    },
    /** chi ha i piedi qui sta dentro la cabina */
    inside(feet: THREE.Vector3) {
      return inFootprint(feet.x, feet.z) && Math.abs(feet.y - level * FLOOR_H) < 0.6;
    },
    /**
     * Dove finisce davvero la roba posata qui: in cabina resta fra le pareti (e in viaggio sul pavimento del piano
     * d'arrivo, come quella che il server ha già spostato: carry la disegna in cabina); nel vano, no: sul pianerottolo
     */
    place([x, y, z]: [number, number, number]): [number, number, number] {
      const [dx, dz] = [x - cx, z - cz];
      const doorway = Math.abs(dx) < LIFT_DOOR.half && dz > 0 && dz < LIFT_DOOR.z + 0.15;
      const base = level * FLOOR_H;
      if (!city.isOpen(well.bi) || (Math.hypot(dx, dz) > SPIRAL_IN && !doorway)) return [x, y, z];
      if (y < -0.5 || y > ELEVATOR_FLOORS * FLOOR_H) return [x, y, z];
      if (y > base - 0.3 && y < base + CAB_H && dz < CAB) {
        const m = CAB - 0.18;
        const [kx, kz] = [THREE.MathUtils.clamp(dx, -m, m), THREE.MathUtils.clamp(dz, -m, m)];
        return [cx + kx, y - base + state.to * FLOOR_H, cz + kz];
      }
      const k = THREE.MathUtils.clamp(Math.round(y / FLOOR_H), 0, ELEVATOR_FLOORS - 1);
      return [cx, k * FLOOR_H + 0.02, cz + SPIRAL_IN + 0.5];
    },
    /** la roba posata in cabina adesso (si manda al server quando la si chiama: parte con lei) */
    cargo(grounded: Iterable<{ id: string; pos: [number, number, number] }>) {
      if (!this.idle) return [];
      const y = Math.round(level) * FLOOR_H;
      return [...grounded]
        .filter((g) => inFootprint(g.pos[0], g.pos[2]) && Math.abs(g.pos[1] - y) < 1.2)
        .map((g) => g.id);
    },
    /**
     * Disegna in cabina la roba che viaggia: il server l'ha già messa al piano d'arrivo, qui la si vede scendere
     * o salire con la cabina finché arriva (stessi tempi per tutti).
     */
    carry(grounded: Iterable<{ obj: THREE.Object3D; pos: [number, number, number] }>) {
      const off = (level - state.to) * FLOOR_H;
      for (const g of grounded) {
        if (!inFootprint(g.pos[0], g.pos[2])) continue;
        if (Math.abs(g.pos[1] - state.to * FLOOR_H) > 1.2) continue;
        g.obj.position.y = g.pos[1] + off;
      }
    },
    /** i tasti della pulsantiera (in cabina) e di chiamata (sui pianerottoli), dove stanno adesso */
    buttons() {
      cab.group.updateMatrixWorld(true);
      const panel = Array.from({ length: ELEVATOR_FLOORS }, (_, n) => ({
        floor: n,
        point: cab.group.localToWorld(cab.anchors[`tasto${n}`]!.clone()),
        inCab: true,
      }));
      const calls = floors.map((f, k) => ({ floor: k, point: f.call, inCab: false }));
      return [...panel, ...calls];
    },
    /** a ogni fotogramma; rider: chi gioca qui, che sale con la cabina se ci sta dentro. Se il palazzo stanotte
     * è chiuso l'ascensore non si vede. heavy: la roba pesante che trascina o ha appena mollato */
    update(
      rider: { feet: THREE.Vector3; shift(dx: number, dy: number, dz: number): void } | null,
      heavy: Grab,
    ) {
      const open = city.isOpen(well.bi);
      group.visible = open;
      const a = at();
      const closing = a.doors < doors;
      const dt = Math.min(0.1, (performance.now() - last) / 1000);
      last = performance.now();
      const y0 = level * FLOOR_H;
      const wasIn = rider && open && this.inside(rider.feet);
      level = a.level;
      doors = a.doors;
      const y = level * FLOOR_H;
      // chi sta dentro sale e scende con la cabina: anche di un salto grande (una scheda in pausa, un messaggio
      // arrivato tardi), perché stava in piedi dove la cabina era al fotogramma prima
      if (wasIn && y !== y0 && !first) rider!.shift(0, y - y0, 0);
      if (open && a.moving && !first) {
        const aboard = (p: THREE.Vector3) =>
          inFootprint(p.x, p.z) && p.y > y0 - 0.3 && p.y < y0 + CAB_H;
        heavy.ride(aboard, y - y0);
        // chi parte col peso rimasto di là dalla porta se lo ritrova in cabina
        const h = wasIn && heavy.heldPos;
        if (h && !(inFootprint(h.x, h.z) && h.y > y - 0.3 && h.y < y + CAB_H))
          heavy.carryTo(v.set(cx, y + 0.9, cz));
      }
      first = false;
      // finito nel vano fuori dalla cabina (sopra o sotto): si torna sul pianerottolo di quel piano
      // (vicino alla quota della cabina no: è chi entra o esce dalla soglia)
      if (rider && open && Math.abs(rider.feet.y - y) > 0.8) {
        const f = rider.feet;
        if (
          Math.hypot(f.x - cx, f.z - cz) < SHAFT &&
          f.y > -0.5 &&
          f.y < ELEVATOR_FLOORS * FLOOR_H
        ) {
          const k = THREE.MathUtils.clamp(Math.round(f.y / FLOOR_H), 0, ELEVATOR_FLOORS - 1);
          rider.shift(cx - f.x, k * FLOOR_H + 0.05 - f.y, cz + SPIRAL_IN + 0.5 - f.z);
        }
      }
      // sulla soglia mentre si chiude: la porta accompagna dentro o fuori, dalla parte più vicina
      if (rider && open && (closing || doors < 0.5) && Math.abs(rider.feet.y - y) < 0.8) {
        const [dx, dz] = [rider.feet.x - cx, rider.feet.z - cz];
        if (Math.abs(dx) < LIFT_DOOR.half + 0.1 && dz > KEEP_IN && dz < KEEP_OUT) {
          const out = dz > (KEEP_IN + KEEP_OUT) / 2;
          const left = (out ? KEEP_OUT : KEEP_IN) - dz;
          const far = a.moving ? Math.abs(left) : KEEP_SPEED * dt;
          rider.shift(0, 0, THREE.MathUtils.clamp(left, -far, far));
        }
      }
      cab.group.position.y = y;
      for (const p of shell) p.box.setTranslation({ x: cx + p.x, y: y + p.y, z: cz + p.z });
      front.setTranslation({ x: cx, y: y + 1.0, z: cz + BELLOWS_Z });
      front.setEnabled(open && doors < 0.5);
      if (bellows) bellows.scale.z = 1 - (1 - BELLOWS_OPEN) * doors;
      // il contrappeso va al contrario, e i cavi arrivano sempre in cima
      const wy = (ELEVATOR_FLOORS - 1 - level) * FLOOR_H + 0.3;
      weight.group.position.y = wy;
      if (cables) cables.scale.y = TOP - y - cablesY;
      if (weightCables) weightCables.scale.y = TOP - wy - weightCablesY;
      // accesi: il tasto dove si va, il piano dove si è, le spie sui pianerottoli
      const busy = !this.idle;
      for (let k = 0; k < ELEVATOR_FLOORS; k++) {
        show(cab.tags[`acceso${k}`], busy && k === state.to);
        show(cab.tags[`piano${k}`], k === Math.round(level));
        show(floors[k]!.spy, busy);
        show(floors[k]!.coming, busy && k === state.to);
      }
      // la plafoniera: cala quando il motore attacca e trema un po' in viaggio (dall'orologio del viaggio)
      const t = now();
      const flicker = a.moving ? 0.86 + 0.14 * Math.sin(t * 23) * Math.sin(t * 7.3) : 1;
      lamp.pos.set(cx, y + CAB_H - 0.25, cz);
      lamp.col.set(1.0, 0.8, 0.5).multiplyScalar(1.1 * flicker);
      // le porte del piano: si apre solo quella dove la cabina è ferma
      const here = a.moving ? -1 : Math.round(level);
      floors.forEach((f, k) => {
        f.open = k === here ? doors : 0;
        const fold = 1.54 * f.open;
        for (const { s, hung, fold: inner } of f.leaves) {
          if (!hung || !inner) continue;
          hung.rotation.y = s * fold;
          inner.rotation.y = -s * fold;
          inner.position.x = LIFT_DOOR.z - LEAF * Math.sin(fold);
          inner.position.z = s * (LIFT_DOOR.half - LEAF * Math.cos(fold) - LEAF_GAP * f.open);
        }
        f.door.setEnabled(open && f.open < 0.6);
      });
      // il controller di chi gioca cerca gli urti nell'indice della fisica, che si aggiorna al passo: qui subito,
      // sennò vede il pavimento della cabina dov'era prima e ci casca dentro. Da Rapier 0.18 l'indice non si
      // aggiorna più a mano: si aggiornano le posizioni, e la cabina è rimasta attaccata al giocatore nella prova
      // (17 dicembre, su e giù, scarto massimo 2 cm)
      phys.world.propagateModifiedBodyPositionsToColliders();
      if (!open) return;
      // i rumori: le porte che sbattono all'inizio e alla fine, il motore che ronza durante il viaggio
      v.set(cx, y + 1.2, cz);
      const pos = v.toArray() as [number, number, number];
      if ((lastDoors > 0.99 && doors < 0.99) || (lastDoors < 0.01 && doors > 0.01)) {
        sfx.liftDoor(pos);
      }
      if (!a.moving && wasMoving) sfx.ding(pos);
      if (a.moving && !wasMoving) {
        sfx.winch(pos, Math.abs(state.to - state.from) * ELEVATOR_PER_FLOOR);
      }
      wasMoving = a.moving;
      lastDoors = doors;
    },
    dispose() {
      scene.remove(group);
      const all: RAPIER.Collider[] = [
        front,
        ...shell.map((p) => p.box),
        ...floors.map((f) => f.door),
      ];
      for (const c of all) phys.world.removeCollider(c, false);
    },
  };
}
