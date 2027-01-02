import * as THREE from 'three';
import { type NpcState, STREET_HP } from '@game/shared';
import { type Crew, DOWN_TIME, type MilitiaDeps, type Ride, SEARCH_TIME, type Sim } from './kit';

/** Chi c’è in giro: agenti, equipaggi, chi scappa e i suoi mezzi. Agenti che nascono, salgono, scendono, se ne vanno. */
export function createSquad(d: MilitiaDeps) {
  const { phys, nav } = d;

  const raid = () => !!d.raid?.();
  const sims = new Map<string, Sim>();
  const crews = new Map<string, Crew>();
  /** agenti già andati via: un vecchio snapshot non li fa tornare */
  const done = new Set<string>();
  /** già arrestati da qui: il server lo conferma un attimo dopo, intanto non li si insegue più */
  const caught = new Set<string>();
  /** posizione e velocità dei giocatori, per anticipare dove vanno */
  const tracks = new Map<string, { pos: THREE.Vector3; vel: THREE.Vector3 }>();

  /**
   * Per ogni mezzo della banda: velocità, ultimo posto e barra dell'arresto (0..1): la
   * barra la tiene il capo, gli altri la leggono dagli snapshot. `pressing`: le volanti che a questo passo gli stanno
   * addosso, e chi c'è al volante.
   */
  const trails = new Map<
    Ride['key'],
    {
      vel: THREE.Vector3;
      last: THREE.Vector3 | null;
      bar: number;
      pressing: { c: Crew; by: string }[];
    }
  >();

  const trail = (key: Ride['key']) => {
    let t = trails.get(key);
    if (!t) trails.set(key, (t = { vel: new THREE.Vector3(), last: null, bar: 0, pressing: [] }));
    return t;
  };

  /** il mezzo su cui sta questo giocatore */
  const rideOf = (id: string | null | undefined) =>
    id ? st.rides.find((r) => r.occupants.includes(id)) : undefined;

  /** come si muove chi scappa: il suo mezzo, o le sue gambe */
  const velOf = (id: string) => {
    const r = rideOf(id);
    return r ? trail(r.key).vel : (tracks.get(id)?.vel ?? new THREE.Vector3());
  };

  /** i mezzi della banda, riletti a ogni passo, e da quanto si va avanti (s) */
  const st = { rides: [] as Ride[], clock: 0 };

  function spawnSim(
    id: string,
    at: THREE.Vector3,
    callPos: THREE.Vector3,
    crew: Crew,
    mode: NpcState['mode'] = 'arrive',
    yaw = 0,
  ) {
    const { RAPIER: R, world } = phys;
    const body = world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased().setTranslation(at.x, at.y + 0.9, at.z),
    );
    const collider = world.createCollider(R.ColliderDesc.capsule(0.55, 0.3), body);
    const cc = world.createCharacterController(0.02);
    cc.enableAutostep(0.25, 0.2, true);
    cc.enableSnapToGround(0.3);
    cc.setMaxSlopeClimbAngle((50 * Math.PI) / 180);
    const s: Sim = {
      id,
      body,
      collider,
      cc,
      pos: at.clone(),
      yaw,
      mode,
      path: [],
      goal: callPos.clone(),
      repath: 0,
      crew,
      seat: null,
      strandT: 0,
      arriveT: 0,
      callPos: callPos.clone(),
      searchLeft: SEARCH_TIME,
      chasing: null,
      lostFor: 0,
      vy: 0,
      stuckT: 0,
      stuckAt: at.clone(),
      downT: mode === 'down' ? DOWN_TIME : 0,
      hp: raid() ? STREET_HP : 2,
      out: false,
      earT: 0,
      doubt: null,
      lastSeen: null,
      climb: null,
    };
    if (mode === 'down') collider.setEnabled(false);
    sims.set(id, s);
    return s;
  }

  function removeSim(s: Sim) {
    phys.world.removeCharacterController(s.cc);
    phys.world.removeRigidBody(s.body);
    sims.delete(s.id);
    done.add(s.id);
  }

  /** velocità di tutti (dagli spostamenti), per anticipare dove vanno; e dei mezzi */
  function follow(dt: number) {
    for (const p of d.players()) {
      const at = new THREE.Vector3(...p.pos);
      const t = tracks.get(p.id);
      if (!t) {
        tracks.set(p.id, { pos: at, vel: new THREE.Vector3() });
        continue;
      }
      const v = at.clone().sub(t.pos).divideScalar(Math.max(dt, 1e-3));
      if (v.length() < 25) t.vel.lerp(v.setY(0), Math.min(1, dt * 4));
      t.pos.copy(at);
    }
    st.rides = d.rides().filter((r) => r.occupants.length);
    for (const r of st.rides) {
      const t = trail(r.key);
      if (t.last) {
        const v = r.pos.clone().sub(t.last).divideScalar(Math.max(dt, 1e-3));
        if (v.length() < 60) t.vel.lerp(v.setY(0), Math.min(1, dt * 6));
        t.last.copy(r.pos);
      } else t.last = r.pos.clone();
    }
    for (const t of trails.values()) t.pressing = [];
  }

  const crewSims = (c: Crew) => [...sims.values()].filter((s) => s.crew === c);

  /** sale: al volante se il posto è libero, sennò di fianco */
  function board(s: Sim) {
    s.seat = crewSims(s.crew).some((o) => o.seat === 0) ? 1 : 0;
    s.collider.setEnabled(false);
    s.pos.copy(s.crew.pos);
    s.path = [];
    s.strandT = 0;
  }

  /** scende dal suo lato e riprende a piedi */
  function alight(s: Sim) {
    if (s.seat === null) return;
    const c = s.crew;
    const side = new THREE.Vector3(Math.cos(c.yaw), 0, -Math.sin(c.yaw)).multiplyScalar(
      s.seat ? 2.2 : -2.2,
    );
    s.seat = null;
    let at = c.pos.clone().add(side);
    if (!nav.outdoor(at) || !nav.walkClear(c.pos, at)) at = c.pos.clone().sub(side);
    // da quella parte è già sceso il collega: uno dentro l'altro non si muoverebbero più
    for (const o of crewSims(c))
      if (o !== s && o.seat === null && Math.hypot(o.pos.x - at.x, o.pos.z - at.z) < 0.9)
        at.add(new THREE.Vector3(-Math.sin(c.yaw), 0, -Math.cos(c.yaw)).multiplyScalar(1.4));
    at.y = nav.heightAt(at.x, at.z);
    s.pos.copy(at);
    s.yaw = c.yaw;
    s.body.setTranslation({ x: at.x, y: at.y + 0.9, z: at.z }, true);
    s.body.setNextKinematicTranslation({ x: at.x, y: at.y + 0.9, z: at.z });
    s.collider.setEnabled(true);
    s.path = [];
    s.repath = 0;
    s.vy = 0;
  }

  return {
    crews,
    crewSims,
    removeSim,
    rideOf,
    trail,
    sims,
    done,
    spawnSim,
    board,
    st,
    raid,
    follow,
    alight,
    caught,
    tracks,
    velOf,
  };
}

export type Squad = ReturnType<typeof createSquad>;
