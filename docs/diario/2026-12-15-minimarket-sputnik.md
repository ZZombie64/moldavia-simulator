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

## Capelli lisci e il salame allo Sputnik (15 dicembre, sera)

- **Cosa cambia per chi gioca:** i capelli di Filipp sono lisci e sottili (lastre piatte che cadono dritte, non più
  palle). Il salame non si compra più all'armadio dello Zio Tolea: lo vende Filipp allo Sputnik, sempre 60 lei; resta
  un attrezzo, va alla cintura e coi cani fa quello che faceva prima. All'armadio, se non ce l'hai, c'è scritto
  «allo Sputnik»; chi l'aveva già lo tiene e lo porta o lo posa come prima.
- **Come:** `MARKET_TOOLS` in `shared/src/market.ts`; il messaggio `grocery` accetta anche `salame`
  (`shared/src/index.ts`); `server/src/market.ts` lo mette nella roba di chi compra con `withOffer`;
  `room.buyGear` rifiuta `tool:salame`.
- **File di altri toccati:** `server/src/room.ts` (tre righe in `buyGear`), `client/src/items/wardrobe.ts` (la
  scritta al posto del bottone), `docs/design.md` (riga del salame nella tabella degli attrezzi).
- **Provato:** con una banda finta da 100 lei: il salame si compra una volta, scala 60 lei e va alla cintura; la
  seconda volta «Ce l'hai già», da lontano «Bisogna essere al bancone». Nel gioco: il cartellino di Filipp mostra il
  salame, e all'armadio il server risponde «Questo si compra allo Sputnik». Non provato: un acquisto vero nel
  gioco (in locale la banda nuova ha 0 lei), né dentro Discord.

## La spesa fa effetto, vino e biscotti (15 dicembre, notte)

- **Cosa cambia per chi gioca:** la spesa dello Sputnik si consuma coi tasti 1–5, di giorno o di notte. Alette: passo
  +25% per 5 minuti. Acqua: via la sbronza. Anguria: scasso +25% per 5 minuti (ogni lavoro a E tenuto). In vendita
  anche vino (15 lei: ubriaco per un minuto, la vista ondeggia, i passi tirano di lato e ogni tanto W/A/S/D vanno al
  contrario) e biscotti (5 lei, nessun effetto). Nell'inventario: la spesa coi tasti e cosa fa effetto, coi minuti.
- **Come:** messaggio `eat` → `Market.eat` toglie il pezzo e manda a tutti `ate`; il client di chi ha mangiato
  applica l'effetto (`client/src/market/perks.ts`, uno solo per la partita, così vale fra giorno e notte). Numeri in
  `GROCERY_PERK` (`shared/src/market.ts`).
- **File di altri toccati:** `characters/player.ts` (due modificatori nuovi, `drunk` e `invert`, e l'ondeggiare
  della camera), `game/night.ts` (tasti 1–5, messaggio `ate`, passo e scasso moltiplicati, note
  dell'inventario), `server/src/room.ts` e `game.ts` (il messaggio), `client/index.html` (riga nei comandi).
- **Provato** in locale con una banda di prova da 500 lei (file tolto dopo): comprati i cinque pezzi; 1 porta il passo a
  1,25; 4 fa salire l'ondeggiare a 1 in un paio di secondi e i comandi si invertono a tratti; 2 lo fa scendere a 0; 5
  la seconda volta dice «Non hai Biscotti»; nell'inventario «Fa effetto» coi minuti. Con due schede è partita la
  notte: alette e anguria mangiate di giorno valevano ancora, e all'altro giocatore non arriva niente. **Non provato:**
  lo scasso più veloce misurato su una porta vera, dentro Discord, e il gamepad (sta su un altro ramo).

## I biscotti (15 dicembre, notte fonda)

- **Cosa cambia per chi gioca:** i biscotti ora fanno disarmare le trappole il 25% più in fretta per 5 minuti (si
  somma all'anguria, che vale per ogni lavoro a E tenuto). Mangiandoli si sente «Give Me Some Damn Cookies»: addosso
  a chi mangia, e ai compagni vicini da dove sta lui.
- **Come:** il file è `client/src/audio/suoni/biscotti.mp3` (167 KB, dato da Davide, dalla sua Soundpad: l'origine non
  è segnata). `playClip` in `audio/sfx.ts` suona un file registrato col mixer del gioco (volume e distanza). Il
  messaggio `ate` ora porta anche `pos`.
- **File di altri toccati:** `audio/sfx.ts` (solo la funzione nuova), `game/night.ts` (il tempo del disarmo diviso per
  l'effetto, e il suono dei compagni).
- **Provato:** comprati e mangiati i biscotti nel gioco: scritta giusta, e parte un suono di 4,18 s (contato dal
  mixer). Non provato: il disarmo misurato su una trappola vera, e il suono sentito da un compagno in un'altra scheda.

## Chiuso di notte, Filipp sporco (16 dicembre)

- **Cosa cambia per chi gioca:** di notte lo Sputnik è chiuso davvero: porta azzurra sbarrata col cartello (un
  collisore, non si entra), dentro buio, niente Filipp. Prima di notte si entrava e Filipp era al bancone (comprare
  però era già rifiutato dal server). Filipp ora è sporco: grembiule unto con chiazze di grasso e sugo, maniche e mani
  nere, barba sfatta, sbaffi in faccia.
- **Come:** `buildMarket` riceve due contesti in più, `day` e `night`; `city.ts` li mette in due gruppi e
  `setMarketOpen` (chiamato da `game/night.ts` all'inizio di ogni fase) sceglie quale si vede, accende il collisore della
  porta e spegne le luci (`darkLights`, che `setNight` ora non dimentica). Lo sporco sta nella variante `capellone`.
- **File di altri toccati:** `world/city/city.ts` (solo per lo Sputnik: due contesti, `setMarketOpen`, una riga in
  `setNight`), `game/night.ts` (una riga), `catalog/persone/persone.ts` (solo dentro la variante `capellone`).
- **Provato:** di giorno Filipp sporco al bancone e il negozio aperto; con due schede è partita la notte: porta chiusa
  vista dalla strada, camminandoci contro ci si ferma a z 4,96 (porta a 5,4), dentro buio e senza Filipp, scritta «The
  Sputnik is shut». Typecheck e build.
