# Canzoni nuove alla radio, e quella dell'assalto da sbloccare

- **Chi:** Phil, con Claude
- **Ramo:** `radio-canzoni`
- **Cosa cambia per chi gioca:** Folclor è una canzone nuova, veloce, che carica; «Semințe pe asfalt», «Hora de la Botanica» e
  «They Killed Gramma Over Her Television» sono risuonate da capo; stazione 8 «Sârba de la gară»; stazione 9 «Toți la podea»,
  la musica dell'assalto in banca, solo dopo il primo colpo riuscito (la prima volta lo dice un avviso). Vale in auto e in garage
- **File toccati:** `client/src/audio/sfx.ts` (`createRadio`: solo file, via il sequencer), `rave.ts`, `heistMusic.ts`,
  `cabin.ts`, `garageRadio.ts`; `shared/src/index.ts` (`radioHas`, `nextStation`); `server/src/garage.ts`, `room/driving.ts`,
  `room/job.ts`; `server/test/radio.test.ts`; `suoni/radio/`. Tolti `ballad.ts` e `hardbass.ts`
- **Lavoro di altri:** `hardbass.ts` l'aveva toccato per ultimo Davide: è tolto perché la canzone, rifatta su richiesta di Phil, ora
  è un file; il giro del synth e gli accordi vengono da lì. La versione di prima resta nella storia di git
- **Decisioni:** la cassetta passa dalla posizione 8 alla 10. In memoria restano le ultime due canzoni (60 MB l'una) e girando
  la manopola non si scaricano quelle di passaggio
- **Provato:** nel gioco con due giocatori in macchina: giro completo delle stazioni, la 9 compare solo dopo il colpo, tutti e due la
  sentono allo stesso punto (18 ms di scarto); volumi delle canzoni misurati col filtro dell'altoparlante; prove automatiche nuove
- **Non provato:** due computer diversi; l'avviso dopo il primo colpo riuscito, visto a schermo
