import * as THREE from 'three';
import { SECRET_KINDS, rollApartment, type SecretKind } from '@game/shared';
import { assetMesh } from '../assets';
import { SECRET_SIZE } from '../assets/catalog/casa/colpi';
import type { ApartmentInfo, AptPoint } from '../world/apartments/apartment';
import type { Physics } from '../world/physics';

// Casseforti, bauli, vetrine e tubi di rame: quali ci sono stanotte lo dice rollApartment, dove stanno
// la pianta (apartmentPlans.ts). Si aprono con l'attrezzo o l'abilità giusta (SECRETS in shared/gear.ts);
// il server tiene quelli aperti, e solo allora la roba dentro si vede e si prende (items/loot.ts).

const CLOSED: Record<SecretKind, [string, string]> = {
  cassaforte: ['chiusa', 'aperta'],
  baule: ['chiuso', 'aperto'],
  vetrina: ['chiusa', 'aperta'],
  tubi: ['interi', 'smontati'],
};
/** dove sta la roba dentro, nel sistema del mobile (davanti = +x): primo e secondo oggetto */
const INSIDE: Record<SecretKind, [number, number, number][]> = {
  cassaforte: [
    [0.06, 0.34, 0],
    [0.06, 0.1, 0.02],
  ],
  baule: [
    [0, 0.2, -0.2],
    [0, 0.2, 0.2],
  ],
  vetrina: [
    [0.02, 0.99, 0.02],
    [0.02, 0.52, 0],
  ],
  tubi: [
    [0.24, 0.02, -0.16],
    [0.3, 0.02, 0.2],
  ],
};
/** altezza a cui si guarda per aprirli */
const HANDLE: Record<SecretKind, number> = {
  cassaforte: 0.38,
  baule: 0.32,
  vetrina: 0.98,
  tubi: 0.5,
};

/** posizione nel mondo dell'oggetto n dentro un posto chiuso */
export function secretSpot(at: AptPoint, kind: SecretKind, n: number) {
  const [x, y, z] = INSIDE[kind][n % INSIDE[kind].length]!;
  return new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), at.yaw).add(at.pos);
}

export function createSecrets(
  scene: THREE.Scene,
  phys: Physics,
  apartments: ApartmentInfo[],
  lootSeed: number,
) {
  const list = apartments.flatMap((apt) =>
    rollApartment(lootSeed, apt.id).secrets.map((kind) => {
      const at = apt.secrets[kind];
      const make = (open: boolean) => {
        const g = assetMesh(kind, { variant: CLOSED[kind][open ? 1 : 0] }).group;
        g.position.copy(at.pos);
        g.rotation.y = at.yaw;
        scene.add(g);
        return g;
      };
      const [d, h, w] = SECRET_SIZE[kind];
      const collider = phys.box(at.pos.x, at.pos.y + h / 2, at.pos.z, d / 2, h / 2, w / 2, [
        0,
        at.yaw,
        0,
      ]);
      const point = new THREE.Vector3(d / 2, HANDLE[kind], 0)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), at.yaw)
        .add(at.pos);
      return { apt, kind, open: false, obj: make(false), collider, point, make };
    }),
  );
  return {
    /** quelli ancora chiusi */
    closed: () => list.filter((s) => !s.open),
    open(apt: string, kind: SecretKind) {
      const s = list.find((x) => x.apt.id === apt && x.kind === kind);
      if (!s || s.open) return;
      s.open = true;
      scene.remove(s.obj);
      s.obj = s.make(true);
      return s.point;
    },
    apply(opened: string[]) {
      for (const k of opened) {
        const i = k.lastIndexOf(':');
        const kind = k.slice(i + 1) as SecretKind;
        if (SECRET_KINDS.includes(kind)) this.open(k.slice(0, i), kind);
      }
    },
    /** per le prove */
    debug: () => list.map((s) => ({ apt: s.apt.id, kind: s.kind, open: s.open, point: s.point })),
    dispose() {
      for (const s of list) {
        scene.remove(s.obj);
        phys.world.removeCollider(s.collider, false);
      }
      list.length = 0;
    },
  };
}
