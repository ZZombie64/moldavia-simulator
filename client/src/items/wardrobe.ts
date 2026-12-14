import * as THREE from 'three';
import {
  WEAPONS,
  GEAR_LEVELS,
  NO_OUTFIT,
  OUTFIT,
  RANKS,
  TOOLS,
  TOOL_IDS,
  gearOf,
  offerOf,
  ownsCloth,
  rankOf,
  toolSlots,
  weaponOf,
  type GangState,
  type GearLine,
  type Outfit,
  type Role,
  type ToolId,
  type Weapon,
} from '@game/shared';
import { sfx } from '../audio/sfx';
import { makePuppet } from '../characters/puppet';

// L'armadio del garage: il negozio di ognuno, solo di giorno. Coi soldi della cassa si comprano
// vestiti, borse, attrezzi e (l'Armato) la doppietta; gli attrezzi comprati si scelgono uno a uno
// quelli da portare alla cintura. Mentre è aperto la videocamera gira attorno al proprio pupazzo, e i
// vestiti si provano prima di comprarli: al server va solo quello che è già proprio.

const PARTS: [keyof Outfit, string][] = [
  ['hat', 'In testa'],
  ['jacket', 'Giacca'],
  ['pants', 'Pantaloni'],
  ['shoes', 'Scarpe'],
  ['extra', 'Tocco finale'],
];
const TABS = [
  ['vestiti', 'VESTITI'],
  ['borse', 'BORSE'],
  ['attrezzi', 'ATTREZZI'],
  ['armi', 'ARMI'],
] as const;
type Tab = (typeof TABS)[number][0];

export function createWardrobe(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  d: {
    selfId: string;
    role: Role | null;
    gang(): GangState;
    wear(o: Outfit): void;
    buy(id: string): void;
    equip(tools: ToolId[]): void;
    arm(weapon: Weapon): void;
    /** quanto spazio c'è da un punto in una direzione, fino a max (muri, mobili, la macchina) */
    room(from: THREE.Vector3, dir: THREE.Vector3, max: number): number;
  },
  signal: AbortSignal,
) {
  const worn = () => d.gang().outfits?.[d.selfId] ?? NO_OUTFIT;
  const gear = () => gearOf(d.gang(), d.selfId);
  let outfit: Outfit = { ...worn() };
  let open = false;
  let tab: Tab = 'vestiti';
  let model: THREE.Object3D | null = null;
  const at = new THREE.Vector3();
  let yaw = 0;
  let spin = 0;

  const panel = document.createElement('div');
  panel.id = 'wardrobe';
  panel.className = 'hidden';
  document.body.appendChild(panel);
  signal.addEventListener('abort', () => {
    panel.remove();
    if (model) scene.remove(model);
  });

  const rebuild = () => {
    if (model) scene.remove(model);
    model = makePuppet(d.role, true, outfit);
    model.position.copy(at);
    scene.add(model);
  };

  /** bottone per comprare: prezzo, o perché non si può ancora */
  const buyBtn = (id: string) => {
    const o = offerOf(gear(), id);
    if (!o) return '';
    if (o.owned) return '<i class="have">CE L’HAI</i>';
    const locked = rankOf(d.gang()) < o.rank;
    if (locked) return `<i class="lock">grado: ${RANKS[o.rank]!.name}</i>`;
    return `<button class="buy" data-buy="${id}" ${d.gang().money < o.price ? 'disabled' : ''}>${o.price} lei</button>`;
  };
  const card = (name: string, desc: string, right: string, cls = '') =>
    `<div class="card ${cls}"><div><b>${name}</b><small>${desc}</small></div>${right}</div>`;
  const line = (kind: GearLine) => {
    const lv = gear()[kind];
    return GEAR_LEVELS[kind]
      .map((l, i) =>
        card(
          l.name,
          l.desc,
          i < lv
            ? '<i class="have">CE L’HAI</i>'
            : i === lv
              ? buyBtn(kind)
              : '<i class="lock">dopo</i>',
          i < lv ? 'on' : i > lv ? 'off' : '',
        ),
      )
      .join('');
  };

  const body: Record<Tab, () => string> = {
    vestiti: () =>
      PARTS.map(([k, label]) => {
        const mine = ownsCloth(gear(), k, outfit[k]);
        return (
          `<div class="row"><span class="lbl">${label}</span><button data-k="${k}" data-d="-1">‹</button>` +
          `<span class="val">${OUTFIT[k][outfit[k]]!.name}</span><button data-k="${k}" data-d="1">›</button>` +
          `<span class="pay">${mine ? '' : buyBtn(`vest:${k}:${outfit[k]}`)}</span></div>`
        );
      }).join(''),
    borse: () =>
      `<p class="lbl">Borse</p>${line('borse')}<p class="lbl">Scarpe</p>${line('suole')}`,
    attrezzi: () => {
      const g = gear();
      return (
        `<p class="sub">Alla cintura stanotte: ${g.equip.length}/${toolSlots(g)}</p>` +
        TOOL_IDS.map((t) => {
          const has = g.tools.includes(t);
          const on = g.equip.includes(t);
          const full = !on && g.equip.length >= toolSlots(g);
          return card(
            TOOLS[t].name,
            TOOLS[t].desc,
            has
              ? `<button class="buy" data-tool="${t}" ${full ? 'disabled' : ''}>${on ? 'POSA' : 'PORTA'}</button>`
              : buyBtn(`tool:${t}`),
            on ? 'on' : '',
          );
        }).join('') +
        `<p class="lbl">Cintura</p>${line('cintura')}`
      );
    },
    armi: () => {
      const o = offerOf(gear(), 'fucile')!;
      const now = weaponOf(gear());
      const pick = (w: Weapon) =>
        now === w
          ? '<i class="have">STANOTTE</i>'
          : `<button class="buy" data-arm="${w}">PORTA</button>`;
      return (
        '<p class="sub">Se ne porta una sola a notte: si sceglie qui, di giorno.</p>' +
        card(
          'Pistola',
          `Dell’Armato: ${WEAPONS.pistola.ammo} colpi a notte`,
          pick('pistola'),
          now === 'pistola' ? 'on' : '',
        ) +
        card(
          o.name,
          o.desc,
          o.owned ? pick('fucile') : buyBtn('fucile'),
          now === 'fucile' ? 'on' : '',
        ) +
        '<p class="sub">Di notte, con le mani libere: Q la tira fuori, clic spara.</p>'
      );
    },
  };
  const render = () => {
    const g = d.gang();
    const r = rankOf(g);
    const next = RANKS[r + 1];
    panel.innerHTML =
      `<h2>ARMADIO</h2><p class="sub">CASSA ${g.money} LEI · ${RANKS[r]!.name}` +
      `${next ? ` (altri ${next.at - (g.earned ?? 0)} lei rubati e siete «${next.name}»)` : ''}</p>` +
      `<div class="tabs">${TABS.map(([id, name]) => `<button data-tab="${id}" class="${id === tab ? 'on' : ''}">${name}</button>`).join('')}</div>` +
      `<div class="body">${body[tab]()}</div><p class="foot">A/D gira · E o ESC chiude</p>`;
  };
  /** si manda solo un vestito tutto proprio */
  const send = () => {
    const g = gear();
    const w = worn();
    if (!PARTS.every(([k]) => ownsCloth(g, k, outfit[k]))) return;
    if (PARTS.some(([k]) => w[k] !== outfit[k])) d.wear(outfit);
  };
  panel.addEventListener(
    'click',
    (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      const { k, d: step, buy, tool, arm, tab: to } = b.dataset;
      if (to) tab = to as Tab;
      else if (buy) {
        sfx.stash();
        return d.buy(buy);
      } else if (arm) {
        sfx.cock(arm === 'fucile');
        return d.arm(arm as Weapon);
      } else if (tool) {
        const eq = gear().equip;
        sfx.pickup();
        return d.equip(
          eq.includes(tool as ToolId) ? eq.filter((t) => t !== tool) : [...eq, tool as ToolId],
        );
      } else if (k) {
        const part = k as keyof Outfit;
        const n = OUTFIT[part].length;
        outfit = { ...outfit, [part]: (outfit[part] + Number(step) + n) % n };
        rebuild();
        send();
      }
      render();
    },
    { signal },
  );
  addEventListener(
    'keydown',
    (e) => {
      if (!open) return;
      if (e.code === 'KeyA') spin = -1;
      if (e.code === 'KeyD') spin = 1;
    },
    { signal },
  );
  addEventListener('keyup', (e) => (e.code === 'KeyA' || e.code === 'KeyD') && (spin = 0), {
    signal,
  });

  return {
    get isOpen() {
      return open;
    },
    /** la banda è cambiata (ho comprato qualcosa, o l'ha fatto un altro): prezzi e cassa nuovi */
    refresh() {
      if (!open) return;
      send();
      const y = panel.querySelector('.body')?.scrollTop ?? 0;
      render();
      panel.querySelector('.body')!.scrollTop = y;
    },
    /** si apre col pupazzo dove sta il giocatore, girato verso l'armadio */
    open(feet: THREE.Vector3, facing: number) {
      open = true;
      outfit = { ...worn() };
      at.copy(feet);
      yaw = facing;
      panel.classList.remove('hidden');
      document.exitPointerLock?.();
      render();
      rebuild();
    },
    close() {
      open = false;
      panel.classList.add('hidden');
      if (model) scene.remove(model);
      model = null;
    },
    /** dopo il giocatore: la videocamera guarda il proprio pupazzo, un po' di lato */
    update(dt: number) {
      if (!open || !model) return;
      yaw += spin * dt * 2;
      model.rotation.y = yaw + Math.PI;
      // non dentro la macchina sul ponte, né nei mobili
      const eye = new THREE.Vector3(at.x, at.y + 1.25, at.z);
      const out = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const dist = Math.max(1.2, d.room(eye, out, 2.6) - 0.3);
      camera.position.set(at.x + Math.sin(yaw) * dist, at.y + 1.25, at.z + Math.cos(yaw) * dist);
      camera.lookAt(at.x, at.y + 0.95, at.z);
      // il pupazzo un po' a sinistra: a destra c'è la lista
      camera.translateX(0.6);
    },
  };
}
