# Pulizia dopo l'analisi con Graphify

- **Chi:** Phil, con Claude
- **Ramo:** `pulizia-graphify`
- **Cosa cambia per chi gioca:** niente
- **Cosa cambia per chi sviluppa:** `npm run typecheck` ora segnala variabili, import e parametri mai usati. Le regole
  chiedono di guardare chi usa una funzione prima di cambiarla.
- **File toccati:** `seededRnd` era una copia di `mulberry32` e non c'è più (`assets/index.ts`, `npc/life.ts`,
  `world/city/base.ts`); tolti `DOOR_COLORS`, `RESIDENT_KINDS`, `shapeSize`, mai usati, e il parametro inutile di
  `entrances`; `tsconfig.base.json`, `CLAUDE.md`, `docs/ARCHITETTURA.md`
- **Lavoro di altri:** nessuno
- **Provato:** typecheck, build, `npm run piante`, città e case identiche a prima confrontando la geometria, due schede
- **Non provato:** dentro Discord
