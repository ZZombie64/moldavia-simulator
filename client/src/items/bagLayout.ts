import { BAGS, BAG_ROOM, type BagLook } from '../assets/catalog/oggetti/borse';

// Dove sta ogni borsa sulla coperta dell'inventario (items/inventory.ts). Prima stavano in tre file fisse, e con tutto
// comprato si vedevano piccole (Phil, 1 gennaio): ora si dividono in file da riempire lo schermo meglio che si può.

/** quanto è larga rispetto all'altezza la parte di schermo per le borse, tolti il foglio a destra e la cintura */
const WIDE = 1.75;
/** spazio fra una borsa e l'altra */
const GAP = 0.03;
/** le tre tasche stanno volentieri insieme: dividerle deve far guadagnare almeno tanto */
const SPLIT = 1.05;

const wide = (k: BagLook) => BAG_ROOM[k][0] + BAGS[k].w + BAG_ROOM[k][1];
/** dal centro della borsa: quanto prende dietro e davanti */
const back = (k: BagLook) => BAG_ROOM[k][2] + BAGS[k].d / 2;
const front = (k: BagLook) => BAG_ROOM[k][3] + BAGS[k].d / 2;
const pocket = (k: BagLook) => k.startsWith('tasca');
const rowWide = (row: BagLook[]) => row.reduce((a, k) => a + wide(k) + GAP, -GAP);
const rowDeep = (row: BagLook[]) => Math.max(...row.map(back)) + Math.max(...row.map(front));

/** il posto di ognuna (centro, in metri, attorno all'origine) e quanto prendono tutte insieme */
export function layBags(looks: BagLook[]) {
  let best: BagLook[][] = [];
  let at: number[] = [];
  let cost = Infinity;
  // al più sette borse in tre file: si provano tutte
  for (let n = 0; n < 3 ** looks.length; n++) {
    const pick = looks.map((_, i) => Math.floor(n / 3 ** i) % 3);
    const rows = [0, 1, 2].map((r) => looks.filter((_, i) => pick[i] === r));
    // file piene dalla prima in giù, e le tasche in cima: se no la stessa divisione si conta più volte
    if (rows.some((r, i) => !r.length && rows.slice(i + 1).some((o) => o.length))) continue;
    const full = rows.filter((r) => r.length);
    const w = Math.max(...full.map(rowWide));
    const d = full.reduce((a, r) => a + rowDeep(r) + GAP, -GAP);
    const split = new Set(looks.flatMap((k, i) => (pocket(k) ? [pick[i]] : []))).size > 1;
    // le borse davanti e le tasche dietro, a parità
    const order = pick.reduce<number>((a, r, i) => a + (pocket(looks[i]!) ? r : -r), 0) * 1e-4;
    // una borsa sola in una fila lunga lascia un buco: meglio file pari
    const uneven = (1 - Math.min(...full.map(rowWide)) / w) * 0.3;
    const c = Math.max(w / WIDE, d) * (split ? SPLIT : 1) * (1 + uneven) + w * 0.01 + order;
    if (c < cost) [best, at, cost] = [full, pick, c];
  }
  const w = Math.max(...best.map(rowWide));
  const d = best.reduce((a, r) => a + rowDeep(r) + GAP, -GAP);
  const spots = looks.map(() => ({ x: 0, z: 0 }));
  let z = -d / 2;
  best.forEach((row, r) => {
    const line = z + Math.max(...row.map(back));
    // lo spazio che avanza si divide fra le borse, senza allontanarle troppo
    const air = Math.min(0.1, (w - rowWide(row)) / (row.length + 1));
    let x = -(rowWide(row) + air * (row.length - 1)) / 2;
    looks.forEach((k, i) => {
      if (at[i] !== r) return;
      spots[i] = { x: x + BAG_ROOM[k][0] + BAGS[k].w / 2, z: line };
      x += wide(k) + GAP + air;
    });
    z += rowDeep(row) + GAP;
  });
  return { spots, w, d };
}
