import * as THREE from 'three';
import { GETAWAY_SKY, SEDAN } from '../assets/catalog/veicoli/berlina';
import { VAN_BODY } from '../assets/catalog/veicoli/furgone';
import { HAND } from '../assets/gente';
import { toForearm } from './snack';

// Come si siede chi sta su un mezzo: ogni posto ha la sua posa (POSES), con la grandezza, la schiena, dove tengono le
// mani (volante, manubrio) e dove poggiano i piedi. Gomiti e ginocchia si piegano da soli per arrivarci. Tutto nel
// sistema del mezzo: davanti +x, origine a terra, z a destra.

type P3 = [number, number, number];
interface Pose {
  /** fin dove si sporge col busto per arrivare con le mani (rad) */
  bow?: number;
  /** grandezza: 1 = come quando cammina */
  size: number;
  /** quant'è alto il cielo: chi non ci sta, cappello compreso, si rimpicciolisce */
  sky?: number;
  /** le anche, un palmo sopra il cuscino */
  hip: P3;
  /** schiena all'indietro (rad); negativo: piegato in avanti */
  lean: number;
  /** le mani, sinistra e destra; niente = sulle ginocchia */
  hands?: [P3, P3];
  /** le caviglie, sinistra e destra */
  feet: [P3, P3];
  /** punte dei piedi in su (rad) */
  toe?: number;
}
export type SeatKind =
  | 'berlina'
  | 'fuga'
  | 'motorino'
  | 'moto'
  | 'carrozzino'
  | 'van'
  | 'furgone'
  | 'barca'
  | 'bici'
  | 'divano'
  | 'poltrona';

/** la stessa cosa a sinistra e a destra di z */
const pair = (x: number, y: number, z: number, half: number): [P3, P3] => [
  [x, y, z - half],
  [x, y, z + half],
];
/** in auto si sta un po' stravaccati: il tetto è basso e hanno la testa grossa */
const car = (sky: number, skyBack: number): Pose[] => {
  const front = (z: number, wheel: boolean): Pose => ({
    size: 0.78,
    sky,
    hip: [wheel ? -0.02 : -0.08, 0.52, z],
    lean: wheel ? 0.22 : 0.3,
    // sul volante, un po' sotto le nove e un quarto
    hands: wheel ? pair(0.375, 0.88, z, 0.175) : undefined,
    feet: pair(0.38, 0.32, z, 0.1),
    toe: 0.3,
  });
  const back = (z: number): Pose => ({
    size: 0.78,
    sky: skyBack,
    hip: [-0.77, 0.52, z],
    lean: 0.18,
    feet: pair(-0.43, 0.32, z, 0.09),
  });
  return [front(-0.37, true), front(0.37, false), back(-0.31), back(0.31)];
};
/** nel furgone, al volante o accanto (chi sta accanto lo si sposta dall'altra parte: vehicles/sidecar.ts) */
const van = (wheel: boolean): Pose => ({
  size: 1,
  sky: 1.92,
  hip: [0.76, 1.07, -0.47],
  lean: 0.15,
  // il volante è quasi piatto: alle dieci e dieci, se no da dentro le mani non si vedono
  hands: wheel ? pair(1.18, 1.3, -0.47, 0.16) : undefined,
  feet: pair(1.22, 0.7, -0.47, 0.1),
  toe: 0.3,
});
/** nel furgone aggiustato della banda si sta dritti: due davanti e tre sulla panca, coi posti di VAN_BODY.seats */
const gangVan = (): Pose[] =>
  VAN_BODY.seats.map(([x, y, z], i) => {
    const front = i < 2;
    return {
      size: front ? 0.95 : 0.84,
      sky: VAN_BODY.skyY - 0.01,
      hip: [x + (front ? 0.02 : -0.03), y + 0.06, z * (front ? 1 : 0.96)],
      lean: i ? 0.16 : 0.12,
      hands: i ? undefined : pair(VAN_BODY.steering.x - 0.03, VAN_BODY.steering.y - 0.01, z, 0.2),
      // quello in mezzo tiene i piedi indietro: davanti ha il freno a mano
      feet: pair(x + [0.6, 0.5, 0.42, 0.42, 0.34][i]!, VAN_BODY.floor + 0.12, z, 0.1),
      toe: i ? 0 : 0.3,
    };
  });
const POSES: Record<SeatKind, Pose[]> = {
  berlina: car(SEDAN.roof - 0.05, SEDAN.roof - 0.05),
  fuga: car(GETAWAY_SKY + 0.02, GETAWAY_SKY),
  motorino: [
    {
      size: 1,
      hip: [-0.24, 0.88, 0],
      lean: -0.1,
      hands: pair(0.36, 1.05, 0, 0.29),
      feet: pair(0.12, 0.42, 0, 0.1),
    },
    // visto da chi guida: più indietro, se no la giacca copre manubrio e mani
    {
      size: 1,
      hip: [-0.36, 0.82, 0],
      bow: 0.08,
      lean: -0.1,
      hands: pair(0.36, 1.05, 0, 0.29),
      feet: pair(0.12, 0.42, 0, 0.1),
    },
  ],
  moto: [
    {
      size: 1,
      hip: [-0.22, 1, 0],
      lean: -0.05,
      hands: pair(0.26, 1.1, 0, 0.42),
      feet: pair(0.02, 0.5, 0, 0.2),
    },
    {
      size: 1,
      hip: [-0.34, 0.94, 0],
      bow: 0.08,
      lean: -0.05,
      hands: pair(0.26, 1.1, 0, 0.42),
      feet: pair(0.02, 0.5, 0, 0.2),
    },
  ],
  // nel sidecar: basso, le gambe distese nel muso, le mani sul bordo davanti
  carrozzino: [
    {
      size: 0.92,
      hip: [-0.33, 0.56, 0.75],
      lean: 0.1,
      hands: pair(0.16, 0.86, 0.75, 0.17),
      feet: pair(0.42, 0.44, 0.75, 0.09),
    },
  ],
  van: [van(true), van(false)],
  furgone: gangVan(),
  // la barca di lamiera del porto: chi guida a poppa, la mano sinistra sulla barra del fuoribordo; gli altri sulle panche
  barca: [
    {
      size: 0.95,
      hip: [-1.9, 0.52, 0.4],
      lean: 0.05,
      hands: [
        [-2.2, 0.72, 0.08],
        [-1.55, 0.66, 0.52],
      ],
      feet: pair(-1.35, 0.02, 0.4, 0.12),
    },
    ...(
      [
        [0.4, 0.42],
        [0.4, -0.42],
        [-1.9, -0.42],
      ] as const
    ).map(([x, z]) => ({
      size: 0.95,
      hip: [x, 0.52, z] as P3,
      lean: 0.02,
      feet: pair(x + 0.5, 0.02, z, 0.11),
    })),
  ],
  // sulla bicicletta, chi va e viene dalla fabbrica di Navi (npc/commute.ts)
  bici: [
    {
      size: 1,
      hip: [-0.22, 0.98, 0],
      lean: -0.18,
      hands: pair(0.4, 1.02, 0, 0.24),
      feet: pair(0.02, 0.3, 0, 0.11),
    },
  ],
  // sul divano sfondato e in poltrona, nel garage: stravaccati davanti alla tv
  divano: [-0.5, 0.5].map((z) => ({
    size: 1,
    hip: [0.02, 0.52, z],
    lean: 0.2,
    feet: pair(0.62, 0.16, z, 0.13),
  })),
  poltrona: [{ size: 1, hip: [0.02, 0.56, 0], lean: 0.16, feet: pair(0.56, 0.14, 0, 0.12) }],
};

interface Rig {
  group: THREE.Group;
  tags: Record<string, THREE.Object3D>;
  /** la bocca, nel sistema della testa */
  mouth?: THREE.Vector3;
}
/** le anche e il collo del pupazzo in piedi */
const HIP = 0.68;
const NECK = 1.24;
const X = new THREE.Vector3(1, 0, 0);
const NO_MOUTH = new THREE.Vector3(0, 0.1, -0.2);
/** di quanto si china (rad) per ogni metro che manca alla mano */
const BOW = 2.6;
const v3 = (p: P3) => new THREE.Vector3(...p);

/** la rotazione che porta l'asse `from` di un arto lungo `to`, col ginocchio (o il gomito) che gira attorno a `hinge` */
function aim(from: THREE.Vector3, to: THREE.Vector3, hinge: THREE.Vector3) {
  const basis = (dir: THREE.Vector3, side: THREE.Vector3) => {
    const y = dir.clone().normalize();
    const x = side.clone().addScaledVector(y, -side.dot(y)).normalize();
    return new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y));
  };
  return new THREE.Quaternion().setFromRotationMatrix(
    basis(to, hinge).multiply(basis(from, X).transpose()),
  );
}

/**
 * Piega un arto di due pezzi perché la punta arrivi a `goal` (o ci si allunghi verso, se è lontano). `out`: da che parte
 * va la piega. Torna come è girato il secondo pezzo.
 */
function reach(
  upper: THREE.Object3D,
  lower: THREE.Object3D,
  tip: THREE.Vector3,
  goal: THREE.Vector3,
  out: THREE.Vector3,
  knee: boolean,
) {
  const [a, b] = [lower.position.length(), tip.length()];
  const to = goal.clone().sub(upper.position);
  const d = THREE.MathUtils.clamp(to.length(), Math.abs(a - b) + 0.01, (a + b) * 0.995);
  to.normalize();
  const bend = out.clone().addScaledVector(to, -out.dot(to)).normalize();
  const along = (a * a - b * b + d * d) / (2 * d);
  const mid = to
    .clone()
    .multiplyScalar(along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
  const hinge = bend.clone().cross(to);
  if (knee) hinge.negate();
  upper.quaternion.copy(aim(lower.position, mid, hinge));
  const turn = aim(tip, to.multiplyScalar(d).sub(mid), hinge);
  lower.quaternion.copy(upper.quaternion).invert().multiply(turn);
  return turn;
}

/** quant'è alto in piedi con quello che ha addosso: i pezzi che non porta sono nella pelle ma non contano */
function tall(group: THREE.Object3D) {
  let top = 0;
  const box = new THREE.Box3();
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) {
      const { index, attributes } = o.geometry as THREE.BufferGeometry;
      for (let i = 0; i < index!.count; i++)
        top = Math.max(top, attributes.position!.getY(index!.getX(i)));
    } else if (o instanceof THREE.Mesh) {
      o.geometry.computeBoundingBox();
      top = Math.max(top, box.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld).max.y);
    }
  });
  return top;
}

/** chi è seduto, per muovergli mani e piedi (characters/driverHands.ts). Punti nel sistema del mezzo */
export interface Seated {
  /** dove stanno le mani a riposo, sinistra e destra */
  rest: [THREE.Vector3, THREE.Vector3];
  /** porta le mani lì: i gomiti si piegano da soli, e se una non ci arriva si sporge in avanti col busto */
  hands(left: THREE.Vector3, right: THREE.Vector3): void;
  /** appena davanti alla bocca, nel mondo; `own`: vista da sé, più giù, se no la mano copre gli occhi */
  mouth(own?: boolean): THREE.Vector3;
  /** mette qualcosa in mano */
  give(side: 0 | 1, fist: THREE.Object3D): void;
  /** la punta del piede in su o in giù (rad) */
  foot(side: 0 | 1, up: number): void;
}

/** Mette seduto un pupazzo (makePuppetRig) al posto `i` di un mezzo: poi lo si attacca al mezzo e basta. */
export function sitOn({ group, tags, mouth }: Rig, kind: SeatKind, i = 0): Seated {
  const pose = POSES[kind][i]!;
  const { lean, hip, sky } = pose;
  const room = sky ? (sky - hip[1]) / ((NECK - HIP) * Math.cos(lean) + tall(group) - NECK) : 9;
  const size = Math.min(pose.size, room);
  // il pupazzo guarda verso −z, il mezzo verso +x
  group.quaternion
    .setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2)
    .multiply(new THREE.Quaternion().setFromAxisAngle(X, lean));
  group.scale.setScalar(size);
  group.position
    .set(0, -HIP * size, 0)
    .applyQuaternion(group.quaternion)
    .add(v3(hip));
  group.updateMatrix();
  const inside = group.matrix.clone().invert();
  const upright = new THREE.Quaternion().setFromAxisAngle(X, -lean);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(upright);
  // la testa resta dritta: si guarda la strada
  tags.testa!.quaternion.copy(upright);
  const goal = new THREE.Vector3();
  // il busto si sporge attorno alla vita, e si porta dietro spalle e testa
  const trunk = ['testa', 'braccio-s', 'braccio-d'].map((name) => {
    const o = tags[name]!;
    return { o, at: o.position.clone().sub(tags.busto!.position) };
  });
  const bent = new THREE.Quaternion();
  const arm = tags['avambraccio-d']!.position.length() + v3(HAND).length();
  const bow = (left: THREE.Vector3, right: THREE.Vector3) => {
    const { position } = tags.busto!;
    const lack = [left, right].map(
      (p, n) =>
        goal
          .copy(p)
          .applyMatrix4(inside)
          .sub(position)
          .distanceTo(trunk[n + 1]!.at) -
        arm * 0.97,
    );
    const by = THREE.MathUtils.clamp(Math.max(...lack) * BOW, 0, pose.bow ?? 0.5);
    tags.busto!.quaternion.copy(bent.setFromAxisAngle(X, -by));
    for (const { o, at } of trunk) o.position.copy(at).applyQuaternion(bent).add(position);
  };
  const tip = v3(HAND);
  const rest: THREE.Vector3[] = [];
  const shoes: { shoe: THREE.Object3D; flat: THREE.Quaternion }[] = [];
  const hand = (side: 0 | 1, at: THREE.Vector3) => {
    const name = side ? 'd' : 's';
    reach(
      tags[`braccio-${name}`]!,
      tags[`avambraccio-${name}`]!,
      tip,
      goal.copy(at).applyMatrix4(inside),
      new THREE.Vector3(side ? 0.7 : -0.7, -1, 0.2),
      false,
    );
  };
  (['s', 'd'] as const).forEach((side, n) => {
    const s = n ? 1 : -1;
    const shoe = tags[`scarpa-${side}`]!;
    const thigh = tags[`gamba-${side}`]!;
    const shin = tags[`stinco-${side}`]!;
    const turn = reach(
      thigh,
      shin,
      shoe.position,
      v3(pose.feet[n]!).applyMatrix4(inside),
      new THREE.Vector3(s * 0.15, 0, -0.5).add(up),
      true,
    );
    shoe.quaternion
      .copy(turn)
      .invert()
      .multiply(upright)
      .multiply(new THREE.Quaternion().setFromAxisAngle(X, pose.toe ?? 0));
    shoes.push({ shoe, flat: shoe.quaternion.clone() });
    const knee = shin.position.clone().applyQuaternion(thigh.quaternion).add(thigh.position);
    rest[n] = pose.hands
      ? v3(pose.hands[n]!)
      : knee.lerp(thigh.position, 0.25).addScaledVector(up, 0.12).applyMatrix4(group.matrix);
    hand(n as 0 | 1, rest[n]);
  });
  group.updateMatrixWorld(true);
  const tilt = new THREE.Quaternion();
  return {
    rest: [rest[0]!, rest[1]!],
    hands(left, right) {
      bow(left, right);
      hand(0, left);
      hand(1, right);
    },
    mouth: (own = false) =>
      tags.testa!.localToWorld(
        goal
          .copy(mouth ?? NO_MOUTH)
          .add(new THREE.Vector3(0, own ? -0.3 : -0.03, own ? -0.02 : -0.08)),
      ),
    give(side, fist) {
      tags[`avambraccio-${side ? 'd' : 's'}`]!.add(toForearm(fist, HAND));
    },
    foot(side, up) {
      const { shoe, flat } = shoes[side]!;
      shoe.quaternion.copy(flat).multiply(tilt.setFromAxisAngle(X, up));
    },
  };
}
