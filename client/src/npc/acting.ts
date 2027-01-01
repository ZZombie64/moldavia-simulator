import * as THREE from 'three';
import { mulberry32, wrapAngle } from '@game/shared';
import type { Gait } from '../characters/wobble';

// Come si comporta la gente per strada (npc/life.ts): l'orario di chi passeggia (cammina, si ferma, riparte), le
// chiacchiere e i gesti. Tutto si ricava dall'ora del server e dal seme di ognuno, così ogni giocatore vede la stessa
// scena senza messaggi. I gesti muovono le ossa di assets/gente.ts, sopra la camminata di characters/wobble.ts.

type Tags = Record<string, THREE.Object3D>;

/** quello che uno fa quando è fermo */
export type Act =
  | 'guarda'
  | 'orologio'
  | 'fuma'
  | 'schiena'
  | 'gratta'
  | 'chiacchiera'
  | 'spazza'
  | 'beve'
  | 'pesca'
  | 'domino'
  | 'saluta'
  | 'scrive'
  /** dentro il portone: non si vede */
  | 'dentro';

/** il passo di ognuno */
const GAITS: Record<string, Gait> = {
  nonna: { bend: 0.2, arms: 0.6, sway: 1.7 },
  fazzoletto: { bend: 0.14, arms: 0.7, sway: 1.5 },
  nonno: { bend: 0.16, arms: 0.7, sway: 1.3 },
  bimbo: { arms: 1.4 },
  donna: { sway: 1.4 },
};
export const gaitOf = (kind: string): Gait => ({ ...GAITS[kind], idle: true });

// ---------------------------------------------------------------- l'orario
interface Leg {
  t0: number;
  t1: number;
  s0: number;
  s1: number;
  act?: Act;
  /** fermo: di quanto si volta di lato */
  turn: number;
}
export interface Plan {
  legs: Leg[];
  period: number;
}
export interface PlanOpts {
  len: number;
  speed: number;
  seed: number;
  acts: readonly Act[];
  /** un anello: gira sempre dalla stessa parte */
  loop?: boolean;
  /** cosa fa in fondo e all'inizio, se no una sosta breve */
  ends?: { act: Act; secs: number }[];
  /** ogni quanti metri si ferma, e per quanto */
  every?: number;
  rest?: number;
}
/** quanto ci mette a prendere il passo e a fermarsi (s) */
const RAMP = 0.8;
/** quanto prima di ripartire si volta (s) */
const TURN = 1.1;

export function makePlan(o: PlanOpts): Plan {
  const r = mulberry32(o.seed ^ 0x5bd1e995);
  const legs: Leg[] = [];
  let t = 0;
  const every = o.every ?? 26;
  const pick = (): Act => o.acts[Math.floor(r() * o.acts.length)] ?? 'guarda';
  const walk = (s0: number, s1: number) => {
    const d = Math.abs(s1 - s0);
    legs.push({ t0: t, t1: (t += d / o.speed + RAMP), s0, s1, turn: 0 });
  };
  const stop = (s: number, act: Act, secs: number, turn: number) =>
    legs.push({ t0: t, t1: (t += secs), s0: s, s1: s, act, turn });
  const way = (from: number, to: number) => {
    const dir = Math.sign(to - from);
    let s = from;
    for (;;) {
      const next = s + dir * every * (0.55 + r() * 0.9);
      if ((to - next) * dir < 5) break;
      walk(s, next);
      stop(
        next,
        pick(),
        (o.rest ?? 7) * (0.6 + r() * 0.9),
        (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.9),
      );
      s = next;
    }
    walk(s, to);
  };
  const end = (i: number, s: number) => {
    const e = o.ends?.[i];
    if (e) stop(s, e.act, e.secs * (0.8 + r() * 0.5), 0);
    else stop(s, pick(), 3 + r() * 4, 0);
  };
  way(0, o.len);
  if (!o.loop) {
    end(1, o.len);
    way(o.len, 0);
    end(0, 0);
  }
  return { legs, period: t };
}

export interface Moment {
  s: number;
  /** verso dove va, o da che parte è voltato, lungo la linea */
  dir: 1 | -1;
  act?: Act;
  turn: number;
  /** da quanto dura la sosta e quanto manca */
  since: number;
  left: number;
}
const out: Moment = { s: 0, dir: 1, turn: 0, since: 0, left: 0 };
/** a che punto è adesso (l'oggetto è sempre lo stesso) */
export function atTime(p: Plan, time: number): Moment {
  const t = ((time % p.period) + p.period) % p.period;
  let i = 0;
  while (i < p.legs.length - 1 && t >= p.legs[i]!.t1) i++;
  const g = p.legs[i]!;
  const since = t - g.t0,
    left = g.t1 - t;
  out.act = g.act;
  out.turn = g.turn;
  out.since = since;
  out.left = left;
  if (g.act) {
    const next = p.legs[(i + 1) % p.legs.length]!;
    out.s = g.s0;
    const prev = p.legs[(i + p.legs.length - 1) % p.legs.length]!;
    // finché sta fermo resta voltato come è arrivato; si gira poco prima di ripartire
    const to = left > TURN ? prev : next;
    out.dir = to.s1 >= to.s0 ? 1 : -1;
    if (left <= TURN) out.turn = 0;
    return out;
  }
  const d = Math.abs(g.s1 - g.s0);
  const v = d / (g.t1 - g.t0 - RAMP);
  const gone =
    since < RAMP
      ? (v * since * since) / (2 * RAMP)
      : left < RAMP
        ? d - (v * left * left) / (2 * RAMP)
        : v * (since - RAMP / 2);
  out.dir = g.s1 >= g.s0 ? 1 : -1;
  out.s = g.s0 + out.dir * gone;
  return out;
}

// ---------------------------------------------------------------- le chiacchiere
/** chi parla con chi: una panchina, un tavolo, due a passeggio */
export interface Talk {
  members: THREE.Object3D[];
  seed: number;
}
const said = { speaking: 0, to: null as THREE.Object3D | null };
/** il turno di parola: uno parla e gesticola, gli altri lo guardano; ogni tanto stanno zitti */
export function inTalk(talk: Talk, me: THREE.Object3D, t: number) {
  const secs = 3.4 + (talk.seed % 1);
  const k = t / secs + (talk.seed % 97);
  const turn = Math.floor(k),
    u = k - turn;
  const h = Math.floor(mulberry32(turn * 7919 + Math.floor(talk.seed))() * 1000);
  said.speaking = 0;
  said.to = null;
  const here = talk.members.filter((m) => m.visible);
  if (here.length < 2 || h % 5 === 0) return said;
  const who = here[h % here.length]!;
  if (who === me) {
    said.speaking = Math.min(1, u * 6, (1 - u) * 6);
    said.to = here[(h + 1 + (h % (here.length - 1))) % here.length]!;
    if (said.to === me) said.to = here.find((m) => m !== me)!;
  } else said.to = who;
  return said;
}

// ---------------------------------------------------------------- i gesti
export const mix = (o: THREE.Object3D | undefined, k: number, x: number, y = 0, z = 0) => {
  if (!o) return;
  o.rotation.x += (x - o.rotation.x) * k;
  o.rotation.y += (y - o.rotation.y) * k;
  o.rotation.z += (z - o.rotation.z) * k;
};
const smooth = (x: number) => {
  const k = THREE.MathUtils.clamp(x, 0, 1);
  return k * k * (3 - 2 * k);
};
/** su, resta, giù: dentro un giro di `every` secondi, per `hold` secondi */
export const pulse = (t: number, every: number, hold: number) => {
  const u = ((t % every) + every) % every;
  return smooth(u / 0.5) * smooth((hold - u) / 0.5);
};

/** mette le braccia nel gesto; `k` = quanto (0…1), `t` = il tempo di chi lo fa */
export function gesture(tags: Tags, act: Act | undefined, k: number, t: number) {
  if (!act || k <= 0) return;
  const R = tags['braccio-d'],
    r = tags['avambraccio-d'],
    L = tags['braccio-s'],
    l = tags['avambraccio-s'],
    head = tags.testa,
    body = tags.busto;
  switch (act) {
    case 'orologio': {
      const q = k * pulse(t, 7, 3.2);
      mix(L, q, 0.75, 0, 0.25);
      mix(l, q, 1.45, 0, 0.7);
      if (head) head.rotation.x -= 0.32 * q;
      break;
    }
    case 'fuma': {
      // la sigaretta va alla bocca e torna giù
      const q = pulse(t, 5.2, 2);
      mix(R, k, 0.35 + 0.85 * q, 0, 0.12 - 0.3 * q);
      mix(r, k, 1.05 + 0.75 * q, 0, -0.25 * q);
      break;
    }
    case 'schiena':
      mix(R, k, -0.55, 0, 0.35);
      mix(L, k, -0.55, 0, -0.35);
      mix(r, k, 1.15, 0, -0.5);
      mix(l, k, 1.15, 0, 0.5);
      if (body) body.rotation.x += 0.1 * k * pulse(t, 5, 3);
      break;
    case 'gratta': {
      const q = k * pulse(t, 8, 2.6);
      mix(R, q, 1.75, 0, 0.5);
      mix(r, q, 1.85 + Math.sin(t * 17) * 0.09, 0, -0.35);
      break;
    }
    case 'spazza': {
      const a = Math.sin(t * 2.7);
      mix(R, k, 0.8 + a * 0.16, 0, -0.42 + a * 0.2);
      mix(r, k, 0.5, 0, 0);
      mix(L, k, 0.85 + a * 0.12, 0, 0.62 + a * 0.2);
      mix(l, k, 0.75, 0, 0.35);
      if (body) {
        body.rotation.y += a * 0.14 * k;
        body.rotation.x -= 0.1 * k;
      }
      break;
    }
    case 'beve': {
      const q = pulse(t, 9, 2.4);
      mix(R, k, 0.5 + 0.7 * q, 0, 0.1 - 0.25 * q);
      mix(r, k, 1.1 + 0.65 * q, 0, -0.2 * q);
      if (head) head.rotation.x += 0.22 * q * k;
      break;
    }
    case 'pesca': {
      // ogni tanto uno strappo alla lenza
      const q = pulse(t, 11, 1.1);
      const a = Math.sin(t * 0.8) * 0.03;
      mix(R, k, 0.7 + 0.35 * q + a, 0, -0.1);
      mix(r, k, 0.85, 0, 0);
      mix(L, k, 0.8 + 0.35 * q + a, 0, 0.35);
      mix(l, k, 0.8, 0, 0.35);
      break;
    }
    case 'scrive': {
      // le dita sui tasti; ogni tanto si ferma a pensare
      const q = pulse(t, 7, 5) * k;
      if (r) r.rotation.x += Math.sin(t * 11) * 0.05 * q;
      if (l) l.rotation.x += Math.sin(t * 9.3 + 1) * 0.05 * q;
      if (head) head.rotation.x -= 0.1 * q;
      break;
    }
    case 'saluta':
      mix(R, k, 1.5, 0, 0.5);
      mix(r, k, 1.45, 0, Math.sin(t * 11) * 0.35);
      break;
    case 'domino': {
      // allunga la mano e sbatte la tessera
      const q = k * pulse(t, 9, 1.6);
      mix(R, q, 0.95, 0, -0.1);
      mix(r, q, 0.4 - 0.25 * Math.sin(t * 9) * q, 0, 0);
      break;
    }
  }
}

/** chi parla muove le mani e annuisce */
export function speak(tags: Tags, k: number, t: number) {
  if (k <= 0) return;
  const a = Math.sin(t * 4.3),
    b = Math.sin(t * 3.1 + 1.3);
  mix(tags['braccio-d'], k, 0.55 + a * 0.2, 0, 0.12 + b * 0.12);
  mix(tags['avambraccio-d'], k, 1.25 + b * 0.35, 0, -0.1);
  if (b > 0) mix(tags['braccio-s'], k * b * 0.7, 0.5 + b * 0.15, 0, -0.12);
  if (b > 0) mix(tags['avambraccio-s'], k * b * 0.7, 1.15 - a * 0.25, 0, 0.1);
  if (tags.testa) tags.testa.rotation.x += Math.sin(t * 6.1) * 0.05 * k;
}

/** testa verso un punto (nel mondo), quanto basta e senza torcersi il collo; torna l'angolo voluto o null se è dietro */
export function headTo(from: { x: number; z: number }, yaw: number, to: { x: number; z: number }) {
  const want = Math.atan2(from.x - to.x, from.z - to.z) - yaw;
  const a = wrapAngle(want);
  return Math.abs(a) > 1.9 ? null : THREE.MathUtils.clamp(a, -1, 1);
}

// ---------------------------------------------------------------- chi sta fermo
export interface Around {
  /** dov'è e dov'è voltato: `near`, `me` e i compagni di chiacchiere nello stesso sistema */
  x: number;
  z: number;
  yaw: number;
  act?: Act;
  talk?: Talk;
  me?: THREE.Object3D;
  /** ha qualcosa in mano: gesticola poco */
  busy?: boolean;
  /** chi c'è vicino, da guardare */
  near?: { x: number; z: number }[];
  /** dorme: respira e basta */
  asleep?: boolean;
}
/**
 * Chi sta fermo, seduto o in piedi: dalla sua posa respira, sposta il peso, si guarda attorno, parla con chi ha
 * accanto e guarda chi gli viene vicino. `t`: l'ora del server più uno scarto suo
 */
export function createIdler(tags: Tags) {
  const rest = [
    'testa',
    'busto',
    'braccio-s',
    'braccio-d',
    'avambraccio-s',
    'avambraccio-d',
  ].flatMap((n) => (tags[n] ? [{ o: tags[n], r: tags[n].rotation.clone() }] : []));
  let look = 0;
  return (dt: number, t: number, own: number, a: Around) => {
    for (const { o, r } of rest) o.rotation.copy(r);
    const u = t + own;
    const { testa, busto } = tags;
    if (busto) {
      busto.rotation.x += Math.sin(u * 0.6) * 0.025;
      busto.rotation.z += a.asleep ? 0 : Math.sin(u * 0.37) * 0.03;
      busto.scale.z = 1 + Math.sin(u * 1.7) * 0.012;
    }
    if (a.asleep) return;
    gesture(tags, a.act, 1, u);
    let see =
      Math.sin(u * 0.31) *
      Math.sin(u * 0.17) *
      (a.act === 'pesca' || a.act === 'scrive' ? 0.35 : 0.9);
    if (a.talk && a.me) {
      const { speaking, to } = inTalk(a.talk, a.me, t);
      speak(tags, speaking * (a.busy ? 0.3 : 0.85), u);
      if (to) see = headTo(a, a.yaw, to.position) ?? see;
    }
    for (const p of a.near ?? [])
      if (Math.hypot(p.x - a.x, p.z - a.z) < 2.6) see = headTo(a, a.yaw, p) ?? see;
    look += (see - look) * Math.min(1, dt * 4);
    if (testa) testa.rotation.y += look;
  };
}

// ---------------------------------------------------------------- le figure dei posti
/** un commesso, un pescatore, un guardiano: lo mette la città, lo fa vivere npc/life.ts */
export interface Figure {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** solo quando i negozi sono aperti */
  shop?: boolean;
}
export const FIGURES: Figure[] = [];

/** ogni quanti secondi russa lo Zio Tolea */
const SNORE = 3.4;

/**
 * Lo Zio Tolea sullo sgabello: il modello resta il suo (Phil), si muovono i pezzi che ha già — busto, testa, braccia
 * con le mani (catalog/persone, «zio-tolea»). Respira, guarda chi arriva al bancone, gesticola, tamburella, fa spallucce.
 * Di notte dorme seduto, chino sul bancone
 */
export function createTolea(
  tags: Tags,
  /** il verso, da sentire lì */
  snore: (x: number, z: number) => void,
): ReturnType<typeof createIdler> {
  const { busto, testa } = tags;
  const [L, R] = [tags['braccio-s'], tags['braccio-d']];
  // testa e braccia vanno dietro al busto
  busto?.parent?.updateWorldMatrix(true, true);
  for (const o of [testa, L, R]) if (o) busto?.attach(o);
  let look = 0,
    nod = 0;
  /** l'ultima russata sentita */
  let snored = -1;
  /**
   * Dorme: a ogni russata si alzano schiena, spalle e testa, poi lo sbuffo le lascia andare. Ne fa sei, tace un po', e
   * ogni tanto un sobbalzo. Dall'ora del server: uguale per tutti
   */
  const sleep = (u: number, a: Around) => {
    const n = Math.floor(u / SNORE);
    const x = u / SNORE - n;
    const loud = n % 10 < 6;
    // tira il fiato per quasi metà del tempo, poi lo lascia andare piano
    const air = (x < 0.4 ? smooth(x / 0.4) : 1 - smooth((x - 0.4) / 0.5)) * (loud ? 1 : 0.55);
    const start = pulse(u, 47, 0.9);
    // ogni tanto gira la testa dall'altra parte
    const side = THREE.MathUtils.clamp(Math.sin(u * 0.045) * 9, -1, 1);
    busto?.rotation.set(-0.36 + air * 0.07 + start * 0.06, 0, side * 0.05);
    busto?.scale.set(1 + air * 0.015, 1 + air * 0.012, 1 + air * 0.045);
    testa?.rotation.set(-0.6 + air * 0.12 + start * 0.2, side * 0.3, side * 0.2);
    // le mani restano sul bancone
    R?.rotation.set(0.3 - air * 0.07, 0, 0);
    L?.rotation.set(0.3 - air * 0.07 + start * 0.08, 0, 0);
    if (n === snored) return;
    // chi arriva a metà di una russata sente la prossima
    if (loud && x < 0.3 && a.near?.[0] && Math.hypot(a.near[0].x - a.x, a.near[0].z - a.z) < 12)
      snore(a.x, a.z);
    snored = n;
  };
  return (dt, t, own, a) => {
    const u = t + own;
    if (a.asleep) return sleep(u, a);
    const guest = (a.near ?? []).find((p) => Math.hypot(p.x - a.x, p.z - a.z) < 4.5);
    const lean = Math.sin(u * 0.45) * 0.035 - (guest ? 0.05 : 0);
    if (busto) {
      busto.rotation.set(lean, 0, Math.sin(u * 0.29) * 0.03);
      busto.scale.set(1 + Math.sin(u * 1.5) * 0.006, 1, 1 + Math.sin(u * 1.5) * 0.014);
    }
    let see = Math.sin(u * 0.33) * Math.sin(u * 0.19) * 0.85;
    if (guest) see = headTo(a, a.yaw, guest) ?? see;
    look += (see - look) * Math.min(1, dt * 3.5);
    // col cliente davanti annuisce, da solo ogni tanto abbassa gli occhi sul bancone
    const want = guest ? pulse(u, 6, 1.6) * Math.sin(u * 7) * 0.09 : -0.28 * pulse(u, 13, 4);
    nod += (want - nod) * Math.min(1, dt * 9);
    testa?.rotation.set(nod - lean, look, Math.sin(u * 0.41) * 0.05);
    // le mani: una che spiega, le dita sul bancone, le spallucce
    const talk = pulse(u, guest ? 7 : 19, 3);
    const drum = pulse(u + 4, 11, 2.2) * Math.max(0, Math.sin(u * 16)) * 0.05;
    const shrug = pulse(u + 9, 23, 1.5);
    R?.rotation.set(
      -lean + talk * (0.42 + Math.sin(u * 4.6) * 0.14) + shrug * 0.3,
      -talk * 0.2,
      shrug * 0.12,
    );
    L?.rotation.set(-lean + drum + shrug * 0.3, 0, -shrug * 0.12);
  };
}
