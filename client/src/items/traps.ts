import * as THREE from 'three';
import {
  tl,
  REUSABLE_TRAPS,
  hashSeed,
  mulberry32,
  rollApartment,
  trapKey,
  TRAP_RING,
  type TrapKind,
} from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import type { Ragdoll } from '../characters/ragdoll';
import { DOG_FLY } from '../npc/streetBodies';
import type { ApartmentInfo, AptPoint } from '../world/apartments/apartment';

// Trappole fatte in casa contro i ladri. Quali ci sono lo decide il bottino della notte, dove stanno
// cambia ogni notte (placeTraps, stesso seme per tutti); scattano col proprio giocatore (ognuno controlla
// sé) e il server le segna come scattate per tutti. Ognuna si chiama col suo numero nella lista di
// rollApartment (trapKey): di trappole per topi e cocci in una casa ce ne può essere più d'una.
// - bottiglie all'ingresso o in una porta: si rovesciano; accovacciati si scansano, se non ci si va contro;
// - filo coi barattoli in una porta: scatta comunque, di corsa ti fa anche cadere;
// - assi che scricchiolano: più chiare, coi chiodi alzati, più d'una per casa; accovacciati tacciono;
// - cocci di vetro: scricchiolano ogni volta, accovacciati la metà;
// - filo scoperto nella pozzanghera: la scossa ti stende;
// - trappola per topi: per terra davanti alla roba (SNAP, e zoppichi) o nascosta sui mobili: rovistando
//   lì vicino ci si prende le dita;
// - cane: se ti sente arrivare ringhia qualche secondo (DOG_WARN), poi abbaia, corre e sveglia tutti. Nelle villette sta in cortile alla catena (apt.chain): è
//   lo stesso cane, ma corre e morde solo dentro il cerchio della catena.
// - tagliola per orsi: ti tiene per la gamba finché non la apri, poi zoppichi;
// - mina: lampeggia e fa bip sempre più in fretta se ti avvicini; chi la pesta non torna a casa.
// - secchio d'acqua in bilico sotto l'architrave di una porta: chi passa dritto se lo prende in testa e per un po' non
//   vede niente (game/night/bucket.ts); chi si china ci passa sotto;
// - colla per terra: zitta, ma per qualche secondo si va a passo di lumaca;
// - biglie: in piedi si scivola e si cade, accovacciati si passa in mezzo piano piano;
// - zerbino coi contatti: il campanello suona per TRAP_RING secondi, o finché qualcuno non gli stacca il filo;
// - pappagallo in gabbia: se vede la torcia addosso, chi corre o chi gli passa vicino in piedi prima apre un occhio
//   (PARROT_WARN), poi grida «al ladro». Si copre la gabbia, o si passa chinati e al buio.
// Fili, cocci, assi, pozzanghere, tagliole e mine si possono anche saltare. Con l'attrezzo giusto (o se
// sei lo Scassinatore) si disarmano: chi può lo dice canDisarm in shared/src/gear.ts.

const flatDist = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);

/** quanto è lontana la porta interna più vicina */
const nearestDoor = (apt: ApartmentInfo, p: THREE.Vector3) =>
  Math.min(9, ...apt.doors.map((d) => flatDist(d.pos, p)));

/** dove stanno stanotte le trappole di una casa: per ogni numero della lista, uno o più posti */
export function placeTraps(
  apt: ApartmentInfo,
  kinds: TrapKind[],
  lootSeed: number,
): (AptPoint & { top?: boolean })[][] {
  const rnd = mulberry32(hashSeed(lootSeed, apt.id + '/trappole'));
  rnd();
  const pick = <T>(a: T[]) => a.splice(Math.floor(rnd() * a.length), 1)[0]!;
  const entry = apt.marks.entry.pos;
  const used: THREE.Vector3[] = [];
  const out: (AptPoint & { top?: boolean })[][] = kinds.map(() => []);
  const doors = [...apt.doors];
  const take = (n: number, at: AptPoint & { top?: boolean }) => {
    out[n]!.push(at);
    if (!at.top) used.push(at.pos);
  };
  // sui tappeti no: finirebbero sotto, e non si vedrebbero (basta una casa fatta tutta di tappeti per lasciarcele)
  const bare = apt.path.filter((p) => !apt.onRug(p.x, p.z));
  const path = bare.length > 8 ? bare : apt.path;
  /** un punto a caso del giro, lontano dalle altre trappole e dall'ingresso */
  const onPath = (gap: number, wish?: THREE.Vector3) => {
    const ok = path.filter(
      (p) => flatDist(p, entry) > 1.1 && used.every((q) => flatDist(p, q) > gap),
    );
    const from = ok.length ? ok : [...path];
    const p = wish
      ? from.reduce((a, b) => (flatDist(b, wish) < flatDist(a, wish) ? b : a))
      : pick([...from]);
    const pos = p.clone();
    if (wish) pos.add(new THREE.Vector3(wish.x - p.x, 0, wish.z - p.z).clampLength(0, 0.12));
    else pos.add(new THREE.Vector3((rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3));
    return { pos, yaw: rnd() * Math.PI * 2 };
  };
  /** fra qualche punto a caso, quello con più spazio attorno (lo zerbino è largo) */
  const roomy = (at: (gap: number) => AptPoint, gap: number) =>
    [at(gap), at(gap), at(gap), at(gap)].reduce((a, b) =>
      nearestDoor(apt, b.pos) > nearestDoor(apt, a.pos) ? b : a,
    );
  const each = (kind: TrapKind, f: (n: number) => unknown) =>
    kinds.forEach((k, n) => k === kind && f(n));
  // prima quelle che hanno bisogno di un posto preciso
  each('barattoli', (n) => take(n, pick(doors)));
  each('bottiglie', (n) => take(n, doors.length && rnd() < 0.4 ? pick(doors) : apt.marks.entry));
  each('cane', (n) => take(n, apt.marks.dog));
  // mina e tagliola hanno due posti con lo spazio per girarci attorno: se li scambiano
  const big = rnd() < 0.5 ? [apt.marks.mine, apt.marks.snare] : [apt.marks.snare, apt.marks.mine];
  each('mina', (n) => take(n, big.pop()!));
  each('tagliola', (n) => take(n, big.pop()!));
  each('corrente', (n) => take(n, onPath(1)));
  each('vetri', (n) => take(n, onPath(0.9)));
  // davanti alla roba, dove si mette il piede; una su quattro invece sta fra i soprammobili
  const spots = apt.spots.filter((s) => s.kind !== 'carpet');
  const tops = spots.filter((s) => s.kind === 'surface');
  each('topi', (n) => {
    if (rnd() < 0.25 && tops.length) {
      const s = pick(tops);
      const side = rnd() < 0.5 ? -0.2 : 0.2;
      // di fianco alla roba: i modellini guardano verso +z del loro posto
      const pos = s.pos
        .clone()
        .add(new THREE.Vector3(Math.cos(s.yaw) * side, 0, -Math.sin(s.yaw) * side));
      take(n, { pos, yaw: rnd() * 6, top: true });
    } else take(n, onPath(0.6, spots.length ? pick(spots).pos : undefined));
  });
  each('parquet', (n) => {
    for (let i = 0; i < 4; i++) take(n, onPath(0.75));
  });
  // quelle nuove per ultime: le altre restano dov'erano. Il secchio vuole una porta sua, il pappagallo il suo angolo
  each('secchio', (n) => doors.length && take(n, pick(doors)));
  each('campanello', (n) => {
    const busy = used.some((q) => flatDist(q, entry) < 0.5);
    take(n, !busy && rnd() < 0.6 ? apt.marks.entry : roomy(onPath, 0.8));
  });
  each('colla', (n) => take(n, onPath(1)));
  each('biglie', (n) => take(n, onPath(1.1)));
  each('pappagallo', (n) => apt.perch && take(n, apt.perch));
  return out;
}
const MODEL: Record<TrapKind, [string, string | undefined, string | undefined]> = {
  bottiglie: ['trappola-bottiglie', 'in-piedi', 'cadute'],
  barattoli: ['trappola-barattoli', 'teso', 'scattato'],
  parquet: ['asse-che-scricchiola', undefined, undefined],
  topi: ['trappola-topi', 'armata', 'scattata'],
  cane: ['cane', undefined, undefined],
  vetri: ['trappola-vetri', undefined, undefined],
  corrente: ['trappola-corrente', 'attivo', 'bruciato'],
  tagliola: ['tagliola', 'aperta', 'scattata'],
  mina: ['mina', 'armata', 'esplosa'],
  secchio: ['trappola-secchio', 'teso', 'caduto'],
  colla: ['trappola-colla', 'fresca', 'pestata'],
  biglie: ['trappola-biglie', 'sparse', 'rotolate'],
  campanello: ['trappola-campanello', 'attaccato', 'staccato'],
  pappagallo: ['trappola-pappagallo', 'gabbia', 'coperta'],
};
/** queste quando scattano restano come sono (il cane si mette a correre, il campanello a suonare, il pappagallo a gridare) */
const ALIVE: readonly TrapKind[] = ['cane', 'campanello', 'pappagallo'];
/** queste, disarmate, spariscono: le si toglie di mezzo */
const CLEARED: readonly TrapKind[] = ['bottiglie', 'barattoli', 'secchio', 'biglie'];
/** dove si mettono le mani per disarmarle, dal loro posto: [davanti, altezza] */
const HANDS: Partial<Record<TrapKind, readonly [number, number]>> = {
  cane: [0, 0.35],
  secchio: [0, 1.8],
  pappagallo: [0.196, 1.5],
};
export const TRAP_NAME: Record<TrapKind, string> = tl(
  {
    bottiglie: 'bottiglie dietro la porta',
    barattoli: 'un filo coi barattoli',
    parquet: 'assi che scricchiolano',
    topi: 'una trappola per topi',
    cane: 'un cane',
    vetri: 'cocci di vetro per terra',
    corrente: 'un filo della luce scoperto',
    tagliola: 'una tagliola per orsi',
    mina: 'UNA MINA',
    secchio: 'un secchio sopra la porta',
    colla: 'colla per terra',
    biglie: 'biglie per terra',
    campanello: 'uno zerbino col campanello',
    pappagallo: 'un pappagallo di guardia',
  },
  {
    bottiglie: 'bottles behind the door',
    barattoli: 'a string of tin cans',
    parquet: 'creaking floorboards',
    topi: 'a mousetrap',
    cane: 'a dog',
    vetri: 'broken glass on the floor',
    corrente: 'a bare live wire',
    tagliola: 'a bear trap',
    mina: 'A MINE',
    secchio: 'a bucket over the door',
    colla: 'glue on the floor',
    biglie: 'marbles on the floor',
    campanello: 'a doormat with a bell',
    pappagallo: 'a guard parrot',
  },
  {
    bottiglie: 'botellas detrás de la puerta',
    barattoli: 'un hilo con latas',
    parquet: 'tablas que crujen',
    topi: 'una ratonera',
    cane: 'un perro',
    vetri: 'cristales rotos en el suelo',
    corrente: 'un cable pelado',
    tagliola: 'un cepo para osos',
    mina: 'UNA MINA',
    secchio: 'un cubo encima de la puerta',
    colla: 'cola en el suelo',
    biglie: 'canicas en el suelo',
    campanello: 'un felpudo con timbre',
    pappagallo: 'un loro de guardia',
  },
);

interface Trap {
  apt: ApartmentInfo;
  /** numero nella lista della casa */
  n: number;
  kind: TrapKind;
  /** sta su un mobile: la si prende con le mani, non coi piedi */
  top: boolean;
  at: AptPoint;
  /** assi e cocci: ci sto sopra (suonano quando ci si mette il piede, non mentre ci si sta) */
  under: boolean;
  obj: THREE.Object3D;
  sprung: boolean;
  /** già mandato al server, in attesa */
  sent: boolean;
  barkFor: number;
  barkIn: number;
  /** cane steso (o morto, o in braccio al Forte): al suo posto c'è il ragdoll */
  down: Ragdoll | null;
  /** il cane: quanto manca prima che possa mordere di nuovo, e da quanto mi sta addosso (secondi) */
  biteIn: number;
  close: number;
  /** il cane che mi ha sentito e ringhia, prima di scatenarsi: da quanto (secondi) */
  warn: number;
  /** il cane, finché non sente nessuno: va avanti e indietro fra la cuccia e questo punto della casa */
  roam: THREE.Vector3 | null;
  /** disarmata, o cane amico (salame) */
  off: boolean;
  led: THREE.Object3D | undefined;
  beepIn: number;
  /** il pappagallo sul suo posatoio */
  bird: THREE.Object3D | undefined;
  /** il campanello e il pappagallo: per quanto fanno ancora baccano, e quando tocca al prossimo suono (s) */
  loudFor: number;
  loudIn: number;
}

export interface TrapEvents {
  /** il filo dei barattoli preso di corsa: si cade */
  tripped: boolean;
  /** un cane mi ha sentito e ringhia: c'è ancora tempo per allontanarsi */
  growled: boolean;
  /** il cane mi ha addentato i pantaloni */
  bitten: boolean;
  /** ho preso la scossa */
  shocked: boolean;
  /** la tagliola mi ha preso la gamba */
  snared: boolean;
  /** la trappola per topi mi ha preso il piede */
  pinched: boolean;
  /** il secchio in testa */
  doused: boolean;
  /** le scarpe nella colla */
  stuck: boolean;
  /** scivolato sulle biglie */
  slipped: boolean;
  /** il pappagallo ha aperto un occhio: c'è ancora tempo per spegnere la torcia e chinarsi */
  peeked: boolean;
}

/** il mio giocatore, per quello che serve alle trappole */
export interface TrapMe {
  pos: THREE.Vector3;
  crouching: boolean;
  running: boolean;
  moving: boolean;
  /** la torcia accesa, e dove guardo */
  torch: boolean;
  look: THREE.Vector3;
}

/** quanto tiene l'occhio aperto il pappagallo prima di gridare, e per quanto grida (s) [proposta] */
const PARROT_WARN = 1.6,
  PARROT_YELL = 9;
/** da quanto ti nota: chinato, in piedi, di corsa, con la torcia puntata addosso (m) [proposta] */
const PARROT_NEAR = 0.8,
  PARROT_UP = 2,
  PARROT_RUN = 4.5,
  PARROT_LIT = 6;
/** la torcia gli finisce negli occhi: coseno di mezzo cono */
const PARROT_BEAM = Math.cos(0.38);
/** le trappole si disegnano solo da qui in giù (m): prima si disegnavano quelle di tutta la città */
const SHOW = 26;

/** per quanti secondi il secchio resta in testa, se non ce lo si leva prima */
export const BUCKET_SECS = 5;
/** secondi di ringhio prima che il cane abbai e corra addosso: chi si allontana lo calma (Phil, 22 dicembre) */
const DOG_WARN = 3;
/** secondi che bisogna stare addosso al cane perché morda */
const DOG_BITE_AFTER = 2.5;
/** il cane che gira per casa: passo (m/s), e quanto si ferma ai due capi (s) */
const DOG_ROAM_SPEED = 0.55;
/**
 * il cane di casa ti vede fin qui (m) davanti al muso, e quanto largo guarda (mezzo angolo, radianti) [proposta]:
 * fuori da casa sua ti scopre solo così (deciso da Davide, 19 dicembre)
 */
const DOG_SIGHT = 7,
  DOG_FOV = 1.1;
const DOG_ROAM_REST = [3.5, 5] as const;

/**
 * Dove va il cane quando gira per casa: un punto del giro della pianta (lontano dai mobili) non troppo vicino né
 * troppo lontano dalla cuccia, e senza muri in mezzo (al più una porta): ci va dritto, e un punto di là dal
 * muro glielo faceva attraversare. Se non c'è, resta alla cuccia.
 */
function roamPoint(apt: ApartmentInfo, home: THREE.Vector3) {
  let best: THREE.Vector3 | null = null;
  let bestD = Infinity;
  const room = apt.roomAt(home.x, home.z);
  for (const p of apt.route) {
    const d = Math.hypot(p.x - home.x, p.z - home.z);
    if (d < 1.2 || d > 3.5) continue;
    if (room < 0 || !clearWay(apt, home, p)) continue;
    if (Math.abs(d - 2.3) < bestD) {
      bestD = Math.abs(d - 2.3);
      best = new THREE.Vector3(p.x, home.y, p.z);
    }
  }
  return best;
}

/** dove si passa da una stanza all'altra lungo la strada da a a b (un punto ogni 20 cm: le stanze sono rettangoli) */
function roomSteps(
  apt: ApartmentInfo,
  a: THREE.Vector3,
  b: THREE.Vector3,
  step: (x: number, z: number) => boolean,
) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.2));
  let room = apt.roomAt(a.x, a.z);
  for (let k = 1; k <= n; k++) {
    const x = a.x + ((b.x - a.x) * k) / n,
      z = a.z + ((b.z - a.z) * k) / n;
    const r = apt.roomAt(x, z);
    if (r < 0 || r === room) continue;
    if (room >= 0 && !step(x, z)) return false;
    room = r;
  }
  return true;
}
/**
 * i varchi fra le stanze: le porte interne, e dove il giro della casa passa da una stanza all'altra (certe stanze
 * si aprono su un disimpegno senza porta)
 */
const GATES = new WeakMap<ApartmentInfo, THREE.Vector3[]>();
function gatesOf(apt: ApartmentInfo) {
  let gates = GATES.get(apt);
  if (gates) return gates;
  const list = apt.doors.map((d) => d.pos);
  const r = apt.route;
  for (let k = 1; k < r.length; k++)
    roomSteps(apt, r[k - 1]!, r[k]!, (x, z) => list.push(new THREE.Vector3(x, 0, z)) > 0);
  GATES.set(apt, (gates = list));
  return gates;
}
/**
 * si va dritti da a a b senza passare un muro: si cambia stanza solo su un varco, abbastanza in mezzo (le porte sono
 * larghe 90 cm, e il cane ha la sua larghezza)
 */
function clearWay(apt: ApartmentInfo, a: THREE.Vector3, b: THREE.Vector3) {
  const gates = gatesOf(apt);
  return roomSteps(apt, a, b, (x, z) => gates.some((g) => Math.hypot(g.x - x, g.z - z) < 0.35));
}

/** il giro della casa come rete: punti (quelli uguali messi insieme) e chi è legato a chi */
interface Net {
  p: THREE.Vector3[];
  next: number[][];
}
const NETS = new WeakMap<ApartmentInfo, Net>();
function netOf(apt: ApartmentInfo): Net {
  let net = NETS.get(apt);
  if (net) return net;
  net = { p: [], next: [] };
  const idx = apt.route.map((q) => {
    let i = net!.p.findIndex((o) => Math.hypot(o.x - q.x, o.z - q.z) < 0.1);
    if (i < 0) {
      i = net!.p.push(q) - 1;
      net!.next.push([]);
    }
    return i;
  });
  const tie = (i: number, j: number) => {
    if (i === j || net!.next[i]!.includes(j)) return;
    net!.next[i]!.push(j);
    net!.next[j]!.push(i);
  };
  for (let k = 1; k < idx.length; k++) tie(idx[k - 1]!, idx[k]!);
  if (apt.loop && idx.length > 2) tie(idx[idx.length - 1]!, idx[0]!);
  NETS.set(apt, net);
  return net;
}

/**
 * Dove corre il cane per arrivare a `to`: dritto se non c'è un muro in mezzo, se no lungo il giro della casa (che
 * passa dalle porte), verso il punto che gli lascia meno strada. Prima tagliava dritto attraverso i muri.
 */
function wayTo(apt: ApartmentInfo, from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3 {
  if (clearWay(apt, from, to)) return to;
  const { p, next } = netOf(apt);
  const flatD = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
  // quanta strada c'è da ogni punto del giro a `to` (dai punti da cui lo si vede, lungo il giro)
  const left = p.map((q) => (clearWay(apt, q, to) ? flatD(q, to) : Infinity));
  const open = p.map((_, i) => i);
  while (open.length) {
    open.sort((i, j) => left[i]! - left[j]!);
    const i = open.shift()!;
    if (left[i] === Infinity) break;
    for (const j of next[i]!) {
      const d = left[i]! + flatD(p[i]!, p[j]!);
      if (d < left[j]!) left[j] = d;
    }
  }
  let best = -1,
    bestD = Infinity;
  p.forEach((q, i) => {
    const d = flatD(from, q);
    // quello su cui è già non conta: deve andare al prossimo
    if (d < 0.2 || left[i] === Infinity || d + left[i]! >= bestD || !clearWay(apt, from, q)) return;
    best = i;
    bestD = d + left[i]!;
  });
  return best < 0 ? to : p[best]!;
}

export function createTraps(
  scene: THREE.Scene,
  apartments: ApartmentInfo[],
  lootSeed: number,
  trigger: (apt: string, n: number) => void,
  /** un cane che cade */
  limp: (feet: THREE.Vector3, yaw: number, push: THREE.Vector3) => Ragdoll,
  /** c'è un muro fra due punti (fino in fondo, anche quello che si ha addosso): il cane non vede attraverso */
  blocked: (a: THREE.Vector3, b: THREE.Vector3) => boolean = () => false,
  /** la porta di casa è aperta: da fuori il cane ti vede solo così */
  doorOpen: (apt: string) => boolean = () => true,
) {
  const list: Trap[] = [];
  const make = (kind: TrapKind, sprung: boolean) => {
    const [id, armed, done] = MODEL[kind];
    return assetMesh(id, { variant: sprung ? done : armed, scale: kind === 'topi' ? 1.35 : 1 });
  };
  const put = (t: Trap) => {
    t.obj.position.copy(t.at.pos);
    t.obj.rotation.y = t.at.yaw;
    scene.add(t.obj);
  };
  for (const apt of apartments) {
    const kinds = rollApartment(lootSeed, apt.id).traps;
    const places = placeTraps(apt, kinds, lootSeed);
    for (const { kind, n, at } of kinds.flatMap((kind, n) =>
      places[n]!.map((at) => ({ kind, n, at })),
    )) {
      const m = make(kind, false);
      const t: Trap = {
        apt,
        n,
        kind,
        top: !!at.top,
        at,
        under: false,
        obj: m.group,
        led: m.tags['led'],
        beepIn: 0,
        bird: m.tags['pappagallo'],
        loudFor: 0,
        loudIn: 0,
        off: false,
        sprung: false,
        sent: false,
        barkFor: 0,
        barkIn: 0,
        down: null,
        biteIn: 0,
        close: 0,
        warn: 0,
        roam: kind === 'cane' ? (apt.chain?.roam.clone() ?? roamPoint(apt, at.pos)) : null,
      };
      put(t);
      list.push(t);
    }
  }
  const find = (apt: string, n: number) => list.find((t) => t.apt.id === apt && t.n === n);
  const dogOf = (apt: string) => list.find((t) => t.apt.id === apt && t.kind === 'cane');
  const fire = (t: Trap) => {
    if (t.sprung || t.sent) return;
    t.sent = true;
    trigger(t.apt.id, t.n);
  };
  /** dove si mettono le mani */
  const handOf = (t: Trap) => {
    const [out, up] = HANDS[t.kind] ?? [0, 0.1];
    const o = t.obj.position;
    const yaw = t.at.yaw;
    return new THREE.Vector3(o.x + Math.cos(yaw) * out, o.y + up, o.z - Math.sin(yaw) * out);
  };
  /** ogni quanto si guarda quali trappole sono abbastanza vicine da disegnarle */
  let showIn = 0;
  const cage = new THREE.Vector3();
  /** il pappagallo mi nota */
  const noticed = (t: Trap, me: TrapMe) => {
    if (!inApt(t, me.pos)) return false;
    cage.copy(handOf(t));
    const d = flatDist(cage, me.pos);
    if (d > PARROT_LIT) return false;
    seen.copy(cage).sub(me.pos);
    seen.y -= 1.4;
    const lit = me.torch && seen.normalize().dot(me.look) > PARROT_BEAM;
    const near = !me.moving || me.crouching ? PARROT_NEAR : me.running ? PARROT_RUN : PARROT_UP;
    if (!lit && d > near) return false;
    seen.copy(me.pos).setY(me.pos.y + (me.crouching ? 0.8 : 1.4));
    // il punto fuori dalle sbarre: la gabbia non deve coprirsi da sola
    return !blocked(cage, seen);
  };
  const flat = new THREE.Vector3();
  const prevDog = new THREE.Vector3();
  const from = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const seen = new THREE.Vector3();
  /** il cane ti vede: entro DOG_SIGHT, dentro DOG_FOV dal muso (che è -z), nessun muro fra i suoi occhi e te */
  const sees = (t: Trap, me: THREE.Vector3, d: number) => {
    if (d > DOG_SIGHT || d < 1e-3) return false;
    // da fuori casa (scale, pianerottolo, balcone) solo con la porta di casa aperta: prima ti vedeva attraverso la
    // porta chiusa quando ci stavi addosso, e dal balcone attraverso i vetri
    if (!inApt(t, me) && !doorOpen(t.apt.id)) return false;
    const yaw = t.obj.rotation.y;
    const along =
      (-(me.x - t.obj.position.x) * Math.sin(yaw) - (me.z - t.obj.position.z) * Math.cos(yaw)) / d;
    if (along < Math.cos(DOG_FOV)) return false;
    eye.copy(t.obj.position).setY(t.obj.position.y + 0.45);
    seen.copy(me).setY(me.y + 1);
    return !blocked(eye, seen);
  };
  const inApt = (t: Trap, p: THREE.Vector3) => {
    // il cane alla catena: chi gli arriva a tiro, fuori
    const ch = t.apt.chain;
    if (ch) return Math.abs(p.y - ch.at.y) < 1.5 && flatDist(p, ch.at) < ch.r + 1;
    const b = t.apt.bounds;
    return (
      p.x > b.min.x &&
      p.x < b.max.x &&
      p.z > b.min.z &&
      p.z < b.max.z &&
      p.y > b.min.y - 0.5 &&
      p.y < b.max.y
    );
  };

  /** il cane che gira per casa: va, si ferma ad annusare, torna alla cuccia, si ferma; il tempo è quello vero */
  const roam = (t: Trap) => {
    const home = t.at.pos;
    const far = t.roam!;
    const walk = Math.hypot(far.x - home.x, far.z - home.z) / DOG_ROAM_SPEED;
    const cycle = 2 * walk + DOG_ROAM_REST[0] + DOG_ROAM_REST[1];
    // ogni cane ha la sua fase, dalla casa
    let ph = 0;
    for (const ch of t.apt.id) ph = (ph * 31 + ch.charCodeAt(0)) % 1000;
    const s = (Date.now() / 1000 + ph) % cycle;
    const p = t.obj.position;
    prevDog.copy(p);
    let k: number;
    if (s < walk) k = s / walk;
    else if (s < walk + DOG_ROAM_REST[0]) k = 1;
    else if (s < 2 * walk + DOG_ROAM_REST[0]) k = 1 - (s - walk - DOG_ROAM_REST[0]) / walk;
    else k = 0;
    const e = k * k * (3 - 2 * k); // parte e si ferma piano
    p.set(home.x + (far.x - home.x) * e, home.y, home.z + (far.z - home.z) * e);
    flat.set(p.x - prevDog.x, 0, p.z - prevDog.z);
    if (flat.lengthSq() > 1e-8) {
      t.obj.rotation.y = Math.atan2(-flat.x, -flat.z); // il muso è -z
      p.y = home.y + Math.abs(Math.sin(s * 9)) * 0.025; // il passo
    } else t.obj.rotation.y += Math.sin(s * 0.9) * 0.004; // fermo: annusa in giro
  };

  /** il campanello che suona, il pappagallo che si agita, il secchio che torna per terra */
  const loudStep = (t: Trap, dt: number) => {
    t.loudFor -= dt;
    t.loudIn -= dt;
    const o = t.obj.position;
    if (t.kind === 'secchio') {
      if (t.loudFor > 0) return;
      scene.remove(t.obj);
      t.obj = make('secchio', true).group;
      put(t);
      sfx.drop([o.x, o.y, o.z]);
    } else if (t.kind === 'campanello') {
      // a pezzi di un secondo: se gli staccano il filo smette subito
      if (t.loudIn > 0) return;
      t.loudIn = 1;
      sfx.trapBell([o.x, o.y + 0.1, o.z], Math.min(1.25, t.loudFor + 0.3));
    } else if (t.kind === 'pappagallo') {
      if (t.bird) {
        // sbatte in gabbia; quando smette torna dritto
        const k = Math.min(1, Math.max(0, t.loudFor));
        const s = t.loudFor * 19;
        t.bird.rotation.set(
          Math.sin(s) * 0.22 * k,
          Math.sin(s * 0.37) * 0.9 * k,
          Math.cos(s) * 0.3 * k,
        );
      }
      if (t.loudIn > 0 || t.loudFor < 1) return;
      t.loudIn = 1.5 + Math.random() * 0.5;
      sfx.parrot([o.x, o.y + 1.5, o.z]);
    }
  };

  return {
    /** per le prove: tutte, con la casa, il tipo e il posto */
    all: () => list.map((t) => ({ apt: t.apt, n: t.n, kind: t.kind, at: t.at, sprung: t.sprung })),
    /** trappole in un appartamento (per lo Scassinatore che se ne accorge) */
    inApt: (apt: string) => [
      ...new Set(list.filter((t) => t.apt.id === apt && !t.sprung && !t.off).map((t) => t.kind)),
    ],
    /** scattata (dal server, anche per chi l'ha fatta scattare) */
    spring(apt: string, n: number, at?: [number, number, number], quiet = false) {
      const t = find(apt, n);
      if (!t) return;
      const kind = t.kind;
      if (REUSABLE_TRAPS.includes(kind)) {
        if (at) (kind === 'vetri' ? sfx.glass : sfx.creak)(at);
        return;
      }
      if (t.sprung) return;
      t.sprung = true;
      const p: [number, number, number] = [
        t.obj.position.x,
        t.obj.position.y + 0.3,
        t.obj.position.z,
      ];
      const swap = (o: THREE.Object3D) => {
        scene.remove(t.obj);
        t.obj = o;
        put(t);
      };
      if (kind === 'cane') {
        if (t.down) return;
        t.barkFor = 40;
        t.barkIn = 0;
      } else if (!ALIVE.includes(kind)) {
        t.led = undefined;
        if (kind === 'secchio' && !quiet) {
          // l'acqua è già per terra; il secchio ci arriva quando chi ce l'ha in testa se lo leva
          swap(assetMesh('trappola-secchio', { variant: 'pozza' }).group);
          t.loudFor = BUCKET_SECS;
        } else swap(make(kind, true).group);
      } else if (!quiet) t.loudFor = kind === 'campanello' ? TRAP_RING : PARROT_YELL;
      if (kind === 'bottiglie' || kind === 'barattoli')
        sfx.shatter(p, kind === 'bottiglie' ? 0.8 : 0.5);
      else if (kind === 'corrente') sfx.zap(p);
      else if (kind === 'topi') sfx.mouseTrap(p);
      else if (kind === 'tagliola') sfx.snap(p);
      else if (kind === 'mina' && !quiet) sfx.explosion(p);
      else if (kind === 'secchio' && !quiet) sfx.bucket(p);
      else if (kind === 'colla' && !quiet) sfx.glue(p);
      else if (kind === 'biglie' && !quiet) sfx.marbles(p);
    },
    apply(sprung: string[]) {
      for (const s of sprung) {
        const i = s.lastIndexOf(':');
        this.spring(s.slice(0, i), Number(s.slice(i + 1)), undefined, true);
      }
    },
    /** disarmata (dal server): il modello resta lì, innocuo; il cane diventa un amico */
    disarm(apt: string, n: number) {
      for (const t of list) {
        if (t.apt.id !== apt || t.n !== n || t.off) continue;
        const kind = t.kind;
        t.off = t.sprung = true;
        t.barkFor = t.loudFor = 0;
        if (kind === 'cane') continue;
        scene.remove(t.obj);
        t.led = t.bird = undefined;
        if (CLEARED.includes(kind)) continue;
        t.obj =
          kind === 'mina'
            ? assetMesh('mina', { variant: 'disarmata' }).group
            : make(kind, true).group;
        put(t);
      }
    },
    /** dov'è una trappola (per le spinte dell'esplosione) */
    posOf: (apt: string, n: number) => find(apt, n)?.obj.position.clone() ?? null,
    /** trappole ancora armate vicino a un punto, dalla più vicina: quelle che si possono disarmare */
    near: (p: THREE.Vector3, r: number) =>
      list
        .filter(
          (t) =>
            !t.off &&
            !t.down &&
            (!t.sprung || t.kind === 'cane' || (t.kind === 'campanello' && t.loudFor > 0)) &&
            Math.abs(t.obj.position.y - p.y) < (t.top ? 2.2 : 1.2),
        )
        .map((t) => ({
          apt: t.apt.id,
          n: t.n,
          kind: t.kind,
          point: handOf(t),
          d: Math.hypot(t.obj.position.x - p.x, t.obj.position.z - p.z),
        }))
        .filter((t) => t.d < r)
        .sort((a, b) => a.d - b.d),
    /** per le prove: dove sono i cani */
    dogs: () =>
      list
        .filter((t) => t.kind === 'cane')
        .map((t) => ({
          apt: t.apt.id,
          down: !!t.down,
          pos: t.down?.torso ?? t.obj.position.clone(),
        })),
    /** il cane va giù: guaisce e vola (la spinta la calcolano tutti uguale); se è già a terra non cambia */
    downDog(apt: string, push: (at: THREE.Vector3) => THREE.Vector3 = () => new THREE.Vector3()) {
      const t = dogOf(apt);
      if (!t) return null;
      if (t.down) return t.down;
      const p = t.obj.position;
      t.sprung = true;
      t.barkFor = 0;
      t.down = limp(p.clone(), t.obj.rotation.y, push(p.clone()).multiplyScalar(DOG_FLY));
      t.obj.visible = false;
      sfx.yelp([p.x, p.y + 0.4, p.z]);
      return t.down;
    },
    /** si rialza dov'è finito, e ricomincia ad abbaiare */
    riseDog(apt: string) {
      const t = dogOf(apt);
      if (!t?.down) return;
      const at = t.down.torso;
      t.down.dispose();
      t.down = null;
      const b = t.apt.bounds;
      t.obj.position.set(
        THREE.MathUtils.clamp(at.x, b.min.x + 0.3, b.max.x - 0.3),
        t.at.pos.y,
        THREE.MathUtils.clamp(at.z, b.min.z + 0.3, b.max.z - 0.3),
      );
      if (t.apt.chain) t.obj.position.copy(at).setY(0);
      t.apt.chain?.keep(t.obj.position);
      t.obj.visible = true;
      if (!t.off) t.barkFor = 40;
    },
    dogRag: (apt: string) => dogOf(apt)?.down ?? null,
    /** i cani in piedi: dove sono (per i colpi e per il Forte) */
    dogsUp: () =>
      list
        .filter((t) => t.kind === 'cane' && !t.down)
        .map((t) => ({ apt: t.apt.id, pos: t.obj.position, yaw: t.obj.rotation.y })),
    dogsDown: () => list.filter((t) => t.down).map((t) => ({ apt: t.apt.id, rag: t.down! })),
    /** rovistando vicino a una trappola per topi nascosta fra i soprammobili: spesso scatta */
    snapOnPick(apt: string, at: THREE.Vector3) {
      const t = list.find(
        (x) =>
          x.apt.id === apt &&
          x.top &&
          !x.sprung &&
          !x.sent &&
          !x.off &&
          x.obj.position.distanceTo(at) < 0.8,
      );
      if (!t || Math.random() > 0.7) return false;
      fire(t);
      return true;
    },
    /** per le prove */
    debug: (apt: string) =>
      list
        .filter((t) => t.apt.id === apt)
        .map((t) => ({
          n: t.n,
          kind: t.kind,
          top: t.top,
          key: trapKey(apt, t.n),
          sprung: t.sprung,
          off: t.off,
          pos: t.obj.position,
        })),
    /**
     * Controlla se il mio giocatore ne fa scattare una e muove i cani svegli (corrono dal più
     * vicino in casa, abbaiano, addentano).
     */
    update(dt: number, me: TrapMe | null, people: THREE.Vector3[]): TrapEvents {
      const ev: TrapEvents = {
        tripped: false,
        growled: false,
        bitten: false,
        shocked: false,
        snared: false,
        pinched: false,
        doused: false,
        stuck: false,
        slipped: false,
        peeked: false,
      };
      showIn -= dt;
      const show = showIn <= 0;
      if (show) showIn = 0.4;
      for (const t of list) {
        if (show && !t.down) {
          const o = t.obj.position;
          t.obj.visible = people.some((q) => q.distanceToSquared(o) < SHOW * SHOW);
        }
        if (t.loudFor > 0) loudStep(t, dt);
        if (t.down) {
          t.down.update(dt);
          continue;
        }
        // il cane che non ha ancora sentito nessuno gira per casa (prima stava fermo come un ceppo): a tempo,
        // uguale su ogni schermo
        if (t.kind === 'cane' && !t.sprung) {
          // chi ringhia sta fermo; se non sente più nessuno si calma e torna al suo giro, senza saltarci
          if (t.warn > 0) t.warn = Math.max(0, t.warn - dt);
          else if (t.roam) {
            from.copy(t.obj.position);
            roam(t);
            const p = t.obj.position;
            flat.set(p.x - from.x, 0, p.z - from.z);
            const far = flat.length();
            if (far > 1.5 * dt) {
              p.x = from.x + (flat.x / far) * 1.5 * dt;
              p.z = from.z + (flat.z / far) * 1.5 * dt;
            }
          }
        }
        if (t.kind === 'cane' && t.barkFor > 0) {
          t.barkFor -= dt;
          t.barkIn -= dt;
          t.biteIn -= dt;
          if (t.barkIn < 0) {
            t.barkIn = 0.7 + Math.random() * 0.6;
            sfx.bark([t.obj.position.x, t.obj.position.y + 0.4, t.obj.position.z]);
          }
          // corre dal più vicino in casa e gli gira attorno ringhiando
          const p = t.obj.position;
          const tgt = people
            .filter((q) => inApt(t, q))
            .sort((a, b) => a.distanceTo(p) - b.distanceTo(p))[0];
          if (tgt) {
            // passa dalle porte, non dai muri (nel cortile della villetta, alla catena, va dritto)
            const goal = t.apt.chain ? tgt : wayTo(t.apt, p, tgt);
            const last = goal === tgt;
            const d = Math.hypot(tgt.x - p.x, tgt.z - p.z);
            flat.set(goal.x - p.x, 0, goal.z - p.z);
            const step = flat.length();
            if (!last || d > 0.65)
              p.addScaledVector(flat.normalize(), Math.min(last ? d - 0.6 : step, 3.6 * dt));
            t.obj.rotation.y = Math.atan2(-(goal.x - p.x), -(goal.z - p.z)); // il muso è -z
            const b = t.apt.bounds;
            if (t.apt.chain) t.apt.chain.keep(p);
            else {
              p.x = THREE.MathUtils.clamp(p.x, b.min.x + 0.3, b.max.x - 0.3);
              p.z = THREE.MathUtils.clamp(p.z, b.min.z + 0.3, b.max.z - 0.3);
            }
            // morde solo chi gli resta addosso un po' (Phil, 17 dicembre: non subito): chi si allontana riparte
            // da capo
            const mine = !!me && tgt === me.pos && d < 0.85;
            t.close = mine ? t.close + dt : Math.max(0, t.close - dt * 2);
            if (mine && t.close >= DOG_BITE_AFTER && t.biteIn <= 0) {
              t.biteIn = 3.5;
              t.close = 0;
              ev.bitten = true;
            }
          }
        }
        if (t.kind === 'mina' && !t.off && !t.sprung) {
          // lampeggia e fa bip: tanto più in fretta quanto più uno è vicino
          const o = t.obj.position;
          const d = Math.min(
            9,
            ...people
              .filter((q) => Math.abs(q.y - o.y) < 1.2)
              .map((q) => Math.hypot(q.x - o.x, q.z - o.z)),
          );
          t.beepIn -= dt;
          if (t.led) t.led.visible = t.beepIn < 0.12;
          if (t.beepIn <= 0) {
            t.beepIn = d < 4.5 ? 0.18 + d * 0.22 : 1.6;
            if (d < 4.5) sfx.mineBeep([o.x, o.y, o.z]);
          }
        }
        if (!me) continue;
        if (t.sprung || t.sent || t.off || t.top) continue;
        const m = t.obj.position;
        if (Math.abs(me.pos.y - m.y) > 1.2) continue;
        flat.set(me.pos.x - m.x, 0, me.pos.z - m.z);
        const d = flat.length();
        switch (t.kind) {
          case 'bottiglie':
            // in punta di piedi si passa di fianco, non in mezzo
            if (d < (me.crouching ? 0.28 : 0.55)) fire(t);
            break;
          case 'barattoli':
            if (d < 0.45 && Math.abs(me.pos.y - m.y) < 0.2) {
              fire(t);
              ev.tripped = me.running;
            }
            break;
          case 'parquet':
          case 'vetri': {
            const under = d < (t.kind === 'vetri' ? 0.5 : 0.42) && Math.abs(me.pos.y - m.y) < 0.25;
            if (under && !t.under && (t.kind === 'vetri' || !me.crouching)) trigger(t.apt.id, t.n);
            t.under = under;
            break;
          }
          case 'topi':
            if (d < 0.24 && Math.abs(me.pos.y - m.y) < 0.2) {
              fire(t);
              ev.pinched = true;
            }
            break;
          case 'corrente':
            if (d < 0.5 && Math.abs(me.pos.y - m.y) < 0.2) {
              fire(t);
              ev.shocked = true;
            }
            break;
          case 'tagliola':
            if (d < 0.32 && Math.abs(me.pos.y - m.y) < 0.2) {
              fire(t);
              ev.snared = true;
            }
            break;
          case 'secchio':
            // sotto il secchio dritti; chinati ci si passa
            if (d < 0.36 && !me.crouching && me.pos.y - m.y < 0.4) {
              fire(t);
              ev.doused = true;
            }
            break;
          case 'colla':
            if (d < 0.36 && Math.abs(me.pos.y - m.y) < 0.2) {
              fire(t);
              ev.stuck = true;
            }
            break;
          case 'biglie':
            if (d < 0.42 && me.moving && !me.crouching && Math.abs(me.pos.y - m.y) < 0.2) {
              fire(t);
              ev.slipped = true;
            }
            break;
          case 'campanello':
            if (d < 0.36 && Math.abs(me.pos.y - m.y) < 0.2) fire(t);
            break;
          case 'pappagallo': {
            const was = t.warn;
            t.warn = noticed(t, me) ? was + dt : Math.max(0, was - dt * 0.7);
            // si drizza e si gira verso chi ha sentito
            if (t.bird) {
              const k = Math.min(1, t.warn / 0.4);
              const to = Math.atan2(-(me.pos.z - m.z), me.pos.x - m.x) - t.at.yaw;
              t.bird.rotation.y = Math.atan2(Math.sin(to), Math.cos(to)) * k;
              t.bird.rotation.z = 0.16 * k;
            }
            if (was < 0.25 && t.warn >= 0.25) {
              ev.peeked = true;
              sfx.parrot([m.x, m.y + 1.5, m.z], 0.25);
            }
            if (t.warn >= PARROT_WARN) fire(t);
            break;
          }
          case 'mina':
            if (d < 0.34 && Math.abs(me.pos.y - m.y) < 0.2) fire(t);
            break;
          case 'cane': {
            const near = d < (me.crouching ? 1.5 : me.running ? 4.5 : 3);
            // il cane alla catena della villetta: a distanza. Il cane di casa ti sente solo in casa sua (prima anche dall'appartamento accanto, attraverso il
            // muro), o ti vede: davanti al muso, abbastanza vicino, senza muri in mezzo
            if (!(t.apt.chain ? near : (near && inApt(t, me.pos)) || sees(t, me.pos, d))) break;
            // prima ringhia verso di te: chi se ne va in tempo non sveglia nessuno
            if (t.warn <= 0) {
              ev.growled = true;
              sfx.growl([m.x, m.y + 0.4, m.z]);
            }
            t.obj.rotation.y = Math.atan2(-flat.x, -flat.z);
            // sopra si è già tolto dt: qui se ne rimettono due
            t.warn += dt * 2;
            if (t.warn >= DOG_WARN) fire(t);
            break;
          }
        }
      }
      return ev;
    },
    dispose() {
      for (const t of list) {
        scene.remove(t.obj);
        t.down?.dispose();
      }
      list.length = 0;
    },
  };
}

export type Traps = ReturnType<typeof createTraps>;
