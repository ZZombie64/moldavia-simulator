# Il porto di Navi: si rubano le navi

- **Chi:** Phil, con Claude
- **Ramo:** `porto-navi`
- **Cosa cambia per chi gioca:** di notte al porto si derubano rimorchiatore, chiatta, nave da crociera e ufficio del capitano.
  Sulle navi le guardie sono sveglie e girano: vedono, sentono i passi, e se ti vedono suona la sirena, arriva la milizia (che
  sale a bordo) e la lancia gira col faro. Passerelle, scalette e reti si salgono con E, anche con una cassa. Roba nuova: casse
  di sigarette e di vodka, bussola, timone. Al pontile a sud del ponte c'è una barca a motore da rubare: quattro posti e
  quattro cose pesanti, si sbarca al pontile della spiaggetta
- **File toccati:** `docs/porto.md` (il documento), `shared/src/harbour.ts` e `places.ts` (giri, scalette, porte, roba),
  `server/src/room/harbour.ts` (rumori, sirena, barca), `client/src/game/porters.ts` (guardie che camminano),
  `client/src/game/harbour.ts` (scalette, lancia), `client/src/vehicles/{sidecar,glide,probe}.ts` (la barca),
  `client/src/world/nav.ts` (la milizia a bordo), `blender/navi/` (chiatta, rimorchiatore, battello, crociera) e
  `blender/passerella-molo/`
- **Lavoro di altri:** le navi e il porto sono di fred e Davide: tenuti com'erano, cambiati solo scale, ringhiere e porte per
  poterci camminare; l'argano della banchina è spostato di 5 metri (stava in mezzo alla passerella)
- **Provato:** nel gioco in due, nello stesso computer: passerelle a piedi, scalette e reti, cassa portata su dalla stiva,
  carico e ripresa dalla barca, traversata in due fino all'altra riva, guardie nello stesso punto per tutti e due, guardia che
  sente chi corre, porta delle cabine scassinata, cassaforte del capitano aperta, sirena, lancia, arresto a bordo; `npm run prove`, `piante`, `garage`
- **Provato anche:** in cinque (due finestre vere e tre giocatori finti collegati al server): barca piena, il quinto resta a
  terra, quattro cose a bordo, il timone che passa; fuga in barca con la milizia a pochi metri: resta a riva; il porto di
  giorno; il colpo in banca (la barca non si prende, le scalette vanno) e la notte dopo
- **Non provato:** partite su computer diversi; cinque persone vere; se giri, valori e distanze sono giusti da giocare
- **Da sapere:** se resta sulla barca all'alba la roba è persa. Quanto valgono le cose e quanto vedono le guardie sono una proposta
