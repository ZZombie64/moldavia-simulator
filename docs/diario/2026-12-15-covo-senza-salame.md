# Il salame non sta più fra gli acquisti del covo

- **Chi:** Davide, con Claude
- **Ramo:** `covo-senza-salame`
- **Cosa cambia per chi gioca:** all'armadio del covo, fra gli attrezzi, il salame non compare più (prima c'era con
  «allo Sputnik»). Si compra solo da Filipp allo Sputnik; chi l'ha comprato lo vede ancora all'armadio, per portarlo
  alla cintura o posarlo.
- **File toccati:** `client/src/items/wardrobe.ts` (la lista degli attrezzi), `docs/design.md`.
- **Lavoro di altri:** `wardrobe.ts` (ultime mani di Phil e Fred): tolta solo la scritta «allo Sputnik», che non serve
  più; il server rifiutava già il salame all'armadio.
- **Provato:** typecheck, build.
- **Non provato:** in gioco.
