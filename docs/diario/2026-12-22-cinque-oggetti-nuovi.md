# Cinque oggetti nuovi da rubare

- **Chi:** Phil, con Claude
- **Ramo:** `cinque-oggetti-nuovi`
- **Cosa cambia per chi gioca:** in casa si trovano anche il binocolo militare (95 lei, anche nel baule), il violino
  (230, raro), il videogioco tascabile (65, anche nei cassetti), il proiettore di filmini (140) e le matrioske (45, anche
  nella vetrina). Videogioco e matrioske stanno anche nelle case povere.
- **File toccati:**
  - `blender/bottino/bottino3.py` (nuovo) e i cinque modelli `blender/bottino-<tipo>/`;
  - `shared/src/items.ts`: prezzi, forme, stanze, baule, vetrina e cassetti;
  - `client/src/assets/catalog/oggetti/bottino.ts`; `docs/assets.md`, `docs/design.md`.
- **Lavoro di altri:** nessun oggetto già presente è cambiato; escono solo un po' meno spesso, perché il giro è più lungo.
- **Provato:** in locale, da solo. Un oggetto per tipo trovato in casa e preso con E; videogioco e matrioske messi in
  tasca; i cinque modelli guardati nella galleria. Su 4000 case tirate a caso la quantità di roba è la stessa (7,77 pezzi)
  e il valore medio quasi (662 lei, prima 669). `npm run piante` su tutte le 214 case.
- **Non provato:** in più giocatori; venderli al ricettatore; violino, proiettore e binocolo dentro una borsa (per misura
  il violino entra solo in borsone e carrello).
