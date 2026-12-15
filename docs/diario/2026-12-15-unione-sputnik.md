# Lo Sputnik di Davide unito al main nuovo

- **Chi:** Phil, con Claude (sul ramo di Davide, con un merge normale: niente riscritto)
- **Ramo:** `minimarket-sputnik`
- **Cosa cambia per chi gioca:** niente di nuovo: tiene insieme lo Sputnik, il controller, la vodka, la radio hardbass,
  l'acquario e la mappa nuova.
- **Conflitti sistemati:**
  - `client/characters/player.ts`: il controller (levetta sinistra, `tilt`) e lo Sputnik (comandi invertiti e passo da
    ubriaco) toccavano le stesse righe. Tenuti tutti e due: prima tasti e levetta, poi `invert` e `drunk`, e la
    velocità moltiplicata per `tilt` come nel controller.
  - `client/index.html`: la legenda della mappa nuova, con la voce dei negozi di Davide («negozi (anche lo Sputnik)»).
- **Provato:** typecheck, build, `npm run piante`; in dev due schede nella stessa stanza, notte partita, si cammina, la
  mappa si apre di notte, nessun errore in console.
- **Non provato:** la spesa dello Sputnik che rende ubriachi o inverte i comandi, il controller vero.
