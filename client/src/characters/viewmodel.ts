import * as THREE from 'three';
import type { GroceryId, ItemKind, Outfit, Role, Weapon } from '@game/shared';
import { ITEMS, wrapAngle } from '@game/shared';
import { makeItemModel } from '../items/itemModels';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import { makeArm, makePuppetRig } from './puppet';
import {
  ACTS,
  HOLD,
  LOW,
  actPose,
  mirror,
  mix,
  workPose,
  type Act,
  type Pose,
  type Work,
} from './gestures';
import { BRAKE, aimReticle, foldSights, lensHeight, mountMuzzle, mountOptic } from './optics';
import { RELOAD9, reloadPose } from './reload9';
import { salameInFist, startSnack, type Snacking } from './snack';
import { createWobble, spring, type Spring } from './wobble';

const STEP = 1 / 12;
/** le 9mm del colpo in banca vanno più svelte: le molle del rinculo e la mira si leggono meglio */
const QUICK = 1 / 48;
/** le mani che si alzano e fanno un gesto */
const BRISK = 1 / 24;
/** quanto ci mette l'arma a salire quando la si tira fuori (s) */
const DRAW = 0.32;
/** l'altezza delle tacche di mira nei modelli (blender/banca/armi.py) */
const SIGHT = { pistola9: 0.0912, mitra9: 0.121 };
const lerp = THREE.MathUtils.lerp;
/** 0 prima di a, 1 dopo b, dolce in mezzo */
const ease = THREE.MathUtils.smoothstep;

/**
 * Ciò che vedi di te in prima persona: il corpo quando guardi in basso, e le mani davanti alla videocamera solo quando
 * fanno qualcosa (arma, roba pesante, E tenuto premuto, un gesto). Un paio solo: la mano che si alza toglie dal corpo il
 * braccio di quel lato. Anche loro si muovono a passo uno.
 */
export function createViewmodel(
  scene: THREE.Scene,
  camera: THREE.Camera,
  role: Role | null,
  outfit?: Outfit,
) {
  const hands = new THREE.Group();
  const arm = (side: 1 | -1) => {
    const g = makeArm(side, role, outfit);
    g.position.set(side * 0.27, -0.27, -0.5);
    g.rotation.set(0.15, side * 0.12, 0);
    return g;
  };
  let right = arm(1);
  let left = arm(-1);
  hands.add(right, left);
  camera.add(hands);
  scene.add(camera);

  let rig = makePuppetRig(role, false, outfit);
  let body = rig.group;
  let seated = false;
  let steps = createWobble(rig.tags, 0);
  scene.add(body);
  /** le armi dell'Armato, nella destra; kick = rinculo che si smorza */
  const gun = new THREE.Group();
  const guns = {
    pistola: assetMesh('pistola', { fine: true }),
    fucile: assetMesh('doppietta', { fine: true }),
    piombini: assetMesh('pistola-piombini', { fine: true }),
    pistola9: assetMesh('pistola9', { fine: true }),
    mitra9: assetMesh('mitraglietta9', { fine: true }),
  };
  // il silenziatore del tornitore: avvitato alla bocca della 9mm
  const can = mountMuzzle(guns.pistola9, 'silenziatore9');
  can.group.visible = false;
  // i mirini del tornitore, e il freno di bocca che ci sta insieme: si accendono se la banda li ha montati
  const optics = {
    pistola9: mountOptic(guns.pistola9, 'pistola9'),
    mitra9: mountOptic(guns.mitra9, 'mitra9'),
  };
  const brakes = {
    pistola9: mountMuzzle(guns.pistola9, BRAKE.pistola9),
    mitra9: mountMuzzle(guns.mitra9, BRAKE.mitra9),
  };
  for (const o of [...Object.values(optics), ...Object.values(brakes)]) o.group.visible = false;
  let optic = false;
  const LENS = {
    pistola9: lensHeight('pistola9', optics.pistola9),
    mitra9: lensHeight('mitra9', optics.mitra9),
  };
  const slides = [guns.pistola9.tags['carrello'], guns.mitra9.tags['otturatore']];
  const clips = [guns.pistola9.tags['caricatore'], guns.mitra9.tags['caricatore']];
  /** dove stanno da fermi: ogni pezzo ha il suo perno */
  const slideZ = slides.map((s) => s?.position.z ?? 0);
  const clipAt = clips.map((c) => c?.position.clone() ?? new THREE.Vector3());
  for (const g of Object.values(guns)) {
    g.group.visible = false;
    gun.add(g.group);
  }
  // la rivoltella: il tamburo gira di un quinto a ogni colpo
  const drum = guns.pistola.tags['tamburo']!;
  const hammer = guns.pistola.tags['cane']!;
  const trigger = guns.pistola.tags['grilletto']!;
  const tubes = guns.fucile.tags['canne']!;
  gun.position.set(0, 0.01, -0.04);
  gun.scale.setScalar(1.6);
  let weapon: Weapon | null = null;
  right.add(gun);
  let kick = 0;
  /** appena sparato: questo passo si vede il rinculo pieno */
  let fresh = false;
  /** quante volte è girato il tamburo */
  let turns = 0;
  /** ricarica della doppietta: quanto manca e quanto dura (s) */
  let reload = 0;
  let reloadFor = 1;
  let low = 0;
  let tuck = 0;
  const retreat = new THREE.Vector3();
  const point = (name: string) => {
    if (!weapon || !hands.visible) return null;
    const g = guns[weapon];
    g.group.updateWorldMatrix(true, false);
    let at = g.anchors[name]!;
    // la fiammata esce da quello che c'è avvitato in bocca
    if (name === 'bocca' && weapon === 'pistola9' && can.group.visible) at = can.tip;
    else if (name === 'bocca' && optic && (weapon === 'pistola9' || weapon === 'mitra9'))
      at = brakes[weapon].tip;
    return g.group.localToWorld(at.clone());
  };

  /** le 9mm: carrello indietro a caricatore vuoto, ricarica da vuoto, uscita dal fianco, corsa, giro della visuale */
  let empty = false;
  let dryLoad = false;
  let drawn = 1;
  let ran = 0;
  let lastYaw = 0;
  let lastPitch = 0;
  const lag = new THREE.Vector2();
  const hip = new THREE.Vector3();
  const sight = new THREE.Vector3();
  const spot = new THREE.Vector3();
  /** la mano sinistra mentre si ricarica, attaccata all'arma */
  const grip = new THREE.Quaternion();
  const bent = new THREE.Euler();
  /** molle del rinculo: indietro, in su, di lato, coricata; e la botta delle mani sull'arma (caricatore, carrello) */
  const back: Spring = { x: 0, v: 0 };
  const flip: Spring = { x: 0, v: 0 };
  const yawn: Spring = { x: 0, v: 0 };
  const roll: Spring = { x: 0, v: 0 };
  const tapped: Spring = { x: 0, v: 0 };
  /** a che punto è la ricarica già sentita dalle mani, e il passo che fa dondolare l'arma */
  let felt = 1;
  let stride = 0;
  let sway = 0;
  /** la 9mm s'impenna e torna giù con calma; la mitraglietta spinge indietro e trema */
  const FEEL = {
    pistola9: { back: 2.6, flip: 11, yaw: 1.4, roll: 2.6, k: 210, damp: 19 },
    mitra9: { back: 2.1, flip: 2.6, yaw: 1.5, roll: 2.2, k: 520, damp: 30 },
  };
  const poseNine = (
    w: 'pistola9' | 'mitra9',
    aim: number,
    swing: number,
    dt: number,
    shot: boolean,
  ) => {
    const feel = FEEL[w];
    if (shot) {
      const soft = 1 - aim * 0.45;
      back.v += feel.back * (1 - aim * 0.25);
      flip.v += feel.flip * soft;
      yawn.v += (Math.random() - 0.5) * 2 * feel.yaw * soft;
      roll.v += (Math.random() - 0.35) * 2 * feel.roll * soft;
    }
    const bz = spring(back, 0, dt, feel.k * 1.3, feel.damp * 1.2);
    const up = spring(flip, 0, dt, feel.k, feel.damp);
    const yw = spring(yawn, 0, dt, feel.k, feel.damp);
    const rl = spring(roll, 0, dt, feel.k, feel.damp);
    const tap = spring(tapped, 0, dt, 380, 20);
    const smg = w === 'mitra9';
    const p = reload > 0 ? 1 - reload / reloadFor : 1;
    const at = RELOAD9[w];
    const move = p < 1 ? reloadPose(w, p, dryLoad) : null;
    const busy = p < 1 ? ease(p, 0, 0.1) * (1 - ease(p, 0.9, 1)) : 0;
    // le mani si sentono: il caricatore che batte in fondo, il carrello tirato e lasciato
    if (p < 1) {
      if (felt < at.free && p >= at.free) tapped.v -= 0.6;
      if (felt < at.in && p >= at.in) tapped.v += 1.5;
      if (dryLoad && felt < at.drop && p >= at.drop) back.v -= 1.1;
    }
    felt = p;
    // camminando l'arma fa un otto, correndo di più; mirando quasi niente
    const roam = sway * (1 - aim * 0.88);
    const wx = Math.sin(stride) * 0.014 * roam;
    const wy = -Math.abs(Math.cos(stride)) * 0.016 * roam;
    hip.set(0.16, -0.22 + swing * 0.7, -0.48);
    // con la lente l'occhio sta più in alto, e l'arma più vicina
    const height = optic ? LENS[w] : SIGHT[w];
    const far = smg ? (optic ? -0.34 : -0.5) : optic ? -0.36 : -0.46;
    sight.set(0, -(0.01 + 1.6 * height) + swing * (optic ? 0.02 : 0.06), far);
    right.position.lerpVectors(hip, sight, aim);
    right.position.x += lag.x * (1 - aim * 0.8);
    right.position.x += wx;
    right.position.y += up * 0.09 + lag.y * (1 - aim * 0.8) + wy + tap * 0.35;
    right.position.z += bz;
    const flat = 1 - aim;
    right.rotation.set(
      0.15 * flat + up + tap * 0.9,
      0.12 * flat + yw + lag.x * 1.6 * flat,
      rl - lag.x * 1.2 - wx * 1.5,
    );
    if (move) {
      const [x, y, z, rx, ry, rz] = move.gun as number[];
      right.position.x += x!;
      right.position.y += y!;
      right.position.z += z!;
      right.rotation.x += rx!;
      right.rotation.y += ry!;
      right.rotation.z += rz!;
    }
    // di corsa l'arma si abbassa di traverso; appena tirata fuori sale dal fianco
    const low = Math.max(ran * (1 - aim) * (1 - busy), 0);
    right.position.x -= low * 0.04;
    right.position.y -= low * 0.07;
    right.rotation.x -= low * 0.35;
    right.rotation.y += low * 0.55;
    const rise = (1 - ease(drawn, 0, 1)) ** 1.5;
    right.position.y -= rise * 0.34;
    right.rotation.x -= rise * 1.1;
    right.rotation.z += rise * 0.5;
    // appena tirata fuori la mitraglietta si arma
    const rack = smg ? Math.sin(ease(drawn, 0.55, 1) * Math.PI) : 0;
    const clip = clips[smg ? 1 : 0];
    if (clip) {
      clip.visible = !move || move.shown;
      clip.position.copy(clipAt[smg ? 1 : 0]!);
      clip.rotation.set(move?.mag[3] ?? 0, 0, move?.mag[4] ?? 0);
      if (move) clip.position.add(hip.fromArray(move.mag));
    }
    // la sinistra: sotto l'impugnatura mirando (il mitra sempre con due mani), la videocamera altrimenti
    if (smg) spot.set(-0.035, -0.07, -0.25).add(right.position);
    else {
      spot.set(-0.045, -0.06, 0.015).add(right.position);
      spot.lerp(hip.set(-0.1, -0.44, -0.5), 1 - aim);
    }
    left.position.copy(spot);
    left.rotation.set(0.15, smg ? -0.05 : -0.12 - aim * 0.35, 0);
    if (move) {
      // la mano sta sull'arma (o sul caricatore che porta), qualunque cosa faccia la destra
      const [x, y, z, rx, ry, rz, k] = move.hand as number[];
      right.updateMatrix();
      gun.updateMatrix();
      hip.set(x!, y!, z!).applyMatrix4(gun.matrix).applyMatrix4(right.matrix);
      left.position.lerp(hip, k!);
      grip.setFromEuler(bent.set(rx!, ry!, rz!, 'YXZ')).premultiply(right.quaternion);
      left.quaternion.slerp(grip, k!);
    }
    // il carrello: indietro a ogni colpo, e fermo indietro a vuoto finché non lo si lascia andare
    const slide = slides[smg ? 1 : 0];
    // mirando il calcio è contro la spalla, dietro la videocamera
    if (stock) stock.visible = aim < 0.6;
    if (slide)
      slide.position.z =
        slideZ[smg ? 1 : 0]! +
        (shotFor > 0
          ? smg
            ? 0.045
            : 0.028
          : move
            ? move.bolt * (smg ? 0.045 : 0.028)
            : empty && !smg
              ? 0.028
              : rack * 0.045);
    if (pull && !smg) pull.rotation.x = shotFor > 0 || clicked > 0 ? -0.35 : 0;
    clicked = Math.max(0, clicked - dt);
  };
  const stock = guns.mitra9.tags['calcio'];
  /** il grilletto della 9mm, e il clic a vuoto */
  const pull = guns.pistola9.tags['grilletto'];
  let clicked = 0;
  let shotFor = 0;
  /** quanto è su ogni mano (0 = giù, non si vede) e l'ultima posa che aveva */
  const up = { right: 0, left: 0 };
  const free: { right: Pose; left: Pose } = { right: HOLD, left: HOLD };
  let act: Act | null = null;
  let actT = 0;
  let holding = false;
  const setPose = (g: THREE.Object3D, p: Pose) => {
    g.position.set(p[0], p[1], p[2]);
    g.rotation.set(p[3], p[4], p[5]);
  };
  const poseOf = (g: THREE.Object3D): Pose => [
    ...g.position.toArray(),
    g.rotation.x,
    g.rotation.y,
    g.rotation.z,
  ];
  /** una mano dal suo posto giù a quello che sta facendo, col gesto sopra; e il braccio del corpo che le lascia il posto */
  const raise = (
    hand: 'right' | 'left',
    on: boolean,
    f: number,
    gesture: { pose: Pose; weight: number } | null,
    reachable: number,
  ) => {
    const g = hand === 'right' ? right : left;
    up[hand] = lerp(up[hand], on ? 1 : 0, 1 - 0.42 ** f);
    if (up[hand] > 0.985) up[hand] = 1;
    if (up[hand] < 0.015) up[hand] = 0;
    const flipped = (p: Pose) => (hand === 'right' ? p : mirror(p));
    let weight = 0;
    if (up[hand] < 1 || gesture) {
      let p = mix(flipped(LOW), poseOf(g), up[hand]);
      if (gesture) {
        weight = gesture.weight;
        p = mix(p, flipped(gesture.pose), weight);
      }
      setPose(g, p);
    }
    // davanti a una porta o a un muro la mano ci si ferma contro, non ci entra
    g.position.z = Math.max(g.position.z, -reachable);
    const shown = up[hand] > 0 || weight > 0;
    g.visible = shown;
    rig.tags[hand === 'right' ? 'braccio-d' : 'braccio-s']?.scale.setScalar(shown ? 0.001 : 1);
  };
  let accBody = 0;
  let acc = 0;
  let phase = 0;
  let carried: THREE.Object3D | null = null;
  let picking: Work | null = null;
  let told: ((kind: Act) => void) | null = null;
  /** quello che si sta mangiando o bevendo; con un'arma in mano ci pensa la sinistra, da sola */
  let snack: Snacking | null = null;
  const endSnack = () => {
    snack?.drop();
    snack = null;
  };
  /** il pugno, nel sistema della mano */
  const inHand = (hand: THREE.Object3D, o: THREE.Object3D) => {
    o.position.set(0, 0.005, -0.045);
    hand.add(o);
  };
  /** il salame offerto al cane */
  const lure = role === 'fred' ? null : salameInFist();
  if (lure) lure.visible = false;
  const holdLure = () => lure && inHand(right, lure);
  holdLure();
  /** il gesto di una mano: il boccone, o uno di quelli brevi */
  const doing = (hand: 'right' | 'left') => {
    if (snack) {
      const weight = snack.weight();
      if ((hand === 'left') === !!weapon) return { pose: snack.hand(), weight };
      return !weapon && snack.side ? { pose: snack.other(), weight } : null;
    }
    if (!act) return null;
    if (hand === 'right' ? weapon : !weapon && !ACTS[act].both) return null;
    return actPose(act, actT / ACTS[act].time);
  };
  let worked = 0;

  return {
    /** room: quanto spazio c'è davanti (m); vicino a un muro l'arma si ritrae e si alza, e le mani si fermano prima */
    update(
      dt: number,
      feet: THREE.Vector3,
      yaw: number,
      moving: boolean,
      crouching = false,
      room = 9,
      gunplay: { nine: boolean; aim: number; run: boolean; pitch: number } | null = null,
    ) {
      // accovacciati gli occhi scendono più del bacino: il busto va più giù e più indietro, se no ci si guarda da dentro
      // e guardando dritto in giù ci si sporge: sotto si vede la pancia, non il proprio collo
      const lean = ease(-(gunplay?.pitch ?? 0), 0.6, 1.4);
      const back = 0.18 + low * 0.2 + lean * 0.19;
      body.position.set(
        feet.x + Math.sin(yaw) * back,
        feet.y - low * 0.26,
        feet.z + Math.cos(yaw) * back,
      );
      body.rotation.y = yaw;
      acc += dt;
      reload = Math.max(0, reload - dt);
      accBody += dt;
      const nine = gunplay?.nine && (weapon === 'pistola9' || weapon === 'mitra9') ? weapon : null;
      const lively =
        act || snack || picking || (up.right > 0 && up.right < 1) || (up.left > 0 && up.left < 1);
      const every = nine ? QUICK : lively ? BRISK : STEP;
      if (accBody >= STEP) {
        accBody %= STEP;
        steps.update(STEP, feet, yaw, undefined, crouching);
      }
      if (acc < every && !fresh) return;
      // f: quanta parte di un passo normale (a 12 al secondo) è questo
      const f = every / STEP;
      acc %= every;
      const aim = nine ? gunplay!.aim : 0;
      // accovacciati le mani stanno più basse e raccolte
      low = lerp(low, crouching ? 1 : 0, 1 - 0.5 ** f);
      hands.position.set(0, -0.055 * low * (1 - aim), 0.03 * low * (1 - aim));
      hands.rotation.x = 0.06 * low * (1 - aim);
      phase += (moving ? (gunplay?.run ? 1.5 : 1) : 0.15) * f;
      if (fresh) kick = 1;
      else kick *= (weapon === 'fucile' ? 0.62 : 0.42) ** f;
      const shot = fresh;
      shotFor = fresh ? 0.05 : Math.max(0, shotFor - every);
      sway = lerp(sway, moving ? (gunplay?.run ? 1.7 : crouching ? 0.6 : 1) : 0, 1 - 0.3 ** f);
      if (moving) stride += every * (gunplay?.run ? 11 : crouching ? 5 : 7.5);
      if (!nine) slides.forEach((s, i) => s && (s.position.z = slideZ[i]! + (fresh ? 0.028 : 0)));
      drawn = Math.min(1, drawn + every / DRAW);
      ran = lerp(ran, nine && gunplay!.run && kick < 0.05 ? 1 : 0, 1 - 0.45 ** f);
      if (nine) {
        // l'arma resta un po' indietro quando si gira lo sguardo
        const slow = 1 - 0.42 ** f;
        const turn = wrapAngle(yaw - lastYaw);
        lag.x = lerp(lag.x, THREE.MathUtils.clamp(turn * 0.35, -0.05, 0.05), slow);
        lag.y = lerp(
          lag.y,
          THREE.MathUtils.clamp((lastPitch - gunplay!.pitch) * 0.3, -0.04, 0.04),
          slow,
        );
        lastPitch = gunplay!.pitch;
      }
      lastYaw = yaw;
      drum.rotation.z = THREE.MathUtils.lerp(drum.rotation.z, (turns * Math.PI * 2) / 5, 0.6);
      hammer.rotation.x = fresh ? 0.1 : 0.55;
      trigger.rotation.x = fresh ? -0.35 : 0;
      fresh = false;
      const swing = Math.sin(phase * 0.9) * (moving ? 0.03 : 0.006);
      if (act && (actT += every) >= ACTS[act].time) act = null;
      if (snack && (snack.tick(every) || picking)) endSnack();
      if (lure) lure.visible = picking === 'feed';
      worked = picking ? worked + every : 0;
      const loaded = holding || !!carried;
      if (picking) {
        free.right = workPose(picking, worked, 1);
        free.left = workPose(picking, worked, -1);
      } else if (!weapon && loaded) {
        // la roba pesante: una mano per parte, che ballano col passo
        const [x, y, z, ...turn] = HOLD;
        free.right = [x, y + swing, z, ...turn];
        free.left = [x, y - swing, z, ...turn];
      }
      setPose(right, free.right);
      setPose(left, mirror(free.left));
      if (picking) {
        // l'arma aspetta: le mani servono al lavoro
      } else if (nine) poseNine(nine, aim, swing, every, shot);
      else if (weapon === 'fucile') {
        // doppietta: due mani, la sinistra sotto le canne; il rinculo la fa impennare
        // ricarica: si apre, la sinistra va in tasca e torna coi due colpi, si richiude di scatto
        const p = reload > 0 ? 1 - reload / reloadFor : 1;
        const open = p >= 1 ? 0 : Math.min(1, p / 0.12, Math.max(0, (0.94 - p) / 0.08));
        const pocket = p > 0.2 && p < 0.48 ? 1 : 0;
        const feed = p >= 0.48 && p < 0.86 ? 1 : 0;
        tubes.rotation.x = -0.62 * open;
        left.rotation.set(0.15, -0.12, 0);
        right.position.set(0.15, -0.25 + kick * 0.13 + open * 0.02, -0.4 + kick * 0.2);
        right.rotation.set(
          0.1 + kick * 1.05 + open * 0.28,
          0.12 + open * 0.25,
          kick * -0.12 + open * 0.18,
        );
        left.position.set(
          0.02 - pocket * 0.22 + feed * 0.07,
          -0.31 + kick * 0.2 - pocket * 0.3 + feed * 0.09 + (feed ? Math.sin(p * 60) * 0.015 : 0),
          -0.68 + kick * 0.2 + pocket * 0.2 + feed * 0.15,
        );
      } else if (weapon) {
        // pistola: la destra avanti al centro, il rinculo la tira su e indietro
        right.position.set(0.16, -0.22 + kick * 0.08, -0.48 + kick * 0.11);
        const soft = weapon === 'mitra9' ? 0.35 : 1;
        right.rotation.set(0.15 + kick * 0.72 * soft, 0.12 - kick * 0.1, kick * 0.1);
      }
      tuck = THREE.MathUtils.lerp(
        tuck,
        weapon && !picking ? THREE.MathUtils.clamp((1.2 - room) / 0.6, 0, 1) : 0,
        nine ? 1 - 0.16 ** f : 0.6,
      );
      if (tuck > 0.02) {
        right.position.z += tuck * 0.16;
        right.position.y -= tuck * 0.1;
        right.rotation.x += tuck * 1.05;
        if (weapon === 'fucile') left.position.add(retreat.set(0, tuck * 0.12, tuck * 0.36));
      }
      gun.visible = !picking;
      // la sinistra sta su solo se regge qualcosa: il mitra, la doppietta, la 9mm quando si mira o si ricarica
      const helps =
        weapon === 'mitra9' ||
        weapon === 'fucile' ||
        (weapon === 'pistola9' && (aim > 0.02 || reload > 0));
      if (nine) up.right = 1; // la 9mm sale già da sé (drawn)
      const reachable = weapon && !picking ? 9 : Math.max(0.36, room - 0.14);
      raise('right', !!(picking || weapon || loaded), f, doing('right'), reachable);
      raise('left', !!(picking || (weapon ? helps : loaded)), f, doing('left'), reachable);
      if (nine && optic) aimReticle(nine, optics[nine], camera);
    },
    /** le mani stanno facendo qualcosa davanti a sé */
    get busy() {
      return !!(act || snack || picking);
    },
    /** in macchina non si vedono né le mani né il proprio corpo */
    set visible(on: boolean) {
      hands.visible = on;
      body.visible = on && !seated;
      if (carried) carried.visible = on;
    },
    /** su un mezzo il corpo è quello seduto (vehicles/): quello in piedi starebbe davanti agli occhi */
    set seated(on: boolean) {
      seated = on;
      body.visible = hands.visible && !on;
    },
    /** vestiti nuovi dall'armadio: maniche e corpo rifatti */
    restyle(o: Outfit) {
      outfit = o;
      endSnack();
      hands.remove(right, left);
      right.remove(gun);
      right = arm(1);
      left = arm(-1);
      right.add(gun);
      holdLure();
      hands.add(right, left);
      scene.remove(body);
      rig = makePuppetRig(role, false, o);
      body = rig.group;
      steps = createWobble(rig.tags, 0);
      body.visible = hands.visible && !seated; // nell'armadio mani e corpo restano nascosti
      scene.add(body);
    },
    /** arma in mano (Armato), o null */
    set weapon(w: Weapon | null) {
      if (w !== weapon) endSnack();
      if (w !== weapon) drawn = 0;
      empty = false;
      shotFor = ran = clicked = 0;
      felt = 1;
      for (const s of [back, flip, yawn, roll, tapped]) s.x = s.v = 0;
      clips.forEach((c, i) => {
        if (!c) return;
        c.visible = true;
        c.position.copy(clipAt[i]!);
        c.rotation.set(0, 0, 0);
      });
      weapon = w;
      for (const k of Object.keys(guns) as Weapon[]) guns[k].group.visible = k === w;
      reload = kick = 0;
      right.rotation.set(0.15, 0.12, 0);
      left.rotation.set(0.15, -0.12, 0);
    },
    get weapon() {
      return weapon;
    },
    /** colpo: rinculo, e il tamburo della rivoltella gira */
    recoil() {
      fresh = true;
      if (weapon === 'pistola') turns++;
    },
    /** grilletto a vuoto: uno scatto, e l'arma si abbassa di un dito */
    click() {
      clicked = 0.12;
      tapped.v -= 0.5;
      flip.v -= 0.8;
    },
    /** il caricatore che cade: una copia, lì dov'è adesso (null se non si vede) */
    dropClip() {
      const c = weapon === 'mitra9' ? clips[1] : weapon === 'pistola9' ? clips[0] : null;
      if (!c || !hands.visible) return null;
      c.updateWorldMatrix(true, false);
      const o = c.clone();
      c.matrixWorld.decompose(o.position, o.quaternion, o.scale);
      o.visible = true;
      o.scale.setScalar(1);
      return o;
    },
    /** caricatore finito: il carrello resta aperto */
    set empty(on: boolean) {
      empty = on;
    },
    /** il silenziatore sulla 9mm */
    set silenced(on: boolean) {
      can.group.visible = on;
    },
    /** i mirini montati sulle 9mm, col freno di bocca */
    set optics(on: boolean) {
      if (on === optic) return;
      optic = on;
      for (const o of [...Object.values(optics), ...Object.values(brakes)]) o.group.visible = on;
      foldSights(guns.mitra9, on);
    },
    /** la doppietta si apre (alle 9mm si cambia caricatore) e si ricarica in tot secondi */
    reload(seconds: number, dry = false) {
      reload = reloadFor = seconds;
      dryLoad = dry;
      empty = false;
    },
    /** la bocca dell'arma e la finestra dei bossoli, nel mondo (null se non si vedono) */
    muzzle: () => point('bocca'),
    window: () => point('finestra'),
    /** cosa si sta facendo tenendo E premuto */
    setPicking(work: Work | null) {
      picking = work;
    },
    /** roba pesante trascinata o sollevata: le mani ai lati */
    set holding(on: boolean) {
      holding = on;
    },
    /** un gesto breve; con un'arma in mano lo fa la sinistra */
    act(kind: Act) {
      act = kind;
      actT = 0;
      told?.(kind);
    },
    /** mangia o beve qualcosa dello Sputnik; agli altri lo dice il server */
    snack(what: GroceryId) {
      endSnack();
      act = null;
      snack = startSnack(what, (k) => sfx.munch(k));
      inHand(weapon ? left : right, snack.main);
      if (snack.side && !weapon) inHand(left, snack.side);
    },
    /** a chi dire ogni gesto: lo vedono anche gli altri */
    set onAct(cb: (kind: Act) => void) {
      told = cb;
    },
    /** oggetto grosso tenuto davanti, fra le mani */
    setCarry(kind: ItemKind | null) {
      if (carried) camera.remove(carried);
      carried = null;
      if (!kind) return;
      const m = makeItemModel(kind);
      const big = ITEMS[kind].hands;
      m.position.set(0, big ? -0.75 : -0.35, big ? -0.75 : -0.5);
      if (kind === 'tappeto') m.position.y = -0.5;
      camera.add(m);
      carried = m;
    },
    dispose() {
      if (carried) camera.remove(carried);
      camera.remove(hands);
      scene.remove(body);
    },
  };
}
