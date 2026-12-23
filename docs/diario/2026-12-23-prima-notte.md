# La prima notte guidata, e guardie della banca più sveglie

- **Chi:** Phil, con Claude
- **Ramo:** `prima-notte`
- **Cosa cambia per chi gioca:** chi apre il gioco per la prima volta vede in alto a sinistra una riga alla volta su cosa
  fare, col segnale di dove andare: scegli il ruolo, uscite, entra in una casa, arraffa qualcosa, portala alla base, chiudi
  la notte. La casa consigliata è una con la serratura facile, uguale per tutta la banda. La guida si spegne da sola la
  prima volta che si torna con della roba; si riaccende o si spegne dalle impostazioni.
- **Nella banca:** le guardie girano attorno ai mobili invece di passarci attraverso, e parlano: un borbottio e la frase in
  basso quando sentono qualcosa, quando ci ripensano, quando stanno per chiamare, e ogni tanto di noia. Si sentono fino a 14
  metri, 6 dietro un muro. In mezzo alle stanze ci sono panche, scaffali, banchi, scrivanie e il tavolo delle guardie: sono
  anche ripari.
- **File toccati:** `shared/src/heist.ts` (mobili nuovi fra i ripari, `bankClear`, percorsi attorno ai mobili),
  `server/src/heist.ts`, `heist/guardTalk.ts` (nuovo), `heist/{bank,interior,arredo}.ts`, `audio/sfx.ts` (il borbottio);
  `client/src/game/guide.ts` (nuovo), `game/night.ts`, `main.ts`, `heist/hud.ts` (i passi già fatti con la
  spunta), `ui/settings.ts`, `ui/screens.ts`, `client/index.html`.
- **Lavoro di altri:** usa lo stesso riquadro dei preparativi del colpo, che quando c'è ha la precedenza.
- **Provato:** tutti i passi in fila fino al resoconto dell'alba, con la guida che si spegne; la villetta della festa, che
  parte aperta, non conta.
- **Provato, banca:** 12.000 percorsi sulle tre piante, nessuno attraverso un mobile o un muro; nel gioco, 772 posizioni
  delle guardie, nessuna dentro un mobile; il colpo dall'inizio alla consegna.
- **Non provato:** con una persona che non ha mai giocato.
