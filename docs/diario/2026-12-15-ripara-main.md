# Main riparato: annullati tre commit fatti a mano su GitHub

- **Chi:** Phil, con Claude
- **Ramo:** `sistema-main`
- **Cosa cambia per chi gioca:** niente rispetto alla versione online (quella con «Payday»): `main` torna a compilare e
  le messe online ripartono.
- **File toccati:** annullati `a9bfdeb`, `764c0b3`, `ed81378`: `server/src/room.ts` torna al suo posto (era diventato
  `server/sr`) e in `shared/src/trophies.ts` l'achievement torna `homerunRaro`, «Homerun raro», com'era nel lavoro di
  Davide (il codice era rinominato a metà e non compilava). Il codice è identico a `47a641f`.
- **Lavoro di altri:** nessuna modifica al lavoro di Davide e fred.
- **Provato:** typecheck, build.
