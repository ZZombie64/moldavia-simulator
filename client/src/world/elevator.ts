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
import { SPIRAL_Z } from './city/stairwell';
import { FLOOR_H } from './context';
import type { Physics } from './physics';

// L'ascensore del palazzo 19, nel vano in mezzo alla chiocciola (world/city/stairwell.ts). Dove va lo decide il
// server (shared/src/elevator.ts): qui lo si muove da quando arriva il messaggio, si aprono e chiudono le porte
// (quelle a battente del piano e il soffietto della cabina), e chi ci sta in piedi sale e scende con lui.
// Modelli: catalog/citta/palazzo19.ts.

/** mezzo lato della cabina, dentro */
const CAB = 0.39;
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

  const floors = Array.from({ length: ELEVATOR_FLOORS }, (_, k) => {
    const m = assetMesh('ascensore-porta');
    m.group.rotation.y = YAW;
    m.group.position.set(cx, k * FLOOR_H, cz);
    group.add(m.group);
    m.group.updateMatrixWorld(true);
    const call = m.group.localToWorld(m.anchors['tasto']!.clone());
    // la porta chiusa: una lastra nel varco della rete (aperta solo dove c'è la cabina, a porte aperte)
    const door = phys.box(cx, k * FLOOR_H + 1.0, cz + 0.5, 0.42, 1.0, 0.03);
    return { mesh: m, left: m.tags['anta-s'], right: m.tags['anta-d'], call, door, open: 0 };
  });

  // la cabina per la fisica: il pavimento, e il soffietto quando è chiuso
  const floorBox = phys.box(cx, -0.06, cz, CAB, 0.06, CAB);
  const front = phys.box(cx, 1.0, cz + CAB + 0.03, CAB, 1.0, 0.02);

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

  const now = () => performance.now() / 1000 - since;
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
    /** chi ha i piedi qui sta dentro la cabina */
    inside(feet: THREE.Vector3) {
      return (
        Math.abs(feet.x - cx) < CAB &&
        Math.abs(feet.z - cz) < CAB &&
        Math.abs(feet.y - level * FLOOR_H) < 0.6
      );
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
     * è chiuso l'ascensore non si vede */
    update(rider: { feet: THREE.Vector3; shift(dx: number, dy: number, dz: number): void } | null) {
      const open = city.isOpen(well.bi);
      group.visible = open;
      const a = at();
      const y0 = level * FLOOR_H;
      const wasIn = rider && open && this.inside(rider.feet);
      level = a.level;
      doors = a.doors;
      const y = level * FLOOR_H;
      // chi sta dentro sale e scende con la cabina: anche di un salto grande (una scheda in pausa, un messaggio
      // arrivato tardi), perché stava in piedi dove la cabina era al fotogramma prima
      if (wasIn && y !== y0 && !first) rider!.shift(0, y - y0, 0);
      first = false;
      // finito nel vano fuori dalla cabina (sopra o sotto): si torna sul pianerottolo di quel piano
      // (vicino alla quota della cabina no: è chi entra o esce dalla soglia)
      if (rider && open && Math.abs(rider.feet.y - y) > 0.8) {
        const f = rider.feet;
        if (
          Math.abs(f.x - cx) < 0.5 &&
          Math.abs(f.z - cz) < 0.5 &&
          f.y > -0.5 &&
          f.y < ELEVATOR_FLOORS * FLOOR_H
        ) {
          const k = THREE.MathUtils.clamp(Math.round(f.y / FLOOR_H), 0, ELEVATOR_FLOORS - 1);
          rider.shift(cx - f.x, k * FLOOR_H + 0.05 - f.y, cz + 1.1 - f.z);
        }
      }
      cab.group.position.y = y;
      floorBox.setTranslation({ x: cx, y: y - 0.06, z: cz });
      front.setTranslation({ x: cx, y: y + 1.0, z: cz + CAB + 0.03 });
      front.setEnabled(open && doors < 0.5);
      if (bellows) bellows.scale.z = 1 - 0.82 * doors;
      // le porte del piano: si apre solo quella dove la cabina è ferma
      const here = a.moving ? -1 : Math.round(level);
      floors.forEach((f, k) => {
        f.open = k === here ? doors : 0;
        if (f.left) f.left.rotation.y = -1.5 * f.open;
        if (f.right) f.right.rotation.y = 1.5 * f.open;
        f.door.setEnabled(open && f.open < 0.6);
      });
      // il controller di chi gioca cerca gli urti nell'indice della fisica, che si aggiorna al passo: qui subito,
      // sennò vede il pavimento della cabina dov'era prima e ci casca dentro
      phys.world.updateSceneQueries();
      if (!open) return;
      // i rumori: le porte che sbattono all'inizio e alla fine, il motore che ronza durante il viaggio
      v.set(cx, y + 1.2, cz);
      const pos = v.toArray() as [number, number, number];
      if ((lastDoors > 0.99 && doors < 0.99) || (lastDoors < 0.01 && doors > 0.01)) {
        sfx.liftDoor(pos);
      }
      if (a.moving && !wasMoving) {
        sfx.winch(pos, Math.abs(state.to - state.from) * ELEVATOR_PER_FLOOR);
      }
      wasMoving = a.moving;
      lastDoors = doors;
    },
    dispose() {
      scene.remove(group);
      const all: RAPIER.Collider[] = [floorBox, front, ...floors.map((f) => f.door)];
      for (const c of all) phys.world.removeCollider(c, false);
    },
  };
}
