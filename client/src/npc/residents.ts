import * as THREE from 'three';
import {
  PHONES_FIRST,
  isShiftHome,
  outingAt,
  outingOf,
  payNight,
  tl,
  partyVilla,
  residentKey,
  rollApartment,
  type FamilyMember,
  type Outing,
  type ResidentKind,
  type ResidentLevel,
  type ResidentState,
  wrapAngle,
} from '@game/shared';
import { assetMesh } from '../assets';
import { inHand, lieDown, raiseArm } from '../assets/gente';
import type { PointLight } from '../render/lights';
import type { ApartmentInfo } from '../world/apartments/apartment';
import { sfx } from '../audio/sfx';
import { createPatrol, yawTo, type Patrol } from './patrol';
import { placed, SEATED, STANDING, type Capsule } from '../combat/shooting';
import { civilGun, type CivilGun } from './civilGun';
import { createSightCone } from './sightCone';
import { commuteAt, createRider, type Commute } from './commute';
import type { PersonLook, Ragdoll } from '../characters/ragdoll';
import { createWobble } from '../characters/wobble';
import { gaitOf } from './acting';

// Chi abita negli appartamenti, di notte. Chi c'è lo decide il bottino della notte (rollApartment).
// Quanto dorme e cosa fa da sveglio lo decide il server (uguale per tutti):
//   level 0 dorme · 1 si è girato · 2 sveglio del tutto (ha urlato)
//   mode (assente = a letto, o in giro per casa se non dorme: patrol.ts): controlla · insegue · telefona · mani-su · a-terra · legato · scappa
// Qui si anima lo stato e si guarda cosa vede: ogni client controlla solo sé stesso (mi vede? gli
// punto la pistola? mi colpisce?) e lo dice al server.
//
// Chi è in piedi ha un cono di vista, disegnato per terra (sightCone.ts). Starci dentro non vuol dire
// essere presi: il sospetto (`aware`) sale in fretta da vicino, in piedi, con la torcia, di corsa; piano
// se stai accucciato, fermo, al buio, e cala quando non ti vede più. A metà viene a controllare
// (`suspect`), pieno ti ha visto (`spot`). Alle spalle ci si passa, accucciati.
//
// Chi è stato steso si rialza e va al telefono dell'ingresso (items/phones.ts): lo si ferma puntandogli
// l'arma, spaccando il telefono, legandolo con lo scotch, o prendendolo alle spalle mentre un compagno
// gli tiene l'arma puntata (captives).
//
// Chi ha un turno (shared/src/shifts.ts) esce e rientra con l'orologio: fuori casa sta sulla sua strada
// (npc/commute.ts), a `s` metri dall'ingresso, e se lì vede dei ladri corre su a telefonare.
//
// Ognuno a modo suo:
// - nonna: sente tutto, non insegue: se ti vede va al telefono e chiama la milizia
//   (fermala puntandole la pistola, o scappa prima che finisca);
// - nonno: ti viene addosso con la scopa, carica il colpo (lo vedi alzare la scopa: spostati),
//   ma ha il fiato corto e ogni tanto si ferma ansimando;
// - ubriaco: dorme sodo, barcolla, ti tira la bottiglia da lontano; a volte ti scambia per un amico.
// Di rado (rollApartment: armed) chiunque dei tre ha una vecchia pistola o un fucile da caccia: se ti vede non
// chiama e non insegue, ti punta e prende la mira (ARMED_AIM_S, braccia tese e una frase), poi spara. Chi è mirato
// guarda se il colpo lo prende (muri, mobili, armadio) e lo dice al server, che lo toglie di gioco.

/** quanto prende la mira prima di sparare (il server conta lo stesso: RES_AIM_MS in server/src/room/residents.ts) */
const ARMED_AIM_S = 1.6;
/** oltre questa distanza non ci prende */
const ARMED_RANGE = 14;

interface Resident {
  /** chi è per il server: la casa, o nelle villette la casa e il posto in famiglia (residentKey) */
  key: string;
  apt: ApartmentInfo;
  kind: ResidentKind;
  level: ResidentLevel;
  state: ResidentState | null;
  sleeper: THREE.Group;
  /** busto che si tira su (gira attorno ai fianchi) */
  su: THREE.Group;
  /** lo tira su di tanto (radianti), con le gambe ferme sotto la coperta */
  lift: (a: number) => void;
  /** il corpo sdraiato: da qui parte il ragdoll */
  lying: THREE.Group;
  /** la coperta (o, sul divano, il cuscino e la bottiglia) */
  cover: THREE.Group;
  onSofa: boolean;
  rise: number;
  standing: THREE.Group;
  up: boolean;
  wobble: ReturnType<typeof createWobble>;
  tags: Record<string, THREE.Group>;
  /** dove si alza (accanto al letto o al divano) */
  home: THREE.Vector3;
  pos: THREE.Vector3;
  yaw: number;
  light: PointLight;
  /** nonno: carica del colpo (s), fiato, pausa; tutti: attesa fra un colpo e l'altro */
  windup: number;
  breath: number;
  rest: number;
  cool: number;
  /** quando posso ridire al server "mi vede" / "gli punto la pistola", e la prossima frase */
  spotIn: number;
  aimIn: number;
  lineIn: number;
  /** il giro di chi non dorme, e se ci è già sopra (o lo sta raggiungendo) */
  patrol: Patrol | null;
  onPatrol: boolean;
  /** strada fra le stanze verso dove sta andando, da rifare fra tot */
  path: THREE.Vector3[];
  pathIn: number;
  pathGoal: THREE.Vector3;
  /** quanto si è accorto di me (0..1), portata attuale della vista, prossimo `suspect` */
  aware: number;
  range: number;
  suspectIn: number;
  cone: ReturnType<typeof createSightCone> | null;
  walked: number;
  last: THREE.Vector3;
  /** steso da un colpo: al posto del modello c'è il ragdoll */
  rag: Ragdoll | null;
  /** legato con lo scotch: seduto per terra, al posto del modello in piedi */
  tied: THREE.Group | null;
  /** l'arma, se è armato (rollApartment: armed), quella che ha in mano, e da quanto prende la mira */
  gun: 'pistolaVecchia' | 'fucileCaccia' | null;
  gunObj: CivilGun | null;
  aimT: number;
  /** ho già detto al server com'è andato questo colpo */
  fired: boolean;
  /** l'orario di stanotte e la sua strada, se ne ha uno; `off`: è saltato, resta in casa */
  outing: Outing | null;
  commute: Commute | null;
  off: boolean;
  /** fuori casa: a quanti metri dall'ingresso (null: è dentro) */
  s: number | null;
  /** al lavoro (o in sella): in giro non c'è */
  gone: boolean;
  rider: ReturnType<typeof createRider> | null;
  /** ha già salutato */
  greeted: boolean;
}

interface Bottle {
  obj: THREE.Object3D;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  mine: boolean;
}

export interface Person {
  id: string;
  pos: THREE.Vector3;
}

/** il mio giocatore: per vedere se mi vedono, se mi colpiscono, se punto la pistola */
export interface Me {
  id: string;
  feet: THREE.Vector3;
  eye: THREE.Vector3;
  look: THREE.Vector3;
  crouching: boolean;
  torch: boolean;
  moving: boolean;
  running: boolean;
  /** chiuso in un armadio */
  hidden: boolean;
  gun: boolean;
  /** per le scale si capisce che non sono un vicino: roba in mano, arma, accucciato, di corsa, sto scassinando */
  shady: boolean;
}

export interface ResidentEvents {
  hit: { push: THREE.Vector3; kind: ResidentKind; fall: boolean } | null;
  /** l'abitante armato che mirava me ha sparato: mi ha preso? */
  shot: { apt: string; hit: boolean } | null;
  spotted: string[];
  suspected: string[];
  aimed: string[];
  /** frasi da far vedere (solo se sono lì vicino) */
  lines: string[];
  /** chi è rientrato adesso; dove si sente chi arriva, quando io sono in casa sua */
  back: { key: string; at: THREE.Vector3 }[];
  coming: {
    apt: ApartmentInfo;
    what: 'canto' | 'bici' | 'portone' | 'chiave';
    at: THREE.Vector3;
  }[];
  /** villette col cancello da tenere aperto: ci sta passando chi rientra */
  gates: string[];
  /** chi canta, e dov'è */
  singing: THREE.Vector3[];
  /** porte di casa che si aprono e si richiudono al passaggio di chi ci abita */
  doors: ApartmentInfo[];
}

const SPEED: Record<ResidentKind, number> = {
  nonna: 0.8,
  nonno: 1.8,
  ubriaco: 1.1,
  padre: 2,
  madre: 0.95,
  operaio: 1.9,
  moglie: 0.95,
  figlio: 1.2,
};
/** andatura di chi gira per casa di notte (m/s) */
const PATROL_SPEED: Record<ResidentKind, number> = {
  nonna: 0.6,
  nonno: 0.85,
  ubriaco: 0.65,
  padre: 0.9,
  madre: 0.7,
  operaio: 0.9,
  moglie: 0.7,
  figlio: 0.7,
};
/** com'è fatto: un modello solo, a letto, in piedi, legato e a terra (assets/gente.ts) */
const LOOK: Record<ResidentKind, PersonLook & { id: string }> = {
  nonna: { id: 'abitante', person: 'nonna' },
  nonno: { id: 'abitante', person: 'nonno' },
  ubriaco: { id: 'abitante', person: 'ubriaco' },
  padre: { id: 'padre-villetta', person: '' },
  madre: { id: 'madre-villetta', person: '' },
  operaio: { id: 'persona', person: 'operaio' },
  moglie: { id: 'madre-villetta', person: '' },
  figlio: { id: 'figlio-grande', person: '' },
};
/** chi ti viene addosso a mani (o a scopa) */
const BRAWLERS: readonly ResidentKind[] = ['nonno', 'padre', 'operaio'];
/** il piano del letto, dal pavimento */
const BED_TOP = 0.66;
/** da quanto lontano si sente cantare il figlio che torna (metri di strada prima del cancello) */
const SING_FROM = 30;
/** di corsa su per le scale, a telefonare (m/s) */
const RUN_HOME = 2.6;
/** quanto prima di uscire va verso la porta (s) */
const TO_THE_DOOR = 6;
/** legato: seduto per terra con lo scotch addosso */
const tieUp = (m: ReturnType<typeof assetMesh>) => m.group.add(assetMesh('legatura').group);
const bodyMesh = (kind: ResidentKind, n = -1) =>
  assetMesh(LOOK[kind].id, { variant: LOOK[kind].person || undefined, n });
/** quanto lontano vedono (m) con me in piedi e la torcia accesa [proposta] */
const SIGHT: Record<ResidentKind, number> = {
  nonna: 6,
  nonno: 7,
  ubriaco: 4.5,
  padre: 7,
  madre: 6.5,
  operaio: 7,
  moglie: 6.5,
  // vede doppio
  figlio: 3.8,
};
/** metà apertura del cono */
const HALF_FOV = THREE.MathUtils.degToRad(42);
/** altezza a cui passa lo sguardo che cerca me: in piedi sopra i tavoli e i divani, accucciato no */
const EYE_UP = 1.4;
const EYE_DOWN = 0.9;
/** quanto in fretta se ne dimentica (al secondo) [proposta] */
const FORGET = 0.2;

/** quanto mi faccio notare al secondo dentro il cono, a distanza d su una portata range [proposta] */
function noticeRate(me: Me, lit: boolean, d: number, range: number) {
  return (
    (0.25 + 1.15 * Math.max(0, 1 - d / range) + (d < 1.2 ? 1.5 : 0)) *
    (me.crouching ? 0.55 : 1) *
    (lit ? 1.25 : 0.8) *
    (me.running ? 1.7 : me.moving ? 1.2 : 0.75)
  );
}

const LINES = tl(
  {
    giro: [
      '«Dove ho messo gli occhiali…»',
      '«Questo caldo non fa dormire.»',
      '«Spengo tutto e vado a letto.»',
    ],
    controlla: [
      '«Chi è là?»',
      '«Mitică, sei tu?»',
      '«C’è qualcuno?»',
      '«Guarda che accendo la luce!»',
    ],
    nonna: ['La nonna sta chiamando la milizia!', '«Pronto? Milizia? Ladri!»'],
    telefona: [
      'Sta chiamando la milizia!',
      '«Pronto, milizia? Mi hanno menato in casa mia!»',
      '«Via Dacia, sì, presto!»',
    ],
    legato: ['«Mmmh! MMMH!»', '«Mmmf… mmh.»'],
    nonno: ['«Ti spacco la scopa in testa!»', '«Fermo lì, delinquente!»'],
    padre: ['«Fuori da casa mia!»', '«Ti rompo le ossa, ladro!»', '«Mariana, chiama la milizia!»'],
    operaio: ['«Dodici ore di turno e trovo te!»', '«Fuori! Fuori di qui!»'],
    saluto: ['«Buonasera.»', '«Buonasera. Fa caldo, eh?»', '«’Sera. Che turno, stanotte…»'],
    sbronzo: ['«Ehi, amico… ce l’hai una sigaretta?»', '«Zitti tutti… che mamma dorme.»'],
    scale: ['«E voi chi siete? Ladri! LADRI!»', '«Quella roba è mia! Milizia!»'],
    ubriaco: ['«Vieni qua che ti offro da bere… e poi ti meno!»', '«Questa era piena, sai?»'],
    maniSu: ['«Non sparare! Prendi tutto!»', '«Va bene, va bene…»'],
    scappa: ['«Prendete quello che volete, ma andate via!»'],
    mira: ['«Fermo! Non ti muovere!»', '«Casa mia, ladro. Casa mia.»', '«Questo è carico, sai?»'],
  },
  {
    giro: [
      '“Where did I put my glasses…”',
      '“Can’t sleep in this heat.”',
      '“Lights off, off to bed.”',
    ],
    controlla: [
      '“Who’s there?”',
      '“Mitică, is that you?”',
      '“Anybody there?”',
      '“I’m turning the light on, you know!”',
    ],
    nonna: ['Granny is calling the police!', '“Hello? Police? Thieves!”'],
    telefona: [
      'They’re calling the police!',
      '“Hello, police? I got beaten up in my own home!”',
      '“Dacia Street, yes, hurry!”',
    ],
    nonno: ['“I’ll break this broom over your head!”', '“Stay right there, you crook!”'],
    padre: [
      '“Get out of my house!”',
      '“I’ll break your bones, thief!”',
      '“Mariana, call the police!”',
    ],
    operaio: ['“Twelve hours on shift and I find you!”', '“Out! Get out of here!”'],
    saluto: ['“Evening.”', '“Evening. Hot, isn’t it?”', '“Evening. What a shift tonight…”'],
    sbronzo: ['“Hey, mate… got a smoke?”', '“Shhh, everybody… mum’s asleep.”'],
    scale: ['“Who are you lot? Thieves! THIEVES!”', '“That’s my stuff! Police!”'],
    ubriaco: [
      '“Come here, let me buy you a drink… then I’ll beat you up!”',
      '“This one was full, you know?”',
    ],
    maniSu: ['“Don’t shoot! Take everything!”', '“All right, all right…”'],
    scappa: ['“Take whatever you want, just go!”'],
    mira: [
      '“Freeze! Don’t you move!”',
      '“My house, thief. My house.”',
      '“This one’s loaded, you know?”',
    ],
  },
  {
    giro: [
      '«¿Dónde habré puesto las gafas…?»',
      '«Con este calor no hay quien duerma.»',
      '«Lo apago todo y a la cama.»',
    ],
    controlla: [
      '«¿Quién anda ahí?»',
      '«Mitică, ¿eres tú?»',
      '«¿Hay alguien?»',
      '«¡Que enciendo la luz!»',
    ],
    nonna: ['¡La abuela está llamando a la milicia!', '«¿Oiga? ¿Milicia? ¡Ladrones!»'],
    telefona: [
      '¡Está llamando a la milicia!',
      '«¿Oiga, milicia? ¡Me han pegado en mi propia casa!»',
      '«Calle Dacia, sí, ¡rápido!»',
    ],
    nonno: ['«¡Te rompo la escoba en la cabeza!»', '«¡Quieto ahí, granuja!»'],
    padre: [
      '«¡Fuera de mi casa!»',
      '«¡Te rompo los huesos, ladrón!»',
      '«¡Mariana, llama a la milicia!»',
    ],
    operaio: ['«¡Doce horas de turno y te encuentro a ti!»', '«¡Fuera! ¡Fuera de aquí!»'],
    saluto: ['«Buenas noches.»', '«Buenas. Qué calor, ¿eh?»', '«Buenas. Vaya turno, esta noche…»'],
    sbronzo: ['«Oye, amigo… ¿tienes un cigarro?»', '«Callad todos… que mamá duerme.»'],
    scale: ['«¿Y vosotros quiénes sois? ¡Ladrones! ¡LADRONES!»', '«¡Eso es mío! ¡Milicia!»'],
    ubriaco: [
      '«Ven aquí, que te invito a un trago… ¡y luego te zurro!»',
      '«Esta estaba llena, ¿sabes?»',
    ],
    maniSu: ['«¡No dispares! ¡Llévatelo todo!»', '«Vale, vale…»'],
    scappa: ['«¡Llévate lo que quieras, pero vete!»'],
    mira: [
      '«¡Quieto! ¡No te muevas!»',
      '«Mi casa, ladrón. Mi casa.»',
      '«Esta está cargada, ¿sabes?»',
    ],
  },
);
/** a terra o in braccio: c'è il ragdoll, non vede e non sente */
const LYING = ['a-terra', 'in-braccio', 'morto'];
const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)]!;

export function createResidents(
  scene: THREE.Scene,
  apartments: ApartmentInfo[],
  lootSeed: number,
  /** true se fra due punti c'è un muro (la vista degli abitanti) */
  blocked: (a: THREE.Vector3, b: THREE.Vector3) => boolean,
  /** distanza del primo muro o mobile lungo una direzione */
  ray: (from: THREE.Vector3, dir: THREE.Vector3, max: number) => number,
  /** un corpo che cade */
  limp: (
    feet: THREE.Vector3,
    yaw: number,
    look: PersonLook,
    push: THREE.Vector3,
    /** com'era girato, se era a letto o sul divano */
    lie?: THREE.Quaternion,
  ) => Ragdoll,
  /** la strada di chi ha un turno, da casa al lavoro */
  commuteOf: (apt: ApartmentInfo) => Commute | null,
  /** il suo orario è saltato (world.offShift) */
  isOff: (key: string) => boolean,
) {
  const list: Resident[] = [];
  const byApt = new Map<string, Resident>();
  /** i secondi della notte, all'ultimo giro */
  let now = 0;
  /** la notte della paga chi rientra è passato dal circolo */
  const tipsy = payNight(lootSeed);
  let myId = '';
  const bottles: Bottle[] = [];
  // la notte della festa la famiglia è fuori, fra gli invitati (game/party.ts): in casa non c'è nessuno
  const party = partyVilla(lootSeed);
  for (const apt of apartments) {
    if (apt.id === party) continue;
    const roll = rollApartment(lootSeed, apt.id);
    // negli appartamenti uno solo; nelle villette la famiglia, ognuno nel suo letto (apt.beds)
    const members: FamilyMember[] =
      roll.family ??
      (roll.resident ? [{ kind: roll.resident, slot: 0, bed: roll.bed, awake: roll.awake }] : []);
    for (const m of members) addResident(apt, m, m.slot ? null : roll.armed);
  }
  function addResident(
    apt: ApartmentInfo,
    m: FamilyMember,
    armed: 'pistolaVecchia' | 'fucileCaccia' | null,
  ) {
    const kind = m.kind;
    const onSofa = m.bed === 'divano';
    const mark = apt.beds?.[m.slot] ?? apt.marks[onSofa ? 'sofa' : 'bed'];
    const key = residentKey(apt.id, m.slot);
    const s = bodyMesh(kind);
    // nelle villette ognuno ha il suo posto (apt.beds), anche in un letto a due
    const cover = onSofa ? 'divano' : apt.beds?.[m.slot] ? 'stretta' : 'letto';
    const { su, lift } = lieDown(s, onSofa ? 'divano' : 'letto');
    // lo stesso colore del letto dov'è (nelle villette i letti sono più d'uno: il suo rosso)
    const bed = apt.beds ? undefined : apt.furniture.find((f) => f.id === 'letto');
    const coperta = assetMesh('coperta', { variant: cover, colors: bed?.opts?.colors }).group;
    s.group.add(coperta);
    s.group.position.copy(mark.pos);
    // il figlio grande dorme per terra, dove è caduto: il piano del letto non c'è, e la coperta nemmeno
    if (kind === 'figlio') {
      s.group.position.y -= BED_TOP - 0.1;
      coperta.visible = false;
    }
    s.group.rotation.y = mark.yaw;
    scene.add(s.group);
    const st = bodyMesh(kind);
    // in mano: la scopa al nonno, la bottiglia all'ubriaco; l'arma a chi è armato (chiunque sia)
    const gunObj = armed && civilGun(st.tags, armed);
    if (!gunObj && (kind === 'nonno' || kind === 'ubriaco' || kind === 'figlio')) {
      const prop = assetMesh(kind === 'nonno' ? 'scopa' : 'bottiglia-vuota').group;
      prop.rotation.x = kind === 'nonno' ? -0.5 : 0;
      inHand(st.tags, prop);
    }
    st.group.visible = false;
    scene.add(st.group);
    // si alza accanto al letto (o al divano), dalla parte del punto libero più vicino
    const side = apt.route.reduce((a, b) =>
      b.distanceTo(mark.pos) < a.distanceTo(mark.pos) ? b : a,
    );
    const out = side.clone().sub(mark.pos).setY(0);
    const home = mark.pos.clone().addScaledVector(out.normalize(), onSofa ? 0.8 : 1.4);
    // chi non dorme è già in piedi e gira: il letto resta disfatto
    const outing = outingOf(lootSeed, key);
    const commute = outing && commuteOf(apt);
    // chi rientra dal turno prima di andare a letto gira per casa anche lui
    const patrol =
      m.awake || (outing && kind !== 'figlio')
        ? createPatrol(
            apt,
            lootSeed,
            PATROL_SPEED[kind],
            isShiftHome(apt.id) && m.slot ? `/${m.slot}` : '',
          )
        : null;
    const r: Resident = {
      key,
      apt,
      kind,
      level: 0,
      state: null,
      sleeper: s.group,
      su,
      lift,
      lying: s.body,
      cover: coperta,
      onSofa,
      rise: 0,
      standing: st.group,
      up: false,
      wobble: createWobble(st.tags, undefined, gaitOf(kind)),
      tags: st.tags,
      home,
      pos: home.clone(),
      yaw: 0,
      light: {
        pos: mark.pos.clone().add(new THREE.Vector3(0, 2.1, 0)),
        col: new THREE.Vector3(1.0, 0.82, 0.55).multiplyScalar(1.3),
        range: 6,
      },
      windup: 0,
      breath: 8,
      rest: 0,
      cool: 0,
      spotIn: 0,
      aimIn: 0,
      lineIn: 0,
      patrol,
      onPatrol: !!patrol,
      path: [],
      pathIn: 0,
      pathGoal: new THREE.Vector3(Infinity, 0, 0),
      aware: 0,
      range: SIGHT[kind],
      suspectIn: 0,
      cone: null,
      walked: 0,
      last: home.clone(),
      rag: null,
      tied: null,
      gun: armed,
      gunObj,
      aimT: 0,
      fired: false,
      outing: commute && outing,
      commute,
      off: false,
      s: null,
      gone: false,
      rider: commute?.bike ? createRider(scene, LOOK[kind]) : null,
      greeted: false,
    };
    list.push(r);
    if (patrol) getUp(r);
    byApt.set(key, r);
  }

  const inside = (r: Resident, p: THREE.Vector3, margin = 0.3) => {
    const b = r.apt.bounds;
    return (
      p.x > b.min.x - margin &&
      p.x < b.max.x + margin &&
      p.z > b.min.z - margin &&
      p.z < b.max.z + margin &&
      p.y > b.min.y - 0.5 &&
      p.y < b.max.y
    );
  };
  const step = new THREE.Vector3();
  const via = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const dst = new THREE.Vector3();
  /** il punto p (ai piedi) sta nel cono, e all'altezza h non c'è niente in mezzo? */
  const inCone = (r: Resident, p: THREE.Vector3, range: number, h: number) => {
    const dx = p.x - r.pos.x,
      dz = p.z - r.pos.z;
    const d = Math.hypot(dx, dz);
    // per le scale uno sta sempre più su dell'altro
    const stairs = r.s !== null;
    if (d > range || Math.abs(p.y - r.pos.y) > (stairs ? 2.4 : 1)) return false;
    if (d > 0.05 && Math.abs(wrapAngle(yawTo(r.pos, p) - r.yaw)) > HALF_FOV) return false;
    return !blocked(
      eye.copy(r.pos).setY(r.pos.y + h),
      dst.copy(p).setY((stairs ? p.y : r.pos.y) + h),
    );
  };
  /** sono dove mi può vedere: in casa sua, o vicino a lui se è per le scale */
  const around = (r: Resident, p: THREE.Vector3, margin: number) =>
    r.s !== null ? p.distanceTo(r.pos) < 9 : inside(r, p, margin);

  function getUp(r: Resident) {
    if (r.up) return;
    r.up = true;
    r.pos.copy(r.home);
    r.standing.visible = true;
    r.standing.position.copy(r.pos);
    if (r.onSofa) r.sleeper.visible = false;
    else {
      // il letto disfatto: la coperta resta lì, sgonfia (il piano del letto è a 0,66)
      r.su.visible = false;
      r.cover.scale.y = 0.3;
      r.cover.position.y = 0.66 * 0.7;
    }
  }
  /** dove ci si mette per telefonare: mezzo passo davanti all'apparecchio */
  const stand = new THREE.Vector3();
  const phoneStand = (apt: ApartmentInfo) => {
    const { pos, yaw } = apt.marks.phone;
    return stand.copy(pos).add(tmp.set(Math.cos(yaw) * 0.5, 0, -Math.sin(yaw) * 0.5));
  };
  const backToBed = (r: Resident) => {
    r.up = false;
    r.standing.visible = false;
    r.standing.rotation.set(0, 0, 0);
    r.standing.scale.setScalar(1);
    r.sleeper.visible = true;
    r.cover.scale.y = 1;
    r.cover.position.y = 0;
    r.su.visible = true;
  };

  /** sulla scala, o al suo piede o in cima (i due punti del giro stanno proprio sul bordo) */
  const stairway = (apt: ApartmentInfo, p: THREE.Vector3) =>
    apt.levels!.onStairs(p) ||
    apt.route.some(
      (q, i) =>
        q.distanceToSquared(p) < 0.04 &&
        [apt.route[i - 1], apt.route[i + 1]].some((o) => o && Math.abs(o.y - q.y) > 1),
    );
  /** si può andare dritti da a a b? (un corridoio largo 40 cm, all'altezza delle ginocchia) */
  const ka = new THREE.Vector3();
  const kb = new THREE.Vector3();
  const clear = (a: THREE.Vector3, b: THREE.Vector3, apt?: ApartmentInfo) => {
    // su due piani: da un piano all'altro si va dritti solo lungo la scala
    if (apt?.levels && Math.abs(a.y - b.y) > 0.3)
      return stairway(apt, a) && stairway(apt, b) && apt.levels.flight(a) === apt.levels.flight(b);
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 0.2) return true;
    const ox = (-(b.z - a.z) / len) * 0.2,
      oz = ((b.x - a.x) / len) * 0.2;
    for (const k of [-1, 1]) {
      ka.set(a.x + ox * k, a.y + 0.4, a.z + oz * k);
      kb.set(b.x + ox * k, a.y + 0.4, b.z + oz * k);
      if (blocked(ka, kb)) return false;
    }
    return true;
  };
  /** strada per goal: dritta se si può, se no lungo il giro della pianta */
  const plan = (r: Resident, goal: THREE.Vector3) => {
    if (clear(r.pos, goal, r.apt)) return [goal.clone()];
    const route = r.apt.route;
    const near = (p: THREE.Vector3) => {
      const order = route
        .map((_, i) => i)
        .sort((a, b) => route[a]!.distanceTo(p) - route[b]!.distanceTo(p));
      return order.find((i) => clear(p, route[i]!, r.apt)) ?? order[0]!;
    };
    const n = route.length;
    const from = near(r.pos),
      to = near(goal);
    let dir = Math.sign(to - from);
    if (r.apt.loop && Math.abs(to - from) > n / 2) dir = -dir;
    const out = [route[from]!];
    for (let i = from; i !== to;) {
      i = (i + dir + n) % n;
      out.push(route[i]!);
    }
    // il giro entra ed esce dalle stanze cieche ripassando per lo stesso punto: le deviazioni si saltano
    for (let i = 0; i < out.length; i++) {
      let back = out.length - 1;
      while (out[back]!.distanceToSquared(out[i]!) > 0.01) back--;
      out.splice(i + 1, back - i);
    }
    out.push(goal);
    // il punto più vicino può essere già alle spalle: si parte dal primo che si vede più avanti
    while (out.length > 1 && clear(r.pos, out[1]!, r.apt)) out.shift();
    return out.map((p) => p.clone());
  };
  /** cammina verso goal passando per le porte; true se è arrivato */
  const walk = (r: Resident, goal: THREE.Vector3, speed: number, dt: number, stop = 0.4) => {
    r.pathIn -= dt;
    if (!r.path.length || r.pathIn <= 0 || r.pathGoal.distanceToSquared(goal) > 0.2) {
      r.path = plan(r, goal);
      r.pathGoal.copy(goal);
      r.pathIn = 0.6;
    }
    while (r.path.length > 1 && Math.hypot(r.path[0]!.x - r.pos.x, r.path[0]!.z - r.pos.z) < 0.12)
      r.path.shift();
    const last = r.path.length === 1;
    via.copy(r.path[0]!);
    // i punti di passaggio si attraversano: lì non ci si ferma prima
    const halt = last ? stop : 0.05;
    step.subVectors(via, r.pos).setY(0);
    const d = step.length();
    if (d > halt) {
      step.multiplyScalar(Math.min(d - halt * 0.9, speed * dt) / d);
      r.pos.add(step);
      turn(r, Math.atan2(-step.x, -step.z), dt);
    }
    const b = r.apt.bounds;
    r.pos.x = THREE.MathUtils.clamp(r.pos.x, b.min.x + 0.3, b.max.x - 0.3);
    r.pos.z = THREE.MathUtils.clamp(r.pos.z, b.min.z + 0.3, b.max.z - 0.3);
    // nelle case su due piani i piedi seguono la scala
    const lv = r.apt.levels;
    if (lv) r.pos.y = lv.floorAt(r.pos.x, r.pos.z, r.pos.y);
    return last && d <= stop;
  };
  /** si volta, non a scatto: chi gli sta alle spalle ha un attimo per spostarsi */
  const turn = (r: Resident, yaw: number, dt: number) => {
    const k = wrapAngle(yaw - r.yaw);
    r.yaw += Math.sign(k) * Math.min(Math.abs(k), 5 * dt);
  };
  const face = (r: Resident, p: THREE.Vector3) => {
    r.yaw = yawTo(r.pos, p);
  };

  /** ha un orario che vale ancora: dov'è, secondo l'orologio */
  const due = (r: Resident) =>
    r.outing && !r.off && !r.state ? outingAt(r.outing, now, false) : null;
  const enter = (r: Resident) => {
    r.s = null;
    r.pos.copy(r.apt.marks.entry.pos).setY(r.home.y);
    r.onPatrol = false;
    r.path = [];
  };
  /** torna a casa per la sua strada; quando ci arriva è dentro (r.s null) */
  const goHome = (r: Resident, speed: number, dt: number, ev: ResidentEvents) => {
    const { way, door } = r.commute!;
    const was = r.s!;
    r.s = was - speed * dt;
    if (was > door && r.s <= door) ev.doors.push(r.apt);
    if (r.s <= 0) return enter(r);
    way.at(r.s, r.pos);
    turn(r, way.yaw(r.s) + Math.PI, dt * 2);
  };
  /** chi esce per il turno, chi rientra: sulla strada lo mette l'orologio. true se in giro non c'è */
  const onSchedule = (r: Resident, ev: ResidentEvents) => {
    const { outing: o, commute: c } = r;
    if (o) r.off ||= isOff(r.key);
    const where = due(r);
    r.rider?.hide();
    if (!o || !c || where !== 'via') {
      // è rientrato adesso
      if (where && o?.returns !== undefined && r.up && (r.gone || r.s !== null)) {
        enter(r);
        ev.back.push({ key: r.key, at: r.pos.clone() });
      }
      if (where === 'sveglio' && !r.up) getUp(r);
      if (r.gone) {
        r.gone = false;
        if (r.up && !r.rag && !r.tied) r.standing.visible = true;
      }
      return false;
    }
    getUp(r);
    const on = commuteAt(c, o, now);
    r.gone = !on || on.riding;
    r.standing.visible = !r.gone;
    if (!on) {
      r.s = null;
      return true;
    }
    const was = r.s;
    r.s = on.s;
    c.way.at(on.s, r.pos);
    r.yaw = on.yaw;
    const past = (m: number) => was !== null && (was - m) * (on.s - m) <= 0 && was !== on.s;
    if (past(c.door)) ev.doors.push(r.apt);
    if (o.returns !== undefined) {
      const come = (what: ResidentEvents['coming'][number]['what']) =>
        ev.coming.push({ apt: r.apt, what, at: r.pos.clone() });
      if (past(c.foot + 10)) come('bici');
      if (past(c.gate)) come('portone');
      if (past(c.door + 1.6)) come('chiave');
      if (r.kind === 'figlio') {
        if (past(c.gate + SING_FROM)) come('canto');
        if (on.s > c.door && on.s < c.gate + SING_FROM * 1.5) ev.singing.push(r.pos);
        if (Math.abs(on.s - c.gate) < 1.8) ev.gates.push(r.apt.id);
      }
    }
    if (on.riding) {
      r.rider?.show(r.pos, r.yaw, on.s);
      return true;
    }
    return false;
  };

  /** il bacino di chi è a letto, nel mondo */
  const hipOf = (r: Resident) => r.su.getWorldPosition(new THREE.Vector3());
  /** chi dorme: gambe sotto la coperta, busto e testa seguono il pezzo che si tira su */
  const bedParts = (r: Resident): Capsule[] => {
    const at = (o: THREE.Object3D, x: number, y: number, z: number) =>
      o.localToWorld(new THREE.Vector3(x, y, z));
    r.sleeper.updateWorldMatrix(true, true);
    const s = r.sleeper,
      su = r.su;
    return r.onSofa
      ? [
          { a: at(su, 0, 0, 0.05), b: at(su, 0, 0.02, 0.55), r: 0.25 },
          { a: at(su, 0, 0.06, 0.9), b: at(su, 0, 0.06, 0.96), r: 0.21 },
          { a: at(s, 0.05, 0.7, -0.2), b: at(s, -0.01, 0.7, -0.8), r: 0.12 },
          { a: at(s, 0.2, 0.7, -0.14), b: at(s, 0.5, 0.56, -0.36), r: 0.1 },
          { a: at(s, 0.5, 0.56, -0.36), b: at(s, 0.54, 0.14, -0.4), r: 0.1 },
        ]
      : [
          { a: at(su, -0.05, 0, 0), b: at(su, -0.55, 0.02, 0), r: 0.27 },
          { a: at(su, -0.9, 0.06, 0), b: at(su, -0.96, 0.06, 0), r: 0.21 },
          { a: at(s, 0.25, 0.74, 0), b: at(s, 0.88, 0.74, 0), r: 0.22 },
        ];
  };
  const standingParts = (r: Resident) => {
    const low = r.standing.scale.y;
    return placed(STANDING, r.pos, r.yaw).map((c) => {
      for (const p of [c.a, c.b]) p.y = r.pos.y + (p.y - r.pos.y) * low;
      return c;
    });
  };

  return {
    /** luci accese dagli abitanti svegli (la lampada che si portano dietro) */
    get lights() {
      return list
        .filter((r) => !LYING.includes(r.state?.mode ?? ''))
        .filter((r) => !r.gone && r.s === null && (r.level > 0 || r.state || r.up))
        .map((r) => r.light);
    },
    /** non dorme: gira per casa */
    awakeIn(apt: string) {
      const r = byApt.get(apt);
      if (!r?.patrol) return false;
      return !r.outing || r.off || outingAt(r.outing, now) === 'sveglio';
    },
    /** in casa c'è qualcuno in piedi con la luce accesa (le finestre dei portuali: npc/shiftSigns.ts) */
    litIn: (apt: string) =>
      list.some((r) => r.apt.id === apt && r.up && !r.gone && r.s === null && !r.rag && !r.tied),
    /** chi ci lavora è in casa (la bicicletta, le scarpe) */
    homeIn(apt: string) {
      const r = byApt.get(apt);
      return !!r?.outing && (r.off || outingAt(r.outing, now) !== 'via');
    },
    /** chi si è accorto di più di me, e da che parte sta (per il segnale a schermo) */
    watcher() {
      // chi mi sta mirando viene prima di tutto: il segnale si riempie fino allo sparo
      const aims = list.find(
        (r) => r.gunObj && r.state?.mode === 'mira' && r.state.target === myId,
      );
      if (aims)
        return {
          aware: 1,
          fill: Math.min(1, aims.aimT / ARMED_AIM_S),
          pos: aims.pos,
          chasing: true,
          armed: true,
        };
      const r = list.reduce<Resident | null>(
        (a, b) => (b.aware > (a?.aware ?? 0.02) ? b : a),
        null,
      );
      return (
        r && {
          aware: r.aware,
          pos: r.pos,
          armed: !!r.gunObj,
          chasing: r.state?.mode === 'insegue' || r.state?.mode === 'telefona',
        }
      );
    },
    /** uno in piedi vede questo punto? (per entrare nell'armadio senza farsi vedere) */
    sees: (p: THREE.Vector3) =>
      list.some(
        (r) =>
          r.up &&
          !r.gone &&
          !LYING.includes(r.state?.mode ?? '') &&
          r.state?.mode !== 'legato' &&
          around(r, p, 0.3) &&
          inCone(r, p, r.range, EYE_UP),
      ),
    kindOf: (apt: string) => byApt.get(apt)?.kind ?? null,
    levelOf: (apt: string) => byApt.get(apt)?.level ?? 0,
    modeOf: (apt: string) => byApt.get(apt)?.state?.mode ?? null,
    /** per le prove: chi c'è e dove */
    debug: () =>
      list.map((r) => ({
        apt: r.key,
        kind: r.kind,
        level: r.level,
        mode: r.state?.mode ?? null,
        up: r.up,
        awake: !!r.patrol,
        off: r.off,
        s: r.s === null ? null : +r.s.toFixed(1),
        gone: r.gone,
        outing: r.outing,
        way: r.commute?.way.p.map((p) => p.toArray()),
        aware: +r.aware.toFixed(2),
        range: +r.range.toFixed(2),
        yaw: +r.yaw.toFixed(2),
        sofa: r.onSofa,
        pos: r.pos.toArray().map((v) => +v.toFixed(2)),
      })),
    /** chi si può legare o stendere: a terra, o con le mani in alto (e da che parte guarda, e chi gli punta l'arma) */
    captives: () =>
      list
        .filter((r) => r.state?.mode === 'a-terra' || r.state?.mode === 'mani-su')
        .map((r) => ({
          apt: r.key,
          down: r.state!.mode === 'a-terra',
          pos: r.rag ? r.rag.torso.clone() : r.pos.clone().setY(r.pos.y + 1.1),
          yaw: r.yaw,
          aimer: r.state!.target,
        })),
    /** la bocca dell'arma dell'abitante armato (per il lampo dello sparo), se ce l'ha in mano */
    muzzle(apt: string) {
      const r = byApt.get(apt);
      if (!r?.gunObj || !r.up || r.rag) return null;
      return r.gunObj.muzzle();
    },
    /** dopo che è caduto steso: l'arma non ce l'ha più (sta a terra, fra il bottino) */
    disarm(apt: string) {
      const r = byApt.get(apt);
      if (r?.gunObj) {
        r.gunObj.drop();
        r.gunObj = null;
      }
    },
    /** qualcuno è al telefono (o ci sta andando) */
    calling: () => list.some((r) => r.state?.mode === 'telefona'),
    set(apt: string, level: ResidentLevel) {
      const r = byApt.get(apt);
      if (r) r.level = level;
    },
    setMode(apt: string, state: ResidentState | null) {
      const r = byApt.get(apt);
      if (!r) return;
      // ogni nuova mira ricomincia da capo (anche dopo un colpo andato a vuoto)
      if (state?.mode === 'mira') {
        r.aimT = 0;
        r.fired = false;
      }
      // disturbato prima di uscire o di andare a letto: stanotte l'orario salta (lo stesso conto del server)
      if (state && r.outing && !r.off) {
        r.off = outingAt(r.outing, now) !== 'dorme';
        r.gone = false;
        r.rider?.hide();
      }
      r.state = state;
      const lying = LYING.includes(state?.mode ?? '');
      // steso: l'arma gli cade (il server la mette a terra, fra il bottino)
      if (lying) this.disarm(apt);
      if (r.rag && !lying) {
        // si rialza dove è finito
        const t = r.rag.torso;
        const b = r.apt.bounds;
        // fuori casa (per le scale, in strada): si rialza sulla sua strada
        if (r.commute && !inside(r, t, 0)) {
          r.s = r.commute.way.near(t);
          r.commute.way.at(r.s, r.pos);
        } else {
          r.s = null;
          r.pos.set(
            THREE.MathUtils.clamp(t.x, b.min.x + 0.3, b.max.x - 0.3),
            r.apt.levels?.floorAt(t.x, t.z, t.y) ?? r.home.y,
            THREE.MathUtils.clamp(t.z, b.min.z + 0.3, b.max.z - 0.3),
          );
        }
        r.rag.dispose();
        r.rag = null;
        r.standing.visible = true;
      }
      if (lying && !r.rag) {
        // una botta in testa da dietro: cade in avanti; chi è preso da un colpo ha già il suo ragdoll
        const push =
          state!.mode === 'a-terra' && state!.at
            ? r.pos
                .clone()
                .sub(tmp.set(...state!.at))
                .setY(0)
            : new THREE.Vector3(0, 0, 1);
        this.drop(apt, () =>
          push
            .normalize()
            .multiplyScalar(state!.mode === 'a-terra' ? 2.6 : 0.3)
            .setY(0.6),
        );
      }
      if (state) {
        getUp(r);
        r.onPatrol = false;
        if (lying) r.standing.visible = false;
      }
      if (state?.mode === 'legato' && !r.tied) {
        r.tied = tieUp(bodyMesh(r.kind, 0.02));
        r.tied.position.copy(r.pos);
        r.tied.rotation.y = r.yaw;
        scene.add(r.tied);
        r.standing.visible = false;
        r.cone?.hide();
      }
      r.path = [];
      r.windup = 0;
      r.lineIn = 0;
    },
    apply(levels: Record<string, ResidentLevel>, modes: Record<string, ResidentState>) {
      for (const [apt, l] of Object.entries(levels)) this.set(apt, l);
      for (const [apt, s] of Object.entries(modes)) this.setMode(apt, s);
    },
    /** il ragdoll di chi è a terra, in braccio o morto */
    rag: (apt: string) => byApt.get(apt)?.rag ?? null,
    /** chi il Forte può tirare su: in piedi, a letto o già a terra (non chi è legato) */
    liftable: () =>
      list
        .filter((r) => !r.gone && r.state?.mode !== 'legato' && r.state?.mode !== 'in-braccio')
        .map((r) => ({
          apt: r.key,
          pos: r.rag ? r.rag.torso : r.up ? r.pos.clone().setY(r.pos.y + 1.1) : hipOf(r),
        })),
    /** chi si sta in piedi in mezzo: non ci si passa attraverso */
    standing: () => list.filter((r) => r.up && !r.gone && !r.rag).map((r) => r.pos),
    /** chi può ancora essere svegliato dal rumore (a letto, o in giro a controllare) */
    /**
     * Chi mi vede in questo momento (per la pistola a piombini: chi ti vede sparare capisce che è finta).
     * In piedi, sveglio, nella stessa casa, e io nel suo cono o a pochi passi; chi ha le mani su ti guarda già.
     */
    witnesses(feet: THREE.Vector3, crouching: boolean) {
      const h = crouching ? EYE_DOWN : EYE_UP;
      return list
        .filter((r) => {
          const mode = r.state?.mode ?? null;
          if (
            !r.up ||
            r.rag ||
            r.tied ||
            r.gone ||
            LYING.includes(mode ?? '') ||
            !around(r, feet, 2)
          )
            return false;
          if (mode === 'mani-su' || mode === 'mira')
            return !blocked(eye.copy(r.pos).setY(r.pos.y + h), dst.copy(feet).setY(r.pos.y + h));
          return inCone(r, feet, 12, h);
        })
        .map((r) => r.key);
    },
    sleepers() {
      return (
        list
          // chi è al lavoro o per strada non sente
          .filter((r) => !r.gone && r.s === null)
          .filter((r) => r.level < 2 && (!r.state || r.state.mode === 'controlla'))
          .map((r) => ({
            key: r.key,
            apt: r.apt,
            up: r.up,
            head: r.up
              ? r.pos.clone().setY(r.pos.y + 1.5)
              : r.sleeper.getWorldPosition(new THREE.Vector3()).setY(r.sleeper.position.y + 0.9),
            inside: (p: THREE.Vector3) => inside(r, p, 0.05),
          }))
      );
    },
    /** chi si può colpire, e dove: le capsule seguono la posa (in piedi, a letto, legato, a terra) */
    shotTargets: () =>
      list
        .filter((r) => !r.gone && r.state?.mode !== 'morto')
        .map((r) => ({
          apt: r.key,
          parts: r.rag
            ? r.rag.capsules()
            : r.tied
              ? placed(SEATED, r.pos, r.yaw)
              : r.up
                ? standingParts(r)
                : bedParts(r),
        })),
    /** va a terra (la spinta la calcolano tutti uguale da chi ha sparato); se c'è già resta com'è */
    drop(apt: string, push: (at: THREE.Vector3) => THREE.Vector3) {
      const r = byApt.get(apt);
      if (!r) return null;
      if (r.rag) return r.rag;
      // a letto (o sul divano): il corpo parte da lì, sdraiato com'era
      let feet = r.pos.clone();
      let lie: THREE.Quaternion | undefined;
      if (!r.up) {
        r.lying.updateWorldMatrix(true, false);
        feet = r.lying.getWorldPosition(new THREE.Vector3());
        lie = r.lying.getWorldQuaternion(new THREE.Quaternion());
      }
      getUp(r);
      if (r.tied) {
        scene.remove(r.tied);
        r.tied = null;
      }
      r.rag = limp(feet, r.yaw, LOOK[r.kind], push(feet), lie);
      r.standing.visible = false;
      r.cone?.hide();
      return r.rag;
    },
    /**
     * Muove chi è in piedi e guarda cosa vede. people: tutti i giocatori (anche io), per chi
     * inseguire; clock: secondi di notte passati (uguale per tutti, per il giro); me: per i controlli che faccio io (null se sono in macchina o a terra).
     */
    update(dt: number, t: number, clock: number, people: Person[], me: Me | null): ResidentEvents {
      myId = me?.id ?? '';
      const ev: ResidentEvents = {
        hit: null,
        shot: null,
        spotted: [],
        suspected: [],
        aimed: [],
        lines: [],
        back: [],
        coming: [],
        doors: [],
        gates: [],
        singing: [],
      };
      now = clock;
      for (const r of list) {
        if (onSchedule(r, ev)) {
          r.cone?.hide();
          r.aware = 0;
          continue;
        }
        // a letto: respira; se si è girato si tira su a guardare
        if (!r.up) {
          r.cone?.hide();
          r.aware = Math.max(0, r.aware - FORGET * dt);
          r.rise = THREE.MathUtils.lerp(r.rise, r.level === 1 ? 1 : 0, Math.min(1, dt * 3));
          r.lift(1.15 * r.rise);
          r.su.scale.y = 1 + Math.sin(t * 1.6 + r.pos.x) * 0.03 * (1 - r.rise);
          continue;
        }
        if (r.rag) {
          r.rag.update(dt);
          r.cone?.hide();
          r.aware = 0;
          continue;
        }
        if (r.tied) {
          // si dimena un po' e mugugna
          r.tied.rotation.z =
            Math.sin(t * 7 + r.pos.x) * 0.05 * Math.max(0, Math.sin(t * 0.7 + r.pos.z));
          r.aware = 0;
          r.lineIn -= dt;
          if (me && r.lineIn <= 0 && inside(r, me.feet, 0.5) && me.feet.distanceTo(r.pos) < 3.5) {
            r.lineIn = 9 + Math.random() * 6;
            ev.lines.push(pick(LINES.legato));
          }
          continue;
        }
        const mode = r.state?.mode ?? null;
        const near = !!me && around(r, me.feet, 1.5) && me.feet.distanceTo(r.pos) < 7;
        r.cool -= dt;
        r.lineIn -= dt;
        r.spotIn -= dt;
        r.aimIn -= dt;
        const say = (a: string[]) => {
          if (near && r.lineIn <= 0) {
            ev.lines.push(pick(a));
            r.lineIn = 6 + Math.random() * 4;
          }
        };
        const target =
          (r.state?.target && people.find((p) => p.id === r.state!.target)) ||
          people
            .filter((p) => inside(r, p.pos, 0.6))
            .sort((a, b) => a.pos.distanceTo(r.pos) - b.pos.distanceTo(r.pos))[0] ||
          null;
        let lean = 0;
        let armsUp = 0;
        let swing = false;
        let lying = false;
        r.standing.scale.setScalar(1);

        // fuori casa col turno saltato: torna su per la sua strada, a telefonare se ha visto i ladri
        const street = r.s !== null && (mode ? !['mani-su', 'mira'].includes(mode) : r.off);
        if (street) {
          goHome(r, mode ? RUN_HOME : SPEED[r.kind] * 0.7, dt, ev);
          if (mode) say(LINES.scale);
        }
        switch (street ? 'strada' : mode) {
          case 'strada':
            break;
          case null: {
            const where = due(r);
            if (where === 'via') {
              // va e viene dal lavoro; a chi incrocia per le scale dà la buonasera
              if (r.kind === 'figlio') {
                // a zig zag, e canta
                lean = Math.sin(t * 1.7) * 0.16;
                r.yaw += Math.sin(clock * 1.1) * 0.35;
              } else if (tipsy && r.outing?.returns !== undefined) lean = Math.sin(t * 1.9) * 0.14;
              if (
                near &&
                !r.greeted &&
                me &&
                !me.shady &&
                me.feet.distanceTo(r.pos) < 3.2 &&
                !inside(r, me.feet) &&
                !blocked(
                  eye.copy(r.pos).setY(r.pos.y + 1.4),
                  dst.copy(me.feet).setY(me.feet.y + 1.4),
                )
              ) {
                r.greeted = true;
                say(r.kind === 'figlio' ? LINES.sbronzo : LINES.saluto);
              }
              break;
            }
            // fra poco esce: va verso la porta
            if (where && r.outing?.leaves !== undefined && r.outing.leaves - clock < TO_THE_DOOR) {
              r.onPatrol = false;
              walk(r, r.apt.marks.entry.pos, 1.4, dt, 0.15);
              break;
            }
            if (where === 'dorme') {
              r.onPatrol = false;
              if (walk(r, r.home, SPEED[r.kind] * 0.6, dt, 0.25)) backToBed(r);
              break;
            }
            if (r.patrol) {
              // non dorme: fa il suo giro (se ne era uscito, ci torna camminando)
              const g = r.patrol(clock);
              if (r.onPatrol) {
                r.pos.copy(g.pos);
                turn(r, g.yaw, dt);
              } else if (walk(r, g.pos, SPEED[r.kind], dt, 0.2)) r.onPatrol = true;
              say(LINES.giro);
              break;
            }
            // ha finito: torna a letto e si ricorica
            if (walk(r, r.home, SPEED[r.kind] * 0.8, dt, 0.25)) backToBed(r);
            break;
          }
          case 'controlla': {
            // va dove ha sentito il rumore e si guarda attorno
            const at = r.state!.at ? new THREE.Vector3(...r.state!.at) : r.apt.marks.entry.pos;
            if (walk(r, at, SPEED[r.kind] * 0.75, dt, 0.5))
              r.yaw += Math.sin(t * 0.9 + r.pos.x) * dt * 1.6;
            say(LINES.controlla);
            break;
          }
          case 'telefona':
            // va al telefono e chiama, la cornetta all'orecchio
            if (
              walk(r, phoneStand(r.apt), SPEED[r.kind] * (r.kind === 'nonna' ? 1.1 : 0.8), dt, 0.3)
            ) {
              armsUp = 0.5;
              face(r, r.apt.marks.phone.pos);
            }
            say(r.kind === 'nonna' ? LINES.nonna : LINES.telefona);
            break;
          case 'insegue': {
            if (!target) break;
            const d = target.pos.distanceTo(r.pos);
            if (BRAWLERS.includes(r.kind)) {
              // il nonno ha il fiato corto: ogni tanto si ferma ansimando, piegato in avanti (il padre no)
              if (r.rest > 0) {
                r.rest -= dt;
                lean = 0.5;
                face(r, target.pos);
                break;
              }
              if (r.kind === 'nonno') r.breath -= dt;
              if (r.breath < 0) {
                r.breath = 6 + Math.random() * 3;
                r.rest = 2.2;
              }
              if (r.windup > 0) {
                // carica: la scopa in alto, fermo; poi giù
                r.windup -= dt;
                face(r, target.pos);
                armsUp = 1;
                if (r.windup <= 0) {
                  swing = true;
                  r.cool = 1.6;
                  if (me && target.id === me.id && d < 1.25) {
                    const push = target.pos
                      .clone()
                      .sub(r.pos)
                      .setY(0)
                      .normalize()
                      .multiplyScalar(4)
                      .setY(2);
                    ev.hit = { push, kind: r.kind, fall: true };
                  }
                }
                break;
              }
              if (d < 1.15 && r.cool <= 0) r.windup = 0.6;
              walk(r, target.pos, SPEED[r.kind], dt, 0.8);
              face(r, target.pos);
              say(LINES[r.kind as 'nonno' | 'padre' | 'operaio']);
            } else {
              // ubriaco: barcolla verso di te e da lontano ti tira la bottiglia
              const sway = 0.7 + 0.5 * Math.sin(t * 2.3);
              walk(r, target.pos, SPEED[r.kind] * sway, dt, 0.7);
              r.pos.x += Math.sin(t * 3.1) * dt * 0.4;
              face(r, target.pos);
              lean = Math.sin(t * 1.7) * 0.15;
              if (d > 1.8 && d < 6.5 && r.cool <= 0) {
                r.cool = 5 + Math.random() * 2;
                swing = true;
                const from = r.pos.clone().setY(r.pos.y + 1.6);
                const aim = target.pos.clone().setY(target.pos.y + 1.1);
                const T = Math.max(0.35, d / 9);
                const vel = aim.sub(from).divideScalar(T);
                vel.y += 0.5 * 9.8 * T;
                const obj = assetMesh('bottiglia-vuota').group;
                obj.position.copy(from);
                scene.add(obj);
                bottles.push({ obj, pos: from, vel, life: 3, mine: !!me && target.id === me.id });
              } else if (d < 0.9 && r.cool <= 0 && me && target.id === me.id) {
                r.cool = 4;
                swing = true;
                const push = target.pos
                  .clone()
                  .sub(r.pos)
                  .setY(0)
                  .normalize()
                  .multiplyScalar(3)
                  .setY(1.5);
                ev.hit = { push, kind: r.kind, fall: Math.random() < 0.4 };
              }
              say(LINES.ubriaco);
            }
            break;
          }
          case 'mira': {
            // fermo, l'arma puntata: si vede bene che prende la mira, poi spara
            if (!target) break;
            face(r, target.pos);
            r.aimT += dt;
            armsUp = 0.85;
            lean = -0.06 + Math.sin(t * 9) * 0.01 * (1 - Math.min(1, r.aimT / ARMED_AIM_S));
            say(LINES.mira);
            if (r.aimT >= ARMED_AIM_S && !r.fired && me && target.id === me.id) {
              r.fired = true;
              const muzzle = this.muzzle(r.key) ?? r.pos.clone().setY(r.pos.y + 1.4);
              const chest = me.feet.clone().setY(me.feet.y + (me.crouching ? 0.7 : 1.2));
              const hit =
                !me.hidden &&
                inside(r, me.feet, 1) &&
                muzzle.distanceTo(chest) < ARMED_RANGE &&
                !blocked(muzzle, chest);
              ev.shot = { apt: r.key, hit };
            }
            break;
          }
          case 'mani-su':
            // fermo, mani in alto, guarda chi gli punta la pistola
            armsUp = 1.6;
            if (target) face(r, target.pos);
            say(LINES.maniSu);
            break;
          case 'a-terra':
          case 'in-braccio':
          case 'morto':
            lying = true;
            break;
          case 'scappa': {
            // si rintana nell'angolo più lontano da voi, accucciato con le mani in testa
            const marks = [r.apt.marks.bed.pos, r.apt.marks.sofa.pos, r.home];
            const far = target
              ? marks.reduce((a, b) =>
                  b.distanceTo(target.pos) > a.distanceTo(target.pos) ? b : a,
                )
              : r.home;
            walk(r, far, SPEED[r.kind] * 1.3, dt, 0.5);
            r.standing.scale.set(1, 0.78, 1);
            armsUp = 1.3;
            say(LINES.scappa);
            break;
          }
        }

        r.standing.position.copy(r.pos);
        if (lying) {
          // steso per terra a pancia in su
          r.standing.rotation.set(-Math.PI / 2, r.yaw, 0, 'YXZ');
          r.standing.position.y += 0.18;
        } else {
          r.standing.rotation.set(lean, r.yaw, 0, 'YXZ');
          r.wobble.update(dt, r.pos, r.yaw);
          if (r.gunObj && mode === 'mira') {
            // la canna segue chi ha davanti, anche accucciato
            const far = target ? Math.hypot(target.pos.x - r.pos.x, target.pos.z - r.pos.z) : 1;
            const crouched = !!me && target?.id === me.id && me.crouching;
            const rise = target ? target.pos.y + (crouched ? 0.95 : 1.55) - (r.pos.y + 1.45) : 0;
            r.gunObj.aim(
              THREE.MathUtils.clamp(Math.atan2(rise, Math.max(0.6, far)), -0.7, 0.7),
              Math.min(1, r.aimT / ARMED_AIM_S),
            );
          } else if (r.gunObj && !swing && !lying && armsUp <= 1.2) r.gunObj.carry();
          else if (armsUp) {
            const aiming = mode === 'mira';
            // al telefono la cornetta è all'orecchio: una mano sola
            const phone = mode === 'telefona';
            if (phone)
              raiseArm(r.tags, 's', 2.2); // con la sinistra: nella destra ha la scopa o la bottiglia
            else raiseArm(r.tags, 'd', armsUp * 1.8, aiming ? -0.2 : 0, aiming);
            if (!phone && (armsUp > 1.2 || !PHONES_FIRST.includes(r.kind)))
              raiseArm(r.tags, 's', armsUp * 1.8, aiming ? -0.35 : 0, aiming);
          }
          if (swing) raiseArm(r.tags, 'd', 0.6, 0, true);
        }
        r.light.pos.set(r.pos.x, r.pos.y + 1.9, r.pos.z);

        // i passi si sentono anche attraverso i muri: si capisce dov'è senza vederlo
        r.walked += Math.hypot(r.pos.x - r.last.x, r.pos.z - r.last.z);
        r.last.copy(r.pos);
        if (r.walked > 0.65) {
          r.walked = 0;
          if (near) sfx.step(true, [r.pos.x, r.pos.y, r.pos.z]);
        }

        // mi vede? Il sospetto sale finché sto nel cono (e non dietro un muro o un mobile)
        // per le scale non fa caso a chi sembra un vicino
        // il figlio in strada non fa caso a nessuno; nel cortile di casa sua sì
        const outside = r.kind !== 'figlio' || (r.s ?? 0) > r.commute!.gate + 1;
        const calm = r.s !== null && !r.off && !me?.shady && outside;
        const looking =
          !lying &&
          !street &&
          !calm &&
          (mode === null || mode === 'controlla' || mode === 'insegue');
        r.suspectIn -= dt;
        if (!me || !looking) {
          r.aware = Math.max(0, r.aware - FORGET * dt);
          r.cone?.hide();
          if (!me || lying) continue;
        } else {
          const lit =
            me.torch ||
            r.apt.lamps.some(
              (l) =>
                Math.hypot(l.x - me.feet.x, l.z - me.feet.z) < 2 && Math.abs(l.y - me.feet.y) < 1,
            );
          // quanto lontano arriva dipende da me: accucciato e al buio il cono si accorcia
          const want = SIGHT[r.kind] * (me.crouching ? 0.6 : 1) * (lit ? 1.15 : 0.8);
          r.range = THREE.MathUtils.lerp(r.range, want, Math.min(1, dt * 6));
          const h = me.crouching ? EYE_DOWN : EYE_UP;
          const d = Math.hypot(me.feet.x - r.pos.x, me.feet.z - r.pos.z);
          const here = !me.hidden && around(r, me.feet, 2);
          // a un passo, in piedi, ti sente anche di spalle
          const touch = d < 0.8 && !me.crouching && Math.abs(me.feet.y - r.pos.y) < 1;
          const seen = here && (touch || inCone(r, me.feet, r.range, h));
          const was = r.aware;
          if (seen)
            r.aware =
              mode === 'insegue' ? 1 : Math.min(1, r.aware + noticeRate(me, lit, d, r.range) * dt);
          else if (mode !== 'insegue') r.aware = Math.max(0, r.aware - FORGET * dt);
          if (seen && was < 1 && r.aware >= 1) sfx.notice(true);
          else if (seen && was < 0.5 && r.aware >= 0.5) sfx.notice(false);
          if (seen && r.aware >= 1 && r.spotIn <= 0) {
            r.spotIn = 1.5;
            ev.spotted.push(r.key);
          } else if (
            seen &&
            r.aware >= 0.5 &&
            r.suspectIn <= 0 &&
            mode !== 'insegue' &&
            r.s === null
          ) {
            r.suspectIn = 1.2;
            ev.suspected.push(r.key);
          }
          if (around(r, me.feet, 3)) {
            r.cone ??= createSightCone(scene);
            r.cone.show(r.pos, r.yaw, HALF_FOV, r.range, h, r.aware, ray);
          } else r.cone?.hide();
        }
        // gli sto puntando la pistola addosso?
        if (me.gun && mode !== 'scappa' && r.aimIn <= 0) {
          const chest = r.pos.clone().setY(r.pos.y + 1.1);
          const to = chest.clone().sub(me.eye);
          const d = to.length();
          if (d < 9 && to.normalize().dot(me.look) > 0.95 && !blocked(me.eye, chest)) {
            r.aimIn = 1;
            ev.aimed.push(r.key);
          }
        }
      }
      // le bottiglie in volo
      for (const b of [...bottles]) {
        b.vel.y -= 9.8 * dt;
        b.pos.addScaledVector(b.vel, dt);
        b.obj.position.copy(b.pos);
        b.obj.rotation.x += dt * 12;
        b.life -= dt;
        let gone = b.life <= 0;
        if (b.mine && me && b.pos.distanceTo(tmp.copy(me.feet).setY(me.feet.y + 1.1)) < 0.55) {
          const push = b.vel.clone().setY(0).normalize().multiplyScalar(3).setY(1.5);
          ev.hit = { push, kind: 'ubriaco', fall: Math.random() < 0.5 };
          gone = true;
        }
        if (gone) {
          scene.remove(b.obj);
          bottles.splice(bottles.indexOf(b), 1);
        }
      }
      return ev;
    },
    dispose() {
      for (const r of list) {
        scene.remove(r.sleeper);
        scene.remove(r.standing);
        r.rider?.dispose();
        r.cone?.dispose();
        r.rag?.dispose();
        if (r.tied) scene.remove(r.tied);
      }
      for (const b of bottles) scene.remove(b.obj);
      list.length = 0;
      bottles.length = 0;
      byApt.clear();
    },
  };
}

export type Residents = ReturnType<typeof createResidents>;
