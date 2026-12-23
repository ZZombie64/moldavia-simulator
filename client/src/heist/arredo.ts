import type { BankPlan } from '@game/shared';

// L'arredo della banca di Navi (docs/colpo-banca.md): quello che non ripara e non serve al colpo. Sta tutto lungo le
// pareti, a meno di un metro: quello che sta in mezzo alle stanze va fra i `covers` di shared/src/heist.ts, così le
// guardie ci girano attorno. Coordinate della banca, come le piante di shared/src/heist.ts; la terza pianta è la prima
// allo specchio. I muri sono spessi 0,3: la faccia sta a 0,155 dalla linea.

/** modello, x, y, z, verso, grandezza */
export type Decor = [id: string, x: number, y: number, z: number, yaw: number, scale?: number];
const N = Math.PI / 2,
  S = -Math.PI / 2,
  E = 0,
  W = Math.PI;
const up = 4; // il soffitto

/** quello che sta uguale in tutte le piante: l'atrio e dietro gli sportelli */
const ATRIO: Decor[] = [
  ...[-5.3, -2.3, 2.3, 5.3].map((x): Decor => ['finestra-banca', x, 0, 14.845, N]),
  ['panca-banca', 5.1, 0, 14.3, N],
  ['palma-banca', 7.05, 0, 14.05, E],
  ['palma-banca', -7.05, 0, 14.05, 1],
  ['palma-banca', -7.05, 0, 7.75, 2],
  ['lampadario-banca', 0, up, 10.75, E, 1.5],
  ...[0, 1, 2, 3, 4, 5, 6].map((i): Decor => ['sgabello-cassa', -7 + i * 2, 0, 5.78, i]),
];

const FONDO: Decor[] = [
  ...ATRIO,
  ['manifesti-banca', -7.845, 1.25, 8.75, E],
  ['distributore-bibite', -7.04, 0, 12.75, E],
  ['panca-banca', 7.48, 0, 9.95, W],
  ['panca-banca', 7.48, 0, 12.55, W],
  ['cestino', 7.6, 0, 11.25, W],
  ['antincendio-banca', 7.845, 0, 8.3, W],
  // sportelli
  ...[-6.5, -1.9, 1.2, 4.4].map((x): Decor => ['mobile-cassa', x, 0, 4.155, S]),
  ['calendario', -0.35, 0, 4.155, S],
  ['orologio-banca', 2.8, 2.75, 4.155, S],
  // uffici
  ['fotocopiatrice', 7.845, 0, 0.6, W],
  ['manifesti-banca', 4.6, 1.25, 3.845, N],
  ['scaffale-archivio', -6.5, 0, 3.845, N],
  ['scaffale-archivio', -1.9, 0, 3.845, N],
  ['scaffale-archivio', -3.3, 0, -2.845, S],
  ['scaffale-archivio', 6.2, 0, -2.845, S],
  ['orologio-banca', 0, 2.9, -2.845, S],
  ['calendario', 4.4, 0, -2.845, S],
  ['palma-banca', -7.1, 0, -2.1, 0.5],
  ['ventilatore', 2.2, 0, 3.55, N],
  ['attaccapanni', 7.5, 0, 3.55, E],
  ['cestino', 0.4, 0, -2.5, E],
  // direzione
  ['finestra-banca', -12.845, 0, 0.95, E],
  ['ritratto-fondatore', -12.845, 2.05, -1.2, E],
  ['libreria-direzione', -10.2, 0, -2.845, S],
  ['cassaforte', -12.55, 0, -2.5, E],
  ['mappamondo', -8.6, 0, -2.4, 0.6],
  ['divano', -10.4, 0, 3.43, N],
  ['lampada-stelo', -12.5, 0, 2.55, E],
  ['palma-banca', -8.9, 0, 3.1, 1.4],
  // archivio
  ...[11.15, 5.2].map((z): Decor => ['scaffale-archivio', -12.845, 0, z, E]),
  ...[13.6, 8.8].map((z): Decor => ['scaffale-archivio', -8.155, 0, z, W]),
  ['scaffale-archivio', -10.3, 0, 14.845, N],
  ['scaffale-archivio', -10.3, 0, 4.155, S],
  ['scatoloni', -12.45, 0, 14.4, E],
  ['scatoloni', -8.5, 0, 5.3, W],
  ['tubi-banca', -9, up, 8, E],
  ['tubi-banca', -9, up, 12, E],
  // guardie
  ['armadietti-guardie', 12.845, 0, 9.9, W],
  ['rastrelliera-fucili', 12.845, 0, 11.65, W],
  ['frigo', 12.5, 0, 5.6, W],
  ['tavolo-guardie', 10.7, 0, 4.155, S],
  ['letto-singolo', 8.63, 0, 8.2, N],
  ['calendario', 8.155, 0, 9.65, E],
  ['orologio-banca', 10, 2.8, 14.845, N],
  ['attaccapanni', 8.5, 0, 14.4, E],
  // retro
  ['carrello-valori', 8.65, 0, 2.2, E],
  ['scaffale-archivio', 10.4, 0, 3.845, N],
  ['scatoloni', 12.45, 0, 3.4, W],
  ['antincendio-banca', 12.845, 0, 2.3, W],
  ['pila-roba', 8.5, 0, -2, E],
  ['cestino', 12.5, 0, -2.4, W],
  ['contatori', 8.23, 0, 0.4, E],
  ['tubi-banca', 9.2, up, 0.5, E],
  // corridoio
  ...[-10, -6, -2, 2, 6, 10].map((x): Decor => ['tubi-banca', x, up, -3.75, N]),
  ['antincendio-banca', 5, 0, -5.845, S],
  ['manifesti-banca', -2.6, 1.25, -3.155, N],
  ['panca-banca', -4.4, 0, -5.48, S],
  ['cestino', -6.1, 0, -5.55, S],
  ['scatoloni', 7.6, 0, -5.5, S],
  ['calendario', 6.2, 0, -3.155, N],
  ['antincendio-banca', -11.6, 0, -3.155, N],
  // cassette
  ['cassette-sicurezza', -10.4, 0, -14.36, S],
  ['cassette-sicurezza', -5.75, 0, -14.36, S],
  ['cassette-sicurezza', -4.64, 0, -8.6, W],
  ['tavolo-cassette', -6.4, 0, -6.155, N],
  ['tappeto', -8.6, 0, -10.6, E],
  ['orologio-banca', -11, 2.8, -6.155, N],
  // anticamera
  ['carrello-valori', -3.4, 0, -8.3, E],
  ['antincendio-banca', -3.845, 0, -12, E],
  ['panca-banca', -0.6, 0, -14.48, S],
  ['orologio-banca', -3.845, 2.8, -10.2, E],
  ['tubi-banca', -2.9, up, -12.9, E],
  ['tubi-banca', -2.9, up, -8.9, E],
  // caveau
  ...[-13.3, -10.5, -7.7].map((z): Decor => ['scaffale-contanti', 12.845, 0, z, W]),
  ...[4.6, 7.75, 10.6].map((x): Decor => ['scaffale-contanti', x, 0, -14.845, S]),
  ...[4.6, 7.75, 10.6].map((x): Decor => ['scaffale-contanti', x, 0, -6.155, N]),
  ['sacchi-monete', 11.2, 0, -12.6, W],
  ['sacchi-monete', 4.1, 0, -13.3, E],
  ['tubi-banca', 4, up, -10.5, E],
];

const LUNGO: Decor[] = [
  // qui si entra dalle guardie dove starebbe il primo sgabello
  ...ATRIO.filter(([id, x]) => id !== 'sgabello-cassa' || x > -6),
  ['manifesti-banca', 7.845, 1.25, 8.75, W],
  ['distributore-bibite', 7.04, 0, 12.75, W],
  ['panca-banca', -7.48, 0, 9.95, E],
  ['cestino', -7.6, 0, 11.25, E],
  ['antincendio-banca', -7.845, 0, 12.3, E],
  // sportelli
  ...[-6.5, -4, -1.75, 1.75, 4, 6.4].map((x): Decor => ['mobile-cassa', x, 0, 4.155, S]),
  ['orologio-banca', 2.9, 2.75, 4.155, S],
  ['calendario', -2.88, 0, 4.155, S],
  // uffici
  ['finestra-banca', -12.845, 0, 0, E],
  ['scaffale-archivio', -8.7, 0, 3.845, N],
  ['scaffale-archivio', -3.6, 0, 3.845, N],
  ['fotocopiatrice', -2.75, 0, -3.845, S],
  ['manifesti-banca', -2.155, 1.25, -1.3, W],
  ['orologio-banca', -5.1, 2.9, 3.845, N],
  ['palma-banca', -12.4, 0, 3.4, 0.7, 0.75],
  ['ventilatore', -5.2, 0, 3.55, N],
  ['attaccapanni', -2.45, 0, 2.4, E],
  ['cestino', -9.5, 0, -3.5, S],
  ['calendario', -6.5, 0, -3.845, S],
  // corridoio
  ...[-0.9, -4.95, -9].map((z): Decor => ['tubi-banca', 1.2, up, z, E]),
  ['panca-banca', 1.48, 0, -2.2, W],
  ['antincendio-banca', -1.845, 0, -1.5, E],
  ['manifesti-banca', 1.845, 1.25, -8.9, W],
  ['scatoloni', -1.5, 0, -5.4, E],
  ['cestino', 1.5, 0, -0.6, W],
  // direzione
  ['ritratto-fondatore', 12.845, 2.05, 0.5, W],
  ['finestra-banca', 12.845, 0, -1.45, W],
  ['finestra-banca', 12.845, 0, 2.05, W],
  ['libreria-direzione', 8.6, 0, -2.845, S],
  ['libreria-direzione', 9.6, 0, 3.845, N],
  ['cassaforte', 12.5, 0, -2.6, W],
  ['mappamondo', 7.2, 0, -2.45, 0.6],
  ['divano', 5.4, 0, 3.43, N],
  ['lampada-stelo', 7.3, 0, 3.45, E],
  ['poltrona', 4.5, 0, -2.35, S],
  ['palma-banca', 2.95, 0, -2.1, 0.3],
  ['palma-banca', 2.95, 0, 3.1, 1.4],
  // archivio
  ['scaffale-archivio', 12.845, 0, 10.4, W],
  ...[13.6, 8.8, 5.35].map((z): Decor => ['scaffale-archivio', 8.155, 0, z, E]),
  ['scaffale-archivio', 10.3, 0, 14.845, N],
  ['scaffale-archivio', 10.8, 0, 4.155, S],
  ['scatoloni', 12.45, 0, 14.4, W],
  ['scatoloni', 12.45, 0, 5, W],
  ['tubi-banca', 9.2, up, 8, E],
  ['tubi-banca', 9.2, up, 12, E],
  // guardie
  ['armadietti-guardie', -12.845, 0, 10, E],
  ['rastrelliera-fucili', -12.845, 0, 11.75, E],
  ['frigo', -12.5, 0, 5.6, E],
  ['tavolo-guardie', -10.7, 0, 4.155, S],
  ['letto-singolo', -8.63, 0, 8.2, N],
  ['calendario', -8.155, 0, 9.65, W],
  ['orologio-banca', -10, 2.8, 14.845, N],
  ['attaccapanni', -8.5, 0, 14.4, E],
  // cassette
  ['cassette-sicurezza', -12.36, 0, -12.7, E],
  ['cassette-sicurezza', -3.6, 0, -14.36, S],
  ['tavolo-cassette', -6, 0, -4.155, N],
  ['tappeto', -7.6, 0, -9.3, E],
  ['orologio-banca', -9.5, 2.8, -4.155, N],
  // anticamera
  ['panca-banca', 4.6, 0, -10.48, S],
  ['carrello-valori', 4.4, 0, -3.65, N],
  ['antincendio-banca', 2.155, 0, -8.8, E],
  ['orologio-banca', 4.4, 2.8, -3.155, N],
  ['tubi-banca', 2.9, up, -9, E],
  ['tubi-banca', 2.9, up, -5, E],
  // retro
  ['scaffale-archivio', 5.5, 0, -14.845, S],
  ['scaffale-archivio', 0.4, 0, -14.845, S],
  ['carrello-valori', 3.6, 0, -11.6, N],
  ['antincendio-banca', 1.7, 0, -11.155, N],
  ['scatoloni', -1.5, 0, -14.4, E],
  ['cestino', 6.4, 0, -13.4, W],
  ['tubi-banca', 0.2, up, -11.9, N],
  ['tubi-banca', 4.25, up, -11.9, N],
  // caveau
  ...[-11.4, -6.6].map((z): Decor => ['scaffale-contanti', 12.845, 0, z, W]),
  ['scaffale-contanti', 7.155, 0, -11.6, E],
  ['scaffale-contanti', 7.155, 0, -4.4, E],
  ['sacchi-monete', 10.3, 0, -14.3, S],
  ['sacchi-monete', 10.3, 0, -3.7, N],
  ['tubi-banca', 8, up, -10, E],
];

export function bankDecor(plan: BankPlan): Decor[] {
  if (plan.n === 1) return LUNGO;
  if (plan.n === 0) return FONDO;
  // allo specchio; gli sportelli stanno dalla parte opposta dell'atrio, come il bancone
  return FONDO.map(([id, x, y, z, yaw, k]) => [id, -x, y, z, Math.PI - yaw, k]);
}
