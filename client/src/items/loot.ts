import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {
  ITEMS,
  itemKindOf,
  type CarKind,
  buildingOf,
  rollApartment,
  type ItemKind,
  type ItemState,
  type SecretKind,
  type ToolId,
  type WorldState,
} from '@game/shared';
import { clayMaterial } from '../render/clay';
import type { ApartmentInfo, LootSpot } from '../world/apartments/apartment';
import { DOOR_H, DOOR_V0, DOOR_V1 } from '../world/apartments/apartment';
import type { Physics } from '../world/physics';
import { makeItemModel, itemCenterY } from './itemModels';
import { assetMesh } from '../assets';
import { createHold } from './hold';
import { secretSpot } from './secrets';
import { drawerFor, drawerSpot } from './drawers';
import { pickSpot } from './lootSpots';
import type { HouseRadioAt } from '../audio/houseRadio';

// Porte degli appartamenti e bottino nel mondo, sincronizzati con lo stato del server.
// Gli oggetti di un appartamento compaiono solo quando la sua porta è aperta.

const DOOR_W = DOOR_V1 - DOOR_V0;
const OPEN_ANGLE = (100 * Math.PI) / 180;
/** quanto ci si sporge per la roba sul fondo della barca del porto */
const BOAT_ARM = 3.8;
/** la moto a cui si lega la roba (vehicles/sidecar.ts) */
interface Strapper {
  strap(o: { kind: ItemKind; obj: THREE.Object3D } | null): void;
}
const REACH = 2.3;

interface Door {
  apt: ApartmentInfo;
  pivot: THREE.Group;
  /** l'anta, che gira dentro il cardine (il cardine è girato come la casa: le villette sono storte) */
  leaf: THREE.Group;
  collider: RAPIER.Collider | null;
  angle: number;
  target: number;
}

interface LootItem {
  id: string;
  kind: ItemKind;
  apt: string;
  /** sta in un posto chiuso (items/secrets.ts): si vede solo quando è aperto */
  secret?: SecretKind;
  /** sta in un mobile da frugare (items/drawers.ts): si vede quando è aperto, "aptId:mN" */
  lock?: string;
  /** l'arma dell'abitante armato: ce l'ha in mano lui, si vede solo quando gli cade (il server la mette a terra) */
  carried?: boolean;
  /** le villette: in cortile davanti al capanno, si vede anche con la casa chiusa */
  yard?: boolean;
  /** un attrezzo dimenticato: quale */
  tool?: ToolId;
  home: { pos: THREE.Vector3; yaw: number; inPlace: boolean; room?: THREE.Vector3 };
  obj: THREE.Object3D | null;
}

export type Target =
  | { type: 'door'; apt: ApartmentInfo; point: THREE.Vector3 }
  | { type: 'item'; id: string; kind: ItemKind; tool?: ToolId; point: THREE.Vector3 };

// luccichio: ogni tanto gli oggetti di valore mandano un lampo, per farsi notare sotto il VHS
const glintMat = clayMaterial({ color: [1, 0.97, 0.85], unlit: true, amp: 0.01, freq: 6 });
const glintGeo = new THREE.OctahedronGeometry(0.05, 0);

const DOOR_LOOK = ['legno', 'imbottita', 'blindata'];

/** Assegna a ogni oggetto dell'appartamento un posto, in modo deterministico. */
function placeItems(apt: ApartmentInfo, lootSeed: number): LootItem[] {
  const free: LootSpot[] = [...apt.spots];
  /** quanti oggetti ci sono già in ogni mobile da frugare */
  const filled = new Map<number, number>();
  // i termosifoni stanno solo sotto le finestre: quelli in più (case con meno finestre libere) non ci sono
  const radiators = apt.spots.filter((s) => s.kind === 'termosifone').length;
  let radiator = 0;
  const rolled = rollApartment(lootSeed, apt.id).items.filter(
    (it) => it.kind !== 'termosifone' || radiator++ < radiators,
  );
  let yard = 0;
  return rolled.map((it) => {
    // la roba del cortile delle villette: davanti al capanno, un posto ciascuno
    if (it.yard && apt.yardSpots?.length) {
      const at = apt.yardSpots[yard++ % apt.yardSpots.length]!;
      const home = { pos: at.pos.clone(), yaw: at.yaw, inPlace: false };
      return { id: it.id, kind: it.kind, apt: apt.id, yard: true, home, obj: null };
    }
    if (it.carried) {
      const home = { pos: apt.marks.bed.pos.clone(), yaw: 0, inPlace: false };
      return { id: it.id, kind: it.kind, apt: apt.id, carried: true, home, obj: null };
    }
    // la roba della festa: fuori, sotto il tendone (game/party.ts)
    const under = it.party && apt.partySpots?.[it.spot];
    if (under) {
      const home = { pos: under.pos.clone(), yaw: under.yaw, inPlace: false };
      return { id: it.id, kind: it.kind, apt: apt.id, home, obj: null };
    }
    if (it.drawer !== undefined && apt.drawers.length) {
      // i soldi nascosti delle villette: nel loro nascondiglio, se in casa c'è
      const st = it.stash ? apt.drawers.findIndex((d) => d.id === it.stash) : -1;
      const n = st >= 0 ? st : drawerFor(apt, it.drawer, it.kind);
      const k = filled.get(n) ?? 0;
      filled.set(n, k + 1);
      const at = apt.drawers[n]!;
      const home = { pos: drawerSpot(apt, n, k), yaw: at.yaw + Math.PI / 2, inPlace: false };
      return { id: it.id, kind: it.kind, apt: apt.id, lock: `${apt.id}:m${n}`, home, obj: null };
    }
    if (it.secret) {
      const at = apt.secrets[it.secret];
      const home = {
        pos: secretSpot(at, it.secret, it.spot),
        yaw: at.yaw + Math.PI / 2,
        inPlace: false,
      };
      return { id: it.id, kind: it.kind, apt: apt.id, secret: it.secret, home, obj: null };
    }
    // solo nelle stanze dove ha senso (ITEM_ROOMS in shared/items.ts)
    const { spot } = pickSpot(free, it.kind, it.spot);
    const pos = spot
      ? spot.pos.clone()
      : apt.bounds.getCenter(new THREE.Vector3()).setY(apt.bounds.min.y + 0.12);
    const inPlace = spot?.kind === 'carpet' || (it.kind === 'pelliccia' && spot?.kind === 'floor');
    return {
      id: it.id,
      kind: it.kind,
      apt: apt.id,
      tool: it.tool,
      home: { pos, yaw: spot?.yaw ?? 0, inPlace },
      obj: null,
    };
  });
}

/** la roba di un posto senza appartamento (l'ufficio NAVI, municipio, chiesa, mercato) */
export interface ExtraItem {
  id: string;
  kind: ItemKind;
  pos: THREE.Vector3;
  yaw: number;
  yard?: boolean;
  secret?: SecretKind;
  /** il posto è stretto: fondo, alto, lungo (la stash, world/garage/depot.ts) */
  room?: THREE.Vector3;
}

/** la posa in un posto stretto, col lato lungo lungo lo scaffale; se non ci sta la stringe */
function shelve(obj: THREE.Object3D, pos: THREE.Vector3, yaw: number, room: THREE.Vector3) {
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const measure = () => {
    obj.updateMatrixWorld(true);
    return box.setFromObject(obj).getSize(size);
  };
  obj.position.set(0, 0, 0);
  obj.rotation.y = 0;
  measure();
  const turn = size.x > size.z ? Math.PI / 2 : 0;
  obj.rotation.y = turn;
  measure();
  obj.scale.multiplyScalar(Math.min(1, room.x / size.x, room.y / size.y, room.z / size.z));
  measure();
  // il centro della base va nel mezzo del posto, girato come lo scaffale
  const c = box.getCenter(new THREE.Vector3()).setY(box.min.y);
  obj.rotation.y = turn + yaw;
  obj.position.copy(pos).sub(c.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
}

export function createLoot(
  scene: THREE.Scene,
  phys: Physics,
  apartments: ApartmentInfo[],
  isOpen: (building: number) => boolean,
) {
  const doors = new Map<string, Door>();
  /** l'urto della porta chiusa (girato come la casa, nelle villette) */
  const doorCollider = (apt: ApartmentInfo) => {
    const c = apt.doorCenter;
    return phys.box(c.x, c.y + 0.03, c.z, 0.06, DOOR_H / 2, DOOR_W / 2, [0, apt.doorYaw ?? 0, 0]);
  };
  const items = new Map<string, LootItem>();
  const byApt = new Map<string, LootItem[]>();
  /**
   * posti con la roba ma senza porta d'appartamento (l'ufficio NAVI): la porta la tiene chi li disegna, qui solo dove
   * sta la roba, dal seed della notte
   */
  const extras = new Map<string, (seed: number) => ExtraItem[]>();
  const buildExtra = (apt: string, w: WorldState) => {
    for (const it of byApt.get(apt) ?? []) {
      it.obj?.removeFromParent();
      items.delete(it.id);
    }
    const list = extras.get(apt)!(w.lootSeed).map((x): LootItem => ({
      id: x.id,
      kind: x.kind,
      apt,
      home: { pos: x.pos, yaw: x.yaw, inPlace: false, room: x.room },
      yard: x.yard,
      secret: x.secret,
      obj: null,
    }));
    byApt.set(apt, list);
    for (const it of list) items.set(it.id, it);
    for (const it of list) show(it, w.items[it.id]);
  };
  let world: WorldState | null = null;
  /** la roba nel baule o nel vano del furgone, che mezzo è, e se ci sono gli scaffali */
  let hold: ReturnType<typeof createHold> | null = null;
  let bay: CarKind = 'berlina';
  let shelves = false;
  const stack = () =>
    hold?.sync(
      Object.entries(world?.items ?? {}).flatMap(([id, s]) => {
        const kind = s.at === 'trunk' && itemKindOf(world!.lootSeed, id);
        return kind ? [{ id, kind }] : [];
      }),
      bay,
      shelves,
    );
  /** lega l'oggetto sul portapacchi del motorino (vehicles/moped.ts); null: non c'è più niente legato */
  let rack: ((o: { kind: ItemKind; obj: THREE.Object3D } | null) => void) | null = null;
  let racked: string | null = null;

  for (const apt of apartments) {
    const pivot = new THREE.Group();
    pivot.position.copy(apt.hinge);
    pivot.rotation.y = apt.doorYaw ?? 0;
    const leaf = new THREE.Group();
    const mesh = assetMesh('porta-appartamento', {
      variant: DOOR_LOOK[apt.lock],
      n: apt.side,
    }).group;
    leaf.add(mesh);
    pivot.add(leaf);
    scene.add(pivot);
    const closed = apt.lock === 0 ? apt.side * 0.12 : 0; // le porte senza chiave sono socchiuse
    leaf.rotation.y = closed;
    const collider = doorCollider(apt);
    doors.set(apt.id, { apt, pivot, leaf, collider, angle: closed, target: closed });
  }

  /** la barca del porto (vehicles/sidecar.ts): il posto numero n del carico */
  let boat: ((n: number) => THREE.Object3D) | null = null;

  /** le moto col sidecar (vehicles/sidecar.ts), per nome; e quello che adesso è legato in una */
  let motos: ((apt: string) => Strapper | null) | null = null;
  const strapped = new Map<string, Strapper>();

  const show = (it: LootItem, state: ItemState | undefined) => {
    const tub = state?.at === 'sidecar' ? (motos?.(state.apt) ?? null) : null;
    const visible = state
      ? state.at === 'world' ||
        (state.at === 'barca' && !!boat) ||
        (state.at === 'moped' && !!rack) ||
        !!tub
      : !it.carried &&
        !!world &&
        (it.yard || world.openDoors.includes(it.apt)) &&
        (!it.secret || world.opened.includes(`${it.apt}:${it.secret}`)) &&
        (!it.lock || world.opened.includes(it.lock));
    if (it.obj) {
      it.obj.removeFromParent();
      it.obj = null;
    }
    if (racked === it.id && state?.at !== 'moped') {
      racked = null;
      rack!(null);
    }
    strapped.get(it.id)?.strap(null);
    strapped.delete(it.id);
    if (!visible) return;
    const inPlace = !state && it.home.inPlace;
    const obj = makeItemModel(it.kind, inPlace, it.tool);
    if (state?.at === 'world') {
      obj.position.set(...state.pos);
      obj.rotation.y = (it.id.length * 1.7) % 6.28;
    } else if (state?.at !== 'moped' && state?.at !== 'barca' && !tub) {
      obj.position.copy(it.home.pos);
      obj.rotation.y = it.home.yaw;
      if (it.home.room) shelve(obj, it.home.pos, it.home.yaw, it.home.room);
    }
    // prima del luccichio: il portapacchi misura l'oggetto
    if (state?.at === 'moped') {
      racked = it.id;
      rack!({ kind: it.kind, obj });
    }
    if (tub) {
      strapped.set(it.id, tub);
      tub.strap({ kind: it.kind, obj });
    }
    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.name = 'glint';
    glint.position.y = ITEMS[it.kind].hands ? 0.7 : 0.25;
    glint.visible = false;
    obj.add(glint);
    if (state?.at === 'barca') boat!(state.n).add(obj);
    else if (state?.at !== 'moped' && !tub) scene.add(obj);
    it.obj = obj;
  };

  const openDoor = (id: string, instant: boolean) => {
    const d = doors.get(id);
    if (!d) {
      // un posto senza porta d'appartamento (l'ufficio NAVI): compare la roba
      for (const it of byApt.get(id) ?? []) show(it, world?.items[it.id]);
      return;
    }
    // una villetta in cui si è entrati dalla finestrella: la roba c'è, la porta resta chiusa
    if (world?.shut?.includes(id)) {
      for (const it of byApt.get(id) ?? []) show(it, world?.items[it.id]);
      return;
    }
    // l'anta ruota verso l'interno dell'appartamento
    d.target = d.apt.side < 0 ? -OPEN_ANGLE : OPEN_ANGLE;
    if (instant) d.angle = d.target;
    if (d.collider) {
      phys.world.removeCollider(d.collider, false);
      d.collider = null;
    }
    for (const it of byApt.get(id) ?? []) show(it, world?.items[it.id]);
  };

  /** l'anta torna al suo posto, e con lei l'urto */
  const shutDoor = (id: string) => {
    const d = doors.get(id);
    if (!d) return;
    d.target = 0;
    d.collider ??= doorCollider(d.apt);
  };
  /** porte che si richiudono da sole, e fra quanto (s) */
  const swinging = new Map<string, number>();

  const tmp = new THREE.Vector3();
  let clock = 0;

  const seals = new Map<string, THREE.Object3D>();

  return {
    /** un posto con la roba ma senza porta d'appartamento (l'ufficio NAVI): dove sta la roba, dal seed della notte */
    setExtra(apt: string, make: (seed: number) => ExtraItem[]) {
      extras.set(apt, make);
      if (world) buildExtra(apt, world);
    },
    /** i sigilli della milizia sulle porte delle case dove è morto qualcuno */
    setSealed(ids: string[]) {
      for (const o of seals.values()) o.removeFromParent();
      seals.clear();
      for (const id of ids) {
        const d = doors.get(id);
        if (!d) continue;
        // la porta è chiusa davvero, anche se prima era socchiusa; il nastro sta sul pianerottolo
        d.angle = d.target = d.leaf.rotation.y = 0;
        const c = d.apt.doorCenter;
        const o = assetMesh('sigilli').group;
        if (d.apt.doorYaw !== undefined) {
          // la villetta: fuori è il davanti della casa (+x girato)
          const t = d.apt.doorYaw;
          o.position.set(c.x + Math.cos(t) * 0.09, d.apt.bounds.min.y, c.z - Math.sin(t) * 0.09);
          o.rotation.y = t;
        } else {
          const out = Math.sign(c.x - d.apt.bounds.getCenter(tmp).x) || 1;
          o.position.set(c.x + out * 0.09, d.apt.bounds.min.y, c.z);
          o.rotation.y = out > 0 ? 0 : Math.PI;
        }
        o.visible = isOpen(buildingOf(id));
        scene.add(o);
        seals.set(id, o);
      }
    },
    /**
     * la roba nel baule va attaccata a questo (il modello della macchina, origine a terra); `ajar`: se è tanta il
     * coperchio non chiude
     */
    setTrunk(obj: THREE.Object3D, ajar: (rad: number) => void) {
      hold = createHold(obj, ajar);
    },
    /** la barca del porto: dove sta ogni posto del carico; null quando non c'è */
    setBoat(fn: typeof boat) {
      boat = fn;
    },
    /** le moto col sidecar: ognuna mette al suo posto la roba che ci si lega; null quando non ci sono */
    setMotos(fn: typeof motos) {
      motos = fn;
      if (!fn) strapped.clear();
    },
    /** che mezzo usa la banda: il baule è il suo; e se nel furgone ci sono gli scaffali */
    setBay(kind: CarKind, on: boolean) {
      bay = kind;
      shelves = on;
      stack();
    },
    /** la roba legata sul motorino la mette al suo posto lui */
    setRack(fn: NonNullable<typeof rack>) {
      rack = fn;
    },
    /** la roba posata per terra, con la posizione che tiene il server (l'ascensore la porta: world/elevator.ts) */
    *grounded(): Generator<{ id: string; obj: THREE.Object3D; pos: [number, number, number] }> {
      for (const it of items.values()) {
        const s = world?.items[it.id];
        if (it.obj && s?.at === 'world') yield { id: it.id, obj: it.obj, pos: s.pos };
      }
    },
    /** le radio sovietiche che nessuno ha ancora preso, nelle case dette: suonano (audio/houseRadio.ts) */
    *radios(homes: readonly ApartmentInfo[], ear: THREE.Vector3): Generator<HouseRadioAt> {
      for (const a of homes)
        for (const it of byApt.get(a.id) ?? [])
          if (it.kind === 'radioSovietica' && !world?.items[it.id])
            yield {
              pos: it.home.pos,
              open: a.bounds.containsPoint(ear) ? 1 : world?.openDoors.includes(a.id) ? 0.5 : 0.12,
            };
    },
    /** per i test da console: gli oggetti con la loro posizione */
    debugItems: () =>
      [...items.values()].map((it) => ({
        id: it.id,
        kind: it.kind,
        pos: it.obj?.position ?? it.home.pos,
      })),
    /** Nuova notte (o primo ingresso): porte e bottino come dice il server. */
    applyWorld(w: WorldState) {
      world = w;
      // removeFromParent: la roba nel baule sta attaccata alla macchina, non alla scena (restava lì, fantasma)
      for (const it of items.values()) it.obj?.removeFromParent();
      items.clear();
      byApt.clear();
      if (racked) rack?.(null);
      racked = null;
      for (const d of doors.values()) {
        const closed = d.apt.lock === 0 ? d.apt.side * 0.12 : 0;
        d.angle = d.target = closed;
        d.leaf.rotation.y = closed;
        if (!d.collider) d.collider = doorCollider(d.apt);
        const list = placeItems(d.apt, w.lootSeed);
        byApt.set(d.apt.id, list);
        for (const it of list) items.set(it.id, it);
      }
      for (const apt of extras.keys()) buildExtra(apt, w);
      for (const id of w.openDoors) openDoor(id, true);
      // la roba del cortile delle villette c'è anche con la casa chiusa
      for (const it of items.values()) if (it.yard && !it.obj) show(it, w.items[it.id]);
      for (const [id, s] of Object.entries(w.items)) {
        const it = items.get(id);
        if (it) show(it, s);
      }
      stack();
    },
    onDoor(id: string) {
      openDoor(id, false);
    },
    /** qualcuno ha accostato la porta: la roba dentro resta dov'è */
    onShut: shutDoor,
    /** chi ci abita entra o esce: la porta chiusa si apre un momento, e si richiude */
    swing(id: string) {
      const d = doors.get(id);
      if (!d?.collider) return;
      d.target = d.apt.side < 0 ? -OPEN_ANGLE : OPEN_ANGLE;
      swinging.set(id, 1.6);
    },
    /** l'anta aperta di una casa, se la si guarda da vicino: la si può accostare */
    leaf(camera: THREE.Camera, can: (apt: string) => boolean) {
      const origin = camera.getWorldPosition(new THREE.Vector3());
      const dir = camera.getWorldDirection(new THREE.Vector3());
      for (const d of doors.values()) {
        if (d.collider || origin.distanceToSquared(d.apt.doorCenter) > 6 || !can(d.apt.id))
          continue;
        const p = d.leaf.localToWorld(d.pivot.worldToLocal(d.apt.doorCenter.clone()));
        const to = p.clone().sub(origin);
        if (to.length() < REACH && to.normalize().dot(dir) > 0.8) return { apt: d.apt, point: p };
      }
      return null;
    },
    /** un posto chiuso appena aperto: compare quello che c'è dentro */
    onOpened(apt: string) {
      for (const it of byApt.get(apt) ?? [])
        if ((it.secret || it.lock) && !it.obj) show(it, world?.items[it.id]);
    },
    onItem(id: string, state: ItemState | null) {
      // di giorno il mondo qui è una copia: la roba della stash si muove lo stesso
      if (world && state) world.items[id] = state;
      else if (world) delete world.items[id];
      const it = items.get(id);
      if (it) show(it, state ?? undefined);
      stack();
    },
    isOpen: (id: string) => !!world?.openDoors.includes(id),
    kindOf: (id: string) => items.get(id)?.kind ?? null,
    /** gli appartamenti dei palazzi aperti stanotte */
    apartments: () => [...doors.values()].map((d) => d.apt).filter((a) => isOpen(buildingOf(a.id))),
    /** sono cambiati i palazzi aperti: negli altri le porte non si vedono (né si disegnano) */
    syncOpen() {
      for (const d of doors.values()) d.pivot.visible = isOpen(buildingOf(d.apt.id));
      for (const [id, o] of seals) o.visible = isOpen(buildingOf(id));
    },
    /** roba per terra sotto i piedi (ci si inciampa correndo): la più vicina entro r metri */
    underfoot(p: THREE.Vector3, r = 0.4) {
      for (const it of items.values()) {
        const o = it.obj;
        if (!o || !o.visible || it.home.inPlace || it.secret || it.lock) continue;
        const w = o.getWorldPosition(tmp);
        if (Math.abs(w.y - p.y) > 0.3) continue;
        if (Math.hypot(w.x - p.x, w.z - p.z) < r) return it.kind;
      }
      return null;
    },

    update(dt: number) {
      clock += dt;
      for (const it of items.values()) {
        // la moto è comparsa dopo la roba che porta (chi entra a notte iniziata)
        const s = world?.items[it.id];
        if (s?.at === 'sidecar' && strapped.get(it.id) !== (motos?.(s.apt) ?? undefined))
          show(it, s);
        const gl = it.obj?.getObjectByName('glint');
        if (!gl) continue;
        const ph = (clock + (it.id.charCodeAt(it.id.length - 1) % 7) * 0.37) % 2.2;
        gl.visible = ph < 0.16;
        gl.rotation.y = clock * 6;
        gl.scale.setScalar(1 + ph * 6);
      }
      for (const [id, left] of swinging) {
        if (left > dt) {
          swinging.set(id, left - dt);
          continue;
        }
        swinging.delete(id);
        const d = doors.get(id)!;
        // intanto qualcuno può averla aperta davvero
        if (d.collider) d.target = 0;
      }
      for (const d of doors.values()) {
        if (d.angle === d.target) continue;
        const step = dt * 3;
        d.angle =
          Math.abs(d.target - d.angle) < step
            ? d.target
            : d.angle + Math.sign(d.target - d.angle) * step;
        d.leaf.rotation.y = d.angle;
      }
    },

    /** Cosa si sta guardando, a portata di mano. */
    target(
      camera: THREE.Camera,
      exclude?: RAPIER.Collider,
      skip?: (c: RAPIER.Collider) => boolean,
    ): Target | null {
      const origin = camera.getWorldPosition(new THREE.Vector3());
      const dir = camera.getWorldDirection(new THREE.Vector3());
      let best: Target | null = null;
      let bestScore = Infinity;
      const consider = (
        p: THREE.Vector3,
        radius: number,
        make: () => Target,
        margin: number,
        reach = REACH,
      ) => {
        tmp.copy(p).sub(origin);
        const along = tmp.dot(dir);
        if (along < 0.2 || along > reach) return;
        const off = tmp.addScaledVector(dir, -along).length();
        if (off > radius) return;
        const score = off + along * 0.15;
        if (score >= bestScore) return;
        if (phys.blocked(origin, p, margin, exclude, skip)) return;
        bestScore = score;
        best = make();
      };
      for (const d of doors.values()) {
        if (d.collider === null || origin.distanceToSquared(d.apt.doorCenter) > 9) continue;
        const p = d.apt.doorCenter.clone().setY(d.apt.doorCenter.y + 0.1);
        consider(p, 0.6, () => ({ type: 'door', apt: d.apt, point: p }), 0.35);
      }
      for (const it of items.values()) {
        if (!it.obj) continue;
        const p = it.obj.getWorldPosition(new THREE.Vector3());
        // sul fondo della barca: dal pontile ci si sporge
        const at = world?.items[it.id]?.at;
        const deep = at === 'barca';
        if (origin.distanceToSquared(p) > (deep ? 16 : 9)) continue;
        p.y += it.home.inPlace && it.kind === 'tappeto' ? 0 : itemCenterY(it.kind);
        consider(
          p,
          ITEMS[it.kind].hands ? 0.45 : 0.25,
          () => ({ type: 'item', id: it.id, kind: it.kind, tool: it.tool, point: p }),
          // dentro un mobile aperto (il congelatore a pozzo, il cassetto) la scatola per gli urti del mobile copre
          // l'oggetto: si guarda un po' più da lontano
          // nel sidecar la copre la scatola della moto
          deep || at === 'sidecar' ? 1 : it.lock ? 0.6 : 0.3,
          deep ? BOAT_ARM : REACH,
        );
      }
      return best;
    },
  };
}

export type Loot = ReturnType<typeof createLoot>;
