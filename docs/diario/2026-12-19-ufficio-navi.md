# L'ufficio NAVI a Navi

- **Chi:** Davide, con Claude
- **Ramo:** `ufficio-navi`
- **Cosa cambia per chi gioca:** a Navi, all'angolo fra la strada del ponte e la strada di mezzo, c'è un edificio
  nuovo a tre piani in cui si entra: l'ufficio NAVI, la sede di una squadra di videogiocatori.
  - Piano terra: reception con le coppe, sala break (bancone col caffè, frigo, distributore di bibite, divano, tavolo,
    pizza), la stanza dei server.
  - Primo piano: quaranta postazioni da gioco con le luci colorate, sedie da gioco, manifesti, lavagne della tattica.
  - Secondo piano: gli uffici del direttore (con la cassaforte), della contabilità e dell'amministrazione, la sala
    riunioni, l'archivio.
  - Tutto sporco: lattine, cartacce, cartoni della pizza, cavi per terra, muffa e intonaco caduto sui muri.
- **Il logo:** Davide ha mandato quello della squadra esport vera che si chiama NAVI. Non l'ho copiato (è un marchio
  vero, e le regole del progetto lo escludono, come per la giacca NAVI MOLDAVIA). L'insegna è nostra: tabella blu
  scuro col bordo arancio, l'ancora del porto e NAVI a lettere accese. Anche i manifesti sono inventati (mirino,
  bomba, squadra, pianta, classifica), niente nomi o immagini di giochi veri.
- **File:** `client/src/world/navi/ufficio.ts` (nuovo, guscio, scala e arredo), `client/src/assets/catalog/navi/ufficio.ts`
  (sedici modelli nuovi), una riga in `world/navi/navi.ts` e in `assets/index.ts`, `docs/assets.md`, `docs/design.md`.
- **Parti di altri toccate:** solo le due righe che collegano i file nuovi.
- **Provato:** typecheck e build. Nel browser: l'edificio da fuori con l'insegna, i tre piani da dentro (sala break,
  sala da gioco, corridoio degli uffici); la scala controllata coi raggi (gradini da 19 cm, pianerottolo a metà).
  Non ho salito la scala camminando (nel pannello nascosto il gioco andava a 1 fotogramma al secondo), né provato con
  due schede o su Discord.
