# Salvataggi sul profilo di chi ospita

- **Chi:** Phil, con Claude
- **Ramo:** `salvataggi-host`
- **Cosa cambia per chi gioca:** ognuno ha 3 salvataggi suoi, e la partita usa l'ultimo di chi la apre, in qualunque server
  Discord. Pausa → SALVATAGGI: il capo di giorno ne carica un altro (tutti lo seguono), ne comincia uno nuovo o ne cancella
  uno; gli altri vedono di chi è la partita. Se chi l'ha aperta esce si va avanti sul suo; quando torna è di nuovo capo.
- **Salvataggi di prima:** la banda del server Discord resta com'è. La prima volta che uno apre una partita lì, se la ritrova
  copiata sul suo profilo: da quel momento ognuna va per conto suo.
- **File toccati:** `server/src/gangs.ts` (chiavi «idUtente/posto», `openSave`), `server/src/room/saves.ts`, `room.ts` (`load`),
  `game.ts`, `client/src/ui/savesScreen.ts`, `main.ts`, `index.html`, messaggi `save` e `saves`. Prove in `salvataggi.test.ts`.
- **Lavoro di altri:** nessuno.
- **Provato:** nel gioco, con un secondo giocatore finto: banda di prima copiata, cambio, ritorno, cancellazione, banda nuova.
- **Non provato:** dentro Discord, con più persone vere.
