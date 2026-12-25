import * as THREE from 'three';
import { CAR_HOME, type Vec3 } from '@game/shared';
import { AXLE, GETAWAY_REAR } from '../../assets/catalog/veicoli/veicoli';
import type { Physics } from '../../world/physics';
import {
  BELLY,
  BODY_Y,
  DAMPER,
  DECK,
  FUGA,
  HALF,
  MASS,
  RADIUS,
  REDLINE,
  REST,
  ROLL_STOP,
  SAG,
  STIFF,
  WHEELS,
  WHEEL_Y,
} from './data';
import { buildBody } from './shell';
import { CarNow, FarDriver } from './state';
import { Wheels } from './wheels';

/** Il corpo fisico: scocca, baule, tetto, ruote e molle, coi pezzi montati; e le misure che dipendono da che auto è. */
export function createChassis(phys: Physics) {
  const { world, RAPIER } = phys;

  const st = new CarNow();
  const far = new FarDriver();
  const shell = buildBody();
  const redline = () => REDLINE + st.stats.revs;
  /** dove sta l'asse dietro: l'auto della fuga ha il passo più lungo */
  const rearX = () => (shell.getaway ? GETAWAY_REAR : AXLE.rear);
  /** ruote: raggio, e quanto stanno in fuori */
  const radius = () => (shell.getaway ? FUGA.radius : RADIUS);
  /** la ruota com'è adesso: a terra si schiaccia, e la macchina si abbassa di quel tanto */
  const FLAT = 0.86;
  const tyre = () => radius() * (st.flat ? FLAT : 1);
  const wheelZ = (w: { z: number }) => (shell.getaway ? Math.sign(w.z) * FUGA.track : w.z);
  const wheelX = (w: { x: number; front: boolean }) => (w.front ? w.x : rearX());
  /** attacco delle ruote: più su, la macchina si abbassa (pezzi dell'assetto, sospensioni idrauliche) */
  const wheelY = () => WHEEL_Y + st.stats.lower - st.rideNow;

  /**
   * molle più morbide di quelle di riferimento (STIFF): il peso le schiaccia di più, e senza altro andrebbero a
   * fine corsa e la scocca scenderebbe piano fino a terra. Così hanno più corsa e una lunghezza a riposo più lunga
   * di tanto quanto si schiacciano in più: da ferma la macchina sta alla stessa altezza.
   * Le più dure alzano un filo la berlina; l'auto della fuga no: l'altezza la tengono le sospensioni idrauliche
   */
  const extraSag = () => {
    const extra = 9.81 / (4 * STIFF * st.stats.stiff) - SAG;
    return shell.getaway ? extra : Math.max(0, extra);
  };

  /** fino a dove si corica in curva prima del fine corsa: le molle di serie la lasciano piegare di più */
  const rollSoft = () => (st.stats.antiroll < 1 ? 0.16 : ROLL_STOP.soft);

  /** baricentro, nel sistema del collider (spostato avanti rispetto al corpo) */
  const com = () => {
    const fx = (HALF.x + DECK) / 2;
    // relativo al collisore della scocca, che sta BELLY.lift / 2 più su
    return { x: -fx + (AXLE.front + rearX()) / 2, y: -0.07 - BELLY.lift / 2, z: 0 };
  };

  const mass = () => MASS + st.stats.mass;

  const inertia = () => {
    const k = mass() / 1350;
    return { x: 420 * k, y: 2600 * k, z: 2100 * k };
  };

  /**
   * molle e ammortizzatori: più duri coi pezzi. Lo smorzamento cresce con la radice della molla (stesso
   * dondolio a ogni rigidezza) e in più con gli ammortizzatori (stats.damp): quelli di serie, stanchi (0,6),
   * la lasciano ondeggiare due o tre volte dopo una buca, quelli da corsa (2,8) la fermano quasi subito
   */
  const springs = () => {
    // in compressione cambiano poco (se no quelli stanchi andrebbero a pacco a ogni buca e la scocca toccherebbe
    // terra), in rilascio tanto: è il rilascio che la fa dondolare o fermare
    const root = Math.sqrt(st.stats.stiff);
    for (const w of st.wheels.list) {
      w.radius = tyre();
      w.rest = REST + extraSag();
      w.stiff = STIFF * st.stats.stiff;
      w.bump = DAMPER.compression * root * Math.max(1, st.stats.damp * 0.6);
      w.rebound = DAMPER.relaxation * root * st.stats.damp;
    }
  };

  /** gli attacchi delle quattro ruote alla scocca, dopo un cambio d'auto o d'altezza */
  const hangWheels = () =>
    WHEELS.forEach((w, i) => st.wheels.list[i]!.at.set(wheelX(w), wheelY(), wheelZ(w)));

  const roofY = () => (shell.getaway ? FUGA.roof : st.mattress ? 0.92 : 0.76);

  function makeBody(
    dynamic: boolean,
    p: { x: number; y: number; z: number },
    r: { x: number; y: number; z: number; w: number },
    vel?: Vec3,
  ) {
    if (st.body) world.removeRigidBody(st.body);
    const desc = (
      dynamic ? RAPIER.RigidBodyDesc.dynamic() : RAPIER.RigidBodyDesc.kinematicPositionBased()
    )
      .setTranslation(p.x, p.y, p.z)
      .setRotation(r)
      .setCcdEnabled(dynamic)
      // niente smorzamento lineare: frenava come 1000 N a 50 km/h (c'è già l'aria, sotto);
      // poco angolare, così rollio e beccheggio ondeggiano un po' prima di fermarsi
      .setLinearDamping(0)
      .setAngularDamping(0.35);
    if (vel) desc.setLinvel(vel[0], vel[1], vel[2]);
    st.body = world.createRigidBody(desc);
    // scocca piena dal muso al lunotto; dietro il baule è un vano vero (fondo, pareti, coperchio)
    const fx = (HALF.x + DECK) / 2,
      fh = (HALF.x - DECK) / 2;
    // il fondo alzato di BELLY.lift, il tetto dov'era
    const bh = HALF.y - BELLY.lift / 2,
      br = BELLY.round;
    st.collider = world.createCollider(
      RAPIER.ColliderDesc.roundCuboid(fh - br, bh - br, HALF.z - br, br)
        .setTranslation(fx, -0.01 + BELLY.lift / 2, 0)
        // baricentro basso e al centro della macchina, inerzia di una scatola lunga 4 m e larga 1.6
        .setMassProperties(
          mass(),
          com(), // a metà fra gli assi, alto
          // inerzia della scatola di prima (1350 kg) scalata sulla massa, un po' di più attorno a y:
          // entra in curva pigra
          inertia(),
          { x: 0, y: 0, z: 0, w: 1 },
        )
        .setFriction(BELLY.friction)
        .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min),
      st.body,
    );
    const part = (hx: number, hy: number, hz: number, x: number, y: number, z: number) =>
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setMass(0).setFriction(0.8),
        st.body,
      );
    // il tetto (col materasso, se c'è): ci si può salire sopra
    st.roofCollider = part(0.6, 0.09, 0.66, -0.38, roofY(), 0);
    const tx = (DECK - HALF.x) / 2,
      th = (DECK + HALF.x) / 2;
    // il fondo del baule: la faccia di sopra dov'era (ci si posa la roba), sotto alto e tondo dietro: era lui
    // che strisciava in salita, con un metro di sbalzo dietro le ruote
    world.createCollider(
      RAPIER.ColliderDesc.roundCuboid(th - 0.03, 0.005, HALF.z - 0.05, 0.03)
        .setTranslation(tx, 0.33 - BODY_Y, 0)
        .setMass(0)
        .setFriction(0.8),
      st.body,
    );
    part(0.02, 0.28, HALF.z, -HALF.x + 0.02, 0.62 - BODY_Y, 0);
    for (const sz of [-1, 1]) part(th, 0.28, 0.02, tx, 0.62 - BODY_Y, sz * (HALF.z - 0.02));
    // i vani delle ruote dietro occupano un angolo del baule
    for (const sz of [-1, 1]) part(0.08, 0.2, 0.11, DECK - 0.08, 0.55 - BODY_Y, sz * 0.67);
    st.lidCollider = part(th, 0.03, HALF.z - 0.02, tx, 0.9 - BODY_Y, 0);
    st.lidCollider.setEnabled(st.lidAngle < 0.3);
    // la pelle di fuori del baule, un dito più in là delle sue pareti: tonda e liscia, contro muri e cordoli scivola. Dentro
    // la roba deve restare ferma, e lì le pareti fanno attrito
    const skin = (hx: number, hy: number, hz: number, x: number, y: number, z: number) =>
      world.createCollider(
        RAPIER.ColliderDesc.roundCuboid(hx, hy, hz, 0.02)
          .setTranslation(x, y, z)
          .setMass(0)
          .setFriction(BELLY.friction)
          .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min),
        st.body,
      );
    skin(th - 0.04, 0.001, HALF.z - 0.06, tx, 0.28 - BODY_Y, 0);
    skin(0.001, 0.24, HALF.z - 0.03, -HALF.x - 0.01, 0.64 - BODY_Y, 0);
    for (const sz of [-1, 1]) skin(th - 0.02, 0.24, 0.001, tx, 0.64 - BODY_Y, sz * (HALF.z - 0.01));
    st.wheels = new Wheels(phys, st.body);
    for (const w of WHEELS)
      st.wheels.add({
        at: new THREE.Vector3(wheelX(w), wheelY(), wheelZ(w)),
        front: w.front,
        radius: tyre(),
        rest: REST,
      });
    springs();
  }

  const [hx, hy, hz] = CAR_HOME.pos;
  const [rx, ry, rz, rw] = CAR_HOME.rot;

  const target = {
    pos: new THREE.Vector3(hx, hy, hz),
    rot: new THREE.Quaternion(rx, ry, rz, rw),
    vel: new THREE.Vector3(),
    t: 0,
  };

  const keys = new Set<string>();
  const lastVel = new THREE.Vector3();
  const mySeat = () => (st.selfId ? st.seats.indexOf(st.selfId) : -1);
  const v3 = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const pos = () => v3.copy(st.body.translation() as THREE.Vector3Like);
  const quat = () => q.copy(st.body.rotation() as THREE.QuaternionLike);
  const fwd = new THREE.Vector3();

  const yawOf = (rot: THREE.Quaternion) => {
    fwd.set(1, 0, 0).applyQuaternion(rot);
    return Math.atan2(-fwd.z, fwd.x);
  };

  /** velocità in avanti (m/s, negativa in retromarcia) */
  function speedNow() {
    if (!st.driving) return target.vel.length();
    return st.body.isSleeping() ? 0 : st.wheels.speed;
  }

  /** marcia e giri di chi guida, io o un altro */
  const gearNow = () => (st.driving ? st.gear : far.gear);
  const rpmShown = () => (st.driving ? st.rpm : st.seats[0] ? far.rpm : 0);
  /** ci sono dentro io */
  const aboard = () => st.seats.includes(st.selfId);

  return {
    makeBody,
    hx,
    hy,
    hz,
    rx,
    ry,
    rz,
    rw,
    st,
    pos,
    quat,
    yawOf,
    speedNow,
    keys,
    far,
    shell,
    roofY,
    tyre,
    springs,
    hangWheels,
    com,
    inertia,
    mySeat,
    target,
    redline,
    wheelY,
    wheelX,
    wheelZ,
    FLAT,
    radius,
    gearNow,
    rpmShown,
    lastVel,
    q,
    mass,
    rollSoft,
    rearX,
    aboard,
  };
}

export type Chassis = ReturnType<typeof createChassis>;
