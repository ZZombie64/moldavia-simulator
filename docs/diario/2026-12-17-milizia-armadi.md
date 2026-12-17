# Nell'armadio la milizia non ti vede, a meno che non ti abbia visto entrare

- **Chi:** Davide, con Claude
- **Ramo:** `milizia-armadi`
- **Cosa cambia per chi gioca:** nascosto nell'armadio la milizia non ti vede (era già così: `lookFor` salta chi è
  nascosto). Novità: se un agente ti stava inseguendo e ti vedeva proprio mentre entravi, se lo ricorda per 45 s,
  viene dritto all'armadio, lo apre da 1,7 m e ti arresta, insieme a chi c'era dentro con te. Passati i 45 s torna a
  cercare.
- **File toccati:** `client/src/npc/militia.ts` (`noteHiding`, `sawHide`, `HIDE_MEMORY`, `CATCH_HIDDEN`, l'arresto);
  `docs/design.md`, «Milizia più sveglia»; `docs/mappa/davide.md` (lavoro 14).
- **Lavoro di altri:** `militia.ts` è di Phil: aggiunte, l'arresto di chi non è nascosto resta uguale.
- **Provato:** `npm run typecheck`, `npm run build`. In gioco (mock, una scheda, casa `a13-0-L` con la porta
  aperta): visto mentre entravo, gli agenti sono entrati nel palazzo e in casa e mi hanno arrestato in 5 s; senza
  essere visto, gli agenti hanno perquisito la casa passando a 1,9 m dall'armadio e non mi hanno trovato.
- **Non provato:** due schede; due giocatori nello stesso armadio.
