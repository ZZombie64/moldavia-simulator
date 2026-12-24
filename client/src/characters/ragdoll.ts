import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { hashSeed } from '@game/shared';
import { assetMesh } from '../assets';
import type { RGB } from '../render/clay';
import type { Physics } from '../world/physics';
import { pupazzoMesh } from '../assets/pupazzo';
import type { PuppetLook } from './puppet';
import { KID_SCALE, LIMP_PIVOTS, PERSON_LIMP } from '../assets/gente';
import { DOG_PIVOTS } from '../assets/catalog/persone/persone';
import { BABY_PIVOTS } from '../assets/catalog/casa/arredi';

/** una persona: lo stesso asset, la variante e il caso con cui era stato fatto il suo modello in piedi */
export interface PersonLook {
  /** l'asset (padre-villetta, portinaia…); se manca è una `persona` del quartiere */
  id?: string;
  /** la variante dell'asset ('' se non ne ha) */
  person: string;
  rnd?: () => number;
  /** colori degli slot della persona (invitati, impiegati e guardie dell'ufficio NAVI): se no i suoi */
  colors?: Record<string, RGB>;
  /** più grosso del solito (il tank della banca) */
  scale?: number;
}

// Ragdoll di plastilina: busto, testa, mani e piedi sono corpi rigidi di Rapier uniti da giunti
// sferici. Solo estetica: ognuno simula i suoi, ma tutti partono dalla stessa posa con la stessa
// spinta e lo stesso giro (ricavato dalla spinta), così la caduta si somiglia su ogni schermo.

/**
 * urtano il mondo, il personaggio (0x0008), la roba trascinata (0x0004) e anche i pezzi dei corpi (0x0002): un
 * braccio non passa più attraverso l'altro o la gamba. Due pezzi uniti dallo stesso giunto (il busto e un braccio)
 * invece no, se no tremano e saltano: `setContactsEnabled(false)` sul giunto.
 */
const GROUPS = (0x0002 << 16) | 0x000f;
/** in braccio al Forte: non urta chi lo porta */
/** né chi gioca né la roba trascinata */
const GHOST = (0x0002 << 16) | 0x0003;
const HELD = (0x0002 << 16) | 0x0005;

type P3 = [number, number, number];
interface PartSpec {
  tag: string;
  shape: RAPIER.ColliderDesc;
  density: number;
  /** capsula per i colpi, nel sistema del pezzo: da, a, raggio */
  hit: [P3, P3, number];
  /** giunto col busto: punto sul busto, punto sul pezzo */
  joint?: [P3, P3];
  /**
   * quanto si piega il giunto, in radianti per parte, attorno agli assi x, y, z del pezzo (y è lungo il
   * corpo: la rotazione su sé stesso). Così collo, spalle e anche non fanno il giro completo
   */
  bend?: P3;
}

/** il corpo di una persona; k: la taglia (i bambini sono più piccoli: KID_SCALE) */
const personSpecs = (k: number): PartSpec[] => {
  const v = (p: P3): P3 => [p[0] * k, p[1] * k, p[2] * k];
  return [
    {
      tag: 'busto',
      shape: RAPIER.ColliderDesc.capsule(0.2 * k, 0.27 * k),
      density: 1,
      hit: [v([0, -0.2, 0]), v([0, 0.22, 0]), 0.26 * k],
    },
    {
      tag: 'testa',
      shape: RAPIER.ColliderDesc.ball(0.26 * k),
      density: 0.8,
      hit: [v([0, 0, 0]), v([0, 0.06, 0]), 0.22 * k],
      joint: [v([0, 0.32, 0]), v([0, -0.23, 0])],
      bend: [0.8, 1.2, 0.5],
    },
    ...[-1, 1].map((s): PartSpec => ({
      tag: s < 0 ? 'braccio-s' : 'braccio-d',
      shape: RAPIER.ColliderDesc.capsule(0.17 * k, 0.08 * k),
      density: 0.6,
      hit: [v([0, -0.2, 0]), v([0, 0.2, 0]), 0.09 * k],
      joint: [v([s * 0.31, 0.21, 0.02]), v([-s * 0.05, 0.25, 0])],
      bend: [2.6, 0.8, 1.6],
    })),
    ...[-1, 1].map((s): PartSpec => ({
      tag: s < 0 ? 'gamba-s' : 'gamba-d',
      shape: RAPIER.ColliderDesc.capsule(0.22 * k, 0.1 * k),
      density: 0.8,
      hit: [v([0, -0.25, 0]), v([0, 0.25, 0]), 0.11 * k],
      joint: [v([s * 0.13, -0.28, 0]), v([0, 0.28, 0])],
      bend: [1.3, 0.5, 0.6],
    })),
  ];
};
const PERSON = personSpecs(1);
const KID = personSpecs(KID_SCALE);
const FLAT = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
const DOG: PartSpec[] = [
  // il busto del cane è lungo: la capsula sta coricata
  {
    tag: 'busto',
    shape: RAPIER.ColliderDesc.capsule(0.17, 0.15).setRotation(FLAT),
    density: 1,
    hit: [[0, 0, -0.18], [0, 0, 0.2], 0.17],
  },
  {
    tag: 'testa',
    shape: RAPIER.ColliderDesc.ball(0.14),
    density: 0.7,
    hit: [[0, 0, 0], [0, -0.03, -0.14], 0.13],
    joint: [
      [0, 0.1, -0.26],
      [0, -0.08, 0.1],
    ],
    bend: [0.7, 0.9, 0.4],
  },
  ...(['zampa-as', 'zampa-ad', 'zampa-ps', 'zampa-pd'] as const).map((tag, i): PartSpec => ({
    tag,
    shape: RAPIER.ColliderDesc.capsule(0.1, 0.05),
    density: 0.7,
    hit: [[0, -0.12, 0], [0, 0.12, 0], 0.06],
    joint: [
      [(i % 2 ? 1 : -1) * 0.09, -0.1, i < 2 ? -0.2 : 0.2],
      [0, 0.15, 0],
    ],
    bend: [1.0, 0.3, 0.4],
  })),
];

/** un bambino della culla (items/cribs.ts): solo corpo e testa, come nella culla */
const BABY: PartSpec[] = [
  {
    tag: 'busto',
    shape: RAPIER.ColliderDesc.capsule(0.03, 0.07),
    density: 1,
    hit: [[0, -0.05, 0], [0, 0.05, 0], 0.07],
  },
  {
    tag: 'testa',
    shape: RAPIER.ColliderDesc.ball(0.065),
    density: 0.8,
    hit: [[0, 0, 0], [0, 0.01, 0], 0.065],
    joint: [
      [0, 0.08, 0],
      [0, -0.07, 0],
    ],
    bend: [0.7, 0.7, 0.7],
  },
];
/** un bambino della culla: com'è fatto (BABY_LOOKS in arredi.ts) */
export interface BabyLook {
  baby: number;
}

/** un cane: il caso con cui era stato fatto (per il colore del pelo) */
export interface DogLook {
  dog: true;
  rnd?: () => number;
}

/**
 * I limiti di un giunto sferico, asse per asse. Rapier li sa fare, ma la classe JS del giunto sferico non li
 * espone: si passa dall'insieme dei giunti, come fanno le sue classi per i giunti a un asse. Tutti i pezzi
 * partono con la stessa rotazione, quindi lo zero è la posa da steso.
 */
function bendLimits(j: RAPIER.ImpulseJoint, [x, y, z]: P3) {
  const raw = (
    j as unknown as {
      rawSet: { jointSetLimits(h: number, axis: number, min: number, max: number): void };
    }
  ).rawSet;
  raw.jointSetLimits(j.handle, RAPIER.JointAxis.AngX, -x, x);
  raw.jointSetLimits(j.handle, RAPIER.JointAxis.AngY, -y, y);
  raw.jointSetLimits(j.handle, RAPIER.JointAxis.AngZ, -z, z);
}

export function createRagdoll(
  phys: Physics,
  scene: THREE.Scene,
  feet: THREE.Vector3,
  yaw: number,
  /** colore della tuta (agenti), aspetto completo del pupazzo (giocatori, coi vestiti), persona, o cane */
  suit: RGB | PuppetLook | PersonLook | DogLook | BabyLook,
  impulse: THREE.Vector3,
  /** era sdraiato (a letto, sul divano): parte così invece che in piedi; `feet` è dove stanno i piedi */
  lie?: THREE.Quaternion,
  /** ci si passa attraverso (i caduti del colpo in banca): urta solo il mondo e gli altri corpi */
  ghost = false,
) {
  const base = ghost ? GHOST : GROUPS;
  const { world } = phys;
  const parts: {
    body: RAPIER.RigidBody;
    collider: RAPIER.Collider;
    mesh: THREE.Object3D;
    hit: PartSpec['hit'];
  }[] = [];
  const joints: RAPIER.ImpulseJoint[] = [];
  const isDog = 'dog' in suit;
  const loose = isDog ? 0.25 : 0.4;
  // il modello della libreria a pezzi staccati: ogni pezzo ha il perno al centro del suo corpo rigido
  const isBaby = 'baby' in suit;
  const doll = (
    isBaby
      ? assetMesh('neonato', { n: suit.baby })
      : isDog
        ? assetMesh('cane', { rnd: suit.rnd, n: PERSON_LIMP })
        : 'person' in suit
          ? assetMesh(suit.id ?? 'persona', {
              variant: suit.person || undefined,
              rnd: suit.rnd,
              n: PERSON_LIMP,
              colors: suit.colors,
            })
          : pupazzoMesh({
              variant: 'svenuto',
              ...(Array.isArray(suit) ? { colors: { tuta: suit } } : (suit as PuppetLook)),
            })
  ).tags;
  const kid = 'person' in suit && suit.person === 'bimbo';
  const big = ('person' in suit && suit.scale) || 1;
  const size = kid ? KID_SCALE : big;
  const specs = isBaby ? BABY : isDog ? DOG : kid ? KID : big > 1 ? personSpecs(big) : PERSON;
  const pivots = isBaby ? BABY_PIVOTS : isDog ? DOG_PIVOTS : LIMP_PIVOTS;
  const rot = lie ?? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

  for (const s of specs) {
    const mesh = doll[s.tag]!;
    mesh.removeFromParent();
    mesh.position.set(0, 0, 0);
    if (big > 1) mesh.scale.setScalar(big);
    const at = new THREE.Vector3(...pivots[s.tag]!)
      .multiplyScalar(size)
      .applyQuaternion(rot)
      .add(feet);
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(at.x, at.y, at.z)
        .setRotation({ x: rot.x, y: rot.y, z: rot.z, w: rot.w })
        .setLinearDamping(loose)
        .setAngularDamping(1.5)
        // a canne mozze si parte forte: senza, attraverserebbe i muri
        .setCcdEnabled(true),
    );
    const collider = world.createCollider(
      s.shape.setCollisionGroups(base).setDensity(s.density).setFriction(0.9),
      body,
    );
    scene.add(mesh);
    parts.push({ body, collider, mesh, hit: s.hit });
    if (s.joint) {
      const [[ax, ay, az], [bx, by, bz]] = s.joint;
      const j = world.createImpulseJoint(
        RAPIER.JointData.spherical({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz }),
        parts[0]!.body,
        body,
        true,
      );
      j.setContactsEnabled(false);
      if (s.bend) bendLimits(j, s.bend);
      joints.push(j);
    }
  }
  const torso = parts[0]!.body;
  const head = parts[1]!;

  // la spinta (arresto, macchina, colpo), più un giro su sé stesso
  // (è una velocità, non un impulso: i pezzi pesano pochi etti)
  let h = hashSeed(
    Math.round(impulse.x * 10),
    `${Math.round(impulse.z * 10)}|${Math.round(yaw * 10)}`,
  );
  const spin = () =>
    ((h = Math.imul(h ^ (h >>> 13), 1597334677) >>> 0) / 4294967296 - 0.5) * (isDog ? 14 : 6);
  const push = (v: THREE.Vector3) => {
    for (const p of parts) p.body.setLinvel({ x: v.x, y: v.y, z: v.z }, true);
    head.body.setLinvel({ x: v.x * 1.15, y: v.y * 0.9, z: v.z * 1.15 }, true);
    torso.setAngvel({ x: spin(), y: spin() * 0.5, z: spin() }, true);
  };
  push(impulse);

  let held = false;
  /** appena lanciato: per un attimo attraversa ancora chi l'ha lanciato */
  let letGo = 0;
  let speed = 0;
  let thud = 0;
  const groups = (g: number) => {
    for (const p of parts) p.collider.setCollisionGroups(g);
  };
  const at = (b: RAPIER.RigidBody) => {
    const t = b.translation();
    return new THREE.Vector3(t.x, t.y, t.z);
  };
  const moveTo = (to: THREE.Vector3) => {
    const t = torso.translation();
    const dx = to.x - t.x,
      dy = to.y - t.y,
      dz = to.z - t.z;
    for (const p of parts) {
      const q = p.body.translation();
      p.body.setTranslation({ x: q.x + dx, y: q.y + dy, z: q.z + dz }, true);
    }
  };
  const still = { x: 0, y: 0, z: 0 };
  /** quasi fermo: lo si frena del tutto, se no scivola per minuti e ognuno lo vede in un posto diverso */
  let quiet = 0;
  let tips = 5;
  const calm = (on: boolean) => {
    if (!on) quiet = 0;
    for (const p of parts) {
      p.body.setLinearDamping(on ? 9 : loose);
      p.body.setAngularDamping(on ? 9 : 1.5);
    }
  };

  return {
    head: head.mesh,
    isDog,
    /** dove sta il busto (per rialzarsi lì) */
    get torso() {
      return at(torso);
    },
    get velocity() {
      const v = torso.linvel();
      return new THREE.Vector3(v.x, v.y, v.z);
    },
    /** botta presa dall'ultima volta che si è letto (m/s persi di colpo) */
    takeThud() {
      const t = thud;
      thud = 0;
      return t;
    },
    /** capsule per i colpi, dove sono adesso i pezzi */
    capsules: () =>
      parts.map((p) => {
        const r = p.body.rotation();
        const q = new THREE.Quaternion(r.x, r.y, r.z, r.w);
        const o = at(p.body);
        return {
          a: new THREE.Vector3(...p.hit[0]).applyQuaternion(q).add(o),
          b: new THREE.Vector3(...p.hit[1]).applyQuaternion(q).add(o),
          r: p.hit[2],
        };
      }),
    /** rimesso dove si è fermato davvero (lo dice chi l'ha steso), senza più velocità */
    settle(to: THREE.Vector3) {
      moveTo(to);
      for (const p of parts) {
        p.body.setLinvel(still, true);
        p.body.setAngvel(still, true);
      }
      quiet = 1;
      calm(true);
    },
    /** sollevato: il busto va verso `to`, il resto penzola. Da chiamare prima del passo di fisica */
    pull(to: THREE.Vector3, dt: number) {
      if (!held) {
        held = true;
        groups(HELD);
        calm(false);
      }
      letGo = 0;
      const d = to.clone().sub(at(torso));
      // incastrato dietro una porta, o arrivato adesso: si fa prima a rimetterlo a posto
      if (d.length() > 2.5) {
        moveTo(to);
        for (const p of parts) p.body.setLinvel(still, true);
        return;
      }
      d.multiplyScalar(Math.min(14, 0.5 / Math.max(dt, 1 / 120))).clampLength(0, 16);
      torso.setLinvel({ x: d.x, y: d.y, z: d.z }, true);
      const w = torso.angvel();
      torso.setAngvel({ x: w.x * 0.8, y: w.y * 0.8, z: w.z * 0.8 }, true);
    },
    /** lanciato (o mollato, con poca velocità) da qui */
    fling(from: THREE.Vector3, vel: THREE.Vector3) {
      held = false;
      letGo = 0.35;
      calm(false);
      tips = 5;
      if (from.distanceTo(at(torso)) > 0.4) moveTo(from);
      push(vel);
      speed = vel.length();
    },
    update(dt = 1 / 60) {
      if (letGo > 0 && (letGo -= dt) <= 0) groups(base);
      if (torso.isSleeping()) return;
      const v = torso.linvel();
      const s = Math.hypot(v.x, v.y, v.z);
      if (!held) thud = Math.max(thud, speed - s);
      speed = s;
      if (!held && quiet < 0.3) {
        quiet = s < 0.5 ? quiet + dt : 0;
        // rimasto seduto in bilico: una spintarella, se no si ferma così e crolla un minuto dopo
        const q = torso.rotation();
        if (quiet > 0.15 && !isDog && tips > 0 && 1 - 2 * (q.x * q.x + q.z * q.z) > 0.5) {
          tips--;
          quiet = 0;
          const w = new THREE.Vector3(tips % 2 ? 3.5 : -3.5, 0, 0).applyQuaternion(
            new THREE.Quaternion(q.x, q.y, q.z, q.w),
          );
          torso.setAngvel({ x: w.x, y: 0, z: w.z }, true);
        }
        if (quiet >= 0.3) calm(true);
      } else if (!held && s > 0.8) calm(false); // urtato, o gli è mancato il pavimento
      for (const p of parts) {
        const t = p.body.translation();
        const r = p.body.rotation();
        p.mesh.position.set(t.x, t.y, t.z);
        p.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      }
    },
    dispose() {
      for (const j of joints) world.removeImpulseJoint(j, true);
      for (const p of parts) {
        world.removeRigidBody(p.body);
        scene.remove(p.mesh);
      }
      joints.length = parts.length = 0;
    },
  };
}

export type Ragdoll = ReturnType<typeof createRagdoll>;
