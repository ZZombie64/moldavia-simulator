# Il giro completo della roba pesante, e gli avvisi che aspettano

- **Chi:** Phil, con Claude
- **Ramo:** `giro-roba-pesante`
- **Cosa cambia per chi gioca:**
  - la roba rimasta sul motorino lontano da casa all'alba si legge fra le cose perse (prima spariva senza dirlo);
  - il cartellino dell'achievement aspetta se si ha in mano la cartina o si hanno le borse aperte, poi finisce il suo tempo;
  - con la cartina in mano gli avvisi stanno in basso a sinistra, non sopra le soffiate.
- **File toccati:** `server/src/room/dawn.ts` (il motorino), `client/src/ui/trophies.ts` e `style.css` (gli avvisi),
  `server/test/roba-pesante.test.ts` (nuovo: ogni cosa pesante in ogni passaggio)
- **Lavoro di altri:** nessuno
- **Provato:** prove automatiche su tutte e 20 le cose pesanti: di giorno stash, terra, baule, motorino, sidecar, Sputnik;
  di notte baule, motorino e sidecar tornati a casa o rimasti lontano, barca, e chi esce con la roba in mano. Nel gioco,
  di giorno, le stesse 20 prese dallo scaffale con E e caricate su baule, sidecar e motorino. Gli avvisi con cartina e
  borse aperte.
- **Non provato:** dentro Discord; il furgone e la barca solo con le prove automatiche che ci sono
