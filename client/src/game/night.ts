import * as THREE from 'three';
import {
  ALARM_CALL,
  CITY_SEED,
  BAIL,
  DAY_HOURS,
  DAY_REAL_MS,
  DAY_START_HOUR,
  ITEMS,
  upgradeLevel,
  NIGHT_HOURS,
  NIGHT_REAL_MS,
  NIGHT_START_HOUR,
  inBase,
  type LobbyState,
  type PlayerState,
  type Role,
  type ServerMessage,
  type Vec3,
} from '@game/shared';
import type { Net } from '../net';
import { sfx, setListener } from '../audio/sfx';
import type { City } from '../world/city';
import type { Physics } from '../world/physics';
import { toast } from '../ui/screens';
import { createInventory, containersFor } from './inventory';
import { createGrab, isHeavy } from './grab';
import type { Loot, Target } from './loot';
import { createMilitia } from './militia';
import { createRagdoll, type Ragdoll } from './ragdoll';
import { createCarWatch, createCooldown } from './knock';
import { suitColor } from './puppet';
import type { Nav } from '../world/nav';
import type { PointLight } from '../render/lights';
import { clayShared } from '../render/clay';
import { createPlayer } from './player';
import { createRemotePlayers } from './remotePlayers';
import { createViewmodel } from './viewmodel';
import { createMapModel, tipsFor } from './mapModel';
import { ROLE_COLOR } from './puppet';
import type { GangCar } from './car';

const $ = (id: string) => document.getElementById(id)!;

/** Secondi per scassinare una serratura (livello 0, 1, 2) secondo il ruolo. */
function lockTime(lock: number, role: Role | null, picks: number) {
  const base = [0.5, 4, 9][lock] ?? 4;
  const roleMul =
    role === 'scassinatore'
      ? 0.45
      : role === 'forte'
        ? lock === 2
          ? 0.55
          : 0.85
        : role === 'fred'
          ? 1.4
          : 1;
  return base * roleMul * ([1, 0.8, 0.65, 0.5][picks] ?? 1);
}

export interface NightDeps {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  phys: Physics;
  city: City;
  loot: Loot;
  net: Net;
  lobby: LobbyState;
  /** disturbo della videocamera */
  glitch(amount: number): void;
  nav: Nav;
  /** di giorno si gira senza rischi e ci si organizza nel garage; di notte si ruba */
  phase: 'day' | 'night';
  /** apre un pannello del garage (lavagna o ricettatore) */
  openPanel(id: 'lobby' | 'shop-screen'): void;
  /** la macchina della banda (vive fuori dalla sessione, come la città) */
  car: GangCar;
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
  const gang = d.lobby.gang;
  const lv = (id: Parameters<typeof upgradeLevel>[1]) => upgradeLevel(gang, id);
  const isDay = d.phase === 'day';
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
  if (role === 'autista') player.mods.run = 1.15;
  // pile e torce: più forte e più larga a ogni livello; di giorno la torcia resta spenta
  player.mods.torch = [1, 1.4, 1.8, 2.3][lv('pile')] ?? 1;
  clayShared.uSpotRange.value = 22 + lv('pile') * 7;
  clayShared.uSpotCos.value.set(0.97, lv('pile') >= 2 ? 0.8 : 0.86);
  if (isDay) player.torch = false;
  const view = createViewmodel(d.scene, camera, role);
  const remotes = createRemotePlayers(d.scene, net.selfId);
  // di giorno le porte sono chiuse e la gente è in casa: si guarda e basta
  loot.applyWorld(
    isDay ? { lootSeed: net.world.lootSeed, openDoors: [], items: {}, stashValue: 0 } : net.world,
  );
  // soffiate: le case più ricche della notte (quella in arrivo, di giorno)
  let tips = tipsFor(
    gang,
    isDay ? lootSeedFor(gang.nights) : net.world.lootSeed,
    loot.apartments(),
  );
  const handMap = createMapModel(city, 0.3, { overlay: true });
  handMap.group.position.set(0, -0.6, -0.4);
  handMap.group.rotation.x = -0.22;
  handMap.group.visible = false;
  camera.add(handMap.group);
  let mapUp = 0;
  let mapOn = false;

  // ---- rischio: rumore, allarme del vicinato, milizia, arresti ----
  let others: PlayerState[] = [];
  let alarm = 0;
  let noise = 0;
  let noiseSendIn = 0.5;
  let arrested = false;
  let arrestT = 0;
  let watching = 0;
  const ragdolls: { r: Ragdoll; t: number; id: string; life?: number }[] = [];
  // a terra (investito, colpito, caduto dall'alto): il mio ragdoll, poi mi rialzo lì
  const DOWN_TIME = 3;
  let down: { rag: Ragdoll; t: number; from: THREE.Vector3 } | null = null;
  const carWatch = createCarWatch();
  const canHit = createCooldown(1.5);
  const downCam = new THREE.Vector3();
  const makeNoise = (amount: number) => {
    noise += amount;
  };
  const militia = createMilitia({
    scene: d.scene,
    phys: d.phys,
    nav: d.nav,
    selfId: net.selfId,
    isHost,
    send: (npcs) => net.send({ t: 'npcs', npcs }),
    arrest: (id, by) => net.send({ t: 'arrest', id, by }),
    players: () => [
      ...others.filter((p) => p.id !== net.selfId),
      {
        id: net.selfId,
        name: me?.name ?? '',
        role,
        pos: feetPos(),
        yaw: player.yaw,
        carry: grab.held?.kind ?? null,
        arrested,
        self: true,
      },
    ],
    exclude: () => (arrested ? undefined : player.collider),
    extraDelay: lv('radio') * 10,
    gangCar: () => ({
      pos: car.position,
      speed: car.speed,
      occupants: car.seats.filter((x): x is string => !!x),
    }),
    seeThrough: () => grab.colliderHandle,
  });
  const ragdollFor = (id: string, pos: Vec3, by: string, yaw: number, r: Role | null) => {
    const cop = militia.positions()[0];
    const push = cop
      ? new THREE.Vector3(pos[0] - cop.x, 0, pos[2] - cop.z).normalize()
      : new THREE.Vector3(0, 0, 1);
    push.multiplyScalar(6).setY(3);
    void by;
    const rag = createRagdoll(d.phys, d.scene, new THREE.Vector3(...pos), yaw, suitColor(r), push);
    ragdolls.push({ r: rag, t: 0, id });
    return rag;
  };

  const fallMe = (push: THREE.Vector3) => {
    if (arrested || down || player.riding || car.seatOf(net.selfId) >= 0) return;
    if (grab.held) grab.release(push.clone().multiplyScalar(0.3));
    setInv(false);
    player.setDown(true);
    view.visible = false;
    const f = player.feet.clone();
    down = { rag: createRagdoll(d.phys, d.scene, f, player.yaw, suitColor(role), push), t: 0, from: f };
    net.send({ t: 'fall', pos: [f.x, f.y, f.z], yaw: player.yaw, push: [push.x, push.y, push.z] });
    sfx.drop();
    d.glitch(0.6);
    if (!isDay) makeNoise(2);
  };
  const getUp = () => {
    if (!down) return;
    let t = down.rag.torso;
    // se il colpo l'ha spinto oltre un muro, ci si rialza dove si è caduti
    const from = down.from.clone().setY(down.from.y + 0.6);
    if (d.phys.blocked(from, t.clone().setY(t.y + 0.3), 0.1)) t = down.from.clone().setY(down.from.y + 0.3);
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
    if (isHost()) for (const c of cops) {
      const p = carWatch.hit(c.pos);
      if (p) militia.knock(c.id, p);
    }
    const movers = grab.movers().filter((m) => m.vel.length() > 4.5);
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
        if (dy < -0.2 || dy > 2.1 || Math.hypot(m.pos.x - p.pos.x, m.pos.z - p.pos.z) > 1.05) continue;
        if (!canHit(p.id)) continue;
        const push = m.vel.clone().multiplyScalar(Math.min(1.2, m.mass / 10)).setY(2.5);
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
    containersFor(role, gang),
    (id) => net.send({ t: 'drop', item: id, pos: dropPos() }),
    abort.signal,
  );
  // la roba pesante si trascina con la fisica (game/grab.ts)
  const grab = createGrab(d.phys, d.scene, {
    impact(pos, speed) {
      // sbatterla in giro fa rumore: i vicini sentono
      makeNoise(Math.min(8, speed * 0.9));
      if (speed > 3.5) sfx.drop([pos.x, pos.y, pos.z]);
    },
    settled(id, pos) {
      net.send({ t: 'drop', item: id, pos: [pos.x, pos.y, pos.z] });
    },
    lost() {
      toast('Ti è scivolato di mano');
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
    carryWalk = big ? (role === 'forte' ? 0.92 : 0.6) : 1;
    player.mods.canRun = !big || role === 'forte';
  };

  // ---- interfaccia: inventario ----
  let invOpen = false;
  const setInv = (on: boolean) => {
    invOpen = on;
    $('inv').classList.toggle('hidden', !on);
    inv.setOpen(on);
    player.setEnabled(!on);
    if (on) document.exitPointerLock?.();
    else d.canvas.requestPointerLock?.()?.catch?.(() => {});
  };

  // ---- messaggi dal server ----
  const off = net.on((msg: ServerMessage) => {
    switch (msg.t) {
      case 'snapshot':
        others = msg.players;
        remotes.apply(msg.players.filter((p) => !p.arrested && !msg.car.seats.includes(p.id)));
        militia.applySnapshot(msg.npcs);
        alarm = msg.alarm;
        break;
      case 'shout': {
        sfx.shout(msg.pos);
        const dist = Math.hypot(msg.pos[0] - player.feet.x, msg.pos[2] - player.feet.z);
        if (dist < 45) toast(pickLine(SHOUTS));
        break;
      }
      case 'call':
        militia.onCall(msg.id, msg.pos);
        toast('Qualcuno ha chiamato la milizia! Arriva tra poco.');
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
          suitColor(who?.role ?? null),
          new THREE.Vector3(...msg.push),
        );
        ragdolls.push({ r: rag, t: 0, id: msg.id, life: DOWN_TIME });
        remotes.knockDown(msg.id, DOWN_TIME);
        sfx.drop(msg.pos);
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
          document.exitPointerLock?.();
          if (player.riding) player.setRide(null);
          player.dispose();
          inv.clear();
          grab.clear();
          view.dispose();
          clayShared.uSpotCol.value.set(0, 0, 0);
          ragdollFor(msg.id, feetPos(), msg.by, player.yaw, role);
          d.glitch(1);
          sfx.drop();
          $('arrest').classList.remove('hidden');
        } else {
          ragdollFor(msg.id, msg.pos, msg.by, who?.yaw ?? 0, who?.role ?? null);
          sfx.drop(msg.pos);
        }
        break;
      }
      case 'door': {
        loot.onDoor(msg.door);
        const apt = loot.apartments().find((a) => a.id === msg.door);
        if (apt)
          sfx.doorOpen(
            msg.by === net.selfId
              ? undefined
              : [apt.doorCenter.x, apt.doorCenter.y, apt.doorCenter.z],
          );
        if (msg.by === net.selfId) {
          d.glitch(0.35);
          makeNoise(apt && apt.lock === 2 && role === 'forte' ? 14 : 5);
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
            toast(`${ITEMS[kind].name}: trascinalo · E molla · click lo lancia`);
          } else {
            // si mette a mano in una borsa
            inv.offer(msg.item, kind);
            if (!invOpen) setInv(true);
          }
          refreshCarry();
        } else if (msg.state?.at !== 'held') {
          if (msg.state?.at === 'world') {
            sfx.drop(msg.state.pos);
            if (kind && !isHeavy(kind)) makeNoise(1);
          }
          inv.remove(msg.item);
          grab.forget(msg.item);
          refreshCarry();
        }
        break;
      }
      case 'stashValue':
        sfx.stash();
        toast(`Nella base: ${msg.value} lei di roba`);
        break;
      case 'toast':
        toast(msg.text);
        break;
      case 'error':
        toast(msg.message);
    }
  });

  const holdAt = new THREE.Vector3();
  const holdDir = new THREE.Vector3();
  // click con qualcosa di pesante in mano: lo lancia (e chi lancia un televisore si fa sentire)
  addEventListener(
    'mousedown',
    (e) => {
      if (!enabled || invOpen || arrested || e.button !== 0 || !grab.held) return;
      if (document.pointerLockElement !== d.canvas) return;
      camera.getWorldDirection(holdDir);
      const force = role === 'forte' ? 9 : 6;
      grab.release(holdDir.clone().multiplyScalar(force * 15).setY(holdDir.y * force * 15 + 20));
      refreshCarry();
    },
    opts,
  );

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
      if (invOpen || arrested) return;
      if (e.code === 'KeyM') {
        mapOn = !mapOn;
        // le soffiate comprate di giorno compaiono subito
        if (mapOn && isDay)
          tips = tipsFor(net.lobby.gang, lootSeedFor(net.lobby.gang.nights), loot.apartments());
        sfx.pickup();
        return;
      }
      if (e.code === 'KeyE') {
        if (!holdE) pressE();
        holdE = true;
      }
      if (e.code === 'KeyV' && player.riding) chase = !chase;
      if (e.code === 'KeyG' && grab.held) {
        grab.release();
        refreshCarry();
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
    | { type: 'car'; point: THREE.Vector3 };
  let focus: Focus | null = null;
  let picking: { apt: string; time: number; done: number } | null = null;
  const v = new THREE.Vector3();

  const lookingAt = (p: THREE.Vector3, reach: number) => {
    const origin = camera.getWorldPosition(new THREE.Vector3());
    v.copy(p).sub(origin);
    const dist = v.length();
    if (dist > reach) return false;
    return v.normalize().dot(camera.getWorldDirection(new THREE.Vector3())) > 0.82;
  };

  // ---- macchina ----
  const car = d.car;
  let chase = false;
  let lastCarYaw = 0;
  /** appena sceso: finché il server non se ne accorge non si risale da soli */
  let exitUntil = 0;
  let seenHonks = car.honks;
  let seenCrashes = car.crashes;
  const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  function startRide() {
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
    toast(car.seatOf(net.selfId) === 0 ? 'Al volante!' : 'Passeggero.');
  }
  function exitCar() {
    const seat = car.seatOf(net.selfId);
    car.flush();
    const spot = car.exitSpot(Math.max(0, seat), (a, b) => d.phys.blocked(a, b, 0.1, car.collider));
    player.setRide(null);
    player.teleport(spot.x, spot.y, spot.z, player.yaw, 0);
    view.visible = true;
    chase = false;
    exitUntil = performance.now() + 1500;
    net.send({ t: 'seat', seat: null });
    sfx.carDoor(feetPos());
  }

  function pressE() {
    if (player.riding) return exitCar();
    // con qualcosa di pesante in mano, E lo molla (tranne al banco, dove si deposita)
    if (grab.held && focus?.type !== 'stash') {
      grab.release();
      refreshCarry();
      return;
    }
    if (!focus || mapOn) return;
    if (focus.type === 'car') {
      const seat = car.freeSeat();
      if (seat < 0) return toast('La macchina è piena. Il bagagliaio non si apre.');
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });
      return net.send({ t: 'seat', seat });
    }
    if (focus.type === 'door' && isDay) return toast(pickLine(DAY_DOORS));
    if (focus.type === 'shop') {
      if (!isDay) return toast('Lo Zio Tolea russa. Si compra di giorno.');
      return d.openPanel('shop-screen');
    }
    if (focus.type === 'board' && isDay) return d.openPanel('lobby');
    if (focus.type === 'item') {
      if (grab.held && isHeavy(focus.kind)) return toast('Hai già le mani occupate');
      reaching.set(focus.id, focus.point.clone());
      net.send({ t: 'pick', item: focus.id });
    } else if (focus.type === 'stash') {
      const ids = [...inv.all(), ...(grab.held ? [grab.held.id] : [])];
      if (!ids.length) return toast('Non hai niente da depositare');
      // la posizione prima del deposito: il server controlla che si sia davvero alla base
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });
      net.send({ t: 'stash', items: ids });
    } else if (focus.type === 'board') {
      if (!canClose()) return toast('Solo il capo può chiudere la notte');
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: grab.held?.kind ?? null });
      net.send({ t: 'endNight' });
    }
  }

  function updateFocus() {
    // la roba trascinata non copre quello che c'è dietro
    const held = grab.colliderHandle;
    focus = loot.target(camera, player.collider, held === null ? undefined : (c) => c.handle === held);
    if (!focus && lookingAt(city.stashPoint, 2.4))
      focus = { type: 'stash', point: city.stashPoint };
    if (!focus && lookingAt(city.boardCenter, 3))
      focus = { type: 'board', point: city.boardCenter };
    if (!focus && lookingAt(city.shopPoint, 2.6)) focus = { type: 'shop', point: city.shopPoint };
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

  function promptText(): string {
    if (player.riding)
      return car.seatOf(net.selfId) === 0
        ? 'W/S gas · A/D sterzo · SPAZIO freno a mano · H clacson · R raddrizza · V visuale · E scendi'
        : 'E · scendi · V visuale';
    if (!focus) return '';
    switch (focus.type) {
      case 'car':
        if (car.freeSeat() < 0) return 'La macchina è piena';
        return car.seats[0] ? 'E · sali (passeggero)' : 'E · guida la macchina';
      case 'door': {
        if (isDay) return 'Di giorno c’è gente in casa: si torna stanotte';
        const lock = focus.apt.lock;
        const what = lock === 0 ? 'socchiusa' : lock === 2 ? 'blindata' : 'chiusa';
        return `TIENI E · scassina (porta ${what})`;
      }
      case 'item':
        return `E · prendi ${ITEMS[focus.kind].name} (${ITEMS[focus.kind].value} lei)`;
      case 'stash':
        return inv.count()
          ? `E · deposita tutto (${inv.value()} lei)`
          : 'Banco della banda: qui si deposita la roba';
      case 'shop':
        return isDay
          ? 'E · lo Zio Tolea, il ricettatore: compra per la banda'
          : 'Lo Zio Tolea dorme';
      case 'board':
        if (isDay) return 'E · lavagna: chi fa cosa stanotte, mappa e soffiate';
        return canClose()
          ? 'E · chiudi la notte (tutti alla base)'
          : 'Lavagna: il capo chiude la notte da qui';
    }
  }

  // ---- orologio della notte ----
  const nightT0 = performance.now() - (isDay ? d.lobby.dayElapsed : d.lobby.nightElapsed);
  let hour = isDay ? DAY_START_HOUR : NIGHT_START_HOUR;
  let warned = 0;
  const two = (n: number) => String(n).padStart(2, '0');

  let walked = 0;
  let barkIn = 8;
  const lastFeet = new THREE.Vector3().copy(city.spawns[0]!);
  sfx.beep();
  d.glitch(isDay ? 0.5 : 0.9);
  if (!isDay) toast('Si esce. Occhio ai vicini.');

  // ---- HUD ----
  const prompt = $('prompt');
  const cross = $('crosshair');
  const bar = $('progress');
  const barFill = bar.firstElementChild as HTMLElement;
  const osd = $('loot-osd');
  cross.classList.add('on');

  return {
    player,
    /** ora del giorno sull'orologio della videocamera (decimale) */
    get hour() {
      return hour;
    },
    phase: d.phase,
    /** tutti i giocatori dall'ultimo snapshot (io compreso) */
    get players() {
      return others;
    },
    /** inventario aperto o arrestato: niente pausa se si perde il puntatore */
    get uiOpen() {
      return invOpen || arrested;
    },
    closeUi() {
      if (invOpen) setInv(false);
    },
    setEnabled(on: boolean) {
      enabled = on;
      player.setEnabled(on && !invOpen);
      if (!on) holdE = false;
    },

    lights: militia.lights as PointLight[],
    update(dt: number, t: number) {
      for (const g of ragdolls) {
        g.t += dt;
        g.r.update();
      }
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
      if (mySeat < 0 && player.riding) {
        player.setRide(null);
        view.visible = true;
      }
      car.controls = enabled && !invOpen && !mapOn && !arrested && mySeat === 0;
      for (let i = 1; i < subs; i++) {
        car.preStep(dt / subs);
        d.phys.world.step();
      }
      car.preStep(dt / subs);
      if (arrested) {
        d.phys.world.step();
        updateSpectator(dt);
        remotes.update(dt);
        loot.update(dt);
        updateClock();
        return;
      }
      carWatch.track(dt, car.position, car.quaternion);
      if (down) {
        // guardi il tuo pupazzo a terra, poi ti rialzi dove sei finito
        d.phys.world.step();
        grab.afterStep(dt);
        down.t += dt;
        down.rag.update();
        const h = down.rag.head.position;
        camera.position.lerp(downCam.set(h.x + 1.5, h.y + 1.7, h.z + 1.5), Math.min(1, dt * 6));
        camera.lookAt(h);
        if (down.t > DOWN_TIME) getUp();
        remotes.update(dt);
        loot.update(dt);
        updateClock();
        return;
      }
      checkHits();
      // la roba trascinata: la molla tira verso un punto davanti alla videocamera
      player.ignore.clear();
      if (grab.colliderHandle !== null) player.ignore.add(grab.colliderHandle);
      camera.getWorldDirection(holdDir);
      holdAt.copy(camera.position).addScaledVector(holdDir, 1.5);
      holdAt.y = Math.max(holdAt.y, player.feet.y + 0.25);
      grab.update(dt, holdAt, role === 'forte' ? 1.5 : 1);
      player.update(dt, t);
      grab.afterStep(dt);
      if (player.riding && chase) {
        // visuale da fuori: dietro e sopra la macchina
        const c = car.position;
        const fw = new THREE.Vector3(1, 0, 0).applyQuaternion(car.quaternion).setY(0).normalize();
        camera.position.set(c.x - fw.x * 7.5, c.y + 3.2, c.z - fw.z * 7.5);
        camera.lookAt(c.x + fw.x * 2, c.y + 0.8, c.z + fw.z * 2);
      }
      if (player.riding && !isDay) {
        // il motore si sente; il clacson e le botte svegliano il palazzo
        if (mySeat === 0) makeNoise(dt * (0.15 + Math.min(1, Math.abs(car.speed) / 20) * 0.5));
      }
      if (car.honks !== seenHonks) {
        seenHonks = car.honks;
        if (!isDay) makeNoise(3);
      }
      if (car.crashes !== seenCrashes) {
        seenCrashes = car.crashes;
        d.glitch(0.25);
        if (!isDay) makeNoise(2);
      }
      // passi: uno ogni tanto di strada percorsa, più secchi al chiuso
      const f = player.feet;
      walked += Math.hypot(f.x - lastFeet.x, f.z - lastFeet.z);
      lastFeet.copy(f);
      if (walked > 0.75) {
        walked = 0;
        if (!player.riding) sfx.step(f.y > 0.4 || inBase(feetPos()));
      }
      updateMap(dt, t);
      // rumore dei passi: al chiuso si sente, correndo molto di più (le scarpe buone aiutano)
      if (player.moving) {
        const indoor = f.y > 0.4 || city.inBuilding(f.x, f.z);
        const running = player.running;
        const shoes = [1, 0.6, 0.4, 0.25][lv('scarpe')] ?? 1;
        makeNoise(dt * shoes * (indoor ? (running ? 4.5 : 0.5) : running ? 0.4 : 0));
      }
      noiseSendIn -= dt;
      if (noiseSendIn <= 0) {
        noiseSendIn = 0.5;
        if (noise > 0.05 && !isDay && !inBase(feetPos()))
          net.send({ t: 'noise', pos: feetPos(), amount: noise });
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
      view.update(dt, player.feet, player.yaw, player.moving);
      remotes.update(dt);
      loot.update(dt);
      net.sendMove(feetPos(), player.yaw, grab.held?.kind ?? null);

      updateFocus();
      // scasso: si tiene premuto E guardando la porta
      if (holdE && focus?.type === 'door' && !isDay && !mapOn) {
        const apt = focus.apt;
        if (picking?.apt !== apt.id) {
          let time = lockTime(apt.lock, role, lv('grimaldelli'));
          if (role === 'fred' && apt.lock === 1 && Math.random() < 0.12) {
            time = 0.3;
            toast('Fred spinge la porta. Era aperta.');
          }
          picking = { apt: apt.id, time, done: 0 };
        }
        picking.done += dt;
        if (Math.random() < dt * 7) sfx.pickClick();
        makeNoise(
          dt * (role === 'scassinatore' ? 1.2 : role === 'forte' && apt.lock === 2 ? 9 : 3.5),
        );
        if (picking.done >= picking.time) {
          net.send({ t: 'open', door: apt.id });
          picking = null;
          holdE = false;
        }
      } else picking = null;
      view.setPicking(!!picking);
      bar.classList.toggle('on', !!picking);
      if (picking) barFill.style.width = `${Math.min(100, (picking.done / picking.time) * 100)}%`;

      cross.classList.toggle('hot', !!focus);
      cross.classList.toggle('on', enabled && !mapOn);
      prompt.textContent = invOpen || mapOn || !enabled ? '' : promptText();

      const here = inBase(feetPos());
      osd.innerHTML = isDay
        ? `CASSA ${net.lobby.gang.money} L${here ? '<br>[ GARAGE ]' : ''}<br>M · MAPPA`
        : `${inv.count() ? `ADDOSSO ${inv.value()} L<br>` : ''}BASE ${net.world.stashValue} L${here ? '<br>[ GARAGE ]' : ''}<br>${alarmBar()}`;
      updateClock();
    },
    dispose() {
      disposeAll();
    },
    /** per i test da console */
    debug: {
      inv,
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

  function alarmBar() {
    const n = Math.round((Math.min(alarm, ALARM_CALL) / ALARM_CALL) * 8);
    const cops = militia.positions().length;
    return `VICINI ${'▮'.repeat(n)}${'▯'.repeat(8 - n)}${cops ? `<br><span class="cops">MILIZIA ×${cops}</span>` : ''}`;
  }

  function updateSpectator(dt: number) {
    arrestT += dt;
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
      $('arrest-sub').textContent =
        `Guardi ${p.name} · SPAZIO cambia · cauzione all'alba: ${BAIL} lei`;
    }
    setListener(camera.position.x, camera.position.y, camera.position.z, 0);
    $('status').textContent = '';
    prompt.textContent = '';
    cross.classList.remove('on');
  }

  function updateMap(dt: number, t: number) {
    mapUp += ((mapOn ? 1 : 0) - mapUp) * Math.min(1, dt * 10);
    handMap.group.visible = mapUp > 0.02;
    handMap.group.position.y = -0.6 + mapUp * 0.56;
    // con la mappa aperta si cammina piano
    player.mods.walk = carryWalk * (mapOn ? 0.6 : 1);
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
        tips: tips.map((x) => x.apt.doorCenter),
      },
      t,
    );
  }

  function updateClock() {
    const elapsed = performance.now() - nightT0;
    if (isDay) {
      // giorno: dalle 9 al tramonto, poi resta sera finché il capo non fa uscire la banda
      const fr = Math.min(1, elapsed / DAY_REAL_MS);
      const m = DAY_START_HOUR * 60 + fr * DAY_HOURS * 60;
      hour = m / 60;
      $('clock').innerHTML =
        `SEP 14 1996<br>${two(Math.floor(m / 60))}:${two(Math.floor(m % 60))}:${two(Math.floor((m * 60) % 60))}`;
      $('status').textContent = `compagni: ${remotes.count}`;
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
      toast('Il cielo schiarisce: tra poco è l’alba');
    }
    if (frac > 0.92 && warned < 2) {
      warned = 2;
      toast('ALBA IMMINENTE: chi non è alla base perde quello che porta!');
    }
    if (!arrested) $('status').textContent = `compagni: ${remotes.count}`;
  }

  function disposeAll() {
    abort.abort();
    car.controls = false;
    if (player.riding) {
      car.flush();
      net.send({ t: 'seat', seat: null });
    }
    militia.dispose();
    for (const g of ragdolls) g.r.dispose();
    down?.rag.dispose();
    ragdolls.length = 0;
    $('arrest').classList.add('hidden');
    off();
    invOpen = false;
    $('inv').classList.add('hidden');
    camera.remove(handMap.group);
    handMap.dispose();
    if (!arrested) {
      player.dispose();
      view.dispose();
    }
    remotes.dispose();
    inv.clear();
    cross.classList.remove('on', 'hot');
    prompt.textContent = '';
    bar.classList.remove('on');
    osd.innerHTML = '';
  }
}

const SHOUTS = [
  'Un vicino: «Chi è là?!»',
  'Una finestra si accende. «Vasea, sei tu?»',
  'Dal terzo piano: «Chiamo la milizia, eh!»',
  'Un cane abbaia, poi un uomo: «Zitto, Bobik!»',
  'Una nonna: «Ladri! Ladri! ...o è il gatto?»',
];
const DAY_DOORS = [
  'Di giorno no: la signora del terzo piano vede tutto.',
  'C’è qualcuno in casa: si sente la radio.',
  'Un bambino ti fissa dalle scale. Meglio stanotte.',
];
/** il seme del bottino della notte numero n (come lo calcola il server) */
const lootSeedFor = (nights: number) => CITY_SEED * 31 + nights;
const pickLine = (a: string[]) => a[Math.floor(Math.random() * a.length)]!;

export type Night = ReturnType<typeof createNight>;
