import * as THREE from 'three';
import { L, CAR_PAINTS, LIFT, type GarageState } from '@game/shared';
import type { Act } from './device';

type Tab = 'colore' | 'upgrade';
const TABS: [Tab, () => string][] = [
  ['colore', () => L('COLORE', 'PAINT')],
  ['upgrade', () => 'UPGRADE'],
];
/** distanza della videocamera dalla macchina mentre il pannello è aperto */
const ORBIT = 3.7;
/** ogni quanto al massimo si chiede qualcosa al server (ms) */
const RETRY_MS = 400;

interface WorkshopDeps {
  act: Act;
  state(): GarageState;
  /** vernice di adesso (indice in CAR_PAINTS; 0 = scassata) */
  paint(): number;
  /** il materasso è sul tetto */
  mattress(): boolean;
}

/** Il pannello dell'officina: la videocamera gira attorno alla macchina sul ponte, a destra il foglio. */
export class Workshop {
  private opened = false;
  private tab: Tab = 'colore';
  private yaw = 0;
  private spin = 0;
  private askedAt = -Infinity;
  private readonly panel = document.createElement('div');

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly d: WorkshopDeps,
  ) {
    this.panel.id = 'workshop';
    this.panel.className = 'hidden';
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

  get isOpen() {
    return this.opened;
  }

  /** from: dove sta chi lo apre, la videocamera parte dalla sua parte */
  open(from: THREE.Vector3) {
    this.opened = true;
    this.spin = 0;
    this.yaw = Math.atan2(from.x - LIFT.x, from.z - LIFT.z);
    this.panel.classList.remove('hidden');
    document.exitPointerLock?.();
    this.render();
  }

  close() {
    this.opened = false;
    this.panel.classList.add('hidden');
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
    const { x, z } = LIFT;
    this.camera.position.set(
      x + Math.sin(this.yaw) * ORBIT,
      1.55 + lift * 0.6,
      z + Math.cos(this.yaw) * ORBIT,
    );
    this.camera.lookAt(x, 0.75 + lift, z);
    // la macchina un po' a sinistra: a destra c'è il foglio
    this.camera.translateX(1.2);
  }

  private onClick(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    const { tab, paint, lift, bed } = b.dataset;
    if (tab) {
      this.tab = tab as Tab;
      return this.render();
    }
    if (performance.now() - this.askedAt < RETRY_MS) return;
    this.askedAt = performance.now();
    if (paint !== undefined) this.d.act({ do: 'paint', paint: Number(paint) });
    if (lift) this.d.act({ do: 'lift', up: !this.d.state().up });
    if (bed) this.d.act({ do: 'mattress', on: !this.d.mattress() });
  }

  private render() {
    const tabs = TABS.map(
      ([id, name]) =>
        `<button data-tab="${id}" class="${id === this.tab ? 'on' : ''}">${name()}</button>`,
    ).join('');
    const body = this.tab === 'colore' ? this.colors() : this.upgrades();
    const lift = this.d.state().up
      ? L('ABBASSA IL PONTE', 'LOWER THE LIFT')
      : L('SOLLEVA LA MACCHINA', 'RAISE THE CAR');
    this.panel.innerHTML =
      L(
        '<h2>OFFICINA</h2><p class="sub">La macchina è di tutta la banda.</p>',
        '<h2>WORKSHOP</h2><p class="sub">The car belongs to the whole gang.</p>',
      ) +
      `<div class="tabs">${tabs}</div><div class="body">${body}</div>` +
      `<button class="buy wide" data-lift="1">${lift}</button>` +
      L(
        '<p class="foot">A/D gira · E o ESC chiude</p>',
        '<p class="foot">A/D rotates · E or ESC closes</p>',
      );
  }

  private colors() {
    const now = this.d.paint();
    // la 0 è la macchina scassata: non si sceglie, si vede solo finché è così
    const wreck =
      now === 0
        ? `<p class="sub">${L(
            'Adesso è scassata: ruggine, botte e una portiera rossa. Verniciandola torna bella, tutta di un colore.',
            'Right now it’s a wreck: rust, dents and a red door. Paint it and it comes out nice, all one colour.',
          )}</p>`
        : '';
    const paints = CAR_PAINTS.map(({ name, color }, i) => {
      if (i === 0) return '';
      const css = `rgb(${color.map((c) => Math.round(c * 255)).join(',')})`;
      const right =
        i === now
          ? L('<i class="have">È QUESTO</i>', '<i class="have">THIS ONE</i>')
          : `<button class="buy" data-paint="${i}">${L('VERNICIA', 'PAINT IT')}</button>`;
      return (
        `<div class="card ${i === now ? 'on' : ''}">` +
        `<span class="swatch" style="background:${css}"></span><b>${name}</b>${right}</div>`
      );
    }).join('');
    const on = this.d.mattress();
    const bed =
      `<div class="card"><b>${L('Materasso sul tetto', 'Mattress on the roof')}</b>` +
      `<button class="buy" data-bed="1">${on ? L('TOGLI', 'TAKE OFF') : L('RIMETTI', 'PUT BACK')}</button></div>`;
    return wreck + paints + bed;
  }

  /** vuota apposta: gli upgrade dell'auto arrivano dopo (docs/tabella-di-marcia.md) */
  private upgrades() {
    return L(
      '<p class="empty">Ancora niente da montare.<br />I pezzi arriveranno.</p>',
      '<p class="empty">Nothing to fit yet.<br />The parts will come.</p>',
    );
  }
}
