# 2026-12-17 · ruote-grandi

**Chi:** Phil con Claude

## Cosa ho fatto

Phil: ruote un po' più grandi, per passare meglio cordoli e salite.

- `WHEEL_R` da 0,3 a 0,33 (`assets/catalog/veicoli/berlina.ts`): più grandi le ruote della banda e quelle delle berline
  del quartiere (stessa ruota). I passaruota di Blender sono larghi 0,79 e ci stanno.
- `vehicles/car.ts`: il mozzo resta dov'era rispetto alla scocca (`HUB` = 0,3), la gomma cresce verso terra e la macchina
  viaggia 3 cm più alta (a riposo da ~0,57 a ~0,60). Giri del motore e spinta fanno i conti con `HUB`: le marce e la
  forza in salita restano quelle di prima; la rotazione delle ruote disegnate usa il raggio vero.

## Parti di altri che ho toccato

- `berlina.ts` (la misura delle ruote) e `car.ts` (le formule del mozzo e del cambio).

## Prove

- `npm run typecheck`, `npm run build`, `npm run piante`: a posto.
- Mock, una scheda: la macchina vista di lato in strada (ruote nei passaruota), sul ponte del garage; cordolo da 12 cm
  in prima a 6,8 m/s; la salita al 18% fino in cima.
- Non provato: due schede, le berline del quartiere da vicino, il ponte alzato con le ruote nuove.
