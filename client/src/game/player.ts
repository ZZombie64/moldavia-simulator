import * as THREE from 'three';
import { clayShared } from '../render/clay';
import type { Physics } from '../world/physics';
import { settings } from '../ui/settings';

/** il personaggio sta nel gruppo 0x0008: la roba che trascina non lo urta (game/grab.ts) */
export const PLAYER_GROUPS = (0x0008 << 16) | 0xffff;
const WALK = 3.2;
const RUN = 5.6;
const JUMP = 4.2;
const GRAVITY = 18;
const RADIUS = 0.3;
const HALF_HEIGHT = 0.55;
const EYE = 1.6;
const LOOK = 0.0025;

/**
 * Giocatore in prima persona: controller cinematico di Rapier (scivola sui muri, sale le rampe),
 * WASD, Shift per correre, Spazio per saltare, F per la torcia.
 */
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
  const mods = { walk: 1, run: 1, canRun: true, torch: 1 };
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
  /** corpo già tolto dalla fisica (arresto o fine notte) */
  let gone = false;
  let pitch = 0;
  let vy = 0;
  let grounded = false;
  let dragging = false;
  let torch = true;
  /** seduto in macchina: dove sono il sedile e gli occhi, e di quanto ha girato la macchina */
  let ride: (() => { seat: THREE.Vector3; eye: THREE.Vector3; dYaw: number }) | null = null;

  addEventListener(
    'keydown',
    (e) => {
      if (!enabled) return;
      keys.add(e.code);
      if (e.code === 'KeyF') torch = !torch;
    },
    opts,
  );
  addEventListener('keyup', (e) => keys.delete(e.code), opts);
  addEventListener('blur', () => keys.clear(), opts);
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
      if (!enabled || (document.pointerLockElement !== canvas && !dragging)) return;
      yaw -= e.movementX * LOOK * settings.sensitivity;
      pitch = Math.max(-1.5, Math.min(1.5, pitch - e.movementY * LOOK * settings.sensitivity));
    },
    opts,
  );

  const feet = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();

  /** collider che il personaggio attraversa (la roba che trascina) */
  const ignore = new Set<number>();
  return {
    mods,
    collider,
    ignore,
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
    get moving() {
      return moving;
    },
    /** sale (o scende, con null) dalla macchina: niente passi, si guarda intorno dal sedile */
    setRide(r: typeof ride) {
      ride = r;
      collider.setEnabled(!r);
      keys.clear();
      vy = 0;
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
      keys.clear();
      vy = 0;
    },
    /** in pausa i comandi non arrivano al personaggio */
    setEnabled(on: boolean) {
      enabled = on;
      if (!on) {
        keys.clear();
        dragging = false;
      }
    },
    update(dt: number, t: number) {
      if (gone) return;
      if (ride) {
        const r = ride();
        yaw += r.dYaw;
        body.setNextKinematicTranslation({ x: r.seat.x, y: r.seat.y + foot, z: r.seat.z });
        world.step();
        feet.copy(r.seat);
        moving = false;
        camera.position.copy(r.eye);
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        clayShared.uSpotPos.value.copy(camera.position);
        camera.getWorldDirection(clayShared.uSpotDir.value);
        clayShared.uSpotCol.value.set(1, 0.95, 0.8).multiplyScalar(torch ? 1.2 * mods.torch : 0);
        return;
      }
      fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      right.set(-fwd.z, 0, fwd.x);
      dir.set(0, 0, 0);
      if (keys.has('KeyW')) dir.add(fwd);
      if (keys.has('KeyS')) dir.sub(fwd);
      if (keys.has('KeyD')) dir.add(right);
      if (keys.has('KeyA')) dir.sub(right);
      running = keys.has('ShiftLeft') && mods.canRun;
      const speed = (running ? RUN * mods.run : WALK) * mods.walk;
      if (dir.lengthSq() > 0) dir.normalize().multiplyScalar(speed * dt);

      if (grounded && keys.has('Space')) vy = JUMP;
      vy = grounded && vy <= 0 ? -1 : vy - GRAVITY * dt;
      dir.y = vy * dt;

      cc.computeColliderMovement(collider, dir, undefined, undefined, (c) => !ignore.has(c.handle));
      const mv = cc.computedMovement();
      const wasAir = !grounded;
      grounded = cc.computedGrounded();
      if (wasAir && grounded && vy < -10) landing = -vy;
      if (grounded && vy < 0) vy = 0;
      const p = body.translation();
      body.setNextKinematicTranslation({ x: p.x + mv.x, y: p.y + mv.y, z: p.z + mv.z });
      world.step();

      const n = body.translation();
      feet.set(n.x, n.y - foot, n.z);
      // camera a mano: leggero ondeggiare, più forte mentre si cammina
      moving = dir.x !== 0 || dir.z !== 0;
      const bob = moving ? 1 : 0.3;
      camera.position.set(n.x, feet.y + EYE + Math.sin(t * 9) * 0.025 * bob, n.z);
      camera.rotation.set(
        pitch + Math.sin(t * 1.3) * 0.004,
        yaw + Math.sin(t * 0.7) * 0.004,
        0,
        'YXZ',
      );

      // torcia legata alla videocamera
      clayShared.uSpotPos.value.copy(camera.position);
      camera.getWorldDirection(clayShared.uSpotDir.value);
      clayShared.uSpotCol.value.set(1, 0.95, 0.8).multiplyScalar(torch ? 1.2 * mods.torch : 0);
    },
  };
}
