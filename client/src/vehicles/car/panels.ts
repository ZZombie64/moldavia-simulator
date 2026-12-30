import type { Collider, ColliderDesc, RigidBody } from '@dimforge/rapier3d-compat';
import type { Physics } from '../../world/physics';
import { PANE } from '../../world/physics';
import { VAN_BODY } from '../../assets/catalog/veicoli/veicoli';
import { BELLY, BODY_Y, DECK, HALF } from './data';
import type { CarSpec } from './kinds';

// I pezzi solidi di un mezzo, attaccati al suo corpo. Vale per tutti: il fondo sta più alto del disegno, quello che tocca
// cordoli e muri è tondo e liscio (la pelle), e le pareti ruvide stanno solo dentro il vano, dove la roba deve stare ferma.

interface Panels {
  /** la scocca piena: porta tutto il peso */
  hull: Collider;
  /** quello che chiude il vano: spento quando è aperto */
  lid: Collider;
  /** il tetto: ci si sale sopra */
  roof: Collider;
}

export function buildPanels(
  { world, RAPIER }: Physics,
  body: RigidBody,
  car: CarSpec,
  roofY: number,
  weigh: (d: ColliderDesc) => ColliderDesc,
): Panels {
  const slippery = (d: ColliderDesc) =>
    d.setFriction(BELLY.friction).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min);
  // scocca piena dal muso alla paratia; dietro c'è un vano vero (fondo, pareti, coperchio)
  const { x0, x1, y: hullY, hy } = car.hull;
  const fx = (x1 + x0) / 2,
    fh = (x1 - x0) / 2;
  // il fondo alzato di BELLY.lift, il tetto dov'era
  const bh = hy - BELLY.lift / 2,
    br = BELLY.round;
  const hull = world.createCollider(
    slippery(
      weigh(
        RAPIER.ColliderDesc.roundCuboid(fh - br, bh - br, car.half.z - br, br).setTranslation(
          fx,
          hullY + BELLY.lift / 2,
          0,
        ),
      ),
    ),
    body,
  );
  const part = (hx: number, h: number, hz: number, x: number, y: number, z: number) =>
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, h, hz).setTranslation(x, y, z).setMass(0).setFriction(0.8),
      body,
    );
  // il tetto (col materasso, se c'è): ci si può salire sopra
  const roof = part(car.roof.hx, ROOF_THICK, car.roof.hz, car.roof.x, roofY, 0);
  /** il fondo del vano: la faccia di sopra dov'è disegnata (ci si posa la roba), sotto alto e tondo dietro */
  const floor = (hx: number, hz: number, x: number, y: number) =>
    world.createCollider(
      RAPIER.ColliderDesc.roundCuboid(hx, 0.005, hz, 0.03)
        .setTranslation(x, y, 0)
        .setMass(0)
        .setFriction(0.8),
      body,
    );
  // la pelle di fuori, un dito più in là delle pareti: tonda e liscia, contro muri e cordoli scivola. Dentro la roba deve
  // restare ferma, e lì le pareti fanno attrito
  const skin = (hx: number, h: number, hz: number, x: number, y: number, z: number) =>
    world.createCollider(
      slippery(RAPIER.ColliderDesc.roundCuboid(hx, h, hz, 0.02).setTranslation(x, y, z).setMass(0)),
      body,
    );
  const tools: Tools = { part, floor, skin };
  const lid = car.bay === 'vano' ? vanHold(tools) : boot(tools);
  if (car.bay === 'vano') lid.setFriction(BELLY.friction);
  return { hull, lid, roof };
}

/** mezzo spessore del tetto */
const ROOF_THICK = 0.09;
type Put = (hx: number, hy: number, hz: number, x: number, y: number, z: number) => Collider;
interface Tools {
  part: Put;
  floor: (hx: number, hz: number, x: number, y: number) => Collider;
  skin: Put;
}

/** il baule della berlina e dell'auto della fuga; torna il coperchio */
function boot({ part, floor, skin }: Tools) {
  const tx = (DECK - HALF.x) / 2,
    th = (DECK + HALF.x) / 2;
  // era il fondo che strisciava in salita, con un metro di sbalzo dietro le ruote
  floor(th - 0.03, HALF.z - 0.05, tx, 0.33 - BODY_Y);
  part(0.02, 0.28, HALF.z, -HALF.x + 0.02, 0.62 - BODY_Y, 0);
  for (const sz of [-1, 1]) part(th, 0.28, 0.02, tx, 0.62 - BODY_Y, sz * (HALF.z - 0.02));
  // i vani delle ruote dietro occupano un angolo del baule
  for (const sz of [-1, 1]) part(0.08, 0.2, 0.11, DECK - 0.08, 0.55 - BODY_Y, sz * 0.67);
  const lid = part(th, 0.03, HALF.z - 0.02, tx, 0.9 - BODY_Y, 0);
  skin(th - 0.04, 0.001, HALF.z - 0.06, tx, 0.28 - BODY_Y, 0);
  skin(0.001, 0.24, HALF.z - 0.03, -HALF.x - 0.01, 0.64 - BODY_Y, 0);
  for (const sz of [-1, 1]) skin(th - 0.02, 0.24, 0.001, tx, 0.64 - BODY_Y, sz * (HALF.z - 0.01));
  return lid;
}

/** il cassone del furgone e la cabina sopra la cintura; torna i portelloni chiusi */
function vanHold({ part, floor, skin }: Tools) {
  const { cargo, belt, skyY, W, nose, cowl } = VAN_BODY;
  const { x0, x1, z, yFloor, yTop, archZ, archTop } = cargo;
  const mid = (x0 + x1) / 2,
    long = (x1 - x0) / 2;
  const wallY = (yFloor + yTop) / 2 - BODY_Y,
    wallH = (yTop - yFloor) / 2;
  const half = W / 2;
  floor(long - 0.03, z - 0.03, mid, yFloor - 0.035 - BODY_Y);
  for (const s of [-1, 1]) {
    part(long, wallH, 0.03, mid, wallY, s * (z + 0.03));
    // i passaruota: fra loro il vano è più stretto
    part(
      0.42,
      (archTop - yFloor) / 2,
      (z - archZ) / 2,
      VAN_BODY.axleRear,
      (archTop + yFloor) / 2 - BODY_Y,
      (s * (z + archZ)) / 2,
    );
  }
  // la paratia dietro la panca: in frenata la roba non finisce addosso a chi è seduto
  part(0.02, wallH, z, x1 + 0.02, wallY, 0);
  const doors = part(0.03, wallH, z, x0 - 0.02, wallY, 0);
  // la cabina sopra la cintura è tutta vetri: chi cammina e i muri ci sbattono, sguardi e colpi passano
  const front = cowl - 0.15;
  const cabX = (x1 + front) / 2;
  part(
    (front - x1) / 2,
    (skyY - belt) / 2,
    half - 0.08,
    cabX,
    (skyY + belt) / 2 - BODY_Y,
    0,
  ).setCollisionGroups(PANE);
  // la pelle: il fondo, i fianchi da cima a fondo, gli spigoli del cassone
  skin(long - 0.02, 0.001, half - 0.08, mid, 0.42 - BODY_Y, 0);
  for (const s of [-1, 1]) skin(long, wallH, 0.001, mid, wallY, s * (half - 0.02));
  skin(0.001, 0.03, half - 0.06, -nose - 0.01, yFloor - 0.05 - BODY_Y, 0);
  return doors;
}
