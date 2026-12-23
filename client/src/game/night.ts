import * as THREE from 'three';
import {
  ALARM_CALL,
  CASHIER_NAME,
  CLERK_NAME,
  DEALER_NAME,
  ARMS_DEALER,
  GROCERIES,
  GROCERY_IDS,
  MARKET_NAME,
  bodyKey,
  bodyOfKey,
  STUN_MS,
  liftRestMs,
  picker,
  gunPace,
  gunLoud,
  TOOL_IDS,
  toolSlots,
  weaponOf,
  CITY_SEED,
  BAIL,
  DISARM,
  FUNERAL,
  ROLE_INFO,
  SECRETS,
  TOOLS,
  WEAPONS,
  canDisarm,
  canOpen,
  canUnbolt,
  RADIATOR,
  gearOf,
  gangSeed,
  TAPE_MAX_MB,
  youtubeId,
  DAY_HOURS,
  DAY_REAL_MS,
  DAY_START_HOUR,
  ITEMS,
  upgradeLevel,
  NIGHT_HOURS,
  BRIDGE_SIREN_HOUR,
  BRIDGE_UP_HOUR,
  NIGHT_REAL_MS,
  NIGHT_START_HOUR,
  sinceShift,
  RADIO_NAMES,
  REUSABLE_TRAPS,
  inBase,
  L,
  pick,
  tl,
  type Txt,
  type GangState,
  type Gear,
  type LobbyState,
  type PlayerState,
  type Role,
  type ServerMessage,
  type ShotHit,
  type SecretKind,
  type DrawerFurniture,
  type TrapKind,
  type Vec3,
  type Weapon,
  type NoiseCause,
  aptOfKey,
  fitsMoped,
  fullOutfit,
  partyVilla,
  type ItemKind,
  type JobRide,
  sidecarVilla,
  villaAway,
  rollApartment,
  OFFICE,
  OFFICE_APT,
  OFFICE_DOOR,
  OFFICE_LOCK,
  inOffice,
  officeLoot,
  PLACES,
  PLACE_IDS,
  placeAt,
  placeLoot,
  placeOfKeeper,
  ANNEX_LOCK,
  COMBO,
  annexLoot,
  comboKey,
  placeWorld,
  BRIDGE_RISE_MS,
  heistPace,
  inBank,
} from '@game/shared';
import type { Net } from '../net/net';
import { sfx, setIndoors, setListener } from '../audio/sfx';
import { createHouseRadio } from '../audio/houseRadio';
import { createResidents } from '../npc/residents';
import { createTraps, TRAP_NAME } from '../items/traps';
import { createSecrets } from '../items/secrets';
import { DRAWER_NAME, type Drawers } from '../items/drawers';
import type { Aquariums } from '../items/aquariums';
import type { Cribs } from '../items/cribs';
import { createPhones } from '../items/phones';
import { createGunFx } from '../combat/gunfx';
import { POINTS, toWorld } from '../world/garage/layout';

/** la bacheca dei trofei nel garage (garage/trophyBoard.ts): dove si guarda per aprire la lista */
/** quanto vale, se vale qualcosa: il trapano del caveau non si vende */
const worth = (k: ItemKind) => (ITEMS[k].value ? ` (${ITEMS[k].value} lei)` : '');
const TROPHY_POINT = toWorld(...POINTS.trophies);
const HEIST_POINT = toWorld(...POINTS.heist);
import { createHud, type Skill } from './hud';
import { blameText, createNoiseCauses } from './blame';
import { createLift } from '../items/lift';
import type { StreetBodies } from '../npc/streetBodies';
import {
  CROUCHED,
  DOG_UP,
  pickHits,
  placed,
  shotPush,
  STANDING,
  type ShotTarget,
} from '../combat/shooting';
import type { ApartmentInfo } from '../world/apartments/apartment';
import type { City } from '../world/city/city';
import type { Physics } from '../world/physics';
import { toast } from '../ui/screens';
import { createInventory, containersFor } from '../items/inventory';
import { createGrab, isHeavy } from '../items/grab';
import type { Loot, Target } from '../items/loot';
import { createMilitia } from '../npc/militia';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import { createCarWatch, createCooldown } from '../combat/knock';
import { puppetLook } from '../characters/puppet';
import type { Nav } from '../world/nav';
import { createElevator } from '../world/elevator';
import { FLOOR_H } from '../world/context';
import type { PointLight } from '../render/lights';
import { clayShared } from '../render/clay';
import { createPlayer } from '../characters/player';
import { createRemotePlayers } from '../characters/remotePlayers';
import { createViewmodel } from '../characters/viewmodel';
import { createWardrobe } from '../items/wardrobe';
import { Market } from '../market/market';
import { ClothesShop } from '../market/clothes';
import { ArmsShop } from '../market/arms';
import { perks } from '../market/perks';
import type { DeviceTarget, Garage } from '../garage/garage';
import { assetMesh } from '../assets';
import { createMapModel, naviHtml, tipsFor, tipsHtml } from './mapModel';
import { NAVI_SHORE_X } from '@game/shared';
import { ROLE_COLOR } from '../characters/puppet';
import type { GangCar } from '../vehicles/car';
import type { Moped } from '../vehicles/moped';
import { fromPad } from '../ui/gamepad';
import { createRescue } from './rescue';
import { BARRICADE_NOISE, BARRICADE_TIME, createBarricades } from './barricades';
import { createGalleries } from './galleries';
import { createPorters } from './porters';
import { COMBO_TIME, createAnnexes, vintners } from './annexes';
import { createPlaces, keepers } from '../npc/places';
import { secretSpot } from '../items/secrets';
import { createOffice } from '../npc/office';
import { createBridge } from './bridge';
import { createBank } from '../heist/bank';
import { createHeistHud, createHintHud } from '../heist/hud';
import { createGuide } from './guide';
import { GATE_NOISE, GATE_TIME, createVillaGates } from './villaGates';
import { createShedGuards } from './shedGuards';
import { createSidecar, type Sidecar } from '../vehicles/sidecar';
import { createJobs } from '../heist/jobs';
import { createHeistMusic } from '../audio/heistMusic';
import {
  OTHER_FLOOR,
  ROOF_NOISE,
  STAIR_CREAK,
  VILLA_CELLAR_HEARING,
  createVillas,
  isClimb,
  isSneak,
  type VillaAct,
} from './villas';
import { createParty, dressedForWedding } from './party';
import { VILLA, type VillaInfo } from '../world/apartments/villa';

const $ = (id: string) => document.getElementById(id)!;

/** Secondi per scassinare una serratura (livello 0, 1, 2) secondo il ruolo. */
function lockTime(lock: number, role: Role | null, picks: number, crowbar: boolean, gear: Gear) {
  const base = [0.5, 4, 9][lock] ?? 4;
  // lo Scassinatore è veloce come una volta solo con gli attrezzi dell'esercito (Prigozhin, Phil 16 dicembre)
  const roleMul =
    role === 'scassinatore'
      ? picker(gear).lock
      : role === 'forte'
        ? lock === 2
          ? 0.55
          : 0.85
        : role === 'fred'
          ? 1.4
          : 1;
  // il piede di porco aiuta con le porte blindate
  return base * roleMul * ([1, 0.8, 0.65, 0.5][picks] ?? 1) * (crowbar && lock === 2 ? 0.65 : 1);
}

export interface NightDeps {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  phys: Physics;
  city: City;
  loot: Loot;
  /** i mobili da frugare (vivono fuori dalla sessione, come la città) */
  drawers: Drawers;
  /** gli acquari, interi o spaccati (anche loro vivono fuori dalla sessione) */
  aquariums: Aquariums;
  /** le culle coi bambini dentro (vivono fuori dalla sessione) */
  cribs: Cribs;
  net: Net;
  lobby: LobbyState;
  /** disturbo della videocamera */
  glitch(amount: number): void;
  nav: Nav;
  /** di giorno si gira senza rischi e ci si organizza nel garage; di notte si ruba */
  phase: 'day' | 'night';
  /** apre un pannello del garage (lavagna o ricettatore) */
  openPanel(id: 'lobby' | 'shop-screen' | 'trophy-screen' | 'heist-screen'): void;
  /** la macchina della banda (vive fuori dalla sessione, come la città) */
  car: GangCar;
  /** il motorino di Fred (anche lui vive fuori dalla sessione) */
  moped: Moped;
  /** ponte, officina, saracinesca, luce e radio del garage (anche lui vive fuori dalla sessione) */
  garage: Garage;
  /** passanti e randagi a terra (la vita del quartiere vive fuori dalla sessione) */
  street: StreetBodies;
}

export function createNight(d: NightDeps) {
  const { net, loot, city, camera } = d;
  const abort = new AbortController();
  const opts = { signal: abort.signal };
  const players = d.lobby.players;
  const index = Math.max(
    0,
    players.findIndex((p) => p.id === net.selfId),
  );
  const me = players[index];
  const role = me?.role ?? null;
  /** il ruolo di adesso: di giorno si sceglie e si cambia dopo che la partita è partita */
  const isStrong = () => net.lobby.players.find((p) => p.id === net.selfId)?.role === 'forte';
  const gang = d.lobby.gang;
  /** borse, attrezzi e armi comprati all'armadio */
  const gear = gearOf(gang, net.selfId);
  const lv = (id: Parameters<typeof upgradeLevel>[1]) => upgradeLevel(gang, id);
  const isDay = d.phase === 'day';
  /** stanotte è il colpo in banca (client/src/heist/): niente vicini, case chiuse, orologio fermo */
  const heist = !isDay && !!net.world.heist;
  // lo Sputnik apre di giorno; di notte è chiuso a chiave, senza Filipp e con le luci spente
  d.city.setMarketOpen(isDay);
  const isHost = () => net.lobby.hostId === net.selfId;
  /** chiude la notte il capo, o chiunque sia libero se il capo è in cella */
  const canClose = () => isHost() || !!others.find((p) => p.id === net.lobby.hostId)?.arrested;

  const player = createPlayer(
    d.phys,
    camera,
    d.canvas,
    city.spawns[index % city.spawns.length]!,
    city.spawnYaw,
    abort.signal,
  );
  // la spesa dello Sputnik consumata (alette, anguria, vino): vale anche fra il giorno e la notte
  perks.attach(player.mods);
  player.onSwallowed = () => {
    player.onSwallowed = null; // basta dirlo una volta
    toast(
      L(
        'Discord si tiene W e A finché CTRL è giù: lascia CTRL e ripremi il tasto, resti accovacciato. Un altro CTRL e ti alzi.',
        'Discord keeps W and A while CTRL is down: let go of CTRL and press the key again, you stay crouched. Another CTRL and you stand up.',
      ),
    );
  };
  if (role === 'autista') player.mods.run = 1.15;
  // pile e torce: più forte e più larga a ogni livello (quella di partenza è fiacca: corta e gialla, così
  // comprarne una si sente); di giorno la torcia resta spenta
  player.mods.torch = [0.55, 1.15, 1.7, 2.3][lv('pile')] ?? 0.55;
  clayShared.uSpotRange.value = [13, 24, 31, 38][lv('pile')] ?? 13;
  clayShared.uSpotCos.value.set(0.97, lv('pile') >= 2 ? 0.8 : 0.86);
  if (isDay) player.torch = false;
  /** la torcia è accesa davvero: in macchina si spegne da sola (per la milizia e per chi dorme vale questo) */
  const torchOn = () => player.torch && !player.riding;
  const view = createViewmodel(d.scene, camera, role, net.lobby.gang.outfits?.[net.selfId]);
  // l'armadio del garage, solo di giorno: i vestiti cambiati vanno al server e si vedono subito in mano
  const wardrobe = isDay
    ? createWardrobe(
        d.scene,
        camera,
        {
          selfId: net.selfId,
          role,
          gang: () => net.lobby.gang,
          wear(o) {
            net.send({ t: 'outfit', outfit: o });
            view.restyle(o);
          },
          buy: (id) => {
            sfx.markPurchase();
            net.send({ t: 'gear', buy: id });
          },
          equip: (tools) => net.send({ t: 'equip', tools }),
          arm: (weapon) => net.send({ t: 'arm', weapon }),
          room: (from, dir, max) => d.phys.ray(from, dir, max, player.collider),
        },
        abort.signal,
      )
    : null;
  const setWardrobe = (on: boolean) => {
    if (!wardrobe || on === wardrobe.isOpen) return;
    if (on) wardrobe.open(player.feet, player.yaw);
    else {
      wardrobe.close();
      d.canvas.requestPointerLock?.()?.catch?.(() => {});
    }
    player.setEnabled(!on);
    view.visible = !on;
  };
  const { garage } = d;
  const setWorkshop = (on: boolean) => {
    if (on === garage.workshop.isOpen) return;
    if (on) garage.workshop.open(player.feet);
    else {
      garage.workshop.close();
      d.canvas.requestPointerLock?.()?.catch?.(() => {});
    }
    player.setEnabled(!on);
    view.visible = !on;
  };
  // lo Sputnik, il minimarket sul viale: si compra solo di giorno, come all'armadio
  const market = isDay
    ? new Market(
        {
          selfId: net.selfId,
          gang: () => net.lobby.gang,
          buy(id) {
            // prima la posizione: il server controlla che si sia al bancone
            net.send({
              t: 'move',
              pos: feetPos(),
              yaw: player.yaw,
              carry: grab.held?.kind ?? null,
            });
            sfx.markPurchase();
            net.send({ t: 'grocery', buy: id });
          },
        },
        abort.signal,
      )
    : null;
  const setMarket = (on: boolean) => {
    if (!market || on === market.isOpen) return;
    if (on) market.show();
    else {
      market.close();
      d.canvas.requestPointerLock?.()?.catch?.(() => {});
    }
    player.setEnabled(!on);
    view.visible = !on;
  };
  // il negozio di vestiti sul viale: Franciscu vende i vestiti, di giorno (l'armadio ha solo quelli comprati)
  const clothes = isDay
    ? new ClothesShop(
        {
          selfId: net.selfId,
          gang: () => net.lobby.gang,
          buy(id) {
            // prima la posizione: il server controlla che si sia al bancone
            net.send({
              t: 'move',
              pos: feetPos(),
              yaw: player.yaw,
              carry: grab.held?.kind ?? null,
            });
            sfx.markPurchase();
            net.send({ t: 'gear', buy: id });
          },
        },
        abort.signal,
      )
    : null;
  const setClothes = (on: boolean) => {
    if (!clothes || on === clothes.isOpen) return;
    if (on) clothes.show();
    else {
      clothes.close();
      d.canvas.requestPointerLock?.()?.catch?.(() => {});
    }
    player.setEnabled(!on);
    view.visible = !on;
  };
  // il venditore d'armi del garage aperto nel palazzo 12: le armi si comprano solo da lui, di giorno (Davide)
  const arms = isDay
    ? new ArmsShop(
        {
          selfId: net.selfId,
          gang: () => net.lobby.gang,
          role: () => net.lobby.players.find((p) => p.id === net.selfId)?.role ?? null,
          buy(id) {
            // prima la posizione: il server controlla che si sia vicino a lui
            net.send({
              t: 'move',
              pos: feetPos(),
              yaw: player.yaw,
              carry: grab.held?.kind ?? null,
            });
            sfx.markPurchase();
            net.send({ t: 'gear', buy: id });
          },
        },
        abort.signal,
      )
    : null;
  const setArms = (on: boolean) => {
    if (!arms || on === arms.isOpen) return;
    if (on) arms.show();
    else {
      arms.close();
      d.canvas.requestPointerLock?.()?.catch?.(() => {});
    }
    player.setEnabled(!on);
    view.visible = !on;
  };
  /** dove si guarda per parlare col venditore d'armi: la sua testa */
  const DEALER_POINT = new THREE.Vector3(ARMS_DEALER[0], 1.5, ARMS_DEALER[2]);
  /** un pannello (garage, armadio, Sputnik, vestiti, armi) tiene la videocamera e il mouse */
  const atPanel = () =>
    !!wardrobe?.isOpen ||
    garage.workshop.isOpen ||
    !!market?.isOpen ||
    !!clothes?.isOpen ||
    !!arms?.isOpen;
  const remotes = createRemotePlayers(d.scene, net.selfId);
  // di giorno le porte sono chiuse e la gente è in casa: si guarda e basta
  loot.applyWorld(
    isDay
      ? {
          lootSeed: net.world.lootSeed,
          openDoors: [],
          items: {},
          stashValue: 0,
          residents: {},
          rmode: {},
          bodies: {},
          disarmed: [],
          opened: [],
          sprung: [],
          phones: [],
          tanks: [],
          hot: [],
        }
      : net.world,
  );
  // dove è morto qualcuno la milizia ha messo i sigilli: non si entra, e dentro non c'è nessuno
  const sealed = gang.sealed ?? {};
  loot.setSealed(Object.keys(sealed));
  // solo due villette aperte per notte (openVillas): nelle altre la famiglia è via, non si entra e non c'è nessuno
  const away = (apt: string) => !isDay && (heist || villaAway(net.world.lootSeed, apt));
  const homes = isDay || heist ? [] : loot.apartments().filter((a) => !sealed[a.id] && !away(a.id));
  const houseRadio = createHouseRadio();
  const updateLoot = (dt: number) => {
    loot.update(dt);
    houseRadio.update(
      loot.radios(homes, camera.getWorldPosition(new THREE.Vector3())),
      car.serverNow,
    );
  };
  // chi abita negli appartamenti e le trappole: solo di notte (di giorno le porte sono chiuse)
  // gli abitanti vedono attraverso le porte aperte ma non i muri (né il mio corpo)
  const sightBlocked = (a: THREE.Vector3, b: THREE.Vector3) =>
    d.phys.blocked(a, b, 0.3, player.collider);
  const residents = createResidents(
    d.scene,
    homes,
    net.world.lootSeed,
    sightBlocked,
    (a, dir, max) => d.phys.ray(a, dir, max, player.collider),
    (feet, yaw, look, push, lie) => createRagdoll(d.phys, d.scene, feet, yaw, look, push, lie),
  );
  if (!isDay) residents.apply(net.world.residents, net.world.rmode ?? {});
  const traps = createTraps(
    d.scene,
    homes,
    net.world.lootSeed,
    (apt, n) => net.send({ t: 'trap', apt, n }),
    (feet, yaw, push) => createRagdoll(d.phys, d.scene, feet, yaw, { dog: true }, push),
    // il cane: anche la porta che si ha addosso conta (il margine degli abitanti la lasciava passare)
    (a, b) => d.phys.blocked(a, b, 0.02, player.collider),
    (apt) => loot.isOpen(apt),
  );
  traps.apply(isDay ? [] : net.world.sprung);
  if (!isDay) {
    for (const k of net.world.disarmed) {
      const cut = k.lastIndexOf(':');
      traps.disarm(k.slice(0, cut), Number(k.slice(cut + 1)));
    }
  }
  // casseforti, bauli, vetrine e tubi: serve l'attrezzo o l'abilità giusta
  const secrets = createSecrets(d.scene, d.phys, homes, net.world.lootSeed);
  if (!isDay) secrets.apply(net.world.opened);
  // comodini, scrivanie, valigie…: si frugano a mano
  const { drawers } = d;
  drawers.reset(isDay ? [] : net.world.opened);
  // gli acquari: si spaccano, e restano spaccati per tutta la notte
  const { aquariums } = d;
  aquariums.reset(isDay ? [] : (net.world.tanks ?? []));
  // le culle: tutti dentro; chi è fuori stanotte lo dicono i corpi del server, più giù
  d.cribs.reset(net.world.lootSeed);
  // il telefono di chi c'è in casa: finché è intero, chi vi ha visti può chiamare la milizia
  const phones = createPhones(
    d.scene,
    homes,
    net.world.lootSeed,
    isDay ? [] : (net.world.phones ?? []),
  );
  /** appartamenti in cui lo Scassinatore ha già fiutato le trappole */
  const sniffed = new Set<string>();
  /** le villette: finestrella, botola, televisore, cane alla catena (game/villas.ts) */
  const villas = createVillas(city.villas);
  /** la festa di nozze di stanotte, se c'è (game/party.ts) */
  const partyApt = isDay || heist ? null : partyVilla(net.world.lootSeed);
  const partyHome = city.villas.find((v) => v.apt === partyApt);
  const party = partyHome
    ? createParty({
        scene: d.scene,
        villa: partyHome,
        seed: net.world.lootSeed,
        heightAt: city.heightAt,
        phys: d.phys,
        clock: () => (performance.now() - nightT0) / 1000,
        blocked: sightBlocked,
      })
    : null;
  /** le portinaie delle scale che ce l'hanno (game/porters.ts) */
  const porters =
    isDay || heist
      ? null
      : createPorters({
          scene: d.scene,
          phys: d.phys,
          // con le portinaie, i custodi di municipio, chiesa e mercato di Navi (npc/places.ts)
          wells: [
            ...city.stairwells,
            ...keepers(city.heightAt),
            ...vintners(city.villas, net.world.lootSeed),
          ],
          clock: () => (performance.now() - nightT0) / 1000,
          blocked: sightBlocked,
          isOpen: (bi) => !!city.plan.buildings.find((b) => b.bi === bi)?.open,
          indoors: (x, z) => city.inBuilding(x, z),
          snore: (at) => sfx.snore([at.x, at.y, at.z]),
        });
  /** l'ufficio NAVI (npc/office.ts): di giorno aperto, con gli impiegati e le guardie; di notte chiuso */
  const office = createOffice({
    scene: d.scene,
    phys: d.phys,
    isDay,
    y0: city.heightAt(OFFICE.x, OFFICE.z),
    blocked: sightBlocked,
    send: (act) => net.send({ t: 'office', act }),
    toast,
    where: (id) => {
      if (id === net.selfId) return player.feet;
      const o = others.find((p) => p.id === id);
      return o ? new THREE.Vector3(...o.pos) : null;
    },
  });
  // la roba dell'ufficio (la RAM sulle scrivanie, i server davanti agli armadi): si vede e si prende come quella di
  // una casa, quando la porta è scassinata
  {
    const y0 = city.heightAt(OFFICE.x, OFFICE.z);
    loot.setExtra(OFFICE_APT, (seed) =>
      officeLoot(seed).map((x) => ({
        id: x.id,
        kind: x.kind,
        pos: new THREE.Vector3(OFFICE.x + x.at[0], y0 + x.at[1], OFFICE.z + x.at[2]),
        yaw: x.yaw,
      })),
    );
  }
  /** municipio, chiesa e mercato di Navi (npc/places.ts): porte, cassaforte, banchi, la gente di giorno */
  const places = createPlaces({ scene: d.scene, phys: d.phys, isDay, heightAt: city.heightAt });
  for (const id of PLACE_IDS) {
    const p = PLACES[id];
    const y0 = city.heightAt(p.x, p.z);
    loot.setExtra(id, (seed) =>
      placeLoot(seed, id).map((x) => {
        const [wx, wz] = placeWorld(id, x.at[0], x.at[2]);
        const pos = new THREE.Vector3(wx, y0 + x.at[1], wz);
        return {
          id: x.id,
          kind: x.kind,
          pos: x.secret ? secretSpot({ pos, yaw: p.yaw + p.safe!.yaw }, x.secret, x.spot) : pos,
          yaw: p.yaw + x.yaw,
          yard: x.yard && !isDay,
          secret: x.secret,
        };
      }),
    );
  }
  if (!isDay) places.apply(net.world.openDoors, net.world.opened);
  /** le rimesse delle villette nuove (game/annexes.ts): garage, cantina di terra, officina, e la roba del cantiere */
  const annexes = createAnnexes({
    scene: d.scene,
    phys: d.phys,
    villas: city.villas,
    away: (apt) => isDay || heist || away(apt),
  });
  for (const v of city.villas) {
    const a = v.annex;
    if (!a) continue;
    loot.setExtra(a.id, (seed) =>
      annexLoot(seed, a.id).map((x) => ({
        id: x.id,
        kind: x.kind,
        pos: a.at(...x.at),
        yaw: a.turn + x.yaw,
        yard: x.yard && !isDay && !heist,
      })),
    );
  }
  if (!isDay) annexes.apply(net.world.openDoors);
  /** di giorno, colpito da una guardia o preso dalla milizia all'ufficio: quando si torna alla base */
  let officeHome = 0;
  /** la moto col sidecar nel cortile di una villetta, certe notti (vehicles/sidecar.ts) */
  const sidecar = (() => {
    const apt = isDay || heist ? null : sidecarVilla(net.world.lootSeed);
    const v = apt ? city.villas.find((x) => x.apt === apt) : undefined;
    if (!v) return null;
    // parcheggiata davanti al portichetto, il muso verso la casa e la coda al cancello: col cancello aperto si esce
    // in retromarcia (il cortile è stretto per girarla; i corridoi di lato li chiudono il pollaio e il capanno)
    const sc = createSidecar(
      d.scene,
      d.phys,
      city.heightAt,
      { pos: v.world(6.85, 0.45), yaw: v.turn + Math.PI },
      v.apt,
    );
    sc.attach(net.selfId, net.send);
    return sc;
  })();
  d.car.setGetaway(heist, net.lobby.heistRoles?.[net.selfId] === 'autista');
  /** i setup del colpo in banca: furgone, auto della fuga, trapano, tornitore (heist/jobs.ts) */
  const jobs = createJobs({
    scene: d.scene,
    phys: d.phys,
    loot,
    isDay,
    heist,
    seed: isDay ? gangSeed(CITY_SEED, net.lobby.gang) : net.world.lootSeed,
    gang: () => net.lobby.gang,
    selfId: net.selfId,
    role,
    heightAt: city.heightAt,
    send: net.send,
    ridden: () => ridden,
  });
  /** il nonno che dorme nel capanno delle villette (game/shedGuards.ts) */
  const guards =
    isDay || heist
      ? null
      : createShedGuards({
          scene: d.scene,
          // nelle villette chiuse stanotte la famiglia è via, nonno compreso
          villas: city.villas.filter((v) => !away(v.apt)),
          seed: net.world.lootSeed,
          heightAt: city.heightAt,
          blocked: sightBlocked,
        });
  /** chi cade sotto la mappa torna su (game/rescue.ts) */
  const rescue = createRescue({
    phys: d.phys,
    city,
    player,
    below: (p) => inBank([p.x, p.y, p.z]) || city.villas.some((v) => v.inCellar(p)),
  });
  /** le barricate delle scale crollate (game/barricades.ts): sfondate o no, per tutti uguale dal server */
  const barricades = createBarricades({ scene: d.scene, wells: city.stairwells, phys: d.phys });
  barricades.sync(net.world.barricades);
  for (const b of barricades.list) d.nav.setGate(b.bi, b.down);
  /** i cancelli delle villette col lucchetto (game/villaGates.ts) */
  const villaGates = createVillaGates({
    scene: d.scene,
    villas: city.villas,
    phys: d.phys,
    heightAt: city.heightAt,
  });
  villaGates.sync(net.world.gates, partyApt);
  /** il ponte levatoio di Navi (game/bridge.ts) */
  const bridge = createBridge({
    scene: d.scene,
    phys: d.phys,
    night: !isDay,
    paid: !!gang.bridge,
    hour: NIGHT_START_HOUR + (d.lobby.nightElapsed / NIGHT_REAL_MS) * NIGHT_HOURS,
  });
  /** ogni quanto lo ripete a chi aspetta davanti al ponte alzato */
  let bridgeHintIn = 0;
  let sirened = false;
  /** le ringhiere dei ballatoi (game/galleries.ts): ci si salta giù e ci si cala la roba */
  const galleries = createGalleries(city.stairwells, city.heightAt);
  /** da quanto cammino sulla scala che scricchiola */
  let stairWalk = 0;
  /** ho appena fatto qualcosa che alla festa si nota (preso della roba): secondi che restano */
  let strangeT = 0;
  /** quanto mi trovo vicino a un appartamento: 1 stessa stanza, 0.5 di là da un muro, 0.25 sul pianerottolo */
  const hearing = (s: ReturnType<typeof residents.sleepers>[number], p: THREE.Vector3) => {
    // le villette: dalla cantina si sente poco, e il televisore acceso copre il rumore (game/villas.ts)
    const vil = villas.of(s.apt.id);
    if (vil?.inCellar(p)) return VILLA_CELLAR_HEARING;
    if (s.inside(p)) {
      const same = s.apt.roomAt(p.x, p.z, p.y) === s.apt.roomAt(s.head.x, s.head.z, s.head.y - 0.9);
      const level = s.apt.levels;
      const apart =
        level &&
        !level.onStairs(p) &&
        Math.abs(level.floorAt(p.x, p.z, p.y) - level.floorAt(s.head.x, s.head.z, s.head.y)) > 1;
      return (same ? 1 : apart ? OTHER_FLOOR : 0.5) * (vil ? villas.tvMask(vil, p) : 1);
    }
    const b = s.apt.bounds;
    // la scala col pozzo rimbomba: dalle scale ti sentono anche dal piano di sopra e da quello di sotto
    const echo = city.stairwells.some(
      (w) =>
        w.shaft &&
        Math.abs(p.x - w.x) < 1.4 &&
        p.z > w.z &&
        p.z < w.z + w.fz &&
        Math.abs(b.min.x - w.x) < 9,
    )
      ? FLOOR_H
      : 0;
    if (p.y < b.min.y - 0.5 - echo || p.y > b.max.y + echo) return 0;
    const dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x);
    const dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z);
    return Math.hypot(dx, dz) < 3 ? 0.25 : 0;
  };
  let torchGlare = new Map<string, number>();
  const RESIDENT_LINES: Record<string, string[]> = tl(
    {
      nonna: ['La nonna si è svegliata: «Ladri! Chiamate la milizia!»'],
      nonno: ['Il nonno si alza con la scopa in mano. Scappa!'],
      ubriaco: ['L’ubriaco si sveglia: «Chi è? Ti spacco la faccia!»'],
      padre: ['Il padre salta giù dal letto: «Chi c’è in casa?!»'],
      madre: ['La madre si sveglia: «Ion! Ion, svegliati, ci sono i ladri!»'],
    },
    {
      nonna: ['Granny woke up: «Thieves! Call the police!»'],
      nonno: ['Grandpa gets up, broom in hand. Run!'],
      ubriaco: ['The drunk wakes up: «Who’s that? I’ll smash your face in!»'],
      padre: ['The father jumps out of bed: «Who’s in the house?!»'],
      madre: ['The mother wakes up: «Ion! Ion, wake up, there are thieves!»'],
    },
  );
  // soffiate: le case più ricche della notte (quella in arrivo, di giorno)
  let tips = tipsFor(gang, isDay ? lootSeedFor(gang) : net.world.lootSeed, loot.apartments());
  const mapOpts = { overlay: true, seed: isDay ? lootSeedFor(gang) : net.world.lootSeed };
  // due fogli: il quartiere e, passata la riva del lago, Navi
  const quarterMap = createMapModel(city, 0.53, mapOpts);
  const naviMap = createMapModel(city, 0.53, { ...mapOpts, navi: true });
  let handMap = quarterMap;
  // grande quasi quanto lo schermo e dritta, un po' a destra: a sinistra sta l'elenco delle soffiate
  for (const m of [quarterMap, naviMap]) {
    m.group.position.set(0.15, -0.7, -0.4);
    m.group.visible = false;
    camera.add(m.group);
  }
  const mapNotes = $('map-notes');
  let notesOn = false;
  let notesNavi = false;
  let mapUp = 0;
  let mapOn = false;

  // ---- rischio: rumore, allarme del vicinato, milizia, arresti ----
  let others: PlayerState[] = [];
  let alarm = 0;
  /** da quanto si corre (s, cala da fermi) e fra quanto il prossimo respiro e il prossimo battito */
  let effort = 0;
  let breathIn = 0;
  let heartIn = 0;
  let noise = 0;
  let noiseSendIn = 0.5;
  /** rumore fatto nell'ultimo mezzo secondo (per la barra a schermo) */
  let loud = 0;
  let arrested = false;
  let arrestT = 0;
  let watching = 0;
  const ragdolls: { r: Ragdoll; t: number; id: string; life?: number }[] = [];
  // a terra (investito, colpito, caduto dall'alto): il mio ragdoll, poi mi rialzo lì
  const DOWN_TIME = 3;
  let down: { rag: Ragdoll; t: number; from: THREE.Vector3 | null } | null = null;
  /** gamba nella tagliola finché non la si apre; poi si zoppica per un po' (s) */
  let snared = false;
  let limp = 0;
  const carWatch = createCarWatch();
  const canHit = createCooldown(1.5);
  const downCam = new THREE.Vector3();
  /** di cosa è fatto il rumore (per dire di chi è la colpa: game/blame.ts) */
  const causes = createNoiseCauses();
  const makeNoise = (amount: number, why: NoiseCause) => {
    noise += amount;
    causes.add(why, amount);
  };
  const militia = createMilitia({
    scene: d.scene,
    phys: d.phys,
    nav: d.nav,
    selfId: net.selfId,
    isHost,
    send: (npcs) => net.send({ t: 'npcs', npcs }),
    arrest: (id, by) => net.send({ t: 'arrest', id, by }),
    // chi è dentro la banca (sotto la mappa) la milizia per strada non lo vede: lì ci pensano le squadre del colpo
    players: () => [
      ...others.filter((p) => p.id !== net.selfId && !inBank(p.pos)),
      {
        id: net.selfId,
        name: me?.name ?? '',
        role,
        pos: feetPos(),
        yaw: player.yaw,
        carry: grab.held?.kind ?? null,
        arrested,
        crouch: player.crouching,
        torch: torchOn(),
        hidden: !!hideout || inBank(feetPos()),
        self: true,
      },
    ],
    // le battute degli agenti: si sentono (e si leggono) se sei vicino
    say: (text: string, at: THREE.Vector3) => {
      const me = feetPos();
      if (Math.hypot(at.x - me[0], at.z - me[2]) < 28 && Math.abs(at.y - me[1]) < 6)
        toast(L(`Milizia: «${text}»`, `Police: «${text}»`));
    },
    exclude: () => (arrested ? undefined : player.collider),
    passable: (h) => villaGates.passable(h),
    extraDelay: lv('radio') * 10,
    rides: () => [
      {
        key: 'auto',
        pos: car.position,
        speed: car.speed,
        body: car.collider.parent()?.handle,
        top: 2.2,
        occupants: car.seats.filter((x): x is string => !!x),
      },
      // il motorino di Fred: lo inseguono come la macchina (Phil, 22 dicembre)
      {
        key: 'motorino',
        pos: d.moped.position,
        speed: d.moped.speed,
        body: d.moped.collider.parent()?.handle,
        top: 1.5,
        occupants: d.moped.rider ? [d.moped.rider] : [],
      },
    ],
    lifted: (id) => lift.isLifted(bodyKey('milite', id)),
    seeThrough: () => grab.colliderHandle,
  });
  const lift = createLift({
    selfId: net.selfId,
    strong: role === 'forte' && !isDay,
    thrower: isStrong,
    // gli steroidi di Prigozhin (Phil, 16 dicembre): 30 s invece di 60
    restMs: () => liftRestMs(gearOf(net.lobby.gang, net.selfId)),
    send: net.send,
    cribs: d.cribs,
    party,
    porters,
    residents,
    traps,
    militia,
    street: d.street,
    mate: (id) =>
      id === net.selfId ? (down?.rag ?? null) : (ragdolls.find((g) => g.id === id)?.r ?? null),
    matesDown: () =>
      ragdolls
        .filter((g) => others.some((p) => p.id === g.id && p.down && !p.arrested))
        .map((g) => ({ id: g.id, rag: g.r })),
    noise: (n) => makeNoise(n, 'lancio'),
    overBalcony: (p) =>
      loot
        .apartments()
        .some(
          ({ balcony: b }) =>
            b &&
            Math.abs(p.x - b.x) < 1.6 &&
            p.z > b.z - 0.7 &&
            p.z < b.z + 2 &&
            p.y > b.y - 0.3 &&
            p.y < b.y + 3.5,
        ),
    inBuilding: d.city.inBuilding,
  });
  const arrestTitle = $('arrest').querySelector('h2')!;
  let deadMe = false;
  /** lampi e fumo che svaniscono da soli */
  const flashes: { obj: THREE.Object3D; t: number }[] = [];
  /** dov'è saltata l'ultima mina: chi ci è sopra vola via da lì */
  let lastBlast: THREE.Vector3 | null = null;
  /** la mina: botto, fiammata, e chi è lì vicino va a gambe all'aria (chi l'ha pestata lo toglie il server) */
  const blast = (at: THREE.Vector3 | null, by: string) => {
    if (!at) return;
    lastBlast = at;
    for (const [variant, size, t] of [
      ['lampo', 6, 0.14],
      ['fumo', 7, 1.6],
      ['fumo', 4.5, 2.4],
    ] as const) {
      const g = assetMesh('lampo-sparo', { variant }).group;
      g.position.copy(at).setY(at.y + (t > 2 ? 1.3 : 0.5));
      g.rotation.x = variant === 'lampo' ? -Math.PI / 2 : 0;
      g.scale.setScalar(size);
      d.scene.add(g);
      flashes.push({ obj: g, t });
    }
    const dist = player.feet.distanceTo(at);
    d.glitch(dist < 12 ? 1 : 0.3);
    if (by === net.selfId || arrested) return;
    toast(L('BOOM. Qualcuno ha pestato una mina.', 'BOOM. Someone stepped on a mine.'));
    if (dist > 3.8 || Math.abs(player.feet.y - at.y) > 1.5) return;
    fallMe(
      player.feet
        .clone()
        .sub(at)
        .setY(0)
        .normalize()
        .multiplyScalar(9 - dist * 1.4)
        .setY(5),
    );
  };
  /** aspetto del pupazzo di un giocatore (ruolo e vestiti dall'ultimo snapshot) */
  const lookOf = (id: string, r: Role | null) =>
    puppetLook(r, others.find((p) => p.id === id)?.outfit ?? net.lobby.gang.outfits?.[id]);
  const ragdollFor = (id: string, pos: Vec3, yaw: number, r: Role | null, dead = false) => {
    const cop = dead ? lastBlast : militia.positions()[0];
    const push = cop
      ? new THREE.Vector3(pos[0] - cop.x, 0, pos[2] - cop.z).normalize()
      : new THREE.Vector3(0, 0, 1);
    push.multiplyScalar(6).setY(dead ? 9 : 3);
    const rag = createRagdoll(d.phys, d.scene, new THREE.Vector3(...pos), yaw, lookOf(id, r), push);
    ragdolls.push({ r: rag, t: 0, id });
    return rag;
  };

  /**
   * vado a terra; restituisce quanta roba mi è uscita dalle borse (più sono piene, più è facile).
   * on purpose: mi butto io (tasto Z), e allora le borse restano chiuse
   */
  const fallMe = (push: THREE.Vector3, onPurpose = false): number => {
    if (arrested || down || player.riding || car.seatOf(net.selfId) >= 0) return 0;
    snared = false;
    if (grab.held) grab.release(push.clone().multiplyScalar(0.3));
    lift.hurl();
    setInv(false);
    player.setDown(true);
    view.visible = false;
    const f = player.feet.clone();
    down = {
      rag: createRagdoll(d.phys, d.scene, f, player.yaw, lookOf(net.selfId, role), push),
      t: 0,
      from: f,
    };
    net.send({ t: 'fall', pos: [f.x, f.y, f.z], yaw: player.yaw, push: [push.x, push.y, push.z] });
    sfx.drop();
    d.glitch(0.6);
    if (!isDay) makeNoise(2, 'caduta');
    if (onPurpose) return 0;
    return inv.spill(Math.min(1.5, 0.7 + push.length() / 12));
  };
  /**
   * Inciampi: di corsa contro un mobile, sopra la roba per terra, giù per le scale carichi.
   * Più veloci, più carichi, più buio: più facile. Il Forte inciampa meno. Dopo, 4 s di respiro.
   */
  let tripCool = 0;
  const TRIP_LINES = tl(
    [
      'Sei inciampato.',
      'Lo spigolo del mobile ha vinto.',
      'Per terra. Con stile.',
      'Hai pestato qualcosa.',
    ],
    [
      'You tripped.',
      'The corner of the furniture won.',
      'On the floor. With style.',
      'You stepped on something.',
    ],
  );
  const trip = (why: string, chance: number) => {
    if (tripCool > 0 || down || player.riding) return;
    const load = 1 + (grab.held ? 0.8 : 0) + Math.min(1, inv.count() / 8) * 0.5;
    const dark = !isDay && !torchOn() ? 1.4 : 1;
    const sturdy = role === 'forte' ? 0.55 : role === 'fred' ? 1.3 : 1;
    if (Math.random() > Math.min(0.9, chance * load * dark * sturdy)) return;
    tripCool = 4;
    const fw = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const spilled = fallMe(fw.multiplyScalar(2 + player.speed * 0.6).setY(1.5));
    toast(spilled ? L(`${why} Ti è caduta della roba.`, `${why} You dropped some stuff.`) : why);
  };
  const checkTrips = (dt: number) => {
    tripCool = Math.max(0, tripCool - dt);
    if (down || player.riding || arrested) return;
    const b = player.takeBump();
    if (b > 3.5) trip(pickLine(TRIP_LINES), 0.25 + (b - 3.5) * 0.12);
    if (player.running && player.speed > 3) {
      const under = loot.underfoot(player.feet);
      if (under)
        trip(L('Hai pestato la roba per terra.', 'You stepped on the stuff on the floor.'), dt * 6);
      // di corsa giù per le scale: con qualcosa in mano è facile volare
      if (player.descending > 1.2)
        trip(L('Le scale, di corsa.', 'Running down the stairs.'), dt * (grab.held ? 0.9 : 0.12));
    }
  };
  const getUp = () => {
    if (!down) return;
    let t = down.rag.torso;
    // se il colpo l'ha spinto oltre un muro, ci si rialza dove si è caduti (se l'ha lanciato il Forte, dove capita)
    const from = down.from?.clone().setY(down.from.y + 0.6);
    if (from && d.phys.blocked(from, t.clone().setY(t.y + 0.3), 0.1)) t = from.setY(from.y - 0.3);
    down.rag.dispose();
    down = null;
    player.setDown(false);
    player.teleport(t.x, t.y - 0.3, t.z, player.yaw, 0);
    view.visible = !player.riding;
  };
  /** chi viene investito dalla macchina o colpito dalla roba che vola */
  const checkHits = () => {
    const hit = carWatch.hit(player.feet);
    if (hit) fallMe(hit);
    const land = player.takeLanding();
    if (land > 12) fallMe(new THREE.Vector3(-Math.sin(player.yaw), 1, -Math.cos(player.yaw)));
    const cops = militia.targets();
    if (isHost())
      for (const c of cops) {
        const p = carWatch.hit(c.pos);
        if (p) {
          militia.knock(c.id, p);
          car.bump(p, 85);
        }
      }
    const movers = [...grab.movers(), ...lift.movers()].filter((m) => m.vel.length() > 4.5);
    if (!movers.length) return;
    const people = [
      ...cops.map((c) => ({ ...c, cop: true })),
      ...others
        .filter((p) => p.id !== net.selfId && !p.arrested && p.pos[1] > -50)
        .map((p) => ({ id: p.id, pos: new THREE.Vector3(...p.pos), cop: false })),
    ];
    for (const m of movers)
      for (const p of people) {
        const dy = m.pos.y - p.pos.y;
        if (dy < -0.2 || dy > 2.1 || Math.hypot(m.pos.x - p.pos.x, m.pos.z - p.pos.z) > 1.05)
          continue;
        if (m.id === bodyKey(p.cop ? 'milite' : 'compagno', p.id) || !canHit(p.id)) continue;
        const push = m.vel
          .clone()
          .multiplyScalar(Math.min(1.2, m.mass / 10))
          .setY(2.5);
        if (p.cop && isHost()) militia.knock(p.id, push);
        else net.send({ t: 'whack', target: p.id, push: [push.x, push.y, push.z] });
      }
  };

  const feetPos = (): Vec3 => {
    const f = player.feet;
    return [f.x, f.y, f.z];
  };
  const dropPos = (): Vec3 => {
    const f = player.feet;
    return [f.x - Math.sin(player.yaw) * 0.7, f.y + 0.02, f.z - Math.cos(player.yaw) * 0.7];
  };

  const inv = createInventory(
    containersFor(role, gear),
    (id) => net.send({ t: 'drop', item: id, pos: dropPos() }),
    // di giorno il ruolo e l'equipaggiamento cambiano: si rileggono sempre
    () => {
      const role = net.lobby.players.find((p) => p.id === net.selfId)?.role ?? null;
      const g = gearOf(net.lobby.gang, net.selfId);
      const armed = role === 'armato' ? weaponOf(g) : null;
      const li = (name: string, desc: string, cls = 'tool') =>
        `<li class="${cls}">${name}<small>${desc}</small></li>`;
      const home = TOOL_IDS.filter((t) => g.tools.includes(t) && !g.equip.includes(t));
      return {
        tools: g.equip,
        slots: toolSlots(g),
        weapon: armed,
        heavy: grab.held?.kind ?? null,
        notes:
          `<h3>${L('ALLA CINTURA', 'ON YOUR BELT')}</h3><ul>${g.equip.map((t) => li(TOOLS[t].name, TOOLS[t].desc)).join('') || `<li class="none">${L('Nessun attrezzo: si comprano all’armadio', 'No tools: you buy them at the wardrobe')}</li>`}` +
          `${armed ? li(`${WEAPONS[armed].name} · Q`, ammoText(armed)) : ''}</ul>` +
          (home.length
            ? `<h3>${L('A CASA', 'AT HOME')}</h3><p class="home">${home.map((t) => TOOLS[t].name).join(', ')}</p>`
            : '') +
          pantryNotes(),
        skill: role
          ? `<h3>${ROLE_INFO[role].name.toUpperCase()}</h3><p>${ROLE_INFO[role].bonus}</p>`
          : '',
      };
    },
    abort.signal,
  );
  /** quanto rumore fa la roba trasportata che sbatte contro muri e mobili (1 = com'era prima) */
  const BUMP_NOISE = 0.2;
  // la roba pesante si trascina con la fisica (items/grab.ts)
  const grab = createGrab(d.phys, d.scene, {
    impact(pos, speed) {
      // sbatterla in giro fa rumore: i vicini sentono (un quinto di prima, Davide)
      makeNoise(Math.min(8, speed * 0.9) * BUMP_NOISE, 'roba');
      if (speed > 3.5) sfx.drop([pos.x, pos.y, pos.z]);
    },
    settled(id, pos, rot) {
      // fermo dentro il baule aperto: viaggia con la macchina
      if (car.trunkOpen && car.inTrunk(pos)) {
        const l = car.toLocal(pos, rot);
        net.send({
          t: 'stow',
          item: id,
          pos: [l.pos.x, l.pos.y, l.pos.z],
          rot: [l.rot!.x, l.rot!.y, l.rot!.z, l.rot!.w],
        });
        return;
      }
      net.send({ t: 'drop', item: id, pos: [pos.x, pos.y, pos.z] });
    },
    lost() {
      toast(L('Ti è scivolato di mano', 'It slipped out of your hands'));
      refreshCarry();
    },
  });
  /** dove si vede l'oggetto che si vuole prendere, finché il server non risponde */
  const reaching = new Map<string, THREE.Vector3>();
  let carryWalk = 1;
  const refreshCarry = () => {
    const h = grab.held;
    view.setCarry(null);
    const big = !!h;
    carryWalk = lift.held ? 0.85 : big ? (role === 'forte' ? 0.92 : 0.6) : 1;
  };

  /** l'abilità che si ricarica: il fiato del Forte, le cartucce dell'Armato */
  const skillNow = (): Skill | null => {
    if (role === 'forte')
      return {
        key: 'R',
        name: lift.held ? L('IN BRACCIO', 'HOLDING') : L('SOLLEVA', 'LIFT'),
        left: (lift.wait * 1000) / liftRestMs(gearOf(net.lobby.gang, net.selfId)),
        secs: lift.wait,
      };
    const secs = Math.max(0, readyAt - performance.now()) / 1000;
    if (view.weapon === 'fucile' && reloading && secs > 0)
      return {
        key: '',
        name: L('RICARICA', 'RELOAD'),
        left: secs / (WEAPONS.fucile.reload * gunPace(gearOf(net.lobby.gang, net.selfId))),
        secs,
      };
    return null;
  };

  /** nell'inventario: la spesa dello Sputnik coi tasti per consumarla, e cosa fa effetto adesso */
  const pantryNotes = () => {
    const mine = net.lobby.gang.pantry?.[net.selfId] ?? {};
    const have = GROCERY_IDS.map((id, i) =>
      mine[id]
        ? `<li class="tool">${i + 1} · ${GROCERIES[id].name} ×${mine[id]}<small>${GROCERIES[id].desc}</small></li>`
        : '',
    ).join('');
    const on = perks.notes();
    return (
      (have
        ? `<h3>${L('LA SPESA · TASTI 1–5', 'GROCERIES · KEYS 1–5')}</h3><ul>${have}</ul>`
        : '') +
      (on.length
        ? `<h3>${L('FA EFFETTO', 'ACTIVE')}</h3><p class="home">${on.join('<br>')}</p>`
        : '')
    );
  };

  // ---- interfaccia: inventario ----
  let invOpen = false;
  const setInv = (on: boolean) => {
    if (on !== invOpen) sfx.bag(on);
    invOpen = on;
    $('inv').classList.toggle('hidden', !on);
    document.body.classList.toggle('bags', on);
    inv.setOpen(on);
    player.setEnabled(!on);
    if (on) document.exitPointerLock?.();
    else d.canvas.requestPointerLock?.()?.catch?.(() => {});
  };

  // ---- autoradio: il foglietto per la canzone, da file o da YouTube (dai posti davanti) ----
  let askOpen = false;
  const ask = $('tape-ask') as HTMLFormElement;
  const link = $('tape-link') as HTMLInputElement;
  const setAsk = (on: boolean) => {
    if (on === askOpen) return;
    askOpen = on;
    ask.classList.toggle('hidden', !on);
    player.setEnabled(!on);
    $('tape-error').textContent = '';
    if (on) {
      link.value = '';
      document.exitPointerLock?.();
      // il tasto che l'ha aperto non deve finire scritto nel campo
      setTimeout(() => link.focus());
    } else {
      link.blur();
      d.canvas.requestPointerLock?.()?.catch?.(() => {});
    }
  };
  ask.addEventListener(
    'submit',
    (e) => {
      e.preventDefault();
      const id = youtubeId(link.value);
      if (!id) {
        $('tape-error').textContent = L(
          'Non sembra un link di YouTube.',
          'That doesn’t look like a YouTube link.',
        );
        return;
      }
      car.playTape(id);
      setAsk(false);
    },
    opts,
  );
  // la canzone da file: si carica sul server, che la fa partire per tutti
  const pickFile = $('tape-file') as HTMLInputElement;
  const pickBtn = $('tape-pick') as HTMLButtonElement;
  pickBtn.addEventListener('click', () => pickFile.click(), opts);
  pickFile.addEventListener(
    'change',
    async () => {
      const f = pickFile.files?.[0];
      pickFile.value = ''; // così si può riscegliere lo stesso
      if (!f) return;
      const say = (t: string) => ($('tape-error').textContent = t);
      if (f.size > TAPE_MAX_MB * 1024 * 1024)
        return say(
          L(`Troppo grande: al massimo ${TAPE_MAX_MB} MB.`, `Too big: ${TAPE_MAX_MB} MB at most.`),
        );
      say('');
      pickBtn.disabled = true;
      pickBtn.textContent = L('RIAVVOLGO IL NASTRO…', 'REWINDING THE TAPE…');
      try {
        const r = await fetch('/api/tape', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-Key': net.key,
            'X-Name': encodeURIComponent(f.name),
          },
          body: f,
          signal: abort.signal,
        });
        if (r.ok) setAsk(false);
        else
          say(
            pick(
              ((await r.json().catch(() => null)) as { error?: Txt | string } | null)?.error ??
                L('Il file non è arrivato: riprova.', 'The file didn’t arrive: try again.'),
            ),
          );
      } catch {
        say(L('Il file non è arrivato: riprova.', 'The file didn’t arrive: try again.'));
      }
      pickBtn.disabled = false;
      pickBtn.textContent = L('♫ SCEGLI UN FILE', '♫ PICK A FILE');
    },
    opts,
  );
  $('tape-no').addEventListener('click', () => setAsk(false), opts);
  // mentre si scrive, i tasti restano nel foglietto: niente clacson né marce
  for (const t of ['keydown', 'keyup'] as const)
    ask.addEventListener(
      t,
      (e) => {
        e.stopPropagation();
        if ((e as KeyboardEvent).code === 'Escape') setAsk(false);
      },
      opts,
    );

  // ---- messaggi dal server ----
  const off = net.on((msg: ServerMessage) => {
    switch (msg.t) {
      case 'resident': {
        residents.set(msg.apt, msg.level);
        // msg.apt è chi si è svegliato: nelle villette anche «casa~posto» (residentKey)
        const s = loot.apartments().find((a) => a.id === aptOfKey(msg.apt));
        const kind = residents.kindOf(msg.apt);
        if (!s || !kind) break;
        const p = player.feet;
        const near =
          s.bounds.distanceToPoint(p) < 4 &&
          (Math.abs(p.y - s.bounds.min.y) < 2 || (!!s.levels && p.y < s.bounds.max.y));
        // chi è in braccio, steso o morto non dice niente
        if (!near || ['in-braccio', 'a-terra', 'morto'].includes(residents.modeOf(msg.apt) ?? ''))
          break;
        const awake = residents.awakeIn(msg.apt);
        if (msg.level === 1)
          toast(
            awake
              ? L(
                  'I passi si fermano. Ha sentito qualcosa…',
                  'The footsteps stop. They heard something…',
                )
              : L(
                  'Qualcuno si gira nel letto. Si accende una luce…',
                  'Someone turns over in bed. A light comes on…',
                ),
          );
        else if (msg.level === 2) toast(pickLine(RESIDENT_LINES[kind]!));
        else
          toast(
            awake
              ? L('Ricomincia a girare per casa.', 'They start wandering around the flat again.')
              : L('Si è riaddormentato.', 'They fell back asleep.'),
          );
        break;
      }
      case 'shot':
        onShot(
          msg.weapon,
          new THREE.Vector3(...msg.from),
          new THREE.Vector3(...msg.to),
          msg.hits,
          msg.by,
          msg.quiet,
        );
        break;
      case 'disarmed':
        traps.disarm(msg.apt, msg.n);
        if (msg.by === net.selfId) {
          sfx.pickup();
          toast(
            msg.trap === 'cane'
              ? L('Scodinzola. Siete amici per la vita.', 'It wags its tail. Friends for life.')
              : L(`Disarmata: ${TRAP_NAME[msg.trap]}.`, `Disarmed: ${TRAP_NAME[msg.trap]}.`),
          );
        }
        break;
      case 'phone':
        phones.smash(msg.apt);
        if (msg.by === net.selfId)
          toast(
            L(
              'Il telefono è in mille pezzi. Da qui non chiama più nessuno.',
              'The phone is in a thousand pieces. Nobody’s calling from here any more.',
            ),
          );
        break;
      case 'opened': {
        if (msg.secret === 'combinazione') {
          sfx.secret(msg.by === net.selfId ? undefined : villas.of(msg.apt)?.calendar?.toArray());
          toast(
            L(
              `Dietro il calendario c’è scritto a matita: ${COMBO}. È la combinazione della cassaforte.`,
              `Pencilled behind the calendar: ${COMBO}. It’s the combination of the safe.`,
            ),
          );
          break;
        }
        const at = secrets.open(msg.apt, msg.secret) ?? places.onSafe(msg.apt);
        loot.onOpened(msg.apt);
        if (at) sfx.secret(msg.by === net.selfId ? undefined : [at.x, at.y, at.z]);
        break;
      }
      case 'tank': {
        aquariums.smash(msg.apt);
        if (msg.by === net.selfId) {
          // vetri e acqua: più di una bottiglia, meno di uno sparo
          makeNoise(12, 'acquario');
          toast(
            L(
              'L’acquario è andato. Acqua dappertutto, e i pesci che saltano sul pavimento.',
              'The aquarium’s gone. Water everywhere, fish flapping on the floor.',
            ),
          );
        }
        break;
      }
      case 'rummaged': {
        const at = drawers.open(msg.apt, msg.n);
        loot.onOpened(msg.apt);
        if (at) sfx.drawer(msg.by === net.selfId ? undefined : [at.x, at.y, at.z]);
        break;
      }
      case 'lobby':
        wardrobe?.refresh();
        market?.refresh();
        clothes?.refresh();
        arms?.refresh();
        break;
      case 'rmode':
        residents.setMode(msg.apt, msg.state);
        if (msg.by === net.selfId && msg.state?.mode === 'legato')
          toast(
            L(
              'Legato come un salame. Questo non chiama nessuno.',
              'Trussed up like a salami. This one won’t call anybody.',
            ),
          );
        break;
      case 'walker': {
        // un passante o un randagio investito: sangue, dove è finito il suo corpo (lo mette giù main.ts, qui dopo)
        const push = new THREE.Vector3(...msg.push);
        const key = bodyKey(msg.stray ? 'randagio' : 'passante', msg.i);
        queueMicrotask(() => {
          const rag = d.street.get(key);
          if (rag) gunfx.runOver(rag.torso.clone(), push);
        });
        break;
      }
      case 'cry': {
        d.cribs.cry(msg.key, msg.secs);
        const at = d.cribs.where(msg.key);
        // secs 0: ha smesso (piombini)
        if (msg.secs > 0 && at && at.distanceTo(player.feet) < 12)
          toast(L('Un bambino si mette a piangere. Forte.', 'A baby starts crying. Loudly.'));
        break;
      }
      case 'body':
        lift.onBody(msg.body, msg.state, msg.by);
        if (msg.state?.dead) {
          const { kind, id } = bodyOfKey(msg.body);
          if (kind === 'milite') militia.stun(id, 1, true);
          bleedOut(msg.body, msg.state.pos);
        }
        break;
      case 'hurl':
        lift.onHurl(msg);
        if (msg.body === bodyKey('compagno', net.selfId) && down) {
          down.t = 0;
          down.from = null;
        }
        if (msg.body.startsWith('milite:')) militia.stun(bodyOfKey(msg.body).id, STUN_MS / 1000);
        break;
      case 'trap': {
        const who = others.find((p) => p.id === msg.by);
        traps.spring(msg.apt, msg.n, msg.by === net.selfId ? feetPos() : who?.pos);
        if (msg.trap === 'mina') {
          blast(traps.posOf(msg.apt, msg.n), msg.by);
          break;
        }
        if (REUSABLE_TRAPS.includes(msg.trap)) {
          if (msg.by === net.selfId)
            toast(
              msg.trap === 'vetri'
                ? L(
                    'CRIC CROC. Vetri per terra: i vicini hanno sentito.',
                    'CRUNCH. Glass on the floor: the neighbours heard.',
                  )
                : L('L’asse scricchiola.', 'The floorboard creaks.'),
            );
          break;
        }
        if (msg.by === net.selfId && !['topi', 'corrente', 'tagliola'].includes(msg.trap))
          toast(
            L(
              `Hai fatto scattare ${TRAP_NAME[msg.trap]}! L’ha sentito tutto il palazzo.`,
              `You set off ${TRAP_NAME[msg.trap]}! The whole block heard it.`,
            ),
          );
        break;
      }
      case 'snapshot':
        others = msg.players;
        remotes.apply(
          msg.players.filter(
            (p) =>
              !p.arrested &&
              !p.hidden &&
              !msg.car.seats.includes(p.id) &&
              msg.moped.rider !== p.id &&
              msg.sidecar?.rider !== p.id &&
              !msg.rides?.some((r) => r.rider === p.id),
          ),
        );
        if (sidecar && msg.sidecar?.apt === sidecar.apt)
          sidecar.apply(msg.sidecar, msg.players, msg.now);
        jobs.snapshot(msg.rides, msg.players, msg.now);
        militia.applySnapshot(msg.npcs);
        office.setClock(msg.now);
        office.apply(msg.office);
        bank.snapshot(msg.bank);
        lift.applySnapshot(msg.players);
        alarm = msg.alarm;
        break;
      case 'heistSetup':
        toast(
          jobs.message(
            msg,
            msg.by === net.selfId
              ? L('Tu', 'You')
              : (others.find((p) => p.id === msg.by)?.name ?? L('Qualcuno', 'Someone')),
          ),
        );
        break;
      case 'heist':
      case 'heistDoor':
      case 'heistShot':
      case 'heistWave':
      case 'heistPhoto':
      case 'heistOut':
        bank.message(msg);
        if (heistDown() && !down) {
          player.setRide(null);
          fallMe(new THREE.Vector3(Math.sin(player.yaw) * 2, 1.5, Math.cos(player.yaw) * 2), true);
        }
        break;
      case 'partyCaos':
        sfx.scream(msg.at);
        if (party)
          toast(
            L(
              'Rissa alla festa di nozze! La musica tace.',
              'A brawl at the wedding! The music stops.',
            ),
          );
        break;
      case 'shout': {
        sfx.shout(msg.pos);
        const dist = Math.hypot(msg.pos[0] - player.feet.x, msg.pos[2] - player.feet.z);
        if (dist < 45) toast(pickLine(SHOUTS));
        break;
      }
      case 'gate': {
        villaGates.sync(net.world.gates, partyApt);
        const at = villaGates.lockOf(msg.apt);
        if (at) sfx.chain([at.x, at.y, at.z]);
        if (msg.by === net.selfId)
          toast(
            L(
              'La catena cade. Il cancello è aperto: si entra anche in macchina.',
              'The chain drops. The gate is open: the car can get in too.',
            ),
          );
        break;
      }
      case 'barricade': {
        // la barricata della scala crollata viene giù: la vedono tutti sfondata, e la milizia ora sale
        barricades.sync(net.world.barricades);
        d.nav.setGate(msg.bi, true);
        const at = barricades.at(msg.bi);
        if (at) sfx.barricade([at.x, at.y + 1, at.z]);
        if (msg.by === net.selfId)
          toast(
            L(
              'La barricata viene giù. Su per le macerie, a mani vuote.',
              'The barricade comes down. Up the rubble, empty-handed.',
            ),
          );
        else if (at && at.distanceTo(player.feet) < 30)
          toast(
            L(
              'Da qualche parte sulle scale viene giù una barricata.',
              'Somewhere up the stairs a barricade comes crashing down.',
            ),
          );
        break;
      }
      case 'guard': {
        guards?.wake(msg.apt, msg.aim);
        if (msg.aim === net.selfId) toast(guards!.warning());
        else if (msg.by === net.selfId)
          toast(
            L(
              'Nel capanno dormiva il nonno: ora grida «Hoţii!» e la casa si sveglia.',
              'Grandpa was sleeping in the shed: now he yells «Thieves!» and the house wakes up.',
            ),
          );
        break;
      }
      case 'officeShot': {
        // una guardia dell'ufficio ha sparato: lampo e botto per tutti
        const from = office.muzzle(msg.g);
        const who =
          msg.target === net.selfId ? player.feet : others.find((p) => p.id === msg.target);
        const aim = who
          ? new THREE.Vector3(...(who instanceof THREE.Vector3 ? who.toArray() : who.pos))
          : null;
        if (from && aim) {
          aim.y += 1.1;
          if (!msg.hit)
            aim.add(
              new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5),
            );
          const to = from.clone().add(aim.clone().sub(from).normalize().multiplyScalar(30));
          sfx.gunshot(from.toArray() as Vec3, true);
          gunfx.shot('pistola', from, msg.hit ? aim : to, () => from, null);
          if (msg.hit) gunfx.blood(aim, aim.clone().sub(from).normalize(), 1);
          if (from.distanceTo(camera.position) < 12) d.glitch(0.35);
        }
        if (msg.target === net.selfId && !msg.hit)
          toast(L('La guardia ti ha mancato! Via, via!', 'The guard missed you! Move, move!'));
        break;
      }
      case 'officeOut': {
        // di giorno nessuno va in cella: giù, e poi ci si risveglia alla base (il server ha già detto quanto costa)
        if (msg.id !== net.selfId) break;
        view.weapon = null;
        const f = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        fallMe(f.multiplyScalar(msg.why === 'sparato' ? -3 : 1).setY(1.5));
        d.glitch(0.8);
        officeHome = performance.now() + 4000;
        break;
      }
      case 'guardShot': {
        guards?.shot(msg.apt);
        const from = guards?.muzzle(msg.apt);
        const who =
          msg.target === net.selfId ? player.feet : others.find((p) => p.id === msg.target);
        const aim = who
          ? new THREE.Vector3(...(who instanceof THREE.Vector3 ? who.toArray() : who.pos))
          : null;
        if (from && aim) {
          aim.y += 1.1;
          if (!msg.hit)
            aim.add(
              new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5),
            );
          const to = from.clone().add(aim.clone().sub(from).normalize().multiplyScalar(30));
          sfx.shotgun(from.toArray() as Vec3, true);
          gunfx.shot('fucile', from, msg.hit ? aim : to, () => from, null);
          if (msg.hit) gunfx.blood(aim, aim.clone().sub(from).normalize(), 1.5);
          if (from.distanceTo(camera.position) < 12) d.glitch(0.35);
        }
        if (msg.target === net.selfId && !msg.hit)
          toast(L('Ti ha mancato! Via, via!', 'Missed you! Move, move!'));
        break;
      }
      case 'porter': {
        // la portinaia alza la cornetta: lo vedono tutti, e fra poco arriva la chiamata (room.porter)
        if (!porters) break;
        porters.calling(msg.bi);
        // il prete non telefona: suona la campana, e la sente mezza Navi
        if (placeOfKeeper(msg.bi) === 'chiesa') sfx.bell(places.bell().toArray() as Vec3);
        if (msg.by === net.selfId) toast(porters.lines.seen(msg.bi));
        else
          toast(
            porters.lines.other(
              others.find((p) => p.id === msg.by)?.name ?? L('qualcuno', 'someone'),
              msg.bi,
            ),
          );
        break;
      }
      case 'blame': {
        // di chi è la colpa: lo leggono tutti, col nome di chi è stato
        const name = others.find((p) => p.id === msg.by)?.name ?? L('Qualcuno', 'Someone');
        toast(blameText(name, msg.what, msg.who));
        break;
      }
      case 'call':
        militia.onCall(msg.id, msg.pos);
        calledUntil = performance.now() + 12000;
        toast(
          L(
            'Qualcuno ha chiamato la milizia! Arriva tra poco.',
            'Someone called the police! They’ll be here soon.',
          ),
        );
        d.glitch(0.3);
        break;
      case 'fall': {
        if (msg.id === net.selfId) break;
        const who = others.find((p) => p.id === msg.id);
        const rag = createRagdoll(
          d.phys,
          d.scene,
          new THREE.Vector3(...msg.pos),
          msg.yaw,
          lookOf(msg.id, who?.role ?? null),
          new THREE.Vector3(...msg.push),
        );
        ragdolls.push({ r: rag, t: 0, id: msg.id, life: DOWN_TIME + 0.2 });
        remotes.knockDown(msg.id, DOWN_TIME);
        sfx.drop(msg.pos);
        break;
      }
      case 'resShot': {
        // l'abitante armato ha sparato: lampo e botto per tutti, chi è preso è morto (lo dice 'arrested')
        const from = residents.muzzle(msg.apt);
        const who =
          msg.target === net.selfId ? player.feet : others.find((p) => p.id === msg.target);
        const aim = who
          ? new THREE.Vector3(...(who instanceof THREE.Vector3 ? who.toArray() : who.pos))
          : null;
        if (from && aim) {
          aim.y += 1.1;
          const weapon =
            rollApartment(net.world.lootSeed, msg.apt).armed === 'fucileCaccia'
              ? 'fucile'
              : 'pistola';
          if (!msg.hit)
            aim.add(
              new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5),
            );
          const to = from.clone().add(aim.clone().sub(from).normalize().multiplyScalar(30));
          if (weapon === 'fucile') sfx.shotgun(from.toArray() as Vec3, true);
          else sfx.gunshot(from.toArray() as Vec3, true);
          gunfx.shot(weapon, from, msg.hit ? aim : to, () => from, null);
          if (msg.hit)
            gunfx.blood(aim, aim.clone().sub(from).normalize(), weapon === 'fucile' ? 1.5 : 1);
          if (from.distanceTo(camera.position) < 12) d.glitch(0.35);
        }
        if (msg.target === net.selfId) {
          if (!msg.hit) toast(L('Ti ha mancato! Via, via!', 'Missed you! Move, move!'));
        }
        break;
      }
      case 'whack': {
        const push = new THREE.Vector3(...msg.push);
        if (msg.target === net.selfId) fallMe(push);
        else if (isHost()) militia.knock(msg.target, push);
        break;
      }
      case 'arrested': {
        const who = others.find((p) => p.id === msg.id);
        if (msg.id === net.selfId) {
          arrested = true;
          if (down) {
            down.rag.dispose();
            down = null;
          }
          arrestT = 0;
          holdE = false;
          setInv(false);
          setAsk(false);
          document.exitPointerLock?.();
          hideout = null;
          $('closet').classList.remove('on');
          stealth.classList.remove('on');
          if (player.riding) player.setRide(null);
          // preso in sella: qui non si scende più dopo (il corpo non c'è, e toccarlo ferma tutta la fisica)
          onMoped = onSidecar = chase = false;
          moped.showSelf = false;
          if (ridden) ridden.showSelf = false;
          moped.controls = false;
          player.dispose();
          inv.clear();
          grab.clear();
          view.dispose();
          clayShared.uSpotCol.value.set(0, 0, 0);
          ragdollFor(msg.id, feetPos(), player.yaw, role, msg.dead);
          deadMe = !!msg.dead;
          const shot = deadMe && msg.by.startsWith('abitante:');
          arrestTitle.textContent = shot
            ? L('SPARATO', 'SHOT')
            : deadMe
              ? L('SALTATO IN ARIA', 'BLOWN UP')
              : L('ARRESTATO', 'ARRESTED');
          $('arrest-sub').textContent = shot
            ? L(
                'Chi abitava lì aveva un’arma, e la mira buona. Aspetta l’alba.',
                'Whoever lived there had a gun, and good aim. Wait for dawn.',
              )
            : deadMe
              ? L(
                  'Di te resta una scarpa. Aspetta l’alba.',
                  'All that’s left of you is a shoe. Wait for dawn.',
                )
              : L('La milizia ti ha preso. Aspetta l’alba.', 'The police got you. Wait for dawn.');
          d.glitch(1);
          sfx.drop();
          if (!msg.dead) sfx.cuffs();
          $('arrest').classList.remove('hidden');
        } else {
          ragdollFor(msg.id, msg.pos, who?.yaw ?? 0, who?.role ?? null, msg.dead);
          sfx.drop(msg.pos);
          if (!msg.dead) sfx.cuffs(msg.pos);
        }
        break;
      }
      case 'elevator':
        elevator?.set(msg.elevator);
        // il motore e le porte di ferro si sentono per tutte le scale: la colpa è di chi l'ha chiamato
        if (msg.by === net.selfId && !isDay) makeNoise(6, 'ascensore');
        break;
      case 'door': {
        loot.onDoor(msg.door);
        // entrato in una villetta dalla finestrella: nessuna porta si è aperta
        if (msg.quiet) break;
        const apt = loot.apartments().find((a) => a.id === msg.door);
        const place = places.onDoor(msg.door) ?? annexes.onDoor(msg.door);
        if (place) sfx.doorOpen(msg.by === net.selfId ? undefined : (place.toArray() as Vec3));
        if (msg.door === OFFICE_APT)
          sfx.doorOpen(
            msg.by === net.selfId
              ? undefined
              : [OFFICE_DOOR.x, city.heightAt(OFFICE_DOOR.x, OFFICE_DOOR.z) + 1, OFFICE_DOOR.z],
          );
        // le blindate il Forte le butta giù; tutte le altre si aprono
        const by = msg.by === net.selfId ? role : others.find((p) => p.id === msg.by)?.role;
        if (apt)
          sfx[apt.lock === 2 && by === 'forte' ? 'doorKick' : 'doorOpen'](
            msg.by === net.selfId
              ? undefined
              : [apt.doorCenter.x, apt.doorCenter.y, apt.doorCenter.z],
          );
        if (msg.by === net.selfId) {
          d.glitch(0.35);
          makeNoise(apt && apt.lock === 2 && role === 'forte' ? 14 : 5, 'porta');
        }
        break;
      }
      case 'item': {
        loot.onItem(msg.item, msg.state);
        if (msg.by !== net.selfId) break;
        const kind = loot.kindOf(msg.item);
        if (msg.state?.at === 'held' && kind) {
          const at = reaching.get(msg.item) ?? player.feet.clone();
          reaching.delete(msg.item);
          sfx.pickup();
          if (isHeavy(kind)) {
            // si trascina: niente tasche
            grab.grab(msg.item, kind, at, player.yaw);
            toast(
              L(
                `${ITEMS[kind].name}: trascinalo · E molla · click lo lancia`,
                `${ITEMS[kind].name}: drag it · E let go · click throws it`,
              ),
            );
          } else {
            // si mette a mano in una borsa
            inv.offer(msg.item, kind);
            if (!invOpen) setInv(true);
          }
          refreshCarry();
        } else if (msg.state?.at !== 'held') {
          if (msg.state?.at === 'moped' && kind) {
            sfx.heave(feetPos());
            toast(
              L(
                `${ITEMS[kind].name}: legato con gli elastici. Se Fred cade, vola via.`,
                `${ITEMS[kind].name}: strapped down. If Fred crashes, it flies off.`,
              ),
            );
          }
          if (msg.state?.at === 'world') {
            if (kind && !isHeavy(kind)) sfx.place(msg.state.pos);
            else sfx.drop(msg.state.pos);
            if (kind && !isHeavy(kind)) makeNoise(1, 'roba');
          }
          inv.remove(msg.item);
          grab.forget(msg.item);
          refreshCarry();
        }
        break;
      }
      case 'ate':
        if (msg.id === net.selfId) perks.apply(msg.what);
        else perks.heard(msg.what, msg.pos);
        break;
      case 'stashValue':
        sfx.stash();
        toast(L(`Nella base: ${msg.value} lei di roba`, `At the base: ${msg.value} lei of stuff`));
        break;
      case 'toast':
        toast(pick(msg.text));
        break;
      case 'error':
        toast(pick(msg.message));
    }
  });

  const holdAt = new THREE.Vector3();
  const holdDir = new THREE.Vector3();
  // click con qualcosa di pesante in mano: lo lancia (e chi lancia un televisore si fa sentire)
  addEventListener(
    'mousedown',
    (e) => {
      if (!enabled || invOpen || arrested || e.button !== 0) return;
      // col controller (grilletto destro) il mouse può non essere catturato
      if (document.pointerLockElement !== d.canvas && !fromPad(e)) return;
      if (lift.held) {
        // lancia solo il Forte; gli altri, col bambino in braccio, il clic non fa niente
        if (!isStrong()) return;
        lift.hurl(camera.getWorldDirection(holdDir));
        refreshCarry();
        return;
      }
      if (!grab.held && view.weapon) {
        trigger = true;
        return fire();
      }
      if (!grab.held) return;
      camera.getWorldDirection(holdDir);
      const force = role === 'forte' ? 17 : 6;
      grab.release(
        holdDir
          .clone()
          .multiplyScalar(force * 15)
          .setY(holdDir.y * force * 15 + 20),
      );
      refreshCarry();
    },
    opts,
  );

  // ---- armi dell'Armato: Q le cambia, clic spara; i colpi della notte li conta anche il server ----
  const ammo: Record<Weapon, number> = {
    pistola: WEAPONS.pistola.ammo,
    fucile: WEAPONS.fucile.ammo,
    piombini: WEAPONS.piombini.ammo,
    pistola9: WEAPONS.pistola9.ammo,
    mitra9: WEAPONS.mitra9.ammo,
  };
  /** le 9mm del colpo: quanti colpi restano nel caricatore */
  const magazine = { pistola9: WEAPONS.pistola9.clip, mitra9: WEAPONS.mitra9.clip };
  const reload9 = () => {
    const w = view.weapon;
    if (w !== 'pistola9' && w !== 'mitra9') return;
    const left = Math.min(WEAPONS[w].clip, ammo[w]);
    if (magazine[w] >= left || performance.now() < readyAt) return;
    readyAt = performance.now() + WEAPONS[w].reload * 1000;
    magazine[w] = left;
    view.reload(WEAPONS[w].reload);
    sfx.reload();
  };
  /** il grilletto della mitraglietta tenuto giù */
  let trigger = false;
  addEventListener('mouseup', () => (trigger = false), opts);
  /** cartucce in canna alla doppietta, e quando l'arma è di nuovo pronta */
  let barrels = WEAPONS.fucile.clip;
  let readyAt = 0;
  /** la doppietta è aperta: readyAt è la fine della ricarica */
  let reloading = false;
  const gunDir = new THREE.Vector3();
  const gunAt = new THREE.Vector3();
  const gunSide = new THREE.Vector3();
  const gunfx = createGunFx(d.scene, d.phys);
  /** quando cadono i bossoli della doppietta che si apre */
  let shellsIn = 0;
  const bank = createBank({
    scene: d.scene,
    phys: d.phys,
    isDay,
    state: heist ? net.world.heist : undefined,
    prep: () => net.lobby.gang.heist,
    now: () => d.car.serverNow(),
    heightAt: city.heightAt,
    others: () => others,
    car: () => car.position,
    hut: bridge.hut,
    gunfx,
    blocked: sightBlocked,
    send: (act) => {
      // prima la posizione: il server controlla che si sia lì davanti
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: null });
      net.send({ t: 'heist', act });
    },
    toast,
    glitch: d.glitch,
    teleport: (x, y, z, yaw) => player.teleport(x, y, z, yaw),
    refill: () => {
      const full = ammo.pistola9 >= WEAPONS.pistola9.ammo && ammo.mitra9 >= WEAPONS.mitra9.ammo;
      if (full) return toast(L('Hai già tutte le munizioni.', 'You’re already fully stocked.'));
      ammo.pistola9 = WEAPONS.pistola9.ammo;
      ammo.mitra9 = WEAPONS.mitra9.ammo;
      sfx.reload();
      toast(L('Munizioni piene.', 'Ammo refilled.'));
    },
  });
  const heistHud = heist ? createHeistHud() : null;
  const heistMusic = heist ? createHeistMusic() : null;
  /** nelle notti normali e di giorno: il setup che si segue */
  const hintHud = heist ? null : createHintHud();
  const guide = createGuide({
    isDay,
    selfId: net.selfId,
    lobby: () => net.lobby,
    world: net.world,
    board: city.boardPoint,
    stash: city.stashPoint,
    car: () => car.position,
    homes,
    isOpen: city.isOpen,
    canClose,
  });
  /** il fuoco amico e le guardie: a terra finché un compagno non mi rialza */
  const heistDown = () => heist && !!bank.state?.men[net.selfId]?.down;
  const ammoText = (w: Weapon) =>
    w === 'fucile'
      ? L(
          `${barrels} in canna, ${ammo.fucile - barrels} in tasca`,
          `${barrels} loaded, ${ammo.fucile - barrels} in your pocket`,
        )
      : w === 'piombini'
        ? L(`${ammo.piombini} piombini`, `${ammo.piombini} BBs`)
        : L(`${ammo[w]} colpi`, `${ammo[w]} rounds`);
  /** tutti quelli che potrei prendere: agenti, abitanti, cani, passanti, compagni */
  const shotTargets = (bb = false): ShotTarget[] => [
    ...militia.shotTargets(),
    ...residents.shotTargets().map((r) => ({
      hit: { who: 'resident' as const, apt: r.apt },
      parts: r.parts,
      slack: residents.rag(r.apt) ? 0.25 : undefined,
    })),
    ...traps.dogsUp().map((g) => ({
      hit: { who: 'dog' as const, apt: g.apt },
      parts: placed(DOG_UP, g.pos, g.yaw),
    })),
    ...traps
      .dogsDown()
      .filter((g) => !net.world.bodies[bodyKey('cane', g.apt)]?.dead)
      .map((g) => ({
        hit: { who: 'dog' as const, apt: g.apt },
        parts: g.rag.capsules(),
        slack: 0.25,
      })),
    ...d.street.targets((key) => !!net.world.bodies[key]?.dead),
    ...(party?.targets((key) => !!net.world.bodies[key]?.dead) ?? []),
    ...(porters?.targets((key) => !!net.world.bodies[key]?.dead) ?? []),
    ...office.targets(),
    ...bank.targets(),
    ...d.cribs.targets(bb),
    ...others
      .filter(
        (p) =>
          p.id !== net.selfId &&
          !p.arrested &&
          !p.down &&
          !p.hidden &&
          p.pos[1] > -50 &&
          car.seatOf(p.id) < 0,
      )
      .map((p) => ({
        hit: { who: 'player' as const, id: p.id },
        parts: placed(p.crouch ? CROUCHED : STANDING, new THREE.Vector3(...p.pos), p.yaw),
      })),
  ];
  /** chi è morto ha già la sua pozza */
  const pools = new Set<string>();
  const bleedOut = (key: string, pos?: Vec3, quick = false) => {
    if (!pos || pools.has(key)) return;
    pools.add(key);
    gunfx.pool(new THREE.Vector3(...pos), quick);
  };
  /** ho ancora colpi silenziati, e serve ancora stare zitti */
  const silent = () => !!bank.me?.quiet && !bank.state?.loud;
  function fire() {
    const w = view.weapon;
    const now = performance.now();
    if (!w || now < readyAt) return;
    if (ammo[w] <= 0) {
      sfx.dry();
      toast(
        w === 'fucile'
          ? L('Cartucce finite.', 'Out of shells.')
          : w === 'piombini'
            ? L('Piombini finiti.', 'Out of BBs.')
            : L('Caricatore vuoto.', 'Magazine empty.'),
      );
      return;
    }
    if (w === 'pistola9' || w === 'mitra9') {
      // caricatore vuoto: si cambia da solo
      if (magazine[w] <= 0) return reload9();
      magazine[w]--;
    }
    ammo[w]--;
    reloading = false;
    // col grilletto limato di Prigozhin, metà tempo fra un colpo e l'altro e per ricaricare (Phil, 16 dicembre)
    const pace = gunPace(gearOf(net.lobby.gang, net.selfId));
    readyAt = now + (w === 'fucile' ? 350 : w === 'mitra9' ? 85 : 220) * pace;
    if (w === 'fucile' && --barrels <= 0) {
      // due canne, poi si apre la bascula e si ricarica
      barrels = Math.min(WEAPONS.fucile.clip, ammo.fucile);
      if (barrels) {
        readyAt = now + WEAPONS.fucile.reload * 1000 * pace;
        reloading = true;
        sfx.reload();
        view.reload(WEAPONS.fucile.reload * pace);
        shellsIn = 0.22;
      }
    }
    const from = camera.getWorldPosition(new THREE.Vector3());
    camera.getWorldDirection(gunDir);
    const dist = d.phys.ray(from, gunDir, WEAPONS[w].range, player.collider);
    const to = from.clone().addScaledVector(gunDir, dist);
    const shotgun = w === 'fucile';
    view.recoil();
    const bb = w === 'piombini';
    const smg = w === 'mitra9';
    player.recoil(
      shotgun ? 0.19 : bb ? 0.02 : smg ? 0.022 : 0.065,
      shotgun ? 0.05 : bb ? 0.004 : smg ? 0.006 : 0.014,
    );
    const hits = pickHits(w, from, to, shotTargets(bb), (a, b, margin) =>
      d.phys.blocked(a, b, margin, player.collider),
    );
    net.send({
      t: 'shot',
      weapon: w,
      from: from.toArray() as Vec3,
      to: to.toArray() as Vec3,
      hits,
      // a piombini: chi mi vede sparare capisce che è finta
      saw: bb ? residents.witnesses(player.feet, player.crouching) : undefined,
      // il silenziatore resta avvitato finché non vi scoprono
      quiet: heist && w === 'pistola9' && silent() ? true : undefined,
    });
    bank.struck(from, to);
  }
  /** lampo e botto per tutti; chi è preso vola (stessa spinta su ogni schermo), gli agenti li stende il capo */
  function onShot(
    weapon: Weapon,
    from: THREE.Vector3,
    to: THREE.Vector3,
    hits: ShotHit[],
    by: string,
    quiet = false,
  ) {
    const mine = by === net.selfId;
    const at = mine ? undefined : (from.toArray() as Vec3);
    const shotgun = weapon === 'fucile';
    const indoor = city.inBuilding(from.x, from.z) || inBank([from.x, from.y, from.z]);
    const bb = weapon === 'piombini';
    if (quiet) sfx.silenced(at);
    else if (bb) sfx.bb(at);
    else if (shotgun) sfx.shotgun(at, indoor);
    else sfx.gunshot(at, indoor);
    if (mine) {
      // i piombini: il 30% di prima (Davide, 16 dicembre)
      makeNoise(
        (shotgun ? 45 : bb ? 1.2 : 30) * gunLoud(gearOf(net.lobby.gang, net.selfId)),
        'sparo',
      );
      // il colpo è passato per un acquario: lo dice al server chi ha sparato
      const tank = aquariums.struck(from, to);
      if (tank) net.send({ t: 'tank', apt: tank });
    }
    const near = from.distanceTo(camera.position);
    if (mine) d.glitch(shotgun ? 0.9 : bb || quiet || weapon === 'mitra9' ? 0.08 : 0.4);
    else if (!bb && near < (shotgun ? 15 : 6)) {
      d.glitch(shotgun ? 0.4 : 0.2);
      player.recoil(0, (shotgun ? 0.03 : 0.012) * (1 - near / 16));
    }
    const muzzle = () => (mine ? view.muzzle() : remotes.muzzle(by));
    gunfx.shot(
      weapon,
      from,
      to,
      muzzle,
      mine ? view.window() : muzzle(),
      mine ? player.collider : undefined,
      quiet,
    );
    const push = (p: THREE.Vector3) => shotPush(weapon, from, to, p);
    // il sangue esce dove il colpo è entrato: va guardato prima che il colpo li faccia volare
    const dir = to.clone().sub(from).normalize();
    const all = shotTargets(bb);
    for (const h of hits) {
      const same = JSON.stringify(h);
      const body = all
        .find((x) => JSON.stringify(x.hit) === same)
        ?.parts.reduce((a, b) => (b.r > a.r ? b : a));
      const mid = body
        ? body.a.clone().lerp(body.b, 0.5)
        : h.who === 'player' && h.id === net.selfId
          ? player.feet.clone().setY(player.feet.y + 1)
          : null;
      if (bb) {
        // a piombini: i cani vanno giù e restano giù; le persone urlano e basta; i bambini tornano a dormire
        if (h.who === 'dog' || h.who === 'stray') {
          if (mid) gunfx.blood(mid, dir, 0.5);
          lift.shot(
            h.who === 'dog' ? bodyKey('cane', h.apt) : bodyKey('randagio', (h as { i: number }).i),
            push,
            mine,
          );
        } else if (h.who === 'lyingKid')
          // il bambino va giù e si riaddormenta: niente sangue (il pianto lo ferma il server, con cry)
          lift.shot(h.key, push, mine);
        else if (h.who === 'player' && h.id === net.selfId)
          toast(L('Ahia! Un piombino nel sedere.', 'Ouch! A BB in the backside.'));
        else if (mid && h.who !== 'kid') sfx.scream(mid.toArray() as Vec3);
        continue;
      }
      // i bambini spariscono e basta: niente sangue (regola di Phil)
      if (mid && h.who !== 'kid' && h.who !== 'lyingKid') {
        const at = from.clone().addScaledVector(dir, mid.clone().sub(from).dot(dir));
        gunfx.blood(mid.add(at.sub(mid).clampLength(0, 0.3)), dir, shotgun ? 1.5 : 1);
      }
      if (h.who === 'player') {
        if (h.id !== net.selfId) continue;
        toast(L('Ti hanno impallinato. Fuoco amico.', 'You got peppered. Friendly fire.'));
        fallMe(push(player.feet));
      } else if (h.who === 'cop') {
        if (isHost()) militia.shoot(h.id, weapon, push);
      } else if (h.who === 'kid') {
        // i bambini non si fanno male: spariscono nel fumo rosso
        d.street.vanishKid(h.i);
      } else if (h.who === 'lyingKid') {
        // anche quelli a terra: lo fa il messaggio body del server (gone), uguale per chi arriva dopo
      } else if (h.who === 'banca') {
        // va a terra quando lo dice il server: qui si tiene da parte la spinta
        bank.push(h, push);
      } else if (h.who === 'office') {
        office.drop(h.k, push);
      } else {
        const key =
          h.who === 'resident'
            ? bodyKey('casa', h.apt)
            : h.who === 'dog'
              ? bodyKey('cane', h.apt)
              : h.who === 'guest'
                ? bodyKey('invitato', h.i)
                : h.who === 'porter'
                  ? bodyKey('portinaia', h.bi)
                  : bodyKey(h.who === 'walker' ? 'passante' : 'randagio', (h as { i: number }).i);
        lift.shot(key, push, mine);
      }
    }
    // alla festa uno sparo vicino (vero, non a piombini) fa scoppiare la rissa: lo dice chi ha sparato
    if (mine && party && !bb && !net.world.partyCaos && party.near(from))
      net.send({ t: 'partyCaos', at: from.toArray() as Vec3 });
    if (mine && hits.length && bb) {
      const dog = hits.some((h) => h.who === 'dog' || h.who === 'stray');
      const person = hits.some((h) =>
        ['resident', 'walker', 'cop', 'guest', 'porter', 'office'].includes(h.who),
      );
      if (hits.some((h) => h.who === 'lyingKid'))
        toast(
          L(
            'Ninna nanna: il bambino è tornato a dormire.',
            'Lullaby: the baby’s gone back to sleep.',
          ),
        );
      else if (dog)
        toast(
          L(
            'Un piombino in testa: il cane non si rialza.',
            'A BB to the head: the dog stays down.',
          ),
        );
      else if (person)
        toast(
          L('Urla come un matto, ma non si è fatto niente.', 'Screams like mad, but no harm done.'),
        );
    } else if (mine && hits.length && !heist)
      toast(SHOT_LINES[hits.length > 1 ? 'tanti' : hits[0]!.who]);
  }
  function updateShots(dt: number) {
    updateSmokes(dt);
    gunfx.update(dt);
    if (shellsIn > 0 && (shellsIn -= dt) <= 0) {
      const at = view.window();
      if (at) gunfx.shells(at, gunDir);
    }
    for (const f of [...flashes]) {
      f.t -= dt;
      f.obj.scale.multiplyScalar(1 + dt * 2);
      if (f.t > 0) continue;
      d.scene.remove(f.obj);
      flashes.splice(flashes.indexOf(f), 1);
    }
  }

  // ---- sigarette: B ne accende una (dura un minuto), B di nuovo la butta ----
  const SMOKE_TIME = 60;
  const cig = assetMesh('sigaretta', { fine: true });
  // all'angolo della bocca: spunta in basso, anche in macchina e con l'arma in mano
  cig.group.position.set(0.022, -0.132, -0.15);
  cig.group.rotation.set(0.14, -0.1, 0);
  cig.group.visible = false;
  camera.add(cig.group);
  let smokeLeft = 0;
  let drag = 0;
  /** prossima boccata di ognuno (id → secondi) */
  const puffIn = new Map<string, number>();
  const light = (on: boolean) => {
    if (on === smokeLeft > 0) return;
    smokeLeft = on ? SMOKE_TIME : 0;
    cig.group.visible = on;
    drag = 1.2;
    if (on) sfx.lighter();
  };
  const exhale = (at: THREE.Vector3, yaw: number, pitch = 0) => {
    const dir = new THREE.Vector3(
      -Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    );
    for (let i = 0; i < 4; i++)
      gunfx.puff(
        at.clone().addScaledVector(dir, 0.1 + i * 0.07),
        0.12 + i * 0.05,
        1.6 + i * 0.35,
        dir
          .clone()
          .multiplyScalar(0.75 - i * 0.1)
          .add(
            new THREE.Vector3(
              (Math.random() - 0.5) * 0.15,
              0.22 + i * 0.05,
              (Math.random() - 0.5) * 0.15,
            ),
          ),
      );
  };
  /** ogni fotogramma, in tutti gli stati: la mia si consuma, e chiunque fumi ogni tanto butta fuori il fumo */
  const updateSmokes = (dt: number) => {
    drag = Math.max(0, drag - dt);
    if (smokeLeft > 0) {
      smokeLeft -= dt;
      // si accorcia fumandola
      cig.group.scale.set(0.8, 0.8, 0.8 * (0.55 + 0.45 * (smokeLeft / SMOKE_TIME)));
      cig.tags['brace']!.scale.setScalar(drag > 0 ? 1.5 : 1);
      cig.group.visible = !down && !hideout && !chase && !atPanel() && !mapOn;
      if (smokeLeft <= 0 || arrested || hideout) light(false);
    }
    const who: { id: string; at: () => THREE.Vector3 | null; yaw: number; pitch?: number }[] = [];
    if (smokeLeft > 0 && !down)
      who.push({
        id: net.selfId,
        at: () => camera.position.clone().setY(camera.position.y - 0.12),
        yaw: player.yaw,
        pitch: player.pitch,
      });
    for (const p of others) {
      if (!p.smoke || p.id === net.selfId || p.arrested || p.down || p.hidden) continue;
      const seat = car.seatOf(p.id);
      who.push({
        id: p.id,
        at: () => (seat >= 0 ? car.mouth(seat) : remotes.mouth(p.id)),
        yaw: seat >= 0 ? car.yaw - Math.PI / 2 : p.yaw,
      });
    }
    for (const w of who) {
      const left = (puffIn.get(w.id) ?? 1.4) - dt;
      puffIn.set(w.id, left > 0 ? left : 4 + Math.random() * 2.5);
      if (left > 0) continue;
      if (w.id === net.selfId) drag = 0.5;
      // dentro la macchina il fumo resta nell'abitacolo: lì è la nebbia (car.smoke), non gli sbuffi
      const inCar = car.seatOf(w.id) >= 0;
      const at = inCar && player.riding ? null : w.at();
      if (at) exhale(at, w.yaw, w.pitch);
    }
    for (const id of puffIn.keys()) if (!who.some((w) => w.id === id)) puffIn.delete(id);
  };

  // ---- tasti ----
  let holdE = false;
  /** falso mentre c'è un pannello o la pausa: i tasti non fanno niente */
  let enabled = true;
  addEventListener(
    'keydown',
    (e) => {
      if (!enabled) return;
      if (arrested && (e.code === 'Space' || e.code === 'KeyD')) watching++;
      if (arrested && e.code === 'KeyA') watching--;
      if ((e.code === 'Tab' || e.code === 'KeyI') && !arrested) {
        e.preventDefault();
        setInv(!invOpen);
        return;
      }
      if (atPanel()) {
        // tenendo premuto E non deve chiudersi e riaprirsi
        if (e.code === 'KeyE' && !holdE) {
          holdE = true;
          setWardrobe(false);
          setWorkshop(false);
          setMarket(false);
          setClothes(false);
          setArms(false);
        }
        return;
      }
      if (invOpen || arrested || askOpen) return;
      // 1–5: mangia o bevi la spesa dello Sputnik (l'ordine del listino); il server toglie il pezzo
      const eat = e.code.startsWith('Digit') ? GROCERY_IDS[Number(e.code.slice(5)) - 1] : undefined;
      if (eat && !e.repeat) {
        if (net.lobby.gang.pantry?.[net.selfId]?.[eat]) net.send({ t: 'eat', what: eat });
        else toast(L(`Non hai ${GROCERIES[eat].name}`, `You have no ${GROCERIES[eat].name}`));
        return;
      }
      if (e.code === 'KeyY' && player.riding && !hideout) {
        const seat = car.seatOf(net.selfId);
        if (seat === 0 || seat === 1) setAsk(true);
        return;
      }
      if (heist && e.code === 'KeyQ' && !player.riding && !down) {
        // la 9mm; l'Armato poi la mitraglietta; poi mani libere
        const gunner = bank.me?.role === 'armato';
        const w = !view.weapon
          ? 'pistola9'
          : view.weapon === 'pistola9' && gunner
            ? 'mitra9'
            : null;
        view.weapon = w;
        if (w) sfx.cock(false);
        else sfx.pickup();
        return;
      }
      if (heist && e.code === 'KeyR') return reload9();
      // di giorno l'arma si tira fuori solo dentro l'ufficio NAVI (Davide, 19 dicembre)
      if (
        e.code === 'KeyQ' &&
        role === 'armato' &&
        (!isDay || inOffice(feetPos())) &&
        !player.riding
      ) {
        // l'arma di stanotte (una sola, scelta all'armadio) o mani libere
        const w = view.weapon ? null : weaponOf(gear);
        view.weapon = w;
        if (w) sfx.cock(w === 'fucile');
        else sfx.pickup();
        toast(
          w === 'piombini'
            ? L(
                `${WEAPONS[w].name}: ${ammoText(w)}. Fa solo «pof»: uccide i cani, le persone urlano.`,
                `${WEAPONS[w].name}: ${ammoText(w)}. Just a «pop»: kills dogs, people only scream.`,
              )
            : w
              ? L(
                  `${WEAPONS[w].name}: ${ammoText(w)}. Fa un casino tremendo.`,
                  `${WEAPONS[w].name}: ${ammoText(w)}. It makes a terrible racket.`,
                )
              : L('Mani libere.', 'Hands free.'),
        );
        return;
      }
      // Z: mi butto a terra (in macchina Z scala marcia: lì fallMe non fa niente)
      if (e.code === 'KeyZ' && !e.repeat && !hideout) {
        const f = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        fallMe(f.multiplyScalar(2.5).setY(1.5), true);
        return;
      }
      if (e.code === 'KeyM') {
        mapOn = !mapOn;
        // le soffiate comprate di giorno compaiono subito
        if (mapOn && isDay)
          tips = tipsFor(net.lobby.gang, lootSeedFor(net.lobby.gang), loot.apartments());
        sfx.map(mapOn);
        return;
      }
      if (e.code === 'KeyE') {
        if (!holdE) pressE();
        holdE = true;
      }
      if (e.code === 'KeyB' && !e.repeat && !hideout && !down) light(smokeLeft <= 0);
      if (e.code === 'KeyV' && player.riding && !hideout) {
        chase = !chase;
        chaseCam.fresh = true;
        // il pupazzo da vedere sta sul mezzo dove sono: motorino, moto, furgone o auto da rubare, macchina
        if (onMoped) d.moped.showSelf = chase;
        else if (onSidecar && ridden) ridden.showSelf = chase;
        else car.showSelf = chase;
      }
      if (e.code === 'KeyG' && (grab.held || lift.held)) {
        if (!lift.hurl()) grab.release();
        refreshCarry();
      }
      if (e.code === 'KeyR' && !e.repeat && !mapOn && !player.riding && !hideout && !down) {
        if (lift.hurl()) refreshCarry();
        else if (liftable) {
          if (grab.held) toast(L('Hai già le mani occupate', 'Your hands are already full'));
          else if (lift.wait > 0)
            toast(
              L(
                `Hai il fiatone: ancora ${Math.ceil(lift.wait)} secondi.`,
                `You’re out of breath: ${Math.ceil(lift.wait)} more seconds.`,
              ),
            );
          else {
            view.weapon = null;
            lift.take(liftable.key);
          }
        }
      }
    },
    opts,
  );
  addEventListener(
    'keyup',
    (e) => {
      if (e.code === 'KeyE') holdE = false;
    },
    opts,
  );

  // ---- interazione ----
  type Focus =
    | Target
    | { type: 'stash'; point: THREE.Vector3 }
    | { type: 'board'; point: THREE.Vector3 }
    | { type: 'shop'; point: THREE.Vector3 }
    | { type: 'wardrobe'; point: THREE.Vector3 }
    | { type: 'trophies'; point: THREE.Vector3 }
    | { type: 'heistBoard'; point: THREE.Vector3 }
    | { type: 'market'; point: THREE.Vector3 }
    | { type: 'clothes'; point: THREE.Vector3 }
    | { type: 'arms'; point: THREE.Vector3 }
    | ({ type: 'garage' } & DeviceTarget)
    | { type: 'hide'; apt: ApartmentInfo; point: THREE.Vector3 }
    | { type: 'secret'; apt: string; kind: SecretKind; point: THREE.Vector3 }
    | { type: 'drawer'; apt: string; n: number; kind: DrawerFurniture; point: THREE.Vector3 }
    | { type: 'disarm'; apt: string; n: number; kind: TrapKind; point: THREE.Vector3 }
    | { type: 'phone' | 'tie' | 'ko' | 'tank'; apt: string; point: THREE.Vector3 }
    | { type: 'car'; point: THREE.Vector3 }
    | { type: 'moped'; point: THREE.Vector3 }
    | { type: 'sidecar'; point: THREE.Vector3 }
    | { type: 'ride'; point: THREE.Vector3; id: JobRide }
    | { type: 'turner'; point: THREE.Vector3 }
    | { type: 'trunk'; point: THREE.Vector3 }
    /** un tasto dell'ascensore: in cabina (il piano dove andare) o sul pianerottolo (chiamarlo lì) */
    | { type: 'elevator'; floor: number; inCab: boolean; point: THREE.Vector3 }
    /** le villette: la finestrella, la botola, il chiavistello della porta di casa */
    | { type: 'villa'; villa: VillaInfo; what: VillaAct; point: THREE.Vector3 };
  let focus: Focus | null = null;
  /** le villette: si striscia dalla finestrella, si scende e si sale dalla botola, si tira il chiavistello */
  const villaAct = (v: VillaInfo, what: VillaAct) => {
    if (what === 'calendario') return net.send({ t: 'place', place: v.apt, act: 'combinazione' });
    if (what === 'chiavistello') {
      // il rumore della porta lo fa chi riceve il messaggio door (come per le altre porte)
      net.send({ t: 'open', door: v.apt });
      return toast(
        L('Il chiavistello stride. La porta cigola.', 'The bolt screeches. The door creaks.'),
      );
    }
    const busy = !!grab.held || !!lift.held;
    if (isSneak(what) && (busy || (!isClimb(what) && !player.crouching)))
      return toast(villas.prompt(what, player.crouching, busy, v));
    const to = villas.landing(v, what);
    if (!to) return;
    const yaw = Math.atan2(-(to.face.x - to.at.x), -(to.face.z - to.at.z));
    player.teleport(to.at.x, to.at.y + 0.05, to.at.z, yaw, 0);
    // la roba pesante in mano (la damigiana) sale e scende con me, davanti all'altezza del petto
    if (grab.held && (what === 'su' || what === 'giu')) {
      const ahead = to.face.clone().sub(to.at).setY(0);
      if (ahead.lengthSq() > 1e-6) ahead.setLength(0.45);
      grab.carryTo(
        to.at
          .clone()
          .add(ahead)
          .setY(to.at.y + 1.0),
      );
    }
    d.glitch(0.25);
    // dentro dalla finestrella o dall'abbaino: la casa è aperta per tutti, ma la porta resta chiusa
    if ((what === 'dentro' || what === 'tetto') && !loot.isOpen(v.apt))
      net.send({ t: 'open', door: v.apt, quiet: true });
    // la botola cigola un po', la lamiera del tetto anche, strisciare no
    makeNoise(
      what === 'giu' || what === 'su' ? 2 : isClimb(what) ? ROOF_NOISE : 0.5,
      what === 'giu' || what === 'su' ? 'porta' : 'passi',
    );
  };
  /** qualcuno della banda ha già guardato dietro il calendario del funzionario */
  const knowsCombo = (apt: string) => net.world.opened.includes(comboKey(apt));
  /** chi potrei sollevare (Forte) */
  let liftable: { key: string; pos: THREE.Vector3 } | null = null;
  /** quello che si fa tenendo premuto E (scasso, disarmo, cassaforte…) */
  let picking: { key: string; time: number; done: number } | null = null;
  const v = new THREE.Vector3();

  /** cone: coseno del mezzo angolo di mira (0,82 ≈ 35°; più alto, più bisogna guardarlo dritto) */
  const lookingAt = (p: THREE.Vector3, reach: number, cone = 0.82) => {
    const origin = camera.getWorldPosition(new THREE.Vector3());
    v.copy(p).sub(origin);
    const dist = v.length();
    if (dist > reach) return false;
    return v.normalize().dot(camera.getWorldDirection(new THREE.Vector3())) > cone;
  };

  // ---- macchina ----
  const car = d.car;
  let chase = false;
  // la macchina resta da una partita all'altra: si riparte con la visuale dal posto
  car.showSelf = false;
  /** visuale da fuori: verso in cui guarda (segue la macchina con un po' di ritardo) e distanza di adesso */
  const chaseCam = { yaw: 0, dist: 0, fresh: true };
  const chaseLook = new THREE.Vector3();
  const chaseDir = new THREE.Vector3();
  /**
   * La videocamera da fuori: dietro la macchina e un po' sopra, gira dopo di lei (così in curva la si vede di
   * tre quarti), si allontana un poco con la velocità e non entra mai nei muri, nei soffitti e nelle case: se
   * dietro c'è qualcosa si avvicina fin davanti all'ostacolo.
   */
  function chaseCamera(dt: number) {
    // sul motorino segue lui, più vicina e più bassa (è piccolo); la moto, il furgone e l'auto da rubare hanno la loro
    const bike = onMoped ? d.moped : onSidecar ? ridden : null;
    const v = onMoped
      ? { dist: 3.2, look: 1, up: 0.9, aim: 0.75 }
      : bike && ridden
        ? ridden.view
        : { dist: 5.2, look: 1.05, up: 1.35, aim: 0.75 };
    const c = bike ? bike.position : car.position;
    const fw = bike
      ? new THREE.Vector3(Math.cos(bike.yaw), 0, -Math.sin(bike.yaw))
      : new THREE.Vector3(1, 0, 0).applyQuaternion(car.quaternion);
    const carYaw = Math.atan2(fw.z, fw.x);
    const speed = Math.abs(bike ? bike.speed : car.speed);
    const base = v.dist;
    if (chaseCam.fresh) {
      chaseCam.fresh = false;
      chaseCam.yaw = carYaw;
      chaseCam.dist = base;
    }
    // più va forte, più la videocamera le sta dietro stretta; da ferma resta dov'è e si gira con calma
    chaseCam.yaw += wrapAngle(carYaw - chaseCam.yaw) * Math.min(1, dt * (1.6 + speed * 0.12));
    const want = base + Math.min(1.6, speed * 0.07);
    chaseLook.set(c.x, c.y + v.look, c.z);
    chaseDir.set(-Math.cos(chaseCam.yaw) * want, v.up, -Math.sin(chaseCam.yaw) * want);
    const len = chaseDir.length();
    chaseDir.divideScalar(len);
    // solo le cose ferme: la macchina stessa, le persone e la roba che rotola non spingono la videocamera
    const hit = d.phys.rayHit(
      chaseLook,
      chaseDir,
      len + 0.3,
      bike ? bike.collider : undefined,
      true,
    );
    const free = hit ? Math.max(0.6, hit.point.distanceTo(chaseLook) - 0.3) : len;
    // si allontana piano quando torna spazio
    const goal = Math.min(free, len);
    // davanti a un muro si avvicina subito; un palo o un albero che passa dietro la sposta più morbida
    const close = goal < chaseCam.dist - 1.5 ? 1 : Math.min(1, dt * 12);
    chaseCam.dist += (goal - chaseCam.dist) * (goal < chaseCam.dist ? close : Math.min(1, dt * 3));
    camera.position.copy(chaseLook).addScaledVector(chaseDir, chaseCam.dist);
    camera.lookAt(c.x + fw.x * 1.5, c.y + v.aim, c.z + fw.z * 1.5);
  }
  let lastCarYaw = 0;
  /** appena sceso: finché il server non se ne accorge non si risale da soli */
  let exitUntil = 0;
  let seenHonks = car.honks;
  let seenMopedHonks = d.moped.honks;
  let seenCrashes = car.crashes;
  const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  function startRide() {
    // si sale sempre dal posto, con gli occhi: il pupazzo proprio si vede solo con la visuale da fuori
    chase = false;
    car.showSelf = false;
    lastCarYaw = car.yaw;
    const fw = new THREE.Vector3(1, 0, 0).applyQuaternion(car.quaternion);
    player.setRide(() => {
      const w = car.seatWorld(Math.max(0, car.seatOf(net.selfId)));
      const y = car.yaw;
      const dYaw = wrapAngle(y - lastCarYaw);
      lastCarYaw = y;
      return { seat: w.seat, eye: w.eye, dYaw };
    });
    const w = car.seatWorld(Math.max(0, car.seatOf(net.selfId)));
    player.teleport(w.seat.x, w.seat.y, w.seat.z, Math.atan2(-fw.x, -fw.z), -0.05);
    view.visible = false;
    holdE = false;
    sfx.carDoor();
    toast(
      car.seatOf(net.selfId) === 0
        ? L('Al volante!', 'At the wheel!')
        : L('Passeggero.', 'Passenger.'),
    );
  }
  function exitCar() {
    const seat = car.seatOf(net.selfId);
    car.flush();
    const spot = car.exitSpot(Math.max(0, seat), (a, b) => d.phys.blocked(a, b, 0.1, car.collider));
    player.setRide(null);
    player.teleport(spot.x, spot.y, spot.z, player.yaw, 0);
    view.visible = true;
    chase = false;
    car.showSelf = false;
    exitUntil = performance.now() + 1500;
    net.send({ t: 'seat', seat: null });
    sfx.carDoor(feetPos());
  }

  // ---- il motorino di Fred ----
  const moped = d.moped;
  // l'ascensore del palazzo 19 (world/elevator.ts): dove va lo decide il server
  const elevator = createElevator(d.scene, d.phys, d.city);
  elevator?.set(net.elevator.state, net.elevator.at);
  /** di giorno il ruolo si sceglie alla lavagna: va letto ogni volta, non solo all'inizio */
  const isFred = () => net.lobby.players.find((p) => p.id === net.selfId)?.role === 'fred';
  /** sono sopra al motorino (lo dice il server: moped.rider) */
  let onMoped = false;
  let lastMopedYaw = 0;
  /** sul portapacchi si può legare qualcosa: libero, in piedi e senza nessuno sopra */
  const canTie = () => !isDay && !moped.loaded && !moped.rider && !moped.fallen;
  function startMoped() {
    onMoped = true;
    chase = false;
    moped.showSelf = false;
    lastMopedYaw = moped.yaw;
    player.setRide(() => {
      const w = moped.seatWorld();
      const dYaw = wrapAngle(moped.yaw - lastMopedYaw);
      lastMopedYaw = moped.yaw;
      // la testa si piega meno del motorino: si guarda la strada, non il cielo
      return { seat: w.seat, eye: w.eye, dYaw, roll: -w.lean * 0.4 };
    });
    const w = moped.seatWorld();
    player.teleport(w.seat.x, w.seat.y, w.seat.z, moped.yaw - Math.PI / 2, -0.08);
    view.visible = false;
    holdE = false;
    sfx.carDoor();
    toast(L('In sella. Vai, Fred.', 'In the saddle. Go, Fred.'));
  }
  /** sono sulla moto col sidecar (lo dice il server: sidecar.rider) */
  let onSidecar = false;
  /** quale: la moto col sidecar, il furgone delle armi o l'auto della fuga */
  let ridden: Sidecar | null = null;
  let lastSidecarYaw = 0;
  function startSidecar(sc: Sidecar) {
    onSidecar = true;
    ridden = sc;
    chase = false;
    sc.showSelf = false;
    lastSidecarYaw = sc.yaw;
    player.setRide(() => {
      const w = sc.seatWorld();
      const dYaw = wrapAngle(sc.yaw - lastSidecarYaw);
      lastSidecarYaw = sc.yaw;
      return { seat: w.seat, eye: w.eye, dYaw, roll: 0 };
    });
    const w = sc.seatWorld();
    player.teleport(w.seat.x, w.seat.y, w.seat.z, sc.yaw - Math.PI / 2, -0.08);
    view.visible = false;
    holdE = false;
    sfx.carDoor();
    if (sc !== sidecar)
      return toast(
        L(
          'Portalo davanti al garage e fermati lì.',
          'Drive it to the front of the garage and stop there.',
        ),
      );
    toast(
      L(
        'In sella. Il motore fa un baccano del diavolo: sveglia tutta la strada. Portala alla base.',
        'In the saddle. The engine makes a hell of a racket: it wakes the whole street. Get it to the base.',
      ),
    );
  }
  function leaveSidecar(thrown = false) {
    const sc = ridden;
    if (!onSidecar || !sc) return;
    onSidecar = false;
    ridden = null;
    chase = false;
    sc.showSelf = false;
    const spot = sc.exitSpot((a, b) => d.phys.blocked(a, b, 0.1, sc.collider));
    player.setRide(null);
    if (!thrown) player.teleport(spot.x, spot.y, spot.z, player.yaw, 0);
    view.visible = true;
    exitUntil = performance.now() + 1500;
    net.send({ t: 'sidecarRide', on: false });
  }
  /** scendo (o sono già stato buttato giù: thrown) */
  function leaveMoped(thrown = false) {
    if (!onMoped) return;
    onMoped = false;
    chase = false;
    moped.showSelf = false;
    const spot = moped.exitSpot((a, b) => d.phys.blocked(a, b, 0.1, moped.collider));
    player.setRide(null);
    if (!thrown) player.teleport(spot.x, spot.y, spot.z, player.yaw, 0);
    view.visible = true;
    exitUntil = performance.now() + 1500;
    net.send({ t: 'mopedRide', on: false });
  }
  /** contro un muro forte: Fred vola oltre il manubrio */
  const throwOff = (push: THREE.Vector3) => {
    const w = moped.seatWorld();
    leaveMoped(true);
    player.teleport(w.seat.x, w.seat.y + 0.2, w.seat.z, player.yaw, 0);
    fallMe(push);
    toast(
      L('Per terra. Il motorino striscia ancora.', 'On the ground. The scooter is still sliding.'),
    );
  };

  // ---- nascosti nell'armadio ----
  let hideout: ApartmentInfo | null = null;
  function enterHide(apt: ApartmentInfo) {
    if (grab.held)
      return toast(
        L('Con questa roba in braccio non ci entri.', 'You won’t fit in there carrying that.'),
      );
    if (residents.sees(player.feet))
      return toast(
        L(
          'Ti sta guardando: lì dentro ti trova subito!',
          'They’re watching you: they’d find you in there right away!',
        ),
      );
    hideout = apt;
    const { eye, yaw } = apt.hide;
    const seat = eye.clone().setY(apt.bounds.min.y + 0.1);
    player.teleport(seat.x, seat.y, seat.z, yaw, 0);
    player.setRide(() => ({ seat, eye, dYaw: 0 }));
    player.torch = false;
    view.visible = false;
    holdE = false;
    $('closet').classList.add('on');
    sfx.creak(feetPos());
    toast(L('Chiuso nell’armadio. Non respirare.', 'Shut in the wardrobe. Don’t breathe.'));
  }
  function leaveHide() {
    if (!hideout) return;
    const { out, yaw } = hideout.hide;
    hideout = null;
    player.setRide(null);
    player.teleport(out.x, out.y, out.z, yaw, 0);
    view.visible = true;
    $('closet').classList.remove('on');
    sfx.creak([out.x, out.y, out.z]);
  }

  function pressE() {
    if (hideout) return leaveHide();
    if (snared) return;
    if (onMoped) return leaveMoped();
    if (onSidecar) return leaveSidecar();
    if (player.riding) return exitCar();
    // la banca: porte, chiavi, oro (heist/bank.ts); quello che si tiene premuto lo fa il giro
    if (bank.job) return bank.job.time ? undefined : bank.job.done();
    if (lift.hurl()) return refreshCarry();
    // il baule si apre e si chiude a mano, anche con la roba in braccio
    if (focus?.type === 'trunk' && !(grab.held && car.trunkOpen)) {
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });
      net.send({ t: 'carCtl', trunk: !car.trunkOpen });
      sfx.carDoor(feetPos());
      return;
    }
    // con qualcosa di pesante in mano si sale e si scende dalla botola della villetta e si tira il chiavistello
    if (grab.held && focus?.type === 'villa' && !isSneak(focus.what))
      return villaAct(focus.villa, focus.what);
    // alla ringhiera del ballatoio: la roba che si trascina si cala in strada, a mani vuote si scavalca e si salta
    const rail =
      !isDay && !lift.held && (grab.held || !focus)
        ? galleries.over(player.feet, player.yaw)
        : null;
    if (rail) {
      if (grab.held) {
        grab.carryTo(rail.ground.clone().setY(rail.ground.y + 0.5));
        grab.release();
        refreshCarry();
        sfx.heave(feetPos());
        toast(
          rail.shaft
            ? L(
                'Giù per la corda, piano piano: la roba è in fondo alla tromba delle scale.',
                'Down on the rope, nice and slow: the loot is at the bottom of the stairwell.',
              )
            : L(
                'Giù per la corda, piano piano: la roba è in strada.',
                'Down on the rope, nice and slow: the loot is in the street.',
              ),
        );
        return;
      }
      player.teleport(rail.jump.x, rail.jump.y, rail.jump.z, player.yaw, player.pitch);
      return;
    }
    // al motorino di Fred: si lega dietro, sul portapacchi (una cosa sola)
    if (grab.held && focus?.type === 'moped' && fitsMoped(grab.held.kind) && canTie()) {
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held.kind });
      return net.send({ t: 'mopedTie', item: grab.held.id });
    }
    // al tornitore: il termosifone glielo si dà in mano (heist/jobs.ts)
    const give = grab.held && focus?.type === 'turner' && jobs.turnerJob(grab.held)?.act;
    if (give) return give();
    // con qualcosa di pesante in mano, E lo molla (tranne al banco, dove si deposita): sopra il baule
    // aperto ci cade dentro
    if (grab.held && focus?.type !== 'stash') {
      grab.release();
      refreshCarry();
      return;
    }
    if (!focus || mapOn) return;
    if (focus.type === 'moped') {
      if (!isFred())
        return toast(
          L('È il motorino di Fred. Solo lui ci sale.', 'It’s Fred’s scooter. Only he gets on it.'),
        );
      if (moped.rider) return toast(L('C’è già qualcuno sopra.', 'Someone is already on it.'));
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });
      return net.send({ t: 'mopedRide', on: true });
    }
    if (focus.type === 'sidecar') {
      if (sidecar?.rider) return toast(L('C’è già qualcuno sopra.', 'Someone is already on it.'));
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });
      return net.send({ t: 'sidecarRide', on: true });
    }
    if (focus.type === 'ride') {
      // la prima volta si ruba tenendo premuto (holdJob)
      if (jobs.theft(focus.id) || jobs.rides.get(focus.id)?.rider) return;
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });
      return net.send({ t: 'sidecarRide', on: true, which: focus.id });
    }
    if (focus.type === 'turner') return jobs.turnerJob(grab.held)?.act?.();
    if (focus.type === 'car') {
      const seat = car.freeSeat();
      if (seat < 0)
        return toast(
          L(
            'La macchina è piena. Il bagagliaio non si apre.',
            'The car is full. The boot doesn’t open.',
          ),
        );
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });
      return net.send({ t: 'seat', seat });
    }
    if (focus.type === 'villa') return villaAct(focus.villa, focus.what);
    if (focus.type === 'door' && isDay) return toast(pickLine(DAY_DOORS));
    if (focus.type === 'ko') {
      // una botta in testa: senza rumore, perché il compagno davanti lo tiene fermo
      net.send({ t: 'ko', apt: focus.apt });
      view.recoil();
      sfx.drop();
      return toast(L('Una botta in testa. Dorme.', 'A knock on the head. Out cold.'));
    }
    if (focus.type === 'wardrobe') return setWardrobe(true);
    if (focus.type === 'market') {
      if (!isDay)
        return toast(
          L(
            'Lo Sputnik è chiuso. Filipp riapre di giorno.',
            'The Sputnik is shut. Filipp opens again by day.',
          ),
        );
      return setMarket(true);
    }
    if (focus.type === 'clothes') {
      if (!isDay)
        return toast(
          L(
            'Il negozio di vestiti è chiuso. Franciscu riapre di giorno.',
            'The clothes shop is shut. Franciscu opens again by day.',
          ),
        );
      return setClothes(true);
    }
    if (focus.type === 'arms') {
      if (!isDay)
        return toast(
          L(
            `${DEALER_NAME} di notte non vende: torna di giorno.`,
            `${DEALER_NAME} doesn’t sell at night: come back by day.`,
          ),
        );
      return setArms(true);
    }
    if (focus.type === 'elevator') {
      if (!elevator?.idle)
        return toast(L('L’ascensore è già in viaggio', 'The lift is already on its way'));
      net.send({ t: 'elevator', floor: focus.floor, items: elevator.cargo(loot.grounded()) });
      return;
    }
    if (focus.type === 'garage') {
      // prima la posizione: il server controlla che si sia davvero lì
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });
      if (garage.use(focus.device) === 'workshop') setWorkshop(true);
      return;
    }
    if (focus.type === 'hide') return enterHide(focus.apt);
    if (focus.type === 'shop') {
      if (!isDay)
        return toast(
          L(
            'Lo Zio Tolea russa. Si compra di giorno.',
            'Uncle Tolea is snoring. You buy during the day.',
          ),
        );
      return d.openPanel('shop-screen');
    }
    if (focus.type === 'board' && isDay) return d.openPanel('lobby');
    if (focus.type === 'trophies' && isDay) return d.openPanel('trophy-screen');
    if (focus.type === 'heistBoard' && isDay) return d.openPanel('heist-screen');
    if (focus.type === 'item') {
      if (grab.held && isHeavy(focus.kind))
        return toast(L('Hai già le mani occupate', 'Your hands are already full'));
      // rovistando, una trappola per topi può prenderti le dita
      const apt = focus.id.split(':')[0]!;
      if (!net.world.items[focus.id] && !isDay && traps.snapOnPick(apt, focus.point)) {
        toast(L('Una trappola per topi! Ahia, le dita.', 'A mousetrap! Ouch, your fingers.'));
        d.glitch(0.4);
        return;
      }
      // il termosifone attaccato al muro si stacca tenendo E (holdJob), con la chiave a tubo
      if (bolted(focus)) {
        if (!canUnbolt(role, gear))
          toast(
            L(
              `Serve ${TOOLS[RADIATOR.tool].name.toLowerCase()} (o ${ROLE_INFO[RADIATOR.role].name})`,
              `Needs ${TOOLS[RADIATOR.tool].name.toLowerCase()} (or the ${ROLE_INFO[RADIATOR.role].name})`,
            ),
          );
        return;
      }
      reaching.set(focus.id, focus.point.clone());
      net.send({ t: 'pick', item: focus.id });
      strangeT = 2.5;
    } else if (focus.type === 'stash') {
      const ids = [...inv.all(), ...(grab.held ? [grab.held.id] : [])];
      if (!ids.length)
        return toast(L('Non hai niente da depositare', 'You have nothing to drop off'));
      // la posizione prima del deposito: il server controlla che si sia davvero alla base
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });
      net.send({ t: 'stash', items: ids });
    } else if (focus.type === 'board') {
      if (!canClose())
        return toast(L('Solo il capo può chiudere la notte', 'Only the boss can end the night'));
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });
      net.send({ t: 'endNight' });
    }
  }

  function updateFocus() {
    liftable = null;
    // alla hora ti tengono per mano: non si fa altro
    if (party?.dancing) {
      focus = null;
      return;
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
      focus = null;
      return;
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
        const point = t.pos.clone().setY(t.pos.y + (t.kind === 'cane' ? 0.35 : 0.1));
        if (!lookingAt(point, 2.5)) continue;
        focus = { type: 'disarm', apt: t.apt, n: t.n, kind: t.kind, point };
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
      for (const b of elevator.buttons()) {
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
    if (!focus && wardrobe && lookingAt(city.wardrobePoint, 2.4))
      focus = { type: 'wardrobe', point: city.wardrobePoint };
    if (!focus && lookingAt(TROPHY_POINT, 2.4)) focus = { type: 'trophies', point: TROPHY_POINT };
    if (!focus && lookingAt(HEIST_POINT, 2.6)) focus = { type: 'heistBoard', point: HEIST_POINT };
    if (!focus && !player.riding && lookingAt(city.marketPoint, 3))
      focus = { type: 'market', point: city.marketPoint };
    if (!focus && !player.riding && lookingAt(city.clothesPoint, 3))
      focus = { type: 'clothes', point: city.clothesPoint };
    if (!focus && !player.riding && lookingAt(DEALER_POINT, 3))
      focus = { type: 'arms', point: DEALER_POINT };
    if (!focus && !isDay && !player.riding)
      for (const apt of loot.apartments()) {
        if (!apt.bounds.containsPoint(v.copy(player.feet).setY(player.feet.y + 0.5))) continue;
        const point = apt.hide.eye.clone().setY(apt.hide.eye.y - 0.25);
        if (lookingAt(point, 2)) focus = { type: 'hide', apt, point };
      }
    // sul ponte non si sale in macchina e non si apre il baule
    if (car.raised > 0.02) return;
    // il baule si apre solo guardandolo bene e da vicino (prima bastava passarci accanto)
    if (!focus && !player.riding && lookingAt(car.trunkPoint(), 2, 0.94))
      focus = { type: 'trunk', point: car.trunkPoint() };
    if (!focus && !player.riding && lookingAt(moped.point(), 2.4, 0.7))
      focus = { type: 'moped', point: moped.point() };
    if (!focus && !player.riding && sidecar && lookingAt(sidecar.point(), 2.6, 0.7))
      focus = { type: 'sidecar', point: sidecar.point() };
    if (!focus && !player.riding)
      for (const [id, r] of jobs.rides)
        if (r.position.distanceTo(player.feet) < 4.2 && lookingAt(r.point(), 5, 0.6))
          focus = { type: 'ride', id, point: r.point() };
    if (!focus && !player.riding && jobs.turnerPoint && lookingAt(jobs.turnerPoint, 2.8, 0.7))
      focus = { type: 'turner', point: jobs.turnerPoint };
    if (!focus && !player.riding) {
      // la macchina è grossa: basta guardarla da vicino
      const c = car.position;
      const origin = camera.getWorldPosition(new THREE.Vector3());
      v.set(c.x, c.y + 0.3, c.z).sub(origin);
      const dist = Math.hypot(v.x, v.z);
      if (dist < 3.6 && v.normalize().dot(camera.getWorldDirection(new THREE.Vector3())) > 0.45)
        focus = { type: 'car', point: c.clone() };
    }
  }

  /** un termosifone ancora attaccato al suo muro (mai preso da nessuno stanotte) */
  function bolted(f: { type: string; id?: string; kind?: string }) {
    return f.type === 'item' && f.kind === 'termosifone' && !net.world.items[f.id!];
  }

  /** cosa si sta facendo tenendo E premuto, quanto ci vuole e quanto rumore fa */
  function holdJob(): {
    key: string;
    time(): number;
    noise: number;
    /** di cosa è fatto il rumore, per la colpa */
    why: NoiseCause;
    sound?(): void;
    done(): void;
  } | null {
    if (snared)
      return {
        key: 'tagliola',
        time: () => (role === 'forte' || gear.equip.includes('pinze') ? 1.8 : 4.5),
        noise: 2.5,
        why: 'tagliola',
        done() {
          snared = false;
          limp = 18;
          sfx.snap();
          toast(L('Libero. Ma la gamba fa un male cane.', 'Free. But your leg hurts like hell.'));
        },
      };
    // la barricata della scala crollata: la sfonda solo il Forte, a mani vuote
    const bar =
      role === 'forte' && !grab.held && !lift.held ? barricades.facing(player.feet) : null;
    if (bar !== null)
      return {
        key: `barricata:${bar}`,
        time: () => BARRICADE_TIME,
        noise: BARRICADE_NOISE,
        why: 'barricata',
        sound: () => sfx.thud([player.feet.x, player.feet.y + 1, player.feet.z], 0.35),
        done: () => net.send({ t: 'barricade', bi: bar }),
      };
    // il lucchetto del cancello della villetta: le pinze o lo Scassinatore
    const pinze = gear.equip.includes('pinze');
    const gate =
      !isDay && (pinze || role === 'scassinatore') ? villaGates.facing(player.feet) : null;
    if (gate !== null)
      return {
        key: `cancello:${gate}`,
        time: () => (pinze ? GATE_TIME.pinze : GATE_TIME.scassinatore),
        noise: GATE_NOISE,
        why: 'scasso',
        done: () => net.send({ t: 'gate', apt: gate }),
      };
    // la porta a vetri dell'ufficio NAVI, di notte: una serratura come le altre
    if (!isDay && !heist && !grab.held && !lift.held && office.doorFacing(player.feet))
      return {
        key: OFFICE_APT,
        time: () =>
          lockTime(OFFICE_LOCK, role, lv('grimaldelli'), gear.equip.includes('piede'), gear),
        noise: role === 'scassinatore' ? picker(gear).noise : 3.5,
        why: 'porta',
        done: () => net.send({ t: 'office', act: { a: 'unlock' } }),
      };
    // le rimesse delle villette: garage, cantina del vignaiolo, officina
    const shed = !isDay && !heist && !grab.held && !lift.held ? annexes.facing(player.feet) : null;
    if (shed && !shed.away)
      return {
        key: shed.id,
        time: () =>
          lockTime(
            ANNEX_LOCK[shed.kind],
            role,
            lv('grimaldelli'),
            gear.equip.includes('piede'),
            gear,
          ),
        noise: role === 'scassinatore' ? picker(gear).noise : 3.5,
        why: 'porta',
        done: () => net.send({ t: 'place', place: shed.id, act: 'porta' }),
      };
    // municipio, chiesa e baracca del mercato: la porta, e la cassaforte del sindaco
    if (!isDay && !heist && !grab.held && !lift.held) {
      const door = places.doorFacing(player.feet);
      if (door)
        return {
          key: door,
          time: () =>
            lockTime(
              PLACES[door].door.lock,
              role,
              lv('grimaldelli'),
              gear.equip.includes('piede'),
              gear,
            ),
          noise: role === 'scassinatore' ? picker(gear).noise : 3.5,
          why: 'porta',
          done: () => net.send({ t: 'place', place: door, act: 'porta' }),
        };
      const safe = focus?.type === 'item' ? null : places.safeFacing(player.feet);
      if (safe && canOpen(role, gear, 'cassaforte')) {
        const x = SECRETS.cassaforte;
        return {
          key: `${safe}:cassaforte`,
          time: () => x.time * (role === x.role && gear.equip.includes(x.tool) ? 0.6 : 1),
          noise: x.noise,
          why: 'scasso',
          done: () => net.send({ t: 'place', place: safe, act: 'cassa' }),
        };
      }
    }
    const f = focus;
    if (f?.type === 'ride') {
      const r = jobs.rides.get(f.id);
      const t = jobs.theft(f.id);
      if (!t || !r || r.rider || Math.abs(r.speed) > 1.2) return null;
      return { key: `ruba:${f.id}`, why: 'scasso', ...t };
    }
    if (f?.type === 'door' && (sealed[f.apt.id] || away(f.apt.id))) return null;
    if (f?.type === 'door')
      return {
        key: f.apt.id,
        time() {
          if (role === 'fred' && f.apt.lock === 1 && Math.random() < 0.12) {
            toast(L('Fred spinge la porta. Era aperta.', 'Fred pushes the door. It was open.'));
            return 0.3;
          }
          return lockTime(f.apt.lock, role, lv('grimaldelli'), gear.equip.includes('piede'), gear);
        },
        noise:
          role === 'scassinatore'
            ? picker(gear).noise
            : role === 'forte' && f.apt.lock === 2
              ? 9
              : 3.5,
        why: 'porta',
        done: () => net.send({ t: 'open', door: f.apt.id }),
      };
    if (f?.type === 'secret' && f.kind === 'cassaforte' && knowsCombo(f.apt))
      return {
        key: `${f.apt}:${f.kind}`,
        time: () => COMBO_TIME,
        noise: 0.3,
        why: 'scasso',
        done: () => net.send({ t: 'unlock', apt: f.apt, secret: f.kind }),
      };
    if (f?.type === 'secret' && canOpen(role, gear, f.kind)) {
      const x = SECRETS[f.kind];
      // chi ha sia l'abilità sia l'attrezzo fa prima
      const both = role === x.role && gear.equip.includes(x.tool);
      return {
        key: `${f.apt}:${f.kind}`,
        time: () => x.time * (both ? 0.6 : 1),
        noise: x.noise,
        why: 'scasso',
        done: () => net.send({ t: 'unlock', apt: f.apt, secret: f.kind }),
      };
    }
    if (f?.type === 'item' && bolted(f) && canUnbolt(role, gear)) {
      const both = role === RADIATOR.role && gear.equip.includes(RADIATOR.tool);
      return {
        key: f.id,
        time: () => RADIATOR.time * (both ? 0.6 : 1),
        noise: RADIATOR.noise,
        why: 'termosifone',
        done() {
          reaching.set(f.id, f.point.clone());
          net.send({ t: 'pick', item: f.id });
        },
      };
    }
    if (f?.type === 'drawer')
      // a mano, chiunque: poco tempo e poco rumore (ma il cassetto che stride si sente)
      return {
        key: `${f.apt}:m${f.n}`,
        time: () => (role === 'scassinatore' ? picker(gear).drawer : 1.4),
        noise: 0.7,
        why: 'cassetti',
        done: () => net.send({ t: 'rummage', apt: f.apt, n: f.n }),
      };
    if (f?.type === 'disarm' && canDisarm(role, gear, f.kind)) {
      // il cane col salame: 0,8 s (buff dello Sputnik, Phil 16 dicembre; prima 1,5)
      const slow = f.kind === 'mina' ? 5 : f.kind === 'cane' ? 0.8 : 2.5;
      return {
        key: `${f.apt}:${f.n}`,
        // coi biscotti dello Sputnik si fa prima
        time: () => (slow * (role === 'scassinatore' ? picker(gear).disarm : 1)) / perks.disarm,
        noise: 0.3,
        why: 'disarmo',
        done: () => net.send({ t: 'disarm', apt: f.apt, n: f.n }),
      };
    }
    if (f?.type === 'tie')
      return {
        key: `scotch:${f.apt}`,
        time: () => 2.6,
        noise: 0.4,
        why: 'scotch',
        sound: () => sfx.tape(),
        done: () => net.send({ t: 'tie', apt: f.apt }),
      };
    if (f?.type === 'phone')
      return {
        key: `telefono:${f.apt}`,
        time: () => 1,
        noise: 3,
        why: 'telefono',
        done: () => net.send({ t: 'smash', apt: f.apt }),
      };
    if (f?.type === 'tank')
      return {
        key: `acquario:${f.apt}`,
        time: () => 0.6,
        noise: 1,
        why: 'acquario',
        done: () => net.send({ t: 'tank', apt: f.apt }),
      };
    return null;
  }

  // chi è in macchina sa se li ha addosso, se li ha persi di vista, se li ha seminati
  let chased = false;
  let chaseOff = 0;
  const arrestEl = document.getElementById('arrest-bar')!;
  function arrestHud(bar: number) {
    const on = bar > 0.01;
    arrestEl.classList.toggle('hidden', !on);
    document.body.classList.toggle('arresting', on);
    if (!on) return;
    const fill = Math.round(Math.min(1, bar) * 10);
    arrestEl.querySelector('b')!.textContent = L('ARRESTO', 'ARREST');
    arrestEl.querySelector('span')!.textContent = '▮'.repeat(fill) + '▯'.repeat(10 - fill);
    arrestEl.querySelector('p')!.textContent = L('ACCELERA!', 'FLOOR IT!');
    arrestEl.classList.toggle('near', bar > 0.7);
  }
  function chaseHud() {
    // chi è sul mio mezzo: la volante che insegue la macchina non è affare di Fred sul motorino, e viceversa
    const aboard = onMoped ? [net.selfId] : car.seats.filter((x): x is string => !!x);
    const p = player.riding && !arrested ? militia.pursuit(aboard) : null;
    if (p) {
      chased = true;
      chaseOff = performance.now();
      // la barra dell'arresto: vi stanno addosso e andate piano. Piena, siete tutti presi. Sta in basso al centro
      arrestHud(militia.arrestBar(aboard));
      return `<br><b class="hot">${p === 'chase' ? (onMoped ? L('LA MILIZIA TI INSEGUE', 'THE POLICE ARE AFTER YOU') : L('LA MILIZIA VI INSEGUE', 'THE POLICE ARE AFTER YOU')) : L('NON VI VEDONO PIÙ: SPARITE!', 'THEY LOST SIGHT OF YOU: VANISH!')}</b>`;
    }
    arrestHud(0);
    if (chased && performance.now() - chaseOff > 600) {
      chased = false;
      if (player.riding && !arrested)
        toast(
          L(
            'Seminati! Ma girano ancora qui intorno: occhio ai fari.',
            'Lost them! But they’re still around: watch out for headlights.',
          ),
        );
    }
    return '';
  }

  /**
   * I fari accesi puntati sulle finestre di una villetta (docs/design.md, «Le villette», colpo 3): per un secondo e
   * mezzo entro 16 m e il padre si sveglia (lo decide il server, room.headlights). Lo controlla chi guida
   */
  const litVilla = new Map<string, number>();
  const litSent = new Set<string>();
  const LIT_RANGE = 16,
    LIT_TIME = 1.5,
    LIT_COS = Math.cos(0.45);
  function headlightsOnVillas(dt: number) {
    const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(car.quaternion).setY(0).normalize();
    const from = car.position.clone();
    from.y += 1.2;
    for (const v of city.villas) {
      if (litSent.has(v.apt) || v.apt === partyApt) continue;
      // la facciata davanti, con le finestre: basta che un punto sia illuminato e in vista
      let ok = false;
      for (const z of [-3, 0, 3]) {
        const p = v.world(VILLA.dx + 0.3, z);
        p.y = city.heightAt(p.x, p.z) + VILLA.floor + 1.1;
        const to = p.clone().sub(from);
        const dist = to.length();
        if (dist > LIT_RANGE || to.setY(0).normalize().dot(fwd) < LIT_COS) continue;
        if (!sightBlocked(from, p)) {
          ok = true;
          break;
        }
      }
      const t = Math.max(0, (litVilla.get(v.apt) ?? 0) + (ok ? dt : -dt));
      litVilla.set(v.apt, t);
      if (t < LIT_TIME) continue;
      litSent.add(v.apt);
      net.send({ t: 'headlights', apt: v.apt });
      toast(
        L(
          'I fari sulle finestre: in casa si accende la luce. Il padre si è svegliato.',
          'Headlights on the windows: a light goes on inside. The father is awake.',
        ),
      );
    }
  }

  let ridingSince = 0;
  function promptText(): string {
    if (hideout) return L('E · esci dall’armadio', 'E · get out of the wardrobe');
    if (snared) return L('TIENI E · apri la tagliola', 'HOLD E · open the bear trap');
    if (!player.riding) ridingSince = 0;
    else if (!ridingSince) ridingSince = performance.now();
    // i comandi si leggono appena saliti, poi spariscono: coprivano il quadro (restano in COMANDI)
    if (player.riding && performance.now() - ridingSince > 8000) return '';
    if (onSidecar)
      return L(
        'W gas · S freno (fermo: indietro) · A/D sterzo · V visuale · E scendi',
        'W throttle · S brake (stopped: back up) · A/D steer · V view · E get off',
      );
    if (onMoped && moped.tuned)
      return L(
        'W gas · SHIFT + W impenna · SHIFT + S stoppino (molla prima di ribaltarti) · A/D piega · SPAZIO blocca dietro · H clacson · V visuale · E scendi',
        'W throttle · SHIFT + W wheelie · SHIFT + S stoppie (let go before you flip) · A/D lean · SPACE locks the rear · H horn · V view · E get off',
      );
    if (onMoped)
      return L(
        'W gas · S freno (fermo: indietro) · A/D piega · SPAZIO blocca la ruota dietro · H clacson · V visuale · E scendi',
        'W throttle · S brake (stopped: back up) · A/D lean · SPACE locks the rear wheel · H horn · V view · E get off',
      );
    if (player.riding)
      return car.seatOf(net.selfId) === 0
        ? L(
            `${car.auto ? 'W/S e vai: cambia da solo' : 'SHIFT su · Z giù di marcia'} · SPAZIO freno a mano · E scendi<br>T radio · F finestrino · L fari · V visuale · B sigaretta`,
            `${car.auto ? 'W/S and go: it shifts by itself' : 'SHIFT up · Z down a gear'} · SPACE handbrake · E get out<br>T radio · F window · L headlights · V view · B cigarette`,
          )
        : L(
            `E scendi · F finestrino${car.seatOf(net.selfId) === 1 ? ' · T radio' : ''} · B sigaretta`,
            `E get out · F window${car.seatOf(net.selfId) === 1 ? ' · T radio' : ''} · B cigarette`,
          );
    if (bank.job) return bank.job.text;
    const bp = isDay
      ? ''
      : barricades.prompt(player.feet, role === 'forte', !!grab.held || !!lift.held);
    if (bp) return bp;
    const gp =
      !isDay && !lift.held && (grab.held || !focus)
        ? galleries.prompt(player.feet, player.yaw, !!grab.held)
        : '';
    if (gp) return gp;
    if (!isDay && !heist && !grab.held && !lift.held && office.doorFacing(player.feet))
      return L(
        'TIENI E · scassina la porta a vetri dell’ufficio NAVI',
        'HOLD E · pick the lock on the NAVI office glass door',
      );
    if (!isDay && !heist && !grab.held && !lift.held) {
      const shed = annexes.facing(player.feet);
      if (shed) return annexes.prompt(shed);
      const door = places.doorFacing(player.feet);
      if (door)
        return L('TIENI E · scassina ', 'HOLD E · pick the lock on ') + places.doorName(door);
      const safe = focus?.type === 'item' ? null : places.safeFacing(player.feet);
      if (safe)
        return canOpen(role, gear, 'cassaforte')
          ? L('TIENI E · apri la cassaforte del sindaco', 'HOLD E · crack the mayor’s safe')
          : L(
              'La cassaforte del sindaco: serve lo stetoscopio, o lo Scassinatore',
              'The mayor’s safe: you need the stethoscope, or the Lockpick',
            );
    }
    const vg = isDay
      ? ''
      : villaGates.prompt(player.feet, role === 'scassinatore' || gear.equip.includes('pinze'));
    if (vg) return vg;
    if (!focus) return '';
    switch (focus.type) {
      case 'trunk':
        if (!car.trunkOpen) return L('E · apri il baule', 'E · open the boot');
        return grab.held
          ? L('CLIC · butta nel baule · E molla', 'CLICK · throw in the boot · E let go')
          : L('E · chiudi il baule', 'E · close the boot');
      case 'ride': {
        const r = jobs.rides.get(focus.id);
        return r ? jobs.ridePrompt(focus.id, r) : '';
      }
      case 'turner':
        return jobs.turnerJob(grab.held)?.text ?? '';
      case 'sidecar':
        return sidecar?.rider
          ? ''
          : L('E · sali sulla moto col sidecar', 'E · get on the sidecar motorbike');
      case 'moped':
        if (grab.held && !fitsMoped(grab.held.kind))
          return L('Questo è più grosso del motorino', 'This is bigger than the scooter');
        if (grab.held)
          return canTie()
            ? L('E · lega dietro al motorino', 'E · strap it to the back of the scooter')
            : moped.loaded
              ? L('C’è già qualcosa legato dietro', 'Something is already strapped to the back')
              : '';
        if (!isFred()) return L('Il motorino di Fred', 'Fred’s scooter');
        return moped.rider ? '' : L('E · sali sul motorino', 'E · get on the scooter');
      case 'car':
        if (car.freeSeat() < 0) return L('La macchina è piena', 'The car is full');
        return car.seats[0]
          ? L('E · sali (passeggero)', 'E · get in (passenger)')
          : L('E · guida la macchina', 'E · drive the car');
      case 'door': {
        if (isDay)
          return L(
            'Di giorno c’è gente in casa: si torna stanotte',
            'People are home during the day: come back tonight',
          );
        const left = sealed[focus.apt.id];
        if (left)
          return L(
            `Sigilli della milizia: qui è morto qualcuno. ${left === 1 ? 'Ancora stanotte' : `Ancora ${left} notti`}`,
            `Police seals: someone died here. ${left === 1 ? 'Tonight too' : `${left} more nights`}`,
          );
        if (away(focus.apt.id))
          return L(
            'Stanotte la famiglia è via: è tutto sbarrato',
            'The family is away tonight: everything is boarded up',
          );
        const lock = focus.apt.lock;
        const what =
          lock === 0
            ? L('socchiusa', 'ajar')
            : lock === 2
              ? L('blindata', 'armoured')
              : L('chiusa', 'locked');
        return L(`TIENI E · scassina (porta ${what})`, `HOLD E · pick the lock (${what} door)`);
      }
      case 'item':
        if (bolted(focus))
          return canUnbolt(role, gear)
            ? L(
                `TIENI E · stacca il termosifone (${ITEMS[focus.kind].value} lei)`,
                `HOLD E · unbolt the radiator (${ITEMS[focus.kind].value} lei)`,
              )
            : L(
                `${ITEMS[focus.kind].name}: serve ${TOOLS[RADIATOR.tool].name.toLowerCase()} (o ${ROLE_INFO[RADIATOR.role].name})`,
                `${ITEMS[focus.kind].name}: needs ${TOOLS[RADIATOR.tool].name.toLowerCase()} (or the ${ROLE_INFO[RADIATOR.role].name})`,
              );
        return L(
          `E · prendi ${ITEMS[focus.kind].name}${worth(focus.kind)}`,
          `E · take ${ITEMS[focus.kind].name}${worth(focus.kind)}`,
        );
      case 'stash':
        return inv.count()
          ? L(
              `E · deposita tutto (${inv.value()} lei)`,
              `E · drop off everything (${inv.value()} lei)`,
            )
          : L(
              'Banco della banda: qui si deposita la roba',
              'Gang counter: drop off the stuff here',
            );
      case 'shop':
        return isDay
          ? L(
              'E · lo Zio Tolea, il ricettatore: compra per la banda',
              'E · Uncle Tolea, the fence: buy for the gang',
            )
          : L('Lo Zio Tolea dorme', 'Uncle Tolea is asleep');
      case 'hide':
        return L('E · nasconditi nell’armadio', 'E · hide in the wardrobe');
      case 'villa':
        return villas.prompt(focus.what, player.crouching, !!grab.held || !!lift.held, focus.villa);
      case 'garage':
        return garage.prompt(focus.device);
      case 'elevator':
        if (!elevator?.idle) return L('L’ascensore è in viaggio', 'The lift is moving');
        return focus.inCab
          ? L(`E · piano ${focus.floor + 1}`, `E · floor ${focus.floor + 1}`)
          : L('E · chiama l’ascensore', 'E · call the lift');
      case 'market':
        return isDay
          ? L(
              `E · ${CASHIER_NAME}, il cassiere dello ${MARKET_NAME}: fai la spesa`,
              `E · ${CASHIER_NAME}, the ${MARKET_NAME} cashier: do some shopping`,
            )
          : L('Lo Sputnik è chiuso', 'The Sputnik is shut');
      case 'clothes':
        return isDay
          ? L(
              `E · ${CLERK_NAME}, il commesso: compra i vestiti`,
              `E · ${CLERK_NAME}, the shop assistant: buy clothes`,
            )
          : L('Il negozio di vestiti è chiuso', 'The clothes shop is shut');
      case 'arms':
        return isDay
          ? L(`E · ${DEALER_NAME}: compra le armi`, `E · ${DEALER_NAME}: buy weapons`)
          : L(`${DEALER_NAME} di notte non vende`, `${DEALER_NAME} doesn’t sell at night`);
      case 'heistBoard':
        return isDay
          ? L('E · la lavagna del colpo in banca', 'E · the bank heist board')
          : L(
              'La lavagna del colpo: se ne parla di giorno',
              'The heist board: talk about it by day',
            );
      case 'trophies':
        return isDay
          ? L('E · la bacheca dei trofei della banda', 'E · the gang’s trophy board')
          : L('La bacheca dei trofei', 'The trophy board');
      case 'wardrobe':
        return L(
          'E · armadio: vestiti, borse, attrezzi, armi',
          'E · wardrobe: clothes, bags, tools, weapons',
        );
      case 'secret': {
        const x = SECRETS[focus.kind];
        if (focus.kind === 'cassaforte' && knowsCombo(focus.apt))
          return L(`TIENI E · componi ${COMBO}`, `HOLD E · dial ${COMBO}`);
        return canOpen(role, gear, focus.kind)
          ? L(`TIENI E · ${x.verb}`, `HOLD E · ${x.verb}`)
          : L(
              `${x.name}: serve ${TOOLS[x.tool].name.toLowerCase()} (o ${ROLE_INFO[x.role].name})`,
              `${x.name}: needs ${TOOLS[x.tool].name.toLowerCase()} (or the ${ROLE_INFO[x.role].name})`,
            );
      }
      case 'drawer':
        return L(
          `TIENI E · fruga ${DRAWER_NAME[focus.kind]()}`,
          `HOLD E · search ${DRAWER_NAME[focus.kind]()}`,
        );
      case 'ko':
        return L('E · stendilo da dietro', 'E · knock them out from behind');
      case 'tie':
        return L('TIENI E · legalo con lo scotch', 'HOLD E · tie them up with tape');
      case 'phone':
        return L('TIENI E · spacca il telefono', 'HOLD E · smash the phone');
      case 'tank':
        return L('TIENI E · spacca l’acquario', 'HOLD E · smash the aquarium');
      case 'disarm': {
        const need = DISARM[focus.kind]!;
        const name = TRAP_NAME[focus.kind];
        if (canDisarm(role, gear, focus.kind))
          return focus.kind === 'cane'
            ? L('TIENI E · fattelo amico', 'HOLD E · make friends')
            : L(`TIENI E · disarma: ${name}`, `HOLD E · disarm: ${name}`);
        return L(
          `Attento: ${name}. ${need === 'mani' ? '' : `Serve: ${TOOLS[need].name.toLowerCase()}`}`,
          `Careful: ${name}. ${need === 'mani' ? '' : `Needs: ${TOOLS[need].name.toLowerCase()}`}`,
        );
      }
      case 'board':
        if (isDay)
          return L(
            'E · lavagna: chi fa cosa stanotte, mappa e soffiate',
            'E · blackboard: who does what tonight, map and tips',
          );
        return canClose()
          ? L('E · chiudi la notte (tutti alla base)', 'E · end the night (everyone at the base)')
          : L(
              'Lavagna: il capo chiude la notte da qui',
              'Blackboard: the boss ends the night from here',
            );
    }
  }

  /** il colpo: quanto è alzato il ponte, e da quanto si tiene premuto per rialzarsi da soli */
  let heistLift = 0;
  let selfHelp = 0;

  // ---- orologio della notte ----
  const nightT0 = performance.now() - (isDay ? d.lobby.dayElapsed : d.lobby.nightElapsed);
  let hour = isDay ? DAY_START_HOUR : NIGHT_START_HOUR;
  let lastShift = 0;
  let warned = 0;
  const two = (n: number) => String(n).padStart(2, '0');

  let wasLifting = false;
  let walked = 0;
  let barkIn = 8;
  const lastFeet = new THREE.Vector3().copy(city.spawns[0]!);
  // chi è già a terra (per chi arriva a notte iniziata)
  if (!isDay)
    for (const [key, s] of Object.entries(net.world.bodies)) {
      lift.onBody(key, s, '');
      if (s.dead) bleedOut(key, s.pos, true);
    }
  sfx.beep();
  d.glitch(isDay ? 0.5 : 0.9);
  if (heist)
    toast(
      L(
        'Il colpo. Q tira fuori la 9mm, R ricarica. Gli obiettivi sono in alto a sinistra.',
        'The heist. Q draws the 9mm, R reloads. Objectives are at the top left.',
      ),
    );
  else if (!isDay) toast(L('Si esce. Occhio ai vicini.', 'Out we go. Mind the neighbours.'));

  // ---- HUD ----
  const prompt = $('prompt');
  const cross = $('crosshair');
  const bar = $('progress');
  const barFill = bar.firstElementChild as HTMLElement;
  const osd = $('loot-osd');
  const hud = createHud();
  /** fino a quando lampeggia la cornetta dopo che qualcuno ha chiamato */
  let calledUntil = 0;
  const stealth = $('stealth');
  const stealthMark = stealth.querySelector('b')!;
  const stealthFill = stealth.querySelector('i')!;
  const stealthArrow = stealth.querySelector('span')!;
  cross.classList.add('on');

  return {
    player,
    /** l'inventario aperto si disegna sopra il gioco, sotto il filtro VHS */
    overlay: (r: THREE.WebGLRenderer) => inv.render(r),
    /** ora del giorno sull'orologio della videocamera (decimale) */
    /** secondi dalla sirena del cambio turno di Navi */
    get sinceShift() {
      return sinceShift(!isDay, hour);
    },
    get bridgeUp() {
      return bridge.lift > 0.02;
    },
    get hour() {
      return hour;
    },
    phase: d.phase,
    /** tutti i giocatori dall'ultimo snapshot (io compreso) */
    get players() {
      return others;
    },
    /** furgone e auto del colpo in giro: il traffico ci sta attento */
    heistRides: () => jobs.onRoad,
    /** inventario aperto o arrestato: niente pausa se si perde il puntatore */
    get uiOpen() {
      return invOpen || arrested || askOpen || atPanel();
    },
    closeUi() {
      if (invOpen) setInv(false);
      setAsk(false);
      setWardrobe(false);
      setWorkshop(false);
      setMarket(false);
      setClothes(false);
      setArms(false);
    },
    setEnabled(on: boolean) {
      enabled = on;
      player.setEnabled(on && !invOpen);
      if (!on) holdE = false;
    },

    get lights() {
      return [
        ...(militia.lights as PointLight[]),
        ...residents.lights,
        ...gunfx.lights,
        ...(party?.lights ?? []),
        ...bank.lights,
      ];
    },
    update(dt: number, t: number) {
      for (const g of ragdolls) {
        // finché è ancora a terra (in braccio, o lanciato) il suo ragdoll resta
        const lying = others.some((p) => p.id === g.id && p.down && !p.arrested);
        if (!lying || g.t < (g.life ?? 8) - 0.3) g.t += dt;
        g.r.update(dt);
      }
      // chi è in braccio al Forte: più in basso degli occhi, dalla parte della spalla destra
      camera.getWorldDirection(holdDir);
      holdAt
        .set(Math.cos(player.yaw), 0, -Math.sin(player.yaw))
        .multiplyScalar(0.42)
        .add(camera.position)
        .addScaledVector(holdDir, 1.1);
      holdAt.y = Math.max(holdAt.y - 0.15, player.feet.y + 1.2);
      if (lift.held) {
        // mai oltre il muro che si ha davanti: lasciato lì in mezzo, finirebbe fuori dal palazzo
        const reach = holdAt.clone().sub(camera.position);
        const len = reach.length();
        const wall = d.phys.rayHit(
          camera.position,
          reach.divideScalar(len),
          len + 0.4,
          player.collider,
          true,
        );
        if (wall)
          holdAt
            .copy(camera.position)
            .addScaledVector(reach, Math.max(0.15, wall.point.distanceTo(camera.position) - 0.4));
      }
      lift.pre(dt, holdAt);
      // i ragdoll degli altri restano un po' a terra, poi se li portano via
      for (const g of [...ragdolls]) {
        if (g.id !== net.selfId && g.t > (g.life ?? 8)) {
          g.r.dispose();
          ragdolls.splice(ragdolls.indexOf(g), 1);
        }
      }
      militia.update(dt);
      // la macchina è un corpo dinamico: passi di fisica da al massimo 1/60 s, anche se il gioco va lento
      const subs = Math.min(4, Math.max(1, Math.ceil(dt * 60 - 0.01)));
      d.phys.world.timestep = dt / subs;
      // in macchina o no: lo decide il server (i posti)
      const mySeat = car.seatOf(net.selfId);
      if (mySeat >= 0 && !arrested && !player.riding && performance.now() > exitUntil) startRide();
      // sul motorino: lo decide il server (moped.rider)
      const mine = moped.mine;
      if (mine && !onMoped && !arrested && !down && mySeat < 0 && performance.now() > exitUntil)
        startMoped();
      if (!mine && onMoped) leaveMoped(true);
      moped.controls = enabled && !askOpen && !invOpen && !mapOn && !arrested && onMoped;
      moped.preStep(dt, throwOff);
      {
        const mineS = [sidecar, ...jobs.rides.values()].find((r) => r?.mine) ?? null;
        if (
          mineS &&
          !onSidecar &&
          !arrested &&
          !down &&
          mySeat < 0 &&
          !onMoped &&
          performance.now() > exitUntil
        )
          startSidecar(mineS);
        // il server l'ha preso in consegna davanti al garage, o mi ha fatto scendere
        if (!mineS && onSidecar) leaveSidecar();
        const ctl = enabled && !askOpen && !invOpen && !mapOn && !arrested && onSidecar;
        for (const r of [sidecar, ...jobs.rides.values()]) if (r) r.controls = ctl && r === ridden;
        sidecar?.preStep(dt);
        sidecar?.update();
        jobs.preStep(dt);
        jobs.update(dt);
      }
      if (mySeat < 0 && player.riding && !hideout && !onMoped && !onSidecar) {
        player.setRide(null);
        view.visible = true;
      }
      car.controls = enabled && !askOpen && !invOpen && !mapOn && !arrested && mySeat === 0;
      car.cabin =
        enabled && !askOpen && !invOpen && !mapOn && !arrested && mySeat >= 0 && player.riding;
      for (let i = 1; i < subs; i++) {
        car.preStep(dt / subs);
        d.phys.world.step();
      }
      car.preStep(dt / subs);
      if (arrested) {
        d.phys.world.step();
        lift.post(dt);
        idleHomes(dt, t);
        updateSpectator(dt);
        updateShots(dt);
        remotes.update(dt);
        updateLoot(dt);
        updateClock();
        updateBank(dt);
        return;
      }
      carWatch.track(dt, car.position, car.quaternion);
      updateBank(dt);
      if (trigger && view.weapon === 'mitra9' && enabled && !invOpen && !player.riding) fire();
      view.silenced = heist && silent();
      // l'ufficio NAVI: chi c'è, cosa fa, se le guardie mi vedono, se punto l'arma a qualcuno
      places.update(dt, t, player.feet);
      annexes.update(dt);
      office.update(dt, {
        id: net.selfId,
        feet: player.feet,
        eye: camera.getWorldPosition(new THREE.Vector3()),
        look: camera.getWorldDirection(new THREE.Vector3()),
        crouching: player.crouching,
        gun: !!view.weapon,
        out: !!down || !!hideout || player.riding,
      });
      // di giorno l'arma si tiene in mano solo dentro l'ufficio NAVI
      if (isDay && view.weapon && !inOffice(feetPos())) {
        view.weapon = null;
        toast(
          L(
            'Di giorno, in strada, l’arma resta in tasca.',
            'By day, out on the street, the gun stays in your pocket.',
          ),
        );
      }
      // tornato alla base, dopo un giro all'ospedale o in caserma
      if (officeHome && performance.now() > officeHome && !down) {
        officeHome = 0;
        const home = city.spawns[0]!;
        player.teleport(home.x, home.y, home.z, city.spawnYaw);
        d.glitch(0.6);
      }
      if (down) {
        // guardi il tuo pupazzo a terra, poi ti rialzi dove sei finito
        d.phys.world.step();
        grab.afterStep(dt);
        if (!lift.isLifted(bodyKey('compagno', net.selfId))) down.t += dt;
        down.rag.update(dt);
        lift.post(dt);
        idleHomes(dt, t);
        const h = down.rag.head.position;
        camera.position.lerp(downCam.set(h.x + 1.5, h.y + 1.7, h.z + 1.5), Math.min(1, dt * 6));
        camera.lookAt(h);
        const b = down.rag.torso;
        net.sendMove([b.x, b.y - 0.3, b.z], player.yaw, null, undefined, { down: true });
        setListener(camera.position.x, camera.position.y, camera.position.z, player.yaw);
        updateShots(dt);
        if (heistDown()) downTick(dt);
        else if (down.t > (heist ? 0.5 : DOWN_TIME)) {
          getUp();
          prompt.textContent = '';
          bar.classList.remove('on');
        }
        remotes.update(dt);
        updateLoot(dt);
        updateClock();
        updateBank(dt);
        return;
      }
      checkHits();
      checkTrips(dt);
      const clock = (performance.now() - nightT0) / 1000;
      if (!isDay && !arrested && (!player.riding || hideout)) {
        // abitanti in piedi: chi colpisce me
        const people = [
          ...others
            .filter((p) => p.id !== net.selfId && !p.arrested && !p.hidden)
            .map((p) => ({ id: p.id, pos: new THREE.Vector3(...p.pos) })),
          ...(down || hideout ? [] : [{ id: net.selfId, pos: player.feet.clone() }]),
        ];
        const eyePos = camera.getWorldPosition(new THREE.Vector3());
        const ev = residents.update(
          dt,
          t,
          clock,
          people,
          down
            ? null
            : {
                id: net.selfId,
                feet: player.feet,
                eye: eyePos,
                look: camera.getWorldDirection(new THREE.Vector3()),
                crouching: player.crouching,
                torch: torchOn(),
                moving: player.moving,
                running: player.running,
                hidden: !!hideout,
                gun: !!view.weapon && !hideout,
              },
        );
        for (const apt of ev.spotted) net.send({ t: 'spot', apt, at: feetPos() });
        for (const apt of ev.suspected) net.send({ t: 'suspect', apt, at: feetPos() });
        for (const apt of ev.aimed) net.send({ t: 'aim', apt });
        if (ev.shot) net.send({ t: 'resShot', apt: ev.shot.apt, hit: ev.shot.hit });
        for (const l of ev.lines) toast(l);
        if (ev.hit) {
          if (ev.hit.kind === 'nonno')
            toast(L('Il nonno ti ha preso a scopate!', 'Grandpa whacked you with his broom!'));
          else if (ev.hit.kind === 'padre')
            toast(L('Il padre ti ha steso con un pugno.', 'The father knocked you down.'));
          else
            toast(
              ev.hit.fall
                ? L('L’ubriaco ti ha steso.', 'The drunk knocked you down.')
                : L('L’ubriaco ti ha centrato. Barcolli.', 'The drunk landed one. You stagger.'),
            );
          if (ev.hit.fall) fallMe(ev.hit.push);
          makeNoise(8, 'botte');
        }
        // trappole sotto i miei piedi, e i cani
        const tr = traps.update(
          dt,
          down || hideout
            ? null
            : { pos: player.feet, crouching: player.crouching, running: player.running },
          people.map((p) => (p.id === net.selfId ? player.feet : p.pos)),
        );
        if (tr.tripped) {
          tripCool = 0;
          fallMe(
            new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw))
              .multiplyScalar(4)
              .setY(1.5),
          );
        }
        if (tr.shocked) {
          sfx.zap(feetPos());
          d.glitch(0.9);
          toast(
            L('LA SCOSSA! Un filo scoperto nella pozzanghera.', 'ZAP! A bare wire in the puddle.'),
          );
          fallMe(
            new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw))
              .multiplyScalar(3)
              .setY(2),
          );
        }
        if (tr.snared) {
          snared = true;
          d.glitch(0.9);
          toast(
            L(
              'SNAP! Una tagliola per orsi. Tieni E per aprirla.',
              'SNAP! A bear trap. Hold E to open it.',
            ),
          );
          makeNoise(7, 'tagliola');
        }
        if (tr.pinched) {
          limp = Math.max(limp, 6);
          d.glitch(0.5);
          toast(
            L(
              'SNAP! Una trappola per topi. Zoppichi, e ti hanno sentito.',
              'SNAP! A mousetrap. You’re limping, and they heard you.',
            ),
          );
        }
        if (tr.growled)
          toast(
            L(
              'Il cane ti ha sentito e ringhia: allontanati, o si scatena.',
              'The dog heard you and growls: back off, or it goes wild.',
            ),
          );
        if (tr.bitten) {
          toast(
            L('Il cane ti azzanna i pantaloni!', 'The dog sinks its teeth into your trousers!'),
          );
          if (inv.spill(1.4)) toast(L('E ti è caduta della roba.', 'And you dropped some stuff.'));
          makeNoise(6, 'cane');
        }
        // le macerie della scala crollata non si scavalcano con le mani piene
        barricades.update(!!grab.held || !!lift.held);
        // il nonno del capanno: chi gli gira attorno lo sveglia, e col fucile mira
        if (guards) {
          const gv = guards.update(
            dt,
            {
              id: net.selfId,
              feet: player.feet,
              crouching: player.crouching,
              out: !!down || !!hideout || arrested,
            },
            { pos: car.position, speed: car.speed },
            (id) =>
              id === net.selfId
                ? player.feet
                : (() => {
                    const o = others.find((p) => p.id === id);
                    return o ? new THREE.Vector3(...o.pos) : null;
                  })(),
          );
          if (gv.woke) net.send({ t: 'guard', apt: gv.woke });
          if (gv.fire) net.send({ t: 'guardShot', apt: gv.fire.apt, hit: gv.fire.hit });
        }
        // la portinaia sveglia che mi vede dal vetro
        if (porters) {
          const bi = porters.update(player.feet, player.crouching, !!down || !!hideout || arrested);
          if (bi !== null) net.send({ t: 'porter', bi });
        }
        // la festa di nozze: chi mi vede, la hora, la rissa
        if (party) {
          const pv = party.update(
            dt,
            {
              feet: player.feet,
              dressed: dressedForWedding(fullOutfit(net.lobby.gang.outfits?.[net.selfId])),
              strange:
                strangeT > 0 ||
                !!view.weapon ||
                !!grab.held ||
                !!lift.held ||
                !!partyHome?.inHouse(player.feet),
              gone: !!down || !!hideout,
            },
            [player.feet, ...people.filter((p) => p.id !== net.selfId).map((p) => p.pos)],
            !!net.world.partyCaos,
          );
          for (const l of pv.lines) toast(l);
          if (pv.caught) net.send({ t: 'partyCaos', at: pv.caught.toArray() as Vec3 });
          if (pv.hit) {
            toast(L('Gli invitati ti prendono a pugni!', 'The wedding guests start punching you!'));
            fallMe(pv.hit);
          }
          if (pv.danceTo) {
            const f = player.feet;
            player.shift(pv.danceTo.x - f.x, 0, pv.danceTo.z - f.z);
          }
        }
        strangeT = Math.max(0, strangeT - dt);
        // la torcia puntata in faccia a chi dorme lo sveglia piano piano
        const look = camera.getWorldDirection(new THREE.Vector3());
        for (const s of residents.sleepers()) {
          if (s.up || !torchOn() || !s.inside(player.feet)) continue;
          const to = s.head.clone().sub(camera.position);
          const dist = to.length();
          if (dist < 6 && to.normalize().dot(look) > 0.93)
            torchGlare.set(s.key, (torchGlare.get(s.key) ?? 0) + dt * 1.5);
        }
        // lo Scassinatore fiuta le trappole appena entra
        if (role === 'scassinatore')
          for (const a of loot.apartments()) {
            if (
              sniffed.has(a.id) ||
              !a.bounds.containsPoint(player.feet.clone().setY(player.feet.y + 0.5))
            )
              continue;
            sniffed.add(a.id);
            const found = traps.inApt(a.id);
            if (found.length)
              toast(
                L(
                  `Occhio, trappole: ${found.map((k) => TRAP_NAME[k]).join(', ')}.`,
                  `Watch out, traps: ${found.map((k) => TRAP_NAME[k]).join(', ')}.`,
                ),
              );
          }
      } else if (!isDay) {
        idleHomes(dt, t);
      }
      // la roba trascinata: la molla tira verso un punto davanti alla videocamera
      player.ignore.clear();
      if (grab.colliderHandle !== null) player.ignore.add(grab.colliderHandle);
      camera.getWorldDirection(holdDir);
      holdAt.copy(camera.position).addScaledVector(holdDir, 1.5);
      holdAt.y = Math.max(holdAt.y, player.feet.y + 0.25);
      grab.update(
        dt,
        holdAt,
        role === 'forte' ? 1.5 : 1,
        () => !sightBlocked(camera.position, holdAt),
      );
      player.crowd.length = 0;
      player.crowd.push(...residents.standing(), ...remotes.standing(), ...d.street.standing());
      // l'ascensore prima di chi gioca: se ci sta dentro, sale e scende con lui
      elevator?.update(player);
      elevator?.carry(loot.grounded());
      player.update(dt, t);
      rescue.update(dt, !player.riding && !player.flying && !down && !arrested);
      grab.afterStep(dt);
      lift.post(dt);
      wardrobe?.update(dt);
      garage.updateCamera(dt);
      updateShots(dt);
      if (player.riding && chase) chaseCamera(dt);
      if (player.riding && !isDay) {
        // il motore si sente; il clacson e le botte svegliano il palazzo
        // il motore si sente: le marmitte rifatte di più (carParts)
        if (mySeat === 0 && car.lampsOn) headlightsOnVillas(dt);
        if (mySeat === 0)
          makeNoise(
            dt * (0.15 + Math.min(1, Math.abs(car.speed) / 20) * 0.5) * car.stats.noise,
            'macchina',
          );
        // il due tempi del motorino ronza forte, e il clacson sveglia come quello della macchina
        // la moto col sidecar: un vecchio motore senza marmitta, si sente da lontano
        if (onSidecar && ridden)
          makeNoise(
            dt *
              (0.6 + Math.min(1, Math.abs(ridden.speed) / 15) * 0.9) *
              (ridden === sidecar ? 1 : 0.4),
            'motorino',
          );
        if (onMoped)
          makeNoise(dt * (0.25 + Math.min(1, Math.abs(moped.speed) / 20) * 0.5), 'motorino');
      }
      if (moped.honks !== seenMopedHonks) {
        seenMopedHonks = moped.honks;
        if (!isDay) makeNoise(4, 'clacson');
      }
      if (car.honks !== seenHonks) {
        seenHonks = car.honks;
        if (!isDay) makeNoise(3, 'clacson');
      }
      if (car.crashes !== seenCrashes) {
        seenCrashes = car.crashes;
        d.glitch(0.25);
        if (!isDay) makeNoise(2, 'incidente');
      }
      // passi: uno ogni tanto di strada percorsa, più secchi al chiuso
      const f = player.feet;
      walked += Math.hypot(f.x - lastFeet.x, f.z - lastFeet.z);
      lastFeet.copy(f);
      if (walked > (player.running ? 1.75 : 1.2)) {
        walked = 0;
        if (!player.riding && !player.crouching) sfx.step(indoorsAt(f), undefined, player.running);
      }
      updateMap(dt, t);
      setIndoors(indoorsAt(f));
      updateBody(dt);
      // rumore dei passi: al chiuso si sente, correndo molto di più (le scarpe buone aiutano)
      if (player.moving) {
        const indoor = city.inBuilding(f.x, f.z);
        const running = player.running;
        const shoes = [1, 0.6, 0.4, 0.25][gear.suole] ?? 1;
        const sneak = player.crouching ? 0.15 : 1;
        makeNoise(
          dt * shoes * sneak * (indoor ? (running ? 4.5 : 0.5) : running ? 0.4 : 0),
          'passi',
        );
        // la scala di legno delle villette scricchiola, piano se si sale accucciati
        if (!isDay && city.villas.some((v) => v.onStairs(player.feet))) {
          makeNoise(
            dt * shoes * (player.crouching ? STAIR_CREAK.crouching : STAIR_CREAK.standing),
            'passi',
          );
          stairWalk += dt;
          if (stairWalk > (player.crouching ? 1.8 : 0.9)) {
            stairWalk = 0;
            sfx.creak(feetPos());
          }
        }
      }
      noiseSendIn -= dt;
      if (noiseSendIn <= 0) {
        noiseSendIn = 0.5;
        const why = causes.take();
        // alla festa la musica copre tutto, finché non scoppia la rissa
        if (
          noise > 0.05 &&
          !isDay &&
          !inBase(feetPos()) &&
          !party?.covers(player.feet, !!net.world.partyCaos)
        )
          net.send({ t: 'noise', pos: feetPos(), amount: noise, why });
        // i bambini delle culle qui vicino: col troppo rumore piangono (lo dice al server chi fa rumore)
        if (!isDay && !arrested)
          d.cribs.hear(player.feet, noise, (key, pos) =>
            net.send({ t: 'cry', key, pos: pos.toArray() as Vec3 }),
          );
        // quanto di questo rumore (più la torcia in faccia) arriva a chi dorme qui vicino
        if (!isDay && !arrested)
          for (const s of residents.sleepers()) {
            const amount = noise * hearing(s, player.feet) + (torchGlare.get(s.key) ?? 0);
            if (amount > 0.02) net.send({ t: 'disturb', apt: s.key, amount });
          }
        torchGlare = new Map();
        loud = noise;
        noise = 0;
      }
      setListener(camera.position.x, camera.position.y, camera.position.z, player.yaw);
      // ogni tanto un cane abbaia lontano
      barkIn -= dt;
      if (barkIn < 0 && !isDay) {
        barkIn = 15 + Math.random() * 30;
        const a = Math.random() * Math.PI * 2;
        sfx.bark([f.x + Math.cos(a) * 70, 0, f.z + Math.sin(a) * 70]);
      }
      let room = 9;
      if (view.weapon) {
        camera
          .getWorldPosition(gunAt)
          .add(gunSide.set(0.16, -0.1, 0).applyQuaternion(camera.quaternion));
        room = d.phys.ray(gunAt, camera.getWorldDirection(gunSide), 1.3, player.collider);
      }
      view.update(dt, player.feet, player.yaw, player.moving, player.crouching, room);
      remotes.update(dt);
      updateLoot(dt);
      net.sendMove(feetPos(), player.yaw, grab.held?.kind ?? null, grab.heldPose, {
        crouch: player.crouching,
        torch: torchOn(),
        hidden: !!hideout,
        weapon: view.weapon ?? undefined,
        smoke: smokeLeft > 0,
        lift: lift.heldPos,
      });
      if (!!lift.held !== wasLifting) {
        wasLifting = !!lift.held;
        refreshCarry();
      }

      updateFocus();
      const bj = bank.job;
      if (bj) focus = null;
      // si tiene premuto E: tagliola da aprire, porta, posto chiuso, trappola da disarmare
      const job =
        !holdE || mapOn || player.riding
          ? null
          : bj
            ? bj.time
              ? { ...bj, time: () => bj.time, noise: 0, why: 'scasso' as const }
              : null
            : isDay
              ? null
              : holdJob();
      if (job) {
        if (picking?.key !== job.key) picking = { key: job.key, time: job.time(), done: 0 };
        picking.done += dt * perks.pick;
        if (Math.random() < dt * (job.sound ? 3 : 7)) (job.sound ?? sfx.pickClick)();
        makeNoise(dt * job.noise, job.why);
        if (picking.done >= picking.time) {
          job.done();
          picking = null;
          holdE = false;
        }
      } else picking = null;
      view.setPicking(!!picking);
      bar.classList.toggle('on', !!picking);
      if (picking) barFill.style.width = `${Math.min(100, (picking.done / picking.time) * 100)}%`;

      cross.classList.toggle('hot', !!focus);
      cross.classList.toggle('on', enabled && !mapOn && !atPanel());
      const hint = lift.held
        ? isStrong()
          ? L('CLIC · lancia · R posa', 'CLICK · throw · R put down')
          : L('R · posalo', 'R · put them down')
        : liftable
          ? lift.wait > 0
            ? L(`Fiatone: ${Math.ceil(lift.wait)} s`, `Out of breath: ${Math.ceil(lift.wait)} s`)
            : `R · ${liftLine(liftable.key)}`
          : '';
      prompt.innerHTML =
        invOpen || mapOn || !enabled || atPanel()
          ? ''
          : [promptText(), hint].filter(Boolean).join('<br>');

      sfx.money(net.lobby.gang.money);
      if (isDay) arrestHud(0);
      osd.innerHTML = heist
        ? `${L('IN AUTO', 'IN THE CAR')} ${'■'.repeat(Math.min(15, bank.state?.car ?? 0)) || '—'}${bank.state?.samovar === 'auto' ? L(' + SAMOVAR', ' + SAMOVAR') : ''}`
        : isDay
          ? `<span>${L('CASSA', 'CASH')}</span> ${net.lobby.gang.money} L`
          : `${inv.count() ? `<span>${L('ADDOSSO', 'ON YOU')}</span> ${inv.value()} L<br>` : ''}<span>BASE</span> ${net.world.stashValue} L${chaseHud()}`;
      prompt.classList.toggle('low', player.riding && !hideout);
      hud.car(
        enabled && mySeat === 0 && player.riding && !mapOn
          ? {
              gear: car.gearName,
              kmh: Math.abs(car.speed) * 3.6,
              revs: car.revs,
              auto: car.auto,
              radio: car.radio ? RADIO_NAMES[car.radio]! : '',
            }
          : null,
      );
      hud.update(
        isDay || !enabled
          ? null
          : {
              noise: Math.min(1, loud / 5),
              alarm: alarm / ALARM_CALL,
              calling: residents.calling()
                ? 'now'
                : performance.now() < calledUntil
                  ? 'done'
                  : null,
              cops: militia.positions().length,
              stance: player.riding || down ? null : player.crouching ? 'crouch' : 'stand',
              torch: torchOn(),
              limp: limp > 0 || snared,
              gun:
                view.weapon && !player.riding
                  ? {
                      kind: view.weapon,
                      loaded:
                        view.weapon === 'fucile'
                          ? barrels
                          : view.weapon === 'pistola9' || view.weapon === 'mitra9'
                            ? magazine[view.weapon]
                            : ammo[view.weapon],
                      spare:
                        view.weapon === 'fucile'
                          ? ammo.fucile - barrels
                          : view.weapon === 'pistola9' || view.weapon === 'mitra9'
                            ? ammo[view.weapon] - magazine[view.weapon]
                            : 0,
                      clip: WEAPONS[view.weapon].clip,
                    }
                  : null,
              skill: player.riding || down || arrested ? null : skillNow(),
            },
      );
      updateStealth();
      updateClock();
      updateBridge(dt);
    },
    dispose() {
      disposeAll();
    },
    isLifted: lift.isLifted,
    /** per i test da console */
    debug: {
      villas,
      party,
      porters,
      places,
      office,
      bank,
      guards,
      car,
      sidecar,
      jobs,
      heistMusic,
      barricades,
      rescue,
      galleries,
      villaGates,
      bridge,
      lift,
      shotTargets,
      gunfx,
      inv,
      residents,
      traps,
      secrets,
      drawers,
      phones,
      gear,
      fallMe,
      fire,
      view,
      get snared() {
        return snared;
      },
      hold(on: boolean) {
        holdE = on;
      },
      get focus() {
        return focus;
      },
      pressE,
      grab,
      militia,
      get alarm() {
        return alarm;
      },
    },
  };

  /** al chiuso: nei palazzi, o nella banca sotto la mappa */
  function indoorsAt(f: THREE.Vector3) {
    if (f.y < -20) return inBank([f.x, f.y, f.z]);
    const place = placeAt(f.x, f.z);
    return (
      place === 'municipio' ||
      place === 'chiesa' ||
      city.villas.some((v) => v.annex?.inside(f)) ||
      city.inBuilding(f.x, f.z)
    );
  }
  /** la banca, e quello che si legge a schermo durante il colpo */
  function updateBank(dt: number) {
    bank.update(dt, {
      id: net.selfId,
      feet: player.feet,
      eye: camera.getWorldPosition(new THREE.Vector3()),
      look: camera.getWorldDirection(new THREE.Vector3()),
      crouching: player.crouching,
      gun: !!view.weapon,
      out: !!down || arrested,
      riding: player.riding,
    });
    heistMusic?.update(!!bank.state?.loud);
    hintHud?.update(
      mapOn || invOpen || arrested ? null : (jobs.hint(performance.now()) ?? guide()),
      camera,
    );
    if (!heistHud || !bank.state) return;
    heistHud.update({
      h: bank.state,
      selfId: net.selfId,
      players: others,
      inside: bank.inside,
      base: [TROPHY_POINT.x, TROPHY_POINT.y, TROPHY_POINT.z],
      feet: player.feet,
      car: car.position,
      camera,
      heightAt: city.heightAt,
      now: car.serverNow(),
      quiet: mapOn || invOpen || arrested,
    });
  }
  /** a terra nel colpo: si aspetta un compagno; una volta sola ci si rialza da soli tenendo premuto E */
  function downTick(dt: number) {
    const m = bank.state!.men[net.selfId]!;
    const left = Math.max(0, Math.ceil((m.down! - car.serverNow()) / 1000));
    selfHelp = holdE && !m.self ? selfHelp + dt : 0;
    bar.classList.toggle('on', selfHelp > 0);
    barFill.style.width = `${Math.min(100, (selfHelp / 4) * 100)}%`;
    if (selfHelp > 4) {
      selfHelp = 0;
      holdE = false;
      net.send({ t: 'heist', act: { a: 'self' } });
    }
    prompt.innerHTML =
      L(`A TERRA · ${left} s`, `DOWN · ${left} s`) +
      '<br>' +
      (m.self
        ? L('Aspetta un compagno che ti rialzi', 'Wait for a friend to get you up')
        : L(
            'TIENI E · rialzati da solo (una volta sola)',
            'HOLD E · get up on your own (only once)',
          ));
    cross.classList.remove('on');
  }

  /** abitanti, cani e trappole quando non mi vedono e non ne faccio scattare: a terra, preso, in macchina */
  function idleHomes(dt: number, t: number) {
    if (isDay) return;
    const people = others
      .filter((p) => p.id !== net.selfId && !p.arrested && !p.hidden)
      .map((p) => ({ id: p.id, pos: new THREE.Vector3(...p.pos) }));
    residents.update(dt, t, (performance.now() - nightT0) / 1000, people, null);
    traps.update(
      dt,
      null,
      people.map((p) => p.pos),
    );
  }

  /** il punto di domanda che si riempie mentre qualcuno si accorge di te, con la freccia verso di lui */
  function updateStealth() {
    const w = bank.watcher() ?? (isDay ? null : residents.watcher());
    stealth.classList.toggle('on', !!w);
    if (!w) return;
    const sure = w.aware >= 1 || w.chasing;
    stealth.classList.toggle('sure', sure);
    stealthMark.textContent = sure ? '!' : '?';
    stealthFill.style.height = `${Math.round(w.aware * 100)}%`;
    const a = Math.atan2(w.pos.x - player.feet.x, -(w.pos.z - player.feet.z)) + player.yaw;
    stealthArrow.style.transform = `rotate(${a}rad)`;
  }

  function updateSpectator(dt: number) {
    arrestT += dt;
    hud.update(null);
    const mine = ragdolls.find((g) => g.id === net.selfId);
    const alive = others.filter((p) => !p.arrested && p.id !== net.selfId && p.pos[1] > -50);
    if (arrestT < 4 || !alive.length) {
      // guardi il tuo pupazzo a terra
      const h = mine?.r.head.position ?? player.feet;
      camera.position.set(h.x + 1.8, h.y + 2.2, h.z + 1.8);
      camera.lookAt(h);
    } else {
      const p = alive[((watching % alive.length) + alive.length) % alive.length]!;
      // dietro le spalle, più vicino se c'è un muro
      const head = new THREE.Vector3(p.pos[0], p.pos[1] + 1.7, p.pos[2]);
      let want = head;
      for (const dist of [2.6, 1.8, 1.1, 0.5]) {
        want = head
          .clone()
          .add(new THREE.Vector3(Math.sin(p.yaw) * dist, 0.4, Math.cos(p.yaw) * dist));
        if (!d.phys.blocked(head, want, 0)) break;
      }
      camera.position.lerp(want, Math.min(1, dt * 4));
      camera.lookAt(p.pos[0], p.pos[1] + 1.2, p.pos[2]);
      $('arrest-sub').textContent = L(
        `Guardi ${p.name} · SPAZIO cambia · all'alba: ${deadMe ? `funerale, ${FUNERAL}` : `cauzione, ${BAIL}`} lei`,
        `Watching ${p.name} · SPACE switches · at dawn: ${deadMe ? `funeral, ${FUNERAL}` : `bail, ${BAIL}`} lei`,
      );
    }
    setListener(camera.position.x, camera.position.y, camera.position.z, 0);
    prompt.textContent = '';
    cross.classList.remove('on');
  }

  function updateMap(dt: number, t: number) {
    mapUp += ((mapOn ? 1 : 0) - mapUp) * Math.min(1, dt * 10);
    const inNavi = player.feet.x > NAVI_SHORE_X;
    const sheet = inNavi ? naviMap : quarterMap;
    if (sheet !== handMap) {
      handMap.group.visible = false;
      handMap = sheet;
    }
    handMap.group.visible = mapUp > 0.02;
    handMap.group.position.y = -0.7 + mapUp * 0.69;
    const notes = mapOn && enabled;
    if (notes !== notesOn || (notes && inNavi !== notesNavi)) {
      notesOn = notes;
      notesNavi = inNavi;
      if (notes)
        mapNotes.querySelector('div')!.innerHTML = inNavi
          ? naviHtml(tips)
          : tipsHtml(tips, isDay ? net.lobby.gang : gang);
      mapNotes.querySelector('h3')!.textContent = inNavi ? 'NAVI' : L('SOFFIATE', 'TIPS');
      mapNotes.classList.toggle('hidden', !notes);
      // con tante soffiate il foglietto si stringe, per stare tutto nello schermo
      mapNotes.classList.remove('many');
      if (notes && mapNotes.scrollHeight > mapNotes.clientHeight) mapNotes.classList.add('many');
    }
    // con la mappa aperta si cammina piano
    limp = Math.max(0, limp - dt);
    perks.update(dt);
    player.mods.walk = snared
      ? 0
      : carryWalk * (mapOn ? 0.6 : 1) * (limp ? 0.6 : 1) * perks.walk * heistPace(bank.me);
    player.mods.canRun = !limp && !snared && !lift.held && (!grab.held || role === 'forte');
    player.mods.jump = !snared && !party?.dancing;
    if (party?.dancing) player.mods.walk = 0;
    if (!handMap.group.visible) return;
    const f = player.feet;
    handMap.update(
      {
        self: { x: f.x, z: f.z, yaw: player.yaw },
        mates: others
          .filter((p) => p.id !== net.selfId && !p.arrested && p.pos[1] > -50)
          .map((p) => ({
            x: p.pos[0],
            z: p.pos[2],
            color: p.role ? ROLE_COLOR[p.role] : [0.5, 0.5, 0.5],
          })),
        cops: lv('radio') >= 2 ? militia.positions().map((p) => ({ x: p.x, z: p.z })) : [],
        car: { x: car.position.x, z: car.position.z, yaw: car.yaw },
        tips: tips.map((x) => x.apt.doorCenter),
      },
      t,
    );
  }

  /** il fiatone dopo una corsa lunga, e il cuore in gola con un agente alle calcagna: li sente solo chi gioca */
  function updateBody(dt: number) {
    effort = Math.max(0, Math.min(16, effort + (player.running ? dt : -dt * 1.4)));
    breathIn -= dt;
    if (effort > 6 && breathIn <= 0) {
      breathIn = 2.5;
      sfx.breath(0.5 + (effort - 6) / 10);
    }
    heartIn -= dt;
    if (heartIn > 0 || arrested) return;
    const near = militia.closest(player.feet);
    if (near > 22) return;
    heartIn = 0.5 + near / 40;
    sfx.heart(1 - near / 30);
  }

  /** il ponte di Navi: si muove con l'orologio, avvisa, e chi torna a nuoto perde la roba */
  function updateBridge(dt: number) {
    const paid = !!net.lobby.gang.bridge;
    const was = bridge.lift;
    // nel colpo il ponte è giù; con l'allarme il guardiano lo alza, e dalla garitta lo si riabbassa piano
    const up = bank.state?.bridge;
    if (heist) {
      const want = up ? Math.min(1, (car.serverNow() - up) / BRIDGE_RISE_MS) : 0;
      heistLift += Math.max(-dt / 8, Math.min(dt, want - heistLift));
    }
    bridge.update(paid, hour, player.feet, heist ? heistLift : undefined);
    if (heist && was === 0 && bridge.lift > 0) {
      const at = bridge.noiseAt;
      sfx.bridge([at.x, at.y, at.z]);
    }
    // la sirena del turno: si sente solo a Navi
    const shift = sinceShift(!isDay, hour);
    if (lastShift < 0 && shift >= 0 && player.feet.x > NAVI_SHORE_X) {
      sfx.siren([468, 9, -58]);
      if (!heist)
        toast(
          L(
            'La sirena della fabbrica: cambio turno. Per un po’ le strade sono piene.',
            'The factory siren: shift change. The streets will be busy for a while.',
          ),
        );
    }
    lastShift = shift;
    if (isDay || heist) return;
    if (paid && !sirened && hour >= BRIDGE_SIREN_HOUR) {
      sirened = true;
      if (hour < BRIDGE_UP_HOUR) {
        sfx.factory();
        toast(
          L(
            'La sirena di Navi: fra poco il ponte si alza. Chi è di là torni adesso!',
            'The Navi siren: the bridge is about to go up. Anyone over there, come back now!',
          ),
        );
      }
    }
    if (was === 0 && bridge.lift > 0) {
      const at = bridge.noiseAt;
      sfx.bridge([at.x, at.y, at.z]);
      toast(L('Il ponte di Navi si alza.', 'The Navi bridge is going up.'));
    }
    bridgeHintIn -= dt;
    if (bridgeHintIn <= 0 && bridge.waiting(player.feet)) {
      bridgeHintIn = 20;
      toast(
        paid
          ? L(
              'Il ponte ormai è alzato: fino a domani di là non si va.',
              'The bridge is up by now: no crossing until tomorrow.',
            )
          : L(
              'Di notte il ponte è alzato, e la corrente è troppo forte. Lo fa abbassare lo Zio Tolea: si paga di giorno.',
              'At night the bridge is up, and the current is too strong. Uncle Tolea can have it lowered: pay him during the day.',
            ),
      );
    }
    if (arrested || !bridge.swimming(player.feet)) return;
    const gone = [...inv.bagged(), ...(grab.held ? [grab.held.id] : [])];
    if (!gone.length) return;
    // si toglie subito di mano: il server conferma, e intanto non si manda due volte
    for (const id of gone) {
      inv.remove(id);
      grab.forget(id);
    }
    net.send({ t: 'sink', items: gone });
    refreshCarry();
    toast(
      L(
        'Si nuota: quello che avevi in mano e nelle borse è andato a fondo. Le tasche tengono.',
        'You have to swim: what you had in your hands and bags went under. The pockets hold.',
      ),
    );
  }

  function updateClock() {
    // nel colpo il tempo è fermo
    const elapsed = heist ? d.lobby.nightElapsed : performance.now() - nightT0;
    if (isDay) {
      // giorno: dalle 9 al tramonto, poi resta sera finché il capo non fa uscire la banda
      const fr = Math.min(1, elapsed / DAY_REAL_MS);
      const m = DAY_START_HOUR * 60 + fr * DAY_HOURS * 60;
      hour = m / 60;
      $('clock').innerHTML =
        `SEP 14 1996<br>${two(Math.floor(m / 60))}:${two(Math.floor(m % 60))}:${two(Math.floor((m * 60) % 60))}`;
      return;
    }
    // orologio della videocamera: dalle 01:00 all'alba
    const frac = Math.min(1, elapsed / NIGHT_REAL_MS);
    const mins = NIGHT_START_HOUR * 60 + frac * NIGHT_HOURS * 60;
    hour = mins / 60;
    const secs = Math.floor((mins * 60) % 60);
    $('clock').innerHTML =
      `SEP 14 1996<br>${two(Math.floor(mins / 60))}:${two(Math.floor(mins % 60))}:${two(secs)}`;
    if (frac > 0.75 && warned < 1) {
      warned = 1;
      toast(
        L('Il cielo schiarisce: tra poco è l’alba', 'The sky is getting lighter: dawn is near'),
      );
    }
    if (frac > 0.92 && warned < 2) {
      warned = 2;
      toast(
        L(
          'ALBA IMMINENTE: chi non è alla base perde quello che porta!',
          'DAWN IS COMING: whoever isn’t at the base loses what they carry!',
        ),
      );
    }
  }

  function disposeAll() {
    abort.abort();
    arrestHud(0);
    car.controls = false;
    if (player.riding && !hideout) {
      car.flush();
      net.send({ t: 'seat', seat: null });
    }
    militia.dispose();
    residents.dispose();
    party?.dispose();
    porters?.dispose();
    office.dispose();
    places.dispose();
    annexes.dispose();
    bank.dispose();
    heistHud?.dispose();
    barricades.dispose();
    villaGates.dispose();
    bridge.dispose();
    guards?.dispose();
    sidecar?.dispose();
    jobs.dispose();
    car.setGetaway(false);
    hintHud?.dispose();
    heistMusic?.stop();
    villas.dispose();
    elevator?.dispose();
    stealth.classList.remove('on');
    $('closet').classList.remove('on');
    traps.dispose();
    secrets.dispose();
    phones.dispose();
    gunfx.dispose();
    hud.dispose();
    for (const f of flashes) d.scene.remove(f.obj);
    for (const g of ragdolls) g.r.dispose();
    down?.rag.dispose();
    ragdolls.length = 0;
    $('arrest').classList.add('hidden');
    off();
    invOpen = askOpen = false;
    $('inv').classList.add('hidden');
    document.body.classList.remove('bags');
    ask.classList.add('hidden');
    mapNotes.classList.add('hidden');
    camera.remove(quarterMap.group, naviMap.group, cig.group);
    prompt.classList.remove('low');
    quarterMap.dispose();
    naviMap.dispose();
    garage.workshop.close();
    if (!arrested) {
      player.dispose();
      view.dispose();
    }
    remotes.dispose();
    houseRadio.dispose();
    inv.clear();
    cross.classList.remove('on', 'hot');
    prompt.textContent = '';
    bar.classList.remove('on');
    osd.innerHTML = '';
  }
}

const SHOUTS = tl(
  [
    'Un vicino: «Chi è là?!»',
    'Una finestra si accende. «Vasea, sei tu?»',
    'Dal terzo piano: «Chiamo la milizia, eh!»',
    'Un cane abbaia, poi un uomo: «Zitto, Bobik!»',
    'Una nonna: «Ladri! Ladri! ...o è il gatto?»',
  ],
  [
    'A neighbour: «Who’s there?!»',
    'A window lights up. «Vasea, is that you?»',
    'From the third floor: «I’m calling the police, you know!»',
    'A dog barks, then a man: «Quiet, Bobik!»',
    'A granny: «Thieves! Thieves! ...or is it the cat?»',
  ],
);
const SHOT_LINES: Record<ShotHit['who'] | 'tanti', string> = tl(
  {
    dog: 'Un guaito, e poi silenzio.',
    resident: 'Morto. Domani la milizia mette i sigilli.',
    walker: 'Era solo un passante. Era.',
    kid: 'Puff. Sparito nel fumo rosso.',
    lyingKid: 'Puff. Sparito nel fumo rosso.',
    player: 'Era uno dei nostri!',
    cop: 'Milizia a terra!',
    stray: 'Un guaito nel buio. Povero randagio.',
    guest: 'Un invitato a terra. La festa è finita.',
    banca: 'Giù.',
    porter: 'Giù dalla sedia. Da lì non chiama più nessuno.',
    office: "Giù, all'ufficio NAVI. Gli altri urlano.",
    tanti: 'Giù tutti. Come birilli.',
  },
  {
    dog: 'A yelp, then silence.',
    resident: 'Dead. Tomorrow the police seal the place.',
    walker: 'Just a passer-by. Was.',
    kid: 'Poof. Gone in a puff of red smoke.',
    lyingKid: 'Poof. Gone in a puff of red smoke.',
    player: 'That was one of ours!',
    cop: 'Officer down!',
    stray: 'A yelp in the dark. Poor stray.',
    guest: 'A guest goes down. The party’s over.',
    banca: 'Down.',
    porter: 'Out of the chair. Nobody calls from there any more.',
    office: 'Down, at the NAVI office. The others scream.',
    tanti: 'Everybody down. Like skittles.',
  },
);
const LIFT_LINES: Record<string, string> = tl(
  {
    casa: 'sollevalo',
    cane: 'solleva il cane',
    randagio: 'solleva il randagio',
    passante: 'solleva il passante',
    milite: 'solleva il miliziano',
    compagno: 'solleva il compagno',
    bimbo: 'prendi in braccio il bambino',
    neonato: 'prendi il bambino dalla culla',
  },
  {
    casa: 'lift them',
    cane: 'lift the dog',
    randagio: 'lift the stray',
    passante: 'lift the passer-by',
    milite: 'lift the officer',
    compagno: 'lift your mate',
    bimbo: 'pick up the kid',
    neonato: 'take the baby from the cot',
  },
);
const liftLine = (key: string) => LIFT_LINES[bodyOfKey(key).kind] ?? L('sollevalo', 'lift them');
const DAY_DOORS = tl(
  [
    'Di giorno no: la signora del terzo piano vede tutto.',
    'C’è qualcuno in casa: si sente la radio.',
    'Un bambino ti fissa dalle scale. Meglio stanotte.',
  ],
  [
    'Not by day: the lady on the third floor sees everything.',
    'Someone’s home: you can hear the radio.',
    'A kid is staring at you from the stairs. Better tonight.',
  ],
);
/** il seme del bottino della notte numero n (come lo calcola il server) */
const lootSeedFor = (gang: GangState) => gangSeed(CITY_SEED, gang);
const pickLine = (a: string[]) => a[Math.floor(Math.random() * a.length)]!;

export type Night = ReturnType<typeof createNight>;
