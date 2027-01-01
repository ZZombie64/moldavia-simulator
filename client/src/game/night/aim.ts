import * as THREE from 'three';
import {
  isShiftHome,
  isVilla,
  ARMS_DEALER,
  BOAT_REACH,
  DISARM,
  type DrawerFurniture,
  type JobRide,
  type SecretKind,
  type TrapKind,
  wrapAngle,
} from '@game/shared';
import type { DeviceTarget } from '../../garage/garage';
import type { Target } from '../../items/loot';
import type { ApartmentInfo } from '../../world/apartments/apartment';
import type { VillaInfo } from '../../world/apartments/villa';
import { SPOT } from '../../world/garage/layout';
import { PONCHUTOV_HEAD } from '../../npc/ponchutov';
import type { VillaAct } from '../villas';
import type { NightParts } from './parts';

/** la bacheca dei trofei e la lavagna del colpo, nel garage: dove si guarda per aprirle */
export const TROPHY_POINT = SPOT.trophies;
const HEIST_POINT = SPOT.heist;
/** il venditore d'armi: la sua testa */
const DEALER_POINT = new THREE.Vector3(ARMS_DEALER[0], 1.5, ARMS_DEALER[2]);

/** quello che si ha davanti e si può usare */
export type Focus =
  | Target
  | { type: 'stash'; point: THREE.Vector3 }
  /** lo scaffale della stash, dove non c'è una cosa da prendere */
  | { type: 'depot'; point: THREE.Vector3 }
  | { type: 'board'; point: THREE.Vector3 }
  | { type: 'shop'; point: THREE.Vector3 }
  | { type: 'wardrobe'; point: THREE.Vector3 }
  | { type: 'trophies'; point: THREE.Vector3 }
  | { type: 'heistBoard'; point: THREE.Vector3 }
  | { type: 'market'; point: THREE.Vector3 }
  | { type: 'clothes'; point: THREE.Vector3 }
  /** il camerino del negozio di vestiti */
  | { type: 'booth'; point: THREE.Vector3 }
  | { type: 'arms'; point: THREE.Vector3 }
  | { type: 'mechanic'; point: THREE.Vector3 }
  | ({ type: 'garage' } & DeviceTarget)
  /** l'anta aperta di una casa: la si accosta */
  | { type: 'shut'; apt: ApartmentInfo; point: THREE.Vector3 }
  | { type: 'hide'; apt: ApartmentInfo; point: THREE.Vector3 }
  | { type: 'secret'; apt: string; kind: SecretKind; point: THREE.Vector3 }
  | { type: 'drawer'; apt: string; n: number; kind: DrawerFurniture; point: THREE.Vector3 }
  | { type: 'disarm'; apt: string; n: number; kind: TrapKind; point: THREE.Vector3 }
  | { type: 'phone'; apt: string; point: THREE.Vector3 }
  | { type: 'tie'; apt: string; point: THREE.Vector3 }
  | { type: 'ko'; apt: string; point: THREE.Vector3 }
  | { type: 'tank'; apt: string; point: THREE.Vector3 }
  | { type: 'car'; point: THREE.Vector3 }
  | { type: 'moped'; point: THREE.Vector3 }
  | { type: 'sidecar'; point: THREE.Vector3 }
  /** la barca a motore del porto */
  | { type: 'barca'; point: THREE.Vector3 }
  /** la moto della banda */
  | { type: 'moto'; point: THREE.Vector3 }
  | { type: 'ride'; point: THREE.Vector3; id: JobRide }
  /** il furgone rotto di Navi */
  | { type: 'van'; point: THREE.Vector3 }
  /** lo stender coi vestiti in prestito, alla festa di nozze */
  | { type: 'rack'; point: THREE.Vector3 }
  | { type: 'turner'; point: THREE.Vector3 }
  | { type: 'trunk'; point: THREE.Vector3 }
  /** un tasto dell'ascensore: in cabina (il piano dove andare) o sul pianerottolo (chiamarlo lì) */
  | { type: 'elevator'; floor: number; inCab: boolean; point: THREE.Vector3 }
  /** le villette: la finestrella, la botola, il chiavistello della porta di casa */
  | { type: 'villa'; villa: VillaInfo; what: VillaAct; point: THREE.Vector3 };

/** chi si potrebbe sollevare */
export type Liftable = { key: string; pos: THREE.Vector3 };

/** Quello che si ha davanti: la cosa da usare con E, e chi si può sollevare. L'ordine dei controlli è la precedenza. */
export function createAim(n: NightParts) {
  const {
    d,
    st,
    player,
    sidecar,
    barca,
    elevator,
    wardrobe,
    booth,
    isDay,
    heist,
    gear,
    grab,
    lift,
    party,
    villas,
    residents,
    phones,
    traps,
    secrets,
    jobs,
    van,
    moto,
    away,
    knowsCombo,
    lookingAt,
    net,
    city,
    camera,
    loot,
    car,
    moped,
    garage,
    drawers,
    aquariums,
  } = n;
  const v = new THREE.Vector3();
  return function findFocus(): { focus: Focus | null; liftable: Liftable | null } {
    let focus: Focus | null = null;
    let liftable: Liftable | null = null;
    // alla hora ti tengono per mano: non si fa altro
    if (party?.dancing) {
      return { focus: null, liftable };
    }
    // seduti davanti alla tv: si arriva solo al telecomando
    if (st.couch !== null) {
      const tv = garage.target(camera, true);
      return { focus: tv && { type: 'garage', ...tv }, liftable };
    }
    // il Forte di notte solleva tutti; i bambini li prende in braccio chiunque (lift.targets)
    if (!player.riding && !grab.held) {
      let best = 2.1;
      for (const x of lift.targets()) {
        const far = Math.hypot(x.pos.x - player.feet.x, x.pos.z - player.feet.z);
        if (far > best || Math.abs(x.pos.y - player.feet.y) > 2 || !lookingAt(x.pos, 2.8)) continue;
        if (d.phys.blocked(camera.position, x.pos, 0.6, player.collider)) continue;
        best = far;
        liftable = x;
      }
    }
    // con qualcuno in braccio si può solo lanciarlo o posarlo
    if (lift.held) {
      return { focus: null, liftable };
    }
    // la roba trascinata non copre quello che c'è dietro
    const held = grab.colliderHandle;
    focus = loot.target(
      camera,
      player.collider,
      held === null ? undefined : (c) => c.handle === held,
    );
    // le villette: la porta chiusa vista da dentro si apre col chiavistello; finestrella e botola
    if (!isDay && !player.riding) {
      if (focus?.type === 'door') {
        const v = villas.of(focus.apt.id);
        if (v?.inHouse(player.feet))
          focus = { type: 'villa', villa: v, what: 'chiavistello', point: focus.point };
      }
      if (!focus) {
        const t = villas.target(player.feet, (p, reach) => lookingAt(p, reach, 0.7), knowsCombo);
        if (t && !away(t.villa.apt)) focus = { type: 'villa', ...t };
      }
    }
    // chi è a terra o ha le mani in alto viene prima della roba: lo si lega, o lo si stende da dietro
    if (!isDay && !player.riding)
      for (const c of residents.captives()) {
        const dist = Math.hypot(c.pos.x - player.feet.x, c.pos.z - player.feet.z);
        if (dist > 1.9 || !lookingAt(c.pos, 2.6)) continue;
        // alle spalle: guarda da un'altra parte, verso chi gli punta l'arma
        const to = Math.atan2(-(player.feet.x - c.pos.x), -(player.feet.z - c.pos.z));
        const behind = Math.abs(wrapAngle(to - c.yaw)) > 1.7;
        if (!c.down && behind && dist < 1.5 && c.aimer !== net.selfId)
          focus = { type: 'ko', apt: c.apt, point: c.pos };
        else if (gear.equip.includes('scotch')) focus = { type: 'tie', apt: c.apt, point: c.pos };
      }
    if (!focus && !isDay && !player.riding)
      for (const p of phones.working())
        if (p.point.distanceToSquared(player.feet) < 9 && lookingAt(p.point, 2.1))
          focus = { type: 'phone', apt: p.apt, point: p.point };
    if (!focus && !isDay && !player.riding)
      for (const t of aquariums.intact())
        if (t.point.distanceToSquared(player.feet) < 6 && lookingAt(t.point, 2.1))
          focus = { type: 'tank', apt: t.apt, point: t.point };
    // trappole da disarmare e posti chiusi
    if (!focus && !isDay && !player.riding) {
      for (const t of traps.near(player.feet, 1.9)) {
        if (!DISARM[t.kind]) continue;
        if (!lookingAt(t.point, 2.5)) continue;
        focus = { type: 'disarm', apt: t.apt, n: t.n, kind: t.kind, point: t.point };
        break;
      }
      if (!focus)
        for (const x of secrets.closed())
          if (x.point.distanceToSquared(player.feet) < 9 && lookingAt(x.point, 2.2)) {
            focus = { type: 'secret', apt: x.apt.id, kind: x.kind, point: x.point };
            break;
          }
      if (!focus)
        for (const x of drawers.closed())
          if (
            loot.isOpen(x.apt) &&
            x.point.distanceToSquared(player.feet) < 4 &&
            lookingAt(x.point, 1.6)
          ) {
            focus = { type: 'drawer', apt: x.apt, n: x.n, kind: x.id, point: x.point };
            break;
          }
    }
    // i tasti dell'ascensore: si prende quello guardato più dritto, da vicino
    if (!focus && elevator && !player.riding && d.city.isOpen(elevator.bi)) {
      let best = 0.93;
      const origin = camera.getWorldPosition(new THREE.Vector3());
      const look = camera.getWorldDirection(new THREE.Vector3());
      const aboard = elevator.inside(player.feet);
      for (const b of elevator.buttons()) {
        if (b.inCab !== aboard) continue; // la chiamata non si preme da dentro, attraverso la parete
        const to = b.point.clone().sub(origin);
        const dist = to.length();
        if (dist > (b.inCab ? 1.3 : 1.9)) continue;
        const dot = to.normalize().dot(look);
        if (dot > best) {
          best = dot;
          focus = { type: 'elevator', floor: b.floor, inCab: b.inCab, point: b.point };
        }
      }
    }
    if (!focus && !player.riding) {
      const g = garage.target(camera);
      if (g) focus = { type: 'garage', ...g };
    }
    if (!focus && lookingAt(city.stashPoint, 2.4))
      focus = { type: 'stash', point: city.stashPoint };
    if (!focus && lookingAt(city.boardCenter, 3))
      focus = { type: 'board', point: city.boardCenter };
    if (!focus && lookingAt(city.shopPoint, 2.6)) focus = { type: 'shop', point: city.shopPoint };
    if (!focus && !player.riding && lookingAt(SPOT.depot, 2.4, 0.75))
      focus = { type: 'depot', point: SPOT.depot };
    if (!focus && wardrobe && lookingAt(city.wardrobePoint, 2.4))
      focus = { type: 'wardrobe', point: city.wardrobePoint };
    if (!focus && lookingAt(TROPHY_POINT, 2.4)) focus = { type: 'trophies', point: TROPHY_POINT };
    if (!focus && lookingAt(HEIST_POINT, 2.6)) focus = { type: 'heistBoard', point: HEIST_POINT };
    if (!focus && !player.riding && lookingAt(city.marketPoint, 3))
      focus = { type: 'market', point: city.marketPoint };
    if (!focus && !player.riding && lookingAt(city.clothesPoint, 3))
      focus = { type: 'clothes', point: city.clothesPoint };
    if (!focus && booth && !player.riding && lookingAt(booth.point, 2.6))
      focus = { type: 'booth', point: booth.point };
    if (!focus && !player.riding && lookingAt(DEALER_POINT, 3))
      focus = { type: 'arms', point: DEALER_POINT };
    if (!focus && !player.riding && lookingAt(PONCHUTOV_HEAD, 3.2))
      focus = { type: 'mechanic', point: PONCHUTOV_HEAD };
    if (!focus && !isDay && !player.riding)
      for (const apt of loot.apartments()) {
        if (!apt.bounds.containsPoint(v.copy(player.feet).setY(player.feet.y + 0.5))) continue;
        const point = apt.hide.eye.clone().setY(apt.hide.eye.y - 0.25);
        if (lookingAt(point, 2)) focus = { type: 'hide', apt, point };
      }
    if (!focus && !isDay && !player.riding) {
      const leaf = loot.leaf(camera, (apt) => isShiftHome(apt) || isVilla(apt));
      if (leaf) focus = { type: 'shut', ...leaf };
    }
    if (!focus && !player.riding && party && lookingAt(party.rack, 2.8, 0.7))
      focus = { type: 'rack', point: party.rack };
    // la barca del porto: con le mani piene si carica, anche se si guarda quello che c'è già dentro
    if (
      (!focus || grab.held) &&
      !player.riding &&
      !isDay &&
      !heist &&
      barca.position.distanceTo(player.feet) < BOAT_REACH - 0.3 &&
      lookingAt(barca.point(), 5, 0.6)
    )
      focus = { type: 'barca', point: barca.point() };
    // sul ponte non si sale in macchina e non si apre il baule
    if (car.raised > 0.02) return { focus, liftable };
    // il baule si apre solo guardandolo bene e da vicino (prima bastava passarci accanto)
    // i portelloni del furgone sono alti come una porta: basta averli davanti
    if (
      !focus &&
      !player.riding &&
      lookingAt(car.trunkPoint(), 2, car.spec.bay === 'vano' ? 0.8 : 0.94)
    )
      focus = { type: 'trunk', point: car.trunkPoint() };
    if (!focus && !player.riding && lookingAt(moped.point(), 2.4, 0.7))
      focus = { type: 'moped', point: moped.point() };
    if (!focus && !player.riding && sidecar && lookingAt(sidecar.point(), 2.6, 0.7))
      focus = { type: 'sidecar', point: sidecar.point() };
    if (!focus && !player.riding && moto.ride && lookingAt(moto.ride.point(), 2.6, 0.7))
      focus = { type: 'moto', point: moto.ride.point() };
    if (!focus && !player.riding)
      for (const [id, r] of jobs.rides)
        if (r.position.distanceTo(player.feet) < 4.2 && lookingAt(r.point(), 5, 0.6))
          focus = { type: 'ride', id, point: r.point() };
    if (!focus && !player.riding && van.ride) {
      const point = van.ride.position.clone().setY(van.ride.position.y + 1.1);
      if (point.distanceTo(player.feet) < 5.2 && lookingAt(point, 6, 0.6))
        focus = { type: 'van', point };
    }
    if (!focus && !player.riding && jobs.turnerPoint && lookingAt(jobs.turnerPoint, 2.8, 0.7))
      focus = { type: 'turner', point: jobs.turnerPoint };
    if (!focus && !player.riding) {
      // la macchina è grossa: basta guardarla da vicino
      const c = car.position;
      const origin = camera.getWorldPosition(new THREE.Vector3());
      const { dist: near, y } = car.spec.reach;
      v.set(c.x, c.y + y, c.z).sub(origin);
      const dist = Math.hypot(v.x, v.z);
      if (dist < near && v.normalize().dot(camera.getWorldDirection(new THREE.Vector3())) > 0.45)
        focus = { type: 'car', point: c.clone() };
    }
    return { focus, liftable };
  };
}
