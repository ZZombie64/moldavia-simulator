# Chi rientra dopo una linea caduta ritrova trappole e porte giuste

- **Chi:** Phil, con Claude
- **Ramo:** `rientro-trappole`
- **Cosa cambia per chi gioca:** se di notte cade la linea e si rientra, adesso si recuperano anche:
  - le trappole che intanto sono scattate o che un altro ha disarmato. Prima sul proprio schermo restavano armate, e una
    tagliola già disarmata poteva ancora bloccare;
  - la porta di casa di una villetta che un altro ha aperto da dentro. Prima restava chiusa solo per chi rientrava.
  - Una mina scoppiata mentre non c'eri la trovi già scoppiata: niente botto e niente volo.
- **File toccati:** `client/src/net/missed.ts` (nuovo: la funzione `missed`, spostata da `net.ts` per poterla provare da sola,
  con trappole e porte in più), `client/src/net/net.ts`, `client/src/game/night.ts` (messaggio `trap` senza autore: si applica
  in silenzio), `server/test/rientro.test.ts` (nuovo), `docs/ARCHITETTURA.md`
- **Lavoro di altri:** nessuno; il rientro è del 23 dicembre, il resto di `missed` è rimasto uguale.
- **Provato:** due prove automatiche col mondo vero del server, che col codice di prima fallivano. Nel gioco, staccando la
  linea per qualche secondo mentre un giocatore finto faceva scattare una trappola per topi e una mina, disarmava una
  tagliola e apriva una villetta: al rientro era tutto a posto.
- **Non provato:** dentro Discord, con una linea che cade davvero, e con più persone vere.
