# I medkit della banca si usano due volte

- **Chi:** Phil, con Claude
- **Ramo:** `medkit-doppi`
- **Cosa cambia per chi gioca:** nel colpo ogni cassetta del pronto soccorso in banca cura due volte, anche due persone diverse.
  La scritta dice quanti usi restano; finiti, sparisce. Quelle nel baule dell'auto restano com'erano.
- **File toccati:** `shared/src/heist.ts` (`MEDKIT_USES`), `server/src/heist.ts`, `client/src/heist/bank/tasks.ts`. Prova in
  `colpo.test.ts`.
- **Lavoro di altri:** nessuno.
- **Provato:** con le prove del server.
- **Non provato:** a mano nel gioco.
