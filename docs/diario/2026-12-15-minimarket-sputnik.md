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

## Il nuovo aspetto, dalle foto (15 dicembre, dopo)

- **Cosa cambia per chi gioca:** lo Sputnik ora ha l'aspetto delle foto che mi ha mandato Davide: un negozio di paese.
  - **Fuori:** lamiera grigia, fascia blu con la falda, pilastri blu; tre vetrine coi cartelloni «ПРОДУКТЫ»; la porta
    azzurra a destra con l'insegna rossa «СПУТНИК»; il gradino con la ringhiera rossa, due scalini, l'aiuola di sassi.
  - **Dentro:** muri bianchi, piastrelle cotto, plafoniere, tre banchi frigo rossi col vetro, scaffali rossi pieni,
    la cassa bianca con la bilancia.
- **Come:** in `catalog/negozi/negozi.ts` ci sono i modelli nuovi:
  - `vetrina-negozio`, `porta-sputnik`, `ringhiera-rossa`, `banco-frigo`, `scaffale-alimentari`, `cassa-bilancia`,
    `plafoniera`, `aiuola-sassi`;
  - `insegna-sputnik` rifatta: niente più satellite sul tetto, la tabella rossa sopra la porta;
  - lettere cirilliche 5 × 7.

  In `world/city/market.ts` c'è il guscio nuovo: facciata arretrata di 1,4 m, così gradino e scalini restano dentro la
  pianta, e pavimento a 30 cm (scalini da 10 cm: il giocatore sale da solo fino a 25).

  Porta e cassa sono passate dall'altra parte, come nelle foto: nel mondo -x è a destra di chi guarda il negozio dalla
  strada. Per questo cambiano anche `MARKET_CASHIER` in `shared/src/market.ts` (x − 4,6 invece di + 4,6) e
  `"porta": -2.4` in `pianta.json`.

- **Provato:**
  - il negozio guardato dalla strada e da dentro;
  - entrando a piedi dagli scalini l'altezza fa 0 → 0,1 → 0,3 m;
  - davanti alla cassa compare «E · Filipp Rotonov…»;
  - il server accetta la distanza dal cassiere: senza soldi risponde «Not enough money», non che sei lontano;
  - nessun errore;
  - passano `pianta-citta.mjs` («nessun problema»), `typecheck` e `build`.
- **Non provato:** dentro Discord. Una compera vera dopo il cambio non l'ho fatta: il server l'ha già controllata con
  la risposta sui soldi.

## Scaffali sotto le vetrine e i capelli di Filipp (15 dicembre, dopo)

- **Cosa cambia per chi gioca:** contro la facciata, sotto le due vetrine lontane dalla cassa, ci sono due mobiletti
  bassi rossi pieni di bottiglie e sacchetti. Filipp Rotonov ha i capelli castani lisci, lunghi fin sotto le spalle,
  e ora guarda i clienti (prima dava loro le spalle: le persone guardano verso -z, non +x).
- **Come:** variante `basso` di `scaffale-alimentari` (alta 95 cm, sotto i davanzali a 1,1 m). Variante `capellone`
  di `persona` in `catalog/persone/persone.ts`: è un `uomo` coi capelli lunghi. Nessuno sceglie a caso fra le varianti
  della persona, quindi per strada non ne compaiono.
- **File di altri toccati:** `catalog/persone/persone.ts`, solo aggiunte: la variante e una riga nell'elenco.
- **Provato:** guardati nel gioco gli scaffali e il cassiere; passano `typecheck` e `build`.
