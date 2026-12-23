import * as THREE from 'three';
import type { ItemKind, Outfit, Role, Weapon } from '@game/shared';
import { ITEMS } from '@game/shared';
import { makeItemModel } from '../items/itemModels';
import { assetMesh } from '../assets';
import { makeArm, makePuppetRig } from './puppet';
import { createWobble } from './wobble';

const STEP = 1 / 12;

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
  const slides = [guns.pistola9.tags['carrello'], guns.mitra9.tags['otturatore']];
  const clips = [guns.pistola9.tags['caricatore'], guns.mitra9.tags['caricatore']];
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

  let acc = 0;
  let phase = 0;
  let carried: THREE.Object3D | null = null;
  let picking = false;

  return {
    /** room: quanto spazio c'è davanti (m); con un'arma in mano vicino a un muro la si ritrae e si alza */
    update(
      dt: number,
      feet: THREE.Vector3,
      yaw: number,
      moving: boolean,
      crouching = false,
      room = 9,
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
      if (acc < STEP && !fresh) return;
      acc %= STEP;
      steps.update(STEP, feet, yaw, undefined, crouching);
      // accovacciati le mani stanno più basse e raccolte
      low = THREE.MathUtils.lerp(low, crouching ? 1 : 0, 0.5);
      hands.position.set(0, -0.055 * low, 0.03 * low);
      hands.rotation.x = 0.06 * low;
      phase += moving ? 1 : 0.15;
      if (fresh) kick = 1;
      else kick *= weapon === 'fucile' ? 0.62 : 0.42;
      for (const s of slides) if (s) s.position.z = fresh ? 0.028 : 0;
      drum.rotation.z = THREE.MathUtils.lerp(drum.rotation.z, (turns * Math.PI * 2) / 5, 0.6);
      hammer.rotation.x = fresh ? 0.1 : 0.55;
      trigger.rotation.x = fresh ? -0.35 : 0;
      fresh = false;
      const swing = Math.sin(phase * 0.9) * (moving ? 0.03 : 0.006);
      right.position.y = -0.26 + swing;
      left.position.y = -0.3 - swing;
      right.position.z = -0.5 + Math.abs(swing) * 0.5;
      if (picking) {
        // grimaldello: la destra avanti, piccoli scatti
        right.position.set(0.12 + Math.sin(phase * 3) * 0.015, -0.2, -0.42);
      } else if (weapon === 'fucile') {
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
        // le 9mm: il caricatore vuoto scende, la sinistra infila quello pieno
        const p = reload > 0 ? 1 - reload / reloadFor : 1;
        const out = p >= 1 ? 0 : Math.min(1, p / 0.15, Math.max(0, (0.92 - p) / 0.2));
        for (const c of clips) if (c) c.position.y = -0.12 * out;
        if (weapon === 'pistola9' || weapon === 'mitra9') {
          right.rotation.x += out * 0.35;
          right.rotation.z += out * 0.25;
          if (weapon === 'mitra9' && !out) left.position.set(0.05, -0.3 + kick * 0.04, -0.6);
          else left.position.set(-0.1 + out * 0.14, -0.42 + out * 0.1, -0.5);
        }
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
        0.6,
      );
      if (tuck > 0.02) {
        right.position.z += tuck * 0.16;
        right.position.y -= tuck * 0.1;
        right.rotation.x += tuck * 1.05;
        if (weapon === 'fucile') left.position.add(retreat.set(0, tuck * 0.12, tuck * 0.36));
      }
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
    /** il silenziatore sulla 9mm */
    set silenced(on: boolean) {
      can.group.visible = on;
    },
    /** la doppietta si apre (alle 9mm si cambia caricatore) e si ricarica in tot secondi */
    reload(seconds: number) {
      reload = reloadFor = seconds;
    },
    /** la bocca dell'arma e la finestra dei bossoli, nel mondo (null se non si vedono) */
    muzzle: () => point('bocca'),
    window: () => point('finestra'),
    setPicking(on: boolean) {
      picking = on;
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
