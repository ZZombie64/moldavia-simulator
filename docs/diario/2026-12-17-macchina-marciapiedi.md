# 2026-12-17 · macchina-marciapiedi

**Chi:** Phil con Claude

## Cosa ho fatto

Phil: la macchina si blocca ancora sui marciapiedi e si pianta anche su piccole colline. Misurato nel gioco: le molle
sono morbide (27 cm di schiacciamento a riposo, 32 di corsa) e sotto la scocca restavano 24 cm; in salita il fondo del
baule (1 m di sbalzo dietro le ruote) strisciava sul pendio, con spigoli vivi e attrito 0,5.

In `vehicles/car.ts` (solo i collisori, il disegno non cambia):

- la scocca ha il fondo 8 cm più su (il tetto dov'era), spigoli tondi (`roundCuboid`, raggio 10 cm) e attrito 0,12 con
  la regola del minimo: se striscia scivola invece di frenare; il baricentro resta dov'era (`com()` compensa);
- il fondo del baule ha la faccia di sopra alla stessa quota (la roba ci si posa come prima), sotto 6 cm più su, tondo.

## Parti di altri che ho toccato

- `vehicles/car.ts`, collisori della scocca e del fondo del baule (ultima mano: Phil con Claude, guida rifatta).

## Prove

- `npm run typecheck`, `npm run build`: a posto.
- Mock, una scheda: cordolo da 12 cm dritto e storto, da fermo e lanciati, in prima, seconda, terza e quarta: sale
  sempre; una salita al 18% fino in cima: prima il baule strisciava, adesso tocca un attimo solo sul dosso; dieci pendii
  a caso, su e giù.
- Non riprodotto un blocco netto su un cordolo nemmeno prima della modifica: se capita ancora serve il punto preciso.
- Non provato: due schede, la notte.
