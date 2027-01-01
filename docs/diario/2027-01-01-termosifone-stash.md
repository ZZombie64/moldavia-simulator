# Il termosifone si riprende dalla stash

- **Chi:** Phil, con Claude
- **Ramo:** `termosifone-stash`
- **Cosa cambia per chi gioca:** il termosifone messo nella stash si riprende di giorno con E, con qualsiasi ruolo e senza
  chiave a tubo. Prima il gioco lo credeva ancora attaccato al muro e non lo ridava. Prendere roba dalla stash non consuma
  attrezzi e non dà achievement da furto.
- **File toccati:** `server/src/room/loot.ts` e `client/src/game/night/parts.ts` (la stessa regola nei due posti),
  `server/test/stash.test.ts`
- **Lavoro di altri:** nessuno
- **Provato:** prova automatica nuova (falliva prima della correzione): si prende senza ruolo né attrezzi e Filipp lo paga; nel
  gioco, in due: preso senza ruolo, rimesso a posto, ripreso da Autista.
- **Non provato:** dentro Discord; il tragitto a piedi fino allo Sputnik col termosifone in mano
