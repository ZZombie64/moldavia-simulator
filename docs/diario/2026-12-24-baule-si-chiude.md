# Il baule si richiude durante il colpo

- **Chi:** Phil, con Claude
- **Ramo:** `baule-si-chiude`
- **Cosa cambia per chi gioca:** nel colpo in banca, a baule aperto, guardando lo sportello alzato compare «E · chiudi il
  baule». Prima le azioni del colpo (munizioni, trapano, bottino) coprivano tutto il baule e la scelta non usciva mai.
- **File toccati:** `client/src/heist/bank.ts` (l'azione nuova), `client/src/game/night.ts` (`turnTrunk`)
- **Lavoro di altri:** nessuno
- **Provato:** aperto, chiuso e riaperto con E durante il colpo; da tre distanze e di lato, guardando avanti esce «chiudi»,
  guardando in basso resta l’azione del baule (il trapano).
- **Non provato:** in più persone insieme.
