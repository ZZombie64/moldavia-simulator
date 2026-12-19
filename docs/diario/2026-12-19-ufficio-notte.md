# L'ufficio NAVI di notte: porta da scassinare, otto guardie, RAM e server

- **Chi:** Davide, con Claude
- **Ramo:** `ufficio-notte`
- **Cosa cambia per chi gioca:**
  - **Di giorno** gli impiegati lavorano e tre guardie armate fanno il giro, come prima. Ora però le guardie sparano
    solo se la banda ammazza qualcuno (o impallina una guardia). Farsi vedere con l'arma in mano non basta più.
  - **Di notte:**
    - l'ufficio è chiuso e la porta a vetri si scassina (TIENI E), come una porta imbottita;
    - dentro non ci sono impiegati, ma otto guardie su tre piani;
    - chi è visto dentro (11 m, 6 m accovacciati) o spara lì dentro fa partire tutte le guardie: sparano a vista;
    - chi è colpito è fuori per la notte, come con l'abitante armato, e lo sparo alza l'allarme del quartiere.
  - **Da rubare:**
    - RAM: 7–10 banchi sulle scrivanie della sala grande, 60 L, in tasca;
    - server: quattro, davanti agli armadi, 380 L, 25 kg, a braccia.
- **Come è fatto:**
  - `shared/src/office.ts`: `officeLoot(seed)`, la porta (`OFFICE_DOOR`, `OFFICE_LOCK`), `OFFICE_NIGHT_GUARDS`.
    `OfficeState` ha `hostile` (da quando le guardie sparano) e `open`.
  - La roba dell'ufficio ha id `navi:N`. `itemOf` la riconosce, e scassinare la porta mette `navi` in
    `world.openDoors`: raccolta, consegna e vendita sono quelle delle case.
- **Parti di altri toccate:**
  - `shared/src/items.ts`: due oggetti nuovi (`ram`, `server`) e `itemOf` per gli id `navi:`.
  - `items/loot.ts`: `setExtra`, la roba di un posto senza porta d'appartamento. In `openDoor`, un id senza porta
    mostra quella roba invece di non fare niente.
  - `items/grab.ts`: il server pesa 25 kg.
  - `catalog/oggetti/bottino.ts`: i due modellini.
  - `server/src/room.ts`:
    - l'ufficio anche di notte: lo sparo, la fotografia, chi è colpito dalla guardia;
    - nella fine della notte, `hot` salta gli id che non sono appartamenti.
  - `game/night.ts`: lo scasso della porta, la scritta, la registrazione della roba.
- **Provato:**
  - typecheck e build;
  - di giorno, con messaggi diretti al server: visto con l'arma, nessuna mira; dopo un morto, la guardia mira;
  - di notte:
    - scasso da troppo lontano rifiutato, da vicino la porta si apre;
    - presi un banco di RAM e un server;
    - otto guardie;
    - un colpo uccide una guardia e le altre diventano ostili;
    - la guardia mira, spara e il giocatore è fuori con la scritta giusta;
  - nel browser: l'ufficio di notte con le guardie e i server davanti agli armadi.
- **Non provato:**
  - tenere premuto E sulla porta (i tasti non arrivano alla scheda di prova; il messaggio sì);
  - con due schede di notte;
  - su Discord.
