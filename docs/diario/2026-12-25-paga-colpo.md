# Il colpo in banca paga chi torna, e paga meno

- **Chi:** Phil, con Claude
- **Ramo:** `paga-colpo`
- **Cosa cambia per chi gioca:** partiti in cinque e rimasti in uno o due, un viaggio dopo l'altro si prendevano i soldi di
  cinque. Adesso ogni giocatore che rientra fa pagare al massimo 8 carichi d'oro, più uno delle cassette. Chi torna al
  completo guadagna come prima. L'obiettivo a schermo dice quanto vi pagano ancora, il foglio dell'alba cosa non è stato
  pagato.
- **Oro da 300 a 200 lei a carico:** in cinque il colpo rendeva 14.000 lei, quasi tutto lo Zio Tolea più l'auto al
  massimo (15.950). Adesso, col samovar: 3.600 da soli, 5.200 in due, 6.800 in tre, 8.400 in quattro, 10.000 in cinque.
- **Due gradi nuovi:** «Terrore di Chișinău» (25.000 lei rubati) e «Padroni della Moldavia» (60.000). Le case salgono poco:
  al sesto rendono il 5% in più che al quarto, con mine dal 15 al 19%. Per ora non sbloccano niente.
- **È il passo 1 di un piano** [deciso: Phil]: poi le spese facoltative di ogni colpo e ogni notte, il garage che cresce, il
  furgone, il lusso per il garage.
- **File toccati:** `shared/src/heist.ts` (`heistPay`, `LOAD_VALUE`, obiettivo dell'oro), `shared/src/gear.ts` (`RANKS`), `server/src/room/job.ts` (la paga),
  `client/src/ui/screens.ts` (foglio dell'alba), `server/test/colpo.test.ts`, `docs/colpo-banca.md`
- **Lavoro di altri:** nessuno
- **Provato:** `server/test/colpo.test.ts` (in due di cinque, e al completo da uno a cinque).
- **Non provato:** in cinque dentro Discord.
