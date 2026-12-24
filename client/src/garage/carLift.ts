import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { L, LIFT, type GarageState } from '@game/shared';
import { assetMesh } from '../assets';
import { LIFT_BAR } from '../assets/catalog/citta/garage';
import { sfx } from '../audio/sfx';
import { POINTS, toWorld } from '../world/garage/layout';
import type { Physics } from '../world/physics';
import type { Act, Device, DeviceResult } from './device';

/** mezza altezza del blocco solido sotto la pedana: da alzata non ci si passa sotto */
const BLOCK = 0.8;

/** Il ponte: pedana a forbice su cui la macchina sale, e la colonnina coi comandi. */
export class CarLift implements Device {
  readonly points = [toWorld(...POINTS.lift)];
  /** di quanto è alzata la pedana adesso (m) */
  height = 0;
  private readonly deck: THREE.Group;
  private readonly bars: [THREE.Group, THREE.Group];
  private readonly body: RAPIER.RigidBody;
  /**
   * La stessa pedana e la stessa rampa, ferme a terra. Chi cammina sale da solo i gradini bassi solo sui corpi fissi
   * (su quelli cinematici il controller di Rapier non fa lo scalino): col ponte giù si usa questa, e così si sale
   * sulla rampa e sul bordo della pedana invece di restarci piantati contro. Quando il ponte si muove torna l'altra.
   */
  private readonly ground: RAPIER.Collider[];
  private readonly lifting: RAPIER.Collider[];
  private onGround: boolean | null = null;
  private moving = false;

  constructor(
    scene: THREE.Scene,
    phys: Physics,
    private readonly act: Act,
  ) {
    const { group, tags } = assetMesh('ponte-auto');
    group.position.set(LIFT.x, 0, LIFT.z);
    group.rotation.y = -Math.PI / 2; // la rampa verso il portone
    scene.add(group);
    this.deck = tags['piano']!;
    this.bars = [tags['forbice-a']!, tags['forbice-b']!];

    const post = assetMesh('comando-ponte').group;
    post.position.copy(toWorld(POINTS.lift[0], 0, POINTS.lift[2]));
    post.rotation.y = Math.PI; // i pulsanti verso chi sta alla lavagna
    scene.add(post);
    phys.box(post.position.x, 0.6, post.position.z, 0.1, 0.6, 0.12);

    const { RAPIER: R, world } = phys;
    const shapes = (body: RAPIER.RigidBody) => {
      const deck = world.createCollider(
        R.ColliderDesc.cuboid(LIFT.hx, BLOCK, LIFT.hz).setFriction(1),
        body,
      );
      // la rampa, inclinata: ci salgono le ruote
      const tilt = Math.atan2(LIFT.deck, 0.5);
      const ramp = world.createCollider(
        R.ColliderDesc.cuboid(LIFT.hx, 0.02, 0.26)
          .setTranslation(0, BLOCK - LIFT.deck / 2 - 0.02, LIFT.hz + 0.25)
          .setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)))
          .setFriction(1),
        body,
      );
      return [deck, ramp];
    };
    const at = { x: LIFT.x, y: LIFT.deck - BLOCK, z: LIFT.z };
    this.body = world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased().setTranslation(at.x, at.y, at.z),
    );
    this.lifting = shapes(this.body);
    this.ground = shapes(
      world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(at.x, at.y, at.z)),
    );
  }

  prompt(s: GarageState, day: boolean) {
    if (!day)
      return L(
        'Ponte dell’officina: si usa di giorno',
        'Workshop lift: used during the day',
        'Elevador del taller: se usa de día',
      );
    return s.up
      ? L(
          'E · officina (la macchina è sul ponte)',
          'E · workshop (the car is on the lift)',
          'E · taller (el coche está en el elevador)',
        )
      : L(
          'E · solleva la macchina e apri l’officina',
          'E · raise the car and open the workshop',
          'E · sube el coche y abre el taller',
        );
  }

  use(s: GarageState, day: boolean): DeviceResult {
    // se non si può, il perché lo dice il server
    if (!s.up) this.act({ do: 'lift', up: true });
    if (day) return 'workshop';
  }

  update(dt: number, s: GarageState) {
    const want = s.height * LIFT.travel;
    // chi entra a partita iniziata lo trova già dov'è
    const d = want - this.height;
    this.height =
      Math.abs(d) < 0.001 || Math.abs(d) > 0.5 ? want : this.height + d * Math.min(1, dt * 10);
    const going = s.up ? s.height < 1 : s.height > 0;
    if (going && !this.moving) sfx.winch([LIFT.x, 0.5, LIFT.z], LIFT.seconds);
    this.moving = going;

    const h = this.height;
    this.deck.position.y = h;
    const angle = Math.asin(Math.min(1, h / LIFT_BAR));
    this.bars.forEach((b, i) => {
      b.position.y = 0.045 + h / 2;
      b.rotation.z = i ? -angle : angle;
    });
    this.body.setTranslation({ x: LIFT.x, y: LIFT.deck + h - BLOCK, z: LIFT.z }, true);
    const down = h === 0;
    if (down !== this.onGround) {
      this.onGround = down;
      for (const c of this.ground) c.setEnabled(down);
      for (const c of this.lifting) c.setEnabled(!down);
    }
  }
}
