# Rientro senza Discord, banda controllata, meno memoria

- **Chi:** Phil, con Claude
- **Ramo:** `rientro-banda-memoria`
- **Cosa cambia per chi gioca:** se cade la linea si rientra anche quando Discord ha problemi: prima si veniva buttati
  fuori per sempre. Il gioco occupa circa 133 MB in meno, e non cresce più di notte in notte.
- **Rientro:** chi torna con la chiave del suo posto non passa più da Discord. Se Discord non risponde il server chiude
  con 4002, che non è un rifiuto: il client riprova da solo.
- **Banda:** la diceva il client, e con l'id di un altro server si vedeva e si spendeva la sua cassa. Adesso la dice
  Discord (`instanceGang`), senza chiedere permessi nuovi a chi gioca. **Serve il secret `DISCORD_BOT_TOKEN`**
  (`docs/cloudflare.md`): finché manca resta come prima. Si rifiuta anche il token dato a un'altra app.
- **Colori della città:** quattro byte per vertice al posto di quattro numeri interi, anche per quelli che passano 1.
- **Texture delle ossa:** si liberano al cambio fra giorno e notte (`assets/skeletons.ts`). Prima ne restavano circa 9 a
  notte.
- **File toccati:** `server/src/{game,discord,env}.ts`, `client/src/world/batch.ts`, `client/src/render/clay.ts`,
  `client/src/assets/{skeletons,pupazzo,gente}.ts`, `client/src/main.ts`, `server/test/ingresso.test.ts`
- **Lavoro di altri:** nessuno
- **Provato:** ingresso e rientro con un Discord finto (`ingresso.test.ts`). Colori: 231 → 98 MB; stessa scena con i
  colori veri e con quelli compatti da dieci punti, al massimo 1 livello su 255 di differenza. Quattro notti di fila: le
  texture tornano ogni volta a quelle di partenza.
- **Non provato:** dentro Discord, e la risposta vera di Discord col token del bot.
