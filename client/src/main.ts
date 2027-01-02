import * as THREE from 'three';
import {
  CITY_SEED,
  L,
  pick,
  gangSeed,
  gearOf,
  placeAt,
  hasBoost,
  type Vec3,
  type LobbyState,
  type Role,
  type UpgradeId,
  carKind,
  garageOf,
} from '@game/shared';
// prima di tutto: la lingua scelta deve valere già per i testi che si preparano caricando
import { bindControls } from './ui/controlsScreen';
import { bindMenuNav, inMenu, navigate, setTabs } from './ui/menuNav';
import { settings } from './base/settings';
import { bindSaves } from './ui/savesScreen';
import { bindSettings } from './ui/settingsScreen';
import './style.css';
import { startSession } from './net/session';
import { connect, type Choice, type Net } from './net/net';
import { bindDoor } from './ui/doorScreen';
import { clayShared, tickClay } from './render/clay';
import { updateLights, type PointLight } from './render/lights';
import { lighten, quality } from './render/quality';
import { createShadows } from './render/shadows';
import { createSky } from './render/sky';
import { endGuide } from './game/guide';
import { createHorizon } from './render/horizon';
import { createLife } from './npc/life';
import { createCarWatch } from './combat/knock';
import { createStreetBodies } from './npc/streetBodies';
import { createGangCar } from './vehicles/car';
import { BIKE_ROOM } from './vehicles/room';
import { createMoped } from './vehicles/moped';
import { Garage } from './garage/garage';
import { antenna } from './audio/antenna';
import { setDaylight, setVolume, sfx } from './audio/sfx';
import { createBoardMap } from './game/map/board';
import { tipsFor, tipsHtml, weddingHtml, wishHtml } from './game/map/tips';
import { ROLE_COLOR } from './characters/puppet';
import { createVhs } from './render/vhs';
import { warmShaders } from './render/warm';
import { assetMesh } from './assets';
import { loadModels } from './assets/blender';
import { watchModels } from './assets/modelFiles';
import { loadPupazzo } from './assets/pupazzo';
import { freeSkeletons } from './assets/skeletons';
import { createDrawers } from './items/drawers';
import { createAquariums } from './items/aquariums';
import { createCribs } from './items/cribs';
import { createCritters } from './render/critters';
import { createDust } from './render/dust';
import { createLitter } from './render/litter';
import { createSmoke } from './render/smoke';
import { createWreck } from './vehicles/wreck';
import { litterLift } from './world/city/ground';
import { initAudio } from './audio/sfx';
import { fadeOutTitleMusic, startTitleMusic } from './audio/music';
import { createPhysics } from './world/physics';
import { buildCity } from './world/city/city';
import { createLoot } from './items/loot';
import { createNight, type Night } from './game/night';
import { createNav } from './world/nav';
import { pad, padSeen, pollPad } from './base/gamepad';
import { createPadCursor } from './ui/padCursor';
import { createPadWheel } from './ui/padWheel';
import { createTrophyCards, renderTrophyBoard } from './ui/trophies';
import { createCrewReady } from './ui/crewReady';
import { renderHeistBoard } from './ui/heistBoard';
import { createHeistBoard } from './garage/heistBoard';
import { TrophyBoard } from './garage/trophyBoard';
import { createQuotaSheet } from './garage/quotaSheet';
import { createWishNote } from './garage/wishNote';
import { createFinale } from './game/finale';
import { createFilippVisit } from './game/filippVisit';
import { createIntro } from './game/intro';
import {
  currentScreen,
  onJoinClick,
  onQuitClick,
  renderLobby,
  type LobbyActions,
  renderSummary,
  setLobbyError,
  setMenuError,
  setMenuFoot,
  setMenuLoad,
  setupPause,
  showScreen,
  toast,
} from './ui/screens';
import { bindDevHour, devHour } from './ui/devHour';

// Stessa gestione del colore del test di stile approvato: niente conversioni automatiche.
THREE.ColorManagement.enabled = false;

const status = document.getElementById('status')!;
const clock = document.getElementById('clock')!;
const canvas = document.getElementById('game') as HTMLCanvasElement;
// sviluppo: ?auto=<ruolo> entra, sceglie il ruolo, è pronto; il capo avvia quando tutti lo sono
const AUTO = new URLSearchParams(location.search).get('auto') as Role | null;

/** i volumi delle impostazioni; in secondo piano, se così vuole chi gioca, zitto */
function applyVolumes() {
  const away = settings.muteAway && !document.hasFocus();
  setVolume(away ? 0 : settings.volume, settings);
}
addEventListener('focus', applyVolumes);
addEventListener('blur', applyVolumes);

const CROSS = { white: '#ffffff', green: '#7dff6a', yellow: '#ffd43b', red: '#ff5a4d' };
/** quello che delle impostazioni sta nella pagina: grandezza delle scritte, mirino, sovrimpressioni */
function applyPage() {
  const { style, classList } = document.body;
  style.setProperty('--hud', String(settings.hud));
  style.setProperty('--cross', CROSS[settings.crosshairColor]);
  classList.toggle('cross-off', settings.crosshair === 'off');
  classList.toggle('cross-big', settings.crosshair === 'big');
  classList.toggle('no-osd', !settings.osd);
  classList.toggle('no-fps', !settings.fps);
}

async function main() {
  // la musica del titolo parte subito, mentre si carica (sfuma entrando nella banda)
  applyVolumes();
  startTitleMusic();
  bindDevHour();
  // le schermate si possono girare già mentre si carica
  let applySettings = () => {
    applyVolumes();
    applyPage();
  };
  applyPage();
  setTabs(
    'settings',
    bindSettings(() => applySettings()),
  );
  setTabs('controls', bindControls());
  bindMenuNav();
  watchModels((part) => {
    const n = Math.round(part * 100);
    setMenuLoad(part);
    // finito di scaricare c'è ancora da costruire il quartiere: lo dice, se no il 100% sembra bloccato
    setMenuFoot(
      n < 100
        ? L(`Caricamento… ${n}%`, `Loading… ${n}%`, `Cargando… ${n}%`)
        : L('Costruisco il quartiere…', 'Building the district…', 'Construyendo el barrio…'),
    );
  });
  const loading = Promise.all([startSession(), createPhysics(), loadPupazzo(), loadModels()]);
  // un errore qui sotto non deve nascondere quello della rete
  loading.catch(() => {});
  // accendere la grafica può volere secondi: lo si fa mentre i modelli arrivano, così come lo sfondo
  await new Promise((r) => setTimeout(r));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  // cielo, nebbia, sole e luna seguono l'ora (render/sky.ts)
  const sky = createSky(scene);
  createHorizon(scene);
  const [session, phys] = await loading;
  const camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.1, 260);
  applySettings = () => {
    camera.fov = settings.fov;
    camera.updateProjectionMatrix();
    applyVolumes();
    applyPage();
    shadows.fit();
    clayShared.uRough.value = quality().rough;
    clayShared.uGrain.value = quality().grain ? 1 : 0;
  };
  const vhs = createVhs(renderer);
  const shadows = createShadows(renderer, scene);
  applySettings();
  const city = buildCity(CITY_SEED, phys);
  scene.add(city.group);
  const loot = createLoot(scene, phys, city.apartments, city.isOpen);
  loot.syncOpen();
  // comodini, scrivanie, valigie…: si frugano, e si disegnano a parte (items/drawers.ts)
  const drawers = createDrawers(scene, city.apartments, city.isOpen);
  // gli acquari delle case: si spaccano, e si disegnano a parte anche loro (items/aquariums.ts)
  const aquariums = createAquariums(scene, city.apartments, city.isOpen);
  // le culle: i bambini dentro si prendono in braccio (items/cribs.ts)
  const cribs = createCribs(scene, phys, city.apartments, city.isOpen);
  const nav = createNav(city, phys);
  const critters = createCritters(scene, city.lights, city.inBuilding, (l) =>
    city.darkLights.has(l),
  );
  const dust = createDust(scene);
  // fumo e foglie sono disegni a istanze: del modello serve solo la forma
  const shapeOf = (id: string, variant?: string) =>
    (assetMesh(id, { variant }).group.children[0] as THREE.Mesh).geometry;
  const smoke = createSmoke(scene, shapeOf('lampo-sparo', 'fumo'));
  // cocci, strisciate e schizzi dei mezzi
  const wreck = createWreck({
    scene,
    smoke,
    heightAt: (x, z) => city.heightAt(x, z),
    lift: (x, z) => Math.min(0.12, litterLift(x, z, city.inBuilding) ?? 0.045),
    shape: (v) => shapeOf('coccio-mezzo', v),
  });
  const litter = createLitter(scene, shapeOf('foglia-vento'), {
    heightAt: (x, z) => city.heightAt(x, z),
    lift: (x, z) => litterLift(x, z, city.inBuilding),
  });
  const life = createLife(scene, city, phys);
  // i semafori lampeggiano con l'orologio del server, come i passanti
  city.setClock(life.now);
  const lifeCar = createCarWatch();
  const street = createStreetBodies(life, phys, scene, smoke);
  /** passanti che ho già segnalato al server come investiti: fino a quando non ripetersi */
  const toldWalker = new Map<number, number>();
  const toldStray = new Map<number, number>();
  /** bambini già detti al server (numero → fino a quando non si ripete) */
  const toldKid = new Map<number, number>();
  /** bambini già fuori (lanciati, a terra) investiti, già detti al server */
  const toldBody = new Map<string, number>();
  const car = createGangCar(scene, phys);
  // il motorino di Fred: come la macchina, vive fuori dalla sessione
  const moped = createMoped(scene, phys, (x, z) => city.heightAt(x, z));
  loot.setRack((o) => moped.setLoad(o));
  loot.setTrunk(car.ground, (rad) => car.leaveAjar(rad));
  const garage = new Garage(scene, phys, camera, car);
  phys.settle();
  // gli achievement della banda: la bacheca nel garage e il cartellino quando ne arriva uno
  const trophyBoard = new TrophyBoard(scene);
  const trophyCards = createTrophyCards();
  // la lavagna del colpo in banca: una foto per ogni setup fatto
  const heistBoard = createHeistBoard(scene);
  const quotaSheet = createQuotaSheet(scene, () => garage.bright);
  const wishNote = createWishNote(scene, () => garage.bright);
  // l'audio parte al primo clic (regola dei browser)
  addEventListener('pointerdown', initAudio);
  addEventListener('keydown', initAudio);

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
  const hangMap = (seed?: number) => {
    // col seme le villette aperte quella notte sono arancioni
    const m = createBoardMap(city, 1.36, seed);
    m.group.position.copy(city.boardCenter);
    m.group.rotation.y = Math.PI / 2;
    scene.add(m.group);
    return m;
  };
  let boardMap = hangMap();
  /** i palazzi aperti seguono la notte in arrivo (di giorno) o quella in corso: città, porte, mappa */
  function openBuildings(seed: number) {
    if (!city.setNight(seed)) return;
    loot.syncOpen();
    drawers.syncOpen();
    aquariums.syncOpen();
    cribs.syncOpen();
    hangAgain(seed);
  }
  let mapSeed: number | undefined;
  /** la mappa sulla lavagna: ridisegnata, o solo spostata col garage */
  function hangAgain(seed = mapSeed) {
    mapSeed = seed;
    scene.remove(boardMap.group);
    boardMap.dispose();
    boardMap = hangMap(seed);
  }
  const comingSeed = (lobby: LobbyState) => gangSeed(CITY_SEED, lobby.gang);

  const menuFoot = () =>
    setMenuFoot(
      L(
        `${session.user.name} · ${session.mode === 'mock' ? 'prova nel browser' : 'Discord'} · stanza ${session.room}`,
        `${session.user.name} · ${session.mode === 'mock' ? 'browser test' : 'Discord'} · room ${session.room}`,
        `${session.user.name} · ${session.mode === 'mock' ? 'prueba en el navegador' : 'Discord'} · sala ${session.room}`,
      ),
    );
  menuFoot();
  // cambiata la lingua dalle impostazioni: si riscrive quello che resta a schermo
  addEventListener('langchange', () => {
    if (!net) menuFoot();
    else renderTips(net.lobby);
  });

  const lock = () => canvas.requestPointerLock?.()?.catch?.(() => {});
  const pause = (on: boolean) => {
    game?.setEnabled(!on);
    showScreen(on ? 'pause' : 'none');
    if (!on) lock();
  };
  const isPanel = () =>
    currentScreen() === 'lobby' ||
    currentScreen() === 'shop-screen' ||
    currentScreen() === 'trophy-screen' ||
    currentScreen() === 'heist-screen';
  function openPanel(id: 'lobby' | 'shop-screen' | 'trophy-screen' | 'heist-screen') {
    if (net) renderLobby(net.lobby, net.selfId, actions());
    if (net) renderTrophyBoard(net.lobby.gang);
    if (net) showHeistBoard(net.lobby);
    showScreen(id);
    game?.setEnabled(false);
    document.exitPointerLock?.();
  }
  const showHeistBoard = (lobby: LobbyState) =>
    renderHeistBoard(lobby, net!.selfId, comingSeed(lobby), {
      role: (role) => net!.send({ t: 'heist', act: { a: 'role', role } }),
      start: () => net!.send({ t: 'heist', act: { a: 'start' } }),
      order: (what) => net!.send({ t: 'heist', act: { a: 'order', what } }),
      extra: (buy) => {
        sfx.markPurchase();
        net!.send({ t: 'extra', buy });
      },
    });
  function closePanel() {
    showScreen('none');
    game?.setEnabled(true);
    lock();
  }

  let introSeen = false;
  const intro = createIntro(camera, () => game?.setEnabled(true));
  // la mattina che cerca qualcosa, Filipp porta il biglietto: dopo il resoconto
  const visit = createFilippVisit({
    scene,
    camera,
    note: wishNote,
    hide(on) {
      life.filipp.hidden = on;
      game?.hideAll(on);
    },
    seen: () => net?.send({ t: 'filippSeen' }),
    done: () => game?.setEnabled(true),
  });
  // la fine del colpo, prima del foglio dei conti: quello è già aperto sotto, e intanto non si vede
  const finale = createFinale({
    scene,
    camera,
    smoke,
    heightAt: city.heightAt,
    street: life.root,
  });

  /** Si passa dal giorno alla notte (o viceversa): nuova sessione, si riparte dal garage. */
  function enterPhase(phase: 'day' | 'night', lobby: LobbyState) {
    if (!net) return;
    if (game) game.dispose();
    street.clear();
    freeSkeletons(scene);
    if (isPanel()) showScreen('none');
    game = createNight({
      scene,
      camera,
      canvas,
      phys,
      city,
      loot,
      drawers,
      aquariums,
      cribs,
      net,
      lobby,
      glitch: vhs.glitch,
      nav,
      phase,
      openPanel,
      car,
      moped,
      garage,
      street,
      smoke,
      wreck,
      traffic: life.nearCars,
    });
    critters.visible = phase === 'night';
    if (document.pointerLockElement) return;
    // serve un clic per catturare il mouse: si entra dalla schermata di pausa
    const welcome = (): [string, string, string] => [
      ...((phase === 'day'
        ? [
            L('IL GARAGE', 'THE GARAGE', 'EL GARAJE'),
            L(
              'Fine estate, mattina. Alla lavagna si decide chi fa cosa; dallo Zio Tolea si compra.',
              'Late summer, morning. At the blackboard you decide who does what; Uncle Tolea sells the gear.',
              'Final del verano, por la mañana. En la pizarra se decide quién hace qué; el tío Tolea vende el material.',
            ),
          ]
        : [
            L('LA NOTTE COMINCIA', 'THE NIGHT BEGINS', 'EMPIEZA LA NOCHE'),
            L(
              'Siete nel garage. Fuori è una notte calda.',
              'You’re in the garage. It’s a warm night outside.',
              'Estáis en el garaje. Fuera hace una noche cálida.',
            ),
          ]) as [string, string]),
      L('▶ ENTRA', '▶ GO IN', '▶ ENTRAR'),
    ];
    setupPause(welcome, () => {
      setupPause(
        () => [
          L('PAUSA', 'PAUSE', 'PAUSA'),
          L(
            'Il mondo va avanti anche senza di te.',
            'The world goes on without you.',
            'El mundo sigue también sin ti.',
          ),
          L('▶ RIPRENDI', '▶ RESUME', '▶ SEGUIR'),
        ],
        () => pause(false),
      );
      pause(false);
      // la banda non ha ancora cominciato la prima settimana: lo Zio Tolea spiega la quota, una volta per chi entra
      if (phase === 'day' && net && !net.lobby.gang.quota && !introSeen && !AUTO) {
        introSeen = true;
        game?.setEnabled(false);
        intro.play(net.lobby);
      }
    });
    if (currentScreen() !== 'summary') pause(true);
    if (AUTO && currentScreen() !== 'summary') pause(false);
  }

  function leaveGame() {
    if (!game) return;
    visit.stop();
    life.filipp.set(undefined);
    game.dispose();
    game = undefined;
    crewReady.draw();
    freeSkeletons(scene);
    document.exitPointerLock?.();
  }

  document.addEventListener('pointerlockchange', () => {
    // col controller il mouse non serve: se il browser lo lascia andare (sullo Steam Deck capita) si continua a giocare
    if (pad.active) return;
    if (game && !game.uiOpen && !document.pointerLockElement && currentScreen() === 'none')
      pause(true);
  });
  // frecce a piedi su Linux, senza controller: quasi di sicuro è uno Steam Deck col layout da tastiera. Si dice tre volte
  let deckTold = 0;
  let deckAt = -Infinity;
  addEventListener('keydown', (e) => {
    if (
      deckTold >= 3 ||
      performance.now() - deckAt < 20000 ||
      !e.isTrusted ||
      !e.code.startsWith('Arrow') ||
      !/Linux/.test(navigator.platform)
    )
      return;
    if (!game || currentScreen() !== 'none' || game.player.riding || padSeen()) return;
    deckTold++;
    deckAt = performance.now();
    toast(
      L(
        'Steam sta mandando i tasti di una tastiera. Nelle impostazioni del controller di Steam scegli il layout «Gamepad».',
        'Steam is sending keyboard keys. In Steam’s controller settings pick the “Gamepad” layout.',
        'Steam está mandando teclas de teclado. En los ajustes del mando de Steam elige la disposición «Gamepad».',
      ),
    );
  });
  // nel browser Ctrl+W chiude la scheda e non si può impedire: se capita mentre si gioca accovacciati, almeno
  // chiede conferma (dentro Discord non serve)
  let ctrl = false;
  for (const t of ['keydown', 'keyup'] as const) addEventListener(t, (e) => (ctrl = e.ctrlKey));
  addEventListener('blur', () => (ctrl = false));
  if (session.mode === 'mock')
    addEventListener('beforeunload', (e) => {
      if (game && ctrl) e.preventDefault();
    });
  addEventListener('keydown', (e) => {
    if (e.code === 'Tab') e.preventDefault();
    // E o Esc chiudono la lavagna e il bancone (e non riaprono subito)
    if (isPanel() && (e.code === 'KeyE' || e.code === 'Escape')) {
      e.stopImmediatePropagation();
      closePanel();
      // Esc non conta come gesto: il browser non riprende il mouse da solo
      setTimeout(() => {
        // col controller il mouse non serve
        if (!pad.active && !document.pointerLockElement && currentScreen() === 'none')
          toast(
            L(
              'Clic per riprendere il mouse',
              'Click to get the mouse back',
              'Haz clic para recuperar el ratón',
            ),
          );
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
      buy: (upgrade: UpgradeId) => {
        sfx.markPurchase();
        n.send({ t: 'buy', upgrade });
      },
      bridge: () => {
        sfx.markPurchase();
        n.send({ t: 'bridge' });
      },
      quota: (amount) => {
        sfx.markPurchase();
        n.send({ t: 'quota', amount });
      },
      shiftTip: () => {
        sfx.markPurchase();
        n.send({ t: 'shiftTip' });
      },
      extra: (buy) => {
        sfx.markPurchase();
        n.send({ t: 'extra', buy });
      },
      grow: () => {
        sfx.markPurchase();
        n.send({ t: 'garage', action: { do: 'grow' } });
      },
      luxury: (id) => {
        sfx.markPurchase();
        n.send({ t: 'garage', action: { do: 'luxury', id } });
      },
      close: closePanel,
    };
  };

  const padCursor = createPadCursor();
  const padWheel = createPadWheel();
  /** i pulsanti che servono subito: una volta, la prima volta che si gioca col controller */
  let padTold = false;
  const tellPad = () => {
    if (padTold || !pad.active || !game || currentScreen() !== 'none' || intro.on || visit.on)
      return;
    padTold = true;
    toast(
      L(
        'X prende e usa · Y borse · LT posa · RT lancia · tieni ▼ per tutto il resto',
        'X takes and uses · Y bags · LT puts down · RT throws · hold ▼ for everything else',
        'X coge y usa · Y bolsas · LT deja · RT lanza · mantén ▼ para todo lo demás',
      ),
    );
  };
  const crewReady = createCrewReady({
    selfId: () => net?.selfId ?? '',
    lobby: () => (net && game?.phase === 'day' ? net.lobby : null),
    listening: () => ['none', 'lobby'].includes(currentScreen()) && !game?.uiOpen,
    ready: (ready) => actions().ready(ready),
    start: () => actions().start(),
    board: () => openPanel('lobby'),
  });

  function renderTips(lobby: LobbyState) {
    boardTips = tipsFor(lobby.gang, comingSeed(lobby), loot.apartments());
    document.getElementById('tips-line')!.innerHTML =
      `${L('SOFFIATE PER STANOTTE (le lettere sulla mappa)', 'TIPS FOR TONIGHT (the letters on the map)', 'CHIVATAZOS PARA ESTA NOCHE (las letras del mapa)')}${tipsHtml(boardTips, lobby.gang)}${wishHtml(lobby.gang, comingSeed(lobby), loot.apartments())}${weddingHtml(comingSeed(lobby))}`;
  }

  const savesScreen = bindSaves({
    lobby: () => net?.lobby,
    selfId: () => net?.selfId ?? '',
    send: (act, slot) => {
      document.getElementById('saves-error')!.textContent = '';
      net?.send({ t: 'save', act, slot });
    },
  });

  /** si entra nella partita scelta alla porta (senza scelta: in quella della stanza); null, o perché non si può */
  async function enter(how?: Choice): Promise<string | null> {
    try {
      net = await connect(session, how);
    } catch (err) {
      return (err as Error).message;
    }
    fadeOutTitleMusic();
    const n = net;
    antenna.use(() => n.key);
    devHour.send = n.send;
    car.attach(n.selfId, n.send);
    moped.attach(n.selfId, n.send);
    garage.attach(n.send);
    garage.billiards.attach(n.selfId, () => n.lobby.players);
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
      // il garage nuovo: chi era dentro si ritrova davanti al ponte, se no resterebbe nei mobili
      if (city.setGarage(garageOf(lobby.gang))) {
        hangAgain();
        if (game?.phase === want) game.moveHome();
      }
      garage.setGang(lobby.gang, want === 'day');
      // nel colpo il mezzo è sempre l'auto rubata, che ha il baule dell'auto della fuga
      loot.setBay(
        lobby.phase === 'night' && n.world?.heist ? 'fuga' : carKind(lobby.gang),
        !!lobby.gang.van?.parts?.includes('scaffali'),
      );
      // il 70cc di Prigozhin: ce l'ha montato se chi fa Fred l'ha comprato
      const fred = lobby.players.find((p) => p.role === 'fred');
      moped.tuned = !!fred && hasBoost(gearOf(lobby.gang, fred.id), 'motore70');
      // appena finita una notte: il resoconto sopra al garage
      if (lobby.lastNight && lobby.lastNight.at > seenSummary) {
        seenSummary = lobby.lastNight.at;
        if (lobby.lastNight.stashed.length || lobby.lastNight.kept) endGuide();
        renderSummary(lobby.lastNight, () => {
          showScreen('none');
          lock();
          const { wish } = lobby.lastNight!;
          if (wish && game?.phase === 'day' && !AUTO) visit.play(wish);
          else game?.setEnabled(true);
        });
        showScreen('summary');
        document.exitPointerLock?.();
        if (lobby.lastNight.heist && !AUTO) finale.start(lobby.lastNight.heist, () => {});
      }
      if (want === 'day') openBuildings(comingSeed(lobby));
      else if (game?.phase !== want) openBuildings(n.world.lootSeed);
      if (!game || game.phase !== want) enterPhase(want, lobby);
      if (want === 'night' && currentScreen() === 'summary') showScreen('none');
      if (currentScreen() === 'summary') game?.setEnabled(false);
      renderLobby(lobby, n.selfId, actions());
      crewReady.draw();
      trophyBoard.sync(lobby.gang);
      renderTrophyBoard(lobby.gang);
      heistBoard.sync(lobby.gang);
      quotaSheet.sync(lobby);
      wishNote.sync(lobby.gang);
      life.filipp.set(lobby.filipp);
      showHeistBoard(lobby);
      renderTips(lobby);
    };
    seenSummary = n.lobby.lastNight?.at ?? 0;
    const saveNow = () => `${n.lobby.save.owner}/${n.lobby.save.slot}`;
    let onSave = saveNow();
    n.on((msg) => {
      if (msg.t === 'snapshot') {
        car.apply(msg.car, msg.players, msg.now);
        moped.apply(msg.moped, msg.players, msg.now);
        garage.apply(msg.garage, msg.now);
        life.setClock(msg.now);
      }
      if (msg.t === 'walker')
        (msg.stray ? street.runOverStray : street.runOver).call(
          street,
          msg.i,
          new THREE.Vector3(...msg.push),
        );
      if (msg.t === 'kid') street.vanishKid(msg.i);
      if (msg.t === 'table') garage.billiards.apply(msg);
      if (msg.t === 'cue') garage.billiards.watch(msg);
      if (msg.t === 'trophy') trophyCards.show(msg.id, msg.by);
      if (msg.t === 'lobby') {
        setLobbyError('');
        // il capo ha caricato un altro salvataggio: il garage e il quartiere si rifanno da capo
        if (saveNow() !== onSave) leaveGame();
        onSave = saveNow();
        onLobby(msg.lobby);
        savesScreen.draw();
      } else if (msg.t === 'saves') savesScreen.set(msg.saves);
      else if (msg.t === 'error' && currentScreen() === 'saves')
        document.getElementById('saves-error')!.textContent = pick(msg.message);
      else if (msg.t === 'error' && isPanel()) {
        setLobbyError(pick(msg.message));
        document.getElementById('heist-error')!.textContent = pick(msg.message);
      }
    });
    const offLine = document.getElementById('line-off')!;
    n.onLine((how) => {
      offLine.classList.toggle('hidden', how !== 'off');
      if (how !== 'new') return;
      // intanto la partita è andata avanti (è finita la notte, o è cominciata): si riparte da lì
      leaveGame();
      toast(
        L(
          'Sei rientrato, ma intanto le cose sono cambiate.',
          'You’re back, but things have moved on.',
          'Has vuelto, pero entretanto han cambiado cosas.',
        ),
      );
    });
    let quit = false;
    onQuitClick(() => {
      quit = true;
      introSeen = false;
      n.leave();
    });
    n.onClose(() => {
      offLine.classList.add('hidden');
      leaveGame();
      devHour.send = undefined;
      net = undefined; // così il pulsante del menu si ricollega, senza ricaricare (in Discord è scomodo)
      setMenuError(
        quit
          ? ''
          : L(
              'Connessione persa. Premi il pulsante per rientrare.',
              'Connection lost. Press the button to get back in.',
              'Conexión perdida. Pulsa el botón para volver a entrar.',
            ),
      );
      startTitleMusic();
      menuFoot();
      showScreen('menu');
    });
    onLobby(n.lobby);
    return null;
  }
  const door = bindDoor({ session, enter });
  onJoinClick(() => {
    setMenuError('');
    if (net) showScreen(game ? 'pause' : 'menu');
    else door.open();
  });
  if (AUTO) void enter().then((why) => setMenuError(why ?? ''));

  // le luci dentro i palazzi restano accese anche di giorno; i lampioni no
  const indoor = new Set(city.lights.filter((l) => city.inBuilding(l.pos.x, l.pos.z)));
  const lightScale = (l: PointLight) =>
    city.darkLights.has(l) ? 0 : indoor.has(l) || garage.lit(l) ? 1 : sky.night;

  /** la plastilina del mezzo su cui si sta (o della macchina, da fuori) è attaccata a lui, e lui ha la sua chiazza a terra */
  const one = new THREE.Vector3(1, 1, 1);
  const heading = new THREE.Quaternion();
  const rideGrain = (bike: { position: THREE.Vector3; yaw: number } | null) => {
    const turn = bike ? heading.setFromAxisAngle(camera.up, bike.yaw) : car.quaternion;
    clayShared.uRide.value.compose((bike ?? car).position, turn, one).invert();
    const { box, foot } = bike ? BIKE_ROOM : car.spec.room;
    clayShared.uRideMid.value.copy(box.mid);
    clayShared.uRideHalf.value.copy(box.half);
    clayShared.uRideFoot.value.copy(foot);
  };
  const camPos = new THREE.Vector3();
  let exposure = 1;
  let last = performance.now();
  /** quando tocca al prossimo fotogramma, se le impostazioni mettono un limite */
  let due = 0;
  const frame = (now: number) => {
    if (settings.fpsLimit) {
      if (now < due - 2) return;
      const step = 1000 / settings.fpsLimit;
      due = Math.max(due + step, now);
    }
    document.body.classList.toggle('playing', !!game && currentScreen() === 'none');
    const dt = Math.max(0.001, Math.min((now - last) / 1000, 0.1));
    last = now;
    const t = now / 1000;
    tickClay(t);
    garage.update(dt);
    quotaSheet.update();
    wishNote.update();
    // il controller prima del gioco: i suoi tasti arrivano come quelli della tastiera
    pollPad({
      day: game?.phase === 'day',
      window: () => !!game?.atWindow(),
      pointing: () =>
        !intro.on &&
        !visit.on &&
        !finale.on &&
        (isPanel() ||
          currentScreen() === 'summary' ||
          (currentScreen() === 'none' && !!game?.needsMouse)),
      point: padCursor,
      close: () => {
        if (isPanel()) closePanel();
        else if (currentScreen() === 'none') game?.closeUi();
      },
      inCar: !!game?.player.riding,
      canAim: () => !!game?.canAim(),
      canReload: () => !!game?.canReload(),
      wheel: () => game?.wheel() ?? [],
      drawWheel: padWheel,
      inMenu,
      navigate,
      resume: () => {
        if (currentScreen() === 'pause') document.getElementById('btn-resume')?.click();
      },
    });
    tellPad();
    let indoors = false;
    if (game) {
      game.update(dt, t);
      if (intro.on && (currentScreen() !== 'none' || game.phase !== 'day')) intro.stop();
      intro.update(dt);
      if (visit.on && (currentScreen() !== 'none' || game.phase !== 'day')) visit.stop();
      visit.update(dt);
      if (finale.on && (currentScreen() !== 'summary' || game.phase !== 'day')) finale.stop();
      finale.update(dt);
      // esposizione: dentro i palazzi di giorno la luce è più bassa; con le ombre il sole si ferma già ai muri
      const c = camera.getWorldPosition(camPos);
      const place = placeAt(c.x, c.z);
      const inside =
        (city.inBuilding(c.x, c.z) || place === 'municipio' || place === 'chiesa') && c.y < 30;
      // nella banca sotto la mappa non arriva il cielo: ci sono solo le sue lampade, a qualunque ora
      const buried = c.y < -20;
      indoors = inside || buried;
      const want =
        inside && !buried ? THREE.MathUtils.lerp(quality().sunMap ? 0.75 : 0.55, 1, sky.night) : 1;
      exposure += (want - exposure) * Math.min(1, dt * 3);
      sky.set(finale.hour ?? (buried ? 1.5 : game.hour), settings.brightness * exposure);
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
          car: { x: car.position.x, z: car.position.z, yaw: car.yaw },
          mates: (game?.players ?? []).map((p) => ({
            x: p.pos[0],
            z: p.pos[2],
            color: p.role ? ROLE_COLOR[p.role] : [0.5, 0.5, 0.5],
          })),
          cops: [],
          lost: [],
          tips: boardTips,
        },
        t,
      );
    critters.update(t, camera.position);
    dust.update(t, camera.position, indoors ? 1 : 0.3);
    litter.update(dt, t, camera.position);
    // fuori un filo d'aria si porta via il fumo, in casa no
    smoke.wind.set(0.28, 0, 0.14).multiplyScalar(indoors ? 0 : 0.7 + 0.5 * Math.sin(t * 0.3));
    smoke.update(dt);
    wreck.update(dt);
    const daylight = 1 - sky.night;
    setDaylight(daylight);
    // i passanti sotto la macchina: a terra come sacchi, poi via (prima, chi può, si butta di lato)
    lifeCar.track(dt, car.position, car.quaternion, car.spec.half);
    life.update(
      dt,
      daylight,
      game ? game.player.feet : camera.position,
      {
        pos: car.position,
        vel: lifeCar.vel,
        honk: car.honking,
        quat: car.quaternion,
        half: car.spec.half,
      },
      (game?.players ?? [])
        .filter((p) => p.id !== net?.selfId && p.pos[1] > -50)
        .map((p) => new THREE.Vector3(...p.pos)),
      game?.heistRides(),
      game && { shift: game.sinceShift, bridgeUp: game.bridgeUp },
      game?.hour,
    );
    if (net && car.seatOf(net.selfId) === 0)
      for (const w of life.standing()) {
        const push = lifeCar.hit(w.feet);
        if (!push || now < (toldWalker.get(w.i) ?? 0)) continue;
        toldWalker.set(w.i, now + 1500);
        net.send({ t: 'walker', i: w.i, push: push.toArray() as Vec3 });
        // il botto si sente, anche sul volante: la macchina perde un po' di velocità
        sfx.thud([w.feet.x, w.feet.y + 0.8, w.feet.z], 0.8);
        sfx.carCrash([w.feet.x, w.feet.y + 0.8, w.feet.z], 0.2);
        car.bump(push, 70);
      }
    // i randagi sotto la macchina: sparati via, più lontano e più in alto della gente (sono leggeri)
    if (net && car.seatOf(net.selfId) === 0)
      for (const g of life.strays()) {
        if (!lifeCar.hit(g.feet) || now < (toldStray.get(g.i) ?? 0)) continue;
        toldStray.set(g.i, now + 1500);
        const speed = lifeCar.vel.length();
        const push = lifeCar.vel
          .clone()
          .multiplyScalar(1.5)
          .setY(Math.min(6, 4 + speed * 0.12));
        net.send({ t: 'walker', i: g.i, push: push.toArray() as Vec3, stray: true });
        sfx.crash([g.feet.x, g.feet.y + 0.4, g.feet.z], 0.2);
        car.bump(push, 25);
      }
    // i bambini sotto la macchina: niente botto, spariscono nel fumo rosso (su tutti gli schermi)
    if (net && car.seatOf(net.selfId) === 0)
      for (const k of life.kids()) {
        if (!lifeCar.hit(k.feet) || now < (toldKid.get(k.i) ?? 0)) continue;
        toldKid.set(k.i, now + 1500);
        net.send({ t: 'kid', i: k.i });
      }
    // anche quelli già fuori (lanciati, in volo o a terra): fumo rosso come gli altri (Davide, 16 dicembre)
    if (net && car.seatOf(net.selfId) === 0) {
      const bodies = net.world.bodies;
      for (const k of [...street.kids(), ...cribs.liftable()]) {
        const b = bodies[k.key];
        if (!b || b.gone || game?.isLifted(k.key) || now < (toldBody.get(k.key) ?? 0)) continue;
        if (!lifeCar.hit(k.pos.clone().setY(k.pos.y - 0.3))) continue;
        toldBody.set(k.key, now + 1500);
        net.send({ t: 'kidMist', body: k.key });
      }
    }
    street.update(dt, (key) => !!game?.isLifted(key));
    cribs.update(dt);
    car.update(dt, daylight);
    moped.update(dt);
    rideGrain(game?.ridden ?? null);
    // prima del fumo in macchina: quello copre, ma dietro la città resta
    city.see(camera.position, clayShared.uFogFar.value, quality());
    // abitacolo pieno di fumo: una nebbia che arriva fino al parabrezza, e fuori non si vede più niente
    if (
      car.smoke > 0.02 &&
      net &&
      car.seatOf(net.selfId) >= 0 &&
      camera.position.distanceTo(car.position) < 1.6
    )
      sky.smoke(car.smoke);
    const fixed = [...city.lights, ...garage.lights.filter((l) => l.col.x > 0)];
    const lights = game ? [...fixed, ...game.lights, ...finale.lights, car.light, car.dash] : fixed;
    const near = updateLights(
      lights.filter((l) => lightScale(l) > 0.02),
      camera,
      lightScale,
    );
    const roots = [scene, life.root];
    const whole = lighten(roots, camera.position);
    // le posizioni le calcola una volta shadows.update: rifarle per ogni ombra e specchietto costava più dei disegni
    scene.matrixWorldAutoUpdate = false;
    shadows.update(near, camera, dt, roots);
    car.renderMirrors(renderer, scene);
    vhs.render(scene, camera, t, intro.on || visit.on || finale.on ? undefined : game?.overlay);
    scene.matrixWorldAutoUpdate = true;
    whole();
    countFrame(now);
  };
  // il contatore dei fotogrammi nella sovrimpressione della videocamera, aggiornato due volte al secondo
  const fpsBox = document.getElementById('fps')!;
  let fpsFrames = 0,
    fpsFrom = 0;
  const countFrame = (at: number) => {
    fpsFrames++;
    if (at - fpsFrom < 500) return;
    if (fpsFrom) fpsBox.textContent = `${Math.round((fpsFrames * 1000) / (at - fpsFrom))} FPS`;
    fpsFrames = 0;
    fpsFrom = at;
  };
  await warmShaders(renderer, scene, camera);
  renderer.setAnimationLoop(frame);

  // accesso per debug e test dalla console
  (window as unknown as { __game: unknown }).__game = {
    renderer,
    camera,
    scene,
    vhs,
    shadows,
    loot,
    drawers,
    aquariums,
    cribs,
    city,
    nav,
    life,
    street,
    finale,
    visit,
    sky,
    car,
    moped,
    wreck,
    garage,
    phys,
    /**
     * per i test con la scheda nascosta (niente requestAnimationFrame): n fotogrammi da 1/60 s.
     * Il tempo finto va avanti per conto suo: dopo, il primo fotogramma vero ha dt limitato a 0.1
     */
    step(n = 1) {
      for (let i = 0; i < n; i++) frame(last + 1000 / 60);
    },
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
  status.textContent = `${L('Errore', 'Error', 'Error')}: ${(err as Error).message}`;
});
