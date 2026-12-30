# L'ascensore del palazzo 19 rifatto

- **Chi:** Phil, con Claude
- **Ramo:** `navi-turni`
- **Cosa cambia per chi gioca:** l'ascensore ha un modello nuovo, fuori e dentro. Gabbia di ferro con la rete a rombi,
  portale verde col numero del piano, porta a libro coi vetri retinati; dentro finto legno, specchio crepato, corrimano,
  linoleum a scacchi, annunci e scritte, pulsantiera d'acciaio. Si accendono il tasto premuto, il piano dove si è e le
  spie sui pianerottoli; la plafoniera illumina davvero. La cabina ha pareti, stipiti e soffitto solidi. Chi sta sulla
  soglia mentre si chiude viene spostato dentro o fuori. La roba pesante in braccio o mollata sale con la cabina, e
  quella che si posa resta sul pavimento
- **File toccati:** `blender/ascensore/ascensore.py` (ora si lancia con `blender/casa/rifai.py`), i quattro modelli
  `ascensore-*`, `client/src/world/elevator.ts`, `client/src/world/city/stairwell.ts` (portale, soglia, numero),
  `client/src/items/grab.ts` (`ride`), `client/src/game/night/parts.ts` (dove finisce la roba posata), `aim.ts` (da dentro
  non si preme più la chiamata attraverso la parete), `night.ts` (luce della cabina)
- **Lavoro di altri:** l'ascensore e la chiocciola li aveva fatti fred (diario `2026-12-16-palazzo-19`): modelli e
  collisioni dell'ascensore sostituiti su richiesta di Phil. Scala, tempi del viaggio e server non sono cambiati
- **Difetti che c'erano già, corretti:** la roba posata in cabina finiva oltre la parete, nel vano; quella lasciata cadere
  in viaggio restava sospesa a mezz'aria; il peso in braccio passava attraverso il pavimento della cabina
- **Provato:** nel gioco in due. Camminare contro tutte le pareti e gli angoli, entrare dritti e di traverso, uscire;
  la soglia mentre si chiude da cinque distanze; viaggio insieme saltando e spingendo, con un computer bloccato per un
  secondo e mezzo; tasti veri; porta chiusa con la cabina altrove; tappeto in braccio, mollato in viaggio e ripartito;
  oggetto caduto in viaggio
- **Non provato:** su computer diversi; trascinando un corpo; la milizia sulle scale mentre passa l'ascensore; in quattro
  nella cabina (ci si sta stretti)
