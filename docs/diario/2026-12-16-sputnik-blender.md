# Lo Sputnik rifatto in Blender

- **Chi:** XVII, con Claude
- **Ramo:** `sputnik-blender` (sopra `vestiti-drip`, con `main` e `todo-fred-rotonov` dentro)
- **Cosa cambia per chi gioca:** il minimarket è lo stesso (misure, porta, cassa, muri solidi, chiuso di notte) ma
  fatto in Blender: lamiera con le costole in rilievo e un po' di ruggine, pluviale, spigoli consumati degli scalini;
  insegna «СПУТНИК» con le lettere vere e due lampadine a braccio; cartelloni più ricchi (salame affettato, prosciutto
  con l'osso, frutta con la foglia, il pinguino); porta con i pannelli, il campanello e la maniglia; di notte la porta
  sbarrata col lucchetto e il cartello «ЗАКРЫТО»; dentro lo zoccolo grigio; scaffali col fondo forato e i bordini dei
  prezzi; banco frigo con le griglie; cassa con l'abaco e il piattino per gli spiccioli; plafoniere coi moscerini.
- **Sistemato:** la vetrina dello Sputnik aveva lo stesso id (`vetrina-negozio`) della vetrina dei negozietti fatta
  in Blender: vinceva quella dello Sputnik e i negozietti mostravano i cartelloni al posto di piena/vuota/rotta. Ora
  lo Sputnik usa `vetrina-sputnik`.
- **File toccati:** `blender/sputnik/` e i pezzi (`insegna-sputnik`, `vetrina-sputnik`, `porta-sputnik`,
  `ringhiera-rossa`, `banco-frigo`, `scaffale-alimentari`, `cassa-bilancia`, `plafoniera`, `aiuola-sassi`),
  `catalog/negozi/negozi.ts`, `world/city/market.ts` (il guscio è un asset), `assets/models.ts` (`hasModel`),
  `docs/assets.md`, `docs/mappa/modelli.md`.
- **Lavoro di altri:** `market.ts` e `negozi.ts` sono di Davide, rifatti su sua richiesta.
- **Provato:** typecheck, build; nel gioco fuori e dentro di giorno (Filipp alla cassa), e in galleria la versione
  chiusa.
