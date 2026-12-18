# La roba trascinata non cade più alle porte

- **Chi:** Davide, con Claude
- **Ramo:** `villette-damigiana` (lavoro 23 della lista di Davide: il giro della damigiana «da provare a mano»)
- **Cosa cambia per chi gioca:** trascinando roba grossa (la damigiana, il televisore…) attraverso una porta, se
  l'oggetto si incastra nello stipite mentre tu sei già passato, non cade più a terra quando sei a 3 metri: appena è
  indietro di più di 1,4 m e fra i tuoi occhi e le mani c'è spazio libero, si sfila e torna in mano. Contro un muro
  (niente spazio davanti) resta come prima.
- **Come:** `items/grab.ts`, `update` prende un `clear()` facoltativo; `night.ts` gli passa «fra la videocamera e il
  punto della presa non c'è un muro» (`sightBlocked`).
- **Lavoro di altri:** `grab.ts` (le ultime mani sono mie); senza `clear` tutto come prima.
- **Provato:** typecheck, build. Nel gioco (villetta a140, il Forte): la damigiana presa in cantina, su dalla botola,
  e a piedi attraverso tre porte fino a quella di casa, due volte, sempre in mano; prima della modifica cadeva alla
  prima porta. Con la damigiana in mano davanti alla porta di casa compare la scritta del chiavistello; la porta
  col chiavistello si è aperta in una prova in cui la damigiana l'avevo già persa (per un teletrasporto della prova).
- **Non provato:** il pezzo dalla porta al baule: il trascinare fa rumore, la famiglia si sveglia e il padre ti
  stende, e la prova si ferma lì. Anche: lo sfilarsi con altri oggetti grossi (televisore, tappeto).
- **Chiesto a fred:** tre casette diverse (soffitta, cucina grande, cantina altrove), in `docs/persone-nuove.md`.
