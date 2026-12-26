import * as THREE from 'three';
import { CAR_SEATS, type PartSlot, type PlayerState } from '@game/shared';
import { assetMesh } from '../../assets';
import { DIAL, SEDAN_PARTS, STEERING } from '../../assets/catalog/veicoli/veicoli';
import { DriverHands, spotOn } from '../../characters/driverHands';
import { handGun } from '../../characters/handGun';
import { makePuppetRig } from '../../characters/puppet';
import { sitOn } from '../../characters/sit';
import { clayMaterial } from '../../render/clay';
import type { PointLight } from '../../render/lights';
import type { Chassis } from './chassis';
import {
  BODY_Y,
  FUGA,
  GEAR_NAMES,
  HOOD_OPEN,
  HUB_Y,
  LEVER,
  LID_OPEN,
  RIDE,
  SEATS,
  WHEELS,
} from './data';
import { piece } from './shell';

/** poco sopra il filo dei finestrini, da terra (m): di qui passa la mano con l'arma */
const SILL = 1.1;

/** Come si vede: scocca, ruote e bracci, volante, leve, lancette, baule e cofano, fari, specchietti, chi è seduto. */
export function createLooks(scene: THREE.Scene, chassis: Chassis) {
  const {
    shell,
    st,
    roofY,
    speedNow,
    far,
    wheelY,
    wheelX,
    wheelZ,
    FLAT,
    radius,
    gearNow,
    rpmShown,
    pos,
    quat,
  } = chassis;

  const root = new THREE.Group();

  const {
    g: bodyObj,
    setPaint: paintBody,
    setMattress: showMattress,
    setLooks: bodyLooks,
    hood,
    lids,
    ground,
    anchors,
    lamps,
    stops,
    glass,
    cranks,
    radioLight,
    lever,
    handbrake,
    pedals,
    tach,
    speedo,
    gearSigns,
  } = shell;

  root.add(bodyObj);

  const wheelObjs = WHEELS.map((w) => {
    const holder = new THREE.Group();
    const spin = piece('ruota', 'serie').group;
    holder.add(spin);
    holder.position.set(w.x, HUB_Y, w.z);
    root.add(holder);
    // sospensione indipendente che si vede: molla-ammortizzatore fra il mozzo e la scocca, due
    // bracci triangolati (sotto e sopra) dal telaio al montante della ruota
    const spring = piece('molla', 'serie').group;
    root.add(spring);
    const side = Math.sign(w.z);
    const arm = piece('braccetto').group;
    // davanti partono dalla parete del vano ruota; dietro il braccio passa sotto il pianale e la molla
    // sta dietro la ruota, perché di fianco c'è il divano
    arm.position.set(w.x, w.front ? HUB_Y - 0.06 : HUB_Y - 0.13, side * 0.29);
    root.add(arm);
    const upper = piece('braccetto').group;
    upper.position.set(w.x, HUB_Y + 0.17, side * 0.29);
    upper.visible = w.front;
    root.add(upper);
    return { holder, spin, spring, arm, upper, side };
  });

  // volante: gira con lo sterzo
  const wheelRing = piece('volante').group;
  /** l'auto della fuga ha il suo, a una razza: gira insieme, si vede uno solo dei due */
  const ownRing = [...wheelRing.children];
  let fugaRing: THREE.Group | null = null;
  const steerHolder = new THREE.Group();
  steerHolder.position.set(STEERING.x, STEERING.y - BODY_Y, SEATS[0]!.z);
  steerHolder.rotation.z = STEERING.tilt;
  steerHolder.add(wheelRing);
  root.add(steerHolder);
  // l'ombra segue il mezzo a ogni fotogramma (render/shadows.ts)
  root.userData.vehicle = true;
  scene.add(root);
  const shown: Partial<Record<PartSlot, string>> = { ruote: 'serie', ammortizzatori: 'serie' };

  function showLooks(looks: Record<PartSlot, string>) {
    bodyLooks(looks);
    const rim = looks.ruote || 'serie';
    const wheel = shell.getaway ? `fuga-${rim}` : rim;
    if (shown.ruote !== wheel) {
      shown.ruote = wheel;
      for (const o of wheelObjs) {
        const next = (
          shell.getaway
            ? piece('auto-fuga-ruota', rim === 'serie' ? undefined : rim)
            : piece('ruota', rim)
        ).group;
        next.rotation.copy(o.spin.rotation);
        o.holder.add(next);
        o.spin.removeFromParent();
        o.spin = next;
      }
    }
    const coil = looks.ammortizzatori || 'serie';
    if (shown.ammortizzatori !== coil) {
      shown.ammortizzatori = coil;
      for (const o of wheelObjs) {
        const next = piece('molla', coil).group;
        next.position.copy(o.spring.position);
        next.scale.copy(o.spring.scale);
        root.add(next);
        o.spring.removeFromParent();
        o.spring = next;
      }
    }
  }

  /** la berlina o l'auto della fuga: scocca, volante, specchietti, tetto */
  function changeCar(fuga: boolean) {
    if (fuga === !!shell.getaway) return;
    shell.setGetaway(fuga);
    st.ride = st.rideNow = 0;
    if (fuga && !fugaRing) wheelRing.add((fugaRing = piece('auto-fuga-volante').group));
    if (fugaRing) fugaRing.visible = fuga;
    for (const o of ownRing) o.visible = !fuga;
    for (const x of MIRRORS) {
      const at = anchors[x.anchor]!;
      const side = Math.sign(at.z);
      x.mesh.position.set(
        at.x - 0.004,
        at.y - (fuga && !side ? 0.03 : 0),
        at.z + (fuga ? side * FUGA.wide : 0),
      );
      shell.shown.add(x.mesh);
    }
    st.roofCollider.setTranslationWrtParent({ x: -0.38, y: roofY(), z: 0 });
  }

  const smoking: boolean[] = Array(CAR_SEATS).fill(false);
  /** leva: dove sta ora nello schema ad H (destra, avanti); i tre pedali */
  let leverS = 0;
  let leverF = 0;
  const pedalPos = [0, 0, 0];
  let handPos = 0;

  /** i fari: un cono solo, largo, che parte dal muso */
  const light: PointLight = {
    pos: new THREE.Vector3(),
    col: new THREE.Vector3(),
    range: 34,
    dir: new THREE.Vector3(1, 0, 0),
    cone: 0.78,
  };

  const seatPuppets: (THREE.Object3D | null)[] = Array(CAR_SEATS).fill(null);
  const seatHands: (DriverHands | null)[] = Array(CAR_SEATS).fill(null);
  type Rig = ReturnType<typeof makePuppetRig>;
  const seatRigs: (Rig | null)[] = Array(CAR_SEATS).fill(null);
  /** i compagni che sparano dal finestrino: l'arma sta nella destra e punta dove guardano */
  interface SeatGun {
    look: string;
    rig: Rig;
    group: THREE.Object3D;
    muzzle: THREE.Vector3;
    aim: THREE.Quaternion;
  }
  const seatGuns: (SeatGun | null)[] = Array(CAR_SEATS).fill(null);
  const gunTurn = new THREE.Quaternion();
  const gunLook = new THREE.Euler(0, 0, 0, 'YXZ');
  /** ruolo e vestiti di chi è seduto, per rifare il pupazzo solo quando cambia */
  const seatRoles: (string | undefined)[] = Array(CAR_SEATS).fill(undefined);

  const MIRRORS = [
    { anchor: 'specchio-c', w: 0.2, h: 0.06, fov: 24, out: 0 },
    { anchor: 'specchio-s', w: 0.12, h: 0.085, fov: 32, out: -0.25 },
    { anchor: 'specchio-d', w: 0.12, h: 0.085, fov: 32, out: 0.25 },
  ].map((m) => {
    const rt = new THREE.WebGLRenderTarget(
      m.anchor === 'specchio-c' ? 256 : 128,
      m.anchor === 'specchio-c' ? 80 : 96,
    );
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(m.w, m.h),
      clayMaterial({ mirror: rt.texture, amp: 0 }),
    );
    const a = anchors[m.anchor]!;
    // il vetro guarda verso chi siede (-x), appena davanti alla cornice
    mesh.position.set(a.x - 0.004, a.y, a.z);
    mesh.rotation.y = -Math.PI / 2;
    ground.add(mesh);
    const cam = new THREE.PerspectiveCamera(m.fov, m.w / m.h, 0.05, 120);
    return { ...m, rt, mesh, cam };
  });

  let mirrorTurn = 0;

  /** ruote, molle e bracci dove le ha messe la fisica (o lo snapshot) */
  function moveWheels(dt: number) {
    const speed = speedNow();
    const arm = new THREE.Vector3();
    WHEELS.forEach((w, i) => {
      const o = wheelObjs[i]!;
      const len = st.driving ? st.wheels.list[i]!.len : far.susp[i]!;
      // la ruota non sale mai oltre il cielo del suo vano
      const hubY = Math.min(HUB_Y + 0.12, wheelY() - len);
      const x = wheelX(w);
      const z = wheelZ(w);
      o.holder.position.set(x, hubY, z);
      o.arm.position.x = o.upper.position.x = x;
      // molla-ammortizzatore dal braccio di sotto all'attacco sulla scocca, inclinata verso dentro;
      // i due bracci dal telaio al montante della ruota (sotto e sopra il mozzo)
      if (w.front) {
        o.spring.position.set(x, hubY - 0.02, o.side * 0.37);
        o.spring.scale.set(0.9, Math.max(0.05, HUB_Y + 0.43 - hubY), 0.9);
      } else {
        // dietro: sopra il mozzo, stretta fra il fianco della gomma e il passaruota del divano
        o.spring.position.set(x, hubY - 0.05, o.side * 0.575);
        o.spring.scale.set(0.4, Math.max(0.05, HUB_Y + 0.43 - hubY), 0.4);
      }
      for (const [a, dy] of [
        [o.arm, w.front ? -0.06 : -0.12],
        [o.upper, 0.13],
      ] as const) {
        arm.set(0, hubY + dy - a.position.y, z - o.side * 0.1 - a.position.z);
        const l = arm.length();
        a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), arm.normalize());
        a.scale.set(1, 1, l);
      }
      // a terra: schiacciata e spanciata
      o.holder.scale.set(1, st.flat ? FLAT : 1, st.flat ? 1.22 : 1);
      // le ruote di sinistra sono girate: la coppa guarda fuori
      o.holder.rotation.y = (o.side < 0 ? Math.PI : 0) + (w.front ? st.steer : 0);
      if (st.driving) o.spin.rotation.z = -o.side * st.wheels.list[i]!.spin;
      else o.spin.rotation.z -= o.side * (speed / radius()) * dt;
    });
  }

  /** volante, leva, freno a mano, pedali, lancette */
  function moveControls(dt: number) {
    const speed = speedNow();
    // sterzo positivo = sinistra; attorno a x il verso positivo porta il bordo alto a destra
    wheelRing.rotation.x = -st.steer * 2.5;
    // leva del cambio: per cambiare piano passa dal centro (folle), come in uno schema ad H vero
    const g = gearNow();
    const [ts, tf] = LEVER[g] ?? [0, 0];
    const ls = dt * 9;
    if (Math.abs(leverS - ts) > 0.01) {
      if (Math.abs(leverF) > 0.02) leverF -= Math.sign(leverF) * Math.min(Math.abs(leverF), ls);
      else leverS += Math.sign(ts - leverS) * Math.min(Math.abs(ts - leverS), ls);
    } else {
      leverS = ts;
      leverF += Math.sign(tf - leverF) * Math.min(Math.abs(tf - leverF), ls);
    }
    lever.rotation.set(leverS * 0.22, 0, 0.08 - leverF * 0.3);
    // freno a mano: la leva fra i sedili si alza finché chi guida tiene SPAZIO (la vedono tutti)
    const handWant = (st.driving ? st.handPulled : !!st.seats[0] && far.hand) ? 1 : 0;
    handPos += (handWant - handPos) * Math.min(1, dt * 16);
    handbrake.rotation.z = handPos * 0.45;
    // pedali: frizione, freno, gas
    const shifting = performance.now() - far.shiftAt < 350;
    const pedalWant = st.driving
      ? [st.clutch, st.braking ? 1 : 0, st.gas]
      : [shifting ? 1 : 0, far.throttle < 0 ? 1 : 0, Math.max(0, far.throttle)];
    pedals.forEach((p, i) => {
      pedalPos[i]! += (pedalWant[i]! - pedalPos[i]!) * Math.min(1, dt * 14);
      p.rotation.z = pedalPos[i]! * 0.38;
    });
    // lancette: contagiri fino a 7000, tachimetro fino a 160 km/h (e tremano un po')
    const wob = Math.sin(performance.now() / 23) * 0.012 * Math.min(1, Math.abs(speed) / 10);
    tach.rotation.x = DIAL.from + Math.min(1, rpmShown() / DIAL.rpm) * DIAL.span + wob;
    speedo.rotation.x =
      DIAL.from + Math.min(1, (Math.abs(speed) * 3.6) / DIAL.kmh) * DIAL.span + wob;
    for (const s of gearSigns) s.obj.visible = !!st.seats[0] && s.name === (GEAR_NAMES[g] ?? 'N');
    if (shell.getaway) {
      // l'auto della fuga ha leva, pedali e strumenti suoi con gli stessi nomi: copiano questi
      const own = shell.getaway;
      for (const [name, o] of [
        [SEDAN_PARTS.lever, lever],
        [SEDAN_PARTS.handbrake, handbrake],
        [SEDAN_PARTS.tach, tach],
        [SEDAN_PARTS.speedo, speedo],
        ...SEDAN_PARTS.pedals.map((p, i) => [p, pedals[i]!] as const),
      ] as const)
        own[name]!.rotation.copy(o.rotation);
      for (const s of gearSigns) own[`marcia-${s.name}`]!.visible = s.obj.visible;
      // la leva dell'assetto e la freccia accesa nel quadro quando non è ad altezza normale
      const lift = own['leva-assetto']!.rotation;
      lift.z += (-st.ride * RIDE.lever - lift.z) * Math.min(1, dt * 9);
      own['assetto-su']!.visible = !!st.seats[0] && st.ride > 0;
      own['assetto-giu']!.visible = !!st.seats[0] && st.ride < 0;
    }
  }

  // ---- dove vanno le mani quando lasciano il volante: gli stessi punti sulle due auto
  const spots = (tags: Record<string, THREE.Object3D>) => ({
    lever: spotOn(tags[SEDAN_PARTS.lever]!, (b, c) => c.setY(b.max.y + 0.012)),
    handbrake: spotOn(
      tags[SEDAN_PARTS.handbrake]!,
      (b) => new THREE.Vector3(b.max.x - 0.05, b.max.y + 0.01, 0),
    ),
    radio: spotOn(tags['radio-luce']!, (_, c) => c.setX(c.x - 0.04)),
    cranks: [0, 1, 2, 3].map((i) =>
      // il pomello sta in cima al braccio, verso chi siede
      spotOn(
        tags[`manovella-${i}`]!,
        (b, c) => new THREE.Vector3(c.x, b.max.y - 0.013, i % 2 ? b.min.z - 0.01 : b.max.z + 0.01),
      ),
    ),
    ride: tags['leva-assetto'] && spotOn(tags['leva-assetto'], (b, c) => c.setY(b.max.y + 0.01)),
  });
  const own = spots(shell.sedan);
  let fuga: ReturnType<typeof spots> | null = null;
  const fixed = (x: number, y: number, z: number) => {
    const p = new THREE.Vector3();
    return () => p.set(x, y, z).applyMatrix4(ground.matrixWorld);
  };
  /** la leva dietro al volante (i fari) e il tampone del clacson */
  const stalk = fixed(STEERING.x + 0.03, STEERING.y - 0.02, -0.55);
  const pad = fixed(STEERING.x - 0.04, STEERING.y, -0.37);
  const was = { gear: 0, station: 0, dark: false, ride: 0, windows: [0, 0, 0, 0] };

  /** le mani di chi è seduto: seguono il volante, e vanno da sole su quello che si muove */
  /** la mano destra tesa verso dove guarda, dalla spalla; di lato passa sopra il filo del finestrino */
  const reachOut = (g: SeatGun) => () => {
    const at = g.rig.tags['braccio-d']!.getWorldPosition(new THREE.Vector3());
    at.add(new THREE.Vector3(0, -0.06, -0.44).applyQuaternion(g.aim));
    ground.worldToLocal(at);
    at.y = Math.max(at.y, SILL);
    return ground.localToWorld(at);
  };
  function moveHands(dt: number) {
    if (shell.getaway && !fuga) fuga = spots(shell.getaway);
    const to = (shell.getaway && fuga) || own;
    const [driver, mate] = seatHands;
    const gear = gearNow();
    const dark = st.driving ? st.dark : far.dark;
    if (gear !== was.gear) driver?.touch(1, 'cambio', to.lever, 0.28);
    if (st.driving ? st.handPulled : far.hand) driver?.touch(1, 'freno', to.handbrake, 0.12);
    if (dark !== was.dark) driver?.touch(0, 'fari', stalk, 0.15);
    if (st.ride !== was.ride && to.ride) driver?.touch(1, 'assetto', to.ride, 0.3);
    if (st.driving ? chassis.keys.has('KeyH') : far.horn) driver?.touch(1, 'clacson', pad, 0.12);
    if (st.station !== was.station) {
      // chi è stato: io lo so, se no si dà per buono chi sta accanto a chi guida (se sono io, chi guida)
      const by = st.tuner >= 0 ? st.tuner : mate && chassis.mySeat() !== 1 ? 1 : 0;
      seatHands[by]?.touch(by ? 0 : 1, 'radio', to.radio, 0.35);
      st.tuner = -1;
    }
    Object.assign(was, { gear, dark, ride: st.ride, station: st.station });
    seatHands.forEach((h, i) => {
      const turn = cranks[i]!.rotation.z;
      if (Math.abs(turn - was.windows[i]!) > 1e-3)
        h?.touch(i % 2 ? 1 : 0, 'manovella', to.cranks[i]!, 0.25);
      was.windows[i] = turn;
      const gun = seatGuns[i];
      if (gun) h?.touch(1, 'arma', reachOut(gun), 0.1);
      h?.update(dt);
      if (!gun) return;
      const forearm = gun.group.parent!;
      forearm.updateWorldMatrix(true, false);
      gun.group.quaternion.copy(forearm.getWorldQuaternion(gunTurn).invert()).multiply(gun.aim);
    });
    const me = chassis.mySeat();
    // con l'arma le braccia sono quelle che la tengono (viewmodel): del corpo seduto restano busto e gambe
    for (const side of ['s', 'd'])
      seatRigs[me]?.tags[`braccio-${side}`]!.scale.setScalar(st.armed && !st.showSelf ? 0.001 : 1);
  }
  /** la mano alla bocca: la sigaretta, o un boccone */
  const toMouth = (i: number) => seatHands[i]?.toMouth(1, i === chassis.mySeat() && !st.showSelf);

  /** baule e cofano sulle loro cerniere */
  function moveLids(dt: number) {
    // baule: il coperchio si alza sulla cerniera; aperto, il vano non ha più il tetto
    const lt = st.trunkOpen ? LID_OPEN : 0;
    st.lidAngle += Math.sign(lt - st.lidAngle) * Math.min(Math.abs(lt - st.lidAngle), dt * 2.5);
    for (const l of lids) l.rotation.z = -st.lidAngle;
    const shelf = shell.getaway?.ripiano;
    if (shelf) shelf.rotation.z = -st.lidAngle * 0.95;
    // cofano: si alza sulla cerniera davanti al parabrezza
    const ht = st.hoodOpen ? HOOD_OPEN : 0;
    st.hoodAngle += Math.sign(ht - st.hoodAngle) * Math.min(Math.abs(ht - st.hoodAngle), dt * 1.8);
    for (const h of hood) h.rotation.z = st.hoodAngle;
    st.lidCollider.setEnabled(st.lidAngle < 0.3);
  }

  /** fari, stop, lampadine del cruscotto */
  function shine(daylight: number) {
    const p = pos();
    const r = quat();
    const night = daylight < 0.55;
    lamps.visible = night && !!st.seats[0] && !(st.driving ? st.dark : far.dark);
    stops.visible = !!st.seats[0] && (st.driving ? st.braking : far.throttle < 0);
    const fuga = shell.getaway;
    if (fuga) {
      fuga.fari!.visible = lamps.visible;
      fuga.stop!.visible = stops.visible;
    }
    if (lamps.visible) {
      light.pos.set(1.7, 0.15, 0).applyQuaternion(r).add(p);
      light.dir!.set(1, -0.1, 0).normalize().applyQuaternion(r);
      light.col.set(3.0, 2.65, 1.85);
      dash.pos.set(0.42, 0.42, 0).applyQuaternion(r).add(p);
      dash.col.set(0.5, 0.48, 0.26);
    } else {
      light.col.set(0, 0, 0);
      dash.col.set(0, 0, 0);
    }
  }

  /** chi è seduto. Io mi vedo senza testa (è la videocamera); con la visuale da fuori intero */
  function seatPeople(players: PlayerState[]) {
    for (let i = 0; i < CAR_SEATS; i++) {
      const id = st.seats[i];
      const p = id ? players.find((x) => x.id === id) : undefined;
      const whole = id !== st.selfId || st.showSelf;
      const role = p ? p.role : undefined;
      const look = p
        ? `${p.role}:${JSON.stringify(p.outfit ?? null)}:${whole && !!p.smoke}:${!!shell.getaway}:${whole}`
        : undefined;
      if (seatRoles[i] === look) continue;
      if (seatPuppets[i]) root.remove(seatPuppets[i]!);
      seatPuppets[i] = seatHands[i] = null;
      seatRigs[i] = null;
      seatRoles[i] = look;
      if (!p) continue;
      const rig = makePuppetRig(role ?? null, whole, p.outfit);
      const { group: pup, tags, mouth } = rig;
      const seated = sitOn(rig, shell.getaway ? 'fuga' : 'berlina', i);
      seatHands[i] = new DriverHands(seated, ground, i ? null : wheelRing);
      seatRigs[i] = rig;
      pup.position.y -= BODY_Y;
      if (whole && p.smoke) {
        toMouth(i);
        const cig = assetMesh('sigaretta', { fine: true }).group;
        cig.position.copy(mouth);
        cig.rotation.set(0.1, -0.5, 0);
        cig.scale.setScalar(1.7);
        tags['testa']!.add(cig);
      }
      root.add(pup);
      seatPuppets[i] = pup;
    }
  }

  /** l'arma in mano a chi è seduto, e dove la punta (la mia la disegna characters/viewmodel.ts) */
  function armPeople(players: PlayerState[]) {
    for (let i = 1; i < CAR_SEATS; i++) {
      const id = st.seats[i];
      const p = id && id !== st.selfId ? players.find((x) => x.id === id) : undefined;
      const rig = seatRigs[i];
      const want = p?.weapon && rig ? `${p.weapon}:${st.optics}` : null;
      const now = seatGuns[i];
      if (now && (now.look !== want || now.rig !== rig)) {
        now.group.removeFromParent();
        seatGuns[i] = null;
      }
      if (!want || !p?.weapon || !rig) continue;
      if (!seatGuns[i]) {
        const { group, muzzle } = handGun(p.weapon, st.optics);
        const forearm = rig.tags['avambraccio-d']!;
        group.position.copy(rig.palm).sub(forearm.position);
        forearm.add(group);
        seatGuns[i] = { look: want, rig, group, muzzle, aim: new THREE.Quaternion() };
      }
      seatGuns[i]!.aim.setFromEuler(gunLook.set(p.pitch ?? 0, p.yaw, 0));
    }
  }
  /** la bocca dell'arma di chi spara dal suo posto, nel mondo */
  function muzzleOf(id: string) {
    const g = seatGuns[st.seats.indexOf(id)];
    if (!g) return null;
    g.group.updateWorldMatrix(true, false);
    return g.group.localToWorld(g.muzzle.clone());
  }

  /** gli specchietti: uno per fotogramma, solo se ci sei dentro */
  function renderMirrors(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
    if (!st.seats.includes(st.selfId) || !st.selfId) return;
    const m = MIRRORS[mirrorTurn++ % MIRRORS.length]!;
    root.updateMatrixWorld();
    const at = m.mesh.getWorldPosition(new THREE.Vector3());
    const back = new THREE.Vector3(-1, 0, m.out).normalize().applyQuaternion(quat());
    m.cam.position.copy(at);
    m.cam.lookAt(at.clone().add(back));
    for (const x of MIRRORS) x.mesh.visible = false;
    // nello specchio non ci si vede senza testa
    const self = st.showSelf ? null : seatPuppets[st.seats.indexOf(st.selfId)];
    const seen = self?.visible;
    if (self) self.visible = false;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(m.rt);
    renderer.render(scene, m.cam);
    renderer.setRenderTarget(prev);
    if (self) self.visible = !!seen;
    for (const x of MIRRORS) x.mesh.visible = true;
  }

  /** le lampadine del cruscotto: rischiarano appena l'abitacolo, a fari accesi */
  const dash: PointLight = {
    pos: new THREE.Vector3(),
    col: new THREE.Vector3(),
    range: 1.7,
    loose: true,
  };

  return {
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
    glass,
    cranks,
    radioLight,
  };
}

export type Looks = ReturnType<typeof createLooks>;
