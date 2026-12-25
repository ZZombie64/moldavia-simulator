# I vestiti non danno più vantaggi

- **Chi:** Phil, con Claude
- **Ramo:** `vestiti-senza-bonus`
- **Cosa cambia per chi gioca:** corpetto ed elmetto tattici non danno più vita nel colpo in banca (erano +50 e +25): tutti i
  vestiti sono solo da vedere. Prezzi e sblocchi come prima. Il giubbotto antiproiettile che si paga sulla lavagna del colpo
  dà ancora +50 a chi parte.
- **File toccati:** `shared/src/gear.ts`, `shared/src/extras.ts`, `shared/src/heist.ts`, `server/src/heist.ts`,
  `server/src/room/job.ts`, `server/test/spese.test.ts`, `docs/design.md`
- **Lavoro di altri:** nessuno
- **Provato:** prove automatiche, con una nuova: chi parte con corpetto ed elmetto ha la vita di tutti
- **Non provato:** a occhio nel gioco
