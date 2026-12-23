# La prima notte guidata

- **Chi:** Phil, con Claude
- **Ramo:** `prima-notte`
- **Cosa cambia per chi gioca:** chi apre il gioco per la prima volta vede in alto a sinistra una riga alla volta su cosa
  fare, col segnale di dove andare: scegli il ruolo, uscite, entra in una casa, arraffa qualcosa, portala alla base, chiudi
  la notte. La casa consigliata è una con la serratura facile, uguale per tutta la banda. La guida si spegne da sola la
  prima volta che si torna con della roba; si riaccende o si spegne dalle impostazioni.
- **File toccati:** `client/src/game/guide.ts` (nuovo), `game/night.ts`, `main.ts`, `heist/hud.ts` (i passi già fatti con la
  spunta), `ui/settings.ts`, `ui/screens.ts`, `client/index.html`.
- **Lavoro di altri:** usa lo stesso riquadro dei preparativi del colpo, che quando c'è ha la precedenza.
- **Provato:** tutti i passi in fila fino al resoconto dell'alba, con la guida che si spegne; la villetta della festa, che
  parte aperta, non conta.
- **Non provato:** con una persona che non ha mai giocato.
