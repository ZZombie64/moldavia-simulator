import * as THREE from 'three';
import {
  L,
  PLACES,
  PLACE_IDS,
  atPlaceDoor,
  placeDoors,
  atPlaceSafe,
  mulberry32,
  placeLocal,
  placeWorld,
  type PlaceId,
} from '@game/shared';
import { assetMesh } from '../assets';
import { createIdler, type Talk } from './acting';
import { STALLS } from '../assets/catalog/navi/citta';
import type { Kind } from '../assets/catalog/persone/persone';
import type { Physics } from '../world/physics';

// Municipio, chiesa e mercato di Navi vivi (shared/src/places.ts): le porte (di giorno aperte, di notte chiuse finché
// non le si scassina), la cassaforte del sindaco, i banchi del mercato (la merce di giorno, i teloni di notte) e la
// gente che c'è di giorno. I custodi di notte li fa game/porters.ts, come la portinaia.

/** chi c'è di giorno: chi è, dove (coordinate del modello), verso dove guarda, il sedile se è seduto */
const DAY: Partial<Record<PlaceId, [Kind, number, number, [number, number], number?][]>> = {
  municipio: [
    ['nonno', -4.7, 0, [1, 0], 0.45],
    ['donna', -2.75, 7.1, [1, 0], 0.45],
    ['donna', 0.3, 9.7, [1, 0]],
    // la fila all'anagrafe
    ['nonna', 2.1, 9.7, [-1, 0]],
    ['uomo', 2.9, 9.5, [-1, 0.1]],
    ['fazzoletto', 3.8, 9.7, [-1, -0.2]],
    ['uomo', -5.2, 14.3, [1, 0], 0.45],
    ['studente', 1.6, -4.45, [0, 1], 0.45],
  ],
  chiesa: [
    ['prete', -2.3, 0.3, [1, 0]],
    ['fazzoletto', 4.38, -2.9, [-1, 0]],
    ['nonna', 0.2, 0.7, [-1, -0.2]],
    ['fazzoletto', 0.5, -1.3, [-1, 0.1]],
    ['nonno', 1.9, 1.7, [-1, 0]],
  ],
  mercato: [
    // dietro i banchi, a −x, e chi compra davanti
    ['fazzoletto', -1.15, -8.4, [1, 0]],
    ['nonna', -1.15, -2.3, [1, 0]],
    ['uomo', -1.15, 2.6, [1, 0]],
    ['fazzoletto', 4.05, -8.6, [1, 0]],
    ['operaio', 4.05, -2.1, [1, 0]],
    ['nonna', 4.05, 2.4, [1, 0]],
    ['donna', 4.05, 8.6, [1, 0]],
    ['donna', 6.5, -2.4, [-1, 0]],
    ['nonno', 6.6, 2.2, [-1, 0.2]],
    ['nonna', 1.3, -8.2, [-1, 0]],
    ['tuta', 1.4, 2.9, [-1, -0.1]],
    ['uomo', -6.9, 9, [0, 1], 0.45],
  ],
};
const GOODS = ['uva', 'formaggi', 'pomodori', 'calze', 'peperoni', 'angurie', 'formaggi', 'uva'];
/** da più lontano di così gente e banchi non si disegnano */
const FAR = 90;
const LEAF: Record<PlaceId, string> = {
  municipio: 'municipio',
  chiesa: 'chiesa',
  mercato: 'baracca',
  rimorchiatore: 'bordo',
  chiatta: 'bordo',
  battello: 'corridoio',
  pontone: 'bordo',
  crociera: 'corridoio',
  torre: 'torre',
};
/** porte a un'anta sola */
const SINGLE: PlaceId[] = ['mercato', 'chiatta', 'pontone', 'torre'];

export interface PlacesDeps {
  scene: THREE.Scene;
  phys: Physics;
  isDay: boolean;
  heightAt(x: number, z: number): number;
}

export function createPlaces(d: PlacesDeps) {
  const list = PLACE_IDS.map((id) => {
    const p = PLACES[id];
    const y0 = p.y ?? d.heightAt(p.x, p.z);
    /** il numero da cui vengono le facce e le chiacchiere */
    const own = p.keeper?.bi ?? 0;
    const free = d.isDay && !p.door?.shut;
    const root = new THREE.Group();
    root.position.set(p.x, y0, p.z);
    root.rotation.y = p.yaw;
    d.scene.add(root);
    /** gente e banchi: da lontano spariscono */
    const crowd = new THREE.Group();
    root.add(crowd);
    // le ante: dal cardine in là, si aprono verso dentro
    const leaves = placeDoors(id).flatMap(({ at, w, out }) => {
      const face = Math.atan2(-out[1], out[0]);
      return (SINGLE.includes(id) ? [1] : [1, -1]).map((s) => {
        const hinge = new THREE.Group();
        const side = new THREE.Vector3(0, 0, (-s * w) / 2).applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          face,
        );
        hinge.position.set(at[0] + side.x, p.floor, at[1] + side.z);
        const leaf = new THREE.Group();
        const mesh = assetMesh('anta-navi', { variant: LEAF[id] }).group;
        // l'altra anta è lo specchio della prima
        mesh.scale.z = s;
        leaf.add(mesh);
        hinge.rotation.y = face;
        hinge.add(leaf);
        root.add(hinge);
        leaf.rotation.y = free ? -s * 1.5 : 0;
        return { leaf, s };
      });
    });
    const solid = free
      ? []
      : placeDoors(id).map(({ at, w, out }) => {
          const [wx, wz] = placeWorld(id, at[0] - out[0] * 0.05, at[1] - out[1] * 0.05);
          const face = Math.atan2(-out[1], out[0]);
          // a bordo e nella torre i soffitti sono bassi
          const h = p.door!.shut ? 1 : 1.3;
          return d.phys.box(wx, y0 + p.floor + h, wz, 0.06, h, w / 2, [0, p.yaw + face, 0]);
        });
    // la cassaforte
    let safe: { obj: THREE.Object3D; open: boolean } | null = null;
    if (p.safe) {
      const obj = assetMesh('cassaforte', { variant: 'chiusa' }).group;
      obj.position.set(...p.safe.at);
      obj.rotation.y = p.safe.yaw;
      root.add(obj);
      safe = { obj, open: false };
    }
    const talks: Talk[] = [];
    const people: { m: THREE.Group; talk: Talk; idle: ReturnType<typeof createIdler> }[] = [];
    if (d.isDay)
      DAY[id]?.forEach(([kind, x, z, [dx, dz], seat], i) => {
        const rnd = mulberry32(0x51a + i * 77 + own);
        const rig = assetMesh('persona', { variant: kind, rnd, n: seat ?? -1 });
        const m = rig.group;
        m.position.set(x, p.floor, z);
        // le persone guardano −z
        m.rotation.y = Math.atan2(-dx, -dz);
        crowd.add(m);
        // chi è vicino chiacchiera: la fila, chi compra e chi vende
        let talk = talks.find((k) =>
          k.members.some((o) => o.position.distanceTo(m.position) < 2.7),
        );
        if (!talk) talks.push((talk = { members: [], seed: own * 3.7 + i }));
        talk.members.push(m);
        people.push({ m, talk, idle: createIdler(rig.tags) });
      });
    if (id === 'mercato')
      STALLS.forEach(([x, z], i) => {
        const variant = d.isDay ? GOODS[i % GOODS.length]! : 'chiuso';
        const m = assetMesh('banco-piata', { variant, rnd: mulberry32(0xba2c + i) }).group;
        m.position.set(x, p.floor, z);
        crowd.add(m);
      });
    return { id, p, y0, root, crowd, people, leaves, solid, safe, open: free || !p.door };
  });
  type Item = (typeof list)[number];
  const get = (id: string): Item | undefined => list.find((x) => x.id === id);
  const point = (x: Item, lx: number, y: number, lz: number) => {
    const [wx, wz] = placeWorld(x.id, lx, lz);
    return new THREE.Vector3(wx, x.y0 + y, wz);
  };
  const near = (x: Item, y: number) => Math.abs(y - x.y0 - x.p.floor) < 1.5;

  return {
    /** le porte e le casse già aperte (chi entra a notte iniziata) */
    apply(openDoors: string[], opened: string[]) {
      for (const x of list) {
        if (openDoors.includes(x.id)) this.onDoor(x.id);
        if (opened.includes(`${x.id}:cassaforte`)) this.onSafe(x.id);
      }
    },
    /** il server dice che la porta è aperta: dov'è, per il rumore */
    onDoor(id: string) {
      const x = get(id);
      if (!x) return null;
      x.open = true;
      for (const c of x.solid.splice(0)) d.phys.world.removeCollider(c, false);
      const [ax, az] = x.p.door?.at ?? [0, 0];
      return point(x, ax, x.p.floor + 1, az);
    },
    onSafe(id: string) {
      const x = get(id);
      if (!x?.safe || x.safe.open) return null;
      x.safe.open = true;
      const obj = assetMesh('cassaforte', { variant: 'aperta' }).group;
      obj.position.copy(x.safe.obj.position);
      obj.rotation.copy(x.safe.obj.rotation);
      x.safe.obj.removeFromParent();
      x.safe.obj = obj;
      x.root.add(obj);
      const [ax, ay, az] = x.p.safe!.at;
      return point(x, ax, ay + 0.4, az);
    },
    /** la porta chiusa che ho davanti, da scassinare */
    doorFacing: (feet: THREE.Vector3): PlaceId | null =>
      list.find((x) => !x.open && near(x, feet.y) && atPlaceDoor(x.id, feet.x, feet.z, 1.9))?.id ??
      null,
    /** la cassaforte chiusa qui davanti */
    safeFacing: (feet: THREE.Vector3): PlaceId | null =>
      list.find(
        (x) => x.safe && !x.safe.open && near(x, feet.y) && atPlaceSafe(x.id, feet.x, feet.z, 1.7),
      )?.id ?? null,
    /** la porta, detta a parole */
    doorName: (id: PlaceId) =>
      ({
        municipio: L('la porta del municipio', 'the town hall door', 'la puerta del ayuntamiento'),
        chiesa: L('la porta della chiesa', 'the church door', 'la puerta de la iglesia'),
        mercato: L('la baracca della cassa', 'the cash shack', 'la caseta de la caja'),
        rimorchiatore: '',
        chiatta: L('la casetta del marinaio', 'the sailor’s cabin', 'la caseta del marinero'),
        battello: L('il salone del battello', 'the ferry saloon', 'el salón del barco'),
        pontone: L(
          'la baracca dei pescatori',
          'the fishermen’s shack',
          'la caseta de los pescadores',
        ),
        crociera: L(
          'il corridoio delle cabine',
          'the cabin corridor',
          'el pasillo de los camarotes',
        ),
        torre: L('l’ufficio del capitano', 'the harbour master’s office', 'la oficina del capitán'),
      })[id],
    /** la cassaforte, detta a parole */
    safeName: (id: PlaceId) =>
      id === 'torre'
        ? L('la cassaforte del capitano', 'the harbour master’s safe', 'la caja fuerte del capitán')
        : id === 'crociera'
          ? L('la cassaforte di bordo', 'the ship’s safe', 'la caja fuerte de a bordo')
          : L('la cassaforte del sindaco', 'the mayor’s safe', 'la caja fuerte del alcalde'),
    /** la campana del campanile */
    bell: () => point(get('chiesa')!, 6.7, 9.8, 0),
    update(dt: number, t: number, eye: THREE.Vector3) {
      for (const x of list) {
        for (const { leaf, s } of x.leaves)
          leaf.rotation.y += ((x.open ? -s * 1.5 : 0) - leaf.rotation.y) * Math.min(1, dt * 3);
        x.crowd.visible = Math.hypot(eye.x - x.p.x, eye.z - x.p.z) < FAR;
        if (!x.crowd.visible) continue;
        const [ex, ez] = placeLocal(x.id, eye.x, eye.z);
        x.people.forEach(({ m, talk, idle }, i) =>
          idle(dt, t, i * 2.1, {
            x: m.position.x,
            z: m.position.z,
            yaw: m.rotation.y,
            talk,
            me: m,
            near: [{ x: ex, z: ez }],
          }),
        );
      }
    },
    dispose() {
      for (const x of list) x.root.removeFromParent();
      for (const x of list)
        for (const c of x.solid.splice(0)) d.phys.world.removeCollider(c, false);
    },
  };
}

/** il custode di un posto, come lo vuole game/porters.ts */
export function keepers(heightAt: (x: number, z: number) => number) {
  return PLACE_IDS.flatMap((id) => {
    const p = PLACES[id];
    if (!p.keeper) return [];
    const y = (p.y ?? heightAt(p.x, p.z)) + p.floor;
    const [sx, sz] = p.keeper.seat;
    const [lx, lz] = p.keeper.look;
    const l = Math.hypot(lx, lz);
    const at = (d: number, h: number) => {
      const [x, z] = placeWorld(id, sx + (lx / l) * d, sz + (lz / l) * d);
      return new THREE.Vector3(x, y + h, z);
    };
    const seat = at(0, 0);
    const eye = at(0.3, 1.2);
    // +x del modello della sedia verso chi guarda
    const yaw = Math.atan2(-(eye.z - seat.z), eye.x - seat.x);
    const kind: Kind = id === 'chiesa' ? 'prete' : id === 'mercato' ? 'operaio' : 'nonno';
    return [{ bi: p.keeper.bi, place: id, kind, porter: { seat, yaw, eye, phone: at(0.8, 0.9) } }];
  });
}
