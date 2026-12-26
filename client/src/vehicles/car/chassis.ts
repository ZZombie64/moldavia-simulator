import * as THREE from 'three';
import { CAR_HOME, type Vec3 } from '@game/shared';
import type { Physics } from '../../world/physics';
import { BELLY, BODY_Y, DAMPER, REST, SAG, STIFF, WHEELS } from './data';
import { CARS } from './kinds';
import { buildPanels } from './panels';
import { buildBody } from './shell';
import { CarNow, FarDriver } from './state';
import { Wheels } from './wheels';

/** Il corpo fisico: scocca, baule, tetto, ruote e molle, coi pezzi montati; e le misure che dipendono da che auto è. */
export function createChassis(phys: Physics) {
  const { world, RAPIER } = phys;

  const st = new CarNow();
  const far = new FarDriver();
  const shell = buildBody();
  /** i numeri del mezzo che è adesso (car/kinds.ts) */
  const spec = () => CARS[shell.kind];
  const redline = () => spec().redline + st.stats.revs;
  const rearX = () => spec().axle.rear;
  const radius = () => spec().radius;
  /** la ruota com'è adesso: a terra si schiaccia, e la macchina si abbassa di quel tanto */
  const FLAT = 0.86;
  const tyre = () => radius() * (st.flat ? FLAT : 1);
  const wheelZ = (w: { side: number }) => w.side * spec().axle.track;
  const wheelX = (w: { front: boolean }) => (w.front ? spec().axle.front : rearX());
  /** il mozzo a riposo */
  const hubY = () => -BODY_Y + spec().hub;
  /** attacco delle ruote: più su, la macchina si abbassa (pezzi dell'assetto, sospensioni idrauliche) */
  const wheelY = () => hubY() + REST - SAG + st.stats.lower - st.rideNow;

  /**
   * molle più morbide di quelle di riferimento (STIFF): il peso le schiaccia di più, e senza altro andrebbero a
   * fine corsa e la scocca scenderebbe piano fino a terra. Così hanno più corsa e una lunghezza a riposo più lunga
   * di tanto quanto si schiacciano in più: da ferma la macchina sta alla stessa altezza.
   * Le più dure alzano un filo la berlina; gli altri due no (`level`). `k`: quanto è dura la molla di quell'asse,
   * `share`: quanto peso porta da vuoto (1 = metà)
   */
  const extraSag = (k: number, share: number) => {
    const extra = (9.81 / (4 * STIFF * st.stats.stiff * k)) * share - SAG;
    return spec().spring.level ? extra : Math.max(0, extra);
  };

  /** fino a dove si corica in curva prima del fine corsa: le molle di serie la lasciano piegare di più */
  const rollSoft = () => spec().rollStop.soft[st.stats.antiroll < 1 ? 0 : 1];

  /** baricentro, nel sistema del collider (spostato avanti rispetto al corpo) */
  const com = () => {
    const { hull, axle, com: at, cargo } = spec();
    const fx = (hull.x1 + hull.x0) / 2;
    // relativo al collisore della scocca, che sta BELLY.lift / 2 più su
    const own = {
      x: -fx + (axle.front + axle.rear) / 2 + at.x,
      y: at.y - BELLY.lift / 2,
      z: 0,
    };
    if (!cargo || !st.load) return own;
    // la roba dietro lo tira indietro e in su
    const k = st.load / mass();
    const lifted = hull.y + BELLY.lift / 2;
    own.x += (cargo.x - fx - own.x) * k;
    own.y += (cargo.y - lifted - own.y) * k;
    return own;
  };

  /** quanto pesa: vuota coi suoi pezzi, e con la roba dietro */
  const empty = () => spec().mass + st.stats.mass;
  const mass = () => empty() + st.load;

  const inertia = () => {
    const { x, y, z, at } = spec().inertia;
    const k = mass() / at;
    return { x: x * k, y: y * k, z: z * k };
  };

  /**
   * molle e ammortizzatori: più duri coi pezzi. Lo smorzamento cresce con la radice della molla (stesso
   * dondolio a ogni rigidezza) e in più con gli ammortizzatori (stats.damp): quelli di serie, stanchi (0,6),
   * la lasciano ondeggiare due o tre volte dopo una buca, quelli da corsa (2,8) la fermano quasi subito
   */
  const springs = () => {
    // in compressione cambiano poco (se no quelli stanchi andrebbero a pacco a ogni buca e la scocca toccherebbe
    // terra), in rilascio tanto: è il rilascio che la fa dondolare o fermare
    const { spring, axle, com: at } = spec();
    // il baricentro più avanti della metà del passo carica le molle davanti
    const lean = (2 * at.x) / (axle.front - axle.rear);
    for (const w of st.wheels.list) {
      const k = w.front ? spring.front : spring.rear;
      const root = Math.sqrt(st.stats.stiff * k);
      w.radius = tyre();
      w.rest = REST + extraSag(k, w.front ? 1 + lean : 1 - lean);
      // la molla è quella anche con la roba dietro: a peso pieno, per ogni kg, regge meno
      w.stiff = STIFF * st.stats.stiff * k * (empty() / mass());
      w.bump = DAMPER.compression * root * Math.max(1, st.stats.damp * 0.6);
      w.rebound = DAMPER.relaxation * root * st.stats.damp;
    }
  };

  /** gli attacchi delle quattro ruote alla scocca, dopo un cambio d'auto o d'altezza */
  const hangWheels = () =>
    WHEELS.forEach((w, i) => st.wheels.list[i]!.at.set(wheelX(w), wheelY(), wheelZ(w)));

  const roofY = () => {
    const { padded, y } = spec().roof;
    return st.mattress && padded ? padded : y;
  };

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
    const panels = buildPanels(phys, st.body, spec(), roofY(), (d) =>
      // baricentro basso e a metà fra gli assi; inerzia di una scatola lunga come il mezzo, un po' di più attorno a y:
      // entra in curva pigra
      d.setMassProperties(mass(), com(), inertia(), { x: 0, y: 0, z: 0, w: 1 }),
    );
    st.collider = panels.hull;
    st.roofCollider = panels.roof;
    st.lidCollider = panels.lid;
    st.lidCollider.setEnabled(st.lidAngle < 0.3);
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

  /** il corpo per un altro mezzo, dov'era quello di prima e con la stessa spinta */
  function reshape() {
    const v = st.body.linvel();
    makeBody(st.driving, st.body.translation(), st.body.rotation(), [v.x, v.y, v.z]);
  }
  /** il peso è cambiato (pezzi, roba caricata): si sente subito */
  function reweigh() {
    springs();
    if (st.driving)
      st.collider.setMassProperties(mass(), com(), inertia(), { x: 0, y: 0, z: 0, w: 1 });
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
    reshape,
    reweigh,
    spec,
    hubY,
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
    hangWheels,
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
