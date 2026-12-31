import * as THREE from 'three';
import {
  CITY_SEED,
  L,
  GEAR_LEVELS,
  gangSeed,
  lackText,
  partyVilla,
  weddingLack,
  fullOutfit,
  OUTFIT,
  RANKS,
  refillPrice,
  TOOLS,
  TOOL_IDS,
  isMarketTool,
  gearOf,
  offerOf,
  lockOf,
  ownsCloth,
  rankOf,
  toolSlots,
  weaponOf,
  weaponsOf,
  type GangState,
  type GearLine,
  type Outfit,
  type Role,
  type ToolId,
  type Weapon,
} from '@game/shared';
import { priceAndLock } from '../ui/price';
import { keysText, panelFoot } from '../ui/keys';
import { sfx } from '../audio/sfx';
import { wearBar } from '../ui/screens';
import { makePuppet } from '../characters/puppet';
// chi vende i vestiti (a parte: le righe sopra cambiano spesso)
import { CLERK_NAME, DEALER_NAME } from '@game/shared';

// L'armadio del garage: il negozio di ognuno, solo di giorno. Coi soldi della cassa si comprano
// borse e attrezzi; gli attrezzi comprati si scelgono uno a uno quelli da portare alla cintura. La doppietta
// la vende il venditore d'armi, nel garage aperto del palazzo 12 (Davide, 16 dicembre): qui si vede solo che arma porti. I vestiti si comprano da Franciscu, al negozio di vestiti sul viale (deciso da
// Phil, 15 dicembre): qui si scelgono solo fra quelli già propri. Lo stesso foglio, solo coi vestiti, si apre nel
// camerino del negozio (market/booth.ts). Mentre è aperto la videocamera gira
// attorno al proprio pupazzo.

const PARTS: [keyof Outfit, () => string][] = [
  ['hat', () => L('In testa', 'On your head', 'En la cabeza')],
  ['jacket', () => L('Giacca', 'Jacket', 'Chaqueta')],
  ['shirt', () => L('Maglietta', 'T-shirt', 'Camiseta')],
  ['pants', () => L('Pantaloni', 'Trousers', 'Pantalones')],
  ['shoes', () => L('Scarpe', 'Shoes', 'Zapatos')],
  ['extra', () => L('Tocco finale', 'Finishing touch', 'Toque final')],
  ['neck', () => L('Al collo', 'Round your neck', 'Al cuello')],
  ['hands', () => L('Alle mani', 'On your hands', 'En las manos')],
];
const TABS = [
  ['vestiti', () => L('VESTITI', 'CLOTHES', 'ROPA')],
  ['borse', () => L('BORSE', 'BAGS', 'BOLSAS')],
  ['attrezzi', () => L('ATTREZZI', 'TOOLS', 'HERRAMIENTAS')],
  ['armi', () => L('ARMI', 'WEAPONS', 'ARMAS')],
] as const;
type Tab = (typeof TABS)[number][0];

export function createWardrobe(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  d: {
    selfId: string;
    role(): Role | null;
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
  const worn = () => fullOutfit(d.gang().outfits?.[d.selfId]);
  const gear = () => gearOf(d.gang(), d.selfId);
  let outfit: Outfit = { ...worn() };
  let open = false;
  let tab: Tab = 'vestiti';
  /** nel camerino del negozio: solo i vestiti */
  let booth = false;
  let model: THREE.Object3D | null = null;
  const at = new THREE.Vector3();
  let yaw = 0;
  /** da dove guarda la videocamera: ferma, gira solo il pupazzo, così si vede anche la schiena */
  let view = 0;
  let spin = 0;

  const panel = document.createElement('div');
  panel.id = 'wardrobe';
  panel.className = 'foglio hidden';
  document.body.appendChild(panel);
  signal.addEventListener('abort', () => {
    panel.remove();
    if (model) scene.remove(model);
  });

  const rebuild = () => {
    if (model) scene.remove(model);
    model = makePuppet(d.role(), true, outfit);
    model.position.copy(at);
    scene.add(model);
  };

  /** stanotte c'è un matrimonio: con quello che hai addosso adesso ci passi o no, e cosa manca */
  const wedding = () => {
    const apt = partyVilla(gangSeed(CITY_SEED, d.gang()));
    if (!apt) return '';
    const lack = weddingLack(outfit);
    return `<p class="nozze${lack.length ? '' : ' ok'}">${
      lack.length
        ? L(
            `Stanotte c’è un matrimonio. ✗ Così non passi da invitato: ti serve ${lackText(lack)}.`,
            `There’s a wedding tonight. ✗ You won’t pass for a guest: you need ${lackText(lack)}.`,
            `Esta noche hay una boda. ✗ Así no pasas por invitado: te hace falta ${lackText(lack)}.`,
          )
        : L(
            'Stanotte c’è un matrimonio. ✓ Vestito così passi da invitato.',
            'There’s a wedding tonight. ✓ Dressed like this you pass for a guest.',
            'Esta noche hay una boda. ✓ Vestido así pasas por invitado.',
          )
    }</p>`;
  };
  const HAVE = () => `<i class="have">${L('CE L’HAI', 'OWNED', 'LO TIENES')}</i>`;
  /** bottone per comprare: prezzo, o perché non si può ancora */
  const buyBtn = (id: string) => {
    const o = offerOf(gear(), id);
    if (!o) return '';
    if (o.owned) return HAVE();
    const lock = o.refill ? null : lockOf(d.gang(), o);
    if (lock) return `<i class="lock">${priceAndLock(o.price, lock)}</i>`;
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
            ? HAVE()
            : i === lv
              ? buyBtn(kind)
              : `<i class="lock">${priceAndLock(l.price, L('dopo', 'later', 'después'))}</i>`,
          i < lv ? 'on' : i > lv ? 'off' : '',
        ),
      )
      .join('');
  };

  const body: Record<Tab, () => string> = {
    vestiti: () =>
      wedding() +
      PARTS.map(([k, label]) => {
        // solo i vestiti già propri: quanti ce ne sono per questo pezzo
        const have = OUTFIT[k].filter((_, i) => ownsCloth(gear(), k, i)).length;
        return (
          `<div class="row"><span class="lbl">${label()}</span><button data-k="${k}" data-d="-1">‹</button>` +
          `<span class="val">${OUTFIT[k][outfit[k]]!.name}</span><button data-k="${k}" data-d="1">›</button>` +
          `<span class="pay"><i class="have">${have}/${OUTFIT[k].length}</i></span></div>`
        );
      }).join('') +
      `<p class="lbl">${
        booth
          ? L(
              `Altri vestiti: da ${CLERK_NAME}, al bancone`,
              `More clothes: from ${CLERK_NAME}, at the counter`,
              `Más ropa: con ${CLERK_NAME}, en el mostrador`,
            )
          : L(
              `Altri vestiti: da ${CLERK_NAME}, al negozio di vestiti sul viale (di giorno)`,
              `More clothes: from ${CLERK_NAME}, at the clothes shop on the avenue (by day)`,
              `Más ropa: con ${CLERK_NAME}, en la tienda de ropa de la avenida (de día)`,
            )
      }</p>`,
    borse: () =>
      `<p class="lbl">${L('Borse', 'Bags', 'Bolsas')}</p>${line('borse')}<p class="lbl">${L('Scarpe', 'Shoes', 'Zapatos')}</p>${line('suole')}`,
    attrezzi: () => {
      const g = gear();
      return (
        `<p class="sub">${L('Alla cintura stanotte', 'On your belt tonight', 'En el cinturón esta noche')}: ${g.equip.length}/${toolSlots(g)}</p>` +
        // il salame si compra solo allo Sputnik: qui compare solo quando ce l'hai, per portarlo o posarlo (Davide)
        TOOL_IDS.filter((t) => !isMarketTool(t) || g.tools.includes(t))
          .map((t) => {
            const has = g.tools.includes(t);
            const on = g.equip.includes(t);
            const full = !on && g.equip.length >= toolSlots(g);
            const price = has ? refillPrice(g, t) : 0;
            // consumato: si rimette a nuovo pagando solo quello che manca (il salame, allo Sputnik)
            const refill =
              price && !isMarketTool(t)
                ? `<button class="buy small" data-buy="tool:${t}" ${d.gang().money < price ? 'disabled' : ''}>${L('A NUOVO', 'RENEW', 'RENOVAR')} · ${price} lei</button>`
                : '';
            return card(
              TOOLS[t].name,
              TOOLS[t].desc + wearBar(t, has ? g : undefined),
              has
                ? `<span class="acts"><button class="buy" data-tool="${t}" ${full ? 'disabled' : ''}>${on ? L('POSA', 'LEAVE', 'DEJAR') : L('PORTA', 'TAKE', 'LLEVAR')}</button>${refill}</span>`
                : buyBtn(`tool:${t}`),
              on ? 'on' : '',
            );
          })
          .join('') +
        `<p class="lbl">${L('Cintura', 'Belt', 'Cinturón')}</p>${line('cintura')}`
      );
    },
    armi: () => {
      // se ne porta una sola, a scelta fra quelle che hai (Phil, 16 dicembre): la pistola a piombini ce l'hanno
      // tutti, le altre si comprano da Prigozhin e restano tue
      const g = gear();
      const now = weaponOf(g);
      const have = weaponsOf(g);
      const cards = (['piombini', 'pistola', 'fucile'] as const)
        .map((w) => {
          const o = offerOf(g, w)!;
          const right =
            w === now
              ? `<i class="have">${L('LA PORTI', 'CARRYING', 'LA LLEVAS')}</i>`
              : have.includes(w)
                ? `<button class="buy" data-arm="${w}">${L('PORTA', 'CARRY', 'LLEVAR')}</button>`
                : `<i class="lock">${priceAndLock(o.price, L(`da ${DEALER_NAME}`, `from ${DEALER_NAME}`, `con ${DEALER_NAME}`))}</i>`;
          return card(o.name, o.desc, right, w === now ? 'on' : have.includes(w) ? '' : 'off');
        })
        .join('');
      return (
        `<p class="sub">${L('Se ne porta una sola a notte: scegli quale.', 'You carry only one a night: pick which.', 'Solo se lleva una por noche: elige cuál.')}</p>` +
        cards +
        `<p class="sub">${L(`Le altre si comprano da ${DEALER_NAME}, nel garage aperto del palazzo 12 (di giorno), e restano tue.`, `The others are sold by ${DEALER_NAME}, in the open garage of block 12 (by day), and stay yours.`, `Las demás las vende ${DEALER_NAME}, en el garaje abierto del bloque 12 (de día), y se quedan para ti.`)}</p>` +
        `<p class="sub">${keysText(L('Di notte, con le mani libere: Q la tira fuori, clic spara.', 'At night, with your hands free: Q draws it, click shoots.', 'De noche, con las manos libres: Q la saca, clic dispara.'))}</p>`
      );
    },
  };
  const render = () => {
    const g = d.gang();
    const r = rankOf(g);
    const next = RANKS[r + 1];
    panel.innerHTML =
      `<h2>${booth ? L('CAMERINO', 'FITTING ROOM', 'PROBADOR') : L('ARMADIO', 'WARDROBE', 'ARMARIO')}</h2><p class="cassa">${L('CASSA DELLA BANDA', 'GANG CASH', 'CAJA DE LA BANDA')} ${g.money} LEI</p><p class="sub">${RANKS[r]!.name}` +
      `${next ? L(` (altri ${next.at - (g.earned ?? 0)} lei rubati e siete «${next.name}»)`, ` (steal ${next.at - (g.earned ?? 0)} more lei and you’re “${next.name}”)`, ` (robad otros ${next.at - (g.earned ?? 0)} lei y seréis «${next.name}»)`) : ''}</p>` +
      (booth
        ? ''
        : `<div class="tabs">${TABS.map(([id, name]) => `<button data-tab="${id}" class="${id === tab ? 'on' : ''}">${name()}</button>`).join('')}</div>`) +
      `<div class="body">${body[tab]()}</div><p class="foot">${panelFoot(L('A/D gira · E o ESC chiude', 'A/D rotates · E or ESC closes', 'A/D gira · E o ESC cierra'))}</p>`;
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
        // si salta quello che non è ancora proprio: si compra al negozio di vestiti
        let i = outfit[part];
        for (let t = 0; t < n; t++) {
          i = (i + Number(step) + n) % n;
          if (ownsCloth(gear(), part, i)) break;
        }
        outfit = { ...outfit, [part]: i };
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
    /** si apre col pupazzo dove sta il giocatore, girato verso l'armadio; `inBooth`: nel camerino, coi soli vestiti */
    open(feet: THREE.Vector3, facing: number, inBooth = false) {
      open = true;
      booth = inBooth;
      if (booth) tab = 'vestiti';
      outfit = { ...worn() };
      at.copy(feet);
      yaw = view = facing;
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
      const out = new THREE.Vector3(Math.sin(view), 0, Math.cos(view));
      const dist = Math.max(1.2, d.room(eye, out, 2.6) - 0.3);
      camera.position.set(at.x + Math.sin(view) * dist, at.y + 1.25, at.z + Math.cos(view) * dist);
      camera.lookAt(at.x, at.y + 0.95, at.z);
      // il pupazzo un po' a sinistra: a destra c'è la lista
      camera.translateX(0.6);
    },
  };
}
