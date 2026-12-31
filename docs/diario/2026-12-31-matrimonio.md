# Il matrimonio rifatto

- **Chi:** Phil, con Claude
- **Ramo:** `matrimonio`
- **Cosa cambia per chi gioca:** le regole nuove della festa di nozze, in `docs/design.md`, «Colpo 2: la festa in cortile»:
  si capisce cosa mettersi (e si può prendere in prestito), il sospetto è una barra, in casa si può rubare, inseguono in tre
  passando dalle porte, si calmano se ti perdono, e con uno sparo scappano tutti.
- **Cos'era rotto:** stare in casa contava da solo come «qualcosa di strano», e la nonna ci ripassava ogni 30 secondi: la
  rissa partiva da lì, non dal rumore. Chi inseguiva andava in linea retta; inseguivano tutti gli uomini, contro ogni
  giocatore, per un minuto, e lo sparo faceva solo cominciare la rissa.
- **File:** `shared/src/wedding.ts` (nuovo: vestiti e tempi), `client/src/game/party.ts` (sospetto, percorsi, rissa, panico),
  `server/src/room/quarter.ts` (`partyCaos`, `partySeen`, `partyCheck`, `partyDress`, la calma), `server/src/room.ts` (i
  vestiti in prestito tornano all'alba), `client/src/game/night/` (agganci, stender, barra), armadio, negozio, cartina.
  Prove nuove in `server/test/nozze.test.ts`. Nessun modello nuovo: lo stender e lo scaffale sono quelli del negozio.
- **Rimasto com'era:** le facce, i tavoli, la banda, la hora, il brindisi e quando cominciano.
- **Per le prove:** `night.debug.party` ha anche `suspicion`, `racket()`, e in `debug()` chi è fuori posto (`stray`).
- **Provato nel gioco:** in due: arrivo vestito male, prestito (l'altro lo vede vestito), spinta fuori, inseguimento, arma
  puntata, fuga. Da soli: buste prese durante la hora dei padrini, maiale in braccio, baccano in casa, rissa in casa coi tre
  che entrano dalla porta, calma e ritorno ai tavoli, sparo vero. In tutte le prove nessuno ha passato il muro davanti.
- **Non provato:** dentro Discord, col controller, inglese e spagnolo a schermo, le altre due villette della festa.
