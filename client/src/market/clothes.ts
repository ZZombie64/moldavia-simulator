import * as THREE from 'three';
import {
  CLERK_NAME,
  CLOTHES_SHOP,
  L,
  OUTFIT,
  clothesShopName,
  fullOutfit,
  gearOf,
  ownsCloth,
  weddingCloth,
  type GangState,
  type Outfit,
  type Role,
} from '@game/shared';
import { makePuppet } from '../characters/puppet';
import { sfx } from '../audio/sfx';
import { panelFoot } from '../ui/keys';
import { Shop, buyButton, type ShopDeps, type ShopPage } from './shop';

// Il bancone del negozio di vestiti: di giorno Franciscu Conturv vende i vestiti coi soldi della cassa della
// banda (deciso da Phil, 15 dicembre: l'armadio del garage mostra solo quelli già comprati). Le regole stanno
// nel server (`buyGear` in server/src/room/shops.ts: di giorno, al bancone); qui c'è solo il catalogo coi prezzi.
// I pezzi si leggono da OUTFIT in shared: se se ne aggiungono, compaiono da soli.
// Prima di comprare si prova (Phil, 26 dicembre): si clicca un vestito e il proprio pupazzo, in mezzo al negozio, ce l'ha
// addosso insieme agli altri provati. Lo vede solo chi compra, e chiudendo torna tutto com'era.

/** il nome di ogni scheda; un pezzo nuovo senza nome qui si vede col suo nome nel codice */
const PART_NAME: Record<string, () => string> = {
  hat: () => L('CAPPELLI', 'HATS', 'GORROS'),
  jacket: () => L('GIACCHE', 'JACKETS', 'CHAQUETAS'),
  shirt: () => L('MAGLIETTE', 'T-SHIRTS', 'CAMISETAS'),
  pants: () => L('PANTALONI', 'TROUSERS', 'PANTALONES'),
  shoes: () => L('SCARPE', 'SHOES', 'ZAPATOS'),
  extra: () => L('TOCCO FINALE', 'FINISHING TOUCH', 'TOQUE FINAL'),
  neck: () => L('AL COLLO', 'NECK', 'AL CUELLO'),
  hands: () => L('MANI', 'HANDS', 'MANOS'),
};
const hex = (c: [number, number, number]) =>
  `#${c
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, v)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

interface ClothesDeps extends ShopDeps {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  role(): Role | null;
}
/** dove sta il pupazzo che prova, e da dove lo si guarda: nel corridoio, col bancone dietro */
const STAND = new THREE.Vector3(CLOTHES_SHOP.x + 3, 0.25, CLOTHES_SHOP.z + 1.15);
const VIEW = new THREE.Vector3(-1, 0, -0.06);

export class ClothesShop extends Shop<ClothesDeps> {
  private part: keyof Outfit = 'jacket';
  /** quello che si prova, sopra a quello che si ha addosso */
  private trying: Partial<Outfit> = {};
  private model: THREE.Object3D | null = null;
  private yaw = 0;
  private spin = 0;

  constructor(d: ClothesDeps, signal: AbortSignal) {
    super('clothes', d, signal);
    const turn = (e: KeyboardEvent, on: number) => {
      if (e.code === 'KeyA') this.spin = -on;
      else if (e.code === 'KeyD') this.spin = on;
    };
    addEventListener('keydown', (e) => this.isOpen && turn(e, 1), { signal });
    addEventListener('keyup', (e) => turn(e, 0), { signal });
    signal.addEventListener('abort', () => this.undress());
  }

  private worn() {
    return fullOutfit(this.d.gang().outfits?.[this.d.selfId]);
  }

  private undress() {
    if (this.model) this.d.scene.remove(this.model);
    this.model = null;
  }

  private dress() {
    this.undress();
    this.model = makePuppet(this.d.role(), true, { ...this.worn(), ...this.trying });
    this.model.position.copy(STAND);
    this.d.scene.add(this.model);
  }

  override show() {
    this.trying = {};
    this.spin = 0;
    // di tre quarti verso chi guarda
    this.yaw = Math.atan2(VIEW.x, VIEW.z) + Math.PI + 0.3;
    super.show();
    this.dress();
  }

  override close() {
    super.close();
    this.undress();
  }

  /** dopo il giocatore: la videocamera guarda il pupazzo, un po' a sinistra (a destra c'è la lista) */
  update(dt: number) {
    if (!this.isOpen || !this.model) return;
    this.yaw += this.spin * dt * 2;
    this.model.rotation.y = this.yaw;
    const { camera } = this.d;
    camera.position.copy(STAND).addScaledVector(VIEW, 2.35);
    camera.position.y += 1.25;
    camera.lookAt(STAND.x, STAND.y + 0.95, STAND.z);
    camera.translateX(0.6);
  }

  protected override press(b: HTMLButtonElement) {
    const { part, look } = b.dataset;
    if (part) {
      this.part = part as keyof Outfit;
      return this.render(true);
    }
    if (b.dataset.undo !== undefined) this.trying = {};
    else if (look) {
      // un altro clic sullo stesso, o su quello che si ha già addosso, lo toglie
      const i = Number(look);
      if (this.trying[this.part] === i || this.worn()[this.part] === i)
        delete this.trying[this.part];
      else this.trying[this.part] = i;
    } else return super.press(b);
    sfx.pickup();
    this.dress();
    this.render();
  }

  protected page(g: GangState): ShopPage {
    const gear = gearOf(g, this.d.selfId);
    const parts = Object.keys(OUTFIT) as (keyof Outfit)[];
    const worn = this.worn();
    const tabs = parts
      .map(
        (p) =>
          `<button data-part="${p}" class="${p === this.part ? 'on' : ''}">${PART_NAME[p]?.() ?? p.toUpperCase()}${this.trying[p] === undefined ? '' : ' •'}</button>`,
      )
      .join('');
    const cards = OUTFIT[this.part]
      .map((o, i) => {
        // quello che c'è già (gratis o comprato) non si vende
        const mine = ownsCloth(gear, this.part, i);
        const swatch = o.color
          ? `<i class="swatch" style="background:${hex(o.color)}"></i>`
          : '<i class="swatch none"></i>';
        const btn = mine
          ? `<button class="buy" disabled>${L('CE L’HAI', 'OWNED', 'LO TIENES')}</button>`
          : buyButton(`vest:${this.part}:${i}`, o, g);
        const cls = this.trying[this.part] === i ? ' try' : worn[this.part] === i ? ' on' : '';
        return `<div class="card${cls}${mine ? ' off' : ''}"><button class="look" data-look="${i}">${swatch}<span><b>${o.name}</b>${o.desc ? `<small>${o.desc}</small>` : ''}${weddingCloth(this.part, i) ? `<small>${L('✓ va bene per i matrimoni', '✓ fine for weddings', '✓ vale para las bodas')}</small>` : ''}</span></button>${btn}</div>`;
      })
      .join('');
    return {
      title: L('VESTITI', 'CLOTHES', 'ROPA'),
      subs: [
        clothesShopName(),
        L(
          `Al bancone ${CLERK_NAME} · quello che compri va nell’armadio del garage`,
          `${CLERK_NAME} at the counter · what you buy goes in the garage wardrobe`,
          `En el mostrador, ${CLERK_NAME} · lo que compras va al armario del garaje`,
        ),
      ],
      tabs,
      cards,
      foot:
        (Object.keys(this.trying).length
          ? `<button data-undo>${L('TOGLI LE PROVE', 'TAKE IT ALL OFF', 'QUITAR LO PROBADO')}</button> `
          : '') +
        panelFoot(
          L(
            'Clicca un vestito per provarlo · A/D gira · E o ESC chiude',
            'Click a garment to try it on · A/D rotates · E or ESC closes',
            'Haz clic en una prenda para probártela · A/D gira · E o ESC cierra',
          ),
        ),
    };
  }
}
