# Il colpo in banca paga chi torna

- **Chi:** Phil, con Claude
- **Ramo:** `paga-colpo`
- **Cosa cambia per chi gioca:** partiti in cinque e rimasti in uno o due, un viaggio dopo l'altro si prendevano i soldi di
  cinque. Adesso ogni giocatore che rientra fa pagare al massimo 8 carichi d'oro, più uno delle cassette. Chi torna al
  completo guadagna come prima. L'obiettivo a schermo dice quanto vi pagano ancora, il foglio dell'alba cosa non è stato
  pagato.
- **Perché 8:** è la parte di ognuno, qualunque sia il numero di chi parte. Vale 2.400 lei, circa tre case ricche e mezza.
- **File toccati:** `shared/src/heist.ts` (`heistPay`, obiettivo dell'oro), `server/src/room/job.ts` (la paga),
  `client/src/ui/screens.ts` (foglio dell'alba), `server/test/colpo.test.ts`, `docs/colpo-banca.md`
- **Lavoro di altri:** nessuno
- **Provato:** `server/test/colpo.test.ts` (in due di cinque, e al completo da uno a cinque).
- **Non provato:** in cinque dentro Discord.
