import * as THREE from 'three';
import {
  ART_PRICE,
  L,
  FRESHENERS,
  FRESHENER_IDS,
  TROPHIES,
  freshenerOf,
  hasFreshener,
  CAR_PAINTS,
  GETAWAY_CAR,
  MATTRESS_OFF_PRICE,
  PAINT_PRICE,
  LIFT,
  EXTRAS,
  GANG_MOTO,
  motoUnlocked,
  MECHANIC_NAME,
  VAN,
  VAN_SHELVES,
  VAN_WAITS,
  BRIDGE_RANK,
  carAtMechanic,
  extraLeft,
  extraPaid,
  garageOf,
  carKind,
  ownsCar,
  paintOn,
  LEVEL_SLOTS,
  carBars,
  carStats,
  mountedPart,
  ownsPart,
  partById,
  partOn,
  partsOf,
  type CarKind,
  type CarParts,
  type GangState,
  lockOf,
  type GarageState,
  type PartSlot,
} from '@game/shared';
import { priceAndLock } from '../ui/price';
import type { GangCar } from '../vehicles/car';
import type { Act } from './device';
import { VanArtSheet } from './vanArt';

type Tab = 'colore' | 'disegno' | 'upgrade' | 'profumi' | 'auto' | 'furgone' | 'colpo';
const TABS: [Tab, () => string][] = [
  ['colore', () => L('COLORE', 'PAINT', 'COLOR')],
  ['disegno', () => L('DISEGNO', 'ARTWORK', 'DIBUJO')],
  ['upgrade', () => 'UPGRADE'],
  ['profumi', () => L('PROFUMI', 'SCENTS', 'AROMAS')],
  ['auto', () => L('MEZZI', 'RIDES', 'VEHÍCULOS')],
  ['furgone', () => L('FURGONE', 'VAN', 'FURGONETA')],
  ['colpo', () => L('COLPO', 'HEIST', 'GOLPE')],
];
/** dove si è: al ponte del garage si vernicia e si rimonta, da Ponchutov (shared/src/mechanic.ts) si compra */
type Where = 'garage' | 'ponchutov';
const TABS_AT: Record<Where, Tab[]> = {
  garage: ['colore', 'disegno', 'upgrade', 'profumi', 'auto'],
  ponchutov: ['upgrade', 'auto', 'furgone', 'colpo'],
};
/** distanza della videocamera dalla macchina mentre il pannello è aperto */
const ORBIT = 3.7;
/** ogni quanto al massimo si chiede qualcosa al server (ms) */
const RETRY_MS = 400;

/** le categorie della scheda UPGRADE; la scocca raccoglie spoiler, minigonne, i due paraurti e presa d'aria */
type Cat = 'motore' | 'marmitta' | 'ruote' | 'ammortizzatori' | 'scocca';
const CATS: [Cat, () => string][] = [
  ['motore', () => L('MOTORE', 'ENGINE', 'MOTOR')],
  ['marmitta', () => L('MARMITTA', 'EXHAUST', 'ESCAPE')],
  ['ruote', () => L('RUOTE', 'WHEELS', 'RUEDAS')],
  ['ammortizzatori', () => L('MOLLE', 'SPRINGS', 'MUELLES')],
  ['scocca', () => L('SCOCCA', 'BODY', 'CARROCERÍA')],
];
const BODY_SLOTS: PartSlot[] = ['spoiler', 'minigonne', 'paraurti', 'paraurti-dietro', 'presa'];
/**
 * dove guarda la videocamera per ogni categoria: da che parte (0 = davanti),
 * quanto lontano, quanto in alto e a che altezza punta. A e D continuano a girare attorno.
 */
const VIEWS: Record<
  Cat | 'colore' | 'disegno' | 'profumi',
  { yaw: number; dist: number; up: number; look: number }
> = {
  colore: { yaw: NaN, dist: ORBIT, up: 1.55, look: 0.75 },
  // di fianco, dalla parte della coda: è lì che si dipinge il furgone
  disegno: { yaw: Math.PI / 2 + 0.15, dist: 1.7, up: 1.5, look: 1.25 },
  // qui la videocamera entra in macchina: vedi `update`
  profumi: { yaw: NaN, dist: ORBIT, up: 1.55, look: 0.75 },
  motore: { yaw: 0.35, dist: 3.1, up: 2.3, look: 0.7 },
  marmitta: { yaw: Math.PI / 2 + 0.75, dist: 3.8, up: 0.75, look: 0.3 },
  ruote: { yaw: Math.PI / 2 + 0.25, dist: 2.9, up: 0.75, look: 0.45 },
  ammortizzatori: { yaw: Math.PI / 2 + 0.25, dist: 2.7, up: 0.5, look: 0.4 },
  scocca: { yaw: 0.55, dist: 5, up: 2, look: 0.6 },
};
/** il furgone è lungo e alto: ci si gira attorno da più lontano */
const VAN_BACK = 1.6;
/** quanto sta dietro il centro del furgone il pannello dove si disegna (vehicles/car/vanArt.ts) */
const PANEL_BACK = 1.6;
/** la coda si guarda da più vicino: dietro c'è lo scaffale */
const TAIL_DIST = 3.9;
const BARS: [keyof ReturnType<typeof carBars>, () => string][] = [
  ['speed', () => L('Velocità', 'Top speed', 'Velocidad')],
  ['accel', () => L('Ripresa', 'Pickup', 'Aceleración')],
  ['grip', () => L('Tenuta', 'Grip', 'Agarre')],
  ['brakes', () => L('Freni', 'Brakes', 'Frenos')],
  ['noise', () => L('Rumore', 'Noise', 'Ruido')],
];

/** l'auto della fuga: se si può comprare (un colpo in banca riuscito) e se è già della banda */
export interface GetawayDeal {
  unlocked: boolean;
  owned: boolean;
}

interface WorkshopDeps {
  act: Act;
  state(): GarageState;
  /** vernice di adesso (indice in CAR_PAINTS; 0 = scassata) */
  paint(): number;
  /** il materasso è sul tetto */
  mattress(): boolean;
  /** i pezzi della banda */
  parts(): CarParts;
  gang(): GangState;
  /** una spesa per il colpo (extras.ts) */
  plates(): void;
  getaway(): GetawayDeal;
  /** la macchina: anteprima dei pezzi, cofano, sgasata */
  car: GangCar;
}

/** Il pannello dell'officina: la videocamera gira attorno alla macchina (sul ponte, o da Ponchutov), a destra il foglio. */
export class Workshop {
  private opened = false;
  private where: Where = 'garage';
  private tab: Tab = 'colore';
  private cat: Cat = 'motore';
  /** il pezzo che si sta provando (solo qui, gli altri non lo vedono) */
  private trying: string | null = null;
  private dist = ORBIT;
  private up = 1.55;
  private look = 0.75;
  private yaw = 0;
  private spin = 0;
  private askedAt = -Infinity;
  private readonly target = new THREE.Vector3();
  private readonly panel = document.createElement('div');
  private readonly sheet = new VanArtSheet((art) => {
    if (this.opened && this.drawing) this.d.car.setArt(art);
  });

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly d: WorkshopDeps,
  ) {
    this.panel.id = 'workshop';
    this.panel.className = 'foglio hidden';
    document.body.appendChild(this.panel);
    this.panel.addEventListener('click', (e) => this.onClick(e));
    addEventListener('keydown', (e) => {
      if (this.opened && e.code === 'KeyA') this.spin = -1;
      if (this.opened && e.code === 'KeyD') this.spin = 1;
    });
    addEventListener('keyup', (e) => {
      if (e.code === 'KeyA' || e.code === 'KeyD') this.spin = 0;
    });
  }

  /** si sta guardando un pezzo della coda */
  private tail = false;

  get isOpen() {
    return this.opened;
  }

  /** from: dove sta chi lo apre, la videocamera parte dalla sua parte */
  open(from: THREE.Vector3, where: Where = 'garage') {
    this.opened = true;
    this.where = where;
    if (!TABS_AT[where].includes(this.tab)) this.tab = TABS_AT[where][0]!;
    this.spin = 0;
    const { x, z, turn } = this.subject() ?? { x: from.x, z: from.z, turn: 0 };
    this.yaw = Math.atan2(from.x - x, from.z - z) - turn;
    this.panel.classList.remove('hidden');
    document.exitPointerLock?.();
    this.aim();
    this.render();
  }

  close() {
    this.opened = false;
    this.panel.classList.add('hidden');
    this.untry();
  }

  /** la macchina è qui: sul ponte ci pensa il server a dirlo, da Ponchutov va lasciata davanti alla porta */
  private get here() {
    return this.where === 'garage' || carAtMechanic({ pos: this.d.car.position.toArray() });
  }

  /** quello che si guarda: dov'è a terra e da che parte è girato; null: resta la vista di chi gioca */
  private subject(): { x: number; y: number; z: number; turn: number } | null {
    if (this.where === 'garage') return { x: LIFT.x, y: 0, z: LIFT.z, turn: 0 };
    const { van } = this.d.gang();
    if (this.tab === 'furgone' && van && !van.fixed) {
      const [x, y, z] = VAN_WAITS.pos;
      return { x, y, z, turn: VAN_WAITS.yaw + Math.PI / 2 };
    }
    if (!this.here || this.tab === 'furgone' || this.tab === 'colpo') return null;
    const { x, z } = this.d.car.position;
    return { x, y: 0, z, turn: this.d.car.yaw + Math.PI / 2 };
  }

  /** via l'anteprima e cofano chiuso: torna com'è per tutti */
  private untry() {
    this.trying = null;
    this.d.car.preview(null);
    this.d.car.hoodOpen = false;
    this.d.car.setArt(this.d.gang().van?.art ?? '');
  }

  /** si sta disegnando: il furgone c'è, ed è lui sul ponte */
  private get drawing() {
    return this.tab === 'disegno' && carKind(this.d.gang()) === 'furgone';
  }

  private get view() {
    if (this.tab === 'upgrade') return this.cat;
    return this.tab === 'profumi' || this.drawing ? (this.tab as 'profumi' | 'disegno') : 'colore';
  }

  /** la videocamera va sulla categoria (o torna attorno a tutta la macchina) */
  private aim() {
    const v = VIEWS[this.view];
    this.tail = false;
    if (!Number.isNaN(v.yaw)) this.yaw = v.yaw;
    this.d.car.hoodOpen = this.here && this.tab === 'upgrade' && this.cat === 'motore';
  }

  /** qualcosa è cambiato (ponte, vernice): il foglio si riscrive */
  refresh() {
    if (!this.opened) return;
    const y = this.panel.querySelector('.body')?.scrollTop ?? 0;
    this.render();
    this.panel.querySelector('.body')!.scrollTop = y;
  }

  /** dopo il giocatore: la videocamera la tiene il pannello */
  update(dt: number, lift: number) {
    if (!this.opened) return;
    this.yaw += this.spin * dt * 1.6;
    // si avvicina piano alla vista della categoria
    const v = VIEWS[this.view];
    const k = 1 - Math.exp(-dt * 4);
    this.dist += ((this.tail ? TAIL_DIST : v.dist) - this.dist) * k;
    this.up += (v.up - this.up) * k;
    this.look += (v.look - this.look) * k;
    const s = this.subject();
    // da Ponchutov si vede lui, a sinistra del foglio
    if (!s) return void this.camera.rotateY(-0.38);
    if (this.tab === 'profumi') {
      // seduti davanti allo specchietto, col profumino a sinistra del foglio
      const { camera, d } = this;
      d.car.byMirror(-0.32, -0.07, 0.09, camera.position);
      camera.lookAt(d.car.byMirror(0, -0.08, 0.09, this.target));
      return;
    }
    let { x, z } = s;
    if (this.drawing) {
      // il pannello da dipingere sta in coda
      x -= Math.cos(this.d.car.yaw) * PANEL_BACK;
      z += Math.sin(this.d.car.yaw) * PANEL_BACK;
    }
    const y = s.y + (this.where === 'garage' ? lift : 0);
    const big = this.tab !== 'furgone' && this.d.parts().car === 'furgone';
    const dist = this.dist + (this.tab === 'furgone' ? 2 : big ? VAN_BACK : 0);
    const yaw = this.yaw + s.turn;
    this.camera.position.set(x + Math.sin(yaw) * dist, this.up + y, z + Math.cos(yaw) * dist);
    this.camera.lookAt(x, this.look + y, z);
    // la macchina un po' a sinistra: a destra c'è il foglio
    this.camera.translateX(1.2);
  }

  private onClick(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    const {
      tab,
      paint,
      lift,
      bed,
      cat,
      test,
      part,
      unpart,
      hang,
      buycar,
      usecar,
      van,
      moto,
      plates,
      art,
    } = b.dataset;
    if (tab) {
      this.tab = tab as Tab;
      this.untry();
      this.aim();
      return this.render();
    }
    if (cat) {
      this.cat = cat as Cat;
      this.untry();
      this.aim();
      return this.render();
    }
    if (test) return this.tryPart(test);
    if (performance.now() - this.askedAt < RETRY_MS) return;
    this.askedAt = performance.now();
    if (art) this.d.act({ do: 'art', art: this.sheet.art });
    if (paint !== undefined) this.d.act({ do: 'paint', paint: Number(paint) });
    if (lift) this.d.act({ do: 'lift', up: !this.d.state().up });
    if (hang) this.d.act({ do: 'freshener', id: hang });
    if (bed) this.d.act({ do: 'mattress', on: !this.d.mattress() });
    if (buycar) this.d.act({ do: 'getaway' });
    if (moto) this.d.act({ do: 'moto' });
    if (van) this.d.act({ do: van === 'fix' ? 'van' : 'shelves' });
    if (plates) this.d.plates();
    if (usecar) this.d.act({ do: 'car', kind: usecar as CarKind });
    if (part) {
      this.d.act({ do: 'part', id: part });
      this.trying = null;
      this.d.car.preview(null);
    }
    if (unpart) this.d.act({ do: 'unpart', slot: unpart as PartSlot });
  }

  /** prova un pezzo: si vede montato (solo qui), la marmitta dà una sgasata */
  private tryPart(id: string) {
    const p = partById(id);
    if (!p || !this.here) return;
    this.trying = id;
    this.d.car.preview(this.withPart(id));
    if (p.slot === 'marmitta' || p.slot === 'motore') this.d.car.rev();
    // i pezzi della coda si guardano da dietro
    if (this.cat === 'scocca') {
      const { yaw } = VIEWS.scocca;
      this.tail = p.slot === 'spoiler' || p.slot === 'paraurti-dietro';
      this.yaw = this.tail ? Math.PI + yaw : yaw;
    }
    this.refresh();
  }

  /** i pezzi della banda, con questo montato al posto suo */
  private withPart(id: string): CarParts {
    const now = this.d.parts();
    const p = partById(id)!;
    return { ...now, on: { ...now.on, [p.slot]: id } };
  }

  private render() {
    const his = this.where === 'ponchutov';
    const tabs = TABS.filter(([id]) => TABS_AT[this.where].includes(id))
      .filter(([id]) => id !== 'disegno' || this.d.gang().van?.fixed)
      .map(
        ([id, name]) =>
          `<button data-tab="${id}" class="${id === this.tab ? 'on' : ''}">${name()}</button>`,
      )
      .join('');
    const body =
      this.tab === 'colore'
        ? this.colors()
        : this.tab === 'disegno'
          ? this.artwork()
          : this.tab === 'upgrade'
            ? this.upgrades()
            : this.tab === 'profumi'
              ? this.scents()
              : this.tab === 'auto'
                ? this.cars()
                : this.tab === 'furgone'
                  ? this.van()
                  : this.heist();
    const lift = this.d.state().up
      ? L('ABBASSA IL PONTE', 'LOWER THE LIFT', 'BAJA EL ELEVADOR')
      : L('SOLLEVA LA MACCHINA', 'RAISE THE CAR', 'SUBE EL COCHE');
    this.panel.innerHTML =
      (his
        ? `<h2>${MECHANIC_NAME.toUpperCase()}</h2><p class="sub">${L(
            '«Se fa rumore la aggiusto. Se non fa rumore, la faccio parlare».',
            '“If it makes a noise, I fix it. If it doesn’t, I make it talk.”',
            '«Si hace ruido, lo arreglo. Si no hace ruido, lo hago hablar».',
          )}</p>`
        : L(
            '<h2>OFFICINA</h2><p class="sub">La macchina è di tutta la banda.</p>',
            '<h2>WORKSHOP</h2><p class="sub">The car belongs to the whole gang.</p>',
            '<h2>TALLER</h2><p class="sub">El coche es de toda la banda.</p>',
          )) +
      `<div class="tabs">${tabs}</div><div class="body">${body}</div>` +
      (his
        ? ''
        : this.drawing
          ? this.paintIt()
          : `<button class="buy wide" data-lift="1">${lift}</button>`) +
      L(
        '<p class="foot">A/D gira · E o ESC chiude</p>',
        '<p class="foot">A/D rotates · E or ESC closes</p>',
        '<p class="foot">A/D gira · E o ESC cierra</p>',
      );
    if (this.drawing) {
      const { van } = this.d.gang();
      const [r, g, b] = paintOn(this.d.paint(), 'furgone').color.map((c) => Math.round(c * 255));
      this.sheet.load(van?.art ?? '', `rgb(${r} ${g} ${b})`);
      this.panel.querySelector('.qui')!.replaceWith(this.sheet.el);
    }
  }

  /** il disegno sui fianchi del furgone (vanArt.ts): i colori si pagano la prima volta */
  private artwork() {
    if (!this.drawing)
      return `<p class="sub">${L(
        'Si dipinge sul furgone: sceglietelo alla voce MEZZI, e poi tornate qui.',
        'You paint on the van: pick it under RIDES, then come back here.',
        'Se pinta en la furgoneta: elegidla en VEHÍCULOS y luego volved aquí.',
      )}</p>`;
    const paid = this.d.gang().van?.art !== undefined;
    return `<p class="sub">${
      paid
        ? L(
            'I colori sono vostri: si ridisegna quando si vuole. Viene uguale sui due fianchi.',
            'The paints are yours: redraw it whenever you like. Same on both sides.',
            'Las pinturas son vuestras: se redibuja cuando queráis. Sale igual en los dos lados.',
          )
        : L(
            `Una scritta, un logo, quello che vi pare. I colori costano ${ART_PRICE} lei, una volta sola.`,
            `A slogan, a logo, whatever you like. The paints cost ${ART_PRICE} lei, just once.`,
            `Un lema, un logo, lo que queráis. Las pinturas cuestan ${ART_PRICE} lei, una sola vez.`,
          )
    }</p><div class="qui"></div>`;
  }

  private paintIt() {
    const paid = this.d.gang().van?.art !== undefined;
    return (
      `<button class="buy wide" data-art="1" ${!paid && ART_PRICE > this.money ? 'disabled' : ''}>` +
      `${L('DIPINGI IL FURGONE', 'PAINT THE VAN', 'PINTAR LA FURGONETA')}${paid ? '' : ` · ${ART_PRICE} LEI`}</button>`
    );
  }

  private get money() {
    return this.d.gang().money;
  }

  /** quello che non è ancora della banda: qui il bottone per comprarlo, al garage solo dove si compra */
  private price(data: string, price: number) {
    if (this.where === 'garage')
      return `<i class="lock">${priceAndLock(price, L(`da ${MECHANIC_NAME}`, `from ${MECHANIC_NAME}`, `con ${MECHANIC_NAME}`))}</i>`;
    return (
      `<button class="buy" ${data} ${price > this.money || !this.here ? 'disabled' : ''}>` +
      `${L('COMPRA', 'BUY', 'COMPRAR')} ${price} LEI</button>`
    );
  }

  /** da Ponchutov senza la macchina: prima va portata */
  private bring() {
    return this.here
      ? ''
      : `<p class="sub"><b>${L(
          'Portagli la macchina: lasciala qui, davanti alla porta dell’officina.',
          'Bring him the car: leave it here, in front of the workshop door.',
          'Tráele el coche: déjalo aquí, delante de la puerta del taller.',
        )}</b></p>`;
  }

  /** il furgone di Navi (shared/src/van.ts): dove trovarlo, quanto costa rimetterlo in piedi, poi gli scaffali */
  private van() {
    const gang = this.d.gang();
    const cash = `<p class="sub">${L(
      `Cassa della banda: ${gang.money} lei.`,
      `Gang cash: ${gang.money} lei.`,
      `Caja de la banda: ${gang.money} lei.`,
    )}</p>`;
    const card = (name: string, desc: string, right: string) =>
      `<div class="card part"><span class="look"><b>${name}</b><small>${desc}</small></span>${right}</div>`;
    const buy = (id: string, price: number) =>
      `<button class="buy" data-van="${id}" ${price > gang.money ? 'disabled' : ''}>` +
      `${L('PAGA', 'PAY', 'PAGAR')} ${price} LEI</button>`;
    if (!gang.van)
      return (
        cash +
        card(
          L('Furgone', 'Van', 'Furgoneta'),
          L(
            'Ce n’è uno rotto a Navi, fra i magazzini del molo. Legatelo alla macchina e portatemelo qui',
            'There’s a broken one in Navi, between the dock warehouses. Tie it to the car and bring it to me',
            'Hay una rota en Navi, entre los almacenes del muelle. Atadla al coche y traédmela',
          ),
          `<i class="lock">${
            garageOf(gang) < 3
              ? L('ci vuole il capannone', 'you need the warehouse', 'hace falta la nave')
              : L('va portato qui', 'has to be brought here', 'hay que traerla aquí')
          }</i>`,
        )
      );
    if (!gang.van.fixed) {
      const locked = lockOf(gang, { rank: VAN.rank });
      return (
        cash +
        card(
          L('Rimettere in piedi il furgone', 'Get the van running', 'Arreglar la furgoneta'),
          L(
            'Cinque posti e un mare di spazio. Poi si sceglie al posto della macchina, alla voce MEZZI',
            'Five seats and loads of room. Then you can pick it instead of the car, under RIDES',
            'Cinco plazas y muchísimo sitio. Luego se elige en lugar del coche, en VEHÍCULOS',
          ),
          locked ? `<i class="lock">${priceAndLock(VAN.price, locked)}</i>` : buy('fix', VAN.price),
        )
      );
    }
    return (
      cash +
      card(
        VAN_SHELVES.name,
        VAN_SHELVES.desc,
        gang.van.parts?.includes('scaffali')
          ? `<i class="have">${L('MONTATI', 'FITTED', 'MONTADOS')}</i>`
          : buy('shelves', VAN_SHELVES.price),
      ) +
      `<p class="sub">${
        carKind(gang) === 'furgone'
          ? L(
              'Motore, marmitta, ruote e il resto: alla voce UPGRADE.',
              'Engine, exhaust, wheels and the rest: under UPGRADE.',
              'Motor, escape, ruedas y lo demás: en UPGRADE.',
            )
          : L(
              'Per i suoi pezzi bisogna usarlo: sceglietelo alla voce MEZZI, poi UPGRADE.',
              'To fit parts to it you have to use it: pick it under RIDES, then UPGRADE.',
              'Para montarle piezas hay que usarla: elegidla en VEHÍCULOS y luego UPGRADE.',
            )
      }</p>`
    );
  }

  /** le lamiere per l'auto della fuga: facoltative, per un colpo solo (shared/src/extras.ts) */
  private heist() {
    const gang = this.d.gang();
    const { name, desc, price } = EXTRAS.lamiere;
    const locked = lockOf(gang, { rank: BRIDGE_RANK });
    const right = !extraLeft(gang.heist?.extras, 'lamiere')
      ? `<i class="have">${extraPaid()}</i>`
      : locked
        ? `<i class="lock">${priceAndLock(price, locked)}</i>`
        : `<button class="buy" data-plates="1" ${price > gang.money ? 'disabled' : ''}>` +
          `${L('PAGA', 'PAY', 'PAGAR')} ${price} LEI</button>`;
    return (
      `<p class="sub">${L(
        `Cassa della banda: ${gang.money} lei. Facoltative, valgono per un colpo solo.`,
        `Gang cash: ${gang.money} lei. Optional, good for one heist only.`,
        `Caja de la banda: ${gang.money} lei. Opcionales, valen para un solo golpe.`,
      )}</p>` +
      `<div class="card part"><span class="look"><b>${name}</b><small>${desc}</small></span>${right}</div>` +
      `<p class="sub">${L(
        '«Oppure portami un samovar, di notte. Quello di mia suocera perde. Te le saldo gratis».',
        '“Or bring me a samovar, at night. My mother-in-law’s one leaks. I’ll weld them for free.”',
        '«O tráeme un samovar, de noche. El de mi suegra pierde. Te las sueldo gratis».',
      )}</p>`
    );
  }

  /** i profumini dello specchietto (shared/src/fresheners.ts): non si comprano, li danno gli achievement */
  private scents() {
    const gang = this.d.gang();
    const now = freshenerOf(gang);
    const cards = FRESHENER_IDS.map((id) => {
      const { name, desc, trophy } = FRESHENERS[id];
      const have = hasFreshener(gang, id);
      const right =
        id === now
          ? `<i class="have">${L('APPESO', 'HANGING', 'COLGADO')}</i>`
          : have
            ? `<button class="buy" data-hang="${id}">${L('APPENDI', 'HANG IT', 'COLGAR')}</button>`
            : `<i class="lock">${lockOf(gang, { trophy })}</i>`;
      const how = have || !trophy ? desc : TROPHIES[trophy].desc;
      return (
        `<div class="card part ${id === now ? 'on' : ''}"><span class="look"><b>${name}</b>` +
        `<small>${how}</small></span>${right}</div>`
      );
    }).join('');
    return (
      `<p class="sub">${L(
        'Si appende allo specchietto, su tutti i vostri mezzi. Non si comprano: li danno gli achievement.',
        'It hangs from the mirror, in all your rides. You can’t buy them: achievements unlock them.',
        'Se cuelga del retrovisor, en todos vuestros vehículos. No se compran: se desbloquean con logros.',
      )}</p>` + cards
    );
  }

  /** i mezzi della banda, uno solo in uso: la berlina, dopo un colpo in banca l'auto della fuga, e il furgone aggiustato */
  private cars() {
    const { unlocked, owned } = this.d.getaway();
    const now = carKind(this.d.gang());
    const inUse = L(
      '<i class="have">IN USO</i>',
      '<i class="have">IN USE</i>',
      '<i class="have">EN USO</i>',
    );
    const use = (car: CarKind) =>
      car === now
        ? inUse
        : `<button class="buy" data-usecar="${car}">${L('USA', 'USE', 'USAR')}</button>`;
    const card = (on: boolean, name: string, desc: string, right: string) =>
      `<div class="card part ${on ? 'on' : ''}"><span class="look"><b>${name}</b>` +
      `<small>${desc}</small></span>${right}</div>`;
    let right = use('fuga');
    if (!unlocked && !owned)
      right = `<i class="lock">${priceAndLock(GETAWAY_CAR.price, L('dopo il colpo', 'after the heist', 'tras el golpe'))}</i>`;
    else if (!owned && lockOf(this.d.gang(), GETAWAY_CAR))
      right = `<i class="lock">${priceAndLock(GETAWAY_CAR.price, lockOf(this.d.gang(), GETAWAY_CAR)!)}</i>`;
    else if (!owned) right = this.price('data-buycar="1"', GETAWAY_CAR.price);
    return (
      this.bring() +
      `<p class="sub">${L(
        `Cassa della banda: ${this.money} lei. Se ne usa uno solo: gli altri restano in rimessa coi loro pezzi e la loro vernice.`,
        `Gang cash: ${this.money} lei. You use one at a time: the others stay in storage with their own parts and paint.`,
        `Caja de la banda: ${this.money} lei. Se usa uno solo: los demás se quedan guardados con sus piezas y su pintura.`,
      )}</p>` +
      card(
        now === 'berlina',
        L('Berlina', 'Saloon', 'Berlina'),
        L(
          'Quella di sempre, baule grande e testa dura',
          'The usual one, big boot and stubborn',
          'La de siempre: maletero grande y muy terca',
        ),
        use('berlina'),
      ) +
      card(
        now === 'fuga',
        L('Auto della fuga', 'Getaway car', 'Coche de la fuga'),
        unlocked || owned
          ? L(
              'Più svelta, frena meglio, e dal posto di guida si alza e si abbassa (K e J)',
              'Quicker, brakes better, and goes up and down from the driver’s seat (K and J)',
              'Más ágil, frena mejor, y sube y baja desde el asiento del conductor (K y J)',
            )
          : L(
              'Quella del colpo in banca: in vendita dopo il primo riuscito',
              'The one from the bank heist: on sale after your first successful one',
              'El del golpe al banco: a la venta tras el primero que salga bien',
            ),
        right,
      ) +
      card(
        now === 'furgone',
        L('Furgone', 'Van', 'Furgoneta'),
        L(
          'Cinque posti e un vano che non finisce più. Pesa, corre poco e si sente arrivare',
          'Five seats and a hold that goes on forever. Heavy, slow, and they hear it coming',
          'Cinco plazas y una caja que no se acaba. Pesa, corre poco y se oye de lejos',
        ),
        ownsCar(this.d.gang(), 'furgone')
          ? use('furgone')
          : `<i class="lock">${
              this.d.gang().van
                ? L('da aggiustare', 'needs fixing', 'hay que arreglarla')
                : L('rotto, a Navi', 'broken, in Navi', 'rota, en Navi')
            }</i>`,
      ) +
      this.moto(card)
    );
  }

  /** la moto col sidecar (shared/src/mechanic.ts): per comprarla la macchina non serve */
  private moto(card: (on: boolean, name: string, desc: string, right: string) => string) {
    const gang = this.d.gang();
    const { name, price } = GANG_MOTO;
    const locked = !motoUnlocked(gang)
      ? L('dopo il colpo', 'after the heist', 'tras el golpe')
      : this.where === 'garage'
        ? L(`da ${MECHANIC_NAME}`, `from ${MECHANIC_NAME}`, `con ${MECHANIC_NAME}`)
        : '';
    const right = gang.moto
      ? `<i class="have">${L('VOSTRA', 'YOURS', 'VUESTRA')}</i>`
      : locked
        ? `<i class="lock">${priceAndLock(price, locked)}</i>`
        : `<button class="buy" data-moto="1" ${price > gang.money ? 'disabled' : ''}>` +
          `${L('COMPRA', 'BUY', 'COMPRAR')} ${price} LEI</button>`;
    const desc =
      gang.moto || motoUnlocked(gang)
        ? L(
            'Come quella del colpo, coi documenti. Vi aspetta fuori dal garage, di giorno e di notte',
            'Like the one from the heist, with papers. It waits outside the garage, day and night',
            'Como la del golpe, con papeles. Os espera fuera del garaje, de día y de noche',
          )
        : L(
            'Fate la preparazione della moto e portate a casa il colpo in banca: poi ve ne trova una',
            'Do the motorbike setup and pull off the bank heist: then he’ll find you one',
            'Haced el preparativo de la moto y sacad adelante el golpe al banco: luego os busca una',
          );
    return card(false, name, desc, right);
  }

  private colors() {
    const now = this.d.paint();
    const kind = carKind(this.d.gang());
    const own = kind !== 'berlina';
    // la 0 è la macchina scassata: non si sceglie, si vede solo finché è così
    const wreck =
      now === 0 && !own
        ? `<p class="sub">${L(
            'Adesso è scassata: ruggine, botte e una portiera rossa. Verniciandola torna bella, tutta di un colore.',
            'Right now it’s a wreck: rust, dents and a red door. Paint it and it comes out nice, all one colour.',
            'Ahora está hecho polvo: óxido, golpes y una puerta roja. Si lo pintáis queda bonito, todo de un color.',
          )}</p>`
        : '';
    const paints = CAR_PAINTS.map((_, i) => {
      if (i === 0 && !own) return '';
      const { name, color } = paintOn(i, kind);
      const css = `rgb(${color.map((c) => Math.round(c * 255)).join(',')})`;
      const right =
        i === now
          ? L(
              '<i class="have">È QUESTO</i>',
              '<i class="have">THIS ONE</i>',
              '<i class="have">ES ESTE</i>',
            )
          : `<button class="buy" data-paint="${i}" ${PAINT_PRICE > this.money ? 'disabled' : ''}>` +
            `${L('VERNICIA', 'PAINT IT', 'PINTAR')} ${PAINT_PRICE} LEI</button>`;
      return (
        `<div class="card ${i === now ? 'on' : ''}">` +
        `<span class="swatch" style="background:${css}"></span><b>${name}</b>${right}</div>`
      );
    }).join('');
    const on = this.d.mattress();
    // il materasso prende aria e la rallenta un filo: toglierlo costa, rimetterlo no
    const bed = own
      ? ''
      : `<div class="card"><b>${L('Materasso sul tetto', 'Mattress on the roof', 'Colchón en el techo')}</b>` +
        (on
          ? `<button class="buy" data-bed="1" ${MATTRESS_OFF_PRICE > this.money ? 'disabled' : ''}>` +
            `${L('TOGLI', 'TAKE OFF', 'QUITAR')} ${MATTRESS_OFF_PRICE} LEI</button>`
          : `<button class="buy" data-bed="1">${L('RIMETTI', 'PUT BACK', 'PONER')}</button>`) +
        `</div>`;
    return wreck + paints + bed;
  }

  /** i pezzi: categorie, schede dei pezzi e barre di com'è adesso e come diventa con quello che si prova */
  private upgrades() {
    const parts = this.d.parts();
    const cats = CATS.map(
      ([id, name]) =>
        `<button data-cat="${id}" class="${id === this.cat ? 'on' : ''}">${name()}</button>`,
    ).join('');
    const slots: PartSlot[] = this.cat === 'scocca' ? BODY_SLOTS : [this.cat];
    const cards = slots
      .flatMap((slot) => partsOf(slot).map((p) => ({ p: partOn(p, parts.car), slot })))
      .map(({ p, slot }) => {
        const on = mountedPart(parts, slot)?.id === p.id;
        const owned = ownsPart(parts, p.id);
        const levelled = LEVEL_SLOTS.includes(slot);
        let right: string;
        if (on && !levelled)
          right = `<button class="buy" data-unpart="${slot}">${L('SMONTA', 'REMOVE', 'DESMONTAR')}</button>`;
        else if (on)
          right = L(
            '<i class="have">MONTATO</i>',
            '<i class="have">FITTED</i>',
            '<i class="have">MONTADO</i>',
          );
        else if (owned)
          right = `<button class="buy" data-part="${p.id}">${L('MONTA', 'FIT', 'MONTAR')}</button>`;
        else if (lockOf(this.d.gang(), p))
          right = `<i class="lock">${priceAndLock(p.price, lockOf(this.d.gang(), p)!)}</i>`;
        else right = this.price(`data-part="${p.id}"`, p.price);
        const tried = this.trying === p.id ? 'try' : '';
        return (
          `<div class="card part ${on ? 'on' : ''} ${tried}">` +
          `<button class="look" data-test="${p.id}"><b>${p.name}</b><small>${p.desc}</small></button>` +
          `${right}</div>`
        );
      })
      .join('');
    const now = carBars(carStats(parts));
    const next = this.trying ? carBars(carStats(this.withPart(this.trying))) : now;
    const bars = BARS.map(([k, name]) => {
      const a = Math.round(now[k] * 100),
        b = Math.round(next[k] * 100);
      // il pezzo in più (o in meno) si vede come un pezzo di barra di un altro colore
      const more = b > a ? `<i class="more" style="left:${a}%;width:${b - a}%"></i>` : '';
      const less = b < a ? `<i class="less" style="left:${b}%;width:${a - b}%"></i>` : '';
      return (
        `<div class="bar"><span>${name()}</span><span class="track">` +
        `<i style="width:${Math.min(a, b)}%"></i>${more}${less}</span></div>`
      );
    }).join('');
    return (
      `<div class="tabs cats">${cats}</div>` +
      this.bring() +
      `<p class="sub">${L(
        `Cassa della banda: ${this.money} lei. Clicca un pezzo per provarlo.`,
        `Gang cash: ${this.money} lei. Click a part to try it on.`,
        `Caja de la banda: ${this.money} lei. Haz clic en una pieza para probarla.`,
      )} ${
        this.where === 'garage'
          ? L(
              `Quelli nuovi li vende ${MECHANIC_NAME}, nella sua officina sul viale: qui si montano e si smontano quelli che avete.`,
              `New ones are sold by ${MECHANIC_NAME}, at his workshop on the avenue: here you fit and remove the ones you own.`,
              `Los nuevos los vende ${MECHANIC_NAME}, en su taller de la avenida: aquí se montan y desmontan los que tenéis.`,
            )
          : ''
      }</p>` +
      `<div class="bars">${bars}</div>` +
      cards
    );
  }
}
