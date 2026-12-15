# Walkman nuovo

- **Chi:** XVII, con Claude
- **Ramo:** `walkman-nuovo` (sopra `auto-freno-mano`)
- **Cosa cambia per chi gioca:** il walkman da rubare è fatto in Blender: guscio blu con la piastra d'argento, la
  finestrella con dentro la cassetta (bobine col nastro, etichetta), cinque tasti sul lato (REC rosso), rotella del
  volume, la presa e accanto le cuffie con l'archetto, le spugne arancioni e il filo.
- **File toccati:** `blender/bottino-walkman/` (nuovo), `catalog/oggetti/bottino.ts` (walkman nel gruppo `BLENDER`),
  `shared/src/items.ts` (`size` 0,14 → 0,17, per tenere le cuffie accanto senza rimpicciolire il walkman),
  `docs/assets.md`.
- **Vetro:** niente `vetro_` sulla finestrella: cotto nelle case diventa scuro pieno e la cassetta non si vedeva.
- **Provato:** typecheck, build, galleria (da vicino).
