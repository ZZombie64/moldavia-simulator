import * as THREE from 'three';
import {
  CITY_SEED,
  ITEMS,
  upgradeLevel,
  type LobbyState,
  type Role,
  type UpgradeId,
} from '@game/shared';
import './style.css';
import { startSession } from './session';
import { connect, type Net } from './net';
import { clayShared, tickClay } from './render/clay';
import { updateLights, type PointLight } from './render/lights';
import { createSky } from './render/sky';
import { createLife } from './world/life';
import { createCarWatch } from './game/knock';
import { createRagdoll, type Ragdoll } from './game/ragdoll';
import { createGangCar } from './game/car';
import { setDaylight, sfx } from './audio/sfx';
import { aptName, createMapModel, tipsFor } from './game/mapModel';
import { ROLE_COLOR } from './game/puppet';
import { createVhs } from './render/vhs';
import { createCritters } from './render/critters';
import { initAudio } from './audio/sfx';
import { createPhysics } from './world/physics';
import { buildCity } from './world/city';
import { createLoot } from './game/loot';
import { createNight, type Night } from './game/night';
import { createNav } from './world/nav';
import { settings } from './ui/settings';
import {
  bindSettings,
  currentScreen,
  onJoinClick,
  renderLobby,
  type LobbyActions,
  renderSummary,
  setLobbyError,
  setMenuError,
  setMenuFoot,
  setupPause,
  showScreen,
  toast,
} from './ui/screens';

// Stessa gestione del colore del test di stile approvato: niente conversioni automatiche.
THREE.ColorManagement.enabled = false;

const status = document.getElementById('status')!;
const clock = document.getElementById('clock')!;
const canvas = document.getElementById('game') as HTMLCanvasElement;
// sviluppo: ?auto=<ruolo> entra, sceglie il ruolo, è pronto; il capo avvia quando tutti lo sono
const AUTO = new URLSearchParams(location.search).get('auto') as Role | null;

async function main() {
  const [session, phys] = await Promise.all([startSession(), createPhysics()]);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  // cielo, nebbia, sole e luna seguono l'ora (render/sky.ts)
  const sky = createSky(scene);
  const camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.1, 260);
  const applySettings = () => {
    camera.fov = settings.fov;
    camera.updateProjectionMatrix();
  };
  applySettings();
  bindSettings(applySettings);
  const city = buildCity(CITY_SEED, phys);
  scene.add(city.group);
  const loot = createLoot(scene, phys, city.apartments);
  const nav = createNav(city, phys);
  const critters = createCritters(scene, city.lights, city.inBuilding);
  const life = createLife(scene, city);
  const lifeCar = createCarWatch();
  const lifeRags: { r: Ragdoll; t: number }[] = [];
  const car = createGangCar(scene, phys);
  // l'audio parte al primo clic (regola dei browser)
  addEventListener('pointerdown', initAudio);
  addEventListener('keydown', initAudio);

  const vhs = createVhs(renderer);
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    vhs.resize(innerWidth, innerHeight);
  };
  addEventListener('resize', resize);
  resize();

  let net: Net | undefined;
  let game: Night | undefined;
  let seenSummary = 0;
  /** soffiate segnate sulla lavagna: si ricalcolano quando cambia la banda */
  let boardTips: ReturnType<typeof tipsFor> = [];

  // la lavagna del garage con la mappa del quartiere
  const boardMap = createMapModel(city, 1.36, { overlay: false });
  boardMap.group.position.copy(city.boardCenter);
  boardMap.group.rotation.y = Math.PI / 2;
  scene.add(boardMap.group);

  setMenuFoot(
    `${session.user.name} · ${session.mode === 'mock' ? 'prova nel browser' : 'Discord'} · stanza ${session.room}`,
  );
  showScreen('menu');

  const lock = () => canvas.requestPointerLock?.()?.catch?.(() => {});
  const pause = (on: boolean) => {
    game?.setEnabled(!on);
    showScreen(on ? 'pause' : 'none');
    if (!on) lock();
  };
  const isPanel = () => currentScreen() === 'lobby' || currentScreen() === 'shop-screen';
  function openPanel(id: 'lobby' | 'shop-screen') {
    if (net) renderLobby(net.lobby, net.selfId, session.room, actions());
    showScreen(id);
    game?.setEnabled(false);
    document.exitPointerLock?.();
  }
  function closePanel() {
    showScreen('none');
    game?.setEnabled(true);
    lock();
  }

  /** Si passa dal giorno alla notte (o viceversa): nuova sessione, si riparte dal garage. */
  function enterPhase(phase: 'day' | 'night', lobby: LobbyState) {
    if (!net) return;
    if (game) game.dispose();
    if (isPanel()) showScreen('none');
    game = createNight({
      scene,
      camera,
      canvas,
      phys,
      city,
      loot,
      net,
      lobby,
      glitch: vhs.glitch,
      nav,
      phase,
      openPanel,
      car,
    });
    critters.visible = phase === 'night';
    if (document.pointerLockElement) return;
    // serve un clic per catturare il mouse: si entra dalla schermata di pausa
    const [title, sub] =
      phase === 'day'
        ? [
            'IL GARAGE',
            'Fine estate, mattina. Alla lavagna si decide chi fa cosa; dallo Zio Tolea si compra.',
          ]
        : ['LA NOTTE COMINCIA', 'Siete nel garage. Fuori è una notte calda.'];
    setupPause(title, sub, '▶ ENTRA', () => {
      setupPause('PAUSA', 'Il mondo va avanti anche senza di te.', '▶ RIPRENDI', () =>
        pause(false),
      );
      pause(false);
    });
    if (currentScreen() !== 'summary') pause(true);
    if (AUTO && currentScreen() !== 'summary') pause(false);
  }

  function leaveGame() {
    if (!game) return;
    game.dispose();
    game = undefined;
    document.exitPointerLock?.();
  }

  document.addEventListener('pointerlockchange', () => {
    if (game && !game.uiOpen && !document.pointerLockElement && currentScreen() === 'none')
      pause(true);
  });
  addEventListener('keydown', (e) => {
    if (e.code === 'Tab') e.preventDefault();
    // E o Esc chiudono la lavagna e il bancone (e non riaprono subito)
    if (isPanel() && (e.code === 'KeyE' || e.code === 'Escape')) {
      e.stopImmediatePropagation();
      closePanel();
      // Esc non conta come gesto: il browser non riprende il mouse da solo
      setTimeout(() => {
        if (!document.pointerLockElement && currentScreen() === 'none')
          toast('Clic per riprendere il mouse');
      }, 150);
      return;
    }
    if (game && e.code === 'Escape' && currentScreen() === 'none') {
      game.closeUi();
      pause(true);
    }
  });
  canvas.addEventListener('click', () => {
    if (game && currentScreen() === 'none' && !document.pointerLockElement) lock();
  });

  const actions = (): LobbyActions => {
    const n = net!;
    return {
      role: (role: Role | null) => n.send({ t: 'role', role }),
      ready: (ready: boolean) => n.send({ t: 'ready', ready }),
      start: () => n.send({ t: 'start' }),
      buy: (upgrade: UpgradeId) => n.send({ t: 'buy', upgrade }),
      close: closePanel,
    };
  };

  function renderTips(lobby: LobbyState) {
    boardTips = tipsFor(lobby.gang, CITY_SEED * 31 + lobby.gang.nights, loot.apartments());
    const lv = upgradeLevel(lobby.gang, 'soffiate');
    const lines = boardTips.map(
      (t) =>
        `${aptName(t.apt.id)}${lv >= 2 ? ` — ${[...new Set(t.kinds.map((k) => ITEMS[k].name))].slice(0, 3).join(', ')}` : ''} (≈ ${t.value} lei)`,
    );
    document.getElementById('tips-line')!.innerHTML =
      `SOFFIATE PER STANOTTE (cerchiate in rosso sulla mappa):<br>${lines.join('<br>')}`;
  }

  onJoinClick(async () => {
    if (net) return showScreen(game ? 'pause' : 'menu');
    setMenuError('');
    setMenuFoot('Connessione alla banda…');
    try {
      net = await connect(session);
    } catch (err) {
      setMenuError((err as Error).message);
      setMenuFoot(`${session.user.name} · stanza ${session.room}`);
      return;
    }
    const n = net;
    car.attach(n.selfId, n.send);
    const onLobby = (lobby: LobbyState) => {
      if (AUTO && lobby.phase === 'lobby') {
        const me = lobby.players.find((p) => p.id === n.selfId);
        if (!me?.role) n.send({ t: 'role', role: AUTO });
        else if (lobby.hostId !== n.selfId && !me.ready) n.send({ t: 'ready', ready: true });
        else if (
          !lobby.lastNight &&
          lobby.hostId === n.selfId &&
          lobby.players.length > 1 &&
          lobby.players.every((p) => p.role && (p.ready || p.id === n.selfId))
        )
          setTimeout(() => n.send({ t: 'start' }), 300);
      }
      const want = lobby.phase === 'night' ? 'night' : 'day';
      // appena finita una notte: il resoconto sopra al garage
      if (lobby.lastNight && lobby.lastNight.night > seenSummary) {
        seenSummary = lobby.lastNight.night;
        renderSummary(lobby.lastNight, () => {
          showScreen('none');
          game?.setEnabled(true);
          lock();
        });
        showScreen('summary');
        document.exitPointerLock?.();
      }
      if (!game || game.phase !== want) enterPhase(want, lobby);
      if (want === 'night' && currentScreen() === 'summary') showScreen('none');
      if (currentScreen() === 'summary') game?.setEnabled(false);
      renderLobby(lobby, n.selfId, session.room, actions());
      renderTips(lobby);
    };
    seenSummary = n.lobby.lastNight?.night ?? 0;
    n.on((msg) => {
      if (msg.t === 'snapshot') car.apply(msg.car, msg.players);
      if (msg.t === 'lobby') {
        setLobbyError('');
        onLobby(msg.lobby);
      } else if (msg.t === 'error' && isPanel()) setLobbyError(msg.message);
    });
    n.onClose(() => {
      leaveGame();
      setMenuError('Connessione persa. Ricarica per rientrare.');
      showScreen('menu');
    });
    onLobby(n.lobby);
  });
  if (AUTO) document.getElementById('btn-join')!.click();

  // le luci dentro i palazzi restano accese anche di giorno; i lampioni no
  const indoor = new Set(city.lights.filter((l) => city.inBuilding(l.pos.x, l.pos.z)));
  const lightScale = (l: PointLight) => (indoor.has(l) ? 1 : sky.night);

  const camPos = new THREE.Vector3();
  let exposure = 1;
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const t = now / 1000;
    tickClay(t);
    if (game) {
      game.update(dt, t);
      // esposizione: dentro i palazzi di giorno la luce è più bassa (non ci sono ombre)
      const c = camera.getWorldPosition(camPos);
      const inside = city.inBuilding(c.x, c.z) && c.y < 30;
      const want = inside ? 0.55 + 0.45 * sky.night : 1;
      exposure += (want - exposure) * Math.min(1, dt * 3);
      sky.set(game.hour, settings.brightness * exposure);
    } else {
      // menu: la camera gira lenta sopra il cortile di partenza, al tramonto
      const a = t * 0.05;
      camera.position.set(
        city.focus.x + Math.sin(a) * 34,
        14,
        city.focus.z + 22 + Math.cos(a) * 18,
      );
      camera.lookAt(city.focus);
      clayShared.uSpotCol.value.set(0, 0, 0);
      sky.set(20.3, settings.brightness);
      clock.innerHTML = 'SEP 14 1996<br>20:18:00';
      status.textContent = '';
    }
    // sulla lavagna: i compagni e le soffiate
    if (net)
      boardMap.update(
        {
          mates: (game?.players ?? []).map((p) => ({
            x: p.pos[0],
            z: p.pos[2],
            color: p.role ? ROLE_COLOR[p.role] : [0.5, 0.5, 0.5],
          })),
          cops: [],
          tips: boardTips.map((x) => x.apt.doorCenter),
        },
        t,
      );
    critters.update(t, camera.position);
    const daylight = 1 - sky.night;
    setDaylight(daylight);
    life.update(dt, daylight, game ? game.player.feet : camera.position);
    // i passanti sotto la macchina: a terra come sacchi, poi via
    lifeCar.track(dt, car.position, car.quaternion);
    life.knock(
      (p) => lifeCar.hit(p),
      (feet, yaw, top, push) => {
        lifeRags.push({ r: createRagdoll(phys, scene, feet, yaw, top, push), t: 0 });
        sfx.drop([feet.x, feet.y + 1, feet.z]);
      },
    );
    for (const g of [...lifeRags]) {
      g.t += dt;
      g.r.update();
      if (g.t > 8) {
        g.r.dispose();
        lifeRags.splice(lifeRags.indexOf(g), 1);
      }
    }
    car.update(dt, daylight);
    const lights = game ? [...city.lights, ...game.lights, car.light] : city.lights;
    updateLights(
      lights.filter((l) => lightScale(l) > 0.02),
      camera.position,
      lightScale,
    );
    vhs.render(scene, camera, t);
  });

  // accesso per debug e test dalla console
  (window as unknown as { __game: unknown }).__game = {
    renderer,
    camera,
    scene,
    vhs,
    loot,
    city,
    nav,
    sky,
    car,
    phys,
    get night() {
      return game;
    },
    get player() {
      return game?.player;
    },
    get net() {
      return net;
    },
  };
}

main().catch((err: unknown) => {
  console.error(err);
  status.textContent = `Errore: ${(err as Error).message}`;
});
