# Una scena alla fine del colpo, diversa se è andato liscio o no

- **Chi:** Phil, con Claude
- **Ramo:** `finale-colpo`
- **Cosa cambia per chi gioca:** quando il colpo riesce parte una scena: una se nessuno si è accorto di niente, un'altra se è
  scattato l'allarme. Ognuno ha il suo ritratto coi vestiti che aveva; da uno a cinque cambiano posti, pose e battute; si vede anche
  chi è stato preso o è morto. La prima volta va guardata tutta, dopo si salta con SPAZIO, E o INVIO. Poi arriva il foglio dei conti.
- **File toccati:** `client/src/game/finale.ts` (la scena), `cutscene.ts` (il motore, tolto da `intro.ts` che ora lo usa),
  `main.ts` (parte col foglio dei conti già aperto sotto), `vehicles/sidecar.ts` (l'auto rubata montata in una funzione sola),
  `shared/src/heist.ts` e `server/src/room/job.ts` (chi c'era e com'era vestito), `index.html`, `style.css`.
- **Lavoro di altri:** nessuno. Modelli nuovi: nessuno.
- **Provato:** in due nel gioco, col server che chiude davvero il colpo rumoroso: scena uguale per tutti e due, vestiti giusti, SPAZIO
  non la salta la prima volta e la salta la seconda (solo a chi preme), poi il foglio. Con risultati finti: silenziosa in 1, 2, 3, 4 e
  5, rumorosa in 1, 2, 3, 4 e 5, con e senza samovar, con arrestati e morti. La scena d'inizio parte e si salta ancora.
  Nelle prove automatiche (`server/test/colpo.test.ts`) anche chi c'era nel colpo silenzioso e chi è morto in quello fallito.
- **Non provato:** un colpo silenzioso giocato a mano fino in fondo; arresti e morti veri; il controller; l'audio ascoltato
  (le prove sono mute); inglese e spagnolo sullo schermo.
