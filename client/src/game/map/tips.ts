import {
  CASHIER_NAME,
  GARAGE_INFO,
  ITEMS,
  itemValue,
  L,
  NAVI_VILLAS,
  wishPrice,
  garageOf,
  hasKind,
  hashSeed,
  inNavi,
  isVilla,
  rollApartment,
  tl,
  upgradeLevel,
  villaAway,
  villaId,
  type GangState,
  outingText,
  partyVilla,
  weddingRule,
  shiftTips,
} from '@game/shared';
import type { ApartmentInfo } from '../../world/apartments/apartment';
import { BUILDINGS, buildingNumber, doorNumber } from '../../world/city/plan';

// Le soffiate del portinaio: quali case, che lettera hanno sulla carta e come si scrivono nell'elenco.

/**
 * Le case più ricche della prossima notte (o di quella in corso): quante ne dice il portinaio. Le villette sono più
 * ricche di tutto, ma il portinaio sta nelle palazzine [deciso da Davide, 18 dicembre]: al più una villetta (aperta)
 * fra le soffiate, e nessuna se la soffiata è una sola
 */
export function tipsFor(gang: GangState, lootSeed: number, apartments: ApartmentInfo[]) {
  const n = ([1, 3, 5, 8][upgradeLevel(gang, 'soffiate')] ?? 1) + GARAGE_INFO[garageOf(gang)].tips;
  let villas = n > 1 ? 1 : 0;
  const best = apartments
    .filter((a) => !gang.sealed?.[a.id] && !villaAway(lootSeed, a.id))
    // di Navi il portinaio parla solo se stanotte il ponte è pagato: se no non ci si arriva
    .filter((a) => gang.bridge || !inNavi(a.id))
    .map((a) => {
      const roll = rollApartment(lootSeed, a.id);
      const value = roll.items.reduce((s, i) => s + itemValue(i.id, i.kind), 0);
      return {
        apt: a,
        value,
        kinds: roll.items.map((i) => i.kind),
        resident: roll.resident,
        awake: roll.awake,
        // le soffiate dicono sempre se hanno un'arma e se c'è il cane (deciso da Phil, 16 dicembre)
        armed: roll.armed,
        dog: roll.traps.includes('cane'),
        /** il figlio grande è al bar, e torna */
        son: !!roll.family?.some((f) => f.kind === 'figlio'),
      };
    })
    .sort((a, b) => b.value - a.value)
    .filter((t) => !isVilla(t.apt.id) || villas-- > 0)
    .slice(0, n);
  // quelle dello stesso palazzo in fila: sulla carta fanno un cartellino solo (A B C) e nell'elenco un gruppo
  const first = (t: (typeof best)[number]) =>
    best.findIndex((o) => houseOf(o.apt.id) === houseOf(t.apt.id));
  return [...best].sort((a, b) => first(a) - first(b) || b.value - a.value);
}

/** il palazzo (o la villetta) di un appartamento, dal suo id */
export const houseOf = (id: string) => Number(/^a(\d+)/.exec(id)?.[1] ?? -1);

export type Tip = ReturnType<typeof tipsFor>[number];

/** la lettera della soffiata, uguale sulla mappa e nell'elenco */
export const tipLetter = (i: number) => 'ABCDEFGHIJKL'[i] ?? '';

const flatOf = (id: string) => {
  const [, f, s] = /^a\d+-(\d+)-([LRV])$/.exec(id) ?? [];
  return { floor: Number(f), side: s };
};

/** «palazzo 7»: il numero scritto sul muro */
function aptHouse(id: string) {
  const b = houseOf(id);
  if (flatOf(id).side === 'V') {
    const navi = NAVI_VILLAS.findIndex((n) => n === b) + 1;
    if (navi)
      return L(`villetta V${navi} di Navi`, `cottage V${navi} in Navi`, `chalé V${navi} de Navi`);
    // le villette non hanno un numero sul muro: si chiamano col loro numero nella pianta (k1…k6)
    const k = BUILDINGS.find((x) => x.bi === b)?.id.slice(1) ?? '';
    return L(`villetta ${k}`, `cottage ${k}`, `chalé ${k}`);
  }
  const bn = buildingNumber(b);
  if (inNavi(id))
    return L(`palazzo ${bn} di Navi`, `building ${bn} in Navi`, `bloque ${bn} de Navi`);
  return L(`palazzo ${bn}`, `building ${bn}`, `bloque ${bn}`);
}
/** «int. 5 · 3° piano sin.»: il numero scritto sulla porta. Una villetta non ne ha */
function aptFlat(id: string) {
  const { floor, side } = flatOf(id);
  if (side === 'V') return '';
  const dn = doorNumber(floor, side === 'L' ? -1 : 1);
  return L(
    `int. ${dn} · ${floor ? `${floor}° piano` : 'piano terra'} ${side === 'L' ? 'sin.' : 'des.'}`,
    `flat ${dn} · ${floor ? `floor ${floor}` : 'ground'} ${side === 'L' ? 'left' : 'right'}`,
    `piso ${dn} · ${floor ? `planta ${floor}` : 'baja'} ${side === 'L' ? 'izq.' : 'der.'}`,
  );
}
/** Stanotte c'è un matrimonio: lo sa tutto il quartiere, non è una soffiata. Dove, come ci si veste, cosa c'è */
export const weddingMark = (lootSeed: number) => {
  const apt = partyVilla(lootSeed);
  return apt ? [{ apt: { id: apt } }] : [];
};
/** com'è scritto sulla carta (al più cinque lettere: una riga sola) */
export const weddingTag = () => L('NOZZE', 'PARTY', 'BODA');
export function weddingHtml(lootSeed: number) {
  const apt = partyVilla(lootSeed);
  if (!apt) return '';
  return `<h3>${L('STANOTTE C’È UN MATRIMONIO', 'THERE’S A WEDDING TONIGHT', 'ESTA NOCHE HAY UNA BODA')}</h3><p class="boda"><strong>${aptHouse(apt)}</strong>. ${L(
    `Per passare da invitato: ${weddingRule()}. Se non ce l’hai, c’è uno stender accanto al tendone.`,
    `To pass for a guest: ${weddingRule()}. If you have none, there’s a rack beside the tent.`,
    `Para pasar por invitado: ${weddingRule()}. Si no tienes, hay un perchero junto a la carpa.`,
  )}</p>`;
}

/** entro quando la vuole Filipp */
export const wishTime = (nights: number) =>
  nights > 1
    ? L(`entro ${nights} notti`, `within ${nights} nights`, `en ${nights} noches`)
    : nights
      ? L('entro stanotte', 'by tonight', 'esta noche')
      : L('oggi è l’ultimo giorno', 'today is the last day', 'hoy es el último día');

/**
 * La cosa che cerca Filipp (shared/src/wish.ts), e una casa dove stanotte ce n'è una: una palazzina se c'è, se no una
 * villetta; a Navi solo col ponte pagato. È la stessa per tutti e per tutta la notte
 */
export function wishHtml(gang: GangState, lootSeed: number, apartments: ApartmentInfo[]) {
  const { wish } = gang;
  if (!wish) return '';
  const homes = apartments
    .filter((a) => !gang.sealed?.[a.id] && !villaAway(lootSeed, a.id))
    .filter((a) => gang.bridge || !inNavi(a.id))
    .filter((a) => hasKind(rollApartment(lootSeed, a.id), wish.kind))
    .map((a) => a.id);
  const flats = homes.filter((id) => !isVilla(id) && !inNavi(id));
  const from = flats.length ? flats : homes;
  const at = from[hashSeed(lootSeed, 'biglietto') % from.length];
  const name = at && `<strong>${aptHouse(at)}</strong>${isVilla(at) ? '' : `, ${aptFlat(at)}`}`;
  const where = at
    ? L(
        `Stanotte si trova qui: ${name}`,
        `Tonight there’s one here: ${name}`,
        `Esta noche hay aquí: ${name}`,
      )
    : L('Stanotte nessuno sa dove.', 'Nobody knows where tonight.', 'Esta noche nadie sabe dónde.');
  const who = CASHIER_NAME.split(' ')[0]!.toUpperCase();
  return `<h3>${L(`${who} CERCA`, `${who} WANTS`, `${who} BUSCA`)}: ${ITEMS[wish.kind].name.toUpperCase()}</h3><p class="boda">${wishPrice(wish.kind)} lei, ${wishTime(wish.nights)}. ${wish.nights ? where : ''}</p>`;
}

/**
 * Dove i vicini sono ancora svegli: i palazzi del quartiere in fila coi loro numeri («palazzo 3, 7»), poi le villette e
 * Navi col loro nome. Una villetta non ha un numero sul muro: prima veniva fuori «palazzo 0» (Phil, 1 gennaio)
 */
export function hotHouses(hot: Record<string, number>) {
  const numbers: number[] = [];
  const names: string[] = [];
  for (const [key, n] of Object.entries(hot)) {
    const b = Number(key);
    if (!(n > 0)) continue;
    const villa = villaId(b);
    if (isNaviVilla(b) || BUILDINGS.some((x) => x.bi === b && x.id.startsWith('k')))
      names.push(aptHouse(villa));
    else if (!buildingNumber(b)) continue;
    else if (inNavi(`a${b}-0-L`)) names.push(aptHouse(`a${b}-0-L`));
    else numbers.push(buildingNumber(b));
  }
  const list = numbers.sort((a, b) => a - b).join(', ');
  const flats = L(`palazzo ${list}`, `building ${list}`, `bloque ${list}`);
  return [...(list ? [flats] : []), ...names.sort()];
}
const isNaviVilla = (b: number) => NAVI_VILLAS.some((n) => n === b);

/** «a4-2-L» → «palazzo 7, int. 5» */
const aptName = (id: string) =>
  [aptHouse(id), aptFlat(id).split(' · ')[0]].filter(Boolean).join(', ');

/** Le case segnate dalla soffiata dello Zio Tolea sui turni di Navi (shared/src/shifts.ts), se è pagata */
export const shiftMarks = (gang: GangState, lootSeed: number) =>
  gang.shiftTip && gang.bridge ? shiftTips(lootSeed).filter((t) => !gang.sealed?.[t.apt]) : [];
/** l'elenco: dove, da che ora a che ora è vuota, e se resta la moglie */
export function shiftTipsHtml(marks: ReturnType<typeof shiftMarks>) {
  if (!marks.length) return '';
  const rows = marks.map(
    ({ apt, outing }, i) =>
      `<li class="solo"><b>${i + 1}</b><span><span class="flat"><span><strong>${aptHouse(apt)}</strong>, ${aptFlat(apt)}</span></span><small>${outingText(outing)}${outing.wife ? ` · <em>${L('resta la moglie, sveglia', 'the wife stays, awake', 'se queda la mujer, despierta')}</em>` : ''}</small></span></li>`,
  );
  return `<h3>${L('CHI FA LA NOTTE', 'WHO WORKS NIGHTS', 'QUIÉN TRABAJA DE NOCHE')}</h3><ul class="tips">${rows.join('')}</ul>`;
}

const RESIDENT_NAME = tl(
  {
    nonna: 'nonna',
    nonno: 'nonno',
    ubriaco: 'ubriaco',
    padre: 'famiglia',
    madre: 'madre',
    operaio: 'operaio',
    moglie: 'moglie',
    figlio: 'figlio',
  },
  {
    nonna: 'granny',
    nonno: 'grandpa',
    ubriaco: 'drunk',
    padre: 'family',
    madre: 'mother',
    operaio: 'worker',
    moglie: 'wife',
    figlio: 'son',
  },
  {
    nonna: 'abuela',
    nonno: 'abuelo',
    ubriaco: 'borracho',
    padre: 'familia',
    madre: 'madre',
    operaio: 'obrero',
    moglie: 'mujer',
    figlio: 'hijo',
  },
);
/**
 * L'elenco delle soffiate in HTML: lo stesso sulla lavagna e accanto alla cartina. Quelle dello stesso palazzo stanno
 * insieme sotto il suo numero. Due righe l'una: dove e quanto vale, poi chi c'è, coi pericoli in rosso per primi; la roba
 * sta in una riga sola, tagliata se è lunga
 */
export function tipsHtml(tips: Tip[], gang: GangState) {
  const full = upgradeLevel(gang, 'soffiate') >= 2;
  const li = tips.map((t, i) => {
    const bits: string[] = [];
    if (t.armed) bits.push(L('<em>ARMATO</em>', '<em>ARMED</em>', '<em>ARMADO</em>'));
    if (t.dog) bits.push(L('<em>CANE</em>', '<em>DOG</em>', '<em>PERRO</em>'));
    // chi lavora a Navi: chi abita lì, senza dire quando c'è (quello lo vende lo Zio Tolea)
    if (!t.resident) bits.push(L('vuoto', 'empty', 'vacío'));
    else {
      const who = RESIDENT_NAME[t.resident];
      if (!full) bits.push(who);
      else if (t.awake) bits.push(`${who} <em>${L('non dorme', 'awake', 'sin dormir')}</em>`);
      else bits.push(`${who} ${L('dorme', 'asleep', 'duerme')}`);
    }
    if (t.son)
      bits.push(
        L('<em>il figlio è fuori</em>', '<em>the son is out</em>', '<em>el hijo está fuera</em>'),
      );
    if (t.apt.balcony) bits.push(L('balcone', 'balcony', 'balcón'));
    const stuff = full
      ? `<small class="stuff">${[...new Set(t.kinds.map((k) => ITEMS[k].name))].slice(0, 3).join(', ')}</small>`
      : '';
    const house = houseOf(t.apt.id);
    const mates = tips.filter((o) => houseOf(o.apt.id) === house).length;
    const [head, flat] = [aptHouse(t.apt.id), aptFlat(t.apt.id)];
    const group =
      mates > 1 && houseOf(tips[i - 1]?.apt.id ?? '') !== house
        ? `<li class="house">${head}</li>`
        : '';
    const name = mates > 1 ? flat : `<strong>${head}</strong>${flat ? `, ${flat}` : ''}`;
    return `${group}<li${mates > 1 ? '' : ' class="solo"'}><b>${tipLetter(i)}</b><span><span class="flat"><span>${name}</span><u>${t.value} lei</u></span><small>${bits.join(' · ')}</small>${stuff}</span></li>`;
  });
  const hot = hotHouses(gang.hot ?? {});
  const sealed = Object.entries(gang.sealed ?? {}).map(
    ([a, n]) =>
      `${aptName(a)} (${n === 1 ? L('ancora 1 notte', '1 more night', 'queda 1 noche') : L(`ancora ${n} notti`, `${n} more nights`, `quedan ${n} noches`)})`,
  );
  return (
    `<ul class="tips">${li.join('')}</ul>` +
    (hot.length
      ? `<p class="hot">${L('Vicini ancora svegli', 'Neighbours still awake', 'Vecinos aún despiertos')}: ${hot.join('; ')}</p>`
      : '') +
    (sealed.length
      ? `<p class="hot">${L('Sigilli della milizia', 'Police seals', 'Precintos de la milicia')}: ${sealed.join('; ')}</p>`
      : '')
  );
}
