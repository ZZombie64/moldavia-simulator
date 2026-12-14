# Game over solo se presi tutti e senza soldi

- **Chi:** Phil, con Claude
- **Ramo:** `gameover-cauzione`
- **Cosa cambia per chi gioca:** si perde tutto solo se la banda viene presa al completo e la cassa non copre la
  cauzione. Se i soldi ci sono si paga, la schermata non dice più game over e si va avanti.
- **File toccati:** `server/src/room.ts`, `shared/src/index.ts` (`reset` non c'è più: `gameOver` vuol dire progressione
  azzerata, `allOut` nessuno in piedi), `client/src/ui/screens.ts`, `docs/design.md`
- **Provato:** due schede, tutti arrestati con 50 lei (si azzera) e con 5000 lei (cauzione 240, resta tutto)
- **Non provato:** dentro Discord
