import * as THREE from 'three';
import { CITY_SEED, type LobbyState, type Role, type UpgradeId } from '@game/shared';
import './style.css';
import { startSession } from './session';
import { connect, type Net } from './net';
import { clayShared, tickClay } from './render/clay';
import { updateLights } from './render/lights';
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
  // notte d'estate: cielo blu profondo, un filo di foschia calda in lontananza
  clayShared.uFogColor.value.set(0.035, 0.045, 0.085);
  scene.background = new THREE.Color(...clayShared.uFogColor.value.toArray());
  clayShared.uFogNear.value = 50;
  clayShared.uFogFar.value = 160;
  clayShared.uMoonDir.value.set(0.4, 0.8, 0.3).normalize();
  const camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.05, 220);
  const applySettings = () => {
    const b = settings.brightness;
    clayShared.uAmbient.value.set(0.11, 0.11, 0.15).multiplyScalar(b);
    clayShared.uMoonCol.value.set(0.24, 0.27, 0.4).multiplyScalar(b);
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
  let night: Night | undefined;
  let seenSummary = 0;

  setMenuFoot(
    `${session.user.name} · ${session.mode === 'mock' ? 'prova nel browser' : 'Discord'} · stanza ${session.room}`,
  );
  showScreen('menu');

  const lock = () => canvas.requestPointerLock?.()?.catch?.(() => {});
  const pause = (on: boolean) => {
    night?.setEnabled(!on);
    showScreen(on ? 'pause' : 'none');
    if (!on) lock();
  };

  function startNight(lobby: LobbyState) {
    if (night || !net) return;
    night = createNight({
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
    });
    // serve un clic per catturare il mouse: si entra dalla schermata di pausa
    setupPause('LA NOTTE COMINCIA', 'Siete nella base. Fuori è una notte calda.', '▶ ENTRA', () => {
      setupPause('PAUSA', 'La notte va avanti anche senza di te.', '▶ RIPRENDI', () =>
        pause(false),
      );
      pause(false);
    });
    pause(true);
    if (AUTO) pause(false);
  }

  function endNight() {
    if (!night) return;
    night.dispose();
    night = undefined;
    document.exitPointerLock?.();
  }

  document.addEventListener('pointerlockchange', () => {
    if (night && !night.uiOpen && !document.pointerLockElement && currentScreen() === 'none')
      pause(true);
  });
  addEventListener('keydown', (e) => {
    if (e.code === 'Tab') e.preventDefault();
    if (night && e.code === 'Escape' && currentScreen() === 'none') {
      night.closeUi();
      pause(true);
    }
  });

  onJoinClick(async () => {
    if (net) return showScreen('lobby');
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
    const actions = {
      role: (role: Role | null) => n.send({ t: 'role', role }),
      ready: (ready: boolean) => n.send({ t: 'ready', ready }),
      start: () => n.send({ t: 'start' }),
      buy: (upgrade: UpgradeId) => n.send({ t: 'buy', upgrade }),
    };
    const onLobby = (lobby: LobbyState) => {
      if (lobby.phase === 'night') return startNight(lobby);
      if (AUTO && !lobby.lastNight) {
        const me = lobby.players.find((p) => p.id === n.selfId);
        if (!me?.role) n.send({ t: 'role', role: AUTO });
        else if (lobby.hostId !== n.selfId && !me.ready) n.send({ t: 'ready', ready: true });
        else if (
          lobby.hostId === n.selfId &&
          lobby.players.length > 1 &&
          lobby.players.every((p) => p.role && (p.ready || p.id === n.selfId))
        )
          setTimeout(() => n.send({ t: 'start' }), 300);
      }
      endNight();
      renderLobby(lobby, n.selfId, session.room, actions);
      // appena finita una notte: prima il resoconto, poi la lobby
      if (lobby.lastNight && lobby.lastNight.night > seenSummary) {
        seenSummary = lobby.lastNight.night;
        renderSummary(lobby.lastNight, () => showScreen('lobby'));
        showScreen('summary');
      } else if (
        currentScreen() !== 'summary' &&
        currentScreen() !== 'settings' &&
        currentScreen() !== 'controls'
      ) {
        showScreen('lobby');
      }
    };
    seenSummary = n.lobby.lastNight?.night ?? 0;
    n.on((msg) => {
      if (msg.t === 'lobby') {
        setLobbyError('');
        onLobby(msg.lobby);
      } else if (msg.t === 'error' && !night) setLobbyError(msg.message);
      else if (msg.t === 'toast' && !night) toast(msg.text);
    });
    n.onClose(() => {
      endNight();
      setMenuError('Connessione persa. Ricarica per rientrare.');
      showScreen('menu');
    });
    onLobby(n.lobby);
  });
  if (AUTO) document.getElementById('btn-join')!.click();

  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const t = now / 1000;
    tickClay(t);
    if (night) {
      night.update(dt, t);
    } else {
      // menu e lobby: la camera gira lenta sopra il cortile di partenza
      const a = t * 0.05;
      camera.position.set(
        city.focus.x + Math.sin(a) * 34,
        14,
        city.focus.z + 22 + Math.cos(a) * 18,
      );
      camera.lookAt(city.focus);
      clayShared.uSpotCol.value.set(0, 0, 0);
      clock.innerHTML = 'SEP 14 1996<br>00:59:59';
      status.textContent = '';
    }
    critters.update(t, camera.position);
    updateLights(night ? [...city.lights, ...night.lights] : city.lights, camera.position);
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
    get night() {
      return night;
    },
    get player() {
      return night?.player;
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
