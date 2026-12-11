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
  type ItemKind,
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
import type { Loot, Target } from './loot';
import { createMilitia } from './militia';
import { createRagdoll, type Ragdoll } from './ragdoll';
import { suitColor } from './puppet';
import type { Nav } from '../world/nav';
import type { PointLight } from '../render/lights';
import { clayShared } from '../render/clay';
import { createPlayer } from './player';
import { createRemotePlayers } from './remotePlayers';
import { createViewmodel } from './viewmodel';
import { createMapModel, tipsFor } from './mapModel';
import { ROLE_COLOR } from './puppet';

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
  const ragdolls: { r: Ragdoll; t: number; id: string }[] = [];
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
        carry: inv.hands?.kind ?? null,
        arrested,
        self: true,
      },
    ],
    exclude: () => (arrested ? undefined : player.collider),
    extraDelay: lv('radio') * 10,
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
  let carryWalk = 1;
  const refreshCarry = () => {
    const h = inv.hands;
    view.setCarry(h?.kind ?? null);
    const big = h && ITEMS[h.kind].hands;
    carryWalk = big ? (role === 'forte' ? 0.95 : 0.65) : 1;
    player.mods.canRun = !big || role === 'forte';
  };
  /** c'è posto? (prova e annulla) */
  const canAdd = (kind: ItemKind) => {
    if (!inv.add('__prova', kind)) return false;
    inv.remove('__prova');
    return true;
  };

  // ---- interfaccia: inventario ----
  let invOpen = false;
  const setInv = (on: boolean) => {
    invOpen = on;
    $('inv').classList.toggle('hidden', !on);
    player.setEnabled(!on);
    if (on) document.exitPointerLock?.();
    else d.canvas.requestPointerLock?.()?.catch?.(() => {});
  };

  // ---- messaggi dal server ----
  const off = net.on((msg: ServerMessage) => {
    switch (msg.t) {
      case 'snapshot':
        others = msg.players;
        remotes.apply(msg.players.filter((p) => !p.arrested));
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
      case 'arrested': {
        const who = others.find((p) => p.id === msg.id);
        if (msg.id === net.selfId) {
          arrested = true;
          arrestT = 0;
          holdE = false;
          setInv(false);
          document.exitPointerLock?.();
          player.dispose();
          inv.clear();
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
          if (!inv.add(msg.item, kind)) {
            toast('Non ci sta più niente addosso');
            net.send({ t: 'drop', item: msg.item, pos: dropPos() });
          } else {
            toast(`Preso: ${ITEMS[kind].name}`);
            sfx.pickup();
          }
          refreshCarry();
        } else if (msg.state?.at !== 'held') {
          if (msg.state?.at === 'world') {
            sfx.drop(msg.state.pos);
            if (kind) makeNoise(ITEMS[kind].hands ? 7 : 1);
          }
          inv.remove(msg.item);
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
      if (e.code === 'KeyG' && inv.hands) {
        const id = inv.hands.id;
        net.send({ t: 'drop', item: id, pos: dropPos() });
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
    | { type: 'shop'; point: THREE.Vector3 };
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

  function pressE() {
    if (!focus || mapOn) return;
    if (focus.type === 'door' && isDay) return toast(pickLine(DAY_DOORS));
    if (focus.type === 'shop') {
      if (!isDay) return toast('Lo Zio Tolea russa. Si compra di giorno.');
      return d.openPanel('shop-screen');
    }
    if (focus.type === 'board' && isDay) return d.openPanel('lobby');
    if (focus.type === 'item') {
      if (!canAdd(focus.kind)) return toast('Non ci sta: libera le tasche o le mani');
      net.send({ t: 'pick', item: focus.id });
    } else if (focus.type === 'stash') {
      const ids = inv.all();
      if (!ids.length) return toast('Non hai niente da depositare');
      // la posizione prima del deposito: il server controlla che si sia davvero alla base
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: inv.hands?.kind ?? null });
      net.send({ t: 'stash', items: ids });
    } else if (focus.type === 'board') {
      if (!canClose()) return toast('Solo il capo può chiudere la notte');
      net.send({ t: 'move', pos: feetPos(), yaw: player.yaw, carry: inv.hands?.kind ?? null });
      net.send({ t: 'endNight' });
    }
  }

  function updateFocus() {
    focus = loot.target(camera, player.collider);
    if (!focus && lookingAt(city.stashPoint, 2.4))
      focus = { type: 'stash', point: city.stashPoint };
    if (!focus && lookingAt(city.boardCenter, 3))
      focus = { type: 'board', point: city.boardCenter };
    if (!focus && lookingAt(city.shopPoint, 2.6)) focus = { type: 'shop', point: city.shopPoint };
  }

  function promptText(): string {
    if (!focus) return '';
    switch (focus.type) {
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
        if (g.id !== net.selfId && g.t > 8) {
          g.r.dispose();
          ragdolls.splice(ragdolls.indexOf(g), 1);
        }
      }
      militia.update(dt);
      if (arrested) {
        d.phys.world.step();
        updateSpectator(dt);
        remotes.update(dt);
        loot.update(dt);
        updateClock();
        return;
      }
      player.update(dt, t);
      // passi: uno ogni tanto di strada percorsa, più secchi al chiuso
      const f = player.feet;
      walked += Math.hypot(f.x - lastFeet.x, f.z - lastFeet.z);
      lastFeet.copy(f);
      if (walked > 0.75) {
        walked = 0;
        sfx.step(f.y > 0.4 || inBase(feetPos()));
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
      net.sendMove(feetPos(), player.yaw, inv.hands?.kind ?? null);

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
      canAdd,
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
    militia.dispose();
    for (const g of ragdolls) g.r.dispose();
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
