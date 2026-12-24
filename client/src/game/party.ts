import * as THREE from 'three';
import { L, OUTFIT, hashSeed, mulberry32, type Outfit } from '@game/shared';
import { assetMesh, type AssetOpts } from '../assets';
import { raiseArm, sitDrop, sitLegs } from '../assets/gente';
import { sfx } from '../audio/sfx';
import { BAND_BAR, createWeddingBand } from '../audio/wedding';
import { createWobble } from '../characters/wobble';
import { gaitOf } from '../npc/acting';
import type { RGB } from '../render/clay';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';
import { createRagdoll, type PersonLook, type Ragdoll } from '../characters/ragdoll';
import { SEATED, STANDING, placed, type ShotTarget } from '../combat/shooting';
import { PARTY, VILLA, type VillaInfo } from '../world/apartments/villa';

// La festa di nozze in una villetta (docs/design.md, «Le villette», colpo 2). Una notte su quattro, in una delle
// villette sulla strada sterrata (partyVilla in shared/items.ts): il tendone davanti al cancello, due tavolate, la
// banda, la famiglia e gli invitati tutti fuori e svegli (in casa non dorme nessuno: npc/residents.ts li salta).
// - Si entra vestiti bene (dressedForWedding): vestiti male, chi ti vede ti squadra; la seconda volta chiama il
//   padre della sposa, ed è rissa.
// - Chi ti vede fare qualcosa di strano (roba in mano, l'arma fuori, in casa, prendere qualcosa) grida: rissa.
// - Finché suona la musica il rumore non conta (covers).
// - Ogni due minuti la hora: chi è vicino al cerchio viene preso per mano e balla mezzo minuto; chi balla non guarda
//   niente, e le buste le tiene d'occhio solo il padrino (o la madrina, a turno). Una hora sì e una no ci vanno anche
//   i padrini: le buste restano sole (Phil, 17 dicembre: ci vuole una vera occasione).
// - A metà fra una hora e l'altra il brindisi: il padre della sposa si alza col bicchiere in mezzo al tendone, tutti
//   in piedi a guardare lui; chi brinda non guarda altro.
// - Ognuno fa la sua: chi mangia, chi chiacchiera col vicino, chi beve, chi esce a fumare oltre lo steccato, l'ubriaco
//   che barcolla, due che chiacchierano in piedi; la banda suona davvero (soffietto, tromba alla bocca, bacchette).
// - Si possono colpire come gli altri (ShotHit «guest», corpo «invitato»): stesi, morti, ragdoll; un colpo e scoppia la
//   rissa (il server, o chi spara vicino).
// - La rissa la decide il server (partyCaos): la musica tace, gli uomini inseguono e menano, le donne strillano; il
//   miliziano invitato chiama i colleghi dopo un po' (server/room.ts).
// Chi sta dove dipende solo dall'ora della notte e dal seme: tutti vedono la stessa festa.

/** la hora: ogni quanto parte, quanto dura, e quando parte la prima (s dall'inizio della notte) [proposta] */
const DANCE_EVERY = 120;
const DANCE_FOR = 30;
const DANCE_AT = 45;
/** il brindisi: quando parte (a metà fra due hore) e quanto dura [proposta] */
const TOAST_AT = DANCE_AT + 60;
const TOAST_FOR = 20;
/** quanto gira il cerchio (rad/s, e quanto accelera verso la fine) e quanto in fretta si va al proprio posto */
const SPIN = 0.55;
const SPIN_UP = 0.8;
/** il cerchio si stringe e si allarga: ogni quanto (s) e di quanto */
const SQUEEZE_EVERY = BAND_BAR * 4;
const SQUEEZE = 0.35;
/** chi è a meno di tanto dal bordo del cerchio quando parte la hora viene preso per mano */
const GRAB = 2.2;
/** il fumatore: ogni quanto esce, e quanto resta fuori a fumare (s) */
const SMOKE_EVERY = 90;
const SMOKE_FOR = 25;
const WALK = 1.6;
/** chi ti sta così vicino ti vede comunque, da qualunque parte guardi */
const CLOSE = 1.0;
/** quanto lontano e quanto largo guardano gli invitati [proposta] */
const SIGHT = 8;
const HALF_FOV = THREE.MathUtils.degToRad(55);
/** vestito male: dopo quanto ti notano (s di sguardi), e quanto prima di rinotarti */
const STARE = 1.4;
const STARE_GAP = 8;
/** la rissa: quanto corrono, quanto vicino menano, ogni quanto, e per quanto ti inseguono (s) [proposta] */
const CHASE_SPEED = 3.7;
const HIT_RANGE = 0.9;
/** fra un pugno e l'altro a me, chiunque lo dia: il tempo di rialzarsi e scappare */
const HIT_GAP = 6;
const CHASE_FOR = 60;
const CHASE_REACH = 30;
/** fin dove la musica copre il rumore (m dal tendone) */
const COVER = 30;
/** il padrino e la madrina fanno la guardia alle buste a turno (s), e guardano le buste o il ballo */
const GUARD_SHIFT = 60;
const GUARD_LOOK = 11;

const PALETTE: RGB[] = [
  [0.14, 0.14, 0.18],
  [0.3, 0.22, 0.16],
  [0.55, 0.12, 0.16],
  [0.2, 0.32, 0.5],
  [0.82, 0.8, 0.74],
  [0.4, 0.42, 0.46],
  [0.62, 0.5, 0.2],
];

/** Giacca buona (pelle, cappotto, quella della NAVI, la bundiță, l'abito, o nera o bianca) e scarpe che non siano da ginnastica. */
export function dressedForWedding(o: Outfit) {
  const j = OUTFIT.jacket[o.jacket];
  const jacket = !!j && ['pelle', 'cappotto', 'navi', 'bundita', 'abito'].includes(j.shape ?? '');
  return (jacket || o.jacket === 1 || o.jacket === 2) && o.shoes !== 0;
}

/** l'anca di chi siede sulla panca della tavolata (m da terra) */
const BENCH_HIP = 0.46;
type Role = 'tavola' | 'sposi' | 'famiglia' | 'padrino' | 'madrina' | 'banda' | 'nonna';

interface Guest {
  g: THREE.Group;
  tags: Record<string, THREE.Group>;
  wobble: ReturnType<typeof createWobble>;
  role: Role;
  /** dove siede (piedi a terra) e verso dove; null per chi sta in piedi (la banda, la nonna) */
  seat: { pos: THREE.Vector3; yaw: number } | null;
  /** dove si alza, accanto alla panca */
  stand: THREE.Vector3;
  /** nel cerchio della hora: il posto (-1 = non balla) */
  slot: number;
  man: boolean;
  /** vecchio: non balla */
  old: boolean;
  pos: THREE.Vector3;
  yaw: number;
  seated: boolean;
  /** un numero suo, per non muoversi tutti insieme */
  phase: number;
  /** il suo numero (ShotHit «guest», corpo «invitato») */
  i: number;
  /** com'è fatto il suo ragdoll */
  look: PersonLook;
  /** a terra (colpito): al suo posto il ragdoll */
  down: Ragdoll | null;
  /** chi fa qualcosa di suo: esce a fumare, barcolla ubriaco, chiacchiera in piedi */
  extra: 'fuma' | 'ubriaco' | 'chiacchiera' | null;
  /** chi chiacchiera in piedi: dove sta e verso chi guarda */
  spot: THREE.Vector3 | null;
  face: THREE.Vector3 | null;
}
/** un numero da 0 a 1 da due interi: chi fa cosa adesso, uguale su ogni schermo */
const hash01 = (a: number, b: number) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be59b, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

export interface PartyMe {
  feet: THREE.Vector3;
  /** vestito per un matrimonio */
  dressed: boolean;
  /** sta facendo qualcosa di strano (roba in mano, arma fuori, appena preso qualcosa, in casa) */
  strange: boolean;
  /** a terra, arrestato, nascosto: non lo vede nessuno */
  gone: boolean;
}

export interface PartyEvents {
  lines: string[];
  /** mi hanno visto: rissa (da mandare al server), e dove */
  caught: THREE.Vector3 | null;
  /** un invitato mi ha menato: la spinta */
  hit: THREE.Vector3 | null;
  /** sto ballando la hora: dove devo essere adesso */
  danceTo: THREE.Vector3 | null;
}

export function createParty(o: {
  scene: THREE.Scene;
  villa: VillaInfo;
  seed: number;
  heightAt: (x: number, z: number) => number;
  phys: Physics;
  /** secondi dall'inizio della notte (uguale per tutti) */
  clock: () => number;
  blocked: (a: THREE.Vector3, b: THREE.Vector3) => boolean;
}) {
  const { scene, villa: v } = o;
  const rnd = mulberry32(hashSeed(o.seed, `${v.apt}/festa`));
  /** solo per le prove: quanto mandare avanti l'orologio della festa (s) */
  let skip = 0;
  const clock = () => o.clock() + skip;
  /** un punto della casa, a terra (o all'altezza y sopra la terra) */
  const at = (x: number, z: number, up = 0) => {
    const p = v.world(x, z);
    return p.setY(o.heightAt(p.x, p.z) + up);
  };
  /** l'angolo nel mondo per guardare verso -z del pupazzo da a verso b */
  const yawTo = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
  const root = new THREE.Group();
  scene.add(root);
  const add = (id: string, p: THREE.Vector3, yaw: number, opts = {}) => {
    const m = assetMesh(id, opts);
    m.group.position.copy(p);
    m.group.rotation.y = yaw;
    root.add(m.group);
    return m;
  };

  // ---- il tendone, le tavolate, il maiale
  add('tendone', at(PARTY.tent.x, PARTY.tent.z), v.turn + Math.PI / 2, {
    variant: 'accese',
    stretch: [1, 1, PARTY.tent.depth],
  });
  const colliders = PARTY.tables.map((t) => {
    add('tavolata', at(t.x, t.z), v.turn + Math.PI / 2, { variant: 'apparecchiata' });
    const c = at(t.x, t.z, 0.4);
    return o.phys.box(c.x, c.y, c.z, 0.85, 0.4, 2.0, [0, v.turn, 0]);
  });
  add('maiale-arrosto', at(PARTY.pig.x, PARTY.pig.z, PARTY.top), v.turn);
  const lights: PointLight[] = [-2.6, 2.6].map((z) => ({
    pos: at(PARTY.tent.x, z, 2.7),
    col: new THREE.Vector3(1.0, 0.75, 0.42).multiplyScalar(1.6),
    range: 9,
  }));

  // ---- la gente
  const guests: Guest[] = [];
  const person = (id: string, opts: AssetOpts, role: Role, man: boolean, old = false) => {
    const m = add(id, new THREE.Vector3(), 0, opts);
    const { variant, colors } = opts;
    const g: Guest = {
      g: m.group,
      tags: m.tags,
      wobble: createWobble(
        m.tags,
        undefined,
        gaitOf(old ? (variant ?? 'nonno') : man ? 'uomo' : 'donna'),
      ),
      role,
      seat: null,
      stand: new THREE.Vector3(),
      slot: -1,
      man,
      old,
      pos: new THREE.Vector3(),
      yaw: 0,
      seated: false,
      phase: rnd() * 10,
      i: guests.length,
      // a terra è lo stesso modello, coi suoi colori
      look: { id, person: variant ?? '', colors },
      down: null,
      extra: null,
      spot: null,
      face: null,
    };
    guests.push(g);
    return g;
  };
  /** il posto n (1–8) della tavolata t: posto 1–4 verso lo steccato, 5–8 verso il ballo */
  const sit = (g: Guest, t: number, n: number) => {
    const tb = PARTY.tables[t]!;
    const mx = -1.5 + ((n - 1) % 4);
    const mz = n <= 4 ? -0.75 : 0.75;
    // la tavolata è girata di 90°: x del modello lungo -z della casa, z del modello lungo x
    const pos = at(tb.x + mz, tb.z - mx);
    const yaw = yawTo(pos, at(tb.x, tb.z - mx));
    g.seat = { pos, yaw };
    g.stand = at(tb.x + mz * 1.6, tb.z - mx);
    g.pos.copy(pos);
    g.yaw = yaw;
    g.seated = true;
  };
  // la prima tavolata: gli invitati
  const KINDS = ['uomo', 'donna', 'uomo', 'donna', 'vecchio', 'uomo', 'donna', 'vecchio'];
  for (let n = 1; n <= 8; n++) {
    const kind = KINDS[(n + Math.floor(rnd() * 8)) % KINDS.length]!;
    const colors = { maglia: PALETTE[Math.floor(rnd() * PALETTE.length)]! };
    const g = person(
      'invitato',
      { variant: kind, colors },
      'tavola',
      kind === 'uomo',
      kind === 'vecchio',
    );
    sit(g, 0, n);
  }
  const men = guests.filter((g) => g.man && !g.old);
  if (men[0]) men[0].extra = 'fuma';
  // l'ubriaco (o l'ubriaca): un altro della prima tavolata, che non sia vecchio
  const drunk = men[1] ?? guests.find((g) => !g.old && g !== men[0]);
  if (drunk) {
    drunk.extra = 'ubriaco';
    drunk.seat = null;
    // sta già in piedi nel passaggio fra le tavolate (drunkAt, più sotto)
    drunk.pos.copy(at(11.2, 0.9));
  }
  // due che chiacchierano in piedi in fondo al tendone, lontano dalle buste
  (
    [
      ['donna', 13.2, -4.6, 13.75, -4.05],
      ['uomo', 13.75, -4.05, 13.2, -4.6],
    ] as const
  ).forEach(([kind, x, z, fx, fz]) => {
    const g = person(
      'invitato',
      { variant: kind, colors: { maglia: PALETTE[Math.floor(rnd() * PALETTE.length)]! } },
      'tavola',
      kind === 'uomo',
    );
    g.extra = 'chiacchiera';
    g.spot = at(x, z);
    g.face = at(fx, fz);
    g.pos.copy(g.spot);
    g.stand.copy(g.spot);
  });
  // la tavola degli sposi: padrini accanto alle buste (posti 1 e 5, in fondo), gli sposi, la famiglia
  sit(person('madrina', {}, 'madrina', false), 1, 1);
  sit(person('padrino', {}, 'padrino', true), 1, 5);
  sit(person('sposa', {}, 'sposi', false), 1, 6);
  sit(person('sposo', {}, 'sposi', true), 1, 7);
  sit(person('padre-villetta', {}, 'famiglia', true), 1, 2);
  sit(person('madre-villetta', {}, 'famiglia', false), 1, 8);
  sit(person('persona', { variant: 'nonno' }, 'famiglia', false, true), 1, 3);
  sit(person('invitato', { variant: 'vecchio' }, 'tavola', false, true), 1, 4);
  // la banda, in piedi, che guarda il cerchio
  const center = at(PARTY.dance.x, PARTY.dance.z);
  (['fisarmonica', 'tromba', 'tamburo'] as const).forEach((s, i) => {
    const g = person('musicista', { variant: s }, 'banda', true);
    g.pos.copy(at(PARTY.band.x, PARTY.band.z + i * PARTY.band.step));
    g.yaw = yawTo(g.pos, center);
    g.stand.copy(g.pos);
  });
  // la nonna, avanti e indietro dalla cucina alla prima tavolata coi piatti
  person('persona', { variant: 'nonna' }, 'nonna', false, true);
  const F = VILLA.floor;
  const trip = [
    [-0.8, -2.0],
    [-0.55, -1.2],
    [-0.55, 0],
    [3.3, 0],
    [5.2, 0],
    [6.4, 0],
    [8.0, 0],
    [8.9, -0.8],
  ].map(([x, z]) => {
    // in casa (e sul portichetto) il pavimento, fuori la terra
    const p = v.world(x!, z!);
    return p.setY(x! < 5.3 ? F : o.heightAt(p.x, p.z));
  });
  const tripLen = trip.slice(1).reduce((s, p, i) => s + p.distanceTo(trip[i]!), 0);
  // chi balla la hora: chi non è vecchio, non suona e non è ubriaco fradicio; i padrini una volta sì e una no
  const dancers = guests.filter(
    (g) => g.role !== 'banda' && g.role !== 'nonna' && !g.old && g.extra !== 'ubriaco',
  );
  /** dove si fuma: oltre lo steccato, in fondo, fuori dal tendone */
  const smokeSpot = at(8.9, -6.4);
  /** l'ubriaco barcolla qui, nel passaggio fra le tavolate */
  const drunkAt = at(11.2, 0.9);
  /** chi parla al brindisi: il padre della sposa, in mezzo al tendone */
  const speaker = guests.find((g) => g.role === 'famiglia' && g.man && !g.old);
  const toastSpot = at(12.4, 0.6);
  dancers.forEach((g, i) => (g.slot = i));

  // ---- stato
  let caosAt = -1;
  let hitAt = -HIT_GAP;
  const music = createWeddingBand();
  let stare = 0;
  let stared = -STARE_GAP;
  let warned = false;
  let lookIn = 0;
  let wasDance = false;
  let wasToast = false;
  /** per le prove: chi mi ha visto l'ultima volta */
  let caughtBy: number[] = [];
  /** io nel cerchio: da che angolo sono partito e quando */
  let mine: { a: number; t0: number } | null = null;
  const tmp = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const chest = new THREE.Vector3();

  const local = (p: THREE.Vector3) => v.local(p);
  const inArea = (p: THREE.Vector3, grow = 0) => {
    const [x, z] = local(p);
    const [x0, x1, z0, z1] = PARTY.area;
    return x > x0 - grow && x < x1 + grow && z > z0 - grow && z < z1 + grow;
  };
  const danceOn = (t: number, caos: boolean) =>
    !caos && t >= DANCE_AT && (t - DANCE_AT) % DANCE_EVERY < DANCE_FOR;
  /** da quanto va la hora (s) */
  const danceS = (t: number) => (t - DANCE_AT) % DANCE_EVERY;
  /** le hore dispari ci vanno anche i padrini: il cuscino delle buste resta solo */
  const padrini = (t: number) => Math.floor((t - DANCE_AT) / DANCE_EVERY) % 2 === 1;
  const toastOn = (t: number, caos: boolean) =>
    !caos && t >= TOAST_AT && (t - TOAST_AT) % DANCE_EVERY < TOAST_FOR;
  const guard = (t: number): Role => (Math.floor(t / GUARD_SHIFT) % 2 ? 'madrina' : 'padrino');
  /** quanto ha girato il cerchio dopo s secondi (accelera verso la fine) */
  const spun = (s: number) => SPIN * (s + (SPIN_UP * s * s) / (2 * DANCE_FOR));
  /** quanto è stretto il cerchio adesso (0 largo, 1 stretto) */
  const squeeze = (s: number) => Math.sin((Math.PI * s) / SQUEEZE_EVERY) ** 2;
  const ring = (s: number) => PARTY.dance.r * (1 - SQUEEZE * squeeze(s));
  const slotPos = (slot: number, t: number, out: THREE.Vector3) => {
    const s = danceS(t);
    const a = (slot / Math.max(1, dancers.length)) * Math.PI * 2 + spun(s);
    const [cx, cz] = [PARTY.dance.x, PARTY.dance.z];
    return out.copy(at(cx + Math.cos(a) * ring(s), cz + Math.sin(a) * ring(s)));
  };
  /** chi balla adesso (se la hora va) */
  const inDance = (g: Guest, t: number) =>
    g.slot >= 0 &&
    (padrini(t) || (g.role !== 'padrino' && g.role !== 'madrina') || g.role !== guard(t));
  /** cammina verso to; true quando ci è arrivato */
  const walkTo = (g: Guest, to: THREE.Vector3, speed: number, dt: number) => {
    tmp.copy(to).sub(g.pos).setY(0);
    const d = tmp.length();
    if (d < 0.05) return true;
    g.pos.addScaledVector(tmp.normalize(), Math.min(d, speed * dt));
    g.pos.y = to.y;
    g.yaw = Math.atan2(-tmp.x, -tmp.z);
    return d < 0.1;
  };
  const pose = (g: Guest, seated: boolean) => {
    // seduti sulla panca: le gambe in avanti, il corpo giù fino al sedile
    if (seated || g.seated) sitLegs(g.tags, BENCH_HIP, seated);
    g.g.position.copy(g.pos);
    if (seated) g.g.position.y += sitDrop(BENCH_HIP);
    g.seated = seated;
    g.g.rotation.y = g.yaw;
    // si guardano attorno; seduti respirano e si muovono un po' sulla panca
    const u = clock() + g.phase * 7;
    const look = Math.sin(u * 0.31) * Math.sin(u * 0.17) * 0.8;
    if (seated) {
      g.tags.testa?.rotation.set(Math.sin(u * 1.3) * 0.05, look, 0);
      g.tags.busto?.rotation.set(Math.sin(u * 0.6) * 0.03, 0, Math.sin(u * 0.4) * 0.04);
    } else if (g.tags.testa) g.tags.testa.rotation.y = look * 0.5;
  };
  /** quanto si alzano le braccia (0 giù, 1,5 in avanti, 2,9 in alto) e quanto si aprono */
  const arms = (g: Guest, l: number, r: number, side = 0) => {
    raiseArm(g.tags, 's', l, side);
    raiseArm(g.tags, 'd', r, side);
  };
  /** chi mi vede adesso (nel cono, abbastanza vicino, niente in mezzo) */
  const sees = (g: Guest, feet: THREE.Vector3) => {
    const d = g.pos.distanceTo(feet);
    if (d > SIGHT) return false;
    tmp.copy(feet).sub(g.pos).setY(0).normalize();
    const look = new THREE.Vector3(-Math.sin(g.yaw), 0, -Math.cos(g.yaw));
    if (d > CLOSE && tmp.dot(look) < Math.cos(HALF_FOV)) return false;
    eye.copy(g.pos).setY(g.pos.y + (g.seated ? 1.15 : 1.55));
    chest.copy(feet).setY(feet.y + 1.1);
    return !o.blocked(eye, chest);
  };

  return {
    apt: v.apt,
    get lights() {
      return lights;
    },
    /** la musica copre il rumore: vicino al tendone, in casa e in cantina, finché non scoppia la rissa */
    covers(p: THREE.Vector3, caos: boolean) {
      if (caos) return false;
      return p.distanceTo(at(PARTY.tent.x, PARTY.tent.z)) < COVER || v.inHouse(p) || v.inCellar(p);
    },
    /** sto ballando la hora (niente E, niente clic) */
    /** uno sparo da lì si sente alla festa: rissa */
    near: (p: THREE.Vector3) => p.distanceTo(center) < COVER + 10,
    /** chi si può colpire: in piedi (o seduto), o a terra ma ancora vivo */
    targets(dead: (key: string) => boolean): ShotTarget[] {
      return guests.flatMap((g): ShotTarget[] => {
        if (g.down)
          return dead(`invitato:${g.i}`)
            ? []
            : [{ hit: { who: 'guest', i: g.i }, parts: g.down.capsules(), slack: 0.25 }];
        const parts = g.seated
          ? placed(SEATED, g.pos.clone().setY(g.pos.y + 0.42), g.yaw)
          : placed(STANDING, g.g.position, g.yaw);
        return [{ hit: { who: 'guest', i: g.i }, parts }];
      });
    },
    /** per le prove: chi è chi, cosa fa, dove sta (nelle coordinate della casa) */
    debug: () =>
      guests.map((g) => ({
        i: g.i,
        role: g.role,
        extra: g.extra,
        seated: g.seated,
        down: !!g.down,
        at: v.local(g.pos).map((n) => +n.toFixed(2)),
        arms: [g.tags['braccio-s']?.rotation.x ?? 0, g.tags['braccio-d']?.rotation.x ?? 0].map(
          (n) => +n.toFixed(2),
        ),
        tilt: +g.g.rotation.z.toFixed(2),
      })),
    clock,
    caughtBy: () => caughtBy,
    /** solo per le prove: porta la festa a quel secondo della notte */
    skipTo(t: number) {
      skip = t - o.clock();
    },
    /** per le prove: che pezzo suona e a che punto è */
    music: music.debug,
    /** il ragdoll di chi è a terra */
    rag: (i: number) => guests[i]?.down ?? null,
    /** va giù (colpito, o già a terra per chi arriva dopo): al suo posto il ragdoll */
    drop(i: number, push: (at: THREE.Vector3) => THREE.Vector3 = () => new THREE.Vector3()) {
      const g = guests[i];
      if (!g) return null;
      if (g.down) return g.down;
      const feet = g.g.position.clone();
      g.down = createRagdoll(o.phys, scene, feet, g.yaw, g.look, push(feet.clone()));
      g.g.visible = false;
      sfx.drop([feet.x, feet.y + 1, feet.z]);
      if (mine && !guests.some((x) => !x.down && x.slot >= 0)) mine = null;
      return g.down;
    },
    get dancing() {
      return !!mine;
    },
    update(dt: number, me: PartyMe, thieves: THREE.Vector3[], caos: boolean): PartyEvents {
      const ev: PartyEvents = { lines: [], caught: null, hit: null, danceTo: null };
      const t = clock();
      if (caos && caosAt < 0) {
        caosAt = t;
        mine = null;
      }
      const dance = danceOn(t, caos);
      const onDuty = guard(t);
      // la banda: la hora lenta riparte da capo dopo ogni ballo; se scoppia la rissa si ferma di colpo
      if (caos) music.stop();
      else
        music.update(
          center.toArray() as [number, number, number],
          center.distanceTo(me.feet),
          dance ? danceS(t) : (t - DANCE_AT - DANCE_FOR + DANCE_EVERY) % DANCE_EVERY,
          dance,
        );
      // la hora che parte: chi è vicino al cerchio viene preso per mano (chi sta alle buste, più in là, no)
      const [mx, mz] = local(me.feet);
      const nearRing = Math.hypot(mx - PARTY.dance.x, mz - PARTY.dance.z) < PARTY.dance.r + GRAB;
      if (dance && !wasDance && !me.gone && nearRing) {
        mine = { a: Math.atan2(mz - PARTY.dance.z, mx - PARTY.dance.x), t0: t };
        ev.lines.push(
          L(
            'Ti prendono per mano: si balla la hora! Mezzo minuto e ti lasciano.',
            'They grab your hands: everyone dances the hora! Half a minute and they let go.',
            'Te cogen de la mano: ¡a bailar la hora! Medio minuto y te sueltan.',
          ),
        );
      }
      const near = !me.gone && inArea(me.feet, 8);
      if (dance && !wasDance && near && padrini(t))
        ev.lines.push(
          L(
            'Anche il padrino e la madrina si buttano nella hora: il cuscino delle buste resta solo.',
            'The best man and the matron of honour join the hora too: the envelope cushion is left alone.',
            'El padrino y la madrina también se lanzan a la hora: el cojín de los sobres se queda solo.',
          ),
        );
      if (!dance && mine) {
        mine = null;
        ev.lines.push(
          L(
            'La hora finisce: ti lasciano andare.',
            'The hora ends: they let you go.',
            'Acaba la hora: te sueltan.',
          ),
        );
      }
      wasDance = dance;
      const toasting = toastOn(t, caos);
      if (toasting && !wasToast && near)
        ev.lines.push(
          L(
            'Il padre della sposa si alza col bicchiere: «Agli sposi!» Tutti in piedi a guardare lui.',
            'The bride’s father stands with his glass: “To the newlyweds!” Everyone up, eyes on him.',
            'El padre de la novia se levanta con la copa: «¡Por los novios!» Todos en pie, mirándolo a él.',
          ),
        );
      wasToast = toasting;
      if (mine) {
        const s = danceS(t);
        const a = mine.a + spun(s) - spun(danceS(mine.t0));
        ev.danceTo = at(
          PARTY.dance.x + Math.cos(a) * (ring(s) + 0.4),
          PARTY.dance.z + Math.sin(a) * (ring(s) + 0.4),
        );
      }

      // ---- la gente si muove
      const runFor = caosAt >= 0 ? t - caosAt : 0;
      const step = (g: Guest, to: THREE.Vector3, speed: number) => {
        const prev = g.pos.clone();
        const there = walkTo(g, to, speed, dt);
        g.wobble.update(dt, g.pos, g.yaw, prev.distanceTo(g.pos) / Math.max(dt, 1e-3));
        return there;
      };
      for (const g of guests) {
        if (g.down) {
          g.down.update(dt);
          continue;
        }
        g.g.rotation.z = 0;
        if (g.role === 'nonna') {
          // avanti e indietro, sempre alla stessa ora per tutti; nella rissa si ferma e strilla
          if (!caos) {
            const s = (t * 0.9) % (tripLen * 2);
            let d = s < tripLen ? s : tripLen * 2 - s;
            let i = 1;
            for (; i < trip.length - 1; i++) {
              const l = trip[i]!.distanceTo(trip[i - 1]!);
              if (d <= l) break;
              d -= l;
            }
            const a = trip[i - 1]!,
              c = trip[i]!;
            const k = Math.min(1, d / Math.max(0.01, a.distanceTo(c)));
            const prev = g.pos.clone();
            g.pos.lerpVectors(a, c, k);
            const back = s >= tripLen;
            g.yaw = yawTo(back ? c : a, back ? a : c);
            g.wobble.update(dt, g.pos, g.yaw, prev.distanceTo(g.pos) / Math.max(dt, 1e-3));
            arms(g, 1.1, 1.1);
          } else arms(g, 2.6, 2.6, 0.3);
          pose(g, false);
          continue;
        }
        if (caos) {
          // la rissa: gli uomini corrono dietro al ladro più vicino, gli altri in piedi a strillare
          const target = thieves.reduce<THREE.Vector3 | null>(
            (a, p) => (!a || p.distanceTo(g.pos) < a.distanceTo(g.pos) ? p : a),
            null,
          );
          const chase =
            g.man &&
            g.role !== 'banda' &&
            target &&
            runFor < CHASE_FOR &&
            target.distanceTo(center) < CHASE_REACH;
          if (chase && target) {
            const prev = g.pos.clone();
            walkTo(g, target, CHASE_SPEED, dt);
            g.pos.y = o.heightAt(g.pos.x, g.pos.z);
            g.wobble.update(dt, g.pos, g.yaw, prev.distanceTo(g.pos) / Math.max(dt, 1e-3));
            arms(g, 1.4 + Math.sin(t * 9 + g.phase) * 0.6, 1.4 - Math.sin(t * 9 + g.phase) * 0.6);
            if (
              !me.gone &&
              g.pos.distanceTo(me.feet) < HIT_RANGE &&
              t - hitAt > HIT_GAP &&
              target === thieves[0]
            ) {
              hitAt = t;
              const push = me.feet.clone().sub(g.pos).setY(0).normalize().multiplyScalar(5);
              ev.hit = push.setY(1.5);
            }
          } else if (target && (!g.man || g.old) && runFor < CHASE_FOR) {
            // il fuggi fuggi: donne e vecchi scappano lontano dal ladro (e dagli spari), le mani nei capelli
            tmp.copy(g.pos).sub(target).setY(0);
            if (tmp.lengthSq() < 1e-4) tmp.set(1, 0, 0);
            const away = g.pos.clone().addScaledVector(tmp.normalize(), 3);
            const far = g.pos.distanceTo(target) < 14;
            if (far) {
              step(g, away, g.old ? 1.4 : 2.8);
              g.pos.y = o.heightAt(g.pos.x, g.pos.z);
            } else g.yaw = yawTo(g.pos, target);
            arms(g, 2.6, 2.6 - Math.sin(t * 7 + g.phase) * 0.3, 0.4);
          } else {
            if (g.seated || step(g, g.stand, WALK)) {
              if (target) g.yaw = yawTo(g.pos, target);
            }
            arms(g, 2.4, 2.4 - Math.sin(t * 6 + g.phase) * 0.3, 0.2);
          }
          pose(g, false);
          continue;
        }
        if (g.role === 'banda') {
          // suonano davvero, a tempo: il soffietto si apre e si chiude, la tromba alla bocca, le bacchette
          const beat = (t / BAND_BAR) * Math.PI * 4 + g.phase;
          const k = Math.sin(beat);
          g.g.position.copy(g.pos).setY(g.pos.y + Math.abs(k) * 0.03);
          g.g.rotation.y = g.yaw + k * 0.08;
          const kind = guests.filter((x) => x.role === 'banda').indexOf(g);
          if (kind === 0) arms(g, 1.0, 1.0, 0.25 + Math.sin(beat * 0.25) * 0.35);
          else if (kind === 1) {
            arms(g, 1.75 - k * 0.05, 1.7 + k * 0.05, -0.15);
            g.g.rotation.x = -0.12 + Math.sin(beat * 0.5) * 0.06;
          } else
            arms(
              g,
              0.7 + Math.max(0, Math.sin(beat * 2)) * 0.7,
              0.7 + Math.max(0, -Math.sin(beat * 2)) * 0.7,
            );
          continue;
        }
        const duty = g.role === onDuty && !(dance && padrini(t));
        if (dance && inDance(g, t)) {
          // nel cerchio: si va al proprio posto, poi si gira tutti insieme tenendosi per mano; quando il cerchio si
          // stringe le mani vanno in alto
          slotPos(g.slot, t, tmp);
          const to = tmp.clone();
          const s = danceS(t);
          step(g, to, g.pos.distanceTo(to) > 0.4 ? WALK * 1.4 : SPIN * PARTY.dance.r * 2.4);
          g.yaw = yawTo(g.pos, center) + Math.PI / 2;
          const up = squeeze(s);
          arms(g, 2.6 * up, 2.6 * up, 1.1 * (1 - up) + Math.sin(t * 8 + g.phase) * 0.1);
          pose(g, false);
          g.g.position.y += Math.abs(Math.sin(s * Math.PI * 2.5 + g.slot)) * 0.06;
          continue;
        }
        if (g.extra === 'ubriaco') {
          // barcolla in tondo nel passaggio, pende da una parte e dall'altra, il bicchiere sempre in mano
          const a = t * 0.35 + g.phase;
          const to = drunkAt
            .clone()
            .add(new THREE.Vector3(Math.cos(a) * 0.6, 0, Math.sin(a * 1.3) * 0.5));
          to.y = o.heightAt(to.x, to.z);
          step(g, to, 0.5);
          g.yaw += Math.sin(t * 1.7 + g.phase) * 0.4;
          arms(g, 0.3 - Math.sin(t * 1.1) * 0.3, 1.9, 0.3);
          pose(g, false);
          g.g.rotation.z = Math.sin(t * 1.3 + g.phase) * 0.22;
          continue;
        }
        if (g.extra === 'chiacchiera' && g.spot && g.face) {
          // in piedi, a chiacchierare: si gesticola a turno
          if (!step(g, g.spot, WALK)) {
            arms(g, 0, 0);
            pose(g, false);
            continue;
          }
          g.yaw = yawTo(g.pos, g.face);
          const talk = Math.floor((t + g.phase) / 4) % 2 === (g.man ? 0 : 1);
          arms(
            g,
            talk ? 0.9 - Math.sin(t * 5 + g.phase) * 0.4 : 0.2,
            talk ? 0.5 - Math.sin(t * 4) * 0.2 : 1.6,
            talk ? 0.3 : 0,
          );
          pose(g, false);
          continue;
        }
        if (toasting && g !== speaker) {
          // il brindisi: in piedi accanto alla panca, il bicchiere alto, tutti a guardare chi parla
          if (step(g, g.stand, WALK)) g.yaw = yawTo(g.pos, toastSpot);
          const sip = Math.max(0, Math.sin((t - TOAST_AT) * 0.9 + g.phase)) > 0.9;
          arms(g, 0.3, sip ? 2.3 : 2.7);
          pose(g, false);
          continue;
        }
        if (toasting && g === speaker) {
          // il padre della sposa va in mezzo e parla col bicchiere in alto
          if (step(g, toastSpot, WALK)) g.yaw = yawTo(g.pos, at(10.1, 3.0));
          arms(g, 0.8 - Math.sin(t * 3) * 0.5, 2.8, 0.2);
          pose(g, false);
          continue;
        }
        if (g.extra === 'fuma' && g.seat) {
          // esce a fumare oltre lo steccato, e torna
          const s = (t + g.phase * 9) % SMOKE_EVERY;
          if (s < SMOKE_FOR) {
            if (step(g, smokeSpot, WALK)) {
              g.yaw = yawTo(g.pos, at(PARTY.tent.x, PARTY.tent.z));
              const puff = s % 4 < 1.2;
              arms(g, 0.2, puff ? 2.2 : 0.9, puff ? 0.1 : 0.35);
            } else arms(g, 0, 0);
            pose(g, false);
            continue;
          }
        }
        if (g.seat) {
          if (!g.seated && g.pos.distanceTo(g.seat.pos) > 0.15) {
            // finita la hora (o la sigaretta, o il brindisi), si torna al proprio posto
            step(g, g.seat.pos, WALK);
            arms(g, 0, 0);
            pose(g, false);
            continue;
          }
          g.pos.copy(g.seat.pos);
          g.yaw = g.seat.yaw;
          // chi fa la guardia alle buste ogni tanto guarda il ballo (o la strada): è lì che si passa
          if (duty) {
            const away = Math.floor((t + g.phase) / GUARD_LOOK) % 2 === 1;
            if (away) g.yaw = yawTo(g.pos, center);
            arms(g, 0.5, 0.6);
            pose(g, true);
            continue;
          }
          // durante la hora chi resta seduto guarda il ballo e batte le mani a tempo
          if (dance) {
            g.yaw = yawTo(g.pos, center);
            const clap = Math.abs(Math.sin((t / BAND_BAR) * Math.PI * 4 + g.phase));
            arms(g, 1.3, 1.3, 0.5 - clap * 0.45);
            pose(g, true);
            continue;
          }
          // ognuno la sua, che cambia ogni tanto: mangia, chiacchiera col vicino, beve, ascolta la musica
          const act = Math.floor(hash01(g.i, Math.floor((t + g.phase * 5) / 9)) * 4);
          const side = g.i % 2 ? 1 : -1;
          if (act === 0) {
            const bite = Math.max(0, Math.sin(t * 2.6 + g.phase)) ** 2;
            arms(g, 0.7, 0.6 + bite * 1.5);
          } else if (act === 1) {
            g.yaw += side * 0.7;
            arms(g, 0.5, 0.9 - Math.sin(t * 4.5 + g.phase) * 0.45, 0.25);
          } else if (act === 2) {
            arms(g, 0.5, 2.1 - Math.sin(t * 0.8 + g.phase) * 0.15);
          } else {
            g.yaw += Math.sin(t * 0.4 + g.phase) * 0.35;
            arms(g, 0.45, 0.45);
            g.g.rotation.z = Math.sin((t / BAND_BAR) * Math.PI * 2 + g.phase) * 0.05;
          }
          pose(g, true);
        }
      }

      // ---- chi mi vede (5 volte al secondo)
      lookIn -= dt;
      if (!caos && !me.gone && lookIn <= 0) {
        lookIn = 0.2;
        const watchers = guests.filter(
          (g) =>
            !g.down &&
            g.extra !== 'ubriaco' &&
            !(dance && inDance(g, t)) &&
            !(toasting && g.role !== 'banda' && g.role !== 'nonna'),
        );
        const seen = watchers.filter((g) => sees(g, me.feet));
        if (me.strange && seen.length) {
          caughtBy = seen.map((g) => g.i);
          ev.caught = me.feet.clone();
          ev.lines.push(
            seen.some((g) => g.role === onDuty)
              ? L('«Al ladro! Le buste!»', '“Thief! The envelopes!”', '«¡Al ladrón! ¡Los sobres!»')
              : seen.some((g) => g.role === 'nonna')
                ? L(
                    'La nonna lascia cadere i piatti: «Ladri!»',
                    'Granny drops the plates: “Thieves!”',
                    'A la abuela se le caen los platos: «¡Ladrones!»',
                  )
                : L(
                    '«Ehi! Al ladro! Fermatelo!»',
                    '“Hey! Thief! Stop him!”',
                    '«¡Eh! ¡Al ladrón! ¡Que no se escape!»',
                  ),
          );
        } else if (!me.dressed && inArea(me.feet, 3) && seen.length && t - stared > STARE_GAP) {
          stare += 0.2;
          if (stare >= STARE) {
            stare = 0;
            stared = t;
            if (!warned) {
              warned = true;
              ev.lines.push(
                L(
                  'Un invitato ti squadra dalla testa ai piedi: «E tu, di chi sei parente?»',
                  'A guest looks you up and down: “And whose relative are you?”',
                  'Un invitado te mira de arriba abajo: «¿Y tú de quién eres pariente?»',
                ),
              );
            } else {
              ev.caught = me.feet.clone();
              ev.lines.push(
                L(
                  '«Questo qui non lo conosce nessuno! Chiamate il padre della sposa!»',
                  '“Nobody knows this one! Call the bride’s father!”',
                  '«¡A este no lo conoce nadie! ¡Llamad al padre de la novia!»',
                ),
              );
            }
          }
        } else stare = Math.max(0, stare - 0.1);
      }
      return ev;
    },
    dispose() {
      music.dispose();
      for (const g of guests) g.down?.dispose();
      root.removeFromParent();
      for (const c of colliders) o.phys.world.removeCollider(c, false);
    },
  };
}
