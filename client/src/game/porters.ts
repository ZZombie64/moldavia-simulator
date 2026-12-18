import * as THREE from 'three';
import { L } from '@game/shared';
import { assetMesh } from '../assets';
import type { Stairwell } from '../world/city/building';
import type { Physics } from '../world/physics';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import { SEATED, placed, type ShotTarget } from '../combat/shooting';

// La scala con la portinaia (docs/design.md, «Tipi di scala»): nella guardiola a vetri ai piedi della scala, sveglia
// tutta la notte a turni. Sonnecchia (la testa giù), si sveglia e guarda le scale; se quando è sveglia vede qualcuno
// della banda nell'ingresso o sulle prime rampe, alza la cornetta e il server chiama la milizia dopo qualche secondo
// (room.porter). I turni vengono dall'ora della notte, uguali per tutti; chi vede lo decide il client di chi è visto,
// come per gli abitanti. Il palazzo con la portinaia è fisso nella pianta (pianta.json, "scala").
// Da sveglia vede solo dentro l'androne (non la strada oltre il portone); quando sonnecchia russa piano, e dal portone
// si sente: è il momento di entrare (Davide, 18 dicembre: prima ti vedeva già dal marciapiede, e non si capiva quando).
// Si può colpire (ShotHit «porter», corpo «portinaia:<bi>»): giù dalla sedia, ragdoll come gli altri; a terra non vede
// e non chiama più, e se stava facendo il numero la milizia non arriva (server/room.ts).

/** un giro: sveglia per AWAKE secondi, poi sonnecchia fino a CYCLE [proposta] */
const CYCLE = 75;
const AWAKE = 25;
/** fin dove vede, e chinati (piano) fin dove ti nota */
const SIGHT = 9;
const SIGHT_CROUCH = 3;
/** mezzo angolo della vista dall'angolo del vetro (cos 80°): la scala e il portone, non dietro la guardiola */
const VIEW_COS = Math.cos((80 * Math.PI) / 180);
/** quanto in alto guarda: l'ingresso e la prima rampa */
const SIGHT_UP = 3.2;
/** ogni quanto russa quando sonnecchia (secondi): da fuori si sente quando è il momento di entrare */
const SNORE_EVERY = 3.2;

interface Porter {
  bi: number;
  seat: THREE.Vector3;
  phone: THREE.Vector3;
  /** dove guarda (dalla sedia verso l'angolo del vetro), in piano */
  look: THREE.Vector3;
  eye: THREE.Vector3;
  phase: number;
  obj: THREE.Object3D;
  head: THREE.Object3D | null;
  armR: THREE.Object3D | null;
  /** ha alzato la cornetta (per tutti, dal messaggio del server) */
  calling: boolean;
  /** l'ultima volta che ha russato (secondi della notte) */
  snored: number;
  /** colpita: il ragdoll al posto del modello seduto */
  down: Ragdoll | null;
}

export interface PorterDeps {
  scene: THREE.Scene;
  phys: Physics;
  wells: Stairwell[];
  /** secondi dall'inizio della notte */
  clock(): number;
  /** c'è un muro fra due punti */
  blocked(a: THREE.Vector3, b: THREE.Vector3): boolean;
  /** il palazzo è aperto stanotte (openTonight): se no la portinaia non c'è, il portone è chiuso */
  isOpen(bi: number): boolean;
  /** dentro un palazzo: dal vetro vede l'androne, non la strada oltre il portone aperto */
  indoors(x: number, z: number): boolean;
  /** russa piano, lì dov'è (solo il suono) */
  snore(at: THREE.Vector3): void;
}

export function createPorters(d: PorterDeps) {
  const list: Porter[] = [];
  for (const w of d.wells) {
    if (!w.porter) continue;
    const m = assetMesh('portinaia', { variant: 'seduta' });
    // seduta al banco, guarda fuori dal vetro: il davanti del modello è −z, il vetro della guardiola guarda −x
    m.group.position.copy(w.porter.seat);
    m.group.rotation.y = w.porter.yaw - Math.PI / 2;
    d.scene.add(m.group);
    // guarda dalla sedia verso l'angolo del vetro: la scala da una parte, il portone dall'altra
    const look = w.porter.eye.clone().sub(w.porter.seat).setY(0).normalize();
    list.push({
      bi: w.bi,
      seat: w.porter.seat.clone(),
      phone: w.porter.phone.clone(),
      look,
      // gli occhi appena fuori dal vetro (il vetro è solido e fermerebbe lo sguardo), verso il portone
      eye: w.porter.eye.clone(),
      // ogni palazzo il suo giro
      phase: (w.bi * 37) % CYCLE,
      obj: m.group,
      head: m.tags['testa'] ?? null,
      armR: m.tags['braccio-d'] ?? null,
      calling: false,
      snored: 0,
      down: null,
    });
  }
  /** verso dove guarda, come yaw (il davanti delle persone è −z) */
  const yawOf = (p: Porter) => Math.atan2(-p.look.x, -p.look.z);
  const awake = (p: Porter, t: number) => p.calling || (t + p.phase) % CYCLE < AWAKE;
  const tmp = new THREE.Vector3();

  return {
    list,
    /** sveglia adesso? (per le prove e per la scritta) */
    awake: (bi: number) => {
      const p = list.find((x) => x.bi === bi);
      return !!p && awake(p, d.clock());
    },
    /**
     * Ogni fotogramma: la testa che ciondola o si alza, e se sono visto. Restituisce il palazzo della portinaia che mi
     * ha appena visto (una volta), o null
     */
    update(me: THREE.Vector3, crouching: boolean, gone: boolean): number | null {
      const t = d.clock();
      let seen: number | null = null;
      for (const p of list) {
        p.down?.update(1 / 60);
        p.obj.visible = d.isOpen(p.bi) && !p.down;
        if (!p.obj.visible) continue;
        const up = awake(p, t);
        if (p.head) {
          // sveglia: dritta, gira un po' la testa verso le scale; sonnecchia: giù, col respiro
          p.head.rotation.x = up ? 0 : 0.55 + Math.sin(t * 0.8 + p.bi) * 0.06;
          p.head.rotation.y = up ? Math.sin(t * 0.4 + p.bi) * 0.5 : 0;
        }
        // la cornetta all'orecchio
        if (p.armR) p.armR.rotation.x = p.calling ? -2.4 : 0;
        // sonnecchia: russa, e chi è al portone lo sente
        if (!up && !p.down && t - p.snored > SNORE_EVERY) {
          p.snored = t;
          d.snore(p.seat.clone().setY(p.seat.y + 1.2));
        }
        if (!up || p.calling || p.down || gone || seen !== null) continue;
        // il portone aperto non è una finestra sulla strada: vede solo chi è già dentro
        if (!d.indoors(me.x, me.z)) continue;
        tmp.copy(me).sub(p.eye);
        const dy = me.y - p.seat.y;
        if (dy < -0.5 || dy > SIGHT_UP) continue;
        const flat = Math.hypot(tmp.x, tmp.z);
        if (flat > (crouching ? SIGHT_CROUCH : SIGHT)) continue;
        if ((tmp.x * p.look.x + tmp.z * p.look.z) / Math.max(flat, 1e-3) < VIEW_COS) continue;
        const head = me.clone().setY(me.y + (crouching ? 1.0 : 1.5));
        if (d.blocked(p.eye, head)) continue;
        seen = p.bi;
      }
      return seen;
    },
    /** chi si può colpire: seduta al banco, o a terra ma ancora viva */
    targets(dead: (key: string) => boolean): ShotTarget[] {
      return list.flatMap((p): ShotTarget[] => {
        if (!d.isOpen(p.bi)) return [];
        if (p.down)
          return dead(`portinaia:${p.bi}`)
            ? []
            : [{ hit: { who: 'porter', bi: p.bi }, parts: p.down.capsules(), slack: 0.25 }];
        return [
          {
            hit: { who: 'porter', bi: p.bi },
            parts: placed(SEATED, p.seat.clone().setY(p.seat.y + 0.42), yawOf(p)),
          },
        ];
      });
    },
    /** il ragdoll di lei a terra */
    rag: (bi: number) => list.find((x) => x.bi === bi)?.down ?? null,
    /** va giù (colpita, o già a terra per chi arriva dopo): al posto del modello seduto, il ragdoll */
    drop(bi: number, push: (at: THREE.Vector3) => THREE.Vector3 = () => new THREE.Vector3()) {
      const p = list.find((x) => x.bi === bi);
      if (!p) return null;
      if (p.down) return p.down;
      const feet = p.seat.clone();
      // il ragdoll è una nonna del quartiere (il modello della portinaia non è a pezzi)
      p.down = createRagdoll(
        d.phys,
        d.scene,
        feet,
        yawOf(p),
        { person: 'nonna' },
        push(feet.clone()),
      );
      p.obj.visible = false;
      p.calling = false;
      return p.down;
    },
    /** il server dice che ha alzato la cornetta: lo vedono tutti */
    calling(bi: number) {
      const p = list.find((x) => x.bi === bi);
      if (p) p.calling = true;
      return p?.phone ?? null;
    },
    /** le scritte */
    lines: {
      seen: () =>
        L(
          'La portinaia ti ha visto dal vetro: alza la cornetta e fa il numero della milizia!',
          'The concierge spotted you through the glass: she picks up the phone and dials the militia!',
        ),
      other: (name: string) =>
        L(
          `La portinaia ha visto ${name}: sta chiamando la milizia.`,
          `The concierge spotted ${name}: she is calling the militia.`,
        ),
    },
    dispose() {
      for (const p of list) {
        p.obj.removeFromParent();
        p.down?.dispose();
      }
    },
  };
}
