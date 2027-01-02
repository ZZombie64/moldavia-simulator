import type * as THREE from 'three';
import { CITY_SEED, L, NAVI_SHORE_X, gangSeed, type GangState } from '@game/shared';
import type { Loot } from '../../items/loot';
import type { Net } from '../../net/net';
import type { City } from '../../world/city/city';
import { NAVI_PAGE, drawNavi } from '../map/navi';
import { createPen, type Pen } from '../map/pen';
import { QUARTER_PAGE, drawQuarter } from '../map/quarter';
import { drawMarks, drawTips, type MapMarks } from '../map/sheet';
import {
  shiftMarks,
  shiftTipsHtml,
  tipsFor,
  tipsHtml,
  wishHtml,
  weddingHtml,
  weddingMark,
  weddingTag,
} from '../map/tips';

/** il seme del bottino della notte che viene (come lo calcola il server) */
const lootSeedFor = (gang: GangState) => gangSeed(CITY_SEED, gang);

/** la legenda: solo quello che adesso c'è sulla carta; il resto ha il nome scritto accanto */
const keyHtml = (has: { mates: boolean; radio: boolean; tips: boolean; lost: boolean }) =>
  [
    ['you', L('tu', 'you', 'tú'), true],
    ['mate', L('compagni', 'mates', 'tu banda'), has.mates],
    ['car', L('macchina', 'car', 'coche'), true],
    ['cop', L('milizia', 'police', 'milicia'), has.radio],
    ['lost', L('vi cercano qui', 'they’re looking here', 'os buscan aquí'), has.lost],
    ['open', L('stanotte si entra', 'open tonight', 'abierto esta noche'), true],
    ['tip', L('soffiata', 'tip', 'chivatazo'), has.tips],
  ]
    .filter(([, , on]) => on)
    .map(
      ([c, s]) =>
        `<li><i class="${c}">${{ tip: 'A', cop: '★', lost: '?' }[c as string] ?? ''}</i>${s}</li>`,
    )
    .join('');

/**
 * La cartina in mano: un foglio di carta sullo schermo, nitido come l'inventario (nella ripresa a 240 righe numeri e
 * nomi non si leggevano), e accanto l'elenco delle soffiate. Due fogli: il quartiere e, passata la riva del lago, Navi.
 */
export function createPaperMap({
  net,
  city,
  loot,
  isDay,
  heist,
}: {
  net: Net;
  city: City;
  loot: Loot;
  isDay: boolean;
  heist: boolean;
}) {
  const gang = net.lobby.gang;
  let seed = isDay ? lootSeedFor(gang) : net.world.lootSeed;
  let tips = tipsFor(gang, seed, loot.apartments());
  /** chi fa la notte a Navi, se lo Zio Tolea l'ha detto */
  let shifts = shiftMarks(gang, seed);
  const notes = document.getElementById('map-notes')!;
  const sheet = document.getElementById('paper-map')!;
  const [still, live] = sheet.querySelectorAll('canvas') as unknown as [
    HTMLCanvasElement,
    HTMLCanvasElement,
  ];
  const key = sheet.querySelector('ul')!;
  let shown = false;
  let navi = false;
  let pen: Pen | undefined;
  let width = 0;
  let keyed = '';

  /** il disegno fermo: quando la si apre, si cambia foglio o cambia la finestra */
  function drawStill() {
    width = still.clientWidth;
    const points = width * Math.min(2, Math.max(1, devicePixelRatio));
    const page = navi ? NAVI_PAGE : QUARTER_PAGE;
    const base = createPen(still, page, points);
    const now = isDay ? net.lobby.gang : gang;
    const drawing = navi
      ? drawNavi(base, { seed, heist })
      : drawQuarter(base, city, { seed, bridge: !!now.bridge || heist });
    let after = drawTips(base, drawing, tips, navi ? 11 : 10.5);
    if (!navi && !heist) after = drawTips(base, after, weddingMark(seed), 10.5, weddingTag);
    if (navi)
      drawTips(
        base,
        after,
        shifts.map((s) => ({ apt: { id: s.apt } })),
        11,
        (i) => String(i + 1),
      );
    pen = createPen(live, page, points);
  }

  function show(on: boolean, inNavi: boolean) {
    if (on === shown && inNavi === navi) return;
    [shown, navi] = [on, inNavi];
    sheet.classList.toggle('hidden', !on);
    notes.classList.toggle(
      'hidden',
      !on || !(tips.length || shifts.length || weddingMark(seed).length),
    );
    sheet.classList.toggle('navi', inNavi);
    if (!on) return;
    drawStill();
    notes.querySelector('div')!.innerHTML =
      tipsHtml(tips, isDay ? net.lobby.gang : gang) +
      wishHtml(net.lobby.gang, seed, loot.apartments()) +
      weddingHtml(seed) +
      shiftTipsHtml(shifts);
    // con tante soffiate, o con la finestra bassa, il foglietto si stringe; poi se ne va l'elenco della roba
    notes.classList.remove('many', 'low');
    const text = notes.querySelector('div')!;
    text.style.zoom = '';
    // 6 px cadono nel bordo vuoto in fondo al foglio, non sul testo
    const over = () => notes.scrollHeight > notes.clientHeight + 6;
    for (const c of ['many', 'low']) if (over()) notes.classList.add(c);
    // tutto insieme (undici soffiate, sigilli, vicini svegli, turni, matrimonio): un filo più piccolo, mai fuori dal foglio
    for (let z = 0.97; over() && z > 0.7; z -= 0.03) text.style.zoom = String(z);
  }

  return {
    get visible() {
      return shown;
    },
    /** di giorno le soffiate cambiano con gli acquisti: si rileggono quando la si apre */
    refresh() {
      seed = lootSeedFor(net.lobby.gang);
      tips = tipsFor(net.lobby.gang, seed, loot.apartments());
      shifts = shiftMarks(net.lobby.gang, seed);
    },
    /** la tira su e giù, e scambia il foglio passata la riva del lago */
    raise(open: boolean, awake: boolean, feet: THREE.Vector3) {
      show(open && awake, feet.x > NAVI_SHORE_X);
    },
    draw(m: MapMarks & { radio: boolean }, t: number) {
      if (still.clientWidth !== width) drawStill();
      pen!.clear();
      drawMarks(pen!, m, t, navi ? 6.4 : 5);
      const html = keyHtml({
        mates: !!m.mates.length,
        radio: m.radio,
        lost: !!m.lost.length,
        tips: !!(tips.length || shifts.length),
      });
      if (html !== keyed) key.innerHTML = keyed = html;
    },
    dispose() {
      notes.classList.add('hidden');
      sheet.classList.add('hidden');
    },
  };
}
