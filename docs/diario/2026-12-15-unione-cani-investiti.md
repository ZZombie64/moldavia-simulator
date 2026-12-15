# Unione di `main` nel ramo dei randagi investiti

- **Chi:** Phil, con Claude (lavoro di Davide)
- **Ramo:** `cani-investiti`
- **Cosa cambia per chi gioca:** niente di nuovo oltre ai randagi investiti di Davide: il ramo ora va d'accordo coi
  bambini che spariscono nella nebbiolina rossa.
- **File toccati:** solo i conflitti di `client/src/main.ts`, `client/src/npc/streetBodies.ts`, `server/src/game.ts`,
  `shared/src/index.ts`.
- **Lavoro di altri:** il ramo è di Davide. Tenute tutte e due le cose: il messaggio `walker` con `stray` e
  `runOverStray` di Davide, il messaggio `kid` e `vanishKid` di `main`.
- **Provato:** typecheck, build.
- **Non provato:** l'investimento di un randagio nel gioco (l'ha provato Davide sul suo ramo).
