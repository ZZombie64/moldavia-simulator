import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { ANNEX_LOCK, L, VINTNERS, villaAway, type AnnexKind } from '@game/shared';
import { assetMesh } from '../assets';
import type { VillaInfo } from '../world/apartments/villa';
import type { Physics } from '../world/physics';

// Le rimesse delle villette nuove (shared/src/annexes.ts): il garage del funzionario, la cantina di terra del vignaiolo,
// l'officina del meccanico. I muri e l'arredo li fa world/apartments/villa.ts; qui c'è la porta, che si scassina e si apre
// per tutti, e il vignaiolo che dorme in cantina (una portinaia come le altre, game/porters.ts).

/** mezza larghezza e altezza della porta, da quale altezza pende (0: gira sui cardini) */
const DOOR: Record<Exclude<AnnexKind, 'cantiere'>, { w: number; h: number; top: number }> = {
  garage: { w: 1.25, h: 2.15, top: 2.15 },
  officina: { w: 1.25, h: 2.2, top: 2.2 },
  beci: { w: 0.62, h: 2.05, top: 0 },
};
const REACH = 1.8;
/** la cassaforte con la combinazione in mano: si gira la manopola e basta (secondi) [proposta] */
export const COMBO_TIME = 2.5;

interface Shed {
  id: string;
  apt: string;
  kind: Exclude<AnnexKind, 'cantiere'>;
  leaf: THREE.Object3D;
  /** quanto è aperta, da 0 a 1 */
  k: number;
  open: boolean;
  wall: RAPIER.Collider | null;
  door: THREE.Vector3;
  /** da che parte sta chi la scassina */
  out: THREE.Vector3;
}

export function createAnnexes(d: {
  scene: THREE.Scene;
  phys: Physics;
  villas: VillaInfo[];
  away(apt: string): boolean;
}) {
  const list = d.villas.flatMap((v): Shed[] => {
    const a = v.annex;
    if (!a || a.kind === 'cantiere') return [];
    const { w, h, top } = DOOR[a.kind];
    const root = new THREE.Group();
    // la porta sta a filo del dentro, il beci gira sul cardine a z 0,55
    root.position.copy(a.at(-0.06, top, top ? 0 : 0.55));
    root.rotation.y = a.turn;
    const leaf = new THREE.Group();
    leaf.add(assetMesh('anta-annesso', { variant: a.kind }).group);
    root.add(leaf);
    d.scene.add(root);
    const door = a.at(0, 1, 0);
    return [
      {
        id: a.id,
        apt: v.apt,
        kind: a.kind,
        leaf,
        k: 0,
        open: false,
        wall: d.phys.box(door.x, door.y - 1 + h / 2, door.z, 0.08, h / 2, w, [0, a.turn, 0]),
        door,
        out: a.at(1, 1, 0).sub(door),
      },
    ];
  });
  const pose = (s: Shed) => {
    if (s.kind === 'garage') s.leaf.rotation.z = -1.5 * s.k;
    else if (s.kind === 'officina') s.leaf.scale.y = 1 - 0.88 * s.k;
    else s.leaf.rotation.y = 1.5 * s.k;
  };
  const name = (k: AnnexKind) =>
    k === 'garage'
      ? L('il garage', 'the garage', 'el garaje')
      : k === 'beci'
        ? L('la porta della cantina', 'the cellar door', 'la puerta del sótano')
        : L('la saracinesca dell’officina', 'the workshop shutter', 'la persiana del taller');

  return {
    list,
    /** le porte già aperte (chi entra a notte iniziata) */
    apply(openDoors: string[]) {
      for (const s of list) {
        if (!openDoors.includes(s.id)) continue;
        this.onDoor(s.id);
        s.k = 1;
        pose(s);
      }
    },
    /** il server dice che è aperta: dov'è, per il rumore */
    onDoor(id: string) {
      const s = list.find((x) => x.id === id);
      if (!s) return null;
      s.open = true;
      if (s.wall) d.phys.world.removeCollider(s.wall, false);
      s.wall = null;
      return s.door;
    },
    /** la porta chiusa che ho davanti, da fuori */
    facing(feet: THREE.Vector3) {
      const s = list.find((x) => {
        const dx = feet.x - x.door.x,
          dz = feet.z - x.door.z;
        return (
          !x.open &&
          Math.hypot(dx, dz) < REACH &&
          Math.abs(feet.y + 1 - x.door.y) < 1.2 &&
          dx * x.out.x + dz * x.out.z > 0
        );
      });
      return s ? { id: s.id, kind: s.kind, away: d.away(s.apt) } : null;
    },
    prompt: (s: { kind: AnnexKind; away: boolean }) =>
      s.away
        ? L(
            'Stanotte la famiglia è via: è tutto sbarrato',
            'The family is away tonight: everything is boarded up',
            'Esta noche la familia está fuera: todo está atrancado',
          )
        : L(
            'TIENI E · scassina ',
            'HOLD E · pick the lock on ',
            'MANTÉN E · fuerza la cerradura de ',
          ) +
          name(s.kind) +
          (ANNEX_LOCK[s.kind] === 2
            ? L(' (serratura buona)', ' (good lock)', ' (cerradura buena)')
            : ''),
    update(dt: number) {
      for (const s of list) {
        if (!s.open || s.k === 1) continue;
        s.k = Math.min(1, s.k + dt * 1.6);
        pose(s);
      }
    },
    dispose() {
      for (const s of list) {
        s.leaf.parent!.removeFromParent();
        if (s.wall) d.phys.world.removeCollider(s.wall, false);
      }
    },
  };
}

/** il vignaiolo che dorme in cantina, nelle villette aperte stanotte: come lo vuole game/porters.ts */
export function vintners(villas: VillaInfo[], seed: number) {
  return villas.flatMap((v) => {
    const a = v.annex;
    const bi = a && VINTNERS[a.id];
    if (!a || !bi || villaAway(seed, v.apt)) return [];
    const seat = a.at(-3.3, 0.03, 1.05);
    const eye = a.at(-3.0, 1.23, 0.95);
    return [
      {
        bi,
        kind: 'operaio',
        within: (x: number, z: number) => a.inside({ x, z }),
        porter: {
          seat,
          yaw: Math.atan2(-(eye.z - seat.z), eye.x - seat.x),
          eye,
          phone: a.at(-2.5, 0.93, 0.9),
        },
      },
    ];
  });
}
