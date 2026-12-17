# La barra dell'arresto in macchina

- **Chi:** Davide, con Claude
- **Ramo:** `milizia-barra`
- **Cosa cambia per chi gioca:** non basta più stare fermi 2 secondi accanto alla volante. Quando una volante che
  vi insegue vi sta addosso (entro 7 m) e andate sotto i 4 m/s, sotto «LA MILIZIA VI INSEGUE» compare
  «ARRESTO ▮▮▮▯▯… ACCELERA!». Una volante la riempie in 3 s, ogni volante in più del 60% più in fretta; piena,
  arrestano tutti quelli in macchina. Ripartendo sopra i 4 m/s si svuota in 1,5 s (fermi ma senza volanti addosso,
  in 4 s).
- **File toccati:** `client/src/npc/militia.ts` (`stepBar`, `arrestBar()`, tolto `stopT`), `shared/src/index.ts`
  (`NpcState.bar`, sullo snapshot di chi guida la volante), `client/src/game/night.ts` (`chaseHud`);
  `docs/design.md`, «Milizia più sveglia»; `docs/mappa/davide.md` (lavoro 15).
- **Lavoro di altri:** `militia.ts` e `chaseHud` sono di Phil: cambiato solo l'arresto in macchina, il resto
  dell'inseguimento è uguale. In `chaseHud` la riga che scrive «LA MILIZIA VI INSEGUE» è la stessa, con la barra
  aggiunta in fondo.
- **Provato:** `npm run typecheck`, `npm run build`. In gioco (mock, una scheda, alla guida): la volante arriva,
  vi insegue, si ferma accanto, la barra sale in 3 s e arresta; in un'altra prova, a metà barra si accelera e la
  barra arriva a 0,86 poi si svuota in 1,5 s.
- **Non provato:** due schede (la barra degli altri arriva dagli snapshot); due volanti insieme.
