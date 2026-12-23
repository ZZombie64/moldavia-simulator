# Il colpo alla banca di Navi

- **Chi:** Phil, con Claude
- **Ramo:** `colpo-banca-progetto`
- **Cosa cambia per chi gioca:** dal grado «Pezzi da novanta» nel garage c'è la lavagna del colpo. Nelle notti normali si
  fanno i setup (van delle armi, auto della fuga, trapano, sopralluogo, silenziatori, sacchi per cadaveri), poi di giorno
  si scelgono i ruoli e parte la missione: tempo fermo, banca sotto la mappa sempre un po' diversa, guardie, caveau, oro e
  samovar, fuga in auto col ponte che si alza. Armi e vita per tutti solo lì. Musica silenziosa e versione rave.
- **File toccati:** `shared/src/heist.ts` e `heistJobs.ts` (regole), `server/src/heist.ts` e `jobs.ts` (guardie, missione,
  setup), `client/src/heist/` (banca, setup, scritte), `client/src/ui/heistBoard.ts`, `client/src/audio/heistMusic.ts`,
  `game/night.ts`, `game/bridge.ts`, `vehicles/car.ts`, `blender/banca/`, `suoni/colpo.py`. Progetto in `docs/colpo-banca.md`.
- **Lavoro di altri:** ponte, milizia e garage sono di tutti; fuori dal colpo si comportano come prima.
- **Provato:** nel browser, con prove guidate da script: colpo silenzioso e rumoroso fino al resoconto, tutti i setup, due
  sacchi a testa, salto del ponte e garitta, auto nel lago, compagno rialzato (secondo giocatore finto), colpo fallito,
  lavagna e partenza coi clic.
- **Non provato:** una partita vera in più persone dall'inizio alla fine, la difficoltà con guardie che si muovono davvero
  contro chi gioca, e il gioco dentro Discord.
