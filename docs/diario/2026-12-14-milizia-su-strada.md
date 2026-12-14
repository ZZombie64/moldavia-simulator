# La milizia in macchina segue l'asfalto

- **Chi:** Phil, con Claude
- **Ramo:** `milizia-su-strada` (lavoro D di `docs/mappa/davide.md`), partito da `asfalto-curvo`
- **Cosa cambia per chi gioca:** le macchine della milizia arrivano e inseguono per strada invece di tagliare i prati. Se scappi in
  un cortile ti seguono anche lì.
- **File toccati:** `world/nav.ts`: in macchina marciapiede ed erba costano di più, e si va dritti solo se in mezzo c'è poca erba
  (una ventina di metri). A piedi non cambia niente. La ricerca dei percorsi è anche più veloce, da circa 20 a 2 ms.
- **Lavoro di altri:** le celle bloccate dei palazzi girati (Davide) sono intatte.
- **Provato:** 400 percorsi in macchina prima e dopo: metri sull'erba da 126 a 13 in media, strada più lunga da 182 a 217 m, arrivano
  tutti. Di notte, nel gioco: chiamata, arrivo, inseguimento sui viali con le svolte (mai sull'erba), poi dentro un cortile, fino
  all'arresto. La macchina in fuga la muoveva la prova, non una persona al volante.
  Due schede: la milizia è nello stesso punto per tutti e due.
- **Non provato:** guidare davvero contro di loro.
- **Per la pianta nuova:** il costo si misura dal bordo esterno del marciapiede. Sulle stradine da 3 m, che non ce l'hanno, tutta la
  carreggiata costa come un marciapiede: lì va misurato dal bordo dell'asfalto.
