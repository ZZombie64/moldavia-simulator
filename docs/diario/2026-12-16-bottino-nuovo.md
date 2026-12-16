# Cinque oggetti nuovi da rubare, meno termosifoni

- **Chi:** XVII (fred), con Claude
- **Ramo:** `bottino-nuovo`
- **Cosa cambia per chi gioca:** nelle case si trovano cinque cose nuove: macchina da scrivere (120 lei), ferro da
  stiro (30, anche nelle case povere), mangianastri doppio (150), scatola di medaglie (170, rara, anche nel baule) e
  fisarmonica (210, rara, nove caselle). I termosifoni sono uno o due per casa invece di due sempre (1,48 in media).
- **File toccati:** `shared/src/items.ts` (i cinque oggetti nelle due lingue; medaglie nel baule; `RADIATORS` diventa
  uno o due, tirato con un generatore suo così il resto della casa resta uguale), `blender/bottino/bottino2.py` (nuovo:
  i cinque modelli) e `blender/bottino-<oggetto>/`, `client/src/assets/catalog/oggetti/bottino.ts` (in `BLENDER`),
  `docs/assets.md`, `docs/design.md` (come proposta), `docs/persone-nuove.md`.
- **Lavoro di altri:** nessuno. Cambia quel che c'è in ogni casa (la lista dei pesi ha cinque oggetti in più), sempre
  uguale per tutti col seme.
- **Provato:** typecheck, build; i cinque modelli in Blender e in galleria; su 4000 case tirate, 1,48 termosifoni in
  media e quanto spesso escono i nuovi (ferro 0,12 per casa, macchina da scrivere e mangianastri 0,025, fisarmonica
  0,017, medaglie 0,009 più quelle nel baule). In gioco (mock, di notte): la macchina da scrivere in una casa, presa col
  server, nell'inventario col suo nome e il prezzo.
- **Non provato:** venderli al ricettatore; la fisarmonica in una borsa piena.
