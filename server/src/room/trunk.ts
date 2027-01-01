import { L, TRUNK_TAIL, alongCar, fitsTrunk, itemKindOf, trunkSpace, vanHome } from '@game/shared';
import type { Client } from './kit.js';
import type { Room } from '../room.js';

/** quanto il centro della macchina sta sopra terra (client/src/vehicles/car/data.ts) */
const CENTRE = 0.6;

/** Il baule della macchina, o il vano del furgone (shared/src/trunk.ts): la roba pesante, contata, e in ordine di carico. */
export class Trunk {
  constructor(private readonly room: Room) {}

  /** quello che c'è dentro, nell'ordine in cui è stato caricato */
  items() {
    const { items } = this.room.world;
    return Object.keys(items).filter((id) => items[id]!.at === 'trunk');
  }

  /** dietro al mezzo, a piedi e da fermo; di giorno ci va la roba della stash. Nel colpo passano i sacchi, non questa */
  private behind(userId: string) {
    const { car, phase, heist, garage } = this.room;
    if ((phase === 'night' && heist) || garage.carRaised || car.seats.includes(userId)) return null;
    if (Math.hypot(...car.vel) > 1) return null;
    const c = this.room.clients.get(userId);
    if (!c || c.state.arrested || c.state.down) return null;
    const at = alongCar(car.pos, car.rot, TRUNK_TAIL[this.room.vehicle]);
    return Math.hypot(c.state.pos[0] - at[0], c.state.pos[2] - at[2]) < 3.5 ? c : null;
  }
  private get full() {
    return this.items().length >= trunkSpace(this.room.gang, this.room.vehicle);
  }
  private sayFull(c: Client) {
    this.room.refuse(c, () =>
      this.room.vehicle === 'furgone'
        ? L('Il furgone è pieno', 'The van is full', 'La furgoneta está llena')
        : L('Il baule è pieno', 'The boot is full', 'El maletero está lleno'),
    );
  }
  /** se è roba da baule che userId ha in mano */
  private carries(userId: string, item: unknown): item is string {
    if (typeof item !== 'string' || !Object.hasOwn(this.room.world.items, item)) return false;
    const s = this.room.world.items[item]!;
    const kind = itemKindOf(this.room.world.lootSeed, item);
    return (
      this.room.loot.live(item) && s.at === 'held' && s.by === userId && !!kind && fitsTrunk(kind)
    );
  }
  private add(userId: string, item: string) {
    // in fondo alla fila anche se dentro c'era già stata
    delete this.room.world.items[item];
    this.room.loot.set(item, { at: 'trunk' }, userId);
  }
  /** per terra, dietro */
  private out(userId: string, item: string) {
    const { pos, rot } = this.room.car;
    const [x, y, z] = alongCar(pos, rot, TRUNK_TAIL[this.room.vehicle] - 0.9);
    this.room.loot.set(item, { at: 'world', pos: [x, y - CENTRE + 0.05, z] }, userId);
  }

  /** la cosa pesante che ha in mano; il baule si apre da solo */
  load(userId: string, item: unknown) {
    const c = this.behind(userId);
    if (!c || !this.carries(userId, item)) return;
    if (this.full) return this.sayFull(c);
    this.room.car.trunk = true;
    this.add(userId, item);
  }

  /** buttata dentro dal baule aperto: se non ci sta rotola fuori */
  stow(userId: string, item: unknown) {
    const c = this.room.clients.get(userId);
    if (!c || !this.carries(userId, item)) return;
    if (!this.room.car.trunk || !this.room.driving.near(c.state.pos)) return;
    if (!this.full) return this.add(userId, item);
    this.out(userId, item);
    this.sayFull(c);
  }

  /** l'ultima cosa caricata, giù per terra dietro */
  unload(userId: string) {
    const last = this.behind(userId) && this.items().at(-1);
    if (!last) return;
    this.room.car.trunk = true;
    this.out(userId, last);
  }

  /** partendo si chiude: nessuno deve scendere apposta. Nel colpo no: lì coi bauli si lavora */
  shutOnTheMove() {
    if (!this.room.heist && Math.hypot(...this.room.car.vel) > 1.5) this.room.car.trunk = false;
  }

  /** all'alba quello che c'è dentro si vende solo se il mezzo è tornato */
  home() {
    return vanHome(this.room.car.pos);
  }
}
