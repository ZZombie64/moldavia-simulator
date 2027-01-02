import * as THREE from 'three';
import { GARAGE_DOOR, ITEMS, L, wishPrice, WISH_NIGHTS, type ItemKind } from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import { createWobble } from '../characters/wobble';
import { gesture, mix, pulse, speak } from '../npc/acting';
import { sigh, SLOW, slump, TIRED, yawn } from '../npc/filippWalk';
import { createCutscene, type Shot } from './cutscene';

// La mini scena di Filipp [chiesta da Phil, 2 gennaio; testi e inquadrature: proposta]: la mattina che cerca qualcosa viene al
// garage di persona, scazzato e pigro com'è, attacca il biglietto alla stash e se ne va. Una volta a settimana al massimo
// (shared/src/wish.ts). Ognuno la vede chiudendo il resoconto, e si salta con un tasto; il ritorno a piedi invece è fuori
// dalla scena, per strada (npc/filippWalk.ts).

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TALL = 1.5;

export function createFilippVisit(d: {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** il biglietto alla stash (garage/wishNote.ts): compare quando lo attacca */
  note: { hide(on: boolean): void; spot(): { at: THREE.Vector3; out: THREE.Vector3 } };
  /** il Filipp vero, e chi sta nel garage: durante la scena non si vedono */
  hide(on: boolean): void;
  /** finita, saltata o interrotta */
  seen(): void;
  done(): void;
}) {
  const body = new THREE.Group();
  let tags: Record<string, THREE.Group> = {};
  let wobble: ReturnType<typeof createWobble> | null = null;
  /** la strada che sta facendo, e a che metro è */
  let path: THREE.Vector3[] = [];
  let gone = 0;
  let yaw = 0;
  let clock = 0;
  let pinned = false;

  const clean = () => {
    if (!wobble) return;
    body.removeFromParent();
    body.clear();
    wobble = null;
    d.note.hide(false);
    d.hide(false);
    d.seen();
  };
  const cut = createCutscene(d.camera, () => {
    clean();
    d.done();
  });

  const put = (...way: THREE.Vector3[]) => {
    path = way;
    gone = 0;
    const [a, b] = way as [THREE.Vector3, THREE.Vector3?];
    body.position.copy(a);
    if (b) yaw = Math.atan2(a.x - b.x, a.z - b.z);
  };
  /** un passo lungo la strada, poi si gira verso `face`; torna vero quando è fermo */
  const step = (dt: number, face?: THREE.Vector3) => {
    clock += dt;
    gone += SLOW * dt;
    let left = gone;
    let to = face;
    let still = true;
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1]!, path[i]!];
      const len = a.distanceTo(b);
      body.position.lerpVectors(a, b, Math.min(1, left / len));
      if (left < len) {
        to = b;
        still = false;
        break;
      }
      left -= len;
    }
    if (to) {
      const want = Math.atan2(body.position.x - to.x, body.position.z - to.z);
      const off = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
      yaw += off * (1 - Math.exp(-dt * 5));
    }
    body.rotation.y = yaw;
    wobble!.update(dt, body.position, yaw, still ? 0 : SLOW);
    return still;
  };

  function shots(kind: ItemKind): Shot[] {
    const { at: note, out } = d.note.spot();
    const { x, z } = GARAGE_DOOR;
    const side = v(-out.z, 0, out.x);
    const stand = note.clone().addScaledVector(out, 0.55).setY(0);
    // il corridoio fra il ponte e il muro, davanti allo scaffale
    const lane = Math.max(stand.x, x + 2.05);
    const lens = v(lane + 0.1, 1.5, stand.z + 1.75);
    const face = stand.clone().setY(1.36);
    return [
      {
        secs: 5.6,
        from: v(x + 1.1, 1.75, z - 5.0),
        to: v(x + 0.9, 1.6, z - 4.6),
        look: v(x, 1.25, z - 0.4),
        then: v(x, 1.2, z - 1.6),
        who: true,
        name: 'FILIPP',
        text: L(
          '«Uff… Cento metri a piedi. Cento. Di mattina.»',
          '“Ugh… A hundred metres on foot. A hundred. In the morning.”',
          '«Uf… Cien metros a pie. Cien. Por la mañana.»',
        ),
        sound: () => put(v(x, 0, z + 1.6), v(x, 0, z - 2.3)),
        tick(t, dt) {
          step(dt);
          slump(tags, 1, clock);
          gesture(tags, 'schiena', pulse(t - 2.6, 20, 2.4), t);
        },
      },
      {
        secs: 6,
        from: lens.clone(),
        to: lens.clone().add(v(0, -0.04, -0.25)),
        look: face,
        fov: 46,
        who: true,
        name: 'FILIPP',
        text: L(
          `«Mi serve questo: ${ITEMS[kind].name}. ${wishPrice(kind)} lei. Andateci voi, io ho già camminato.»`,
          `“I need this: ${ITEMS[kind].name}. ${wishPrice(kind)} lei. You go, I’ve done my walking.”`,
          `«Necesito esto: ${ITEMS[kind].name}. ${wishPrice(kind)} lei. Id vosotros, yo ya he andado.»`,
        ),
        sound: () => put(stand),
        tick(t, dt) {
          step(dt, lens);
          slump(tags, 0.5, clock);
          // di malavoglia: una mano sola, e in fondo uno sbadiglio
          speak(tags, 0.55 * pulse(t, 20, 3.8), t * 0.7);
          yawn(tags, pulse(t - 4, 20, 1.9));
        },
      },
      {
        secs: 5,
        from: note
          .clone()
          .addScaledVector(out, 1.25)
          .addScaledVector(side, 0.75)
          .add(v(0, 0.3, 0)),
        to: note
          .clone()
          .addScaledVector(out, 0.95)
          .addScaledVector(side, 0.6)
          .add(v(0, 0.18, 0)),
        look: note.clone(),
        fov: 52,
        who: true,
        name: 'FILIPP',
        text: L(
          `«È scritto qui. ${WISH_NIGHTS} notti. Non fatemi tornare.»`,
          `“It’s written here. ${WISH_NIGHTS} nights. Don’t make me come back.”`,
          `«Está escrito aquí. ${WISH_NIGHTS} noches. No me hagáis volver.»`,
        ),
        sound() {
          put(stand.clone().addScaledVector(side, -0.25));
          yaw = Math.atan2(out.x, out.z);
        },
        tick(t, dt) {
          step(dt, note);
          // lo sbatte lì con una manata, poi il braccio ricade
          const up = pulse(t, 20, 2.1);
          mix(tags['braccio-d'], up, 1.5, 0, 0.12);
          mix(tags['avambraccio-d'], up, 0.45, 0, 0);
          slump(tags, 1 - up, clock);
          sigh(tags, pulse(t - 2.4, 20, 1.6));
          if (pinned || t < 1.1) return;
          pinned = true;
          d.note.hide(false);
          sfx.slap(note.toArray());
        },
      },
      {
        secs: 5.4,
        from: v(x + 1.0, 1.6, z - 4.9),
        to: v(x + 0.7, 1.65, z - 4.3),
        look: v(x, 1.2, z - 1),
        then: v(x, 1.15, z + 1.5),
        who: true,
        name: 'FILIPP',
        text: L(
          '«E adesso pure il ritorno. Che vita.»',
          '“And now all the way back. What a life.”',
          '«Y ahora encima la vuelta. Qué vida.»',
        ),
        sound() {
          put(v(x, 0, z - 2.4), v(x, 0, z + 2.6));
          sfx.doze('grunt', [x, TALL, z - 2], true);
        },
        tick(t, dt) {
          step(dt);
          slump(tags, 1, clock);
          gesture(tags, 'gratta', pulse(t - 0.8, 20, 2.4), 1.2 + t * 0.3);
        },
      },
    ];
  }

  return {
    get on() {
      return cut.on;
    },
    update: cut.update,
    /** interrotta: si è aperta una schermata, o è cominciata la notte */
    stop() {
      if (cut.stop()) clean();
    },
    play(kind: ItemKind) {
      const m = assetMesh('filipp-rotonov');
      tags = m.tags;
      body.add(m.group);
      d.scene.add(body);
      wobble = createWobble(tags, undefined, TIRED);
      pinned = false;
      clock = 0;
      d.note.hide(true);
      d.hide(true);
      cut.start(shots(kind));
    },
  };
}
