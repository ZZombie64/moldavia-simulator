# Il negozio di vestiti «Видишь туфли — видишь деньги»

- **Chi:** Phil, con Claude
- **Ramo:** `negozio-vestiti`
- **Cosa cambia per chi gioca:** sul viale, al posto dell'alimentari chiuso, c'è un negozio di vestiti
  («vedi le scarpe, vedi i soldi»): insegna nera con le lettere d'oro e il logo (scarpa a punta su una moneta d'oro),
  vetrine coi manichini, stender, scarpe, specchio e Franciscu Conturv al bancone. Di giorno, E guardandolo: si
  comprano i vestiti coi soldi della cassa. L'armadio del garage fa scegliere solo fra i vestiti già propri e dice
  dove comprarne altri. Di notte è chiuso (porta e saracinesche). Sulla mappa è il quadratino rosa, anche in legenda.
- **File toccati:**
  - `shared/src/clothesShop.ts` (nuovo): posto, commesso, distanza dal bancone, insegna.
  - `client/src/world/city/pianta.json`: l'alimentari `n1` diventa `vestiti`; `plan.ts` controlla che pianta e
    `CLOTHES_SHOP` coincidano. `docs/mappa/pianta-nuova.svg` rifatta da `pianta-citta.mjs`.
  - `client/src/world/city/clothesShop.ts` (nuovo) e `city.ts`: il guscio, `clothesPoint`, le porte dei negozi in una
    lista (Sputnik e vestiti) chiuse di notte insieme.
  - `client/src/assets/catalog/negozi/vestiti.ts` (nuovo): gli asset del negozio e Franciscu.
  - `client/src/market/clothes.ts` (nuovo), `night.ts`, `style.css`: il pannello del negozio.
  - `server/src/room.ts` `buyGear`: un vestito si compra solo vicino al bancone (`nearClerk`).
  - `client/src/items/wardrobe.ts`: le frecce saltano i vestiti non propri; tolto il bottone per comprarli.
  - `client/src/game/mapModel.ts`, `client/index.html`: segno e legenda.
  - Documenti: `design.md`, `assets.md`, la lista di fred (`persone-nuove.md`: Franciscu da rifare in Blender).
- **Lavoro di altri:** `catalog/negozi/negozi.ts` di Davide: solo aggiunte (lettere В Ш Ь Ф Л Е Г e lo spazio,
  `write` esportata con un parametro in più in fondo, che di default lascia tutto com'era). Il ramo `vestiti-drip` di
  fred cambia `OUTFIT`, `wardrobe.ts` e `room.ts`: il pannello del negozio legge i pezzi da `OUTFIT` (anche quelli
  nuovi di fred: camicie, collo, mani), e in `wardrobe.ts` ho toccato solo la scheda vestiti e lo scorrere, non `PARTS`
  né gli import di fred (l'import nuovo è su una riga a parte).
- **Provato:** typecheck, build, prettier, `npm run piante`, `pianta-citta.mjs` («nessun problema»). In locale:
  negozio di giorno (facciata, insegna, dentro, Franciscu), pannello che si apre con E, comprata la giacca nera (cassa
  da 600 a 550), acquisto `vest:` mandato da lontano rifiutato col messaggio giusto, armadio che fa scorrere solo
  colore del ruolo e giacca nera, segno sulla mappa e legenda; di notte con due schede negozio chiuso.
- **Non provato:** il pupazzo con la giacca nuova visto dall'altra scheda (il percorso per indossare non è cambiato);
  dentro Discord.
