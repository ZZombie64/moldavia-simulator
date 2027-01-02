import * as THREE from 'three';
import {
  BOAT_HOME,
  BOAT_ID,
  CITY_SEED,
  DEPOT,
  GANG_MOTO_ID,
  HEIST_MOTO,
  L,
  MOTO_HOME,
  NIGHT_HOURS,
  NIGHT_REAL_MS,
  NIGHT_START_HOUR,
  OFFICE,
  OFFICE_APT,
  PLACES,
  PLACE_IDS,
  annexLoot,
  buildingOf,
  depotItem,
  gangSeed,
  garageOf,
  inBank,
  officeLoot,
  partyVilla,
  placeLoot,
  placeWorld,
  sidecarVilla,
  villaAway,
} from '@game/shared';
import { createHouseRadio } from '../../audio/houseRadio';
import { sfx } from '../../audio/sfx';
import { createRagdoll } from '../../characters/ragdoll';
import { createJobs } from '../../heist/jobs';
import { createPhones } from '../../items/phones';
import { createSecrets, secretSpot } from '../../items/secrets';
import { createTraps } from '../../items/traps';
import { createOffice } from '../../npc/office';
import { createPlaces, keepers } from '../../npc/places';
import { flatCommute, villaCommute } from '../../npc/commute';
import { createResidents } from '../../npc/residents';
import { depotItems } from '../../world/garage/depot';
import { createShiftSigns } from '../../npc/shiftSigns';
import { createWakers } from '../../npc/wakers';
import { toast } from '../../ui/screens';
import { createGangMoto } from '../../vehicles/gangMoto';
import { createGangVan } from '../../vehicles/gangVan';
import { createSidecar } from '../../vehicles/sidecar';
import { createHarbour } from '../harbour';
import { createAnnexes, vintners } from '../annexes';
import { createBarricades } from '../barricades';
import { createBridge } from '../bridge';
import { createGalleries } from '../galleries';
import type { NightDeps } from '../night';
import { createParty } from '../party';
import { createBooths } from '../booths';
import { createPorters } from '../porters';
import { createRescue } from '../rescue';
import { createShedGuards } from '../shedGuards';
import { createVillaGates } from '../villaGates';
import { createVillaTvs } from '../villaTv';
import { createVillas } from '../villas';
import type { Kit } from './kit';
import type { NightState } from './state';

/**
 * Le case e i posti della città in questa fase, come li ha lasciati il server: chi ci abita, trappole, casseforti,
 * telefoni, la festa, le portinaie, l'ufficio, le rimesse, i cancelli. Più i mezzi e i lavori del colpo.
 */
export function createHomes(d: NightDeps, st: NightState, kit: Kit, seconds: () => number) {
  const { net, loot, city, camera, car } = d;
  const { isDay, heist, gang, gear, role, player } = kit;
  loot.applyWorld(
    isDay
      ? {
          lootSeed: net.world.lootSeed,
          openDoors: [],
          // solo la roba della stash, per chi arriva mentre uno la sta portando
          items: Object.fromEntries(
            Object.entries(net.world.items).filter(([id]) => depotItem(id)),
          ),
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
    (apt) => {
      const villa = city.villas.find((v) => v.apt === apt.id);
      if (villa) return villaCommute(villa.walkIn, city.heightAt);
      const well = city.stairwells.find((w) => w.bi === buildingOf(apt.id));
      return well ? flatCommute(apt, well, city.heightAt) : null;
    },
    (key) => !!net.world.offShift?.includes(key),
  );
  /** da fuori si capisce chi è in casa a Navi: finestre, biciclette, tute, scarpe (npc/shiftSigns.ts) */
  const signs = createShiftSigns(
    d.scene,
    homes,
    city.stairwells,
    net.world.lootSeed,
    residents,
    city.heightAt,
  );
  const wakers = createWakers(d.scene);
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
  /** le villette: finestrella, botola, televisore, cane alla catena (game/villas.ts) */
  const villas = createVillas(city.villas, seconds);
  const villaTvs = createVillaTvs(d.scene, city.villas, seconds);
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
        clock: () => seconds(),
        blocked: sightBlocked,
        nav: d.nav,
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
          clock: () => seconds(),
          blocked: sightBlocked,
          isOpen: (bi) => !!city.plan.buildings.find((b) => b.bi === bi)?.open,
          indoors: (x, z) => city.inBuilding(x, z),
          sound: (kind, at, man) => sfx.doze(kind, [at.x, at.y, at.z], man),
          heard: (bi) => net.world.heard?.[bi] ?? [],
        });
  /** i vetri delle guardiole: ci sono anche di giorno e nelle notti del colpo, quando lei non c'è */
  const booths = createBooths(d.scene, city.stairwells, city.isOpen);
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
      const o = st.others.find((p) => p.id === id);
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
  /** la stash nel garage: cambia quando si vende, e cresce col garage */
  let shelf = '';
  const syncDepot = () => {
    const { gang } = net.lobby;
    const now = `${garageOf(gang)} ${gang.depot?.join() ?? ''}`;
    if (now === shelf) return;
    shelf = now;
    loot.setExtra(DEPOT, () => depotItems(gang.depot ?? [], garageOf(gang)));
  };
  syncDepot();
  /** municipio, chiesa e mercato di Navi (npc/places.ts): porte, cassaforte, banchi, la gente di giorno */
  const places = createPlaces({ scene: d.scene, phys: d.phys, isDay, heightAt: city.heightAt });
  for (const id of PLACE_IDS) {
    const p = PLACES[id];
    const y0 = p.y ?? city.heightAt(p.x, p.z);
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
  /** la moto col sidecar nel cortile di una villetta, certe notti (vehicles/sidecar.ts) */
  const sidecar = (() => {
    // nel colpo in cinque: la moto rubata, fuori dal garage
    if (heist && net.world.heist?.moto !== undefined) {
      const sc = createSidecar(
        d.scene,
        d.phys,
        city.heightAt,
        { pos: new THREE.Vector3(...MOTO_HOME.pos), yaw: MOTO_HOME.yaw },
        HEIST_MOTO,
      );
      sc.attach(net.selfId, net.send);
      sc.rescued = () =>
        toast(
          L(
            'Ripescati dal lago: la moto riparte.',
            'Fished out of the lake: the bike starts again.',
            'Os han sacado del lago: la moto vuelve a arrancar.',
          ),
        );
      return sc;
    }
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
  /** la barca a motore del porto (docs/porto.md): di notte si ruba, se no sta al pontile */
  const barca = createSidecar(
    d.scene,
    d.phys,
    city.heightAt,
    { pos: new THREE.Vector3(...BOAT_HOME.pos), yaw: BOAT_HOME.yaw },
    BOAT_ID,
    'barca',
  );
  barca.attach(net.selfId, net.send);
  loot.setBoat(barca.slot);
  /** il porto: scalette, sirena, la lancia della guardia (game/harbour.ts) */
  const harbour = createHarbour({
    scene: d.scene,
    clock: () => seconds(),
    siren: () => net.world.siren,
    wail: (at) => sfx.siren(at),
  });
  d.car.setGetaway(
    heist,
    net.lobby.heistRoles?.[net.selfId] === 'autista',
    !!net.world.heist?.plates,
  );
  /** i setup del colpo in banca: furgone, auto della fuga, trapano, tornitore (heist/jobs.ts) */
  const jobs = createJobs({
    scene: d.scene,
    phys: d.phys,
    loot,
    isDay,
    heist,
    seed: isDay ? gangSeed(CITY_SEED, net.lobby.gang) : net.world.lootSeed,
    gang: () => net.lobby.gang,
    crew: () => net.lobby.players.length,
    selfId: net.selfId,
    role,
    heightAt: city.heightAt,
    send: net.send,
    ridden: () => st.ride.which,
    toast,
    feet: () => player.feet,
    item: (id) => net.world.items[id],
    pliers: () => gear.equip.includes('pinze'),
  });
  /** il furgone rotto di Navi (vehicles/gangVan.ts) */
  const van = createGangVan({
    scene: d.scene,
    phys: d.phys,
    heightAt: city.heightAt,
    selfId: net.selfId,
    send: net.send,
    car: d.car,
    gang: () => net.lobby.gang,
  });
  /** la moto della banda, comprata da Ponchutov (vehicles/gangMoto.ts) */
  const moto = createGangMoto({
    scene: d.scene,
    phys: d.phys,
    heightAt: city.heightAt,
    selfId: net.selfId,
    send: net.send,
  });
  loot.setMotos((apt) => {
    if (apt === GANG_MOTO_ID) return moto.ride;
    return sidecar?.apt === apt ? sidecar : (jobs.rides.get('moto') ?? null);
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

  /** le ringhiere dei ballatoi (game/galleries.ts): ci si salta giù e ci si cala la roba */
  const galleries = createGalleries(city.stairwells, city.heightAt);

  return {
    sealed,
    away,
    updateLoot,
    houseRadio,
    sightBlocked,
    residents,
    signs,
    wakers,
    traps,
    secrets,
    drawers,
    aquariums,
    phones,
    villas,
    villaTvs,
    partyApt,
    partyHome,
    party,
    porters,
    booths,
    office,
    places,
    annexes,
    sidecar,
    barca,
    harbour,
    jobs,
    van,
    moto,
    guards,
    rescue,
    barricades,
    villaGates,
    bridge,
    galleries,
    homes,
    syncDepot,
  };
}
export type Homes = ReturnType<typeof createHomes>;
