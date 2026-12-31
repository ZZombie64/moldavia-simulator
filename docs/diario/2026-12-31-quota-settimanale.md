# La quota della settimana e la scena d'inizio

- **Chi:** Phil, con Claude
- **Ramo:** `quota-settimanale`
- **Cosa cambia per chi gioca:**
  - Ogni sette notti si porta una quota allo Zio Tolea: 600 lei la prima settimana (in quattro), poi sempre di più fino a 5.000.
    Si versa di giorno al bancone, a pezzi o tutta insieme. In meno persone si paga meno.
  - Una settimana mancata è un avviso; la seconda è game over e si perde tutto. Tre pagate di fila tolgono l'avviso.
  - Un foglio nel garage, il bancone e il resoconto dell'alba dicono sempre quanto manca e quante notti restano.
  - Chi entra in una banda nuova vede una scena di mezzo minuto in cui lo Zio Tolea spiega le regole. Si salta con SPAZIO. Le
    bande che c'erano già la vedono più corta, e partono dalla settimana 1.
- **File toccati:** `shared/src/quota.ts`, `server/src/room/quota.ts`, `client/src/ui/quota.ts`,
  `client/src/garage/quotaSheet.ts`, `client/src/game/intro.ts` (nuovi); `server/src/room/dawn.ts`, `job.ts`, `room.ts` (la
  settimana avanza all'alba e si chiude prima di uscire); `client/src/ui/screens.ts`, `main.ts`,
  `world/garage/layout.ts` (dove sta il foglio).
- **Lavoro di altri:** nessuno. Lo Zio Tolea e il suo modello non sono cambiati.
- **Provato:** nel gioco: la scena intera nel box e quella corta in officina, saltarla e poi camminare; versare a pezzi e
  tutto, visto da un secondo giocatore; il foglio nei tre garage, con l'avviso; l'ultimo giorno coi soldi presi dalla cassa; il
  game over alla seconda mancata. Nove prove automatiche nuove.
- **Non provato:** una settimana intera giocata da persone vere, e quindi se le cifre sono giuste; la quota che scade
  proprio dopo il colpo in banca; la scena col controller, dentro Discord e su telefono.
