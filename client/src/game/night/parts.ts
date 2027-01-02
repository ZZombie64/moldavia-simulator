import { insideRails } from '../galleries';
import * as THREE from 'three';
import { pad } from '../../base/gamepad';
import { keyLabel, keysText } from '../../ui/keys';
import {
  GROCERIES,
  GROCERY_IDS,
  L,
  ROLE_INFO,
  type Role,
  TOOLS,
  depotItem,
  TOOL_IDS,
  type Vec3,
  WEAPONS,
  bodyKey,
  carKind,
  comboKey,
  gearOf,
  BRIBE_DELAY,
  TOOL_USES,
  usesLeft,
  trunkSpace,
  type ToolId,
  inBank,
  liftRestMs,
  toolSlots,
  weaponOf,
} from '@game/shared';
import { createHeistMusic } from '../../audio/heistMusic';
import { sfx } from '../../audio/sfx';
import { puppetLook } from '../../characters/puppet';
import { createBank } from '../../heist/bank';
import { createEscape } from '../../heist/escape';
import { createHeistHud, createHintHud } from '../../heist/hud';
import { createGrab } from '../../items/grab';
import { containersFor, createInventory } from '../../items/inventory';
import { createLift } from '../../items/lift';
import { perks } from '../../market/perks';
import { createMilitia } from '../../npc/militia';
import { $ } from '../../ui/dom';
import { toast } from '../../ui/screens';
import { createElevator } from '../../world/elevator';
import { createGuide } from '../guide';
import type { NightDeps } from '../night';
import { createBuckets } from './bucket';
import { createNightClock } from './clock';
import { createGuns } from './guns';
import { type Homes, createHomes } from './homes';
import { createKit } from './kit';
import { NoiseMeter } from './noise';
import { createPanels } from './panels';
import { createPaperMap } from './paperMap';
import { createSmoking } from './smoking';
import type { NightState } from './state';
import { createTapeAsk } from './tapeAsk';

/** le cose che servono qui dentro ma le fa un pezzo che nasce dopo (night/body.ts) */
export interface Late {
  /** a terra, spinto di là; restituisce quanta roba è uscita dalle borse */
  fall(push: THREE.Vector3, onPurpose?: boolean): number;
}

/** Tutti i pezzi di una notte (o di un giorno), montati nell'ordine giusto. Chi li usa sta negli altri file di night/. */
export function createParts(d: NightDeps, st: NightState, signal: AbortSignal, { fall }: Late) {
  const { net, loot, city, camera, garage } = d;
  const kit = createKit(d, st, signal);
  const {
    me,
    role,
    isStrong,
    gear,
    lv,
    isDay,
    heist,
    isHost,
    canClose,
    player,
    torchOn,
    view,
    remotes,
  } = kit;
  const buckets = createBuckets(d, st, kit);
  const houses: Homes = createHomes(d, st, kit, () => clock.seconds);
  const {
    sightBlocked,
    residents,
    traps,
    aquariums,
    party,
    porters,
    office,
    sidecar,
    barca,
    van,
    moto,
    villaGates,
    bridge,
    homes,
  } = houses;
  const noise = new NoiseMeter();
  const makeNoise = noise.make;
  /** quello che si vuole prendere, finché il server non risponde: dove si vede */
  const reaching = new Map<string, THREE.Vector3>();
  /** qualcuno della banda ha già guardato dietro il calendario del funzionario */
  const knowsCombo = (apt: string) => net.world.opened.includes(comboKey(apt));
  // soffiate: le case più ricche della notte (quella in arrivo, di giorno)
  const paperMap = createPaperMap({ net, city, loot, isDay, heist });

  /** i lampioni: di strada arrivano a 22 metri, quelli dei cortili a 12 */
  const lamps = d.city.lights.filter((l) => l.range >= 12 && l.pos.y > 2.5 && !l.dir);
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
      ...st.others.filter((p) => p.id !== net.selfId && !inBank(p.pos)),
      {
        id: net.selfId,
        name: me?.name ?? '',
        role,
        pos: feetPos(),
        yaw: player.yaw,
        carry: grab.held?.kind ?? null,
        arrested: st.arrested,
        crouch: player.crouching,
        torch: torchOn(),
        hidden: !!st.hideout || inBank(feetPos()),
        self: true,
      },
    ],
    // le battute degli agenti: si sentono (e si leggono) se sei vicino
    say: (text: string, at: THREE.Vector3) => {
      const me = feetPos();
      if (Math.hypot(at.x - me[0], at.z - me[2]) < 28 && Math.abs(at.y - me[1]) < 6)
        toast(L(`Milizia: «${text}»`, `Police: “${text}”`, `Milicia: «${text}»`));
    },
    exclude: () => (st.arrested ? undefined : player.collider),
    passable: (h) => villaGates.passable(h),
    raid: () => heist && !!bank.state?.loud,
    street: () => escape?.targets() ?? [],
    extraDelay: lv('radio') * 10 + (net.lobby.gang.bribe ? BRIBE_DELAY : 0),
    rides: () => [
      {
        key: 'auto',
        pos: car.position,
        speed: car.speed,
        body: car.collider.parent()?.handle,
        top: 2.2,
        occupants: car.seats.filter((x): x is string => !!x),
        dark: car.dark,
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
      // la moto col sidecar
      ...(sidecar
        ? [
            {
              key: 'moto' as const,
              pos: sidecar.position,
              speed: sidecar.speed,
              body: sidecar.collider.parent()?.handle,
              top: 1.5,
              occupants: sidecar.people,
            },
          ]
        : []),
      ...(moto.ride
        ? [
            {
              key: 'motobanda' as const,
              pos: moto.ride.position,
              speed: moto.ride.speed,
              body: moto.ride.collider.parent()?.handle,
              top: 1.5,
              occupants: moto.ride.people,
            },
          ]
        : []),
      ...(van.ride
        ? [
            {
              key: 'furgone' as const,
              pos: van.ride.position,
              speed: van.ride.speed,
              body: van.ride.collider.parent()?.handle,
              top: 2.1,
              occupants: van.ride.people,
            },
          ]
        : []),
    ],
    lifted: (id) => lift.isLifted(bodyKey('milite', id)),
    lamps: () => lamps,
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
      id === net.selfId
        ? (st.down?.rag ?? null)
        : (st.ragdolls.find((g) => g.id === id)?.r ?? null),
    matesDown: () =>
      st.ragdolls
        .filter((g) => st.others.some((p) => p.id === g.id && p.down && !p.arrested))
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

  /** aspetto del pupazzo di un giocatore (ruolo e vestiti dall'ultimo snapshot) */
  const lookOf = (id: string, r: Role | null) =>
    puppetLook(r, st.others.find((p) => p.id === id)?.outfit ?? net.lobby.gang.outfits?.[id]);

  const feetPos = (): Vec3 => {
    const f = player.feet;
    return [f.x, f.y, f.z];
  };
  const dropPos = (): Vec3 => {
    const f = player.feet;
    const pos: Vec3 = [
      f.x - Math.sin(player.yaw) * 0.7,
      f.y + 0.02,
      f.z - Math.cos(player.yaw) * 0.7,
    ];
    // in ascensore un passo avanti è già oltre la parete: resta sul pavimento della cabina
    // sul ballatoio, un passo avanti è già oltre la ringhiera
    return insideRails(d.city.stairwells, f, elevator?.place(pos) ?? pos);
  };

  const inv = createInventory(
    containersFor(role, gear),
    (id) => net.send({ t: 'drop', item: id, pos: dropPos() }),
    // di giorno il ruolo e l'equipaggiamento cambiano: si rileggono sempre
    () => {
      const role = net.lobby.players.find((p) => p.id === net.selfId)?.role ?? null;
      const g = gearOf(net.lobby.gang, net.selfId);
      const armed = role === 'armato' ? weaponOf(g) : null;
      const uses = (t: ToolId) => {
        const left = usesLeft(g, t);
        return left === null ? '' : ` ${left}/${TOOL_USES[t]}`;
      };
      const home = TOOL_IDS.filter((t) => g.tools.includes(t) && !g.equip.includes(t));
      return {
        tools: g.equip,
        wear: g.equip.map((t) => {
          const left = usesLeft(g, t);
          return left === null ? null : left / TOOL_USES[t]!;
        }),
        slots: toolSlots(g),
        weapon: armed,
        heavy: grab.held ?? null,
        ammo: armed ? `${WEAPONS[armed].name} · ${keyLabel('Q') ?? 'Q'} · ${guns.text(armed)}` : '',
        notes:
          pantryNotes() +
          (home.length
            ? `<h3>${L('ATTREZZI A CASA', 'TOOLS AT HOME', 'HERRAMIENTAS EN CASA')}</h3><p class="home">${home.map((t) => TOOLS[t].name + uses(t)).join(', ')}</p>`
            : ''),
        skill: role
          ? `<h3>${ROLE_INFO[role].name.toUpperCase()}</h3><p>${keysText(ROLE_INFO[role].bonus)}</p>`
          : '',
      };
    },
    signal,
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
    settled(id, pos) {
      // fermo dentro il baule aperto: viaggia con la macchina
      if (car.trunkOpen && car.inTrunk(pos)) return net.send({ t: 'stow', item: id });
      const at: Vec3 = [pos.x, pos.y, pos.z];
      net.send({ t: 'drop', item: id, pos: elevator?.place(at) ?? at });
    },
    lost() {
      toast(
        L(
          'Ti è scivolato di mano',
          'It slipped out of your hands',
          'Se te ha resbalado de las manos',
        ),
      );
      refreshCarry();
    },
  });
  /** porta i pesi senza fatica: il Forte (nel colpo conta il ruolo scelto per il colpo) */
  const sturdyHands = () => (net.world?.heist?.men[net.selfId]?.role ?? role) === 'forte';
  const refreshCarry = () => {
    const h = grab.held;
    view.setCarry(null);
    const big = !!h;
    st.carryWalk = lift.held ? 0.85 : big ? (sturdyHands() ? 0.92 : 0.6) : 1;
  };
  /**
   * nell'inventario: la spesa dello Sputnik coi tasti per consumarla, una riga l'una. Quello che fa effetto adesso ha
   * accanto quanto dura ancora; cosa fa si legge passandoci sopra
   */
  const pantryNotes = () => {
    const mine = net.lobby.gang.pantry?.[net.selfId] ?? {};
    const { left, drunk } = perks.notes();
    const rows = GROCERY_IDS.map((id, i) => {
      if (!mine[id] && !left[id]) return '';
      const key = pad.active ? '' : `<kbd>${i + 1}</kbd> `;
      return `<li data-tip="${GROCERIES[id].desc}"><span>${key}${GROCERIES[id].name} ×${mine[id] ?? 0}</span>${left[id] ? `<em>${left[id]}</em>` : ''}</li>`;
    }).join('');
    return (
      (rows
        ? `<h3>${pad.active ? L('LA SPESA · TIENI ▼', 'GROCERIES · HOLD ▼', 'LA COMPRA · MANTÉN ▼') : L('LA SPESA', 'GROCERIES', 'LA COMPRA')}</h3><ul>${rows}</ul>`
        : '') +
      (drunk
        ? `<ul><li class="heavy"><span>${L('Ubriaco', 'Drunk', 'Borrachera')}</span><em>${drunk}</em></li></ul>`
        : '')
    );
  };
  const setInv = (on: boolean) => {
    if (on !== st.invOpen) sfx.bag(on);
    st.invOpen = on;
    $('inv').classList.toggle('hidden', !on);
    document.body.classList.toggle('bags', on);
    inv.setOpen(on);
    player.setEnabled(!on);
    if (on) document.exitPointerLock?.();
    else d.canvas.requestPointerLock?.()?.catch?.(() => {});
  };

  /** dove sono, prima di chiedere qualcosa al server: lui controlla che si sia davvero lì */
  const sendPlace = () =>
    net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });

  const { market, clothes, booth, arms, atPanel, openPanel, closePanels } = createPanels({
    d,
    kit,
    sendPlace,
    others: () => st.others,
    signal,
  });

  const tapeAsk = createTapeAsk({
    net,
    player,
    canvas: d.canvas,
    signal,
    play: (id) => car.playTape(id),
  });

  /** chi spara dal finestrino: il suo colpo non deve fermarsi sulla portiera dell'auto in cui è seduto */
  const gunner = Object.create(player, {
    collider: { get: () => (atWindow() ? car.collider : player.collider) },
  }) as typeof player;
  const guns = createGuns({
    d,
    player: gunner,
    view,
    remotes,
    militia,
    residents,
    traps,
    party,
    porters,
    office,
    aquariums,
    lift,
    heist,
    busy: () =>
      !st.enabled ||
      st.invOpen ||
      st.mapOn ||
      st.arrested ||
      !!st.down ||
      !!st.hideout ||
      !!st.picking ||
      !!lift.held ||
      !!grab.held ||
      (player.riding && !atWindow()) ||
      atPanel(),
    signal: signal,
    bank: () => bank,
    others: () => st.others,
    isHost,
    makeNoise,
    fallMe: fall,
  });
  const { gunfx } = guns;
  const bank = createBank({
    scene: d.scene,
    phys: d.phys,
    isDay,
    state: heist ? net.world.heist : undefined,
    prep: () => net.lobby.gang.heist,
    now: () => d.car.serverNow(),
    heightAt: city.heightAt,
    others: () => st.others,
    car: () => car.position,
    moto: () =>
      heist && sidecar && !sidecar.people.length
        ? { at: sidecar.loadPoint(), still: Math.abs(sidecar.speed) < 0.5 }
        : null,
    trunk: () => ({
      at: car.trunkPoint(),
      open: car.trunkOpen,
      ground: car.ground,
      turn: turnTrunk,
    }),
    hut: bridge.hut,
    gunfx,
    blocked: sightBlocked,
    reach: (from, dir, max) => d.phys.ray(from, dir, max, player.collider),
    send: (act) => {
      // prima la posizione: il server controlla che si sia lì davanti
      sendPlace();
      net.send({ t: 'heist', act });
    },
    toast,
    glitch: d.glitch,
    teleport: (x, y, z, yaw) => {
      player.teleport(x, y, z, yaw);
      // quello che si trascina (il samovar) passa la porta con me
      if (!grab.held) return;
      grab.carryTo(new THREE.Vector3(x - Math.sin(yaw) * 0.8, y + 0.9, z - Math.cos(yaw) * 0.8));
      // la mano si misura dalla videocamera: rimasta dietro la porta, la presa si strapperebbe
      camera.position.set(x, y + 1.6, z);
      camera.rotation.set(0, yaw, 0);
    },
    refill: guns.refill,
  });
  /** la fuga con l'allarme, per strada (heist/escape.ts) */
  const escape = heist
    ? createEscape({
        scene: d.scene,
        phys: d.phys,
        selfId: net.selfId,
        car: d.car,
        moto: () => (sidecar?.mine ? sidecar : null),
        militia,
        gunfx: () => gunfx,
        heightAt: city.heightAt,
        now: () => d.car.serverNow(),
        state: () => bank.state ?? undefined,
        me: () => ({
          feet: player.feet,
          eye: camera.getWorldPosition(new THREE.Vector3()),
          body: player.collider,
          out: st.arrested || !!st.down,
        }),
        others: () => st.others.filter((p) => p.id !== net.selfId && !p.arrested),
        answer: (k, hit) => net.send({ t: 'resShot', apt: k, hit }),
        toast,
        glitch: d.glitch,
      })
    : null;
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
  /** nella fuga con l'allarme chi non guida spara dal finestrino */
  function atWindow() {
    return (
      heist &&
      !!bank.state?.loud &&
      player.riding &&
      !st.tucked &&
      !st.ride.chase &&
      car.seatOf(net.selfId) > 0
    );
  }
  /** il fuoco amico e le guardie: a terra finché un compagno non mi rialza */
  const heistDown = () => heist && !!bank.state?.men[net.selfId]?.down;
  const smoking = createSmoking({
    selfId: net.selfId,
    camera,
    player,
    gunfx,
    car: d.car,
    remotes,
    others: () => st.others,
    down: () => !!st.down,
    out: () => st.arrested || !!st.hideout,
    covered: () => !!st.down || !!st.hideout || st.ride.chase || atPanel() || st.mapOn,
  });
  /** la banda gira col furgone (nel colpo no: lì c'è sempre l'auto rubata) */
  const onVan = () => !heist && carKind(net.lobby.gang) === 'furgone';
  /**
   * il baule, o il vano del furgone (shared/src/trunk.ts): quante cose ci sono e quante ce ne stanno. null: nel colpo dal
   * baule passano i sacchi. Di giorno ci va la roba della stash
   */
  const hold = () =>
    heist
      ? null
      : {
          n: Object.values(net.world.items).filter((s) => s.at === 'trunk').length,
          max: trunkSpace(net.lobby.gang),
        };
  /** apre o chiude il baule; prima la posizione: il server controlla che si sia lì vicino */
  function turnTrunk() {
    sendPlace();
    net.send({ t: 'carCtl', trunk: !car.trunkOpen });
    sfx.carDoor(feetPos());
  }

  const v = new THREE.Vector3();
  /** cone: coseno del mezzo angolo di mira (0,82 ≈ 35°; più alto, più bisogna guardarlo dritto) */
  const lookingAt = (p: THREE.Vector3, reach: number, cone = 0.82) => {
    const origin = camera.getWorldPosition(new THREE.Vector3());
    v.copy(p).sub(origin);
    const dist = v.length();
    if (dist > reach) return false;
    return v.normalize().dot(camera.getWorldDirection(new THREE.Vector3())) > cone;
  };
  const car = d.car;
  // la macchina resta da una partita all'altra: si riparte con la visuale dal posto
  car.showSelf = false;
  const moped = d.moped;
  // l'ascensore del palazzo 19 (world/elevator.ts): dove va lo decide il server
  const elevator = createElevator(d.scene, d.phys, d.city);
  elevator?.set(net.elevator.state, net.elevator.at);
  /** di giorno il ruolo si sceglie alla lavagna: va letto ogni volta, non solo all'inizio */
  const isFred = () => net.lobby.players.find((p) => p.id === net.selfId)?.role === 'fred';
  /** sul portapacchi si può legare qualcosa: libero, in piedi e senza nessuno sopra */
  const canTie = () => !moped.loaded && !moped.rider && !moped.fallen;
  /** un termosifone ancora attaccato al suo muro (mai preso da nessuno stanotte; quello nella stash è già staccato) */
  function bolted(f: { type: string; id?: string; kind?: string }) {
    return (
      f.type === 'item' && f.kind === 'termosifone' && !net.world.items[f.id!] && !depotItem(f.id!)
    );
  }
  const clock = createNightClock({
    net,
    lobby: d.lobby,
    isDay,
    heist,
    player,
    bridge,
    inv,
    grab,
    refreshCarry,
    /** il colpo: da quando il ponte sale (ora del server) */
    raisedAt: () => bank.state?.bridge,
    serverNow: () => car.serverNow(),
    out: () => st.arrested,
    afloat: () => st.ride.which === barca,
  });

  return {
    d,
    st,
    net,
    loot,
    city,
    camera,
    garage,
    signal,
    ...kit,
    ...houses,
    noise,
    makeNoise,
    paperMap,
    militia,
    lift,
    lookOf,
    feetPos,
    inv,
    grab,
    sturdyHands,
    refreshCarry,
    setInv,
    reaching,
    sendPlace,
    market,
    clothes,
    booth,
    arms,
    atPanel,
    openPanel,
    closePanels,
    tapeAsk,
    guns,
    gunfx,
    turnTrunk,
    onVan,
    hold,
    bank,
    escape,
    heistHud,
    heistMusic,
    hintHud,
    guide,
    atWindow,
    heistDown,
    smoking,
    buckets,
    car,
    moped,
    elevator,
    isFred,
    canTie,
    lookingAt,
    bolted,
    knowsCombo,
    clock,
  };
}
export type NightParts = ReturnType<typeof createParts>;
