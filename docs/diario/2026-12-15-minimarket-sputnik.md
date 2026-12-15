# Lo Sputnik sulla mappa nuova

- **Chi:** Davide, con Claude
- **Ramo:** `minimarket-sputnik` (pull request 21), aggiornato da `main`
- **Cosa cambia per chi gioca:** lo Sputnik ora sta sulla mappa nuova: sul viale, accanto al palazzo della banda (l'11),
  con la porta sul marciapiede e la fermata del filobus di fianco. Sulla mappa di carta è un negozio come gli altri; in
  legenda c'è «negozi (anche lo Sputnik)».
- **Come:** è una voce di `pianta.json` (`"id": "sputnik"`, tipo negozio), così `pianta-citta.mjs` lo controlla con gli
  altri edifici. `city.ts` lo costruisce con `world/city/market.ts` invece che con `small.ts`, perché ha un interno.
  Il server non legge la pianta: il posto sta anche in `shared/src/market.ts` (`MARKET`), e `plan.ts` si ferma
  all'avvio se i due non sono uguali. Il disegno speciale sulla mappa di carta non serve più: ora `mapModel.ts` e la
  sua legenda sono come su `main`, tranne la voce dei negozi.
- **Il posto:** cercato con uno script fra i rettangoli 14 × 8 m davanti a una strada, lontani da edifici, piazze e
  linee. Il più vicino alla base era (−98, 8), ma la pensilina della fermata a x −95 chiudeva la porta: spostato a
  (−103, 8).
- **Unione con `main`:** conflitti in `shared/src/index.ts` (tenuti `pantry` e i pezzi della macchina), `style.css`
  (tenuta la scheda upgrade dell'officina, col selettore dei pannelli che vale anche per `#market`), `city.ts` e
  `terrain.ts` (tenuti quelli di `main`, poi rifatto l'aggancio).
- **Proposta per Phil** in `docs/design.md`: alette, acqua e acquamelone si portano come attrezzi e si usano di notte;
  oppure lo Sputnik compra la roba rubata piccola. Niente codice finché Phil non decide.
- **Provato:** `pianta-citta.mjs` («nessun problema»), `piante`, `typecheck`, `build`. Nel gioco: dal marciapiede si
  entra a piedi, la scritta del cassiere, un acquamelone comprato (cassa da 100 a 90), spesa salvata; di notte «chiuso»
  sia a schermo sia dal server; due schede con lo stesso negozio, cassa e spesa; niente errori in console.
- **Non provato:** dentro Discord.
