# Assalto vero: porta del caveau, ingressi, vita e danni

- **Chi:** Phil, con Claude
- **Ramo:** `assalto-vero`
- **Cosa cambia per chi gioca:** nel colpo in banca, a guerra aperta:
  - l'anta del caveau, una volta aperta, è solida: non ci si passa attraverso, ferma i colpi e copre dagli sguardi;
  - la milizia non compare più dal nulla. Dalle porte le spalanca a calci e corre dentro dal buio, dal muro saltato
    scavalca le macerie, dalle grate scende su una corda. Mentre entrano non sparano, ma si possono già colpire;
  - si sentono: chi irrompe grida, la radio, il colpo in canna, i guanti sulla corda, gli stivali a terra, le macerie, la
    roba addosso a chi corre, un verso di chi è preso e di chi cade;
  - lo scudo è più grande del 18%; la maschera del tank regge 24 colpi invece di 14;
  - vita e danno delle guardie sono raddoppiati;
  - chi insegue in strada non va più giù al primo colpo: da soli servono 4 colpi di pistola o 6 di mitraglietta.
- **File toccati:** `shared/src/heistPlan.ts` (`vaultLeaf`), `shared/src/heist.ts`, `shared/src/heistEscape.ts`,
  `server/src/heist.ts` (`arrive`, `enterTick`), `server/src/assalto.ts`, `server/src/fuga.ts`,
  `client/src/heist/interior.ts`, `guardAnim.ts`, `guardTalk.ts`, `heist/bank/*` (nuovo `ropes.ts`),
  `client/src/npc/militia*`, `client/src/audio/sfx.ts`, prove di `assalto`, `colpo` e `fuga`
- **Lavoro di altri:** nessuno
- **Provato:** nel gioco, da soli: anta aperta (un raggio ci si ferma, nel varco passa), ingressi da strada, retro, muro
  e grata con milite, assalto, scudo e tank, colpi agli inseguitori. Prove automatiche e tipi.
- **Difficoltà misurata (partite simulate, un gruppo medio che arriva all'oro):** prima 58/50/58% in 1/3/5; adesso 7% da
  soli e 0% in 2, 3, 4 e 5. Con la vita doppia e il danno di prima: 38/42/25%.
- **Non provato:** in più persone; i suoni nuovi a orecchio; una partita intera giocata da una persona.
