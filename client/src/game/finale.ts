import * as THREE from 'three';
import {
  BANK_OUT,
  HEIST_ROLE_INFO,
  L,
  pick,
  type HeistMate,
  type HeistResult,
  type HeistRole,
  type Role,
} from '@game/shared';
import { assetMesh } from '../assets';
import { inHand, raiseArm, shutEyes, sitLegs } from '../assets/gente';
import { createHeistMusic } from '../audio/heistMusic';
import { sfx } from '../audio/sfx';
import { makePuppetRig } from '../characters/puppet';
import { sitOn } from '../characters/sit';
import { createWobble, type Wobble } from '../characters/wobble';
import { makeOfficer } from '../npc/militia/puppets';
import type { PointLight } from '../render/lights';
import type { Smoke } from '../render/smoke';
import { stolenCar } from '../vehicles/sidecar';
import { createCutscene, type Shot } from './cutscene';

// La fine del colpo riuscito [chiesta da Phil, 31 dicembre; testi e inquadrature: proposta]: una scena se nessuno si è
// accorto di niente, un'altra se è scattato l'allarme. La banca, l'auto sulla diga, un ritratto per ognuno coi vestiti suoi
// e la foto in riva al lago. Da uno a cinque cambiano posti, pose e battute; chi non è tornato si vede a parte. Tutto è
// deciso da com'è andata (HeistResult): la vedono tutti uguale. Poi viene il foglio dei conti.

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** in riva al lago, dove il sole sorge dietro a Navi: si guarda verso +x, e a destra c'è +z */
const SHORE = { x: 173, z: 95 };
/** la diga, da Navi verso casa: la corsia, e dove sta la telecamera */
const DAM = { z: -61.7, y: 0.02, from: 287, cam: v(222, 1.25, -55.4) };
/** come girato chi guarda la telecamera sulla riva */
const FACING = Math.PI / 2;
const STEP = 1 / 12;
/** le scene già viste su questo computer: la prima volta non si saltano [chiesto da Phil] */
const seenKey = (loud: boolean) => `moldavia-finale-${loud ? 'rumoroso' : 'pulito'}`;

type Act =
  | 'brinda'
  | 'zitto'
  | 'lingotto'
  | 'borsa'
  | 'seduto'
  | 'esulta'
  | 'pugno'
  | 'bottiglia'
  | 'piegato'
  | 'sfinito'
  | 'preso'
  | 'steso';
/** un posto sulla riva: verso destra, verso la telecamera (m), quanto gira verso il centro (rad), cosa fa */
type Place = [right: number, near: number, turn: number, act: Act];

const QUIET: Place[][] = [
  [[0, 0.3, 0.25, 'brinda']],
  [
    [-0.6, 0.2, 0.45, 'brinda'],
    [0.6, 0.2, -0.45, 'brinda'],
  ],
  [
    [-1.15, 0.2, 0.5, 'brinda'],
    [0, -0.1, 0, 'zitto'],
    [1.15, 0.3, -0.5, 'seduto'],
  ],
  [
    [-1.65, 0.4, 0.55, 'seduto'],
    [-0.55, -0.1, 0.2, 'brinda'],
    [0.55, -0.1, -0.2, 'zitto'],
    [1.65, 0.2, -0.5, 'lingotto'],
  ],
  [
    [-2.1, 0.5, 0.6, 'seduto'],
    [-1.05, 0, 0.3, 'brinda'],
    [0, -0.2, 0, 'zitto'],
    [1.05, 0, -0.3, 'lingotto'],
    [2.1, 0.5, -0.6, 'borsa'],
  ],
];
const LOUD: Place[][] = [
  [[0, 0.3, 0.2, 'sfinito']],
  [
    [-0.7, 0.2, 0.4, 'esulta'],
    [0.7, 0.3, -0.4, 'piegato'],
  ],
  [
    [-1.2, 0.2, 0.4, 'bottiglia'],
    [0, 0.4, 0, 'sfinito'],
    [1.2, 0.1, -0.4, 'esulta'],
  ],
  [
    [-1.75, 0.3, 0.5, 'piegato'],
    [-0.6, 0, 0.2, 'esulta'],
    [0.6, 0.5, -0.1, 'sfinito'],
    [1.75, 0.1, -0.4, 'bottiglia'],
  ],
  [
    [-2.2, 0.5, 0.5, 'sfinito'],
    [-1.1, 0, 0.3, 'esulta'],
    [0, -0.1, 0, 'bottiglia'],
    [1.1, 0.1, -0.2, 'pugno'],
    [2.2, 0.4, -0.5, 'piegato'],
  ],
];

/** la battuta di ognuno: quando è filata liscia, e quando no */
const LINES: Record<HeistRole, [quiet: () => string, loud: () => string]> = {
  autista: [
    () =>
      L(
        '«Mi sono fermato a tutti i semafori.»',
        '“I stopped at every red light.”',
        '«He parado en todos los semáforos.»',
      ),
    () => L('«Quale semaforo?»', '“What red light?”', '«¿Qué semáforo?»'),
  ],
  hacker: [
    () =>
      L(
        '«Le telecamere hanno ripreso un bellissimo muro.»',
        '“The cameras got a lovely shot of a wall.”',
        '«Las cámaras han grabado una pared preciosa.»',
      ),
    () =>
      L(
        '«L’allarme lo stavo spegnendo. Giuro.»',
        '“I was just about to kill the alarm. I swear.”',
        '«Estaba apagando la alarma. Lo juro.»',
      ),
  ],
  scassinatore: [
    () =>
      L(
        '«Uscendo ho pure richiuso la porta.»',
        '“I even locked the door on the way out.”',
        '«Al salir hasta he cerrado la puerta.»',
      ),
    () =>
      L(
        '«Tanto valeva bussare.»',
        '“We might as well have knocked.”',
        '«Ya puestos, podíamos haber llamado.»',
      ),
  ],
  armato: [
    () =>
      L(
        '«Nemmeno un colpo. Che tristezza.»',
        '“Not a single shot. How sad.”',
        '«Ni un disparo. Qué pena.»',
      ),
    () =>
      L(
        '«Scusate, avete detto qualcosa? Mi fischiano le orecchie.»',
        '“Sorry, did you say something? My ears are ringing.”',
        '«Perdón, ¿decíais algo? Me pitan los oídos.»',
      ),
  ],
  forte: [
    () =>
      L(
        '«L’oro pesa. Però è un peso bello.»',
        '“Gold is heavy. But it’s a good kind of heavy.”',
        '«El oro pesa. Pero da gusto.»',
      ),
    () =>
      L(
        '«La schiena l’ho lasciata nel caveau.»',
        '“I left my back in the vault.”',
        '«La espalda se me ha quedado en la cámara.»',
      ),
  ],
};

/** quello che si dice dell'auto sulla diga, per quanti sono tornati */
const RIDE: [quiet: () => string, loud: () => string][] = [
  [
    () =>
      L(
        'Una persona sola, tutto quell’oro, e nessuno se n’è accorto.',
        'One person, all that gold, and nobody noticed.',
        'Una sola persona, todo ese oro, y nadie se ha enterado.',
      ),
    () =>
      L(
        'Una persona sola contro tutta Navi. E ha perso Navi.',
        'One person against the whole of Navi. And Navi lost.',
        'Una sola persona contra todo Navi. Y ha perdido Navi.',
      ),
  ],
  [
    () =>
      L(
        'In due si parla poco e si divide bene.',
        'With two of you there’s little talk and an easy split.',
        'Entre dos se habla poco y se reparte bien.',
      ),
    () =>
      L(
        'In due davanti, mezza milizia dietro.',
        'Two in front, half the militia behind.',
        'Dos delante, media milicia detrás.',
      ),
  ],
  [
    () =>
      L(
        'In tre, e il più rumoroso è stato il motore.',
        'Three of you, and the loudest was the engine.',
        'Tres, y lo más ruidoso ha sido el motor.',
      ),
    () =>
      L(
        'In tre, con un faro solo e tanta fretta.',
        'Three of you, one headlight and a lot of hurry.',
        'Tres, con un solo faro y mucha prisa.',
      ),
  ],
  [
    () =>
      L(
        'In quattro, finestrini chiusi e radio bassa.',
        'Four of you, windows up and the radio low.',
        'Cuatro, ventanillas subidas y la radio bajita.',
      ),
    () =>
      L(
        'In quattro, e nessuno ricorda chi ha cominciato.',
        'Four of you, and nobody remembers who started it.',
        'Cuatro, y nadie recuerda quién empezó.',
      ),
  ],
  [
    () =>
      L(
        'Quattro in auto, uno in moto, nessuno alle spalle.',
        'Four in the car, one on the bike, nobody behind.',
        'Cuatro en el coche, uno en la moto, nadie detrás.',
      ),
    () =>
      L(
        'Quattro in auto, uno in moto, tutta Navi alle spalle.',
        'Four in the car, one on the bike, all of Navi behind.',
        'Cuatro en el coche, uno en la moto, todo Navi detrás.',
      ),
  ],
];

interface Actor {
  mate: HeistMate;
  obj: THREE.Group;
  tags: Record<string, THREE.Group>;
  wobble: Wobble;
  act: Act;
  yaw: number;
  /** ognuno coi suoi tempi */
  beat: number;
}

export function createFinale(d: {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  smoke: Smoke;
  heightAt(x: number, z: number): number;
  /** traffico e passanti: durante la scena non si vedono */
  street: THREE.Object3D;
}) {
  let after: () => void = () => {};
  const root = new THREE.Group();
  root.name = 'finale';
  const lights: PointLight[] = [];
  let actors: Actor[] = [];
  let music: ReturnType<typeof createHeistMusic> | null = null;
  let loud = false;
  let hour = 5.7;
  /** la foto: tutti fermi */
  let frozen = false;
  let clock = 0;
  let acc = 0;

  const clean = () => {
    document.body.classList.remove('finale', 'flash');
    root.removeFromParent();
    root.clear();
    lights.length = 0;
    actors = [];
    d.street.visible = true;
    music?.stop();
    music = null;
  };
  const cut = createCutscene(d.camera, () => {
    localStorage.setItem(seenKey(loud), '1');
    clean();
    after();
  });

  // ------------------------------------------------------------ chi c'è

  const actor = (mate: HeistMate, at: THREE.Vector3, yaw: number, act: Act, n: number): Actor => {
    const rig = makePuppetRig(mate.role ?? puppetRole(mate.job), true, mate.outfit);
    const obj = new THREE.Group().add(rig.group);
    obj.position.copy(at);
    obj.rotation.y = yaw;
    root.add(obj);
    const { tags } = rig;
    if (act === 'brinda') inHand(tags, assetMesh('bicchiere-vino').group);
    if (act === 'bottiglia') {
      const b = assetMesh('bottiglia-vuota').group;
      inHand(tags, b);
      // il collo in su
      b.rotation.x = Math.PI;
    }
    if (act === 'lingotto') {
      const g = assetMesh('lingotto-oro').group;
      inHand(tags, g, [0, -0.03, -0.02]);
    }
    if (act === 'borsa') {
      // un borsone d'oro in braccio, come un neonato
      const b = assetMesh('borsone', { variant: 'pieno' }).group;
      b.scale.setScalar(0.72);
      b.position.set(0, 0.7, -0.42);
      obj.add(b);
    }
    if (act === 'seduto' || act === 'sfinito') {
      const seat = assetMesh('cassa-vodka', { variant: 'chiusa' }).group;
      seat.position.copy(at);
      seat.rotation.y = yaw;
      root.add(seat);
    }
    if (act === 'steso') {
      // sulla schiena, la testa verso il lago
      obj.rotation.set(Math.PI / 2, yaw, 0, 'YXZ');
      obj.position.y += 0.2;
      shutEyes(tags);
    }
    const a = { mate, obj, tags, wobble: createWobble(tags, undefined, { idle: true }), act, yaw };
    return { ...a, beat: n * 1.7 };
  };

  /** a scatti come tutti i pupazzi: prima respira, poi le braccia vanno dove dice la posa */
  const pose = (a: Actor) => {
    const { tags, act } = a;
    const t = clock + a.beat;
    if (act === 'steso') return;
    const base = d.heightAt(a.obj.position.x, a.obj.position.z);
    a.wobble.update(STEP, a.obj.position, a.yaw, 0);
    const both = (up: number, out: number) => {
      raiseArm(tags, 's', up, out);
      raiseArm(tags, 'd', up, out);
    };
    const bow = (by: number) => {
      tags.busto!.rotation.x -= by;
      const lower = (o: THREE.Object3D | undefined, h: number) => {
        if (!o) return;
        o.position.y -= h * (1 - Math.cos(by));
        o.position.z -= h * Math.sin(by);
      };
      lower(tags.testa, 0.62);
      lower(tags['braccio-s'], 0.45);
      lower(tags['braccio-d'], 0.45);
    };
    switch (act) {
      case 'brinda':
        raiseArm(tags, 'd', 1.55 + Math.max(0, Math.sin(t * 1.3)) * 0.35, 0.1);
        break;
      case 'zitto': {
        // il dito davanti alla bocca, poi giù
        const up = Math.sin(t * 0.9) > -0.5;
        raiseArm(tags, 'd', up ? 2.05 : 0.3, up ? -0.55 : 0);
        break;
      }
      case 'lingotto':
        raiseArm(tags, 'd', 1.75 + Math.sin(t * 1.1) * 0.15, -0.15);
        tags.testa!.rotation.x -= 0.12;
        break;
      case 'borsa':
        both(1.05, -0.25);
        break;
      case 'seduto':
      case 'sfinito': {
        sitLegs(tags, 0.42);
        a.obj.position.y = base + 0.42 - 0.68;
        both(act === 'seduto' ? 0.75 : 0.55, -0.05);
        if (act === 'sfinito') {
          bow(0.3 + Math.sin(t * 4.5) * 0.04);
          tags.testa!.rotation.x -= 0.1;
        }
        break;
      }
      case 'esulta': {
        both(2.75 + Math.sin(t * 9) * 0.2, 0.3);
        a.obj.position.y = base + Math.abs(Math.sin(t * 4.5)) * 0.16;
        break;
      }
      case 'pugno':
        raiseArm(tags, 'd', 2.7 + Math.sin(t * 8) * 0.25, 0.15);
        break;
      case 'bottiglia':
        raiseArm(tags, 'd', 2.6 + Math.sin(t * 12) * 0.12, 0.2);
        raiseArm(tags, 's', 1.2 + Math.sin(t * 5) * 0.3, 0.4);
        break;
      case 'piegato':
        // le mani sulle ginocchia, col fiato corto
        bow(0.62 + Math.sin(t * 5) * 0.05);
        both(0.62, 0.1);
        tags.testa!.rotation.x += 0.35;
        break;
      case 'preso':
        both(-0.5, -0.35);
        tags.testa!.rotation.x -= 0.2;
        break;
    }
  };

  // ------------------------------------------------------------ dove

  const shore = (right: number, near: number) => {
    const [x, z] = [SHORE.x - near, SHORE.z + right];
    return v(x, d.heightAt(x, z), z);
  };

  /** l'auto rubata: dopo l'allarme ha i buchi, una gomma a terra e un faro solo */
  const car = () => {
    const m = stolenCar();
    if (m.tags.fari) m.tags.fari.visible = true;
    const g = new THREE.Group().add(m.group);
    if (!loud) return g;
    const spots: [number, number, number][] = [
      [1.25, 0.6, 1],
      [0.62, 0.52, 1],
      [0.35, 0.66, 1],
      [-0.2, 0.5, 1],
      [-0.75, 0.62, 1],
      [-1.3, 0.68, 1],
      [-1.6, 0.55, 1],
      [0.8, 0.6, -1],
      [0.1, 0.55, -1],
      [-0.5, 0.66, -1],
      [-1.4, 0.6, -1],
    ];
    // sulla lamiera vera, non dentro e non per aria
    g.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    for (const [x, y, side] of spots) {
      ray.set(v(x, y, side * 2), v(0, 0, -side));
      const hit = ray.intersectObject(m.group, true)[0];
      if (!hit) continue;
      const hole = assetMesh('foro-colpo', { variant: 'ferro' }).group;
      hole.position.copy(hit.point).z += side * 0.006;
      hole.rotation.y = -side * (Math.PI / 2);
      hole.scale.setScalar(1.5);
      g.add(hole);
    }
    m.group.rotation.x = 0.03;
    m.group.rotation.z = -0.02;
    return g;
  };

  /** una jeep della milizia coi lampeggianti accesi */
  const blink: { lamps: THREE.Object3D[]; light: PointLight; obj: THREE.Object3D }[] = [];
  const jeep = (x: number, z: number, yaw: number) => {
    const m = assetMesh('fuoristrada-milizia');
    m.group.position.set(x, d.heightAt(x, z), z);
    m.group.rotation.y = yaw;
    root.add(m.group);
    const light: PointLight = { pos: v(x, 2.6, z), col: v(0, 0, 0), range: 13, loose: true };
    lights.push(light);
    blink.push({ lamps: [m.tags.lampA!, m.tags.lampB!], light, obj: m.group });
    return m.group;
  };
  const officer = (x: number, z: number, yaw: number) => {
    const rig = makeOfficer();
    rig.group.position.set(x, d.heightAt(x, z), z);
    rig.group.rotation.y = yaw;
    root.add(rig.group);
    return rig;
  };
  const flash = () => {
    for (const [i, b] of blink.entries()) {
      const on = Math.floor(clock * 5 + i * 0.5) % 2;
      b.lamps[0]!.visible = !!on;
      b.lamps[1]!.visible = !on;
      b.light.pos.copy(b.obj.position).y += 2.6;
      b.light.col.set(on ? 0.5 : 2.2, 0.35, on ? 2.4 : 0.4);
    }
  };
  const puffs = (at: THREE.Vector3, dark: number, size: number) =>
    d.smoke.puff(at, {
      from: size * 0.5,
      to: size * 2.4,
      life: 2.6,
      vel: v((Math.random() - 0.5) * 0.6, 0.9, (Math.random() - 0.5) * 0.6),
      color: [dark, dark, dark * 0.97],
      thick: 0.95,
      whole: 0.75,
      lift: 0.5,
    });

  // ------------------------------------------------------------ le inquadrature

  /** la banca prima dell'alba: una guardia che si annoia, o la piazza piena */
  const bank = (): Shot => {
    const { x, z } = BANK_OUT.strada;
    const [door, y] = [v(x, 0, z), d.heightAt(x, z + 4)];
    const guards = loud
      ? [
          officer(x - 2.5, z + 4.5, 2.4),
          officer(x + 1.6, z + 3.6, -2.5),
          officer(x + 4.2, z + 7, 0.4),
        ]
      : [officer(x - 2, z + 3.2, Math.PI)];
    if (loud) {
      jeep(x - 6.5, z + 7, 0.5);
      jeep(x + 7, z + 8.5, 2.5);
    }
    let next = 0;
    return {
      secs: 5.5,
      from: v(x - 11, y + 2.2, z + 19),
      to: v(x - 7, y + 1.9, z + 14),
      look: door.clone().setY(y + 2.6),
      fov: 48,
      who: true,
      text: loud
        ? L(
            '«Centrale? Qui banca di Navi. Cioè, quello che resta.»',
            '“Control? Bank of Navi here. Well, what’s left of it.”',
            '«¿Central? Aquí el banco de Navi. Bueno, lo que queda.»',
          )
        : L(
            '«Qui banca di Navi. Tutto tranquillo, come sempre.»',
            '“Bank of Navi here. All quiet, as always.”',
            '«Aquí el banco de Navi. Todo tranquilo, como siempre.»',
          ),
      sound: () => (loud ? sfx.siren([x, 1, z + 8]) : sfx.chatter([x - 6, 1.5, z + 13])),
      tick(t) {
        flash();
        guards.forEach(({ tags }, i) => {
          if (loud) raiseArm(tags, 'd', i === 0 ? 2 : 1.2 + Math.sin(clock * 6 + i) * 0.5, 0.2);
          // uno sbadiglio, con la mano davanti
          else raiseArm(tags, 'd', t > 2 && t < 4 ? 2.05 : 0.05, t > 2 && t < 4 ? -0.4 : 0);
        });
        if (loud && t > next) {
          next = t + 0.16;
          puffs(v(x + (Math.random() - 0.5) * 5, y + 2.2 + Math.random() * 1.6, z + 3), 0.16, 1);
        }
      },
    };
  };

  /** l'auto sulla diga: tranquilla, o bucata e inseguita */
  const dam = (here: HeistMate[]): Shot => {
    // il piano della strada: il terreno lì sotto è il fondo del lago
    const { y } = DAM;
    const g = car();
    g.rotation.y = Math.PI;
    root.add(g);
    here.slice(0, 4).forEach((mate, i) => {
      const rig = makePuppetRig(mate.role ?? puppetRole(mate.job), true, mate.outfit);
      sitOn(rig, 'fuga', i);
      g.add(rig.group);
    });
    const fifth = here[4];
    const bike = fifth && assetMesh('moto-sidecar').group;
    if (bike) {
      const rig = makePuppetRig(fifth.role ?? puppetRole(fifth.job), true, fifth.outfit);
      sitOn(rig, 'moto', 0);
      bike.add(rig.group);
      bike.rotation.y = Math.PI;
      root.add(bike);
    }
    const beam: PointLight = {
      pos: v(0, 0, 0),
      col: loud ? v(0.9, 0.8, 0.55) : v(1.9, 1.7, 1.2),
      range: 24,
      dir: v(-1, -0.12, 0).normalize(),
      cone: 0.8,
    };
    lights.push(beam);
    const chase = loud ? [jeep(330, DAM.z, Math.PI), jeep(336, DAM.z + 2.8, Math.PI)] : [];
    const look = v(DAM.from, y + 0.8, DAM.z);
    const speed = loud ? 14 : 9.5;
    let next = 0;
    return {
      secs: 5.5,
      from: DAM.cam.clone().setY(y + 1.25),
      to: DAM.cam
        .clone()
        .add(v(-5, 0, 0))
        .setY(y + 1.1),
      look,
      fov: 42,
      text: RIDE[here.length - 1]![loud ? 1 : 0](),
      sound: () => {
        hour = 6.05;
        if (loud) sfx.siren([DAM.cam.x + 6, 1, DAM.z]);
      },
      tick(t) {
        const weave = loud ? Math.sin(t * 2.6) * 0.55 : 0;
        const x = DAM.from - (loud ? 17 : 28) - speed * t;
        g.position.set(x, y + (loud ? Math.abs(Math.sin(t * 13)) * 0.03 : 0), DAM.z + weave);
        g.rotation.y = Math.PI + (loud ? Math.cos(t * 2.6) * 0.09 : 0);
        bike?.position.set(x + 6.5, y, DAM.z + 0.5 - weave * 0.6);
        chase.forEach((c, i) => {
          const back = x + 10 + i * 5.5 + t * 0.5;
          c.position.set(back, y, DAM.z + (i ? 2.9 : 0) + Math.sin(t * 2 + i) * 0.3);
        });
        beam.pos.set(x - 2.4, y + 0.7, DAM.z + weave);
        // inseguita: nell'inquadratura ci stanno anche loro
        look.set(x + (loud ? 4.5 : 0.5), y + 0.75, DAM.z);
        flash();
        if (loud && t > next) {
          next = t + 0.09;
          puffs(v(x - 1.3, y + 1, DAM.z + weave), 0.3, 0.45);
        }
      },
    };
  };

  /** quello che si vede sulla riva dietro la banda */
  const dressShore = (h: HeistResult, n: number) => {
    const g = car();
    g.position.copy(shore(0.2, -2.3));
    g.rotation.y = -Math.PI / 2 + 0.3;
    root.add(g);
    const bags = Math.min(5, Math.max(1, Math.ceil(h.loads / 4)));
    for (let i = 0; i < bags; i++) {
      const b = assetMesh('borsone', { variant: 'pieno' }).group;
      b.position.copy(shore(-1.9 + i * 0.75, -1.05 - (i % 2) * 0.25));
      b.rotation.y = i * 1.3;
      root.add(b);
    }
    if (h.samovar) {
      // sulla sua cassa in fondo alla fila, come uno della banda: davanti coprirebbe i vestiti
      const crate = assetMesh('cassa-vodka', { variant: 'chiusa' }).group;
      const s = assetMesh('samovar-oro').group;
      crate.position.copy(shore((loud ? LOUD : QUIET)[n - 1]!.at(-1)![0] + 0.95, 0.5));
      crate.updateMatrixWorld(true);
      s.position.copy(crate.position).y = new THREE.Box3().setFromObject(crate).max.y;
      s.rotation.y = Math.PI;
      root.add(crate, s);
    }
    // di spalle c'è il sole: un po' di luce sulle facce, come i fari di un'altra auto
    lights.push(
      { pos: shore(-1.5, 6).add(v(0, 2.6, 0)), col: v(1.7, 1.38, 1), range: 13 },
      { pos: shore(2.4, 5).add(v(0, 1.6, 0)), col: v(1, 0.84, 0.66), range: 11 },
    );
    return g;
  };

  /** un ritratto: dai piedi alla testa, perché si vedano i vestiti */
  const portrait = (a: Actor, secs: number, i: number): Shot => {
    const low = a.act === 'seduto' || a.act === 'sfinito';
    const at = a.obj.position.clone();
    const lean = a.yaw + (i % 2 ? 0.28 : -0.28);
    const to = v(-Math.sin(lean), 0, -Math.cos(lean));
    // le bande nere coprono sopra e sotto: ci devono stare cappello e giacca, e all'inizio le scarpe
    const mid = low ? 1.1 : 1.26;
    const job = a.mate.job;
    return {
      secs,
      from: at
        .clone()
        .addScaledVector(to, 3.7)
        .add(v(0, 0.85, 0)),
      to: at
        .clone()
        .addScaledVector(to, 3.05)
        .add(v(0, mid + 0.1, 0)),
      look: at.clone().add(v(0, low ? 0.7 : 0.8, 0)),
      then: at.clone().add(v(0, mid, 0)),
      fov: 38,
      who: true,
      name: job ? `${a.mate.name} · ${pick(HEIST_ROLE_INFO[job].name)}` : a.mate.name,
      text: job ? LINES[job][loud ? 1 : 0]() : '',
      sound: () => (hour = 6.35),
    };
  };

  /** chi non è tornato: con la milizia davanti alla banca, o steso nell'erba */
  const missing = (mate: HeistMate, i: number): Shot => {
    const name = mate.name;
    if (mate.out === 'morto') {
      const at = shore(5.5 + i * 1.6, 1.5);
      actors.push(actor(mate, at, FACING, 'steso', i));
      const flower = assetMesh('fiori-campo').group;
      flower.position.copy(at).add(v(0, 0, 1));
      root.add(flower);
      lights.push({ pos: at.clone().add(v(0, 2.4, 0.6)), col: v(1, 0.85, 0.65), range: 6 });
      return {
        secs: 3.4,
        from: at.clone().add(v(0.2, 3.7, 0.25)),
        to: at.clone().add(v(0.3, 3.1, 0.05)),
        look: at.clone().add(v(1, 0.1, 0)),
        fov: 46,
        name,
        text: L(
          'Non ce l’ha fatta. Fino a domattina, almeno.',
          'Didn’t make it. Not until tomorrow morning, anyway.',
          'No ha sobrevivido. Al menos hasta mañana.',
        ),
      };
    }
    const { x, z } = BANK_OUT.strada;
    const [px, pz] = [x - 9.5 - i * 1.4, z + 9];
    const at = v(px, d.heightAt(px, pz), pz);
    actors.push(actor(mate, at, Math.PI + 0.2, 'preso', i));
    const cop = officer(px + 0.75, pz - 0.35, Math.PI + 0.35);
    raiseArm(cop.tags, 'd', 1.1, -0.35);
    lights.push({ pos: at.clone().add(v(-0.6, 2.2, 3)), col: v(1.3, 1.15, 0.9), range: 8 });
    return {
      secs: 3.4,
      from: at.clone().add(v(-0.5, 0.8, 2.9)),
      to: at.clone().add(v(-0.2, 1.35, 2.75)),
      look: at.clone().add(v(0.15, 0.7, 0)),
      then: at.clone().add(v(0.15, 1.2, 0)),
      fov: 38,
      who: true,
      name,
      text: L(
        '«Salutatemi lo Zio Tolea. E portate le sigarette.»',
        '“Say hi to Uncle Tolea. And bring cigarettes.”',
        '«Saludad al tío Tolea. Y traed tabaco.»',
      ),
      sound: () => {
        hour = 5.75;
        sfx.cuffs([at.x, 1, at.z]);
      },
      tick: flash,
    };
  };

  const together = (h: HeistResult, n: number, hood: THREE.Group): Shot[] => {
    const wide = 3.5 + n * 0.42;
    const eye = shore(-0.5, wide).add(v(0, 1.35, 0));
    const mid = shore(0, 0).add(v(0, 1.02, 0));
    let next = 0;
    const steam = (t: number) => {
      if (!loud || t < next) return;
      next = t + 0.14;
      puffs(hood.localToWorld(v(1.35, 0.95, 0)), 0.62, 0.4);
    };
    const text = h.samovar
      ? loud
        ? L(
            'Il samovar d’oro non ha un graffio. L’auto sì.',
            'Not a scratch on the golden samovar. The car’s another story.',
            'El samovar de oro no tiene ni un rasguño. El coche sí.',
          )
        : L(
            'Col samovar d’oro il tè viene uguale. Però che tè.',
            'Tea from a golden samovar tastes the same. But what a tea.',
            'Con el samovar de oro el té sabe igual. Pero menudo té.',
          )
      : loud
        ? L(
            'Domani ne parlano tutti i giornali. Speriamo senza foto.',
            'It’ll be in every paper tomorrow. Hopefully without pictures.',
            'Mañana saldrá en todos los periódicos. Ojalá sin fotos.',
          )
        : L(
            'Il primo che lo racconta in giro paga da bere.',
            'First one to tell anybody buys the drinks.',
            'El primero que lo cuente paga las copas.',
          );
    return [
      {
        secs: 4.6,
        from: shore(-2.2, wide + 0.9).add(v(0, 1.7, 0)),
        to: eye,
        look: mid,
        fov: 42,
        text,
        sound: () => {
          hour = 6.35;
          if (loud) sfx.honk(shore(0, 0).toArray());
        },
        tick: steam,
      },
      {
        // la foto
        secs: 3.2,
        from: eye,
        to: eye,
        look: mid,
        fov: 42,
        text: '',
        stamp: loud
          ? L('COLPO RUMOROSO', 'LOUD AND PROUD', 'GOLPE A LO GRANDE')
          : L('COLPO PULITO', 'CLEAN JOB', 'GOLPE LIMPIO'),
        sound: () => {
          frozen = true;
          document.body.classList.add('flash');
          sfx.pickClick();
        },
      },
    ];
  };

  return {
    get on() {
      return cut.on;
    },
    /** che ora è nella scena */
    get hour() {
      return cut.on ? hour : null;
    },
    lights,
    start(h: HeistResult, done: () => void) {
      const team = h.team ?? [];
      const here = team.filter((m) => !m.out).slice(0, 5);
      if (!h.won || !here.length) return done();
      clean();
      after = done;
      loud = h.loud;
      hour = 5.7;
      frozen = false;
      blink.length = 0;
      clock = acc = 0;
      // chi guida davanti
      here.sort((a, b) => +(b.job === 'autista') - +(a.job === 'autista'));
      d.scene.add(root);
      d.street.visible = false;
      document.body.classList.add('finale');
      const n = here.length;
      actors = (loud ? LOUD : QUIET)[n - 1]!.map(([right, near, turn, act], i) =>
        actor(here[i]!, shore(right, near), FACING + turn, act, i),
      );
      const faces = [...actors];
      for (const a of actors) pose(a);
      const hood = dressShore(h, n);
      root.updateMatrixWorld(true);
      const secs = [5, 3.8, 3.2, 2.8, 2.5][n - 1]!;
      cut.start(
        [
          bank(),
          dam(here),
          ...faces.map((a, i) => portrait(a, secs, i)),
          ...team.filter((m) => m.out).map(missing),
          ...together(h, n, hood),
        ],
        !!localStorage.getItem(seenKey(loud)),
      );
      music = createHeistMusic();
    },
    stop() {
      if (cut.stop()) clean();
    },
    update(dt: number) {
      if (!cut.on) return;
      music?.update(loud);
      if (!frozen) {
        clock += dt;
        acc += dt;
        if (acc >= STEP) {
          acc %= STEP;
          for (const a of actors) pose(a);
        }
      }
      cut.update(dt);
    },
  };
}

/** senza ruolo della notte: la faccia del suo ruolo nel colpo */
const puppetRole = (job?: HeistRole): Role | null => (job === 'hacker' ? 'fred' : (job ?? null));
