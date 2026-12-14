# Inglese e volume nelle impostazioni

- **Chi:** XVII, con Claude
- **Ramo:** `lingua-e-volume`
- **Cosa cambia per chi gioca:** nelle impostazioni ci sono il volume generale e la lingua (ITALIANO / ENGLISH). Tutto
  il gioco è tradotto: menu, comandi, lavagna, negozio, armadio, inventario, officina, scritte a schermo, avvisi, battute
  di vicini e milizia, nomi di oggetti, attrezzi, vestiti, ruoli, gradi e upgrade, messaggi del server. Chi ha il
  browser (o Discord) in italiano parte in italiano, gli altri in inglese; la scelta resta salvata. Il volume vale per
  tutti i suoni, le stazioni, la cassetta da file e quella di YouTube.
- **File toccati:**
  - `shared/src/lang.ts` (nuovo): `L('it', 'en')`, `tl(tabella, { inglese })`, `T(() => …)` per i testi del server.
  - `shared`: tabelle di oggetti, attrezzi, borse, vestiti, gradi, ruoli, upgrade e vernici con l'inglese accanto
    (`tl`); i messaggi `toast` ed `error` ora possono portare `{ it, en }`.
  - `server`: avvisi ed errori mandati nelle due lingue (room, garage, tapes, index); nessuna regola cambiata.
  - `client`: `ui/settings.ts` (volume e lingua), `ui/lang.ts` (nuovo, testi fissi della pagina da `data-en`),
    `index.html` (traduzioni e i due controlli nuovi), `style.css`, `audio/sfx.ts` e `audio/tape.ts` (volume), e i
    testi di night, hud, mapModel, garage, inventory, wardrobe, traps, militia, residents, tape, main, net, screens.
  - `CLAUDE.md`: una riga su come si scrivono i testi nuovi nelle due lingue.
- **Lavoro di altri:** quasi tutti i file toccati sono di Phil. Sono cambiati solo i testi (avvolti in `L`/`tl`) e i
  tipi dei messaggi `toast`/`error`; logica e numeri sono rimasti com'erano. Le tabelle avvolte in `tl` sono state
  riformattate da Prettier. `setVolume` in `sfx.ts` c'era già ma non lo usava nessuno: ora lo usano le impostazioni.
- **Provato:** typecheck e build. In modalità mock con due schede (una in inglese, una in italiano): menu,
  impostazioni, comandi, lavagna, negozio, resoconto dell'alba in inglese; cambio di lingua al volo; errore del server
  («Not enough money» / «Ruolo già preso») e avviso a tutti («Ion put on a song» / «Ion ha messo su una canzone»)
  ognuno nella sua lingua; lo slider del volume cambia il volume e resta salvato dopo il ricaricamento.
- **Non provato:** dentro Discord; tutte le battute una per una in partita (ci sono, ma non le ho viste scattare
  tutte); un client vecchio con un server nuovo (riceverebbe gli avvisi come oggetti: vanno aggiornati insieme).
  La galleria dei modelli (`/assets.html`) e la pagina di prova dello stile restano in italiano: sono per chi sviluppa.
