# Sputnik più forte, e di chi è la colpa

- **Chi:** Phil, con Claude
- **Ramo:** `sputnik-buff-colpa`
- **Cosa cambia per chi gioca:**
  - **Buff allo Sputnik:**
    - alette passo +40% (prima +25%);
    - anguria scasso +50% (prima +25%);
    - biscotti disarmo +50% (prima +25%);
    - tutti e tre durano 8 minuti invece di 5;
    - l'acqua, oltre a far passare la sbronza, dà passo +20% per 2 minuti;
    - la sbronza del vino dura 40 s (prima 60);
    - il salame calma il cane in 0,8 s (prima 1,5).

    I prezzi sono gli stessi.

  - **Di chi è la colpa:** di notte, quando uno allerta i vicini, a tutti esce scritto chi è stato e cosa ha fatto.
    Per esempio «Fred ha rotto un acquario: i vicini sentono», «Fred ha allertato un cane», «Fred ha svegliato la
    nonna», «Per colpa di Fred i vicini hanno chiamato la milizia!».
- **Come:**
  - ogni rumore del client ha la sua causa: corsa in casa, porta, scasso, acquario, sparo, clacson, motore, roba
    sbattuta…
  - il messaggio `noise` la porta con sé (`why`); il server somma per giocatore e causa e manda `blame`;
  - trappole, spari, chi sveglia un abitante e la chiamata della milizia li conta direttamente il server.
- **File toccati:** `shared/src/index.ts` (`NOISE_CAUSES`, `BLAME_*`, messaggi `noise` e `blame`),
  `shared/src/market.ts`, `shared/src/gear.ts` (descrizione del salame), `server/src/room.ts`, `server/src/game.ts`,
  `client/src/game/blame.ts` (nuovo), `client/src/game/night.ts`, `client/src/market/perks.ts`, `docs/design.md`.
- **Lavoro di altri:** gli effetti della spesa (`perks.ts`, `GROCERY_PERK`, vino e biscotti) li aveva voluti e fatti
  Davide. Ho cambiato solo i numeri e aggiunto l'effetto dell'acqua: la struttura è la sua. Il buff l'ha chiesto Phil.
- **Provato:** typecheck, build. Due schede in modalità mock, di notte, nella stessa stanza. Il rumore mandato da
  una scheda fa uscire la scritta col nome giusto in tutte e due. La chiamata della milizia scrive di chi è la colpa.
- **Non provato:** una notte giocata davvero, con trappole e acquari veri (il server li conta con lo stesso codice
  provato sopra); se le scritte siano troppe quando in tanti fanno baccano insieme.
