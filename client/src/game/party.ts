import * as THREE from 'three';
import { L, OUTFIT, hashSeed, mulberry32, type Outfit } from '@game/shared';
import { assetMesh } from '../assets';
import { BAND_BAR, sfx } from '../audio/sfx';
import { createWobble } from '../characters/wobble';
import type { RGB } from '../render/clay';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';
import { PARTY, VILLA, type VillaInfo } from '../world/apartments/villa';

// La festa di nozze in una villetta (docs/design.md, «Le villette», colpo 2). Una notte su quattro, in una delle
// villette sulla strada sterrata (partyVilla in shared/items.ts): il tendone davanti al cancello, due tavolate, la
// banda, la famiglia e gli invitati tutti fuori e svegli (in casa non dorme nessuno: npc/residents.ts li salta).
// - Si entra vestiti bene (dressedForWedding): vestiti male, chi ti vede ti squadra; la seconda volta chiama il
//   padre della sposa, ed è rissa.
// - Chi ti vede fare qualcosa di strano (roba in mano, l'arma fuori, in casa, prendere qualcosa) grida: rissa.
// - Finché suona la musica il rumore non conta (covers).
// - Ogni due minuti la hora: chi è sotto il tendone viene preso per mano e balla mezzo minuto; chi balla non guarda
//   niente, e le buste le tiene d'occhio solo il padrino (o la madrina, a turno).
// - La rissa la decide il server (partyCaos): la musica tace, gli uomini inseguono e menano, le donne strillano; il
//   miliziano invitato chiama i colleghi dopo un po' (server/room.ts).
// Chi sta dove dipende solo dall'ora della notte e dal seme: tutti vedono la stessa festa.

/** la hora: ogni quanto parte, quanto dura, e quando parte la prima (s dall'inizio della notte) [proposta] */
const DANCE_EVERY = 120;
const DANCE_FOR = 30;
const DANCE_AT = 45;
/** quanto gira il cerchio (rad/s) e quanto in fretta si va al proprio posto */
const SPIN = 0.55;
const WALK = 1.6;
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

/** Giacca buona (pelle, cappotto, quella della NAVI, o nera o bianca) e scarpe che non siano da ginnastica. */
export function dressedForWedding(o: Outfit) {
  const j = OUTFIT.jacket[o.jacket];
  const jacket = !!j && (j.shape === 'pelle' || j.shape === 'cappotto' || j.shape === 'navi');
  return (jacket || o.jacket === 1 || o.jacket === 2) && o.shoes !== 0;
}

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
}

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
  const person = (id: string, opts: object, role: Role, man: boolean, old = false) => {
    const m = add(id, new THREE.Vector3(), 0, opts);
    const g: Guest = {
      g: m.group,
      tags: m.tags,
      wobble: createWobble(m.tags),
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
  // chi balla la hora: chi non è vecchio e non suona; i padrini a turno (uno resta alle buste)
  const dancers = guests.filter((g) => g.role !== 'banda' && g.role !== 'nonna' && !g.old);
  dancers.forEach((g, i) => (g.slot = i));

  // ---- stato
  let caosAt = -1;
  let hitAt = -HIT_GAP;
  let bar = -1;
  let stare = 0;
  let stared = -STARE_GAP;
  let warned = false;
  let lookIn = 0;
  let wasDance = false;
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
  const guard = (t: number): Role => (Math.floor(t / GUARD_SHIFT) % 2 ? 'madrina' : 'padrino');
  const slotPos = (slot: number, t: number, out: THREE.Vector3) => {
    const a = (slot / Math.max(1, dancers.length)) * Math.PI * 2 + t * SPIN;
    const [cx, cz] = [PARTY.dance.x, PARTY.dance.z];
    return out.copy(at(cx + Math.cos(a) * PARTY.dance.r, cz + Math.sin(a) * PARTY.dance.r));
  };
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
    const legL = g.tags['gamba-s'],
      legR = g.tags['gamba-d'];
    if (seated) {
      // seduti sulla panca: le gambe in avanti, il corpo giù fino al sedile
      if (legL) legL.rotation.x = Math.PI / 2;
      if (legR) legR.rotation.x = Math.PI / 2;
      g.g.position.copy(g.pos).setY(g.pos.y - 0.16);
    } else {
      if (g.seated) {
        if (legL) legL.rotation.x = 0;
        if (legR) legR.rotation.x = 0;
      }
      g.g.position.copy(g.pos);
    }
    g.seated = seated;
    g.g.rotation.y = g.yaw;
  };
  const arms = (g: Guest, l: number, r: number, side = 0) => {
    const a = g.tags['braccio-s'],
      b = g.tags['braccio-d'];
    if (a) a.rotation.set(l, 0, -side);
    if (b) b.rotation.set(r, 0, side);
  };
  /** chi mi vede adesso (nel cono, abbastanza vicino, niente in mezzo) */
  const sees = (g: Guest, feet: THREE.Vector3) => {
    const d = g.pos.distanceTo(feet);
    if (d > SIGHT) return false;
    tmp.copy(feet).sub(g.pos).setY(0).normalize();
    const look = new THREE.Vector3(-Math.sin(g.yaw), 0, -Math.cos(g.yaw));
    if (d > 1.2 && tmp.dot(look) < Math.cos(HALF_FOV)) return false;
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
    get dancing() {
      return !!mine;
    },
    update(dt: number, me: PartyMe, thieves: THREE.Vector3[], caos: boolean): PartyEvents {
      const ev: PartyEvents = { lines: [], caught: null, hit: null, danceTo: null };
      const t = o.clock();
      if (caos && caosAt < 0) {
        caosAt = t;
        mine = null;
      }
      const dance = danceOn(t, caos);
      const onDuty = guard(t);
      // la banda: una battuta dopo l'altra, finché non scoppia la rissa
      const b = Math.floor(t / BAND_BAR);
      if (!caos && b !== bar) {
        bar = b;
        sfx.band(center.toArray() as [number, number, number], b, dance);
      }
      // la hora che parte: chi è sotto il tendone viene preso per mano
      if (dance && !wasDance && !me.gone && inArea(me.feet)) {
        const [x, z] = local(me.feet);
        mine = { a: Math.atan2(z - PARTY.dance.z, x - PARTY.dance.x), t0: t };
        ev.lines.push(
          L(
            'Ti prendono per mano: si balla la hora! Mezzo minuto e ti lasciano.',
            'They grab your hands: everyone dances the hora! Half a minute and they let go.',
          ),
        );
      }
      if (!dance && mine) {
        mine = null;
        ev.lines.push(L('La hora finisce: ti lasciano andare.', 'The hora ends: they let you go.'));
      }
      wasDance = dance;
      if (mine) {
        const a = mine.a + (t - mine.t0) * SPIN;
        ev.danceTo = at(
          PARTY.dance.x + Math.cos(a) * (PARTY.dance.r + 0.4),
          PARTY.dance.z + Math.sin(a) * (PARTY.dance.r + 0.4),
        );
      }

      // ---- la gente si muove
      const runFor = caosAt >= 0 ? t - caosAt : 0;
      for (const g of guests) {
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
            arms(g, -1.1, -1.1);
          } else arms(g, -2.6, -2.6, 0.3);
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
            arms(g, -1.4 - Math.sin(t * 9 + g.phase) * 0.6, -1.4 + Math.sin(t * 9 + g.phase) * 0.6);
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
          } else {
            const prev = g.pos.clone();
            if (g.seated || walkTo(g, g.stand, WALK, dt)) {
              if (target) g.yaw = yawTo(g.pos, target);
            }
            g.wobble.update(dt, g.pos, g.yaw, prev.distanceTo(g.pos) / Math.max(dt, 1e-3));
            arms(g, -2.4, -2.4 + Math.sin(t * 6 + g.phase) * 0.3, 0.2);
          }
          pose(g, false);
          continue;
        }
        if (g.role === 'banda') {
          // suonano: si dondolano a tempo
          const k = Math.sin((t / BAND_BAR) * Math.PI * 4 + g.phase);
          g.g.position.copy(g.pos).setY(g.pos.y + Math.abs(k) * 0.03);
          g.g.rotation.y = g.yaw + k * 0.08;
          arms(g, -0.9 + k * 0.15, -0.9 - k * 0.15);
          continue;
        }
        const duty = g.role === onDuty;
        if (dance && g.slot >= 0 && !duty) {
          // nel cerchio: si va al proprio posto, poi si gira tutti insieme tenendosi per mano
          slotPos(g.slot, t, tmp);
          const to = tmp.clone();
          const prev = g.pos.clone();
          walkTo(g, to, g.pos.distanceTo(to) > 0.4 ? WALK * 1.4 : SPIN * PARTY.dance.r * 1.6, dt);
          g.yaw = yawTo(g.pos, center) + Math.PI / 2;
          g.wobble.update(dt, g.pos, g.yaw, prev.distanceTo(g.pos) / Math.max(dt, 1e-3));
          arms(g, 0, 0, 1.1 + Math.sin(t * 8 + g.phase) * 0.1);
          pose(g, false);
          continue;
        }
        if (g.seat) {
          if (!g.seated && g.pos.distanceTo(g.seat.pos) > 0.15) {
            // finita la hora, si torna al proprio posto
            const prev = g.pos.clone();
            walkTo(g, g.seat.pos, WALK, dt);
            g.wobble.update(dt, g.pos, g.yaw, prev.distanceTo(g.pos) / Math.max(dt, 1e-3));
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
          } else g.yaw += Math.sin(t * 0.4 + g.phase) * 0.35;
          // un brindisi ogni tanto
          const toast = Math.sin(t * 0.5 + g.phase * 3) > 0.92;
          arms(g, toast ? -1.6 : -0.5, toast ? -1.6 : -0.5);
          pose(g, true);
        }
      }

      // ---- chi mi vede (5 volte al secondo)
      lookIn -= dt;
      if (!caos && !me.gone && lookIn <= 0) {
        lookIn = 0.2;
        const watchers = guests.filter((g) => !(dance && g.slot >= 0 && g.role !== onDuty));
        const seen = watchers.filter((g) => sees(g, me.feet));
        if (me.strange && seen.length) {
          ev.caught = me.feet.clone();
          ev.lines.push(
            seen.some((g) => g.role === onDuty)
              ? L('«Al ladro! Le buste!»', '«Thief! The envelopes!»')
              : seen.some((g) => g.role === 'nonna')
                ? L(
                    'La nonna lascia cadere i piatti: «Ladri!»',
                    'Granny drops the plates: «Thieves!»',
                  )
                : L('«Ehi! Al ladro! Fermatelo!»', '«Hey! Thief! Stop him!»'),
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
                  'A guest looks you up and down: «And whose relative are you?»',
                ),
              );
            } else {
              ev.caught = me.feet.clone();
              ev.lines.push(
                L(
                  '«Questo qui non lo conosce nessuno! Chiamate il padre della sposa!»',
                  '«Nobody knows this one! Call the bride’s father!»',
                ),
              );
            }
          }
        } else stare = Math.max(0, stare - 0.1);
      }
      return ev;
    },
    dispose() {
      root.removeFromParent();
      for (const c of colliders) o.phys.world.removeCollider(c, false);
    },
  };
}
