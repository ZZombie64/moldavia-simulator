import * as THREE from 'three';
import {
  L,
  OFFICE,
  OFFICE_AIM_MS,
  OFFICE_FLEE_SPEED,
  OFFICE_GUARD_RANGE,
  OFFICE_GUARDS,
  OFFICE_PHONES,
  OFFICE_SEATS,
  OFFICE_WALK_SPEED,
  freshOffice,
  inOffice,
  mulberry32,
  officeCallMs,
  officeKey,
  officeLevel,
  type OfficeAction,
  type OfficeState,
} from '@game/shared';
import { assetMesh } from '../assets';
import { guardColors, staffColors } from '../assets/catalog/navi/ufficio';
import { sfx } from '../audio/sfx';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import { createWobble } from '../characters/wobble';
import { SEATED, STANDING, placed, type ShotTarget } from '../combat/shooting';
import type { Physics } from '../world/physics';

// L'ufficio NAVI vivo (shared/src/office.ts). Di giorno: la porta a vetri aperta, gli impiegati alle scrivanie, tre
// guardie che fanno il giro (una per piano). Di notte: la porta chiusa e sbarrata, dentro nessuno.
// Dove sta ognuno lo si calcola dall'ora del server e dallo stato (allarme, mani alzate, morti), uguale per tutti:
// niente posizioni in rete. Ogni client guarda solo per sé: se una guardia lo vede, se sta puntando l'arma a un
// impiegato, se il colpo della guardia lo prende; e lo dice al server.

/** le guardie: il giro di ognuna (un piano a testa, coordinate dell'ufficio), quanto vanno svelte */
const GUARD_LOOPS: { f: number; pts: [number, number][] }[] = [
  {
    f: 0,
    pts: [
      [-1.2, -7.2],
      [-1.2, -2],
      [9, -2],
      [9, -5.6],
      [5.2, -6.6],
    ],
  },
  {
    f: 1,
    pts: [
      [-13, -3.05],
      [9.3, -3.05],
      [9.3, 3.4],
      [-13, 3.4],
      [9.3, 3.4],
      [9.3, -3.05],
    ],
  },
  {
    f: 2,
    pts: [
      [-15, 0],
      [9.3, 0],
    ],
  },
];
const GUARD_SPEED = 1.25;
/** fin dove vede una guardia: chi ha l'arma in mano, prima dell'allarme (davanti a sé); chiunque, dopo (attorno) */
const GUARD_SIGHT = 14;
const GUARD_SIGHT_ALERT = 20;
const GUARD_VIEW_COS = Math.cos((65 * Math.PI) / 180);
/** quanto deve essere dritta l'arma su un impiegato perché alzi le mani, e fin dove */
const AIM_COS = Math.cos((4 * Math.PI) / 180);
const AIM_RANGE = 14;
/** le braccia: in alto, all'orecchio col telefono, tese con la pistola */
const ARMS_UP = -2.9;
const ARM_PHONE = -2.4;
const ARM_AIM = -1.5;

type Mode = 'seat' | 'seatPhone' | 'stand' | 'walk' | 'phone' | 'hands' | 'gone';

interface Worker {
  i: number;
  seatPos: THREE.Vector3;
  seated: THREE.Group;
  seatedArmR: THREE.Group | undefined;
  standing: ReturnType<typeof assetMesh> | null;
  wobble: ReturnType<typeof createWobble> | null;
  colors: Record<string, [number, number, number]>;
  /** la strada nel mondo e le lunghezze sommate */
  path: THREE.Vector3[];
  cum: number[];
  /** dove guarda chi telefona dal muro */
  phoneYaw: number;
  pos: THREE.Vector3;
  yaw: number;
  mode: Mode;
  rag: Ragdoll | null;
}

interface Guard {
  g: number;
  mesh: ReturnType<typeof assetMesh>;
  wobble: ReturnType<typeof createWobble>;
  armR: THREE.Group | undefined;
  pts: THREE.Vector3[];
  cum: number[];
  pos: THREE.Vector3;
  yaw: number;
  rag: Ragdoll | null;
  colors: Record<string, [number, number, number]>;
}

/** io, per vedere se le guardie mi vedono e se punto l'arma a qualcuno */
export interface OfficeMe {
  id: string;
  feet: THREE.Vector3;
  eye: THREE.Vector3;
  look: THREE.Vector3;
  crouching: boolean;
  /** ho un'arma in mano */
  gun: boolean;
  /** a terra, nascosto, in macchina: non mi vede nessuno */
  out: boolean;
}

export interface OfficeDeps {
  scene: THREE.Scene;
  phys: Physics;
  isDay: boolean;
  /** il terreno sotto l'ufficio */
  y0: number;
  /** c'è un muro fra due punti */
  blocked(a: THREE.Vector3, b: THREE.Vector3): boolean;
  send(act: OfficeAction): void;
  toast(text: string): void;
  /** dove sono gli altri giocatori (per dove guarda la guardia che mira) */
  where(id: string): THREE.Vector3 | null;
}

const yawOf = (dx: number, dz: number) => Math.atan2(-dx, -dz);

function cumulative(pts: THREE.Vector3[], loop = false) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + pts[i]!.distanceTo(pts[i - 1]!));
  if (loop) cum.push(cum[cum.length - 1]! + pts[pts.length - 1]!.distanceTo(pts[0]!));
  return cum;
}
/** il punto a distanza d lungo la strada, e dove guarda chi la percorre */
function along(pts: THREE.Vector3[], cum: number[], d: number, out: THREE.Vector3) {
  const n = pts.length;
  let i = 1;
  while (i < cum.length - 1 && cum[i]! < d) i++;
  const a = pts[(i - 1) % n]!,
    b = pts[i % n]!;
  const seg = cum[i]! - cum[i - 1]!;
  const t = seg > 1e-6 ? Math.min(1, Math.max(0, (d - cum[i - 1]!) / seg)) : 1;
  out.lerpVectors(a, b, t);
  return yawOf(b.x - a.x, b.z - a.z);
}

export function createOffice(d: OfficeDeps) {
  const W = (x: number, y: number, z: number) =>
    new THREE.Vector3(OFFICE.x + x, d.y0 + y, OFFICE.z + z);
  let state: OfficeState = freshOffice();
  let clockOff: number | null = null;
  const serverNow = () => Date.now() + (clockOff ?? 0);
  const objects: THREE.Object3D[] = [];
  const add = <T extends THREE.Object3D>(o: T) => {
    d.scene.add(o);
    objects.push(o);
    return o;
  };

  // ---- la porta a vetri: aperta di giorno (le ante girate verso dentro), chiusa e sbarrata di notte ----
  const doorY = officeLevel(0);
  const door: ReturnType<Physics['box']>[] = [];
  for (const s of [-1, 1]) {
    const leaf = add(assetMesh('porta-vetri').group);
    leaf.position.copy(W(s * 0.9, doorY, -OFFICE.hz));
    leaf.rotation.y = d.isDay ? 0 : (-s * Math.PI) / 2;
  }
  if (!d.isDay) {
    const c = W(0, doorY + 1.25, -OFFICE.hz);
    door.push(d.phys.box(c.x, c.y, c.z, 0.9, 1.25, 0.06));
  }

  // ---- gli impiegati ----
  const workers: Worker[] = d.isDay
    ? OFFICE_SEATS.map((s, i): Worker => {
        const colors = staffColors(mulberry32(7000 + i)) as Worker['colors'];
        const seatPos = W(s.x, officeLevel(s.f), s.z);
        const m = assetMesh('impiegato-navi', { n: s.seat, colors, rnd: mulberry32(9000 + i) });
        m.group.position.copy(seatPos);
        m.group.rotation.y = s.yaw;
        add(m.group);
        const path = s.path.map(([x, y, z]) => W(x, y, z));
        const ph = s.phone !== undefined ? OFFICE_PHONES[s.phone]! : null;
        return {
          i,
          seatPos,
          seated: m.group,
          seatedArmR: m.tags['braccio-d'],
          standing: null,
          wobble: null,
          colors,
          path,
          cum: cumulative(path),
          // davanti al telefono a muro: guarda il muro
          phoneYaw: ph ? yawOf(ph.x - ph.stand[0], ph.z - ph.stand[1]) : s.yaw,
          pos: seatPos.clone(),
          yaw: s.yaw,
          mode: 'seat',
          rag: null,
        };
      })
    : [];
  const standUp = (w: Worker) => {
    if (w.standing) return w.standing;
    const m = assetMesh('impiegato-navi', { n: -1, colors: w.colors, rnd: mulberry32(9000 + w.i) });
    add(m.group);
    w.standing = m;
    w.wobble = createWobble(m.tags);
    return m;
  };

  // ---- le guardie ----
  const guards: Guard[] = d.isDay
    ? GUARD_LOOPS.slice(0, OFFICE_GUARDS).map((l, g): Guard => {
        const colors = guardColors(mulberry32(7500 + g)) as Guard['colors'];
        const mesh = assetMesh('guardia-navi', { colors, rnd: mulberry32(9500 + g) });
        add(mesh.group);
        const armR = mesh.tags['braccio-d'];
        if (armR) {
          // la pistola in mano, la canna lungo il braccio (come gli abitanti armati)
          const gun = assetMesh('bottino-pistolaVecchia').group;
          gun.position.set(0.04, -0.6, 0.03);
          gun.rotation.set(0, -Math.PI / 2, -Math.PI / 2);
          armR.add(gun);
        }
        const pts = l.pts.map(([x, z]) => W(x, officeLevel(l.f), z));
        return {
          g,
          mesh,
          wobble: createWobble(mesh.tags),
          armR,
          pts,
          cum: cumulative(pts, true),
          pos: pts[0]!.clone(),
          yaw: 0,
          rag: null,
          colors,
        };
      })
    : [];
  /** dove sta la guardia a un'ora del server, facendo il giro */
  const patrolAt = (gd: Guard, ms: number, out: THREE.Vector3) => {
    const len = gd.cum[gd.cum.length - 1]!;
    const dist = ((ms / 1000) * GUARD_SPEED + gd.g * 11) % len;
    return along(gd.pts, gd.cum, dist, out);
  };

  // ---- la milizia arrivata: il fuoristrada davanti alla porta, due agenti di guardia ----
  const raid = new THREE.Group();
  raid.visible = false;
  add(raid);
  if (d.isDay) {
    const car = assetMesh('fuoristrada-milizia').group;
    car.position.copy(W(-5.5, 0, -14.5));
    car.rotation.y = 0.15;
    raid.add(car);
    for (const s of [-1, 1]) {
      const cop = assetMesh('milite').group;
      cop.position.copy(W(s * 1.7, 0, -10.6));
      cop.rotation.y = s * 0.3;
      raid.add(cop);
    }
  }

  const dead = (k: string) => state.dead.includes(k);
  const tmp = new THREE.Vector3();

  /** dove sta l'impiegato i e cosa fa, all'ora del server `now` */
  function pose(w: Worker, now: number) {
    const s = OFFICE_SEATS[w.i]!;
    const st = state;
    w.pos.copy(w.seatPos);
    w.yaw = s.yaw;
    const hands = st.hands[w.i];
    if (!st.alert) return (w.mode = hands ? 'hands' : 'seat');
    const t = now - st.alert - s.delay;
    // puntato con l'arma: fermo dov'era in quel momento, mani in alto
    const frozen = hands ? Math.min(t, hands - st.alert - s.delay) : t;
    if (frozen < 0) return (w.mode = hands ? 'hands' : 'seat');
    const callDone = now >= st.alert + officeCallMs(w.i);
    const len = w.cum[w.cum.length - 1] ?? 0;
    switch (s.react) {
      case 'mani':
        return (w.mode = 'hands');
      case 'telefona': {
        if (s.phone === undefined) return (w.mode = hands || callDone ? 'hands' : 'seatPhone');
        const dist = (frozen / 1000) * OFFICE_WALK_SPEED;
        if (dist < len) {
          w.yaw = along(w.path, w.cum, dist, w.pos);
          return (w.mode = hands ? 'hands' : 'walk');
        }
        w.pos.copy(w.path[w.path.length - 1]!);
        w.yaw = w.phoneYaw;
        return (w.mode = hands || callDone ? 'hands' : 'phone');
      }
      case 'scappa': {
        const dist = (frozen / 1000) * OFFICE_FLEE_SPEED;
        if (dist >= len) return (w.mode = hands ? 'hands' : 'gone');
        w.yaw = along(w.path, w.cum, dist, w.pos);
        return (w.mode = hands ? 'hands' : 'walk');
      }
    }
  }

  function drawWorker(w: Worker, dt: number) {
    if (w.rag) {
      w.rag.update(dt);
      return;
    }
    const seated = w.mode === 'seat' || w.mode === 'seatPhone';
    w.seated.visible = seated;
    if (w.seatedArmR) w.seatedArmR.rotation.x = w.mode === 'seatPhone' ? ARM_PHONE : 0;
    if (seated || w.mode === 'gone') {
      if (w.standing) w.standing.group.visible = false;
      if (w.mode === 'gone') w.seated.visible = false;
      return;
    }
    const m = standUp(w);
    m.group.visible = true;
    m.group.position.copy(w.pos);
    m.group.rotation.y = w.yaw;
    w.wobble!.update(dt, w.pos, w.yaw);
    const up = w.mode === 'hands' ? ARMS_UP : 0;
    const armR = m.tags['braccio-d'],
      armL = m.tags['braccio-s'];
    if (armR) armR.rotation.x = w.mode === 'phone' ? ARM_PHONE : up;
    if (armL) armL.rotation.x = up;
  }

  function drawGuard(gd: Guard, now: number, dt: number) {
    if (gd.rag) {
      gd.rag.update(dt);
      return;
    }
    const aim = state.aims[gd.g];
    if (!state.alert) {
      gd.yaw = patrolAt(gd, now, gd.pos);
    } else {
      // allarme: si ferma dov'era e tira fuori la pistola; se mira qualcuno, si gira verso di lui
      const y = patrolAt(gd, state.alert, gd.pos);
      const target = aim ? d.where(aim.target) : null;
      gd.yaw = target ? yawOf(target.x - gd.pos.x, target.z - gd.pos.z) : y;
    }
    gd.mesh.group.position.copy(gd.pos);
    gd.mesh.group.rotation.y = gd.yaw;
    gd.wobble.update(dt, gd.pos, gd.yaw);
    if (gd.armR) gd.armR.rotation.x = aim ? ARM_AIM : state.alert ? -0.5 : 0;
  }

  /** a terra: al posto del modello, il ragdoll (spinta del colpo, o ferma per chi arriva dopo) */
  function drop(k: string, push: (at: THREE.Vector3) => THREE.Vector3 = () => new THREE.Vector3()) {
    const n = Number(k.slice(1));
    if (k[0] === 'w') {
      const w = workers[n];
      if (!w || w.rag) return;
      pose(w, serverNow());
      const feet = w.pos.clone();
      w.rag = createRagdoll(
        d.phys,
        d.scene,
        feet,
        w.yaw,
        { person: 'uomo', colors: w.colors },
        push(feet.clone()),
      );
      w.seated.visible = false;
      if (w.standing) w.standing.group.visible = false;
      return;
    }
    const gd = guards[n];
    if (!gd || gd.rag) return;
    const feet = gd.pos.clone();
    gd.rag = createRagdoll(
      d.phys,
      d.scene,
      feet,
      gd.yaw,
      { person: 'uomo', colors: gd.colors },
      push(feet.clone()),
    );
    gd.mesh.group.visible = false;
  }

  // ---- cosa vedo io: le guardie mi vedono, punto l'arma, il colpo della guardia mi prende ----
  const seenAt = new Map<number, number>();
  const aimed = new Set<number>();
  const firedFor = new Map<number, number>();
  let aimCheck = 0;
  /** per le scritte una volta sola */
  let saidAlert = false,
    saidCall = false,
    saidRaid = false,
    sirenAt = 0;
  const eyeOf = (gd: Guard) => gd.pos.clone().setY(gd.pos.y + 1.55);

  function watch(me: OfficeMe, now: number, dt: number) {
    if (me.out || !inOffice(me.feet.toArray())) return;
    const head = me.feet.clone().setY(me.feet.y + (me.crouching ? 1.0 : 1.5));
    for (const gd of guards) {
      if (gd.rag || dead(officeKey('g', gd.g))) continue;
      const eye = eyeOf(gd);
      tmp.copy(head).sub(eye);
      const dist = tmp.length();
      // la guardia che mi ha preso di mira: finita la mira, guardo se il colpo mi prende
      const aim = state.aims[gd.g];
      if (aim?.target === me.id && now >= aim.at + OFFICE_AIM_MS && firedFor.get(gd.g) !== aim.at) {
        firedFor.set(gd.g, aim.at);
        const chest = me.feet.clone().setY(me.feet.y + (me.crouching ? 0.7 : 1.2));
        const clear = dist < OFFICE_GUARD_RANGE && !d.blocked(eye, chest);
        // da vicino non sbaglia, da lontano una volta su tre
        const p = Math.min(0.9, Math.max(0.35, 1.1 - dist / 20));
        d.send({ a: 'gshot', g: gd.g, hit: clear && Math.random() < p });
      }
      if (!me.gun && !state.alert) continue;
      if (dist > (state.alert ? GUARD_SIGHT_ALERT : GUARD_SIGHT)) continue;
      if (!state.alert) {
        const fx = -Math.sin(gd.yaw),
          fz = -Math.cos(gd.yaw);
        const flat = Math.hypot(tmp.x, tmp.z);
        if ((tmp.x * fx + tmp.z * fz) / Math.max(flat, 1e-3) < GUARD_VIEW_COS) continue;
      }
      if ((seenAt.get(gd.g) ?? 0) > now || state.aims[gd.g]) continue;
      if (d.blocked(eye, head)) continue;
      seenAt.set(gd.g, now + 600);
      d.send({ a: 'seen', g: gd.g, gun: me.gun });
    }
    // l'arma puntata su un impiegato: alza le mani
    if (!me.gun || (aimCheck -= dt) > 0) return;
    aimCheck = 0.3;
    // quello più in linea con la canna (lungo una fila non alzano le mani tutti insieme)
    let best: Worker | null = null,
      bestCos = AIM_COS;
    for (const w of workers) {
      if (w.rag || aimed.has(w.i) || state.hands[w.i] || w.mode === 'gone') continue;
      if (dead(officeKey('w', w.i))) continue;
      const seated = w.mode === 'seat' || w.mode === 'seatPhone';
      const chest = w.pos.clone().setY(w.pos.y + (seated ? 1.0 : 1.25));
      tmp.copy(chest).sub(me.eye);
      const dist = tmp.length();
      const cos = dist > AIM_RANGE ? -1 : tmp.divideScalar(dist).dot(me.look);
      if (cos < bestCos || d.blocked(me.eye, chest)) continue;
      best = w;
      bestCos = cos;
    }
    if (best) {
      aimed.add(best.i);
      d.send({ a: 'aim', w: best.i });
    }
  }

  /** le scritte e la sirena: quando scatta l'allarme, quando qualcuno ha chiamato, quando arriva la milizia */
  function narrate(me: OfficeMe, now: number) {
    const near = me.feet.distanceTo(W(0, 0, 0)) < 45;
    if (state.alert && !saidAlert) {
      saidAlert = true;
      if (near)
        d.toast(
          L(
            "Allarme all'ufficio NAVI! Urla, sedie che cadono: c'è chi scappa e chi corre al telefono.",
            'Alarm at the NAVI office! Screams, chairs falling: some run, some go for the phone.',
          ),
        );
    }
    if (state.police && !saidCall) {
      saidCall = true;
      d.toast(
        L(
          `Un impiegato ha chiamato la milizia: arriva fra ${Math.max(0, Math.round((state.police - now) / 1000))} secondi. Fuori di lì!`,
          `An employee called the police: they’ll be here in ${Math.max(0, Math.round((state.police - now) / 1000))} seconds. Get out!`,
        ),
      );
    }
    if (state.police && !state.raided && now > state.police - 8000 && now - sirenAt > 2500) {
      sirenAt = now;
      sfx.siren(W(0, 1, -40).toArray() as [number, number, number]);
    }
    if (state.raided && !saidRaid) {
      saidRaid = true;
      if (near)
        d.toast(
          L(
            "La milizia è all'ufficio NAVI: chi è dentro è preso. Fino a stasera lì non si entra.",
            'The police are at the NAVI office: anyone inside gets caught. No going in there until tonight.',
          ),
        );
    }
  }

  return {
    /** l'ora del server (dalla fotografia della stanza) */
    setClock(now: number) {
      const off = now - Date.now();
      if (clockOff === null || Math.abs(off - clockOff) > 400) clockOff = off;
    },
    /** lo stato dal server: chi è a terra va giù anche qui */
    apply(s: OfficeState | undefined) {
      if (!d.isDay || !s) return;
      state = s;
      for (const k of s.dead) drop(k);
    },
    update(dt: number, me: OfficeMe) {
      if (!d.isDay) return;
      const now = serverNow();
      for (const w of workers) {
        if (!w.rag) pose(w, now);
        drawWorker(w, dt);
      }
      for (const gd of guards) drawGuard(gd, now, dt);
      raid.visible = state.raided;
      watch(me, now, dt);
      narrate(me, now);
    },
    /** chi si può colpire: impiegati seduti o in piedi, guardie */
    targets(): ShotTarget[] {
      const out: ShotTarget[] = [];
      for (const w of workers) {
        const k = officeKey('w', w.i);
        if (w.rag || dead(k) || w.mode === 'gone') continue;
        const seated = w.mode === 'seat' || w.mode === 'seatPhone';
        out.push({
          hit: { who: 'office', k },
          parts: seated
            ? placed(SEATED, w.pos.clone().setY(w.pos.y + OFFICE_SEATS[w.i]!.seat - 0.08), w.yaw)
            : placed(STANDING, w.pos, w.yaw),
        });
      }
      for (const gd of guards) {
        const k = officeKey('g', gd.g);
        if (gd.rag || dead(k)) continue;
        out.push({ hit: { who: 'office', k }, parts: placed(STANDING, gd.pos, gd.yaw) });
      }
      return out;
    },
    /** colpito: va giù con la spinta del colpo */
    drop,
    /** la bocca della pistola della guardia g (per il lampo e il botto) */
    muzzle(g: number) {
      const gd = guards[g];
      if (!gd || gd.rag) return null;
      const f = new THREE.Vector3(-Math.sin(gd.yaw), 0, -Math.cos(gd.yaw));
      return eyeOf(gd)
        .addScaledVector(f, 0.6)
        .setY(gd.pos.y + 1.35);
    },
    dispose() {
      for (const o of objects) o.removeFromParent();
      for (const w of workers) w.rag?.dispose();
      for (const gd of guards) gd.rag?.dispose();
      for (const c of door) d.phys.world.removeCollider(c, false);
    },
  };
}
