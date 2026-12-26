import * as THREE from 'three';
import { createIdler } from '../npc/acting';
import { L, mulberry32, placeAt, placeOfKeeper, vintnerAt, type PlaceId } from '@game/shared';
import { assetMesh } from '../assets';
import { raiseArm } from '../assets/gente';
import type { Stairwell } from '../world/city/building';
import type { Physics } from '../world/physics';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import { SEATED, placed, type ShotTarget } from '../combat/shooting';
import { AWAKE, CYCLE, alertness, createDozer, dozeAt, dozeSounds, type DozeSound } from './doze';

// La scala con la portinaia (docs/design.md, «Tipi di scala»): nella guardiola a vetri ai piedi della scala, sveglia
// tutta la notte a turni. Sonnecchia (la testa giù), si sveglia e guarda le scale; se quando è sveglia vede qualcuno
// della banda nell'ingresso o sulle prime rampe, alza la cornetta e il server chiama la milizia dopo qualche secondo
// (room.porter). I turni vengono dall'ora della notte, uguali per tutti; chi vede lo decide il client di chi è visto,
// come per gli abitanti. Il palazzo con la portinaia è fisso nella pianta (pianta.json, "scala").
// Da sveglia vede solo dentro l'androne (non la strada oltre il portone); quando sonnecchia russa piano, e dal portone
// si sente: è il momento di entrare (Davide, 18 dicembre: prima ti vedeva già dal marciapiede, e non si capiva quando).
// Com'è messa mentre dorme, il preavviso prima che si svegli e i versi che fa: doze.ts.
// Si può colpire (ShotHit «porter», corpo «portinaia:<bi>»): giù dalla sedia, ragdoll come gli altri; a terra non vede
// e non chiama più, e se stava facendo il numero la milizia non arriva (server/room.ts).

// Lo stesso fanno i custodi di municipio, chiesa e mercato di Navi (npc/places.ts, keepers) e il vignaiolo che dorme nella
// sua cantina (game/annexes.ts): cambia chi è e come chiama.

/** fin dove vede, e chinati (piano) fin dove ti nota */
const SIGHT = 9;
const SIGHT_CROUCH = 3;
/** mezzo angolo della vista dall'angolo del vetro (cos 80°): la scala e il portone, non dietro la guardiola */
const VIEW_COS = Math.cos((80 * Math.PI) / 180);
/** quanto in alto guarda: l'ingresso e la prima rampa */
const SIGHT_UP = 3.2;

interface Porter {
  bi: number;
  seat: THREE.Vector3;
  phone: THREE.Vector3;
  /** dove guarda (dalla sedia verso l'angolo del vetro), in piano */
  look: THREE.Vector3;
  eye: THREE.Vector3;
  phase: number;
  /** un custode (di Navi, o il vignaiolo nella sua cantina): il posto che sorveglia, e che persona è */
  within?: (x: number, z: number) => boolean;
  person: { id?: string; person: string; rnd?: () => number };
  obj: THREE.Object3D;
  tags: Record<string, THREE.Object3D>;
  idle: ReturnType<typeof createIdler>;
  /** la posa di chi dorme, si sveglia o si addormenta, sopra quella di idle */
  doze: ReturnType<typeof createDozer>;
  /** voce da uomo (i custodi, il vignaiolo) */
  man: boolean;
  /** ha alzato la cornetta (per tutti, dal messaggio del server) */
  calling: boolean;
  /** fin dove del giro sono già partiti i versi (secondi) */
  heard: number;
  /** colpita: il ragdoll al posto del modello seduto */
  down: Ragdoll | null;
}

export interface PorterDeps {
  scene: THREE.Scene;
  phys: Physics;
  wells: (Pick<Stairwell, 'bi' | 'porter'> & {
    place?: PlaceId;
    within?: (x: number, z: number) => boolean;
    kind?: string;
  })[];
  /** secondi dall'inizio della notte */
  clock(): number;
  /** c'è un muro fra due punti */
  blocked(a: THREE.Vector3, b: THREE.Vector3): boolean;
  /** il palazzo è aperto stanotte (openTonight): se no la portinaia non c'è, il portone è chiuso */
  isOpen(bi: number): boolean;
  /** dentro un palazzo: dal vetro vede l'androne, non la strada oltre il portone aperto */
  indoors(x: number, z: number): boolean;
  /** il verso di chi dorme o si sta svegliando, lì dov'è (solo il suono) */
  sound(kind: DozeSound, at: THREE.Vector3, man: boolean): void;
}

export function createPorters(d: PorterDeps) {
  const list: Porter[] = [];
  for (const w of d.wells) {
    if (!w.porter) continue;
    const seed = () => mulberry32(w.bi * 97);
    const m = w.kind
      ? assetMesh('persona', { variant: w.kind, rnd: seed(), n: 0.45 })
      : assetMesh('portinaia');
    // seduta al banco, guarda fuori dal vetro: il davanti del modello è −z, il vetro della guardiola guarda −x
    m.group.position.copy(w.porter.seat);
    m.group.rotation.y = w.porter.yaw - Math.PI / 2;
    d.scene.add(m.group);
    // guarda dalla sedia verso l'angolo del vetro: la scala da una parte, il portone dall'altra
    const look = w.porter.eye.clone().sub(w.porter.seat).setY(0).normalize();
    // prima di createIdler, che si segna la posa di partenza
    const doze = createDozer(m.tags, !w.kind);
    list.push({
      bi: w.bi,
      seat: w.porter.seat.clone(),
      phone: w.porter.phone.clone(),
      look,
      // gli occhi appena fuori dal vetro (il vetro è solido e fermerebbe lo sguardo), verso il portone
      eye: w.porter.eye.clone(),
      // ogni palazzo il suo giro
      phase: (w.bi * 37) % CYCLE,
      within: w.within ?? (w.place && ((x, z) => placeAt(x, z) === w.place)),
      person: w.kind ? { person: w.kind, rnd: seed() } : { id: 'portinaia', person: '' },
      obj: m.group,
      tags: m.tags,
      idle: createIdler(m.tags),
      doze,
      man: !!w.kind,
      calling: false,
      heard: Infinity,
      down: null,
    });
  }
  /** verso dove guarda, come yaw (il davanti delle persone è −z) */
  const yawOf = (p: Porter) => Math.atan2(-p.look.x, -p.look.z);
  const awake = (p: Porter, t: number) => p.calling || (t + p.phase) % CYCLE < AWAKE;
  /** i versi da quelli già partiti fino al secondo u del suo giro */
  const speak = (p: Porter, u: number) => {
    // al telefono, a giro nuovo o dopo un buco (chi era in macchina) si riparte da qui
    if (!p.calling && u > p.heard && u - p.heard < 0.5)
      for (const kind of dozeSounds(p.heard, u))
        d.sound(kind, p.seat.clone().setY(p.seat.y + 1.2), p.man);
    p.heard = u;
  };
  const tmp = new THREE.Vector3();

  return {
    list,
    /** sveglia adesso? (per le prove e per la scritta) */
    awake: (bi: number) => {
      const p = list.find((x) => x.bi === bi);
      return !!p && awake(p, d.clock());
    },
    /**
     * Ogni fotogramma: come dorme o si sveglia (doze.ts), e se sono visto. Restituisce il palazzo della portinaia che
     * mi ha appena visto (una volta), o null
     */
    update(me: THREE.Vector3, crouching: boolean, gone: boolean): number | null {
      const t = d.clock();
      let seen: number | null = null;
      for (const p of list) {
        p.down?.update(1 / 60);
        p.obj.visible = (!!p.within || d.isOpen(p.bi)) && !p.down;
        if (!p.obj.visible) continue;
        const up = awake(p, t);
        p.idle(1 / 60, t, p.bi, { x: p.seat.x, z: p.seat.z, yaw: p.obj.rotation.y, asleep: !up });
        const u = (t + p.phase) % CYCLE;
        // sveglia: dritta, gira un po' la testa verso le scale; se no la posa del sonno
        p.tags.testa?.rotation.set(
          0,
          Math.sin(t * 0.4 + p.bi) * 0.5 * (p.calling ? 1 : alertness(u)),
          0,
        );
        p.doze(p.calling ? null : dozeAt(u, Math.floor((t + p.phase) / CYCLE)));
        // la cornetta all'orecchio
        if (p.calling) raiseArm(p.tags, 'd', 2.2);
        speak(p, u);
        if (!up || p.calling || p.down || gone || seen !== null) continue;
        // il portone aperto non è una finestra sulla strada: vede solo chi è già dentro
        if (!(p.within ?? d.indoors)(me.x, me.z)) continue;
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
        if (!p.within && !d.isOpen(p.bi)) return [];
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
      p.down = createRagdoll(d.phys, d.scene, feet, yawOf(p), p.person, push(feet.clone()));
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
      seen: (bi: number) => {
        if (vintnerAt(bi))
          return L(
            'Il vignaiolo ti ha visto: urla «Al ladro!», e mezza via corre al telefono!',
            'The winemaker saw you: he yells “Thief!”, and half the street runs for the phone!',
            'El viticultor te ha visto: grita «¡Al ladrón!», ¡y media calle corre al teléfono!',
          );
        const place = placeOfKeeper(bi);
        if (place)
          return {
            municipio: L(
              'Il custode ti ha visto: alza la cornetta e fa il numero della milizia!',
              'The caretaker saw you: he picks up the phone and dials the police!',
              'El conserje te ha visto: ¡coge el teléfono y marca el número de la milicia!',
            ),
            chiesa: L(
              'Il prete ti ha visto: si attacca alla corda della campana!',
              'The priest saw you: he grabs the bell rope!',
              'El cura te ha visto: ¡se cuelga de la cuerda de la campana!',
            ),
            mercato: L(
              'Il guardiano ti ha visto: fischia, la milizia arriva!',
              'The watchman saw you: he whistles, the police are coming!',
              'El vigilante te ha visto: silba, ¡viene la milicia!',
            ),
          }[place];
        return L(
          'La portinaia ti ha visto dal vetro: alza la cornetta e fa il numero della milizia!',
          'The concierge spotted you through the glass: she picks up the phone and dials the police!',
          'La portera te ha visto por el cristal: ¡coge el teléfono y marca el número de la milicia!',
        );
      },
      other: (name: string, bi: number) => {
        if (vintnerAt(bi))
          return L(
            `Il vignaiolo ha visto ${name}: sta chiamando la milizia.`,
            `The winemaker spotted ${name}: he is calling the police.`,
            `El viticultor ha visto a ${name}: está llamando a la milicia.`,
          );
        if (placeOfKeeper(bi))
          return L(
            `Hanno visto ${name} a Navi: la milizia è avvertita.`,
            `They spotted ${name} in Navi: the police have been warned.`,
            `Han visto a ${name} en Navi: la milicia está avisada.`,
          );
        return L(
          `La portinaia ha visto ${name}: sta chiamando la milizia.`,
          `The concierge spotted ${name}: she is calling the police.`,
          `La portera ha visto a ${name}: está llamando a la milicia.`,
        );
      },
    },
    dispose() {
      for (const p of list) {
        p.obj.removeFromParent();
        p.down?.dispose();
      }
    },
  };
}
