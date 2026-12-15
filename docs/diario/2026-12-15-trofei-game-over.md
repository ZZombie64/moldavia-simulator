# Col game over si perdono gli achievement

- **Chi:** Phil, con Claude
- **Ramo:** `trofei-game-over`
- **Cosa cambia per chi gioca:** quando la banda si scioglie (tutti presi e niente soldi per la cauzione) se ne vanno
  anche tutti gli achievement, e i conteggi per prenderli (cani, investiti, roba venduta) ripartono da zero. La
  bacheca nel garage torna vuota.
- **File toccati:** `server/src/room.ts` (il game over non salva più `trophies` e `tally` prima del reset),
  `docs/design.md` (regola degli achievement e lista del reset).
- **Lavoro di altri:** la regola «restano anche se la banda si scioglie» era di Davide; l'ha cambiata Phil.
- **Provato:** typecheck, build.
- **Non provato:** un game over nel gioco.
