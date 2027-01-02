import * as THREE from 'three';
import {
  GROCERIES,
  GROCERY_IDS,
  L,
  type LobbyState,
  bodyKey,
  inOffice,
  sinceShift,
} from '@game/shared';
import type { WheelItem } from '../base/gamepad';
import { setIndoors, setListener, sfx } from '../audio/sfx';
import { endOf, workOf } from '../characters/gestures';
import type { Garage } from '../garage/garage';
import type { Aquariums } from '../items/aquariums';
import type { Cribs } from '../items/cribs';
import type { Drawers } from '../items/drawers';
import type { Loot } from '../items/loot';
import { perks } from '../market/perks';
import type { Net } from '../net/net';
import type { StreetBodies } from '../npc/streetBodies';
import type { PointLight } from '../render/lights';
import type { Smoke } from '../render/smoke';
import { $ } from '../ui/dom';
import { toast } from '../ui/screens';
import type { GangCar } from '../vehicles/car';
import type { Moped } from '../vehicles/moped';
import type { Wreck } from '../vehicles/wreck';
import type { City } from '../world/city/city';
import type { Nav } from '../world/nav';
import type { Physics } from '../world/physics';
import { createActions } from './night/actions';
import { createAim } from './night/aim';
import { type Body, createBody } from './night/body';
import { createHeistStep } from './night/heistStep';
import { createKeys } from './night/keys';
import { createMessages } from './night/messages';
import { createNeighbours } from './night/neighbours';
import { createHearing, indoorsAt } from './night/noise';
import { createPace } from './night/pace';
import { createParts } from './night/parts';
import { createRides } from './night/rides';
import { createScreen } from './night/screen';
import { createSpectator } from './night/spectator';
import { DOWN_TIME, NightState } from './night/state';
import { createWakes } from './night/wakes';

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
  /** tutto il fumo e la polvere (render/smoke.ts) */
  smoke: Smoke;
  /** cocci, strisciate e schizzi (vehicles/wreck.ts) */
  wreck: Wreck;
  /** le macchine del traffico lì attorno (npc/life.ts) */
  traffic(me: THREE.Vector3): { i: number; pos: THREE.Vector3; yaw: number }[];
}

export function createNight(d: NightDeps) {
  const abort = new AbortController();
  const st = new NightState();
  const n = createParts(d, st, abort.signal, {
    fall: (push, onPurpose) => body.fall(push, onPurpose),
  });
  const {
    net,
    loot,
    city,
    camera,
    garage,
    makeNoise,
    paperMap,
    militia,
    lift,
    feetPos,
    inv,
    grab,
    sturdyHands,
    refreshCarry,
    setInv,
    atPanel,
    closePanels,
    tapeAsk,
    guns,
    gunfx,
    bank,
    escape,
    heistHud,
    heistMusic,
    hintHud,
    atWindow,
    heistDown,
    smoking,
    car,
    moped,
    elevator,
    clock,
    updateLoot,
    houseRadio,
    sightBlocked,
    residents,
    signs,
    wakers,
    villaTvs,
    traps,
    secrets,
    drawers,
    phones,
    villas,
    party,
    porters,
    barca,
    harbour,
    booths,
    office,
    places,
    annexes,
    sidecar,
    van,
    moto,
    jobs,
    guards,
    rescue,
    barricades,
    villaGates,
    bridge,
    galleries,
    gear,
    isDay,
    heist,
    player,
    torchOn,
    view,
    wardrobe,
    clothes,
    booth,
    market,
    remotes,
  } = n;
  const body: Body = createBody(n);
  const rides = createRides(n, body);
  const wakes = createWakes(n);
  const hearing = createHearing(n, wakes.step);
  const neighbours = createNeighbours(n, body, hearing);
  const actions = createActions(n, rides);
  const screen = createScreen(n, actions.prompt);
  const spectate = createSpectator(n, screen);
  const heistStep = createHeistStep(n, screen);
  const updatePace = createPace(n);
  const findFocus = createAim(n);
  const off = createMessages(n, body, rides);
  createKeys(n, body, rides, actions);

  let wasLifting = false;
  let barkIn = 8;
  const holdAt = new THREE.Vector3();
  const holdDir = new THREE.Vector3();
  const downCam = new THREE.Vector3();
  const gunAt = new THREE.Vector3();
  const gunSide = new THREE.Vector3();
  // chi è già a terra (per chi arriva a notte iniziata)
  if (!isDay)
    for (const [key, s] of Object.entries(net.world.bodies)) {
      lift.onBody(key, s, '');
      if (s.dead) guns.bleedOut(key, s.pos, true);
    }
  sfx.beep();
  d.glitch(isDay ? 0.5 : 0.9);
  if (heist)
    toast(
      L(
        'Il colpo. Q tira fuori la 9mm, R ricarica, C fischia per attirare una guardia. Accovacciati non vi sentono.',
        'The heist. Q draws the 9mm, R reloads, C whistles to lure a guard. Crouched, they can’t hear you.',
        'El golpe. Q saca la 9 mm, R recarga, C silba para atraer a un guardia. Agachados no os oyen.',
      ),
    );
  else if (!isDay)
    toast(
      L(
        'Si esce. Occhio ai vicini.',
        'Out we go. Mind the neighbours.',
        'Salimos. Ojo con los vecinos.',
      ),
    );

  // ---- i passi di un fotogramma, nell'ordine in cui li chiama update() ----

  /** chi è in braccio al Forte: più in basso degli occhi, dalla parte della spalla destra */
  function holdBody(dt: number) {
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
  }
  /** i mezzi, la macchina e la fisica: passi da al massimo 1/60 s, anche se il gioco va lento. L'ultimo lo fa chi segue */
  function stepVehicles(dt: number) {
    const subs = Math.min(4, Math.max(1, Math.ceil(dt * 60 - 0.01)));
    d.phys.world.timestep = dt / subs;
    rides.update(dt);
    wakes.update(dt);
    rides.updateCar();
    actions.couch.update();
    for (let i = 1; i < subs; i++) {
      car.preStep(dt / subs);
      d.phys.world.step();
    }
    car.preStep(dt / subs);
  }
  /** ogni fotogramma, in tutti gli stati: fumo, lampi, bossoli */
  function updateShots(dt: number) {
    smoking.update(dt);
    guns.update(dt);
  }
  /** quello che va avanti anche quando non si gioca (preso, a terra) */
  function idleTail(dt: number) {
    remotes.update(dt);
    updateLoot(dt);
    clock.update();
    heistStep.update(dt);
  }
  /** la raffica col clic tenuto giù, il silenziatore, e l'arma che di giorno in strada non si tiene in mano */
  function updateWeapon() {
    if (
      guns.trigger &&
      view.weapon === 'mitra9' &&
      st.enabled &&
      !st.invOpen &&
      (!player.riding || atWindow())
    )
      guns.fire();
    view.silenced = heist && guns.silent();
    view.optics = remotes.optics = car.optics = guns.optics();
  }
  /** gli uffici e i posti di Navi: chi c'è, cosa fa, se le guardie mi vedono, se punto l'arma a qualcuno */
  function updatePlaces(dt: number, t: number) {
    places.update(dt, t, player.feet);
    harbour.update();
    booths.update();
    annexes.update(dt);
    office.update(dt, {
      id: net.selfId,
      feet: player.feet,
      eye: camera.getWorldPosition(new THREE.Vector3()),
      look: camera.getWorldDirection(new THREE.Vector3()),
      crouching: player.crouching,
      gun: !!view.weapon,
      out: !!st.down || !!st.hideout || player.riding,
    });
    // di giorno l'arma si tiene in mano solo dentro l'ufficio NAVI
    if (isDay && view.weapon && !inOffice(feetPos())) {
      view.weapon = null;
      toast(
        L(
          'Di giorno, in strada, l’arma resta in tasca.',
          'By day, out on the street, the gun stays in your pocket.',
          'De día, en la calle, el arma se queda en el bolsillo.',
        ),
      );
    }
    // tornato alla base, dopo un giro all'ospedale o in caserma
    if (st.officeHome && performance.now() > st.officeHome && !st.down) {
      st.officeHome = 0;
      moveHome();
    }
  }
  /** davanti al ponte, dovunque si fosse (di giorno a piedi) */
  function moveHome() {
    if (player.riding || st.down) return;
    const home = city.spawns[0]!;
    player.teleport(home.x, home.y, home.z, city.spawnYaw);
    d.glitch(0.6);
  }
  /** a terra: guardo il mio pupazzo, poi mi rialzo dove sono finito */
  function lieDown(dt: number, t: number, down: NonNullable<NightState['down']>) {
    d.phys.world.step();
    grab.afterStep(dt);
    if (!lift.isLifted(bodyKey('compagno', net.selfId))) down.t += dt;
    down.rag.update(dt);
    lift.post(dt);
    neighbours.idle(dt, t);
    const h = down.rag.head.position;
    camera.position.lerp(downCam.set(h.x + 1.5, h.y + 1.7, h.z + 1.5), Math.min(1, dt * 6));
    camera.lookAt(h);
    const b = down.rag.torso;
    net.sendMove([b.x, b.y - 0.3, b.z], player.yaw, null, undefined, { down: true });
    setListener(camera.position.x, camera.position.y, camera.position.z, player.yaw);
    updateShots(dt);
    if (heistDown()) heistStep.down(dt);
    else if (down.t > (heist ? 0.5 : DOWN_TIME)) {
      body.getUp();
      screen.prompt('');
      screen.progress(null);
    }
    idleTail(dt);
  }
  /** la roba trascinata: la molla tira verso un punto davanti alla videocamera */
  function dragLoad(dt: number) {
    player.ignore.clear();
    if (grab.colliderHandle !== null) player.ignore.add(grab.colliderHandle);
    camera.getWorldDirection(holdDir);
    holdAt.copy(camera.position).addScaledVector(holdDir, 1.5);
    holdAt.y = Math.max(holdAt.y, player.feet.y + 0.25);
    grab.update(dt, holdAt, sturdyHands() ? 1.5 : 1, () => !sightBlocked(camera.position, holdAt));
  }
  /** io: ascensore, passi, mani, telecamera */
  function movePlayer(dt: number, t: number) {
    player.crowd.length = 0;
    player.crowd.push(...residents.standing(), ...remotes.standing(), ...d.street.standing());
    // l'ascensore prima di chi gioca: se ci sta dentro, sale e scende con lui
    elevator?.update(player, grab);
    elevator?.carry(loot.grounded());
    // sulle scalette del porto; la roba che si trascina arriva insieme
    const rung = harbour.step(dt);
    if (rung) {
      player.teleport(rung.x, rung.y, rung.z, player.yaw, player.pitch);
      if (!harbour.climbing) grab.carryTo(rung.setY(rung.y + 0.7));
    } else player.update(dt, t);
    rescue.update(dt, !player.riding && !player.flying && !st.down && !st.arrested);
    grab.afterStep(dt);
    lift.post(dt);
    wardrobe?.update(dt);
    clothes?.update(dt);
    booth?.update(dt);
    market?.update(dt);
    garage.updateCamera(dt);
    updateShots(dt);
    if (player.riding && st.ride.chase) rides.chaseCamera(dt);
    rides.noises(dt);
  }
  /** ogni tanto un cane abbaia lontano */
  function distantDog(dt: number) {
    const f = player.feet;
    barkIn -= dt;
    if (barkIn < 0 && !isDay) {
      barkIn = 15 + Math.random() * 30;
      const a = Math.random() * Math.PI * 2;
      sfx.bark([f.x + Math.cos(a) * 70, 0, f.z + Math.sin(a) * 70]);
    }
  }
  /** le mani e l'arma in prima persona: davanti a un muro si tirano indietro */
  function updateView(dt: number) {
    let room = 9;
    if (view.weapon || view.busy) {
      camera
        .getWorldPosition(gunAt)
        .add(gunSide.set(0.16, -0.1, 0).applyQuaternion(camera.quaternion));
      room = d.phys.ray(gunAt, camera.getWorldDirection(gunSide), 1.3, player.collider);
    }
    view.holding = !!(grab.held || lift.held);
    view.update(dt, player.feet, player.yaw, player.moving, player.crouching, room, {
      nine: heist,
      aim: guns.aim,
      run: player.running,
      pitch: player.pitch,
    });
  }
  /** la mia posizione agli altri */
  function sendMe() {
    net.sendMove(feetPos(), player.yaw, grab.held?.kind ?? null, grab.heldPose, {
      crouch: player.crouching,
      torch: torchOn(),
      hidden: !!st.hideout,
      weapon: view.weapon ?? undefined,
      pitch: heist && view.weapon ? player.pitch : undefined,
      reload: guns.changing || undefined,
      smoke: smoking.lit,
      work: st.picking ? workOf(st.picking.key) : undefined,
      sit: st.couch ?? undefined,
      lift: lift.heldPos,
    });
  }
  /** cosa ho davanti, e quello che si fa tenendo E premuto: tagliola, porta, posto chiuso, trappola da disarmare */
  function useHands(dt: number) {
    if (!!lift.held !== wasLifting) {
      wasLifting = !!lift.held;
      refreshCarry();
    }

    ({ focus: st.focus, liftable: st.liftable } = findFocus());
    const bj = bank.job;
    if (bj) st.focus = null;
    // si tiene premuto E: tagliola da aprire, porta, posto chiuso, trappola da disarmare
    const job =
      !st.holdE || st.mapOn || player.riding
        ? null
        : bj
          ? bj.time
            ? { ...bj, time: () => bj.time, noise: 0, why: 'scasso' as const }
            : null
          : isDay
            ? null
            : actions.hold();
    if (job) {
      if (st.picking?.key !== job.key) st.picking = { key: job.key, time: job.time(), done: 0 };
      st.picking.done += dt * perks.pick;
      if (Math.random() < dt * (job.sound ? 3 : 7)) (job.sound ?? sfx.pickClick)();
      makeNoise(dt * job.noise, job.why);
      if (st.picking.done >= st.picking.time) {
        job.done();
        view.act(endOf(job.key, job.why));
        st.picking = null;
        st.holdE = false;
      }
    } else st.picking = null;
    view.setPicking(st.picking && workOf(st.picking.key));
    screen.progress(st.picking && st.picking.done / st.picking.time);
  }

  return {
    moveHome,
    /** in una scenetta nel garage: né gli altri né il proprio corpo davanti alla telecamera */
    hideAll(on: boolean) {
      remotes.hidden = on;
      view.visible = !on;
    },
    player,
    /** l'inventario aperto si disegna sopra il gioco, sotto il filtro VHS */
    overlay: (r: THREE.WebGLRenderer) => inv.render(r),
    /** secondi dalla sirena del cambio turno di Navi */
    get sinceShift() {
      return sinceShift(!isDay, clock.hour);
    },
    get bridgeUp() {
      return bridge.lift > 0.02;
    },
    get hour() {
      return clock.hour;
    },
    phase: d.phase,
    /** per le prove: dove stanno stanotte */
    traps,
    /** tutti i giocatori dall'ultimo snapshot (io compreso) */
    get players() {
      return st.others;
    },
    /** la moto o il motorino su cui si sta */
    get ridden() {
      return st.ride.moped ? moped : st.ride.sidecar ? st.ride.which : null;
    },
    /** furgone e auto del colpo in giro: il traffico ci sta attento */
    heistRides: () => [
      ...jobs.onRoad,
      ...[van.ride, moto.ride].flatMap((r) =>
        r ? [{ pos: r.position, yaw: r.yaw, speed: r.speed }] : [],
      ),
    ],
    /** inventario aperto o arrestato: niente pausa se si perde il puntatore */
    get uiOpen() {
      return st.invOpen || st.arrested || tapeAsk.open || atPanel();
    },
    /** aperto qualcosa che si usa col mouse libero (il biliardo no: lì mira la levetta) */
    get needsMouse() {
      return st.invOpen || tapeAsk.open || (atPanel() && !garage.billiards.isOpen);
    },
    atWindow,
    closeUi() {
      if (st.invOpen) setInv(false);
      tapeAsk.set(false);
      closePanels();
    },
    setEnabled(on: boolean) {
      st.enabled = on;
      player.setEnabled(on && !st.invOpen);
      if (!on) st.holdE = false;
    },
    get lights() {
      return [
        ...(militia.lights as PointLight[]),
        ...residents.lights,
        ...gunfx.lights,
        ...(party?.lights ?? []),
        ...bank.lights,
        ...(elevator?.lights ?? []),
      ];
    },
    update(dt: number, t: number) {
      body.updateRagdolls(dt);
      holdBody(dt);
      body.clearRagdolls();
      militia.update(dt);
      stepVehicles(dt);
      if (st.arrested) {
        d.phys.world.step();
        lift.post(dt);
        neighbours.idle(dt, t);
        spectate(dt);
        updateShots(dt);
        return idleTail(dt);
      }
      body.trackCar(dt);
      heistStep.update(dt);
      updateWeapon();
      updatePlaces(dt, t);
      if (st.down) return lieDown(dt, t, st.down);
      body.checkHits();
      body.checkTrips(dt);
      if (!isDay) {
        if (!player.riding || st.tucked) neighbours.update(dt, t);
        else neighbours.idle(dt, t);
      }
      dragLoad(dt);
      movePlayer(dt, t);
      hearing.steps();
      updatePace(dt, t);
      setIndoors(indoorsAt(city, player.feet));
      body.breathe(dt);
      hearing.walk(dt);
      hearing.send(dt);
      setListener(camera.position.x, camera.position.y, camera.position.z, player.yaw);
      distantDog(dt);
      updateView(dt);
      remotes.update(dt);
      updateLoot(dt);
      sendMe();
      useHands(dt);
      screen.update();
      clock.update();
      clock.updateBridge(dt);
    },
    dispose: disposeAll,
    isLifted: lift.isLifted,
    /** col controller: LT adesso mira, se in mano non c'è altro da posare */
    canAim: () =>
      heist &&
      !!view.weapon &&
      !grab.held &&
      !lift.held &&
      !player.riding &&
      st.enabled &&
      !st.invOpen &&
      !st.mapOn,
    /** e X ricarica, se davanti non c'è niente da prendere o da usare */
    canReload: () => heist && !!view.weapon && !st.focus && !bank.job && !player.riding,
    /** la ruota del controller: solo quello che si può fare adesso, sempre nello stesso ordine */
    wheel(): WheelItem[] {
      const mine = net.lobby.gang.pantry?.[net.selfId] ?? {};
      const seat = car.seatOf(net.selfId);
      const driving = car.driving;
      const list: (WheelItem | false)[] = [
        { name: L('Sigaretta', 'Cigarette', 'Cigarrillo'), key: 'KeyB' },
        ...GROCERY_IDS.map(
          (id, i) =>
            !!mine[id] && { name: `${GROCERIES[id].name} ×${mine[id]}`, key: `Digit${i + 1}` },
        ),
        { name: L('Mappa', 'Map', 'Mapa'), key: 'KeyM' },
        !player.riding && { name: L('Buttati a terra', 'Hit the ground', 'Al suelo'), key: 'KeyZ' },
        (seat === 0 || seat === 1) && {
          name: L('Metti una canzone', 'Put on a song', 'Pon una canción'),
          key: 'KeyY',
        },
        driving &&
          car.spec.hydraulic && {
            name: L('Alza l’auto', 'Raise the car', 'Sube el coche'),
            key: 'KeyK',
          },
        driving &&
          car.spec.hydraulic && {
            name: L('Abbassa l’auto', 'Lower the car', 'Baja el coche'),
            key: 'KeyJ',
          },
        driving && {
          name: L('Raddrizza l’auto', 'Flip the car back', 'Endereza el coche'),
          key: 'KeyR',
        },
      ];
      return list.filter((x) => x !== false);
    },
    /** per i test da console */
    debug: {
      elevator,
      villas,
      party,
      porters,
      places,
      office,
      bank,
      escape,
      guards,
      car,
      sidecar,
      barca,
      harbour,
      van,
      moto,
      jobs,
      heistMusic,
      barricades,
      rescue,
      galleries,
      villaGates,
      bridge,
      lift,
      shotTargets: guns.targets,
      gunfx,
      inv,
      residents,
      wakers,
      traps,
      secrets,
      drawers,
      phones,
      gear,
      fallMe: body.fall,
      fire: guns.fire,
      view,
      get snared() {
        return st.snared;
      },
      hold(on: boolean) {
        st.holdE = on;
      },
      get focus() {
        return st.focus;
      },
      pressE: actions.press,
      grab,
      militia,
      get alarm() {
        return st.blocks;
      },
    },
  };

  function disposeAll() {
    abort.abort();
    screen.dispose();
    car.controls = false;
    if (player.riding && !st.tucked) {
      car.flush();
      net.send({ t: 'seat', seat: null });
    }
    militia.dispose();
    residents.dispose();
    signs.dispose();
    wakers.dispose();
    villaTvs.dispose();
    party?.dispose();
    porters?.dispose();
    booths.dispose();
    office.dispose();
    places.dispose();
    annexes.dispose();
    bank.dispose();
    heistHud?.dispose();
    escape?.dispose();
    barricades.dispose();
    villaGates.dispose();
    bridge.dispose();
    guards?.dispose();
    sidecar?.dispose();
    loot.setBoat(null);
    loot.setMotos(null);
    barca.dispose();
    harbour.dispose();
    van.dispose();
    moto.dispose();
    jobs.dispose();
    car.setGetaway(false);
    hintHud?.dispose();
    heistMusic?.stop();
    villas.dispose();
    elevator?.dispose();
    $('closet').classList.remove('on');
    traps.dispose();
    secrets.dispose();
    phones.dispose();
    gunfx.dispose();
    for (const g of st.ragdolls) g.r.dispose();
    st.down?.rag.dispose();
    st.ragdolls.length = 0;
    $('arrest').classList.add('hidden');
    off();
    st.invOpen = false;
    $('inv').classList.add('hidden');
    document.body.classList.remove('bags');
    tapeAsk.dispose();
    paperMap.dispose();
    smoking.dispose();
    n.buckets.dispose();
    garage.workshop.close();
    garage.billiards.close();
    garage.couch.hide();
    if (!st.arrested) {
      player.dispose();
      view.dispose();
    }
    guns.dispose();
    remotes.dispose();
    houseRadio.dispose();
    inv.clear();
  }
}

export type Night = ReturnType<typeof createNight>;
