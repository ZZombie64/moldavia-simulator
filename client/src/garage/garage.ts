import * as THREE from 'three';
import {
  carKind,
  carPartsOf,
  freshenerOf,
  getawayUnlocked,
  hasMattress,
  NO_PARTS,
  type CarParts,
  paintOf,
  type ClientMessage,
  type GangState,
  type GarageState,
} from '@game/shared';
import { sfx } from '../audio/sfx';
import type { GangCar } from '../vehicles/car';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';
import { CarLift } from './carLift';
import { CeilingLights } from './ceilingLights';
import type { Act, Device } from './device';
import { GarageRadio } from './garageRadio';
import { Billiards } from './billiards';
import { Luxury } from './luxury';
import { Parked } from './parked';
import { Persian } from './persian';
import { Couch } from './couch';
import { Shutter } from './shutter';
import { TvRemote } from './tvRemote';
import { Workshop, type GetawayDeal } from './workshop';

/** da quanto lontano si arriva ai comandi (m) */
const REACH = 1.9;
/** seduti si arriva solo al televisore, col telecomando */
const FROM_COUCH = 4.5;

/** un comando e il punto che si sta guardando */
export interface DeviceTarget {
  device: Device;
  point: THREE.Vector3;
}

/**
 * Il garage vivo: tiene insieme ponte, saracinesca, lampade, radio e officina. È l'unica porta: main.ts lo crea
 * e gli passa lo stato del server, night.ts gli chiede cosa si sta guardando. I pezzi non si conoscono fra loro.
 */
export class Garage {
  readonly workshop: Workshop;
  readonly billiards: Billiards;
  readonly remote: TvRemote;
  readonly couch: Couch;
  private state: GarageState = {
    up: false,
    height: 0,
    open: true,
    light: true,
    radio: 0,
    deco: {},
  };
  private day = true;
  private paint: number | null = null;
  private art: string | null = null;
  private mattress = true;
  private parts: CarParts = NO_PARTS;
  private partsKey = '';
  private gang: GangState = { money: 0, nights: 0, upgrades: [] };
  private getaway: GetawayDeal = { unlocked: false, owned: false };
  private clockSkew = 0;
  private send: (m: ClientMessage) => void = () => {};
  private readonly lift: CarLift;
  private readonly shutter: Shutter;
  private readonly lamps: CeilingLights;
  private readonly radio: GarageRadio;
  private readonly persian: Persian;
  private readonly parked: Parked;
  private readonly luxury: Luxury;
  private readonly devices: Device[];

  constructor(
    scene: THREE.Scene,
    phys: Physics,
    private readonly camera: THREE.PerspectiveCamera,
    private readonly car: GangCar,
  ) {
    const act: Act = (action) => this.send({ t: 'garage', action });
    this.lift = new CarLift(scene, phys, act);
    this.shutter = new Shutter(scene, phys, act);
    this.lamps = new CeilingLights(scene, act);
    this.radio = new GarageRadio(act);
    this.persian = new Persian(scene);
    this.parked = new Parked(scene, phys);
    this.luxury = new Luxury(scene, phys, act);
    this.billiards = new Billiards(scene, camera, act);
    this.couch = new Couch(scene);
    this.remote = new TvRemote(act, () => this.state);
    this.devices = [this.lift, this.shutter, this.lamps, this.radio, this.persian, this.billiards];
    this.workshop = new Workshop(camera, {
      act,
      state: () => this.state,
      paint: () => this.paint ?? 0,
      mattress: () => this.mattress,
      parts: () => this.parts,
      gang: () => this.gang,
      plates: () => this.send({ t: 'extra', buy: 'lamiere' }),
      getaway: () => this.getaway,
      car: this.car,
    });
  }

  attach(send: (m: ClientMessage) => void) {
    this.send = send;
  }

  get lights() {
    return [...this.lamps.lights, ...this.luxury.lights, ...this.billiards.lights];
  }

  lit(l: PointLight) {
    return [this.lamps, this.luxury, this.billiards].some((o) => o.lights.includes(l));
  }

  /** le lampade del soffitto sono accese */
  get bright() {
    return this.state.light;
  }

  /** lo snapshot del server */
  apply(state: GarageState, now: number) {
    const liftChanged = state.up !== this.state.up;
    const video = state.tv?.id !== this.state.tv?.id || state.tv?.stop !== this.state.tv?.stop;
    this.state = state;
    if (video) this.remote.refresh();
    this.clockSkew = now - Date.now();
    if (liftChanged) this.workshop.refresh();
  }

  /** la banda o la fase sono cambiate */
  setGang(gang: GangState, day: boolean) {
    this.day = day;
    this.gang = gang;
    this.parked.sync(gang);
    this.luxury.sync(gang);
    this.billiards.sync(gang);
    this.getaway = { unlocked: getawayUnlocked(gang), owned: !!gang.getaway };
    this.radio.won = this.car.won = this.getaway.unlocked;
    const bed = hasMattress(gang);
    if (bed !== this.mattress) {
      this.mattress = bed;
      this.car.setMattress(bed);
    }
    // i pezzi: si confrontano per contenuto, lo stato arriva nuovo a ogni cambio
    const parts = carPartsOf(gang);
    const key = JSON.stringify(parts);
    const swapped = parts.car !== this.parts.car;
    if (key !== this.partsKey) {
      this.partsKey = key;
      this.parts = parts;
      this.car.setParts(parts);
    }
    this.car.freshener = freshenerOf(gang);
    this.car.setShelves(!!gang.van?.parts?.includes('scaffali'));
    const art = gang.van?.art ?? '';
    if (art !== this.art) {
      if (this.art !== null && carKind(gang) === 'furgone') sfx.spray(this.car.position.toArray());
      this.art = art;
      this.car.setArt(art);
    }
    const paint = paintOf(gang);
    if (paint !== this.paint) {
      // la prima volta la si trova già di quel colore, senza il rumore della pistola a spruzzo
      if (this.paint !== null && !swapped) sfx.spray(this.car.position.toArray());
      this.paint = paint;
      this.car.setPaint(paint);
    }
    this.workshop.refresh();
  }

  /** il comando che si sta guardando da vicino, quello più al centro */
  target(camera: THREE.Camera, seated = false): DeviceTarget | null {
    const eye = camera.getWorldPosition(new THREE.Vector3());
    const dir = camera.getWorldDirection(new THREE.Vector3());
    const to = new THREE.Vector3();
    let best = 0.9;
    let found: DeviceTarget | null = null;
    const devices = seated
      ? this.luxury.devices.filter((x) => x.panel === 'tv')
      : [...this.devices, ...this.luxury.devices, ...this.couch.all];
    for (const device of devices)
      for (const point of device.points) {
        const dist = to.copy(point).sub(eye).length();
        const dot = to.divideScalar(dist).dot(dir);
        if (dist > (seated ? FROM_COUCH : REACH) || dot < best) continue;
        best = dot;
        found = { device, point };
      }
    return found;
  }

  prompt(device: Device) {
    return device.prompt(this.state, this.day);
  }

  use(device: Device) {
    return device.use(this.state, this.day);
  }

  /** prima della fisica del fotogramma: il ponte e la macchina si muovono insieme */
  update(dt: number) {
    this.lift.update(dt, this.state);
    this.car.raised = this.lift.height;
    this.shutter.update(dt, this.state);
    this.lamps.update(dt, this.state);
    this.radio.update(this.state, () => Date.now() + this.clockSkew);
    this.persian.update(dt);
    this.billiards.update(dt, this.state.light);
    this.luxury.update(dt, this.state, this.camera, Date.now() + this.clockSkew);
  }

  /** dopo il giocatore: se l'officina è aperta la videocamera è sua */
  updateCamera(dt: number) {
    this.workshop.update(dt, this.lift.height);
    this.billiards.updateCamera(dt);
  }
}
