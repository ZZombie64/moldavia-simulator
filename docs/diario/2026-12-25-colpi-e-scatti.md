# Assalto: il suono non sparisce più, meno scatti, guardie che avanzano

- **Chi:** Phil, con Claude
- **Ramo:** `colpi-e-scatti`
- **Cosa cambia per chi gioca:** con tanti spari il gioco non resta più muto, e la musica non si abbassa sotto i colpi. Meno
  scatti negli assalti e la prima volta che compare qualcosa. Le guardie in banca fanno il 25% di danno in meno a colpo,
  mirano meglio e sparano più in fretta del 20%, e vengono a prendervi invece di restare dietro alle porte.
- **File toccati:** audio: `audio/catene.ts` (nuovo: ogni suono finito stacca i suoi nodi), `audio/voci.ts` (nuovo: quanti
  suoni insieme e chi vince), `sfx.ts`, `campioni.ts`. Grafica: `combat/gunfx.ts` (schegge, fori e sangue a istanze),
  `render/warm.ts` (nuovo: shader pronti prima del menu), `main.ts`, `heist/bank/watch.ts`. Guardie: `server/src/assalto.ts`,
  `BANK_DMG` in `shared/src/heist.ts`. Prove in `server/test/voci.test.ts` e `assalto.test.ts`.
- **Lavoro di altri:** nessuno toccato di proposito; spari ed effetti hanno lo stesso aspetto e gli stessi limiti.
- **Provato:** audio con spari simulati, 70 al secondo per 12 s: da 5,4 s di suono perso a 0. Assalto vero in locale, da
  soli, un minuto: nessun buco nell'audio, nessun errore OpenGL, lavoro per fotogramma 13 ms di mediana. Fotogrammi oltre
  16,7 ms in 2.400 di assalto: da 146 a 1. Partite simulate in due: guardie ferme dove non vedono nessuno dal 3,9% allo
  0,1%; il danno preso in tutto sale di circa il 10-15%, perché sparano di più e da più vicino.
- **Non provato:** in più persone, su computer lenti, a orecchio, con scudi e tank a schermo. I problemi OpenGL segnalati da
  Phil non si sono mai ripresentati: non si sa quali fossero. Entrando in banca resta un fotogramma lungo, circa 65 ms.
