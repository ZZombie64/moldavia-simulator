import * as THREE from 'three';
import { L, hashSeed, lackText, mulberry32, type WeddingPiece } from '@game/shared';
import { assetMesh, type AssetOpts } from '../assets';
import { raiseArm, sitDrop, sitLegs } from '../assets/gente';
import { sfx } from '../audio/sfx';
import { BAND_BAR, createWeddingBand } from '../audio/wedding';
import { createWobble } from '../characters/wobble';
import { gaitOf } from '../npc/acting';
import type { RGB } from '../render/clay';
import type { PointLight } from '../render/lights';
import type { Nav } from '../world/nav';
import type { Physics } from '../world/physics';
import { createRagdoll, type PersonLook, type Ragdoll } from '../characters/ragdoll';
import { SEATED, STANDING, placed, type ShotTarget } from '../combat/shooting';
import { PARTY, VILLA, type VillaInfo } from '../world/apartments/villa';

// La festa di nozze in una villetta (docs/design.md, «Le villette», colpo 2). Una notte su quattro, in una delle
// villette sulla strada sterrata (partyVilla in shared/items.ts): il tendone davanti al cancello, due tavolate, la
// banda, la famiglia e gli invitati tutti fuori e svegli (in casa non dorme nessuno: npc/residents.ts li salta).
// Rifatta da capo il 31 dicembre (Phil: «rubare è praticamente impossibile… un minimo di rumore… passano attraverso i
// muri… anche se gli sparo gli altri continuano»):
// - Vestiti (weddingLack in shared/wedding.ts): una giacca e un paio di scarpe comprate. Chi non ce l'ha le prende in
//   prestito dallo stender accanto al tendone, fino all'alba.
// - Il sospetto, una barra: sale finché qualcuno ti vede fare qualcosa di strano, tanto più in fretta quanto è vicino e
//   quanto è grave; scende quando non ti guarda nessuno. Piena: se stavi rubando è rissa; se eri solo vestito male, o
//   in casa dove non dovevi, uno solo viene ad accompagnarti fuori.
// - In casa la musica copre i rumori piccoli. Se il baccano è grosso viene a vedere uno solo (check), e poi se ne va.
// - La rissa: inseguono in tre, solo chi hanno visto rubare, e passano dalla porta (nav.path, e mai oltre un muro).
//   Se non lo vedono più si calmano (lo decide il server). Un'arma puntata li tiene a distanza.
// - Uno sparo: scappano tutti, nessuno insegue più, e la festa è finita (partyPanic).
// - Ogni due minuti la hora: chi è vicino al cerchio viene preso per mano e balla mezzo minuto; chi balla non guarda
//   niente, e le buste le tiene d'occhio solo il padrino (o la madrina, a turno). Una hora sì e una no ci vanno anche
//   i padrini: le buste restano sole (Phil, 17 dicembre: ci vuole una vera occasione).
// - A metà fra una hora e l'altra il brindisi: il padre della sposa si alza col bicchiere in mezzo al tendone, tutti
//   in piedi a guardare lui; chi brinda non guarda altro.
// - Ognuno fa la sua: chi mangia, chi chiacchiera col vicino, chi beve, chi esce a fumare oltre lo steccato, l'ubriaco
//   che barcolla, due che chiacchierano in piedi; la banda suona davvero (soffietto, tromba alla bocca, bacchette).
// - Si possono colpire come gli altri (ShotHit «guest», corpo «invitato»): stesi, morti, ragdoll.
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
/** la nonna: ogni quanto fa un giro, e quanto resta in cucina (s) */
const NONNA_EVERY = 90;
const NONNA_IN = 10;
/** quanto lontano e quanto largo guardano gli invitati [proposta] */
const SIGHT = 8;
const HALF_FOV = THREE.MathUtils.degToRad(55);
/** il sospetto (0–1): quanto sale al secondo se chi guarda è vicino, e quanto scende quando non guarda nessuno [proposta] */
const RATE = {
  /** l'arma in mano, o qualcuno in braccio */
  arma: 1.2,
  /** la mano nella roba degli altri */
  prende: 0.7,
  /** le buste, sotto il naso del padrino o della madrina di guardia */
  buste: 1.8,
  /** roba grossa in braccio */
  porta: 0.4,
  /** vino o maiale, vestito bene: pare uno che dà una mano in cucina */
  aiuta: 0.1,
  /** in casa: vestito bene cercavi il bagno */
  casa: 0.45,
  bagno: 0.12,
  vestito: 0.3,
  /** uno che hanno già visto rubare */
  noto: 0.35,
};
type Reason = keyof typeof RATE;
/** per questi, a barra piena, è rissa; per gli altri ti accompagnano fuori */
const CRIME: Reason[] = ['arma', 'prende', 'buste', 'porta', 'aiuta', 'noto'];
const COOL = 0.12;
/** chi viene ad accompagnarti fuori arriva fin qui, e resta a guardare per tanto (s) */
const LOOK_FOR = 5;
const CHECK_FOR = 24;
/** il baccano in casa oltre la musica: quanto ne copre ogni mezzo secondo, e quanto ne serve perché uno venga */
const MASKED = 2.5;
const RACKET = 4;
/** la rissa: in quanti inseguono, quanto corrono (chi corre scappa), quanto vicino menano e ogni quanto [proposta] */
const CHASERS = 3;
const CHASE_SPEED = 3.7;
const HIT_RANGE = 0.9;
const HIT_GAP = 7;
/** dopo un pugno si fermano un attimo: il tempo di rialzarsi e scappare */
const HIT_REST = 4;
/** oltre la strada non vanno: chi è fin là l'ha scampata (m dal cerchio del ballo) */
const CHASE_REACH = 18;
/** da quanto lontano vedono chi inseguono, e per quanto vanno dove l'hanno visto l'ultima volta (s) */
const CHASE_SIGHT = 14;
const LOST = 6;
/** un'arma puntata: si fermano a tanto */
const HANDS_UP = 7;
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
  /** fuori dal suo posto (insegue, va a vedere, scappa): dove va e per dove passa; poi ci torna a piedi */
  stray: boolean;
  goal: THREE.Vector3 | null;
  way: THREE.Vector3[];
  replan: number;
}
/** un numero da 0 a 1 da due interi: chi fa cosa adesso, uguale su ogni schermo */
const hash01 = (a: number, b: number) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be59b, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

/** uno della banda: il primo sono io */
export interface PartyThief {
  id: string;
  pos: THREE.Vector3;
  /** arma in mano */
  armed: boolean;
  /** a terra */
  down: boolean;
  /** nascosto: non lo vede nessuno */
  hidden: boolean;
}
export interface PartyMe {
  feet: THREE.Vector3;
  /** cosa manca per passare da invitato (weddingLack) */
  lack: WeddingPiece[];
  armed: boolean;
  /** appena preso: le buste, il vino o il maiale della festa, altra roba */
  taking: 'buste' | 'festa' | 'roba' | null;
  /** in braccio: roba della festa, altra roba, una persona */
  carry: 'festa' | 'roba' | 'corpo' | null;
  /** a terra, arrestato, nascosto: non lo vede nessuno */
  gone: boolean;
}
/** com'è la festa adesso: tranquilla, rissa, o tutti in fuga */
export type PartyMood = 'festa' | 'rissa' | 'panico';

export interface PartyEvents {
  lines: string[];
  /** mi hanno visto rubare: rissa (da mandare al server), e dove */
  caught: THREE.Vector3 | null;
  /** nella rissa: mi vedono ancora (da mandare al server) */
  seen: boolean;
  /** qualcuno mi venga ad accompagnare fuori (da mandare al server) */
  escort: boolean;
  /** un invitato mi ha menato, o mi ha spinto fuori: la spinta */
  hit: THREE.Vector3 | null;
  out: THREE.Vector3 | null;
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
  nav: Pick<Nav, 'path' | 'walled'>;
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

  // ---- il tendone, le tavolate (il maiale, il vino e le buste si rubano: items/loot.ts)
  add('tendone', at(PARTY.tent.x, PARTY.tent.z), v.turn + Math.PI / 2, {
    variant: 'accese',
    stretch: [1, 1, PARTY.tent.depth],
  });
  const colliders = PARTY.tables.map((t) => {
    add('tavolata', at(t.x, t.z), v.turn + Math.PI / 2, { variant: 'apparecchiata' });
    const c = at(t.x, t.z, 0.4);
    return o.phys.box(c.x, c.y, c.z, 0.85, 0.4, 2.0, [0, v.turn, 0]);
  });
  // lo stender coi vestiti buoni in prestito, e le scarpe: fuori dal tendone, verso la strada
  const RACK = { x: 12.4, z: -7.2 };
  const rack = at(RACK.x, RACK.z);
  add('stender-vestiti', rack, v.turn + Math.PI / 2, { variant: 'lunghe', rnd });
  add('scaffale-scarpe', at(RACK.x - 1.9, RACK.z), v.turn - Math.PI / 2, { variant: 'uomo', rnd });
  colliders.push(
    o.phys.box(rack.x, rack.y + 0.8, rack.z, 0.85, 0.8, 0.25, [0, v.turn, 0]),
    ((c) => o.phys.box(c.x, c.y, c.z, 0.9, 0.95, 0.2, [0, v.turn, 0]))(
      at(RACK.x - 1.9, RACK.z, 0.95),
    ),
  );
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
      stray: false,
      goal: null,
      way: [],
      replan: 0,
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
    g.stand = at(tb.x + mz * 1.2, tb.z - mx);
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
    drunk.stand.copy(drunk.pos);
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
  /** il passaggio in mezzo al tendone, davanti al cancello */
  const middle = at(10.6, 0);
  /** l'ubriaco barcolla qui, nel passaggio fra le tavolate */
  const drunkAt = at(11.2, 0.9);
  /** chi parla al brindisi: il padre della sposa, in mezzo al tendone */
  const speaker = guests.find((g) => g.role === 'famiglia' && g.man && !g.old);
  const toastSpot = at(12.4, 0.6);
  dancers.forEach((g, i) => (g.slot = i));

  // il primo percorso costa un quarto di secondo (la griglia della strada si prepara lì): si paga mentre carica la notte
  o.nav.path(middle, at(20, 0));

  // ---- stato
  let mood: PartyMood = 'festa';
  let hitAt = -HIT_GAP;
  const music = createWeddingBand();
  /** il sospetto su di me (0–1) */
  let suspicion = 0;
  /** fino a quando un guaio appena visto conta come furto */
  let crimeUntil = 0;
  const said = new Map<string, number>();
  let greeted = false;
  let racket = 0;
  let racketAt = 0;
  let seenAt = -9;
  /** dove hanno visto l'ultima volta quelli che inseguono, e quando */
  const known = new Map<string, { pos: THREE.Vector3; t: number; now: boolean }>();
  /** chi è andato a vedere: dove, o dietro a chi */
  let check: { g: Guest; at: THREE.Vector3; by?: string; t0: number; there: number } | null = null;
  /** quanti percorsi si possono ancora calcolare in questo giro */
  let plans = 0;
  let lookIn = 0;
  let wasDance = false;
  let wasToast = false;
  /** per le prove: chi mi ha visto l'ultima volta */
  let caughtBy: number[] = [];
  let nearMe = false;
  let nonnaBack = false;
  let lookAt = 0;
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
  // le tavolate, da girarci attorno: la griglia della milizia non le conosce (ci sono solo stanotte)
  const TABLES = PARTY.tables.map(
    (tb) => [tb.x - 0.45, tb.x + 0.45, tb.z - 2.1, tb.z + 2.1] as const,
  );
  const crosses = (
    [ax, az]: [number, number],
    [bx, bz]: [number, number],
    [x0, x1, z0, z1]: (typeof TABLES)[number],
  ) => {
    let [t0, t1] = [0, 1];
    for (const [a, d, lo, hi] of [
      [ax, bx - ax, x0, x1],
      [az, bz - az, z0, z1],
    ] as const) {
      if (Math.abs(d) < 1e-6) {
        if (a <= lo || a >= hi) return false;
        continue;
      }
      const [u, w] = [(lo - a) / d, (hi - a) / d];
      t0 = Math.max(t0, Math.min(u, w));
      t1 = Math.min(t1, Math.max(u, w));
    }
    return t0 < t1;
  };
  /** il prossimo passo per andare da a a b senza camminare sulle tavolate */
  const around = (a: THREE.Vector3, b: THREE.Vector3) => {
    const [la, lb] = [local(a), local(b)];
    for (const tb of TABLES) {
      if (!crosses(la, lb, tb)) continue;
      const corners = [tb[0] - 0.25, tb[1] + 0.25].flatMap((x) =>
        [tb[2] - 0.25, tb[3] + 0.25].map((z) => [x, z] as [number, number]),
      );
      const len = (p: [number, number], q: [number, number]) =>
        Math.hypot(p[0] - q[0], p[1] - q[1]);
      let best: [number, number] | null = null;
      let short = Infinity;
      for (const c of corners) {
        if (crosses(la, c, tb) || len(la, c) < 0.08) continue;
        const rest = crosses(c, lb, tb)
          ? Math.min(
              ...corners
                .filter((k) => !crosses(c, k, tb) && !crosses(k, lb, tb))
                .map((k) => len(c, k) + len(k, lb)),
            )
          : len(c, lb);
        if (len(la, c) + rest < short) [short, best] = [len(la, c) + rest, c];
      }
      if (best) return at(best[0], best[1]);
    }
    return b;
  };
  /** cammina verso to, sotto il tendone e lì attorno; true quando ci è arrivato */
  const walkTo = (g: Guest, to: THREE.Vector3, speed: number, dt: number) => {
    const next = around(g.pos, to);
    tmp.copy(next).sub(g.pos).setY(0);
    const d = tmp.length();
    if (d < 0.05) return next === to;
    g.pos.addScaledVector(tmp.normalize(), Math.min(d, speed * dt));
    g.pos.y = next.y;
    g.yaw = Math.atan2(-tmp.x, -tmp.z);
    return next === to && d < 0.1;
  };
  /**
   * Va fin lì passando per dove si passa: la strada, il cancello, la porta, le stanze (gli stessi punti della milizia).
   * Un muro davanti non si attraversa mai: ci si ferma e si cerca un'altra strada. True quando è arrivato
   */
  const go = (g: Guest, to: THREE.Vector3, speed: number, dt: number) => {
    g.stray = true;
    g.replan -= dt;
    if (g.replan <= 0 && plans > 0 && (!g.goal || !g.way.length || g.goal.distanceTo(to) > 0.6)) {
      if (g.goal && !g.way.length && g.pos.distanceTo(to) < 0.4) return true;
      plans--;
      g.goal = to.clone();
      g.way = o.nav.path(g.pos, to);
      g.replan = 0.6;
    }
    const goal = g.way[0];
    if (!goal) return false;
    const next = around(g.pos, goal);
    tmp.copy(next).sub(g.pos).setY(0);
    const d = tmp.length();
    if (d < 0.15) {
      if (next === goal) g.way.shift();
      return !g.way.length;
    }
    tmp.normalize();
    const s = Math.min(d, speed * dt);
    eye.copy(g.pos).addScaledVector(tmp, s + 0.25);
    if (o.nav.walled(g.pos, eye)) {
      g.way = [];
      return false;
    }
    g.yaw = Math.atan2(-tmp.x, -tmp.z);
    g.pos.addScaledVector(tmp, s);
    // fuori si segue la terra; sui gradini e in casa la quota dei punti
    const ground = o.heightAt(g.pos.x, g.pos.z);
    g.pos.y =
      goal.y > ground + 0.2 || g.pos.y > ground + 0.25
        ? g.pos.y + ((goal.y - g.pos.y) * s) / d
        : ground;
    return false;
  };
  /** chi può inseguire o andare a vedere: sempre gli stessi, in fila, su ogni schermo */
  const tough = guests
    .filter((g) => g.man && !g.old && g.role !== 'banda' && g.extra !== 'ubriaco')
    .sort((a, b) => Number(b.role === 'famiglia') - Number(a.role === 'famiglia') || a.i - b.i);
  /** dove si scappa dagli spari: per la strada e nei prati, lontano dal tendone */
  const REFUGE = [
    [27, 9],
    [27, -10],
    [21, 20],
    [21, -21],
    [30, 1],
    [13, 25],
  ].map(([x, z]) => at(x!, z!));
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

  const say = (ev: PartyEvents, key: string, t: number, line: string, every = 12) => {
    if (t - (said.get(key) ?? -99) < every) return;
    said.set(key, t);
    ev.lines.push(line);
  };
  /** cosa si nota di me adesso: la più grave */
  const oddness = (me: PartyMe, noto: boolean, onDuty: boolean): Reason | null => {
    if (me.armed || me.carry === 'corpo') return 'arma';
    // il vino e il maiale li può prendere chiunque sia vestito bene: li sta portando a tavola
    if ((me.taking ?? me.carry) === 'festa' && !me.lack.length) return 'aiuta';
    if (me.taking) return onDuty && me.taking === 'buste' ? 'buste' : 'prende';
    if (me.carry) return 'porta';
    if (noto) return 'noto';
    if (v.inHouse(me.feet)) return me.lack.length ? 'casa' : 'bagno';
    // allo stender ci si può stare vestiti come si vuole
    if (me.lack.length && inArea(me.feet, 0.5) && me.feet.distanceTo(rack) > 2.6) return 'vestito';
    return null;
  };
  /** il sospetto: sale con chi mi guarda, scende se non mi guarda nessuno */
  function suspect(
    dt: number,
    t: number,
    me: PartyMe,
    noto: boolean,
    dance: boolean,
    toasting: boolean,
    onDuty: Role,
    ev: PartyEvents,
  ) {
    if (!greeted && !me.gone && inArea(me.feet, 14)) {
      greeted = true;
      ev.lines.push(
        me.lack.length
          ? L(
              `Un matrimonio! Vestito così non passi da invitato: ti serve ${lackText(me.lack)}. Prendi in prestito dallo stender accanto al tendone.`,
              `A wedding! Dressed like that you won’t pass for a guest: you need ${lackText(me.lack)}. Borrow from the rack beside the tent.`,
              `¡Una boda! Vestido así no pasas por invitado: te hace falta ${lackText(me.lack)}. Coge algo prestado del perchero junto a la carpa.`,
            )
          : L(
              'Un matrimonio! Sei vestito bene: a mani vuote ti prendono per un parente.',
              'A wedding! You’re well dressed: empty-handed, they take you for a relative.',
              '¡Una boda! Vas bien vestido: con las manos vacías te toman por un pariente.',
            ),
      );
    }
    const watchers = me.gone
      ? []
      : guests.filter(
          (g) =>
            !g.down &&
            g.extra !== 'ubriaco' &&
            !(dance && inDance(g, t) && !g.stray) &&
            !(toasting && g.role !== 'banda' && g.role !== 'nonna' && !g.stray) &&
            sees(g, me.feet),
        );
    const why = watchers.length
      ? oddness(
          me,
          noto,
          watchers.some((g) => g.role === onDuty),
        )
      : null;
    if (!why) {
      suspicion = Math.max(0, suspicion - COOL * dt);
      return;
    }
    const near = Math.min(...watchers.map((g) => g.pos.distanceTo(me.feet)));
    const eyes = Math.min(1.5, 1 + (watchers.length - 1) * 0.25);
    suspicion += RATE[why] * dt * eyes * (near < 3 ? 1 : near < 6 ? 0.6 : 0.35);
    if (CRIME.includes(why)) crimeUntil = t + 3;
    if (suspicion < 1) {
      if (suspicion > 0.35) say(ev, why, t, warning(why, me));
      return;
    }
    caughtBy = watchers.map((g) => g.i);
    if (t < crimeUntil) {
      suspicion = 0;
      ev.caught = me.feet.clone();
      ev.lines.push(
        watchers.some((g) => g.role === 'nonna')
          ? L(
              'La nonna lascia cadere i piatti: «Ladri!»',
              'Granny drops the plates: “Thieves!”',
              'A la abuela se le caen los platos: «¡Ladrones!»',
            )
          : L('«Al ladro! Fermatelo!»', '“Thief! Stop him!”', '«¡Al ladrón! ¡Paradlo!»'),
      );
    } else {
      suspicion = 0.6;
      ev.escort = true;
      say(
        ev,
        'fuori',
        t,
        L(
          '«Questo qui chi lo conosce?» Uno viene ad accompagnarti fuori: allontanati.',
          '“Does anyone know this one?” Someone is coming to see you out: walk away.',
          '«¿Y este de quién es?» Uno viene a echarte: aléjate.',
        ),
      );
    }
  }
  /** a un terzo di barra: cosa stanno notando, e cosa fare */
  const warning = (why: Reason, me: PartyMe) =>
    ({
      arma: () =>
        L('Ti vedono: mettila via!', 'They can see you: put that away!', '¡Te ven: guarda eso!'),
      prende: () =>
        L(
          'Ti stanno guardando le mani…',
          'They’re watching your hands…',
          'Te están mirando las manos…',
        ),
      buste: () =>
        L(
          'Chi fa la guardia alle buste ti guarda!',
          'Whoever guards the envelopes is watching you!',
          '¡Quien vigila los sobres te está mirando!',
        ),
      porta: () =>
        L(
          'Notano quello che ti porti via: gira alla larga.',
          'They notice what you’re carrying off: stay clear of them.',
          'Se fijan en lo que te llevas: pasa de lejos.',
        ),
      aiuta: () =>
        L(
          '«Dove lo porti?» Per ora ti credono uno della cucina.',
          '“Where are you taking that?” For now they think you’re kitchen help.',
          '«¿Adónde lo llevas?» De momento te toman por uno de la cocina.',
        ),
      casa: () =>
        L(
          '«E tu cosa ci fai in casa?»',
          '“And what are you doing in the house?”',
          '«¿Y tú qué haces en la casa?»',
        ),
      bagno: () =>
        L(
          '«Il bagno è fuori, in fondo al cortile, figliolo.»',
          '“The toilet’s outside, back of the yard, dear.”',
          '«El baño está fuera, al fondo del patio, hijo.»',
        ),
      vestito: () =>
        L(
          `Ti guardano storto: ti serve ${lackText(me.lack)}.`,
          `They’re giving you looks: you need ${lackText(me.lack)}.`,
          `Te miran mal: te hace falta ${lackText(me.lack)}.`,
        ),
      noto: () =>
        L(
          'Ti riconoscono: sei quello di prima!',
          'They recognise you: you’re the one from before!',
          'Te reconocen: ¡eres el de antes!',
        ),
    })[why]();
  /** nella rissa: chi vedono ancora di quelli che inseguono (4 volte al secondo) */
  function watchThieves(t: number, crew: PartyThief[], wanted: readonly string[], ev: PartyEvents) {
    if (t < lookAt && lookAt - t < 1) return;
    lookAt = t + 0.25;
    for (const [n, c] of crew.entries()) {
      if (!wanted.includes(c.id)) continue;
      chest.copy(c.pos).setY(c.pos.y + 0.9);
      const now =
        !c.hidden &&
        c.pos.distanceTo(center) < CHASE_REACH &&
        guests.some((g) => {
          if (g.down || g.pos.distanceTo(c.pos) > (tough.includes(g) ? CHASE_SIGHT : SIGHT))
            return false;
          return !o.blocked(eye.copy(g.pos).setY(g.pos.y + 1.5), chest);
        });
      const last = known.get(c.id);
      if (now) known.set(c.id, { pos: c.pos.clone(), t, now });
      else if (last) last.now = false;
      if (now && n === 0 && t - seenAt > 1) {
        seenAt = t;
        ev.seen = true;
      }
    }
  }

  return {
    apt: v.apt,
    get lights() {
      return lights;
    },
    /** la musica copre il rumore: vicino al tendone, in casa e in cantina, finché non scoppia la rissa */
    covers(p: THREE.Vector3) {
      if (mood !== 'festa') return false;
      return p.distanceTo(at(PARTY.tent.x, PARTY.tent.z)) < COVER || v.inHouse(p) || v.inCellar(p);
    },
    /**
     * Il rumore che faccio in casa mentre c'è la festa (ogni mezzo secondo): la musica ne copre una parte, il doppio
     * durante la hora. True quando è troppo e qualcuno deve venire a vedere
     */
    racket(p: THREE.Vector3, loud: number) {
      const t = clock();
      racket = Math.max(0, racket - (t - racketAt) * 0.3);
      racketAt = t;
      if (!v.inHouse(p) || mood !== 'festa') return false;
      racket += Math.max(0, loud - MASKED * (danceOn(t, false) ? 2 : 1));
      if (racket < RACKET) return false;
      racket = 0;
      return true;
    },
    /** uno va a vedere (dal server): lì, o dietro a `by` per accompagnarlo fuori */
    check(to: THREE.Vector3, by?: string) {
      const g = tough.find((x) => !x.down);
      if (g && mood === 'festa') check = { g, at: to, by, t0: clock(), there: 0 };
    },
    /** lo stender dei vestiti in prestito */
    rack: at(RACK.x, RACK.z, 1.1),
    /** il sospetto da mostrare (null: lontano dalla festa, o festa finita) */
    get suspicion() {
      return mood === 'festa' && (suspicion > 0.02 || nearMe) ? suspicion : null;
    },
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
        stray: g.stray,
        checks: check?.g === g,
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
    /** sto ballando la hora (niente E, niente clic) */
    get dancing() {
      return !!mine;
    },
    update(
      dt: number,
      me: PartyMe,
      crew: PartyThief[],
      now: PartyMood,
      wanted: readonly string[],
    ): PartyEvents {
      const ev: PartyEvents = {
        lines: [],
        caught: null,
        seen: false,
        escort: false,
        hit: null,
        out: null,
        danceTo: null,
      };
      const t = clock();
      plans = 1;
      if (now !== mood) {
        mood = now;
        check = null;
        suspicion = 0;
        if (now === 'rissa') {
          // il primo posto dove cercare: dov'è adesso chi hanno visto
          for (const c of crew)
            if (wanted.includes(c.id)) known.set(c.id, { pos: c.pos.clone(), t, now: true });
        } else known.clear();
        if (now !== 'festa') mine = null;
        for (const g of guests) {
          g.goal = null;
          g.way = [];
          g.replan = 0;
        }
      }
      const caos = mood !== 'festa';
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
      nearMe = near;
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
      const me0 = crew[0];
      if (mood === 'rissa') watchThieves(t, crew, wanted, ev);
      const team = mood === 'rissa' ? tough.filter((g) => !g.down).slice(0, CHASERS) : [];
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
          // un giro ogni NONNA_EVERY, sempre alla stessa ora per tutti: porta fuori i piatti, serve ai tavoli, e
          // rientra in cucina. Solo gli spari la fermano
          if (mood !== 'panico') {
            const out = tripLen / 0.9;
            const s = t % NONNA_EVERY;
            const back = s >= NONNA_EVERY - out;
            let d =
              s < NONNA_IN
                ? 0
                : back
                  ? tripLen - (s - NONNA_EVERY + out) * 0.9
                  : Math.min(tripLen, (s - NONNA_IN) * 0.9);
            if (back && !nonnaBack && !me.gone && v.inHouse(me.feet))
              ev.lines.push(
                L(
                  'La nonna sta rientrando in cucina: spostati, o fatti trovare a mani vuote.',
                  'Granny is coming back to the kitchen: move, or let her find you empty-handed.',
                  'La abuela vuelve a la cocina: apártate, o que te encuentre con las manos vacías.',
                ),
              );
            nonnaBack = back;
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
            g.yaw = yawTo(back ? c : a, back ? a : c);
            g.wobble.update(dt, g.pos, g.yaw, prev.distanceTo(g.pos) / Math.max(dt, 1e-3));
            arms(g, 1.1, 1.1);
          } else arms(g, 2.6, 2.6, 0.3);
          pose(g, false);
          continue;
        }
        const prev = g.pos.clone();
        /** le gambe vanno con la strada fatta davvero */
        const legs = () =>
          g.wobble.update(dt, g.pos, g.yaw, prev.distanceTo(g.pos) / Math.max(dt, 1e-3));
        if (mood === 'panico') {
          // gli spari: via tutti, ognuno verso un angolo diverso; arrivati lì restano con le mani in testa
          const to = REFUGE[g.i % REFUGE.length]!;
          tmp.set((g.i % 3) - 1, 0, (g.i % 4) - 1.5);
          go(g, to.clone().add(tmp), g.old ? 1.8 : g.man ? 3.7 : 3.1, dt);
          legs();
          arms(g, 2.6, 2.6 - Math.sin(t * 7 + g.phase) * 0.3, 0.4);
          pose(g, false);
          continue;
        }
        const k = team.indexOf(g);
        if (k >= 0) {
          const prey = wanted
            .flatMap((id) => {
              const last = known.get(id);
              const c = crew.find((x) => x.id === id);
              return c && last && t - last.t < LOST && last.pos.distanceTo(center) < CHASE_REACH
                ? [{ ...c, last }]
                : [];
            })
            .sort((a, b) => (a.id < b.id ? -1 : 1));
          const p = prey[k % Math.max(1, prey.length)];
          if (p) {
            const d = g.pos.distanceTo(p.last.pos);
            const mineNow = p.id === me0?.id;
            if (p.armed && p.last.now && d < HANDS_UP) {
              // un'arma in faccia: mani in alto, e indietro piano
              tmp.copy(g.pos).sub(p.last.pos).setY(0).normalize();
              const back = g.pos.clone().addScaledVector(tmp, 1);
              if (d < HANDS_UP - 1.5 && !o.nav.walled(g.pos, back)) walkTo(g, back, 1.3, dt);
              g.stray = true;
              g.way = [];
              g.yaw = yawTo(g.pos, p.last.pos);
              arms(g, 2.7, 2.7, 0.3);
            } else if (p.down || (mineNow && t - hitAt < HIT_REST)) {
              // è a terra: gli stanno attorno a gridare
              g.yaw = yawTo(g.pos, p.last.pos);
              arms(g, 1.9 + Math.sin(t * 8 + g.phase) * 0.5, 0.6, 0.2);
            } else {
              // non tutti nello stesso punto: chi è dietro aspetta
              const crowded = team.some((x, j) => j < k && x.pos.distanceTo(g.pos) < 0.65);
              if (d > 0.7 && !crowded) go(g, p.last.pos, CHASE_SPEED, dt);
              else if (!p.last.now) g.yaw += dt * 2;
              arms(g, 1.4 + Math.sin(t * 9 + g.phase) * 0.6, 1.4 - Math.sin(t * 9 + g.phase) * 0.6);
              if (
                mineNow &&
                !me.gone &&
                t - hitAt > HIT_GAP &&
                g.pos.distanceTo(me.feet) < HIT_RANGE &&
                !o.nav.walled(g.pos, me.feet)
              ) {
                hitAt = t;
                ev.hit = me.feet.clone().sub(g.pos).setY(0).normalize().multiplyScalar(5).setY(1.5);
              }
            }
            legs();
            pose(g, false);
            continue;
          }
        }
        if (check?.g === g) {
          const c = check;
          const who = c.by ? crew.find((x) => x.id === c.by) : undefined;
          const to = who ? who.pos : c.at;
          const gone = !!c.by && (!who || (!v.inHouse(who.pos) && !inArea(who.pos, 4)));
          const there =
            g.pos.distanceTo(to) < (who ? 1.2 : 0.6) &&
            Math.abs(g.pos.y - to.y) < 1 &&
            !o.nav.walled(g.pos, to);
          if (there && !c.there) c.there = t;
          if (!c.there) go(g, to, WALK * 1.5, dt);
          else if (who) {
            g.yaw = yawTo(g.pos, who.pos);
            if (who.id === me0?.id && !me.gone && (me.lack.length || v.inHouse(me.feet))) {
              // fuori: verso la strada
              ev.out = at(20, 0).sub(at(8, 0)).setY(0).normalize().multiplyScalar(6).setY(1.2);
              suspicion = 0;
            }
          } else g.yaw += Math.sin(t * 1.7) * dt * 2.4;
          arms(g, there && who ? 1.6 : 0.2, there && who ? 1.6 : 0.9);
          legs();
          pose(g, false);
          if (gone || t - c.t0 > CHECK_FOR || (c.there && (who || t - c.there > LOOK_FOR)))
            check = null;
          continue;
        }
        if (g.stray) {
          // finito: torna al suo posto, a piedi, per la strada giusta
          // (sotto il tendone girando attorno alle tavolate; da fuori prima fino al passaggio in mezzo, se no chi siede
          // contro lo steccato ci arriverebbe dalla parte del cortile)
          const [x] = local(g.pos);
          const tent = inArea(g.pos, 0.6) && x > 8.15;
          if (
            tent
              ? walkTo(g, g.stand, WALK * 1.3, dt)
              : g.role === 'banda' && go(g, g.stand, WALK * 1.3, dt)
          ) {
            g.stray = false;
            g.goal = null;
            g.way = [];
            if (g.role === 'banda') g.yaw = yawTo(g.pos, center);
          } else if (!tent && g.role !== 'banda') go(g, middle, WALK * 1.3, dt);
          legs();
          arms(g, 0, 0);
          pose(g, false);
          continue;
        }
        if (caos) {
          // gli altri si alzano a guardare e a gridare, ma non si muovono
          const last = [...known.values()][0];
          if (g.role === 'banda' || g.extra || step(g, g.stand, WALK))
            g.yaw = yawTo(g.pos, last?.pos ?? center);
          arms(g, 2.4, 2.4 - Math.sin(t * 6 + g.phase) * 0.3, 0.2);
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
      if (!caos && lookIn <= 0) {
        lookIn = 0.2;
        suspect(0.2, t, me, wanted.includes(me0?.id ?? ''), dance, toasting, onDuty, ev);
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
