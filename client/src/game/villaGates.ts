import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { L, villaKind } from '@game/shared';
import { assetMesh } from '../assets';
import type { VillaInfo } from '../world/apartments/villa';
import type { Physics } from '../world/physics';

// Il cancello delle villette (docs/design.md, «Le villette», colpo 3): nel buco dello steccato davanti alla casa
// (world/city/courtyards.ts lascia quattro metri a x = 8) il cancello carraio di fred, chiuso con la catena e il
// lucchetto. Lo taglia chi ha le pinze o lo Scassinatore (tenendo E); da lì resta aperto per tutti fino alla notte
// dopo (room.gate), e la macchina entra in cortile fino al capanno. La notte della festa il cancello è spalancato.
// La milizia lo scavalca: per i suoi agenti il cancello non c'è (militia.ts, passable).

/** quanto ci vuole a tagliare il lucchetto, con l'attrezzo o col mestiere (con tutti e due, di più non si va) [proposta] */
export const GATE_TIME = { pinze: 2.5, scassinatore: 4 };
export const GATE_NOISE = 1.5;
/** il cancello è largo 3,2 (z ±1,6), alto due metri; si lavora fin da qui al lucchetto */
const HALF_W = 1.6,
  HALF_H = 1,
  REACH = 1.3;
/** dove sta il cancello, nelle coordinate della casa: nel buco dello steccato davanti */
const AT_X = 8;

interface Gate {
  apt: string;
  closed: THREE.Object3D;
  open: THREE.Object3D;
  wall: RAPIER.Collider;
  lock: THREE.Vector3;
  isOpen: boolean;
  /** ci sta passando chi abita lì: aperto un momento */
  ajar: boolean;
}

export interface GateDeps {
  scene: THREE.Scene;
  villas: VillaInfo[];
  phys: Physics;
  heightAt(x: number, z: number): number;
}

export function createVillaGates(d: GateDeps) {
  const list: Gate[] = [];
  for (const v of d.villas) {
    const at = v.world(AT_X, 0);
    at.y = d.heightAt(at.x, at.z);
    const mesh = (variant: string) => {
      // il funzionario ha il cancello di ferro coi pilastri del muro (stesse misure, stesso lucchetto)
      const iron = villaKind(v.apt).type === 'funzionario';
      const m = assetMesh(iron ? 'cancello-ferro' : 'cancello-villetta', { variant });
      m.group.position.copy(at);
      m.group.rotation.y = v.turn;
      d.scene.add(m.group);
      m.group.updateMatrixWorld(true);
      return m;
    };
    const shut = mesh('chiuso');
    const wide = mesh('aperto');
    const lock = shut.anchors.lucchetto
      ? shut.anchors.lucchetto.clone().applyMatrix4(shut.group.matrixWorld)
      : at.clone().setY(at.y + 1);
    list.push({
      apt: v.apt,
      closed: shut.group,
      open: wide.group,
      wall: d.phys.box(at.x, at.y + HALF_H, at.z, 0.08, HALF_H, HALF_W, [0, v.turn, 0]),
      lock,
      isOpen: false,
      ajar: false,
    });
  }
  const show = (g: Gate) => {
    const open = g.isOpen || g.ajar;
    g.closed.visible = !open;
    g.open.visible = open;
    g.wall.setEnabled(!open);
  };
  for (const g of list) show(g);
  const handles = new Set(list.map((g) => g.wall.handle));
  /** il cancello chiuso col lucchetto a portata di mano */
  const facing = (p: THREE.Vector3) =>
    list.find(
      (g) =>
        !g.isOpen &&
        Math.hypot(p.x - g.lock.x, p.z - g.lock.z) < REACH &&
        Math.abs(p.y + 1 - g.lock.y) < 1.2,
    ) ?? null;

  return {
    list,
    /** dal mondo del server: i cancelli aperti, e quello della festa che è spalancato */
    sync(opened: readonly string[] | undefined, party: string | null) {
      for (const g of list) {
        const now = g.apt === party || !!opened?.includes(g.apt);
        if (now === g.isOpen) continue;
        g.isOpen = now;
        show(g);
      }
    },
    /** chi rientra ha la chiave: finché passa è aperto, poi lo richiude */
    ajar(apts: readonly string[]) {
      for (const g of list) {
        const now = apts.includes(g.apt);
        if (now === g.ajar) continue;
        g.ajar = now;
        show(g);
      }
    },
    /** l'appartamento (la villetta) del cancello chiuso che ho davanti, o null */
    facing(p: THREE.Vector3) {
      return facing(p)?.apt ?? null;
    },
    /** dove fa rumore il lucchetto tagliato */
    lockOf(apt: string) {
      return list.find((g) => g.apt === apt)?.lock ?? null;
    },
    /** per la milizia: il cancello non la ferma */
    passable(handle: number) {
      return handles.has(handle);
    },
    prompt(p: THREE.Vector3, can: boolean) {
      if (!facing(p)) return '';
      return can
        ? L(
            'TIENI E · taglia il lucchetto del cancello',
            'HOLD E · cut the padlock on the gate',
            'MANTÉN E · corta el candado de la verja',
          )
        : L(
            'Il cancello è chiuso col lucchetto: servono le pinze, o lo Scassinatore',
            'The gate is padlocked: you need pliers, or the Lockpicker',
            'La verja tiene candado: hacen falta los alicates, o el Cerrajero',
          );
    },
    dispose() {
      for (const g of list) {
        d.scene.remove(g.closed, g.open);
        d.phys.world.removeCollider(g.wall, false);
      }
    },
  };
}
