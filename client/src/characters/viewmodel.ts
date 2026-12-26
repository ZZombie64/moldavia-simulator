import * as THREE from 'three';
import type { ItemKind, Outfit, Role, Weapon } from '@game/shared';
import { ITEMS, wrapAngle } from '@game/shared';
import { makeItemModel } from '../items/itemModels';
import { assetMesh } from '../assets';
import { makeArm, makePuppetRig } from './puppet';
import { aimReticle, lensHeight, mountOptic } from './optics';
import { createWobble, spring, type Spring } from './wobble';

const STEP = 1 / 12;
/** le 9mm del colpo in banca vanno più svelte: le molle del rinculo e la mira si leggono meglio */
const QUICK = 1 / 48;
/** quanto ci mette l'arma a salire quando la si tira fuori (s) */
const DRAW = 0.32;
/** l'altezza delle tacche di mira nei modelli (blender/banca/banca.py) */
const SIGHT = { pistola9: 0.0895, mitra9: 0.121 };
const lerp = THREE.MathUtils.lerp;
/** 0 prima di a, 1 dopo b, dolce in mezzo */
const ease = THREE.MathUtils.smoothstep;

/**
 * Ciò che vedi di te in prima persona: le mani (davanti alla videocamera, come chi filma)
 * e il corpo quando guardi in basso. Anche loro si muovono a passo uno.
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
  left.position.y = -0.3; // la sinistra regge la videocamera, un po' più in basso
  hands.add(right, left);
  camera.add(hands);
  scene.add(camera);

  let rig = makePuppetRig(role, false, outfit);
  let body = rig.group;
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
  const can = assetMesh('silenziatore9', { fine: true });
  can.group.position.copy(guns.pistola9.anchors['bocca']!);
  can.group.visible = false;
  guns.pistola9.group.add(can.group);
  // i mirini del tornitore: si accendono se la banda li ha montati
  const optics = {
    pistola9: mountOptic(guns.pistola9, 'pistola9'),
    mitra9: mountOptic(guns.mitra9, 'mitra9'),
  };
  for (const o of Object.values(optics)) o.group.visible = false;
  let optic = false;
  const LENS = {
    pistola9: lensHeight('pistola9', optics.pistola9),
    mitra9: lensHeight('mitra9', optics.mitra9),
  };
  const slides = [guns.pistola9.tags['carrello'], guns.mitra9.tags['otturatore']];
  const clips = [guns.pistola9.tags['caricatore'], guns.mitra9.tags['caricatore']];
  /** dove stanno da fermi: ogni pezzo ha il suo perno */
  const slideZ = slides.map((s) => s?.position.z ?? 0);
  const clipY = clips.map((c) => c?.position.y ?? 0);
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
    return g.group.localToWorld(g.anchors[name]!.clone());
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
  /** la mano sinistra mentre si ricarica: in tasca, sotto l'impugnatura, sul carrello */
  const POCKET = new THREE.Vector3(-0.16, -0.66, -0.4);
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
    // l'arma si piega di lato finché il caricatore non è dentro
    const tilt = p >= 1 ? 0 : ease(p, 0, 0.1) * (1 - ease(p, 0.72, 0.95));
    // le mani si sentono: il caricatore che batte in fondo, il carrello tirato e lasciato
    if (p < 1) {
      if (felt < 0.1 && p >= 0.1) tapped.v -= 0.7;
      if (felt < 0.67 && p >= 0.67) tapped.v += 1.7;
      if (dryLoad && felt < 0.8 && p >= 0.8) back.v += 0.9;
      if (dryLoad && felt < 0.87 && p >= 0.87) back.v -= 1.3;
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
    right.position.y += up * 0.09 + lag.y * (1 - aim * 0.8) + tilt * 0.05 + wy + tap * 0.35;
    right.position.z += bz;
    const flat = 1 - aim;
    right.rotation.set(
      0.15 * flat + up + tilt * 0.38 + tap * 0.9,
      0.12 * flat + yw + lag.x * 1.6 * flat,
      rl + tilt * 0.45 - lag.x * 1.2 - wx * 1.5,
    );
    // di corsa l'arma si abbassa di traverso; appena tirata fuori sale dal fianco
    const low = Math.max(ran * (1 - aim) * (1 - tilt), 0);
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
    // caricatore: cade, poi quello pieno sale con la mano
    const clip = clips[smg ? 1 : 0];
    const fall = ease(p, 0.08, 0.2);
    const feed = ease(p, 0.46, 0.68);
    if (clip) {
      clip.visible = p >= 1 || p < 0.2 || p > 0.44;
      clip.position.y =
        clipY[smg ? 1 : 0]! + (p >= 1 ? 0 : p < 0.2 ? -fall * 0.3 : -(1 - feed) * 0.16);
      // quello vecchio cade storto, quello nuovo entra inclinato e si raddrizza
      clip.rotation.x = p >= 1 ? 0 : p < 0.2 ? fall * 0.7 : -(1 - ease(p, 0.46, 0.6)) * 0.4;
    }
    // la sinistra: sotto l'impugnatura mirando (il mitra sempre con due mani), la videocamera altrimenti
    if (smg) spot.set(-0.03, -0.075, -0.2).add(right.position);
    else {
      spot.set(-0.045, -0.06, 0.015).add(right.position);
      spot.lerp(hip.set(-0.1, -0.44, -0.5), 1 - aim);
    }
    left.position.copy(spot);
    left.rotation.set(0.15, smg ? -0.05 : -0.12 - aim * 0.35, 0);
    if (p < 1) {
      const under = sight.copy(right.position).add(hip.set(-0.05, -0.27 + feed * 0.13, 0.02));
      if (p < 0.4) left.position.lerp(POCKET, ease(p, 0.05, 0.28));
      else {
        left.position.lerpVectors(POCKET, under, ease(p, 0.4, 0.5));
        const slide = dryLoad ? ease(p, 0.72, 0.8) : 0;
        if (slide)
          left.position.lerp(
            hip.set(smg ? 0.05 : -0.02, 0.1, 0.06 + ease(p, 0.8, 0.86) * 0.06).add(right.position),
            slide,
          );
        left.position.lerp(spot, ease(p, 0.88, 1));
      }
    }
    // il carrello: indietro a ogni colpo, e fermo indietro a vuoto finché non lo si lascia andare
    const slide = slides[smg ? 1 : 0];
    if (slide)
      slide.position.z =
        slideZ[smg ? 1 : 0]! +
        (shotFor > 0 || (p < 1 ? dryLoad && p < 0.87 : empty)
          ? smg
            ? 0.05
            : 0.028
          : rack * 0.045);
    if (pull && !smg) pull.rotation.x = shotFor > 0 || clicked > 0 ? -0.35 : 0;
    clicked = Math.max(0, clicked - dt);
  };
  /** il grilletto della 9mm, e il clic a vuoto */
  const pull = guns.pistola9.tags['grilletto'];
  let clicked = 0;
  let shotFor = 0;
  let accBody = 0;
  let acc = 0;
  let phase = 0;
  let carried: THREE.Object3D | null = null;
  let picking = false;
  let grabbing = false;
  let grabbed = false;

  return {
    /** room: quanto spazio c'è davanti (m); con un'arma in mano vicino a un muro la si ritrae e si alza */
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
      const back = 0.18 + low * 0.2;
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
      const every = nine ? QUICK : STEP;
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
      right.position.y = -0.26 + swing;
      left.position.y = -0.3 - swing;
      right.position.z = -0.5 + Math.abs(swing) * 0.5;
      if (picking && grabbing) {
        // la guardia presa da dietro: le due mani strette davanti, che tremano dallo sforzo
        const s = Math.sin(phase * 40) * 0.008;
        right.position.set(0.13 + s, -0.17, -0.52);
        left.position.set(-0.13 + s, -0.19, -0.5);
        right.rotation.set(0.35, 0.55, 0);
        left.rotation.set(0.35, -0.55, 0);
        grabbed = true;
      } else if (picking) {
        // grimaldello: la destra avanti, piccoli scatti
        right.position.set(0.12 + Math.sin(phase * 3) * 0.015, -0.2, -0.42);
      } else if (nine) poseNine(nine, aim, swing, every, shot);
      else if (weapon === 'fucile') {
        // doppietta: due mani, la sinistra sotto le canne; il rinculo la fa impennare
        // ricarica: si apre, la sinistra va in tasca e torna coi due colpi, si richiude di scatto
        const p = reload > 0 ? 1 - reload / reloadFor : 1;
        const open = p >= 1 ? 0 : Math.min(1, p / 0.12, Math.max(0, (0.94 - p) / 0.08));
        const pocket = p > 0.2 && p < 0.48 ? 1 : 0;
        const feed = p >= 0.48 && p < 0.86 ? 1 : 0;
        tubes.rotation.x = -0.62 * open;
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
      } else if (carried) {
        right.position.set(0.3, -0.33, -0.52);
        left.position.set(-0.3, -0.33, -0.52);
      } else {
        right.position.x = 0.27;
        left.position.x = -0.27;
      }
      if (!weapon) left.position.z = -0.5;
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
      if (nine && optic) aimReticle(nine, optics[nine], camera);
    },
    /** in macchina non si vedono né le mani né il proprio corpo */
    set visible(on: boolean) {
      hands.visible = on;
      body.visible = on;
      if (carried) carried.visible = on;
    },
    /** vestiti nuovi dall'armadio: maniche e corpo rifatti */
    restyle(o: Outfit) {
      outfit = o;
      hands.remove(right, left);
      right.remove(gun);
      right = arm(1);
      left = arm(-1);
      left.position.y = -0.3;
      right.add(gun);
      hands.add(right, left);
      scene.remove(body);
      rig = makePuppetRig(role, false, o);
      body = rig.group;
      steps = createWobble(rig.tags, 0);
      body.visible = hands.visible; // nell'armadio mani e corpo restano nascosti
      scene.add(body);
    },
    /** arma in mano (Armato), o null */
    set weapon(w: Weapon | null) {
      if (w !== weapon) drawn = 0;
      empty = false;
      shotFor = ran = clicked = 0;
      felt = 1;
      for (const s of [back, flip, yawn, roll, tapped]) s.x = s.v = 0;
      clips.forEach((c, i) => {
        if (!c) return;
        c.visible = true;
        c.position.y = clipY[i]!;
        c.rotation.x = 0;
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
    /** i mirini montati sulle 9mm */
    set optics(on: boolean) {
      optic = on;
      for (const o of Object.values(optics)) o.group.visible = on;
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
    setPicking(on: boolean, grab = false) {
      picking = on;
      grabbing = on && grab;
      if (grabbed && !grabbing) {
        grabbed = false;
        right.rotation.set(0.15, 0.12, 0);
        left.rotation.set(0.15, -0.12, 0);
      }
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
