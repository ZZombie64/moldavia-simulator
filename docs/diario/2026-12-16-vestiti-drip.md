# Più vestiti nell'armadio («più drip»)

- **Chi:** XVII, con Claude
- **Ramo:** `vestiti-drip` (sopra `pedoni-blender`)
- **Cosa cambia per chi gioca:** all'armadio del garage, oltre a cappello, giacca, pantaloni, scarpe e tocco finale:
  - **Maglietta** (nuova riga), al posto della canottiera: bianca, nera, rossa, con la stella, con la scritta
    «CHISINAU 96», a righe da marinaio.
  - **Giacche di forme diverse**: pelle (nera, marrone), bomber (verde, nero), cappotto lungo (grigio, cammello),
    **«NAVI MOLDAVIA»** (1500 lei: la scritta e la bandiera moldava dietro, la bandierina sul petto, righe gialle
    sulle maniche; niente logo, colori o caratteri della squadra vera), e «senza giacca» (braccia nude).
  - Cappelli nuovi (cappellino con la visiera, cappello di feltro, bandana), occhiali tondi e a goccia dorati.
  - **Al collo** (nuova riga): cuffie del walkman, sciarpa a righe, borsello a tracolla. **Alle mani** (nuova riga):
    orologio d'oro, anelli, guanti di pelle, orologio e anelli.
- **Come:** giacche, maglietta e stampe sono pezzi nuovi del pupazzo in Blender (`blender/pupazzo/vestiti.py`), con
  le ossa; `assets/pupazzo.ts` mostra solo quelli addosso (`wear`). Gli accessori sono in `pupazzo-accessori`
  (`n`: cappello + tocco·10 + collo·100 + mani·1000). `Outfit` ha tre campi in più (`shirt`, `neck`, `hands`): i dati
  vecchi senza quei campi valgono 0 (`fullOutfit`), il server li accetta lo stesso.
- **Deciso da Phil (15 dicembre):** prezzi nuovi, posti `neck` e `hands`, e le persone nuove per strada. `extra` non è stato diviso: le cose nuove stanno in due
  posti nuovi, così chi ha già comprato qualcosa lo tiene allo stesso indice.
- **File toccati:** `blender/pupazzo/`, `shared/src/gear.ts`, `shared/src/index.ts`, `server/src/room.ts` (`outfit`),
  `client/src/assets/pupazzo.ts`, `client/src/characters/puppet.ts`, `client/src/items/wardrobe.ts`,
  `catalog/persone/persone.ts` (accessori).
- **Provato:** typecheck, build; in galleria i pupazzi con le giacche nuove, davanti e dietro, con le stampe e gli
  accessori.
