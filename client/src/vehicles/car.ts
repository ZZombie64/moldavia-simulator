import * as THREE from 'three';
import {
  type CarParts,
  type CarState,
  type ClientMessage,
  NO_PARTS,
  type PlayerState,
  carStats,
} from '@game/shared';
import { sfx } from '../audio/sfx';
import type { Physics } from '../world/physics';
import { createCabin } from './car/cabin';
import { createChassis } from './car/chassis';
import { DECK, EYE, GEAR_NAMES, HALF, IDLE, SEATS } from './car/data';
import { createDriving } from './car/driving';
import { createLooks } from './car/looks';
import { createCarSound } from './car/sound';

// La macchina della banda: una berlina squadrata di fine anni 70, scassata, col materasso sul tetto.
// Fisica: un corpo di Rapier su quattro ruote nostre (car/wheels.ts: molle, tamponi, gomme), trazione dietro, davanti
// sull'auto della fuga; motore con la sua curva di coppia, cambio manuale a 4 marce con la frizione che fa da sola, barre
// antirollio, aria e rotolamento (car/driving.ts).
// Guida pesante, da berlinone: molle morbide e lunghe, baricentro alto (si piega in curva e si siede
// in frenata), sterzo lento, gomme che mollano piano invece di attaccarsi.
// La simula solo il client di chi guida; per gli altri è un corpo cinematico che segue gli snapshot,
// così ci si sbatte contro lo stesso. Sistema della macchina: x avanti, y su, z a destra.

/** quella rubata per il colpo in banca: sempre di serie, col suo rosso (i numeri: shared/src/carParts.ts) */
const HEIST_CAR: CarParts = { ...NO_PARTS, car: 'fuga' };

export type GangCar = ReturnType<typeof createGangCar>;

export function createGangCar(scene: THREE.Scene, phys: Physics) {
  const chassis = createChassis(phys);
  const {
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
    mass,
    inertia,
    mySeat,
    target,
    redline,
  } = chassis;
  const looks = createLooks(scene, chassis);
  const {
    light,
    dash,
    lamps,
    paintBody,
    showMattress,
    changeCar,
    showLooks,
    smoking,
    seatPeople,
    armPeople,
    muzzleOf,
    root,
    moveWheels,
    moveControls,
    moveHands,
    toMouth,
    moveLids,
    shine,
    ground,
    anchors,
    renderMirrors,
  } = looks;
  const wheel = createDriving(phys, chassis);
  const { setDriving, moveRide, drive, followSnapshot, sendState } = wheel;
  const cabin = createCabin(chassis, looks);
  const { serverNow, windows, moveWindows, fillSmoke, playMusic, tape, tapeFile } = cabin;
  const noise = createCarSound(chassis);
  const { engine, struck, sound, feelCrash } = noise;

  // ---- pezzi montati: numeri per la fisica e come si vedono (ruote e molle stanno fuori dalla carrozzeria)
  let ownParts: CarParts = NO_PARTS;
  let ownPaint = 0;
  /** si gioca il colpo in banca: c'è l'auto rubata */
  let heistOn = false;
  /** con le lamiere di Ponchutov */
  let platesOn = false;
  let previewing = false;

  makeBody(false, { x: hx, y: hy, z: hz }, { x: rx, y: ry, z: rz, w: rw });

  /** nel colpo in banca conta il ruolo del colpo, non quello di sempre */
  let heistAce: boolean | null = null;
  /** si è sull'auto di riserva: la berlina scassata, di serie */
  let spareOn = false;

  const seatPos = new THREE.Vector3();
  const eyePos = new THREE.Vector3();

  return {
    get collider() {
      return st.collider;
    },
    light,
    dash,
    /** i fari sono accesi (di notte, con qualcuno al volante, non spenti con L) */
    get lampsOn() {
      return lamps.visible;
    },
    /** chi guida ha spento i fari */
    get dark() {
      return st.dark;
    },
    get seats() {
      return st.seats;
    },
    get driving() {
      return st.driving;
    },
    get position() {
      return pos();
    },
    get quaternion() {
      return quat();
    },
    get yaw() {
      return yawOf(quat());
    },
    /** le botte prese dall'ultima volta che si è chiesto */
    takeHits() {
      const h = st.hits;
      st.hits = [];
      return h;
    },
    /** quanto strisciano le gomme (freno a mano, sbandata): per chi guida e per chi guarda */
    get skidding() {
      return st.skidding;
    },
    /** gomme a terra, nella fuga */
    get flat() {
      return st.flat;
    },
    /** velocità in avanti (m/s, negativa in retromarcia) */
    get speed() {
      return speedNow();
    },
    /** il clacson è premuto adesso (di chi guida, anche per gli altri) */
    get honking() {
      return st.driving ? keys.has('KeyH') : far.horn;
    },
    /**
     * qualcosa di `mass` kg preso in pieno e lanciato a `push` (m/s): la macchina ne sente il colpo
     * (solo chi guida la simula)
     */
    bump(push: THREE.Vector3, mass: number) {
      if (!st.driving) return;
      const k = -mass * 0.8;
      st.body.applyImpulse({ x: push.x * k, y: 0, z: push.z * k }, true);
      st.body.applyTorqueImpulse({ x: 0, y: (Math.random() - 0.5) * mass * 4, z: 0 }, true);
    },
    /** la vernice dell'auto che si usa (nel colpo quella rubata resta del suo rosso) */
    setPaint(paint: number) {
      ownPaint = paint;
      paintBody(heistOn ? 0 : paint);
    },
    /** adesso è l'auto della fuga (rubata per il colpo, o comprata): si alza e si abbassa */
    get fuga() {
      return !!shell.getaway;
    },
    /** l'altezza scelta: -1 bassa, 0 normale, 1 alta */
    get ride() {
      return st.ride;
    },
    /** il materasso sul tetto: si vede, e ci si sale sopra */
    setMattress(on: boolean) {
      if (on === st.mattress) return;
      st.mattress = on;
      showMattress(on);
      st.roofCollider.setTranslationWrtParent({ x: -0.38, y: roofY(), z: 0 });
    },
    /** nel colpo in banca si guida l'auto della fuga rubata, anche se la banda usa la berlina */
    setGetaway(on: boolean, driver = false, plates = false) {
      heistAce = on ? driver : null;
      platesOn = on && plates;
      if (!on) {
        st.pull = 1;
        st.flat = spareOn = false;
      }
      if (on === heistOn) return;
      heistOn = on;
      this.setParts(ownParts);
    },
    /** la fuga dalla banca: com'è ridotta (k: quanto tira, 0–1), gomme forate, e se è quella di riserva */
    setDamage(k: number, tyres: boolean, spare: boolean) {
      if (!heistOn) return;
      st.pull = k;
      if (st.flat !== tyres) {
        st.flat = tyres;
        for (const w of st.wheels.list) w.radius = tyre();
      }
      if (spare === spareOn) return;
      spareOn = spare;
      this.setParts(ownParts);
    },
    /** i pezzi della banda: si vedono (se non c'è un'anteprima), si sentono, e cambiano come va */
    setParts(parts: CarParts) {
      ownParts = parts;
      changeCar(heistOn ? !spareOn : parts.car === 'fuga');
      paintBody(heistOn ? 0 : ownPaint);
      shell.setPlates(platesOn && !spareOn);
      st.stats = carStats(heistOn ? (spareOn ? NO_PARTS : HEIST_CAR) : parts);
      if (!previewing) showLooks(st.stats.looks);
      engine.voice(st.stats.looks.marmitta, st.stats.looks.motore);
      springs();
      hangWheels();
      if (st.driving) {
        st.collider.setMassProperties(mass(), com(), inertia(), { x: 0, y: 0, z: 0, w: 1 });
      }
    },
    /** anteprima in officina, solo per chi guarda: questi pezzi montati (null: torna com'è) */
    preview(parts: CarParts | null) {
      previewing = !!parts;
      const looks = parts ? carStats(parts).looks : st.stats.looks;
      showLooks(looks);
      engine.voice(looks.marmitta, looks.motore);
    },
    /** una sgasata da fermi (in officina, per sentire la marmitta) */
    rev() {
      st.revUntil = performance.now() + 1100;
    },
    get stats() {
      return st.stats;
    },
    /** tira il furgone: va più piano */
    get towing() {
      return st.towing;
    },
    set towing(on: boolean) {
      st.towing = on;
    },
    /** il cofano aperto (in officina) */
    set hoodOpen(on: boolean) {
      st.hoodOpen = on;
    },
    get hoodAngle() {
      return st.hoodAngle;
    },
    set raised(m: number) {
      st.raised = m;
    },
    get raised() {
      return st.raised;
    },
    /** quante volte si è suonato il clacson / sbattuto (per il rumore della notte) */
    get honks() {
      return st.honks;
    },
    get crashes() {
      return st.crashes;
    },
    attach(id: string, sender: (m: ClientMessage) => void) {
      st.selfId = id;
      st.send = sender;
    },
    /** i comandi (WASD, spazio, H, R) arrivano alla macchina solo se guido io e il gioco è attivo */
    set controls(on: boolean) {
      st.controls = on && st.driving;
      if (!st.controls) keys.clear();
    },
    seatOf(id: string) {
      return st.seats.indexOf(id);
    },
    /** primo posto libero (prima la guida) */
    freeSeat() {
      return st.seats.findIndex((s) => !s);
    },
    /** dove sta il cuscino del posto i e dove gli occhi, nel mondo */
    seatWorld(i: number) {
      const rot = quat();
      const p = pos();
      seatPos.copy(SEATS[i]!).applyQuaternion(rot).add(p);
      eyePos
        .copy(SEATS[i]!)
        .setY(SEATS[i]!.y + EYE)
        .applyQuaternion(rot)
        .add(p);
      return { seat: seatPos, eye: eyePos };
    },
    /** punto dove scendere dal posto i: dalla sua parte, o dall'altra, o dietro, o sul tetto */
    exitSpot(i: number, blocked: (from: THREE.Vector3, to: THREE.Vector3) => boolean) {
      const rot = quat();
      const p = pos();
      const s = SEATS[i]!;
      const side = Math.sign(s.z) || -1;
      const tries = [
        new THREE.Vector3(s.x, 0, side * 1.7),
        new THREE.Vector3(s.x, 0, -side * 1.7),
        new THREE.Vector3(-3.0, 0, 0),
        new THREE.Vector3(3.0, 0, 0),
      ];
      const from = new THREE.Vector3(s.x, 0.4, s.z).applyQuaternion(rot).add(p);
      for (const t of tries) {
        const to = t.clone().setY(0.4).applyQuaternion(rot).add(p);
        if (!blocked(from, to)) return to.setY(Math.max(0, to.y - 0.9));
      }
      return new THREE.Vector3(0, 1.4, 0).applyQuaternion(rot).add(p);
    },
    /** l'orologio del server (ms), quello su cui stanno a tempo le canzoni */
    serverNow,
    /** lo snapshot del server: posti e, se non guido io, dove sta */
    apply(state: CarState, players: PlayerState[], now = Date.now()) {
      const skew = now - Date.now();
      // si segue piano, così la musica non saltella coi ritardi della rete
      st.clockSkew =
        Math.abs(skew - st.clockSkew) > 400 ? skew : st.clockSkew + (skew - st.clockSkew) * 0.02;
      st.seats = state.seats;
      const me = mySeat();
      // il mio finestrino lo muovo io: dal server solo se non lo tocco da un po'
      state.windows?.forEach((w, i) => {
        if (i !== me || performance.now() - st.myWindowAt > 1500) windows[i] = w;
      });
      st.station = state.radio ?? 0;
      st.song = state.tape ? { ...state.tape, at: performance.now() } : null;
      st.trunkOpen = !!state.trunk;
      if (state.susp) state.susp.forEach((l, i) => (far.susp[i] = l));
      // l'altezza: la dice il server finché non guido io (chi si siede la trova com'era)
      if (!st.driving) st.ride = shell.getaway ? (state.ride ?? 0) : 0;
      st.ace =
        st.seats[0] === st.selfId &&
        (heistAce ?? players.find((x) => x.id === st.selfId)?.role === 'autista');
      st.seats.forEach((id, i) => (smoking[i] = !!id && !!players.find((x) => x.id === id)?.smoke));
      const meDriving = st.seats[0] === st.selfId && !!st.selfId;
      setDriving(meDriving, state);
      if (!meDriving) {
        // una botta degli altri si riconosce dalla velocità che crolla fra uno stato e l'altro
        const was = target.vel.clone();
        const gap = performance.now() - target.t;
        target.pos.set(...state.pos);
        target.rot.set(...state.rot);
        target.vel.set(...state.vel);
        target.t = performance.now();
        const lost = Math.hypot(was.x - target.vel.x, was.z - target.vel.z);
        if (gap < 260 && lost > 4 + gap * 0.012 && target.t - st.lastCrash > 400) {
          st.lastCrash = target.t;
          sfx.carCrash(state.pos, lost / 8);
          struck(target.pos, target.rot, was, target.vel);
        }
        far.throttle = state.throttle;
        far.hand = !!state.hand;
        far.dark = !!state.dark;
        far.steer = state.steer;
        if (state.gear !== undefined && state.gear !== far.gear) {
          far.gear = state.gear;
          far.shiftAt = performance.now();
          if (st.seats.includes(st.selfId)) sfx.gearShift();
        }
        if (state.rpm !== undefined) far.rpm = state.rpm;
        if (state.horn && !far.horn) sfx.honk(state.pos);
        far.horn = state.horn;
      }
      seatPeople(players);
      armPeople(players);
    },
    /** prima del passo di fisica: guida (se tocca a me) o segui gli snapshot */
    preStep(dt: number) {
      moveRide(dt);
      if (st.driving) drive(dt);
      else followSnapshot(dt);
    },
    /** dopo il passo di fisica: ruote, luci, suono, invio dello stato */
    update(dt: number, daylight: number) {
      root.position.copy(pos());
      root.quaternion.copy(quat());
      moveWheels(dt);
      moveControls(dt);
      moveWindows(dt);
      moveHands(dt);
      moveLids(dt);
      fillSmoke(dt);
      playMusic();
      shine(daylight);
      sound(dt);
      if (!st.driving) return;
      feelCrash();
      sendState();
    },
    /** la videocamera è fuori (visuale V): il mio pupazzo si vede al suo posto (dal prossimo snapshot) */
    set showSelf(on: boolean) {
      st.showSelf = on;
    },
    /** le mani tengono un'arma fuori dal finestrino: le braccia del mio corpo seduto lasciano il posto a quelle */
    set armed(on: boolean) {
      st.armed = on;
    },
    /** la banda ha i mirini montati: si vedono anche in mano a chi è seduto */
    set optics(on: boolean) {
      st.optics = on;
    },
    /** la bocca dell'arma di chi spara dal suo posto (null se non ce l'ha in mano) */
    muzzle: muzzleOf,
    /** la mia mano alla bocca: la sigaretta, o un boccone */
    toMouth() {
      toMouth(mySeat());
    },
    /** sono seduto e il gioco è attivo: manovella e radio rispondono */
    set cabin(on: boolean) {
      st.seated = on && mySeat() >= 0;
      if (!st.seated) st.cranking = 0;
    },
    /** mette una canzone da YouTube (dai posti davanti) */
    playTape(id: string) {
      st.send({ t: 'carCtl', tape: id });
      if (tape.blocked) tape.openOutside(id, 0);
    },
    tapeDebug: () => (st.song?.file ? tapeFile.debug() : tape.debug()),
    get radio() {
      return st.station;
    },
    get windows() {
      return windows;
    },
    /** 0..1: quanto è pieno di fumo l'abitacolo */
    get smoke() {
      return st.smoke;
    },
    /** il cambio fa da solo (al volante c'è l'Autista, e sono io) */
    get auto() {
      return st.ace;
    },
    /** giri del motore, 0..1 fino alla zona rossa */
    get revs() {
      return Math.max(
        0,
        Math.min(1, ((st.driving ? st.rpm : far.rpm) - IDLE) / (redline() - IDLE)),
      );
    },
    /** dove sta la bocca di chi fuma nel posto i (nel mondo) */
    mouth(i: number) {
      return this.seatWorld(i)
        .eye.clone()
        .add(new THREE.Vector3(0.3, -0.12, 0).applyQuaternion(quat()));
    },
    // ---- baule
    get trunkOpen() {
      return st.trunkOpen;
    },
    get lidAngle() {
      return st.lidAngle;
    },
    /** il modello con l'origine a terra: la roba nel baule ci sta attaccata */
    get ground() {
      return ground;
    },
    /** dove si guarda per aprire o chiudere il baule (nel mondo) */
    trunkPoint() {
      root.updateMatrixWorld();
      return anchors['baule']!.clone().setX(-1.75).setY(0.92).applyMatrix4(ground.matrixWorld);
    },
    /** un punto del mondo nel sistema del modello (origine a terra, x avanti) */
    toLocal(p: THREE.Vector3, q?: THREE.Quaternion) {
      root.updateMatrixWorld();
      const inv = ground.matrixWorld.clone().invert();
      const lp = p.clone().applyMatrix4(inv);
      const lq = q
        ? ground.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)
        : undefined;
      return { pos: lp, rot: lq };
    },
    /** dentro il vano del baule? (punto del mondo) */
    inTrunk(p: THREE.Vector3) {
      const l = this.toLocal(p).pos;
      return (
        l.x > -HALF.x - 0.1 && l.x < DECK + 0.1 && l.y > 0.2 && l.y < 1.3 && Math.abs(l.z) < HALF.z
      );
    },
    /** gli specchietti: uno per fotogramma, solo se ci sei dentro */
    renderMirrors,
    /** prima di scendere: l'ultima posizione a tutti */
    flush() {
      if (st.driving) {
        st.throttle = 0;
        sendState(true);
      }
    },
    /** marcia e giri (per il cruscotto e i test) */
    get gear() {
      return st.driving ? st.gear : far.gear;
    },
    /** R, N, 1–4 */
    get gearName() {
      return GEAR_NAMES[st.driving ? st.gear : far.gear] ?? 'N';
    },
    get rpm() {
      return st.driving ? st.rpm : far.rpm;
    },
    /** debug e test */
    debug: {
      get wheels() {
        return st.wheels;
      },
      get body() {
        return st.body;
      },
      keys,
    },
  };
}
