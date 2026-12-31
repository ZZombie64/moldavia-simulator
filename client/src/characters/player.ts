import * as THREE from 'three';
import { clayShared } from '../render/clay';
import type { Physics } from '../world/physics';
import { settings } from '../base/settings';
import { pad } from '../base/gamepad';
import { devHour } from '../ui/devHour';
import { toast } from '../ui/screens';
import { L } from '@game/shared';
import { sfx } from '../audio/sfx';

/** il personaggio sta nel gruppo 0x0008: la roba che trascina non lo urta (items/grab.ts) */
export const PLAYER_GROUPS = (0x0008 << 16) | 0xffff;
const WALK = 3.2;
const RUN = 5.6;
const JUMP = 4.2;
const GRAVITY = 18;
const RADIUS = 0.3;
const HALF_HEIGHT = 0.55;
const EYE = 1.6;
const CROUCH_EYE = 1.05;
const CROUCH = 0.45;
const LOOK = 0.0025;
/** la levetta destra tutta piegata: radianti al secondo (per la sensibilità, come il mouse) */
const PAD_LOOK = 3.4;
/** CTRL premuto per meno di così (ms) è un colpetto: si resta accovacciati senza tenerlo */
const TAP = 250;
/** noclip della dev hour (ui/devHour.ts): m/s in volo, e quante volte tanto con SHIFT */
const FLY = 8;
const FLY_FAST = 3;

/**
 * Giocatore in prima persona: controller cinematico di Rapier (scivola sui muri, sale le rampe),
 * WASD, Shift per correre, CTRL accovacciati (tenuto, o un colpetto per restarci), Spazio per saltare, F per la torcia.
 * Segnala le botte contro i muri e le discese di corsa: night.ts decide se si inciampa.
 */
/** quanto vicino si può stare al centro di un'altra persona (m) */
const ELBOW = 0.46;

export function createPlayer(
  phys: Physics,
  camera: THREE.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  spawn: THREE.Vector3,
  startYaw = 0,
  signal?: AbortSignal,
) {
  const opts = { signal };
  /** modificatori di velocità: ruolo, oggetti in mano */
  /** modificatori dal ruolo, dagli acquisti e da cosa si porta; torch = forza della torcia */
  /** look: quanto è svelta la visuale (mirando è più lenta) */
  /** drunk: 0..1, quanto ondeggia la vista; invert: comandi di movimento al contrario (il vino, market/perks.ts) */
  const mods = {
    walk: 1,
    run: 1,
    canRun: true,
    torch: 1,
    jump: true,
    drunk: 0,
    invert: false,
    look: 1,
  };
  const { RAPIER, world } = phys;
  const foot = HALF_HEIGHT + RADIUS;
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
      spawn.x,
      spawn.y + foot + 0.05,
      spawn.z,
    ),
  );
  const collider = world.createCollider(
    RAPIER.ColliderDesc.capsule(HALF_HEIGHT, RADIUS).setCollisionGroups(PLAYER_GROUPS),
    body,
  );
  const cc = world.createCharacterController(0.02);
  cc.enableAutostep(0.25, 0.2, true);
  cc.enableSnapToGround(0.3);
  cc.setMaxSlopeClimbAngle((50 * Math.PI) / 180);
  cc.setMinSlopeSlideAngle((60 * Math.PI) / 180);

  const keys = new Set<string>();
  let yaw = startYaw;
  let enabled = true;
  let landing = 0;
  let moving = false;
  let running = false;
  let crouching = false;
  let eye = EYE;
  /** contro un ostacolo di corsa: la velocità che si aveva, letta una volta sola */
  let bump = 0;
  let blocked = false;
  /** velocità orizzontale vera (m/s) e quanto si scende (m/s, positivo in discesa) */
  let hspeed = 0;
  let descend = 0;
  /** corpo già tolto dalla fisica (arresto o fine notte) */
  let gone = false;
  let pitch = 0;
  /** rinculo che torna giù da solo, e tremolio della videocamera */
  let kick = 0;
  let shake = 0;
  /** quanto la raffica ha alzato la mira: rientra da sola appena si smette, meno quello già ripreso a mano */
  let climb = 0;
  let climbAt = 0;
  let vy = 0;
  let grounded = false;
  let dragging = false;
  let torch = true;
  /** seduto in macchina: dove sono il sedile e gli occhi, e di quanto ha girato la macchina */
  /** roll: la visuale si inclina (il motorino in curva) */
  let ride:
    (() => { seat: THREE.Vector3; eye: THREE.Vector3; dYaw: number; roll?: number }) | null = null;
  /** altezza degli occhi in macchina, attutita (rideEyeOk: già presa da quando si è seduti) */
  let rideEyeY = 0;
  let rideEyeOk = false;
  /** dev hour: si vola attraverso muri e pavimenti (N) */
  let noclip = false;

  // L'app di Discord si tiene Ctrl+W e Ctrl+A: con CTRL già giù quei due tasti non arrivano, né premuti né
  // rilasciati (misurato il 13 dicembre: 0 volte su 45; S e D sempre, e anche W se era giù da prima). Da una
  // pagina non si può impedire. Rimedi: un colpetto a CTRL tiene accovacciati, e se ci si accorge che un tasto è
  // stato mangiato (swallowed) si resta giù anche lasciando CTRL: da lì W torna ad arrivare.
  let latch = false;
  /** SHIFT col colpetto (impostazioni): si corre finché non ci si ferma */
  let sprint = false;
  let ctrlAt = 0;
  /**
   * Tenendo un tasto Windows lo ripete finché non se ne preme un altro: se CTRL è giù da solo e le ripetizioni
   * tacciono, l'altro tasto se l'è mangiato chi ospita il gioco. Solo su Windows: il Mac non ripete CTRL.
   */
  const windows = /^Win/.test(navigator.platform);
  /** CTRL è giù e da allora non è arrivato nessun altro tasto */
  let alone = false;
  let repeats = false;
  /** questa tastiera ripete i tasti (si può spegnere dalle impostazioni di Windows) */
  let canRepeat = false;
  let lastKey = 0;
  let onSwallowed: (() => void) | null = null;
  const swallowed = () => {
    if (!windows || !alone || !canRepeat || latch) return;
    // la prima ripetizione arriva al più tardi dopo un secondo, le altre almeno ogni mezzo
    if (performance.now() - lastKey < (repeats ? 550 : 1100)) return;
    alone = false;
    latch = held = true;
    onSwallowed?.();
  };
  /** accovacciati da `swallowed`: il rilascio di questo CTRL non rimette in piedi */
  let held = false;
  const isCtrl = (code: string) => code === 'ControlLeft' || code === 'ControlRight';
  /** il rilascio di CTRL può perdersi: gli altri eventi dicono se è ancora giù */
  const checkCtrl = (e: KeyboardEvent | MouseEvent) => {
    if (e.ctrlKey) return;
    keys.delete('ControlLeft');
    keys.delete('ControlRight');
  };
  addEventListener(
    'keydown',
    (e) => {
      // si segnano anche a comandi fermi: un tasto tenuto mentre si chiude un pannello vale subito
      if (e.target instanceof HTMLInputElement) return;
      const code = e.code;
      if (!isCtrl(code)) checkCtrl(e);
      keys.add(code);
      if (!enabled) return;
      // con Ctrl tenuto, WASD e gli altri tasti restano del gioco (niente «salva pagina» o «preferiti»)
      if (e.ctrlKey) e.preventDefault();
      if (isCtrl(code) && !e.repeat) {
        ctrlAt = performance.now();
        alone = true;
      } else if (!isCtrl(code)) alone = false;
      canRepeat ||= e.repeat;
      repeats = e.repeat;
      lastKey = performance.now();
      // correre o saltare rimette in piedi
      if ((code === 'ShiftLeft' || code === 'Space') && !e.repeat) latch = false;
      if (code === 'ShiftLeft' && !e.repeat) sprint = !sprint;
      // in macchina F gira la manovella: la torcia resta com'era per quando si scende
      if (code === 'KeyF' && !e.repeat && !ride) {
        torch = !torch;
        sfx.torch();
      }
      // dev hour: N accende e spegne il noclip (in macchina no)
      if (code === 'KeyN' && !e.repeat && !ride && devHour.on) {
        noclip = !noclip;
        vy = 0;
        grounded = false;
        toast(
          noclip
            ? L('Noclip acceso', 'Noclip on', 'Noclip activado')
            : L('Noclip spento', 'Noclip off', 'Noclip desactivado'),
        );
      }
    },
    opts,
  );
  addEventListener(
    'keyup',
    (e) => {
      const code = e.code;
      keys.delete(code);
      alone = false;
      if (!isCtrl(code)) return;
      if (enabled && !ride && !held)
        latch = settings.crouch === 'tap' && performance.now() - ctrlAt < TAP ? !latch : false;
      held = false;
    },
    opts,
  );
  addEventListener(
    'blur',
    () => {
      alone = held = false;
      keys.clear();
    },
    opts,
  );
  canvas.addEventListener(
    'mousedown',
    () => {
      if (!enabled) return;
      dragging = true;
      canvas.requestPointerLock?.()?.catch?.(() => {});
    },
    opts,
  );
  addEventListener('mouseup', () => (dragging = false), opts);
  addEventListener(
    'mousemove',
    (e) => {
      checkCtrl(e);
      if (!enabled || (document.pointerLockElement !== canvas && !dragging)) return;
      const k = LOOK * settings.sensitivity * mods.look;
      const dy = settings.invertY ? -e.movementY : e.movementY;
      yaw -= e.movementX * k;
      pitch = Math.max(-1.5, Math.min(1.5, pitch - dy * k));
      climb = Math.max(0, climb - Math.max(0, dy * k));
    },
    opts,
  );

  const feet = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const look = new THREE.Vector3();

  /** collider che il personaggio attraversa (la roba che trascina) */
  const ignore = new Set<number>();
  /** la gente in piedi qui attorno (piedi): ci si urta, non ci si passa attraverso */
  const crowd: THREE.Vector3[] = [];
  return {
    mods,
    /** chi ospita il gioco ha mangiato un tasto premuto con CTRL giù */
    set onSwallowed(f: (() => void) | null) {
      onSwallowed = f;
    },
    collider,
    ignore,
    crowd,
    /** toglie il corpo dalla fisica (fine della notte) */
    dispose() {
      if (gone) return;
      gone = true;
      world.removeCharacterController(cc);
      world.removeRigidBody(body);
    },
    /** sposta il personaggio (debug e test) */
    teleport(x: number, y: number, z: number, newYaw = yaw, newPitch = 0) {
      if (gone) return;
      body.setTranslation({ x, y: y + foot + 0.05, z }, true);
      body.setNextKinematicTranslation({ x, y: y + foot + 0.05, z });
      yaw = newYaw;
      pitch = newPitch;
      vy = 0;
    },
    /** sposta il personaggio di tanto, senza girarlo: chi sta in piedi nell'ascensore sale con lui */
    shift(dx: number, dy: number, dz: number) {
      if (gone) return;
      const p = body.translation();
      const to = { x: p.x + dx, y: p.y + dy, z: p.z + dz };
      body.setTranslation(to, true);
      body.setNextKinematicTranslation(to);
      // la capsula si sposta subito, non al prossimo passo della fisica: sennò il controller la vede indietro
      world.propagateModifiedBodyPositionsToColliders();
      feet.set(to.x, to.y - foot, to.z);
    },
    /** rinculo: la videocamera salta in su (rad) e trema; un po' resta da riprendere a mano (settle: rientra da solo) */
    recoil(up: number, tremble: number, settle = false) {
      kick += up;
      if (settle) {
        climb += up * 0.2;
        climbAt = performance.now();
      }
      pitch = Math.min(1.5, pitch + up * 0.2);
      yaw += (Math.random() - 0.5) * up * 0.35;
      shake = Math.max(shake, tremble);
    },
    get pitch() {
      return pitch;
    },
    set torch(on: boolean) {
      torch = on;
    },
    get torch() {
      return torch;
    },
    get feet() {
      return feet;
    },
    get yaw() {
      return yaw;
    },
    get running() {
      return running && moving;
    },
    get crouching() {
      return crouching;
    },
    get speed() {
      return hspeed;
    },
    /** scende di corsa (scale, discese), m/s */
    get descending() {
      return descend;
    },
    /** velocità con cui ha sbattuto correndo contro qualcosa (una volta sola) */
    takeBump() {
      const b = bump;
      bump = 0;
      return b;
    },
    get moving() {
      return moving;
    },
    /** sale (o scende, con null) dalla macchina: niente passi, si guarda intorno dal sedile */
    setRide(r: typeof ride) {
      ride = r;
      rideEyeOk = false;
      collider.setEnabled(!r);
      latch = false;
      vy = 0;
    },
    /** ha i piedi per terra */
    get grounded() {
      return grounded;
    },
    /** vola col noclip della dev hour */
    get flying() {
      return noclip;
    },
    get riding() {
      return !!ride;
    },
    /** velocità dell'ultimo atterraggio duro (m/s), una volta sola */
    takeLanding() {
      const l = landing;
      landing = 0;
      return l;
    },
    /** a terra (ragdoll): niente collisione, niente comandi */
    setDown(on: boolean) {
      collider.setEnabled(!on);
      latch = false;
      vy = 0;
    },
    /** in pausa i comandi non arrivano al personaggio */
    setEnabled(on: boolean) {
      enabled = on;
      if (!on) {
        alone = held = false;
        keys.clear();
        dragging = false;
      }
    },
    update(dt: number, t: number) {
      if (gone) return;
      // la levetta destra del controller gira la testa come il mouse
      if (enabled && (pad.look.x || pad.look.y)) {
        const k = PAD_LOOK * dt * settings.padSensitivity * mods.look;
        // in su e in giù più piano: di lì si sbaglia mira
        const dy = (settings.padInvertY ? -pad.look.y : pad.look.y) * 0.7;
        yaw -= pad.look.x * k;
        pitch = Math.max(-1.5, Math.min(1.5, pitch - dy * k));
        climb = Math.max(0, climb - Math.max(0, dy * k));
      }
      if (ride) {
        const at = ride();
        yaw += at.dYaw;
        body.setNextKinematicTranslation({ x: at.seat.x, y: at.seat.y + foot, z: at.seat.z });
        world.step();
        // gli occhi vanno dove la macchina è adesso, dopo il passo: è lì che si disegna. Presi prima restavano indietro
        // di un passo, che a 100 all'ora è mezzo metro e cambia con la durata del fotogramma: l'abitacolo tremava
        const r = ride();
        yaw += r.dYaw;
        feet.copy(r.seat);
        moving = false;
        // gli occhi seguono la macchina in pianta subito, in altezza con un filo di ritardo: un sobbalzo arriva
        // attutito, ma di poco. Con più agio (erano 12 cm) si vedeva l'abitacolo ballare attorno alla testa
        if (!rideEyeOk || Math.abs(r.eye.y - rideEyeY) > 0.6) rideEyeY = r.eye.y;
        rideEyeY += (r.eye.y - rideEyeY) * Math.min(1, dt * 16);
        rideEyeY = Math.max(r.eye.y - 0.02, Math.min(r.eye.y + 0.02, rideEyeY));
        rideEyeOk = true;
        camera.position.set(r.eye.x, rideEyeY, r.eye.z);
        camera.rotation.set(pitch, yaw, r.roll ?? 0, 'YXZ');
        clayShared.uSpotPos.value.copy(camera.position);
        camera.getWorldDirection(clayShared.uSpotDir.value);
        // in macchina la torcia si spegne da sola (F lì gira il finestrino); scesi torna com'era
        clayShared.uSpotCol.value.set(0, 0, 0);
        return;
      }
      fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      right.set(-fwd.z, 0, fwd.x);
      dir.set(0, 0, 0);
      // a comandi fermi i tasti si segnano ma non muovono
      const on = (code: string) => enabled && keys.has(code);
      if (noclip) {
        // dev hour: avanti è dove si guarda (anche in su e in giù), SPAZIO sale, CTRL scende; niente muri
        const c = Math.cos(pitch);
        look.set(fwd.x * c, Math.sin(pitch), fwd.z * c);
        if (on('KeyW')) dir.add(look);
        if (on('KeyS')) dir.sub(look);
        if (on('KeyD')) dir.add(right);
        if (on('KeyA')) dir.sub(right);
        if (on('Space')) dir.y += 1;
        if (on('ControlLeft') || on('ControlRight')) dir.y -= 1;
        if (dir.lengthSq() > 0) {
          dir.normalize().multiplyScalar(FLY * (on('ShiftLeft') ? FLY_FAST : 1) * dt);
        }
        const p = body.translation();
        body.setNextKinematicTranslation({ x: p.x + dir.x, y: p.y + dir.y, z: p.z + dir.z });
        world.step();
        running = crouching = latch = false;
        blocked = false;
        hspeed = dt > 0 ? Math.hypot(dir.x, dir.z) / dt : 0;
        descend = 0;
      } else {
        // anche con le frecce: è quello che manda Steam quando fa finta che il controller sia una tastiera
        if (on('KeyW') || on('ArrowUp')) dir.add(fwd);
        if (on('KeyS') || on('ArrowDown')) dir.sub(fwd);
        if (on('KeyD') || on('ArrowRight')) dir.add(right);
        if (on('KeyA') || on('ArrowLeft')) dir.sub(right);
        // la levetta sinistra: piegata poco si va piano
        let tilt = 1;
        if (enabled && !dir.lengthSq() && (pad.move.x || pad.move.y)) {
          dir.addScaledVector(fwd, -pad.move.y).addScaledVector(right, pad.move.x);
          tilt = Math.min(1, dir.length());
        }
        if (mods.invert) dir.negate();
        // ubriachi i passi tirano un po' di lato, avanti e indietro
        if (mods.drunk && dir.lengthSq() > 0) {
          dir.normalize().addScaledVector(right, Math.sin(t * 0.7) * 0.45 * mods.drunk);
        }
        if (enabled) swallowed();
        crouching = latch || on('ControlLeft') || on('ControlRight');
        if (!dir.lengthSq() || crouching || !enabled) sprint = false;
        const fast = settings.run === 'toggle' ? sprint : on('ShiftLeft');
        running = fast && mods.canRun && !crouching;
        const speed = (running ? RUN * mods.run : WALK) * mods.walk * (crouching ? CROUCH : 1);
        if (dir.lengthSq() > 0) dir.normalize().multiplyScalar(speed * dt * tilt);

        for (const o of crowd) {
          const nx = feet.x - o.x,
            nz = feet.z - o.z;
          const gap = Math.hypot(nx, nz);
          if (gap > ELBOW || gap < 0.01 || Math.abs(feet.y - o.y) > 1.2) continue;
          // via la parte di passo che ci va addosso, e un po' di spinta per staccarsi
          const into = -(dir.x * nx + dir.z * nz) / gap;
          const k = (Math.max(0, into) + Math.min(ELBOW - gap, 1.2 * dt)) / gap;
          dir.x += nx * k;
          dir.z += nz * k;
        }

        if (grounded && on('Space') && mods.jump) vy = JUMP;
        vy = grounded && vy <= 0 ? -1 : vy - GRAVITY * dt;
        dir.y = vy * dt;

        cc.computeColliderMovement(
          collider,
          dir,
          undefined,
          // senza i gruppi qui il controller urta anche ciò che non dovrebbe (i caduti del colpo in banca)
          PLAYER_GROUPS,
          (c) => !ignore.has(c.handle),
        );
        const mv = cc.computedMovement();
        const wasAir = !grounded;
        grounded = cc.computedGrounded();
        if (wasAir && grounded && vy < -10) landing = -vy;
        // dopo un salto o un gradino alto si sentono le suole (non scendendo le scale: lì vy resta piccola)
        if (wasAir && grounded && vy < -3.5) sfx.land(Math.min(1, (-vy - 3.5) / 8), false);
        if (grounded && vy < 0) vy = 0;
        const p = body.translation();
        body.setNextKinematicTranslation({ x: p.x + mv.x, y: p.y + mv.y, z: p.z + mv.z });
        world.step();
        // di corsa contro un muro o un mobile: si è fatta meno di un terzo della strada voluta
        const want = Math.hypot(dir.x, dir.z);
        const got = Math.hypot(mv.x, mv.z);
        // e contro qualcosa di vero: un fotogramma lento o un rallentamento in mezzo al pavimento non fanno cadere
        // (prima bastava, e si «inciampava» sulle macchie per terra, che sono piatte e non si toccano)
        let wall = false;
        for (let i = 0; i < cc.numComputedCollisions(); i++) {
          const n = cc.computedCollision(i)?.normal1;
          if (n && Math.abs(n.y) < 0.5) wall = true;
        }
        const hit = running && grounded && want > 0 && got < want * 0.35 && wall;
        if (hit && !blocked) bump = hspeed;
        blocked = hit;
        hspeed = dt > 0 ? THREE.MathUtils.lerp(hspeed, got / dt, 0.5) : 0;
        descend = grounded && dt > 0 ? THREE.MathUtils.lerp(descend, -mv.y / dt, 0.3) : 0;
      }

      kick *= Math.exp(-9 * dt);
      if (climb && performance.now() - climbAt > 130) {
        const back = climb < 1e-4 ? climb : climb * (1 - Math.exp(-7 * dt));
        climb -= back;
        pitch -= back;
      }
      shake *= Math.exp(-8 * dt);
      const n = body.translation();
      feet.set(n.x, n.y - foot, n.z);
      // camera a mano: leggero ondeggiare, più forte mentre si cammina
      moving = dir.x !== 0 || dir.z !== 0;
      const sway = settings.shake;
      const bob = (moving ? 1 : 0.3) * sway;
      eye = THREE.MathUtils.lerp(eye, crouching ? CROUCH_EYE : EYE, Math.min(1, dt * 10));
      camera.position.set(n.x, feet.y + eye + Math.sin(t * 9) * 0.025 * bob, n.z);
      // ubriachi la vista ondeggia lenta, come sul mare
      const sea = mods.drunk;
      camera.rotation.set(
        Math.min(
          1.55,
          pitch +
            kick +
            Math.sin(t * 1.3) * 0.004 * sway +
            Math.sin(t * 83) * shake * sway * 0.5 +
            Math.sin(t * 0.9) * 0.06 * sea,
        ),
        yaw +
          Math.sin(t * 0.7) * 0.004 * sway +
          Math.sin(t * 71) * shake * sway * 0.5 +
          Math.sin(t * 0.55 + 1) * 0.07 * sea,
        Math.sin(t * 59) * shake * sway + Math.sin(t * 0.75) * 0.14 * sea,
        'YXZ',
      );

      // parte dalla mano, un po' sotto e di lato all'occhio: così le cose fanno ombra anche per chi la tiene
      clayShared.uSpotPos.value
        .set(0.2, -0.16, 0)
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
      // il fascio incrocia il mirino a cinque metri: il centro della luce resta dove si guarda
      camera
        .getWorldDirection(clayShared.uSpotDir.value)
        .multiplyScalar(5)
        .add(camera.position)
        .sub(clayShared.uSpotPos.value)
        .normalize();
      clayShared.uSpotCol.value.set(1, 0.95, 0.8).multiplyScalar(torch ? 1.2 * mods.torch : 0);
    },
  };
}

export type Player = ReturnType<typeof createPlayer>;
