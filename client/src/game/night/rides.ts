import * as THREE from 'three';
import { L, TRUNK, TRUNK_SHELVES, wrapAngle, carKind, type GroceryId } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { toast } from '../../ui/screens';
import type { Sidecar } from '../../vehicles/sidecar';
import type { Body } from './body';
import { createHeadlights } from './headlights';
import type { NightParts } from './parts';

/** I mezzi visti da chi ci sale: posti, sella, sidecar, la visuale da fuori, e il rumore che fanno. */
export function createRides(n: NightParts, body: Body) {
  const {
    city,
    sightBlocked,
    partyApt,
    d,
    st,
    net,
    camera,
    makeNoise,
    feetPos,
    tapeAsk,
    bank,
    escape,
    car,
    moped,
    sidecar,
    barca,
    jobs,
    van,
    moto,
    isDay,
    heist,
    player,
    view,
  } = n;
  /** visuale da fuori: verso in cui guarda (segue la macchina con un po' di ritardo) e distanza di adesso */
  const chaseCam = { yaw: 0, dist: 0, fresh: true };
  const chaseLook = new THREE.Vector3();
  const chaseDir = new THREE.Vector3();
  /**
   * La videocamera da fuori: dietro la macchina e un po' sopra, gira dopo di lei (così in curva la si vede di
   * tre quarti), si allontana un poco con la velocità e non entra mai nei muri, nei soffitti e nelle case: se
   * dietro c'è qualcosa si avvicina fin davanti all'ostacolo.
   */
  function chaseCamera(dt: number) {
    // sul motorino segue lui, più vicina e più bassa (è piccolo); la moto, il furgone e l'auto da rubare hanno la loro
    const bike = st.ride.moped ? d.moped : st.ride.sidecar ? st.ride.which : null;
    const v = st.ride.moped
      ? { dist: 3.2, look: 1, up: 0.9, aim: 0.75 }
      : bike && st.ride.which
        ? st.ride.which.view
        : car.towing
          ? // più indietro e più alta: si vede anche il furgone attaccato
            { dist: 11, look: 1.6, up: 4.2, aim: 0.6 }
          : car.spec.view;
    const c = bike ? bike.position : car.position;
    const fw = bike
      ? new THREE.Vector3(Math.cos(bike.yaw), 0, -Math.sin(bike.yaw))
      : new THREE.Vector3(1, 0, 0).applyQuaternion(car.quaternion);
    const carYaw = Math.atan2(fw.z, fw.x);
    const speed = Math.abs(bike ? bike.speed : car.speed);
    const base = v.dist;
    if (chaseCam.fresh) {
      chaseCam.fresh = false;
      chaseCam.yaw = carYaw;
      chaseCam.dist = base;
    }
    // più va forte, più la videocamera le sta dietro stretta; da ferma resta dov'è e si gira con calma
    chaseCam.yaw += wrapAngle(carYaw - chaseCam.yaw) * Math.min(1, dt * (1.6 + speed * 0.12));
    const want = base + Math.min(1.6, speed * 0.07);
    chaseLook.set(c.x, c.y + v.look, c.z);
    chaseDir.set(-Math.cos(chaseCam.yaw) * want, v.up, -Math.sin(chaseCam.yaw) * want);
    const len = chaseDir.length();
    chaseDir.divideScalar(len);
    // solo le cose ferme: la macchina stessa, le persone e la roba che rotola non spingono la videocamera
    const hit = d.phys.rayHit(
      chaseLook,
      chaseDir,
      len + 0.3,
      bike ? bike.collider : undefined,
      true,
    );
    const free = hit ? Math.max(0.6, hit.point.distanceTo(chaseLook) - 0.3) : len;
    // si allontana piano quando torna spazio
    const goal = Math.min(free, len);
    // davanti a un muro si avvicina subito; un palo o un albero che passa dietro la sposta più morbida
    const close = goal < chaseCam.dist - 1.5 ? 1 : Math.min(1, dt * 12);
    chaseCam.dist += (goal - chaseCam.dist) * (goal < chaseCam.dist ? close : Math.min(1, dt * 3));
    camera.position.copy(chaseLook).addScaledVector(chaseDir, chaseCam.dist);
    camera.lookAt(c.x + fw.x * 1.5, c.y + v.aim, c.z + fw.z * 1.5);
  }
  let lastCarYaw = 0;
  let seenHonks = car.honks;
  let seenMopedHonks = d.moped.honks;
  let seenCrashes = car.crashes;
  function startRide() {
    // si sale sempre dal posto, con gli occhi: il pupazzo proprio si vede solo con la visuale da fuori
    st.ride.chase = false;
    car.showSelf = false;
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
    st.holdE = false;
    sfx.carDoor();
    toast(
      car.seatOf(net.selfId) === 0
        ? L('Al volante!', 'At the wheel!', '¡Al volante!')
        : L('Passeggero.', 'Passenger.', 'De pasajero.'),
    );
  }
  function exitCar() {
    const seat = car.seatOf(net.selfId);
    car.flush();
    const spot = car.exitSpot(Math.max(0, seat), (a, b) => d.phys.blocked(a, b, 0.1, car.collider));
    player.setRide(null);
    player.teleport(spot.x, spot.y, spot.z, player.yaw, 0);
    view.visible = true;
    st.ride.chase = false;
    car.showSelf = false;
    st.ride.exitUntil = performance.now() + 1500;
    net.send({ t: 'seat', seat: null });
    sfx.carDoor(feetPos());
  }
  let lastMopedYaw = 0;
  function startMoped() {
    st.ride.moped = true;
    st.ride.chase = false;
    moped.showSelf = false;
    lastMopedYaw = moped.yaw;
    player.setRide(() => {
      const w = moped.seatWorld();
      const dYaw = wrapAngle(moped.yaw - lastMopedYaw);
      lastMopedYaw = moped.yaw;
      // la testa si piega meno del motorino: si guarda la strada, non il cielo
      return { seat: w.seat, eye: w.eye, dYaw, roll: -w.lean * 0.4 };
    });
    const w = moped.seatWorld();
    player.teleport(w.seat.x, w.seat.y, w.seat.z, moped.yaw - Math.PI / 2, -0.25);
    view.visible = false;
    st.holdE = false;
    sfx.carDoor();
    toast(L('In sella. Vai, Fred.', 'In the saddle. Go, Fred.', 'En marcha. Dale, Fred.'));
  }
  let lastSidecarYaw = 0;
  function startSidecar(sc: Sidecar) {
    st.ride.sidecar = true;
    st.ride.which = sc;
    st.ride.seat = Math.max(0, sc.seatOf(net.selfId));
    st.ride.chase = false;
    sc.showSelf = false;
    lastSidecarYaw = sc.yaw;
    player.setRide(() => {
      const w = sc.seatWorld(Math.max(0, sc.seatOf(net.selfId)));
      const dYaw = wrapAngle(sc.yaw - lastSidecarYaw);
      lastSidecarYaw = sc.yaw;
      return { seat: w.seat, eye: w.eye, dYaw, roll: 0 };
    });
    const w = sc.seatWorld(Math.max(0, sc.seatOf(net.selfId)));
    player.teleport(w.seat.x, w.seat.y, w.seat.z, sc.yaw - Math.PI / 2, sc.gaze);
    view.visible = false;
    st.holdE = false;
    sfx.carDoor();
    if (sc === barca)
      return toast(
        sc.mine
          ? L(
              'Il fuoribordo parte. Al pontile della spiaggetta, sull’altra riva, si scarica.',
              'The outboard starts. Unload at the little beach jetty, on the other shore.',
              'El fueraborda arranca. Se descarga en el embarcadero de la playita, en la otra orilla.',
            )
          : L('A bordo.', 'On board.', 'A bordo.'),
      );
    if (!sc.mine)
      return toast(
        L(
          'Nel sidecar. Tieniti forte.',
          'In the sidecar. Hold on tight.',
          'En el sidecar. Agárrate fuerte.',
        ),
      );
    if (sc === moto.ride)
      return toast(
        L(
          'In sella alla vostra moto. Passa dappertutto, ma di notte la sentono tutti.',
          'In the saddle of your own bike. It gets through anywhere, but at night everyone hears it.',
          'En marcha en vuestra moto. Pasa por todas partes, pero de noche la oye todo el mundo.',
        ),
      );
    if (sc !== sidecar)
      return toast(
        L(
          'Portalo davanti al garage e fermati lì.',
          'Drive it to the front of the garage and stop there.',
          'Llévalo delante del garaje y párate ahí.',
        ),
      );
    if (heist)
      return toast(
        L(
          'In sella. Nel sidecar ci va l’oro: caricalo tu, e si scappa insieme.',
          'In the saddle. The gold goes in the sidecar: load it yourself, then we run together.',
          'En marcha. En el sidecar va el oro: cárgalo tú y huimos juntos.',
        ),
      );
    toast(
      L(
        'In sella. Il motore fa un baccano del diavolo: sveglia tutta la strada. Portala alla base.',
        'In the saddle. The engine makes a hell of a racket: it wakes the whole street. Get it to the base.',
        'En marcha. El motor arma un ruido de mil demonios: despierta a toda la calle. Llévala a la base.',
      ),
    );
  }
  function leaveSidecar(thrown = false) {
    const sc = st.ride.which;
    if (!st.ride.sidecar || !sc) return;
    st.ride.sidecar = false;
    st.ride.which = null;
    st.ride.chase = false;
    sc.showSelf = false;
    const spot = sc.exitSpot((a, b) => d.phys.blocked(a, b, 0.1, sc.collider), st.ride.seat);
    player.setRide(null);
    if (!thrown) player.teleport(spot.x, spot.y, spot.z, player.yaw, 0);
    view.visible = true;
    st.ride.exitUntil = performance.now() + 1500;
    net.send({ t: 'sidecarRide', on: false });
  }
  /** scendo (o sono già stato buttato giù: thrown) */
  function leaveMoped(thrown = false) {
    if (!st.ride.moped) return;
    st.ride.moped = false;
    st.ride.chase = false;
    moped.showSelf = false;
    const spot = moped.exitSpot((a, b) => d.phys.blocked(a, b, 0.1, moped.collider));
    player.setRide(null);
    if (!thrown) player.teleport(spot.x, spot.y, spot.z, player.yaw, 0);
    view.visible = true;
    st.ride.exitUntil = performance.now() + 1500;
    net.send({ t: 'mopedRide', on: false });
  }
  /** contro un muro forte: Fred vola oltre il manubrio */
  const throwOff = (push: THREE.Vector3) => {
    const w = moped.seatWorld();
    leaveMoped(true);
    player.teleport(w.seat.x, w.seat.y + 0.2, w.seat.z, player.yaw, 0);
    body.fall(push);
    toast(
      L(
        'Per terra. Il motorino striscia ancora.',
        'On the ground. The scooter is still sliding.',
        'Al suelo. El ciclomotor sigue resbalando.',
      ),
    );
  };

  const headlightsOnVillas = createHeadlights({ net, city, car, sightBlocked, partyApt });
  /** le mani sono libere di guidare: niente pannelli, borse, mappa */
  const free = () => st.enabled && !tapeAsk.open && !st.invOpen && !st.mapOn && !st.arrested;
  return {
    exitCar,
    leaveMoped,
    leaveSidecar,
    /** mangiando o accendendo una sigaretta alla guida: la mano va alla bocca */
    toMouth() {
      this.mouthOf(net.selfId);
      net.send({ t: 'gesture', act: 'eat' });
    },
    /** lo stesso, chiunque sia seduto su un mezzo; falso se è a piedi */
    mouthOf(id: string, what?: GroceryId) {
      const on = [moped, sidecar, barca, moto.ride, ...jobs.rides.values()].find(
        (r) => r && ('seatOf' in r ? r.seatOf(id) >= 0 : r.rider === id),
      );
      if (on) on.toMouth(what, 'seatOf' in on ? on.seatOf(id) : 0);
      else if (car.seatOf(id) >= 0) car.toMouth(id, what);
      else return false;
      return true;
    },
    freshView() {
      chaseCam.fresh = true;
    },
    chaseCamera,
    /** chi sta dove (lo decide il server), e i tasti a chi guida: prima dei passi di fisica */
    update(dt: number) {
      const mySeat = car.seatOf(net.selfId);
      if (mySeat >= 0) st.ride.seat = mySeat;
      if (mySeat >= 0 && !st.arrested && !player.riding && performance.now() > st.ride.exitUntil)
        startRide();
      // sul motorino: lo decide il server (moped.rider)
      const mine = moped.mine;
      if (
        mine &&
        !st.ride.moped &&
        !st.arrested &&
        !st.down &&
        mySeat < 0 &&
        performance.now() > st.ride.exitUntil
      )
        startMoped();
      if (!mine && st.ride.moped) leaveMoped(true);
      moped.controls = free() && st.ride.moped;
      moped.preStep(dt, throwOff);
      const all = [sidecar, barca, moto.ride, ...jobs.rides.values()];
      // sulla barca e nel sidecar si può essere anche passeggeri
      const mineS = all.find((r) => r && r.seatOf(net.selfId) >= 0) ?? null;
      if (
        mineS &&
        !st.ride.sidecar &&
        !st.arrested &&
        !st.down &&
        mySeat < 0 &&
        !st.ride.moped &&
        performance.now() > st.ride.exitUntil
      )
        startSidecar(mineS);
      // il server l'ha preso in consegna davanti al garage, o mi ha fatto scendere
      if (!mineS && st.ride.sidecar) leaveSidecar();
      const ctl = free() && st.ride.sidecar;
      for (const r of all) if (r) r.controls = ctl && r === st.ride.which && r.mine;
      if (heist) sidecar?.setLoad(bank.state?.moto ?? 0, !!bank.state?.motoFlat);
      sidecar?.preStep(dt);
      sidecar?.update(dt);
      barca.preStep(dt);
      barca.update(dt);
      jobs.preStep(dt);
      jobs.update(dt);
      van.preStep(dt);
      van.update(dt);
      moto.ride?.preStep(dt);
      moto.ride?.update(dt);
    },
    /** la macchina: scendere quando non c'è più posto, e i comandi */
    updateCar() {
      const mySeat = car.seatOf(net.selfId);
      if (mySeat < 0 && player.riding && !st.tucked && !st.ride.moped && !st.ride.sidecar) {
        player.setRide(null);
        if (escape?.dead) {
          // l'auto è andata: il server ha fatto scendere tutti, ognuno dalla sua parte
          const at = car.exitSpot(st.ride.seat, (a, b) => d.phys.blocked(a, b, 0.1, car.collider));
          player.teleport(at.x, at.y, at.z, player.yaw, 0);
          st.ride.exitUntil = performance.now() + 1500;
        }
        view.visible = true;
      }
      // la roba dietro pesa: chi guida la sente (vehicles/car/kinds.ts). Nel colpo no: l'auto rubata è quella di sempre
      if (mySeat === 0) {
        const kind = carKind(net.lobby.gang);
        car.cargo = net.world.heist
          ? 0
          : Object.values(net.world.items).filter((s) => s.at === 'trunk').length /
            (TRUNK[kind] + (kind === 'furgone' ? TRUNK_SHELVES : 0));
      }
      car.controls = free() && mySeat === 0;
      view.seated = player.riding;
      car.armed = view.visible;
      car.cabin = free() && mySeat >= 0 && player.riding;
    },
    /** il motore si sente; il clacson e le botte svegliano il palazzo */
    noises(dt: number) {
      const mySeat = car.seatOf(net.selfId);
      if (player.riding && !isDay) {
        // il motore si sente: le marmitte rifatte di più (carParts)
        if (mySeat === 0 && car.lampsOn) headlightsOnVillas(dt);
        if (mySeat === 0)
          makeNoise(
            dt * (0.15 + Math.min(1, Math.abs(car.speed) / 20) * 0.5) * car.stats.noise,
            'macchina',
          );
        // il due tempi del motorino ronza forte, e il clacson sveglia come quello della macchina
        // la moto col sidecar: un vecchio motore senza marmitta, si sente da lontano
        if (st.ride.sidecar && st.ride.which?.mine)
          makeNoise(
            dt *
              (0.6 + Math.min(1, Math.abs(st.ride.which.speed) / 15) * 0.9) *
              (st.ride.which === sidecar || st.ride.which === moto.ride ? 1 : 0.4),
            st.ride.which === barca ? 'barca' : 'motorino',
          );
        if (st.ride.moped)
          makeNoise(dt * (0.25 + Math.min(1, Math.abs(moped.speed) / 20) * 0.5), 'motorino');
      }
      if (moped.honks !== seenMopedHonks) {
        seenMopedHonks = moped.honks;
        if (!isDay) makeNoise(4, 'clacson');
      }
      if (car.honks !== seenHonks) {
        seenHonks = car.honks;
        if (!isDay) makeNoise(3, 'clacson');
      }
      if (car.crashes !== seenCrashes) {
        seenCrashes = car.crashes;
        d.glitch(0.25);
        if (!isDay) makeNoise(2, 'incidente');
      }
    },
  };
}
export type Rides = ReturnType<typeof createRides>;
